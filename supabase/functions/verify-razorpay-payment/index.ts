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
    if (paymentObj.status === 'authorized' && paymentObj.order_id === razorpayOrderId && Number(paymentObj.amount) === Number(order.final_amount_minor) && String(paymentObj.currency).toUpperCase() === String(order.currency).toUpperCase()) {
      return jsonResponse({ error: 'Payment authorized; capture is pending. Do not pay again. Check membership status shortly.' }, 409, req);
    }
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

    const { data: result, error: finalizeError } = await supabase.rpc('finalize_razorpay_capture', {
      p_order_id: order.id, p_payment_id: razorpayPaymentId,
      p_amount_minor: Number(paymentObj.amount), p_currency: String(paymentObj.currency).toUpperCase(),
      p_method: paymentObj.method ?? null, p_payload: paymentObj,
    });
    if (finalizeError || !result) {
      console.error('[verify-razorpay-payment] Finalization failed:', finalizeError?.code);
      return jsonResponse({ error: 'Payment captured; membership verification pending. Do not pay again.' }, 500, req);
    }
    if (result.ignored || result.verified !== true) return jsonResponse({ error: 'Purchase no longer eligible for activation.' }, 409, req);
    return jsonResponse({ verified: true, alreadyProcessed: Boolean(result.entitlement?.already_processed), orderId: order.id, entitlement: result.entitlement }, 200, req);
  } catch (err) {
    console.error('[verify-razorpay-payment] Unhandled error:', err);
    return jsonResponse({ error: 'Payment verification failed.' }, 500, req);
  }
});
