// Edge Function: validate-coupon
// Authoritative server-side coupon validation checking campaign schedules, region, plan,
// min purchase, audience rules, total limits, per-user limits, and active reservation holds.

import {
  corsHeaders,
  getAuthenticatedUser,
  getServiceSupabase,
  jsonResponse,
  resolveRegionFromCountry,
} from '../_shared/commerce.ts';

declare const Deno: {
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonResponse({ valid: false, error: 'Authentication required.' }, 401);
    }

    const body = await req.json();
    const normalizedCode = String(body.couponCode || '').trim().toUpperCase().replace(/\s+/g, '');
    const planCode = String(body.planCode || 'pro_annual');
    const billingCountry = String(body.billingCountry || 'IN');
    const orderSubtotalMinor = Number(body.orderSubtotalMinor || 0);
    const { regionCode, currency } = resolveRegionFromCountry(billingCountry);

    if (!normalizedCode) {
      return jsonResponse({ valid: false, errorCode: 'empty_code', error: 'Enter a coupon code.' }, 400);
    }

    const supabase = getServiceSupabase();
    const { data: codeRow } = await supabase
      .from('coupon_codes')
      .select('*, coupon_campaigns(*)')
      .eq('code', normalizedCode)
      .eq('is_active', true)
      .maybeSingle();

    if (!codeRow || !codeRow.coupon_campaigns) {
      return jsonResponse({ valid: false, errorCode: 'not_found', error: 'Coupon code not found.' });
    }

    const campaign = codeRow.coupon_campaigns;
    const nowMs = Date.now();

    if (!['active', 'scheduled'].includes(campaign.status)) {
      return jsonResponse({ valid: false, errorCode: 'campaign_inactive', error: 'Coupon campaign is inactive.' });
    }
    if (nowMs < new Date(campaign.starts_at).getTime()) {
      return jsonResponse({ valid: false, errorCode: 'not_started', error: 'Coupon is not active yet.' });
    }
    if (nowMs > new Date(campaign.expires_at).getTime()) {
      return jsonResponse({ valid: false, errorCode: 'expired', error: 'Coupon code has expired.' });
    }
    if (campaign.region_scope !== 'ALL' && campaign.region_scope !== regionCode) {
      return jsonResponse({ valid: false, errorCode: 'region_mismatch', error: 'Coupon is not valid in this region.' });
    }
    if (campaign.currency_scope && campaign.currency_scope !== currency) {
      return jsonResponse({ valid: false, errorCode: 'currency_mismatch', error: 'Coupon currency mismatch.' });
    }
    if (!Array.isArray(campaign.applicable_plan_codes) || !campaign.applicable_plan_codes.includes(planCode)) {
      return jsonResponse({ valid: false, errorCode: 'plan_not_eligible', error: 'Coupon not eligible for this plan.' });
    }
    if (orderSubtotalMinor < Number(campaign.min_purchase_minor || 0)) {
      return jsonResponse({ valid: false, errorCode: 'min_purchase_not_met', error: 'Minimum purchase requirement not met.' });
    }
    if (codeRow.assigned_user_id && codeRow.assigned_user_id !== user.id) {
      return jsonResponse({ valid: false, errorCode: 'audience_not_eligible', error: 'Coupon assigned to another user.' });
    }

    const nowIso = new Date().toISOString();
    const [{ count: totalRedemptions }, { count: activeHolds }, { count: userRedemptions }] = await Promise.all([
      supabase.from('coupon_redemptions').select('*', { count: 'exact', head: true }).eq('campaign_id', campaign.id),
      supabase.from('coupon_reservation_holds').select('*', { count: 'exact', head: true }).eq('campaign_id', campaign.id).eq('status', 'held').gt('expires_at', nowIso),
      supabase.from('coupon_redemptions').select('*', { count: 'exact', head: true }).eq('campaign_id', campaign.id).eq('user_id', user.id),
    ]);

    if (
      campaign.max_total_redemptions !== null &&
      (totalRedemptions ?? 0) + (activeHolds ?? 0) >= Number(campaign.max_total_redemptions)
    ) {
      return jsonResponse({ valid: false, errorCode: 'usage_limit_reached', error: 'Coupon usage limit reached.' });
    }
    if ((userRedemptions ?? 0) >= Number(campaign.max_redemptions_per_user || 1)) {
      return jsonResponse({ valid: false, errorCode: 'per_user_limit_reached', error: 'Per-user redemption limit reached.' });
    }

    let rawDiscount =
      campaign.discount_type === 'percentage'
        ? Math.floor((orderSubtotalMinor * Math.min(100, Number(campaign.discount_value))) / 100)
        : Number(campaign.discount_value);

    if (campaign.max_discount_minor !== null) {
      rawDiscount = Math.min(rawDiscount, Number(campaign.max_discount_minor));
    }

    const discountAmountMinor = Math.min(orderSubtotalMinor, Math.max(0, rawDiscount));

    return jsonResponse({
      valid: true,
      normalizedCode,
      campaignId: campaign.id,
      couponCodeId: codeRow.id,
      discountAmountMinor,
      finalAmountMinor: Math.max(0, orderSubtotalMinor - discountAmountMinor),
    });
  } catch (err) {
    return jsonResponse(
      { valid: false, error: err instanceof Error ? err.message : 'Coupon validation error.' },
      500,
    );
  }
});
