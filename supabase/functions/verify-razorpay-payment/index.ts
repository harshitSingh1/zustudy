// Edge Function: verify-razorpay-payment
// Verifies Razorpay HMAC-SHA256 signature on razorpay_order_id|razorpay_payment_id,
// fetches live payment status from Razorpay API to confirm capture + exact amount/currency match,
// atomically transitions order status (preventing concurrent double-activation with webhook),
// converts coupon holds, and activates/extends Pro membership in public.user_membership_entitlements.

import {
  buildCorsHeaders,
  computeHmacSha256Hex,
  getAuthenticatedUser,
  getServiceSupabase,
  jsonResponse,
  timingSafeEqual,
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
    const razorpayOrderId = String(body.razorpay_order_id || '').trim();
    const razorpayPaymentId = String(body.razorpay_payment_id || '').trim();
    const razorpaySignature = String(body.razorpay_signature || '').trim();

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return jsonResponse(
        { error: 'Missing required payment verification parameters.' },
        400,
        req,
      );
    }

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!keyId || !keySecret) {
      return jsonResponse(
        { error: 'Payment gateway credentials are not configured on the server.' },
        503,
        req,
      );
    }

    // 1. Verify HMAC-SHA256 signature in constant time
    const expectedSignature = await computeHmacSha256Hex(
      keySecret,
      `${razorpayOrderId}|${razorpayPaymentId}`,
    );
    const sigValid = timingSafeEqual(
      expectedSignature.toLowerCase(),
      razorpaySignature.toLowerCase(),
    );
    if (!sigValid) {
      return jsonResponse({ error: 'Invalid payment signature.' }, 400, req);
    }

    const supabase = getServiceSupabase();
    const { data: order } = await supabase
      .from('membership_purchase_orders')
      .select('*, membership_plans(duration_months)')
      .eq('razorpay_order_id', razorpayOrderId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!order) {
      return jsonResponse(
        { error: 'Purchase order not found for current user.' },
        404,
        req,
      );
    }

    // A refunded or cancelled purchase must never be reactivated by a late client callback.
    if (order.status === 'refunded' || order.status === 'cancelled') {
      return jsonResponse({ error: 'This purchase is no longer eligible for activation.' }, 409, req);
    }
    // Do not early-return for an order already marked paid: an earlier delivery
    // may have updated order status but failed before applying membership.
    // Reverify the payment and recover idempotently via the membership RPC.

    // 2. Confirm payment capture status, order_id, amount, and currency directly with Razorpay
    const authToken = btoa(`${keyId}:${keySecret}`);
    const payRes = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}`,
      {
        headers: { Authorization: `Basic ${authToken}` },
      },
    );
    if (!payRes.ok) {
      console.error('[verify-razorpay-payment] Razorpay lookup failed:', payRes.status);
      return jsonResponse(
        { error: 'Unable to confirm payment status with gateway.' },
        502,
        req,
      );
    }

    const paymentObj = await payRes.json();
    if (
      paymentObj.status !== 'captured' ||
      paymentObj.order_id !== razorpayOrderId ||
      Number(paymentObj.amount) !== Number(order.final_amount_minor) ||
      String(paymentObj.currency).toUpperCase() !==
        String(order.currency).toUpperCase()
    ) {
      return jsonResponse(
        { error: 'Payment is not captured or does not match order amount/currency.' },
        400,
        req,
      );
    }

    // 3. Record payment idempotently
    const nowIso = new Date().toISOString();
    const { error: recordError } = await supabase.from('membership_payment_records').upsert(
      {
        order_id: order.id,
        user_id: user.id,
        gateway: 'razorpay',
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature_verified: true,
        payment_method: paymentObj.method ?? null,
        amount_minor: Number(order.final_amount_minor),
        currency: order.currency,
        status: 'captured',
        raw_payload: paymentObj,
        verified_at: nowIso,
      },
      { onConflict: 'razorpay_payment_id' },
    );
    if (recordError) {
      console.error('[verify-razorpay-payment] Payment record persistence failed:', recordError.code);
      return jsonResponse({ error: 'Payment verified but record persistence failed. Please retry.' }, 500, req);
    }

    // 4. Atomic conditional order transition (prevents race with simultaneous webhook)
    const { data: transitionedOrder, error: transitionError } = await supabase
      .from('membership_purchase_orders')
      .update({
        status: 'paid',
        razorpay_payment_id: razorpayPaymentId,
        completed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', order.id)
      .in('status', ['pending_payment', 'failed'])
      .select('id')
      .maybeSingle();

    if (transitionError) {
      console.error('[verify-razorpay-payment] Order transition failed:', transitionError.code);
      return jsonResponse({ error: 'Payment verified but order update failed. Please retry.' }, 500, req);
    }
    if (!transitionedOrder) {
      // A concurrent webhook may have completed or refunded the order.
      // Never grant access unless the current persisted state is still paid.
      const { data: currentOrder, error: currentOrderError } = await supabase
        .from('membership_purchase_orders')
        .select('status')
        .eq('id', order.id)
        .single();
      if (currentOrderError || currentOrder?.status !== 'paid') {
        return jsonResponse({ error: 'Order was changed during verification. Please retry.' }, 409, req);
      }
    }
    // Whether this request updated the order or a concurrent webhook did, 
    // complete all remaining idempotent steps before returning success.

    // 5. Convert coupon reservation hold to finalized redemption
    if (order.coupon_code_id) {
      const { data: converted, error: couponError } = await supabase.rpc(
        'convert_coupon_hold_to_redemption',
        { p_order_id: order.id },
      );
      if (couponError || converted?.converted !== true) {
        console.error('[verify-razorpay-payment] Coupon conversion failed:', couponError?.code);
        return jsonResponse({ error: 'Payment verified but coupon finalization failed. Please retry.' }, 500, req);
      }
    }

    // 6. Activate/extend Pro period idempotently in PostgreSQL
    const durationMonths = Number(order.membership_plans?.duration_months ?? 1);
    const { data: entitlement, error: rpcError } = await supabase.rpc(
      'activate_pro_membership_period',
      {
        p_user_id: user.id,
        p_plan_code: order.plan_code,
        p_duration_months: durationMonths,
        p_source: 'payment',
        p_order_id: order.id,
        p_granted_by: null,
        p_reason: `Verified Razorpay payment ${razorpayPaymentId}`,
      },
    );

    if (rpcError) {
      console.error('[verify-razorpay-payment] Activation RPC error:', rpcError.code);
      return jsonResponse(
        { error: 'Payment was verified, but membership activation encountered a server error. Please contact support.' },
        500,
        req,
      );
    }

    return jsonResponse(
      {
        verified: true,
        alreadyProcessed: Boolean(entitlement?.already_processed),
        orderId: order.id,
        entitlement,
      },
      200,
      req,
    );
  } catch (err) {
    console.error('[verify-razorpay-payment] Unhandled error:', err);
    return jsonResponse({ error: 'Payment verification failed.' }, 500, req);
  }
});
