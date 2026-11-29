// Edge Function: razorpay-webhook
// Verifies raw X-Razorpay-Signature header using RAZORPAY_WEBHOOK_SECRET BEFORE parsing JSON
// or writing to the database (preventing webhook poisoning & unauthenticated DB write DoS).
// Deduplicates verified event IDs, enforces amount/currency match, performs atomic order
// transitions, converts coupon holds, and revokes membership on refund.processed.

import {
  buildCorsHeaders,
  computeHmacSha256Hex,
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
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
    if (!webhookSecret) {
      return jsonResponse({ error: 'Webhook endpoint is not configured.' }, 503, req);
    }

    const rawBody = await req.text();
    const signatureHeader = (req.headers.get('x-razorpay-signature') || '').trim();

    if (!signatureHeader || !rawBody) {
      return jsonResponse({ error: 'Missing webhook signature or body.' }, 401, req);
    }

    // 1. CRITICAL: Verify HMAC-SHA256 signature on raw body BEFORE JSON.parse or ANY DB write.
    //    Rejecting forged requests immediately eliminates webhook event-ID poisoning & DB write DoS.
    const expected = await computeHmacSha256Hex(webhookSecret, rawBody);
    const sigValid = timingSafeEqual(
      expected.toLowerCase(),
      signatureHeader.toLowerCase(),
    );

    if (!sigValid) {
      return jsonResponse({ error: 'Invalid Razorpay webhook signature.' }, 401, req);
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload.' }, 400, req);
    }

    const eventType = String(payload.event || 'unknown');
    const nestedPayload = (payload.payload ?? {}) as Record<string, { entity?: Record<string, unknown> }>;
    const paymentEntity = nestedPayload?.payment?.entity;
    const orderEntity = nestedPayload?.order?.entity;
    const refundEntity = nestedPayload?.refund?.entity;

    const eventId = String(
      req.headers.get('x-razorpay-event-id') ||
        `${eventType}:${paymentEntity?.id || orderEntity?.id || refundEntity?.id || Date.now()}`,
    );

    const supabase = getServiceSupabase();

    // 2. Deduplicate verified event IDs atomically
    const { data: existing } = await supabase
      .from('payment_webhook_events')
      .select('id, processed')
      .eq('event_id', eventId)
      .maybeSingle();

    if (existing?.processed) {
      return jsonResponse({ received: true, deduplicated: true }, 200, req);
    }

    if (!existing) {
      const { error: insertEventErr } = await supabase
        .from('payment_webhook_events')
        .insert({
          provider: 'razorpay',
          event_id: eventId,
          event_type: eventType,
          signature_valid: true,
          processed: false,
          // Must match public.payment_webhook_events.raw_payload.
          raw_payload: payload,
        });

      if (insertEventErr) {
        if (insertEventErr.code === '23505') {
          // A concurrent request registered this event; let that request process it.
          return jsonResponse({ error: 'Concurrent delivery; retry if not processed.' }, 503, req);
        }
        console.error('[razorpay-webhook] Failed to log webhook event:', insertEventErr.code);
        return jsonResponse({ error: 'Unable to record webhook event.' }, 500, req);
      }
    }
    // A previously failed/unprocessed delivery may be retried safely.
    // The order activation RPC is idempotent by order_id.

    const razorpayOrderId =
      (typeof paymentEntity?.order_id === 'string' && paymentEntity.order_id) ||
      (typeof orderEntity?.id === 'string' && orderEntity.id) ||
      null;
    const razorpayPaymentId =
      (typeof paymentEntity?.id === 'string' && paymentEntity.id) ||
      (typeof refundEntity?.payment_id === 'string' && refundEntity.payment_id) ||
      null;

    let order: Record<string, unknown> | null = null;
    if (razorpayOrderId) {
      const { data } = await supabase
        .from('membership_purchase_orders')
        .select('*, membership_plans(duration_months)')
        .eq('razorpay_order_id', razorpayOrderId)
        .maybeSingle();
      order = data;
    } else if (razorpayPaymentId) {
      const { data } = await supabase
        .from('membership_purchase_orders')
        .select('*, membership_plans(duration_months)')
        .eq('razorpay_payment_id', razorpayPaymentId)
        .maybeSingle();
      order = data;
    }

    if (order) {
      const nowIso = new Date().toISOString();
      const orderId = String(order.id);
      const orderCurrency = String(order.currency);
      const orderFinalMinor = Number(order.final_amount_minor);
      const orderStatus = String(order.status);

      if (eventType === 'payment.captured' || eventType === 'order.paid') {
        // Verify captured amount and currency match the authoritative order snapshot
        const reportedAmount = Number(
          paymentEntity?.amount ?? orderEntity?.amount_paid ?? orderFinalMinor,
        );
        const reportedCurrency = String(
          paymentEntity?.currency ?? orderEntity?.currency ?? orderCurrency,
        ).toUpperCase();

        if (
          reportedAmount !== orderFinalMinor ||
          reportedCurrency !== orderCurrency.toUpperCase()
        ) {
          await supabase
            .from('payment_webhook_events')
            .update({
              processed: true,
              processing_error: 'Amount or currency mismatch between webhook and order.',
              processed_at: nowIso,
            })
            .eq('event_id', eventId);
          return jsonResponse({ received: true, mismatch: true }, 200, req);
        }

        if (!razorpayPaymentId || !paymentEntity || paymentEntity.status !== 'captured' ||
            paymentEntity.order_id !== razorpayOrderId || paymentEntity.amount == null || paymentEntity.currency == null) {
          return jsonResponse({ error: 'Captured payment details required; delivery must be retried.' }, 422, req);
        }
        const { data: result, error: finalizeError } = await supabase.rpc('finalize_razorpay_capture', {
          p_order_id: orderId, p_payment_id: razorpayPaymentId,
          p_amount_minor: reportedAmount, p_currency: reportedCurrency,
          p_method: typeof paymentEntity.method === 'string' ? paymentEntity.method : null,
          p_payload: payload,
        });
        if (finalizeError || !result || (!result.ignored && result.verified !== true)) {
          console.error('[razorpay-webhook] Capture finalization failed:', finalizeError?.code);
          return jsonResponse({ error: 'Capture finalization pending; delivery must be retried.' }, 500, req);
        }
      } else if (eventType === 'payment.failed') {
        // Out-of-order protection: never downgrade an already paid or refunded order
        if (orderStatus === 'pending_payment' || orderStatus === 'failed') {
          const { error: failureError } = await supabase.from('membership_purchase_orders')
            .update({ status: 'failed', updated_at: nowIso }).eq('id', orderId).in('status', ['pending_payment', 'failed']);
          if (failureError) return jsonResponse({ error: 'Failure update pending; retry delivery.' }, 500, req);
          // Preserve coupon hold for another payment attempt on the same order.
        }
      } else if (eventType === 'refund.processed') {
        const { error: refundError } = await supabase.rpc('revoke_membership_period_for_refund', {
          p_order_id: orderId,
          p_reason: `Refund processed via Razorpay webhook (${eventId})`,
        });
        if (refundError) {
          console.error('[razorpay-webhook] Refund revocation failed:', refundError.code);
          return jsonResponse({ error: 'Refund access revocation pending; delivery must be retried.' }, 500, req);
        }
      }
    }

    await supabase
      .from('payment_webhook_events')
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq('event_id', eventId);

    return jsonResponse({ received: true, processed: true }, 200, req);
  } catch (err) {
    console.error('[razorpay-webhook] Unhandled error:', err);
    return jsonResponse({ error: 'Webhook processing failed.' }, 500, req);
  }
});
