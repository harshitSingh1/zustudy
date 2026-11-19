// Edge Function: get-checkout-summary
// Detects country from request headers, validates billing region, computes server-authoritative
// minor-unit pricing, promotions, optional coupon discount, tax breakdown, and gateway status.

import {
  buildCorsHeaders,
  computeAuthoritativePlanPricing,
  computeServerTaxBreakdown,
  detectCountryFromRequest,
  evaluateServerCoupon,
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
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST' && req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, req);
  }

  try {
    const body = req.method === 'POST' ? await req.json() : {};
    const planCode = String(body.planCode || 'pro_annual').trim();
    const detectedCountry = detectCountryFromRequest(req);
    const billingCountry = String(body.billingCountry || detectedCountry)
      .trim()
      .toUpperCase()
      .slice(0, 12);
    const rawCouponCode =
      typeof body.couponCode === 'string' && body.couponCode.trim().length > 0
        ? body.couponCode.trim()
        : null;
    const { regionCode, currency } = resolveRegionFromCountry(billingCountry);

    const supabase = getServiceSupabase();
    const [flags, user, pricing] = await Promise.all([
      loadCommerceFlags(supabase),
      getAuthenticatedUser(req),
      computeAuthoritativePlanPricing(supabase, planCode, regionCode, currency),
    ]);

    if (!pricing) {
      return jsonResponse(
        { error: 'Selected membership plan or regional pricing not found.' },
        404,
        req,
      );
    }

    let couponEval: Awaited<ReturnType<typeof evaluateServerCoupon>> | null = null;
    if (rawCouponCode && user) {
      couponEval = await evaluateServerCoupon({
        supabase,
        rawCouponCode,
        userId: user.id,
        planCode,
        regionCode,
        currency,
        authoritativeSubtotalMinor: pricing.effectiveSubtotalMinor,
      });
    }

    const couponDiscountMinor = couponEval?.valid
      ? couponEval.discountAmountMinor
      : 0;
    const discountedAmountMinor = Math.max(
      0,
      pricing.effectiveSubtotalMinor - couponDiscountMinor,
    );

    const tax = computeServerTaxBreakdown({
      discountedAmountMinor,
      currency,
      gstEnabled: flags.gstEnabled,
      gstRateBps: flags.gstRateBps,
      gstPricesInclusive: flags.gstPricesInclusive,
    });

    let gatewayAvailable = true;
    let gatewayNotice: string | null = null;
    if (tax.finalAmountMinor > 0) {
      if (regionCode === 'INTL' && !flags.razorpayInternationalEnabled) {
        gatewayAvailable = false;
        gatewayNotice =
          'International USD checkout is not yet enabled on Razorpay. International pricing is displayed in USD and will never silently charge INR.';
      } else if (!flags.commerceLiveEnabled) {
        gatewayAvailable = false;
        gatewayNotice =
          'Live checkout is disabled (COMMERCE_LIVE_ENABLED=false) until payment credentials and legal approvals are finalized.';
      }
    }

    return jsonResponse(
      {
        userId: user?.id ?? null,
        planCode,
        detectedCountry,
        billingCountry,
        regionCode,
        currency,
        gatewayAvailable,
        gatewayNotice,
        listAmountMinor: pricing.listAmountMinor,
        baseOfferAmountMinor: pricing.baseOfferAmountMinor,
        promotionId: pricing.activePromotion?.id ?? null,
        promotionName: pricing.activePromotion?.name ?? null,
        promotionDiscountMinor: pricing.promotionDiscountMinor,
        appliedCouponCode: couponEval?.valid ? couponEval.normalizedCode ?? null : null,
        couponDiscountMinor,
        subtotalMinor: tax.subtotalMinor,
        taxAmountMinor: tax.taxAmountMinor,
        taxRateBps: tax.taxRateBps,
        taxInclusive: flags.gstPricesInclusive,
        finalAmountMinor: tax.finalAmountMinor,
        enableSubscriptionCoinRedemption: flags.enableSubscriptionCoinRedemption,
      },
      200,
      req,
    );
  } catch (err) {
    console.error('[get-checkout-summary] Unhandled error:', err);
    return jsonResponse(
      { error: 'Unable to calculate checkout summary.' },
      500,
      req,
    );
  }
});
