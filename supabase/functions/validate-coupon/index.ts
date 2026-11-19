// Edge Function: validate-coupon
// Authoritative server-side coupon validation computing plan price + active promotion
// strictly on the server (never trusts client-supplied orderSubtotalMinor).

import {
  buildCorsHeaders,
  computeAuthoritativePlanPricing,
  evaluateServerCoupon,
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
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ valid: false, error: 'Method not allowed.' }, 405, req);
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonResponse(
        { valid: false, error: 'Authentication required.' },
        401,
        req,
      );
    }

    const body = await req.json();
    const rawCouponCode = String(body.couponCode || '');
    const planCode = String(body.planCode || 'pro_annual').trim();
    const billingCountry = String(body.billingCountry || 'IN').trim();
    const { regionCode, currency } = resolveRegionFromCountry(billingCountry);

    const supabase = getServiceSupabase();

    // Always compute authoritative subtotal server-side (ignore any client orderSubtotalMinor)
    const pricing = await computeAuthoritativePlanPricing(
      supabase,
      planCode,
      regionCode,
      currency,
    );
    if (!pricing) {
      return jsonResponse(
        { valid: false, errorCode: 'plan_unavailable', error: 'Plan pricing unavailable.' },
        404,
        req,
      );
    }

    const evaluation = await evaluateServerCoupon({
      supabase,
      rawCouponCode,
      userId: user.id,
      planCode,
      regionCode,
      currency,
      authoritativeSubtotalMinor: pricing.effectiveSubtotalMinor,
    });

    if (!evaluation.valid) {
      return jsonResponse(
        {
          valid: false,
          errorCode: evaluation.errorCode,
          error: evaluation.error,
        },
        evaluation.errorCode === 'empty_code' ? 400 : 200,
        req,
      );
    }

    return jsonResponse(
      {
        valid: true,
        normalizedCode: evaluation.normalizedCode,
        campaignId: evaluation.campaignId,
        couponCodeId: evaluation.couponCodeId,
        authoritativeSubtotalMinor: pricing.effectiveSubtotalMinor,
        discountAmountMinor: evaluation.discountAmountMinor,
        finalAmountMinor: evaluation.finalAmountMinor,
      },
      200,
      req,
    );
  } catch (err) {
    console.error('[validate-coupon] Unhandled error:', err);
    return jsonResponse(
      { valid: false, error: 'Unable to validate coupon at this time.' },
      500,
      req,
    );
  }
});
