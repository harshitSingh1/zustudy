// Edge Function: get-checkout-summary
// Detects country from request headers, validates billing region, computes server-authoritative
// minor-unit pricing, promotions, optional coupon discount, tax breakdown, and gateway status.

import {
  corsHeaders,
  detectCountryFromRequest,
  getAuthenticatedUser,
  getServiceSupabase,
  jsonResponse,
  loadCommerceFlags,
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
    const body = req.method === 'POST' ? await req.json() : {};
    const planCode = String(body.planCode || 'pro_annual');
    const detectedCountry = detectCountryFromRequest(req);
    const billingCountry = String(body.billingCountry || detectedCountry).toUpperCase();
    const { regionCode, currency } = resolveRegionFromCountry(billingCountry);

    const supabase = getServiceSupabase();
    const flags = await loadCommerceFlags(supabase);
    const user = await getAuthenticatedUser(req);

    const { data: plan, error: planError } = await supabase
      .from('membership_plans')
      .select('*')
      .eq('code', planCode)
      .eq('is_active', true)
      .single();

    if (planError || !plan) {
      return jsonResponse({ error: 'Selected membership plan not found.' }, 404);
    }

    const { data: price, error: priceError } = await supabase
      .from('membership_prices')
      .select('*')
      .eq('plan_code', planCode)
      .eq('region_code', regionCode)
      .eq('currency', currency)
      .eq('is_active', true)
      .single();

    if (priceError || !price) {
      return jsonResponse({ error: 'Regional pricing unavailable for this plan.' }, 404);
    }

    const nowIso = new Date().toISOString();
    const { data: promos } = await supabase
      .from('membership_promotions')
      .select('*')
      .in('status', ['active', 'scheduled'])
      .lte('starts_at', nowIso)
      .gte('ends_at', nowIso)
      .order('priority', { ascending: false });

    const activePromo = (promos ?? []).find(
      (p: { region_code: string; plan_codes: string[] }) =>
        (p.region_code === 'ALL' || p.region_code === regionCode) &&
        Array.isArray(p.plan_codes) &&
        p.plan_codes.includes(planCode),
    );

    let effectiveMinor = Number(price.offer_amount_minor);
    let promotionDiscountMinor = 0;
    if (activePromo) {
      if (activePromo.discount_type === 'percentage') {
        promotionDiscountMinor = Math.floor(
          (effectiveMinor * Math.min(100, Number(activePromo.discount_value))) / 100,
        );
        effectiveMinor = Math.max(0, effectiveMinor - promotionDiscountMinor);
      } else if (activePromo.discount_type === 'fixed_minor') {
        promotionDiscountMinor = Math.min(effectiveMinor, Number(activePromo.discount_value));
        effectiveMinor = Math.max(0, effectiveMinor - promotionDiscountMinor);
      } else if (activePromo.discount_type === 'override_minor') {
        const overrideVal = Number(activePromo.discount_value);
        if (overrideVal >= 0 && overrideVal < effectiveMinor) {
          promotionDiscountMinor = effectiveMinor - overrideVal;
          effectiveMinor = overrideVal;
        }
      }
    }

    let gatewayAvailable = true;
    let gatewayNotice: string | null = null;
    if (regionCode === 'INTL' && !flags.razorpayInternationalEnabled) {
      gatewayAvailable = false;
      gatewayNotice =
        'International USD checkout is not yet enabled on Razorpay. International pricing is displayed in USD and will never silently charge INR.';
    } else if (!flags.commerceLiveEnabled && effectiveMinor > 0) {
      gatewayAvailable = false;
      gatewayNotice =
        'Live checkout is disabled (COMMERCE_LIVE_ENABLED=false) until payment credentials and legal approvals are finalized.';
    }

    let taxAmountMinor = 0;
    let subtotalMinor = effectiveMinor;
    let finalAmountMinor = effectiveMinor;
    const taxRateBps = flags.gstEnabled && currency === 'INR' ? flags.gstRateBps : 0;

    if (taxRateBps > 0 && effectiveMinor > 0) {
      if (flags.gstPricesInclusive) {
        subtotalMinor = Math.round((effectiveMinor * 10000) / (10000 + taxRateBps));
        taxAmountMinor = effectiveMinor - subtotalMinor;
      } else {
        taxAmountMinor = Math.round((effectiveMinor * taxRateBps) / 10000);
        finalAmountMinor = subtotalMinor + taxAmountMinor;
      }
    }

    return jsonResponse({
      userId: user?.id ?? null,
      planCode,
      detectedCountry,
      billingCountry,
      regionCode,
      currency,
      gatewayAvailable,
      gatewayNotice,
      listAmountMinor: Number(price.reference_amount_minor),
      baseOfferAmountMinor: Number(price.offer_amount_minor),
      promotionId: activePromo?.id ?? null,
      promotionName: activePromo?.name ?? null,
      promotionDiscountMinor,
      subtotalMinor,
      taxAmountMinor,
      taxRateBps,
      taxInclusive: flags.gstPricesInclusive,
      finalAmountMinor,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to calculate checkout summary.' },
      500,
    );
  }
});
