// Edge Function: verify-razorpay-payment
// Verifies Razorpay HMAC-SHA256 signature on razorpay_order_id|razorpay_payment_id,
// fetches live payment status from Razorpay API to confirm capture, and atomically
// activates/extends Pro membership in public.user_membership_entitlements.

import {
  computeHmacSha256Hex,
  corsHeaders,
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
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }

    const body = await req.json();
    const razorpayOrderId = String(body.razorpay_order_id || '');
    const razorpayPaymentId = String(body.razorpay_payment_id || '');
    const razorpaySignature = String(body.razorpay_signature || '');

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return jsonResponse({ error: 'Missing required Razorpay payment parameters.' }, 400);
    }

    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!keyId || !keySecret) {
      return jsonResponse({ error: 'Razorpay credentials not configured on server.' }, 503);
    }

    // 1. Verify HMAC-SHA256 signature
    const expectedSignature = await computeHmacSha256Hex(
      keySecret,
      `${razorpayOrderId}|${razorpayPaymentId}`,
    );
    const sigValid = timingSafeEqual(
      expectedSignature.toLowerCase(),
      razorpaySignature.trim().toLowerCase(),
    );
    if (!sigValid) {
      return jsonResponse({ error: 'Invalid payment signature.' }, 400);
    }

    const supabase = getServiceSupabase();
    const { data: order } = await supabase
      .from('membership_purchase_orders')
      .select('*, membership_plans(duration_months)')
      .eq('razorpay_order_id', razorpayOrderId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!order) {
      return jsonResponse({ error: 'Purchase order not found for current user.' }, 404);
    }

    // Idempotency: if order already paid, return existing entitlement safely
    if (order.status === 'paid') {
      const { data: entitlement } = await supabase
        .from('user_membership_entitlements')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      return jsonResponse({ verified: true, alreadyProcessed: true, order, entitlement });
    }

    // 2. Confirm payment capture status directly with Razorpay Payments API
    const authToken = btoa(`${keyId}:${keySecret}`);
    const payRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpayPaymentId}`, {
      headers: { Authorization: `Basic ${authToken}` },
    });
    if (!payRes.ok) {
      return jsonResponse({ error: 'Unable to verify payment status with Razorpay.' }, 502);
    }
    const paymentObj = await payRes.json();
    if (
      paymentObj.status !== 'captured' ||
      paymentObj.order_id !== razorpayOrderId ||
      Number(paymentObj.amount) !== Number(order.final_amount_minor) ||
      String(paymentObj.currency).toUpperCase() !== String(order.currency).toUpperCase()
    ) {
      return jsonResponse(
        { error: 'Payment is not captured or amount/currency does not match order.' },
        400,
      );
    }

    // 3. Record payment & activate Pro period transactionally
    const nowIso = new Date().toISOString();
    await supabase.from('membership_payment_records').upsert(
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

    await supabase
      .from('membership_purchase_orders')
      .update({
        status: 'paid',
        razorpay_payment_id: razorpayPaymentId,
        completed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', order.id);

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
      return jsonResponse({ error: rpcError.message }, 500);
    }

    return jsonResponse({
      verified: true,
      alreadyProcessed: false,
      orderId: order.id,
      entitlement,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Payment verification failed.' },
      500,
    );
  }
});
