// Edge Function: create-razorpay-order
// Recomputes pricing strictly on the server (never trusts client amounts), validates & reserves
// coupon hold atomically via row-locked RPC, supports 100% free scholarship coupons,
// creates a Razorpay one-time prepaid order via Razorpay Orders API, and stores immutable order snapshot.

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
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, req);
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401, req);
    }

    const body = await req.json();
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
    const idempotencyKey = String(
      body.idempotencyKey || `ord_${user.id}_${planCode}_${Date.now()}`,
    ).slice(0, 120);
    const { regionCode, currency } = resolveRegionFromCountry(billingCountry);

    const supabase = getServiceSupabase();
    const flags = await loadCommerceFlags(supabase);

    // Check idempotency strictly scoped to the authenticated user (prevents IDOR)
    const { data: existingOrder } = await supabase
      .from('membership_purchase_orders')
      .select('*')
      .eq('idempotency_key', idempotencyKey)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existingOrder) {
      return jsonResponse(
        {
          order: existingOrder,
          razorpayOrderId: existingOrder.razorpay_order_id,
          razorpayKeyId:
            existingOrder.gateway === 'razorpay'
              ? Deno.env.get('RAZORPAY_KEY_ID') ?? null
              : null,
          amountMinor: Number(existingOrder.final_amount_minor),
          currency: existingOrder.currency,
        },
        200,
        req,
      );
    }

    // 1. Compute authoritative plan price + active promotion server-side
    const pricing = await computeAuthoritativePlanPricing(
      supabase,
      planCode,
      regionCode,
      currency,
    );
    if (!pricing) {
      return jsonResponse(
        { error: 'Pricing unavailable for selected plan and region.' },
        404,
        req,
      );
    }

    // 2. Validate optional coupon strictly against server-computed subtotal
    let couponEval: Awaited<ReturnType<typeof evaluateServerCoupon>> | null =
      null;
    if (rawCouponCode) {
      couponEval = await evaluateServerCoupon({
        supabase,
        rawCouponCode,
        userId: user.id,
        planCode,
        regionCode,
        currency,
        authoritativeSubtotalMinor: pricing.effectiveSubtotalMinor,
      });

      if (!couponEval.valid) {
        return jsonResponse(
          {
            error: couponEval.error || 'Coupon code is not valid.',
            errorCode: couponEval.errorCode || 'invalid_coupon',
          },
          400,
          req,
        );
      }
    }

    const couponDiscountMinor = couponEval?.discountAmountMinor ?? 0;
    const discountedAmountMinor = Math.max(
      0,
      pricing.effectiveSubtotalMinor - couponDiscountMinor,
    );

    // 3. Calculate GST breakdown on server
    const tax = computeServerTaxBreakdown({
      discountedAmountMinor,
      currency,
      gstEnabled: flags.gstEnabled,
      gstRateBps: flags.gstRateBps,
      gstPricesInclusive: flags.gstPricesInclusive,
    });

    const isFreeCouponCheckout = tax.finalAmountMinor === 0;

    // 4. Enforce live & regional gateway flags for any paid checkout
    if (!isFreeCouponCheckout) {
      if (regionCode === 'INTL' && !flags.razorpayInternationalEnabled) {
        return jsonResponse(
          { error: 'International USD Razorpay payments are not yet enabled.' },
          400,
          req,
        );
      }
      if (!flags.commerceLiveEnabled) {
        return jsonResponse(
          {
            error:
              'Live checkout is currently paused while payment verification is in progress.',
          },
          503,
          req,
        );
      }
    }

    let razorpayOrderId: string | null = null;
    let rzpKeyId: string | null = null;

    if (!isFreeCouponCheckout) {
      rzpKeyId = Deno.env.get('RAZORPAY_KEY_ID') ?? null;
      const rzpKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? null;
      if (!rzpKeyId || !rzpKeySecret) {
        return jsonResponse(
          { error: 'Payment gateway is not configured on the server.' },
          503,
          req,
        );
      }

      // Create one-time prepaid Razorpay Order (no mandates / no auto-renew)
      const authToken = btoa(`${rzpKeyId}:${rzpKeySecret}`);
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: tax.finalAmountMinor,
          currency,
          receipt: idempotencyKey.slice(0, 40),
          notes: {
            user_id: user.id,
            plan_code: planCode,
            region_code: regionCode,
            billing_country: billingCountry,
            coupon_code: couponEval?.normalizedCode ?? '',
          },
        }),
      });

      if (!rzpRes.ok) {
        console.error('[create-razorpay-order] Razorpay upstream HTTP', rzpRes.status);
        return jsonResponse(
          { error: 'Unable to initialize payment order with gateway. Please retry.' },
          502,
          req,
        );
      }

      const rzpOrder = await rzpRes.json();
      razorpayOrderId = rzpOrder.id;
    }

    const nowIso = new Date().toISOString();
    const { data: order, error: insertError } = await supabase
      .from('membership_purchase_orders')
      .insert({
        user_id: user.id,
        plan_code: planCode,
        billing_country: billingCountry,
        detected_country: detectedCountry,
        region_code: regionCode,
        currency,
        list_amount_minor: pricing.listAmountMinor,
        base_offer_amount_minor: pricing.baseOfferAmountMinor,
        promotion_id: pricing.activePromotion?.id ?? null,
        promotion_discount_minor: pricing.promotionDiscountMinor,
        coupon_code_id: couponEval?.couponCodeId ?? null,
        coupon_code_snapshot: couponEval?.normalizedCode ?? null,
        coupon_discount_minor: couponDiscountMinor,
        tax_amount_minor: tax.taxAmountMinor,
        tax_rate_bps: tax.taxRateBps,
        final_amount_minor: tax.finalAmountMinor,
        gateway: isFreeCouponCheckout ? 'free_coupon' : 'razorpay',
        razorpay_order_id: razorpayOrderId,
        status: isFreeCouponCheckout ? 'paid' : 'pending_payment',
        idempotency_key: idempotencyKey,
        completed_at: isFreeCouponCheckout ? nowIso : null,
      })
      .select('*')
      .single();

    if (insertError || !order) {
      console.error('[create-razorpay-order] Order insert failed:', insertError?.code);
      return jsonResponse(
        { error: 'Unable to save purchase order. Please retry.' },
        500,
        req,
      );
    }

    // 5. Atomically reserve coupon hold under campaign row lock
    if (couponEval?.valid && couponEval.couponCodeId && couponEval.campaignId) {
      const { data: holdRes, error: holdErr } = await supabase.rpc(
        'reserve_coupon_hold_atomic',
        {
          p_coupon_code_id: couponEval.couponCodeId,
          p_campaign_id: couponEval.campaignId,
          p_user_id: user.id,
          p_order_id: order.id,
          p_hold_minutes: 15,
        },
      );

      if (holdErr || !holdRes?.ok) {
        await supabase
          .from('membership_purchase_orders')
          .update({ status: 'cancelled', updated_at: new Date().toISOString() })
          .eq('id', order.id);

        return jsonResponse(
          {
            error: holdRes?.error || 'Coupon usage limit was just reached.',
            errorCode: holdRes?.error_code || 'usage_limit_reached',
          },
          409,
          req,
        );
      }

      if (isFreeCouponCheckout) {
        const { data: converted, error: conversionError } = await supabase.rpc(
          'convert_coupon_hold_to_redemption',
          { p_order_id: order.id },
        );
        if (conversionError || converted?.converted !== true) {
          console.error('[create-razorpay-order] Coupon conversion failed:', conversionError?.code);
          return jsonResponse(
            { error: 'Coupon redemption could not be finalized. Please contact support before retrying.' },
            500,
            req,
          );
        }
      }
    }

    let activatedEntitlement = null;
    if (isFreeCouponCheckout) {
      const { data: entitlement, error: actErr } = await supabase.rpc(
        'activate_pro_membership_period',
        {
          p_user_id: user.id,
          p_plan_code: planCode,
          p_duration_months: Number(pricing.plan.duration_months ?? 1),
          p_source: 'promo_grant',
          p_order_id: order.id,
          p_granted_by: null,
          p_reason: `100% coupon redemption (${couponEval?.normalizedCode ?? 'COUPON'})`,
        },
      );
      if (actErr) {
        console.error('[create-razorpay-order] Free coupon activation error:', actErr.code);
        return jsonResponse(
          { error: 'Unable to activate scholarship membership. Please contact support.' },
          500,
          req,
        );
      }
      activatedEntitlement = entitlement;
    }

    return jsonResponse(
      {
        order,
        razorpayOrderId,
        razorpayKeyId: rzpKeyId,
        amountMinor: tax.finalAmountMinor,
        currency,
        activatedEntitlement,
      },
      200,
      req,
    );
  } catch (err) {
    console.error('[create-razorpay-order] Unhandled error:', err);
    return jsonResponse(
      { error: 'Unable to create purchase order at this time.' },
      500,
      req,
    );
  }
});
