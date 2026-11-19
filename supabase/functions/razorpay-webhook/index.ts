// Edge Function: razorpay-webhook
// Verifies raw X-Razorpay-Signature header using RAZORPAY_WEBHOOK_SECRET,
// deduplicates event IDs in payment_webhook_events, handles payment.captured, order.paid,
// payment.failed, and refund.processed idempotently with out-of-order state protection.

import {
  computeHmacSha256Hex,
  corsHeaders,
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
    const rawBody = await req.text();
    const signatureHeader = req.headers.get('x-razorpay-signature') || '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');

    if (!webhookSecret) {
      return jsonResponse({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured.' }, 503);
    }

    const expected = await computeHmacSha256Hex(webhookSecret, rawBody);
    const sigValid = timingSafeEqual(
      expected.toLowerCase(),
      signatureHeader.trim().toLowerCase(),
    );

    const payload = JSON.parse(rawBody);
    const eventType = String(payload.event || 'unknown');
    const eventId = String(
      req.headers.get('x-razorpay-event-id') ||
        `${eventType}:${payload?.payload?.payment?.entity?.id || payload?.payload?.order?.entity?.id || Date.now()}`,
    );

    const supabase = getServiceSupabase();

    // Deduplicate event ID
    const { data: existing } = await supabase
      .from('payment_webhook_events')
      .select('id, processed')
      .eq('event_id', eventId)
      .maybeSingle();

    if (existing) {
      return jsonResponse({ received: true, deduplicated: true });
    }

    await supabase.from('payment_webhook_events').insert({
      provider: 'razorpay',
      event_id: eventId,
      event_type: eventType,
      signature_valid: sigValid,
      processed: false,
      payload,
    });

    if (!sigValid) {
      return jsonResponse({ error: 'Invalid Razorpay webhook signature.' }, 401);
    }

    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
    const razorpayPaymentId = paymentEntity?.id || null;

    if (razorpayOrderId) {
      const { data: order } = await supabase
        .from('membership_purchase_orders')
        .select('*, membership_plans(duration_months)')
        .eq('razorpay_order_id', razorpayOrderId)
        .maybeSingle();

      if (order) {
        const nowIso = new Date().toISOString();
        if (eventType === 'payment.captured' || eventType === 'order.paid') {
          if (order.status !== 'paid') {
            await supabase.from('membership_payment_records').upsert(
              {
                order_id: order.id,
                user_id: order.user_id,
                gateway: 'razorpay',
                razorpay_order_id: razorpayOrderId,
                razorpay_payment_id: razorpayPaymentId,
                razorpay_signature_verified: true,
                payment_method: paymentEntity?.method ?? null,
                amount_minor: Number(order.final_amount_minor),
                currency: order.currency,
                status: 'captured',
                raw_payload: payload,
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
            await supabase.rpc('activate_pro_membership_period', {
              p_user_id: order.user_id,
              p_plan_code: order.plan_code,
              p_duration_months: durationMonths,
              p_source: 'payment',
              p_order_id: order.id,
              p_granted_by: null,
              p_reason: `Activated via verified Razorpay webhook (${eventType})`,
            });
          }
        } else if (eventType === 'payment.failed') {
          // Out-of-order protection: never overwrite an already paid order
          if (order.status !== 'paid') {
            await supabase
              .from('membership_purchase_orders')
              .update({ status: 'failed', updated_at: nowIso })
              .eq('id', order.id);
            await supabase
              .from('coupon_reservation_holds')
              .update({ status: 'released' })
              .eq('order_id', order.id)
              .eq('status', 'held');
          }
        } else if (eventType === 'refund.processed') {
          await supabase
            .from('membership_purchase_orders')
            .update({ status: 'refunded', updated_at: nowIso })
            .eq('id', order.id);
        }
      }
    }

    await supabase
      .from('payment_webhook_events')
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq('event_id', eventId);

    return jsonResponse({ received: true, processed: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Webhook processing failed.' },
      500,
    );
  }
});
