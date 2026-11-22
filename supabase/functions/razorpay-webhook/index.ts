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
          return jsonResponse({ received: true, deduplicated: true }, 200, req);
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
      const orderUserId = String(order.user_id);
      const orderPlanCode = String(order.plan_code);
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

        if (razorpayPaymentId) {
          const { error: paymentRecordError } = await supabase.from('membership_payment_records').upsert(
            {
              order_id: orderId,
              user_id: orderUserId,
              gateway: 'razorpay',
              razorpay_order_id: razorpayOrderId,
              razorpay_payment_id: razorpayPaymentId,
              razorpay_signature_verified: true,
              payment_method:
                typeof paymentEntity?.method === 'string'
                  ? paymentEntity.method
                  : null,
              amount_minor: orderFinalMinor,
              currency: orderCurrency,
              status: 'captured',
              raw_payload: payload,
              verified_at: nowIso,
            },
            { onConflict: 'razorpay_payment_id' },
          );
          if (paymentRecordError) {
            console.error('[razorpay-webhook] Payment record write failed:', paymentRecordError.code);
            return jsonResponse({ error: 'Payment record could not be persisted; delivery must be retried.' }, 500, req);
          }
        }

        // Atomic conditional transition: prevents double-stacking with verify-razorpay-payment
        const { data: transitioned, error: transitionError } = await supabase
          .from('membership_purchase_orders')
          .update({
            status: 'paid',
            razorpay_payment_id: razorpayPaymentId,
            completed_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', orderId)
          .neq('status', 'paid')
          .select('id')
          .maybeSingle();

        if (transitionError) {
          console.error('[razorpay-webhook] Order transition failed:', transitionError.code);
          return jsonResponse({ error: 'Order could not be updated; delivery must be retried.' }, 500, req);
        }

        // Even if the order was marked paid by a prior attempt, ensure that
        // coupon conversion and membership activation completed. Both RPCs
        // are idempotent by order_id.
        if (transitioned || orderStatus === 'paid') {
          if (order.coupon_code_id) {
            const { data: converted, error: conversionError } = await supabase.rpc(
              'convert_coupon_hold_to_redemption',
              { p_order_id: orderId },
            );
            if (conversionError || converted?.converted !== true) {
              console.error('[razorpay-webhook] Coupon conversion failed:', conversionError?.code);
              return jsonResponse({ error: 'Coupon conversion pending; delivery must be retried.' }, 500, req);
            }
          }

          const planMeta = order.membership_plans as { duration_months?: number } | null;
          const durationMonths = Number(planMeta?.duration_months ?? 1);
          const { error: activationError } = await supabase.rpc('activate_pro_membership_period', {
            p_user_id: orderUserId,
            p_plan_code: orderPlanCode,
            p_duration_months: durationMonths,
            p_source: 'payment',
            p_order_id: orderId,
            p_granted_by: null,
            p_reason: `Activated via verified Razorpay webhook (${eventType})`,
          });
          if (activationError) {
            console.error('[razorpay-webhook] Pro activation failed:', activationError.code);
            return jsonResponse({ error: 'Membership activation pending; delivery must be retried.' }, 500, req);
          }
        }
      } else if (eventType === 'payment.failed') {
        // Out-of-order protection: never downgrade an already paid or refunded order
        if (orderStatus !== 'paid' && orderStatus !== 'refunded') {
          await supabase
            .from('membership_purchase_orders')
            .update({ status: 'failed', updated_at: nowIso })
            .eq('id', orderId)
            .neq('status', 'paid');
          await supabase
            .from('coupon_reservation_holds')
            .update({ status: 'released' })
            .eq('order_id', orderId)
            .eq('status', 'held');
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
