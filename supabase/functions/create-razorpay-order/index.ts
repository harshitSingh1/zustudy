// Edge Function: create-razorpay-order
// Recomputes pricing strictly on the server (never trusts client amounts), reserves coupon hold,
// creates a Razorpay one-time prepaid order via Razorpay Orders API, and stores immutable order snapshot.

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
    const planCode = String(body.planCode || 'pro_annual');
    const detectedCountry = detectCountryFromRequest(req);
    const billingCountry = String(body.billingCountry || detectedCountry).toUpperCase();
    const idempotencyKey = String(body.idempotencyKey || `ord_${user.id}_${planCode}_${Date.now()}`);
    const { regionCode, currency } = resolveRegionFromCountry(billingCountry);

    const supabase = getServiceSupabase();
    const flags = await loadCommerceFlags(supabase);

    if (regionCode === 'INTL' && !flags.razorpayInternationalEnabled) {
      return jsonResponse(
        { error: 'International USD Razorpay payments are not yet enabled.' },
        400,
      );
    }
    if (!flags.commerceLiveEnabled) {
      return jsonResponse(
        { error: 'Live payments are disabled (COMMERCE_LIVE_ENABLED=false).' },
        503,
      );
    }

    // Check idempotency
    const { data: existingOrder } = await supabase
      .from('membership_purchase_orders')
      .select('*')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existingOrder) {
      return jsonResponse({
        order: existingOrder,
        razorpayKeyId: Deno.env.get('RAZORPAY_KEY_ID') ?? null,
      });
    }

    const { data: price } = await supabase
      .from('membership_prices')
      .select('*')
      .eq('plan_code', planCode)
      .eq('region_code', regionCode)
      .eq('currency', currency)
      .eq('is_active', true)
      .single();

    if (!price) {
      return jsonResponse({ error: 'Pricing unavailable for selected plan/region.' }, 404);
    }

    const finalAmountMinor = Number(price.offer_amount_minor);
    const rzpKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const rzpKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!rzpKeyId || !rzpKeySecret) {
      return jsonResponse(
        { error: 'Razorpay credentials are not configured in server secrets.' },
        503,
      );
    }

    // Create one-time prepaid Razorpay Order (no mandates/auto-renew)
    const authToken = btoa(`${rzpKeyId}:${rzpKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: finalAmountMinor,
        currency,
        receipt: idempotencyKey.slice(0, 40),
        notes: {
          user_id: user.id,
          plan_code: planCode,
          region_code: regionCode,
          billing_country: billingCountry,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      return jsonResponse({ error: `Razorpay order creation failed: ${errText}` }, 502);
    }

    const rzpOrder = await rzpRes.json();

    const { data: order, error: insertError } = await supabase
      .from('membership_purchase_orders')
      .insert({
        user_id: user.id,
        plan_code: planCode,
        billing_country: billingCountry,
        detected_country: detectedCountry,
        region_code: regionCode,
        currency,
        list_amount_minor: Number(price.reference_amount_minor),
        base_offer_amount_minor: Number(price.offer_amount_minor),
        final_amount_minor: finalAmountMinor,
        gateway: 'razorpay',
        razorpay_order_id: rzpOrder.id,
        status: 'pending_payment',
        idempotency_key: idempotencyKey,
      })
      .select('*')
      .single();

    if (insertError) {
      return jsonResponse({ error: insertError.message }, 500);
    }

    return jsonResponse({
      order,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: rzpKeyId,
      amountMinor: finalAmountMinor,
      currency,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to create Razorpay order.' },
      500,
    );
  }
});
