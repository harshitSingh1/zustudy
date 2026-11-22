// Shared, authenticated coupon API for ZUSTUDY staging and production.
// All management actions require the database's authoritative public.is_admin() RPC.
// No service-role key or administrative mutation is exposed to the client.
import {
  buildCorsHeaders, computeAuthoritativePlanPricing, computeServerTaxBreakdown,
  evaluateServerCoupon, getAuthenticatedUser, getServiceSupabase, jsonResponse,
  loadCommerceFlags, resolveRegionFromCountry,
} from '../_shared/commerce.ts';
// @ts-expect-error Supabase Edge Runtime resolves URL imports
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

async function isAuthorizedAdmin(req: Request): Promise<boolean> {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  const auth = req.headers.get('Authorization');
  if (!url || !key || !auth) return false;
  const scoped = createClient(url, key, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await scoped.rpc('is_admin');
  return !error && data === true;
}

const safeInt = (value: unknown, fallback: number): number =>
  Number.isSafeInteger(Number(value)) ? Number(value) : fallback;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: buildCorsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405, req);
  const user = await getAuthenticatedUser(req);
  if (!user) return jsonResponse({ error: 'Authentication required.' }, 401, req);

  try {
    const body = await req.json() as Record<string, unknown>;
    const action = String(body.action ?? '');
    const db = getServiceSupabase();

    if (action === 'preview') {
      const planCode = String(body.planCode ?? '');
      const billingCountry = String(body.billingCountry ?? 'IN').toUpperCase();
      const rawCode = String(body.couponCode ?? '').trim();
      const { regionCode, currency } = resolveRegionFromCountry(billingCountry);
      const pricing = await computeAuthoritativePlanPricing(db, planCode, regionCode, currency);
      if (!pricing) return jsonResponse({ error: 'Plan or regional pricing unavailable.' }, 404, req);
      const coupon = await evaluateServerCoupon({
        supabase: db, rawCouponCode: rawCode, userId: user.id, planCode,
        regionCode, currency, authoritativeSubtotalMinor: pricing.effectiveSubtotalMinor,
      });
      const flags = await loadCommerceFlags(db);
      const discounted = Math.max(0, pricing.effectiveSubtotalMinor - (coupon.valid ? coupon.discountAmountMinor : 0));
      const tax = computeServerTaxBreakdown({
        discountedAmountMinor: discounted, currency,
        gstEnabled: flags.gstEnabled, gstRateBps: flags.gstRateBps,
        gstPricesInclusive: flags.gstPricesInclusive,
      });
      return jsonResponse({
        valid: coupon.valid,
        errorCode: coupon.errorCode ?? null,
        errorMessage: coupon.error ?? null,
        normalizedCode: rawCode.toUpperCase().replace(/\\s+/g, ''),
        discountAmountMinor: coupon.valid ? coupon.discountAmountMinor : 0,
        finalAmountMinor: tax.finalAmountMinor,
        pricing: {
          listAmountMinor: pricing.listAmountMinor, baseOfferAmountMinor: pricing.baseOfferAmountMinor,
          promotionDiscountMinor: pricing.promotionDiscountMinor,
          subtotalMinor: pricing.effectiveSubtotalMinor,
          taxAmountMinor: tax.taxAmountMinor, taxRateBps: tax.taxRateBps,
          currency, regionCode,
        },
      }, 200, req);
    }

    // Shared price catalogue: accessible to any authenticated student.
    // Price records are public product information; writes remain admin-only.
    if (action === 'prices') {
      const [prices, history] = await Promise.all([
        db.from('membership_prices').select('*').eq('is_active', true),
        db.from('membership_price_history').select('*').order('recorded_at', { ascending: false }).limit(500),
      ]);
      if (prices.error || history.error) {
        return jsonResponse({ error: 'Unable to load current pricing.' }, 500, req);
      }
      const flags = await loadCommerceFlags(db);
      return jsonResponse({ prices: prices.data ?? [], history: history.data ?? [], flags }, 200, req);
    }

    if (!(await isAuthorizedAdmin(req))) {
      return jsonResponse({ error: 'Administrator permission required.' }, 403, req);
    }

    if (action === 'update-flags') {
      const patch = body.patch;
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
        return jsonResponse({ error: 'Invalid commerce flag update.' }, 400, req);
      }
      const allowed = new Map([
        ['commerceLiveEnabled', 'COMMERCE_LIVE_ENABLED'],
        ['razorpayInternationalEnabled', 'RAZORPAY_INTERNATIONAL_ENABLED'],
        ['enableSubscriptionCoinRedemption', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION'],
        ['gstEnabled', 'GST_ENABLED'],
        ['gstPricesInclusive', 'GST_PRICES_INCLUSIVE'],
      ]);
      const entries = Object.entries(patch as Record<string, unknown>);
      if (!entries.length || entries.some(([k, v]) => !allowed.has(k) || typeof v !== 'boolean')) {
        return jsonResponse({ error: 'Unsupported commerce flag update.' }, 400, req);
      }
      for (const [key, value] of entries) {
        const { data: updated, error } = await db.from('commerce_settings')
          .update({ value_json: value }).eq('key', allowed.get(key)!)
          .select('key').maybeSingle();
        if (error || !updated) {
          console.error('[commerce-coupons] Flag update failed:', error?.code);
          return jsonResponse({ error: 'Commerce flag update failed; review settings.' }, 500, req);
        }
      }
      return jsonResponse({ flags: await loadCommerceFlags(db) }, 200, req);
    }

    if (action === 'update-price') {
      const priceId = String(body.priceId ?? '').trim();
      const offer = safeInt(body.offerAmountMinor, -1);
      const reference = safeInt(body.referenceAmountMinor, -1);
      const pricingMode = String(body.pricingMode ?? '');
      const reason = String(body.reason ?? '').trim();
      if (
        !priceId || offer <= 0 || reference < offer ||
        !Number.isSafeInteger(offer) || !Number.isSafeInteger(reference) ||
        !['standard', 'introductory_launch', 'promotional'].includes(pricingMode) ||
        reason.length < 3 || reason.length > 250
      ) return jsonResponse({ error: 'Invalid price update parameters.' }, 400, req);

      const { data: previous, error: lookupError } = await db
        .from('membership_prices').select('*').eq('id', priceId).eq('is_active', true).single();
      if (lookupError || !previous) return jsonResponse({ error: 'Active price not found.' }, 404, req);

      const nowIso = new Date().toISOString();
      const { data: updated, error: updateError } = await db.from('membership_prices')
        .update({
          reference_amount_minor: reference,
          offer_amount_minor: offer,
          pricing_mode: pricingMode,
          updated_at: nowIso,
        })
        .eq('id', priceId)
        .eq('updated_at', previous.updated_at)
        .select('*').maybeSingle();
      if (updateError || !updated) return jsonResponse({ error: 'Price could not be updated; refresh and retry.' }, 409, req);

      // Append compliance history; fail visibly if the audit row cannot be saved.
      const { error: historyError } = await db.from('membership_price_history').insert({
        plan_code: updated.plan_code,
        region_code: updated.region_code,
        currency: updated.currency,
        actual_charged_amount_minor: offer,
        reference_amount_minor: reference,
        recorded_at: nowIso,
        change_reason: reason,
      });
      if (historyError) {
        console.error('[commerce-coupons] Price history insert failed:', historyError.code);
        return jsonResponse({ error: 'Price was updated, but the history record failed. Contact support before making another change.' }, 500, req);
      }
      return jsonResponse({ price: updated }, 200, req);
    }

    if (action === 'list') {
      const [campaigns, codes, redemptions] = await Promise.all([
        db.from('coupon_campaigns').select('*').order('created_at', { ascending: false }),
        db.from('coupon_codes').select('*'),
        db.from('coupon_redemptions').select('*').order('redeemed_at', { ascending: false }),
      ]);
      if (campaigns.error || codes.error || redemptions.error) {
        return jsonResponse({ error: 'Unable to load shared coupon records.' }, 500, req);
      }
      return jsonResponse({
        campaigns: campaigns.data ?? [],
        codes: codes.data ?? [],
        redemptions: redemptions.data ?? [],
      }, 200, req);
    }

    if (action === 'create') {
      const raw = body.campaign as Record<string, unknown> | undefined;
      if (!raw) return jsonResponse({ error: 'Campaign is required.' }, 400, req);
      const name = String(raw.name ?? '').trim();
      const codeMode = String(raw.codeMode ?? '');
      const discountType = String(raw.discountType ?? '');
      const discountValue = safeInt(raw.discountValue, 0);
      const startsAt = String(raw.startsAt ?? '');
      const expiresAt = String(raw.expiresAt ?? '');
      const plans = raw.applicablePlanCodes;
      if (
        name.length < 2 || name.length > 120 ||
        !['shared', 'bulk_unique'].includes(codeMode) ||
        !['percentage', 'fixed_minor'].includes(discountType) ||
        discountValue <= 0 || (discountType === 'percentage' && discountValue > 100) ||
        !Number.isFinite(Date.parse(startsAt)) || !Number.isFinite(Date.parse(expiresAt)) ||
        Date.parse(expiresAt) <= Date.parse(startsAt) ||
        !Array.isArray(plans) || !plans.length ||
        plans.some(p => !['pro_monthly', 'pro_quarterly', 'pro_annual'].includes(String(p))) ||
        !['ALL', 'IN', 'INTL'].includes(String(raw.regionScope ?? 'ALL')) ||
        !['all', 'new_users_only', 'returning_users_only', 'specific_users'].includes(String(raw.audienceRule ?? 'all'))
      ) return jsonResponse({ error: 'Invalid campaign configuration.' }, 400, req);
      const count = codeMode === 'shared' ? 1 : safeInt(body.bulkCount, 0);
      if (count < 1 || count > 100) return jsonResponse({ error: 'Bulk generation supports 1–100 codes.' }, 400, req);
      const shared = String(body.sharedCode ?? name).trim().toUpperCase().replace(/\\s+/g, '');
      const prefix = String(body.bulkPrefix ?? 'ZUSTUDY').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
      if (codeMode === 'shared' && !/^[A-Z0-9_-]{3,64}$/.test(shared)) {
        return jsonResponse({ error: 'Coupon code must be 3–64 letters, digits, underscores or dashes.' }, 400, req);
      }
      const payload = {
        name, description: String(raw.description ?? '').slice(0, 300),
        code_mode: codeMode, discount_type: discountType, discount_value: discountValue,
        max_discount_minor: raw.maxDiscountMinor == null ? null : safeInt(raw.maxDiscountMinor, 0),
        min_purchase_minor: safeInt(raw.minPurchaseMinor, 0),
        region_scope: String(raw.regionScope ?? 'ALL'),
        currency_scope: raw.currencyScope ?? null,
        applicable_plan_codes: plans,
        audience_rule: String(raw.audienceRule ?? 'all'),
        allowed_user_ids: raw.allowedUserIds ?? [],
        max_total_redemptions: raw.maxTotalRedemptions == null ? null : safeInt(raw.maxTotalRedemptions, 0),
        max_redemptions_per_user: safeInt(raw.maxRedemptionsPerUser, 1),
        starts_at: startsAt, expires_at: expiresAt,
        status: String(raw.status ?? 'draft'), created_by: user.id,
      };
      if (
        payload.min_purchase_minor < 0 ||
        (payload.max_total_redemptions !== null && payload.max_total_redemptions <= 0) ||
        payload.max_redemptions_per_user <= 0 ||
        !['draft', 'scheduled', 'active', 'paused', 'expired', 'archived'].includes(payload.status)
      ) return jsonResponse({ error: 'Invalid campaign limits or status.' }, 400, req);

      const { data: campaign, error: createErr } = await db.from('coupon_campaigns')
        .insert(payload).select('*').single();
      if (createErr || !campaign) return jsonResponse({ error: 'Unable to create campaign (check server logs or duplicate data).' }, 400, req);
      const codes = Array.from({ length: count }, () => ({
        campaign_id: campaign.id,
        code: codeMode === 'shared' ? shared : `${prefix}-${crypto.randomUUID().replace(/-/g, '').slice(0,12).toUpperCase()}`,
        max_redemptions: codeMode === 'shared' ? payload.max_total_redemptions : 1,
        redeemed_count: 0, is_active: true,
      }));
      const { data: insertedCodes, error: codeErr } = await db.from('coupon_codes')
        .insert(codes).select('*');
      if (codeErr || !insertedCodes) {
        await db.from('coupon_campaigns').delete().eq('id', campaign.id);
        return jsonResponse({ error: 'Coupon code already exists or failed to save; campaign was rolled back.' }, 409, req);
      }
      return jsonResponse({ campaign, codes: insertedCodes }, 200, req);
    }

    if (action === 'update') {
      const campaignId = String(body.campaignId ?? '');
      const status = String(body.status ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(campaignId) ||
          !['draft','scheduled','active','paused','expired','archived'].includes(status)) {
        return jsonResponse({ error: 'Invalid campaign or status.' }, 400, req);
      }
      const { data, error } = await db.from('coupon_campaigns')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', campaignId).select('*').maybeSingle();
      if (error || !data) return jsonResponse({ error: 'Campaign update failed.' }, 404, req);
      return jsonResponse({ campaign: data }, 200, req);
    }
    return jsonResponse({ error: 'Unknown coupon operation.' }, 400, req);
  } catch (e) {
    console.error('[commerce-coupons] error', e);
    return jsonResponse({ error: 'Coupon service unavailable.' }, 500, req);
  }
});
