// Shared utilities for ZUSTUDY Commerce & Razorpay Supabase Edge Functions.
// Runs on Deno Edge Runtime; never exposes secret keys to the frontend.

// @ts-expect-error Deno URL import resolved by Supabase Edge Runtime
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
};

const DEFAULT_ALLOWED_ORIGINS = [
  'https://zustudy.xyz',
  'https://www.zustudy.xyz',
];

const DEV_LOCAL_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

function getAllowedOrigins(): string[] {
  const configured = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const isProd = Deno.env.get('DENO_ENV') === 'production' || Deno.env.get('APP_ENV') === 'production';
  return Array.from(
    new Set([
      ...DEFAULT_ALLOWED_ORIGINS,
      ...configured,
      ...(isProd ? [] : DEV_LOCAL_ORIGINS),
    ]),
  );
}

/**
 * Builds strict origin-allowlisted CORS headers for authenticated endpoints.
 * Falls back to primary production origin when the request omits Origin (e.g. server-to-server).
 */
export function buildCorsHeaders(req?: Request): Record<string, string> {
  const requestOrigin = req?.headers.get('Origin')?.trim() ?? '';
  const allowedOrigins = getAllowedOrigins();
  const allowOrigin =
    requestOrigin && allowedOrigins.includes(requestOrigin)
      ? requestOrigin
      : DEFAULT_ALLOWED_ORIGINS[0];

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-razorpay-signature',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
}

export function jsonResponse(
  body: unknown,
  status = 200,
  req?: Request,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      'Content-Type': 'application/json',
    },
  });
}

export function getServiceSupabase() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('Missing server Supabase configuration.');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getAuthenticatedUser(req: Request) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) return null;
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !anonKey) return null;

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

/**
 * Detects country code from standard edge/CDN headers (Cloudflare, Vercel, Supabase Edge).
 */
export function detectCountryFromRequest(req: Request): string {
  const candidates = [
    req.headers.get('cf-ipcountry'),
    req.headers.get('x-vercel-ip-country'),
    req.headers.get('x-country-code'),
    req.headers.get('x-geo-country'),
  ];
  for (const val of candidates) {
    if (val && /^[A-Za-z]{2}$/.test(val.trim())) {
      return val.trim().toUpperCase();
    }
  }
  return 'IN';
}

export function resolveRegionFromCountry(country: string): {
  regionCode: 'IN' | 'INTL';
  currency: 'INR' | 'USD';
} {
  const clean = (country || 'IN').trim().toUpperCase();
  return clean === 'IN' || clean === 'INDIA'
    ? { regionCode: 'IN', currency: 'INR' }
    : { regionCode: 'INTL', currency: 'USD' };
}

export async function computeHmacSha256Hex(
  secret: string,
  payload: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Loads commerce feature flags with server environment variables as the hard ceiling.
 * A database row can NEVER bypass a server env kill-switch set to false or unset.
 */
export async function loadCommerceFlags(
  supabase: ReturnType<typeof getServiceSupabase>,
) {
  const { data } = await supabase
    .from('commerce_settings')
    .select('key, value_json');
  const map = new Map<string, unknown>(
    (data ?? []).map((row: { key: string; value_json: unknown }) => [
      row.key,
      row.value_json,
    ]),
  );

  const envCommerceLive = Deno.env.get('COMMERCE_LIVE_ENABLED') === 'true';
  const envIntlEnabled = Deno.env.get('RAZORPAY_INTERNATIONAL_ENABLED') === 'true';
  const envSubCoinRedemption =
    Deno.env.get('ENABLE_SUBSCRIPTION_COIN_REDEMPTION') === 'true';

  return {
    // Report the database toggle separately from the effective payment gate.
    // The admin UI must not show a database update as failed when the
    // independent Edge Function environment kill switch remains disabled.
    commerceLiveDatabaseEnabled: map.get('COMMERCE_LIVE_ENABLED') === true,
    commerceLiveEnvironmentEnabled: envCommerceLive,
    commerceLiveEnabled:
      envCommerceLive && map.get('COMMERCE_LIVE_ENABLED') === true,
    razorpayInternationalEnabled:
      envIntlEnabled && map.get('RAZORPAY_INTERNATIONAL_ENABLED') === true,
    enableSubscriptionCoinRedemption:
      envSubCoinRedemption &&
      map.get('ENABLE_SUBSCRIPTION_COIN_REDEMPTION') === true,
    gstEnabled: map.get('GST_ENABLED') === true,
    gstRateBps: Number(map.get('GST_RATE_BPS') ?? 1800),
    gstPricesInclusive: map.get('GST_PRICES_INCLUSIVE') !== false,
  };
}

export interface ServerPricingSnapshot {
  plan: { code: string; duration_months: number; name: string };
  price: {
    reference_amount_minor: number;
    offer_amount_minor: number;
    currency: 'INR' | 'USD';
    region_code: 'IN' | 'INTL';
  };
  activePromotion: { id: string; name: string } | null;
  listAmountMinor: number;
  baseOfferAmountMinor: number;
  promotionDiscountMinor: number;
  effectiveSubtotalMinor: number;
}

/**
 * Computes authoritative plan pricing + highest-priority active promotion on the server.
 * Never trusts client-provided prices or subtotals.
 */
export async function computeAuthoritativePlanPricing(
  supabase: ReturnType<typeof getServiceSupabase>,
  planCode: string,
  regionCode: 'IN' | 'INTL',
  currency: 'INR' | 'USD',
): Promise<ServerPricingSnapshot | null> {
  const { data: plan, error: planError } = await supabase
    .from('membership_plans')
    .select('code, duration_months, name')
    .eq('code', planCode)
    .eq('is_active', true)
    .single();

  if (planError || !plan) return null;

  const { data: price, error: priceError } = await supabase
    .from('membership_prices')
    .select('reference_amount_minor, offer_amount_minor, currency, region_code')
    .eq('plan_code', planCode)
    .eq('region_code', regionCode)
    .eq('currency', currency)
    .eq('is_active', true)
    .single();

  if (priceError || !price) return null;

  const nowIso = new Date().toISOString();
  const { data: promos } = await supabase
    .from('membership_promotions')
    .select('*')
    .in('status', ['active', 'scheduled'])
    .lte('starts_at', nowIso)
    .gte('ends_at', nowIso)
    .order('priority', { ascending: false });

  const activePromo = (promos ?? []).find(
    (p: { region_code: string; plan_codes: string[] }) =>
      (p.region_code === 'ALL' || p.region_code === regionCode) &&
      Array.isArray(p.plan_codes) &&
      p.plan_codes.includes(planCode),
  );

  let effectiveMinor = Number(price.offer_amount_minor);
  let promotionDiscountMinor = 0;
  if (activePromo) {
    if (activePromo.discount_type === 'percentage') {
      promotionDiscountMinor = Math.floor(
        (effectiveMinor * Math.min(100, Number(activePromo.discount_value))) / 100,
      );
      effectiveMinor = Math.max(0, effectiveMinor - promotionDiscountMinor);
    } else if (activePromo.discount_type === 'fixed_minor') {
      promotionDiscountMinor = Math.min(
        effectiveMinor,
        Number(activePromo.discount_value),
      );
      effectiveMinor = Math.max(0, effectiveMinor - promotionDiscountMinor);
    } else if (activePromo.discount_type === 'override_minor') {
      const overrideVal = Number(activePromo.discount_value);
      if (overrideVal >= 0 && overrideVal < effectiveMinor) {
        promotionDiscountMinor = effectiveMinor - overrideVal;
        effectiveMinor = overrideVal;
      }
    }
  }

  return {
    plan,
    price,
    activePromotion: activePromo
      ? { id: activePromo.id, name: activePromo.name }
      : null,
    listAmountMinor: Number(price.reference_amount_minor),
    baseOfferAmountMinor: Number(price.offer_amount_minor),
    promotionDiscountMinor,
    effectiveSubtotalMinor: effectiveMinor,
  };
}

export interface ServerCouponEvaluation {
  valid: boolean;
  errorCode?: string;
  error?: string;
  normalizedCode?: string;
  campaignId?: string;
  couponCodeId?: string;
  discountAmountMinor: number;
  finalAmountMinor: number;
}

/**
 * Validates a coupon code strictly against server-computed subtotal, schedule,
 * region, plan, customer eligibility, total limits, active holds, and per-user limits.
 */
export async function evaluateServerCoupon(params: {
  supabase: ReturnType<typeof getServiceSupabase>;
  rawCouponCode: string;
  userId: string;
  planCode: string;
  regionCode: 'IN' | 'INTL';
  currency: 'INR' | 'USD';
  authoritativeSubtotalMinor: number;
}): Promise<ServerCouponEvaluation> {
  const normalizedCode = String(params.rawCouponCode || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');

  if (!normalizedCode) {
    return {
      valid: false,
      errorCode: 'empty_code',
      error: 'Enter a coupon code.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }

  const { data: codeRow } = await params.supabase
    .from('coupon_codes')
    .select('*, coupon_campaigns(*)')
    .eq('code', normalizedCode)
    .eq('is_active', true)
    .maybeSingle();

  if (!codeRow || !codeRow.coupon_campaigns) {
    return {
      valid: false,
      errorCode: 'not_found',
      error: 'Coupon code not found.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }

  const campaign = codeRow.coupon_campaigns;
  const nowMs = Date.now();

  if (!['active', 'scheduled'].includes(campaign.status)) {
    return {
      valid: false,
      errorCode: 'campaign_inactive',
      error: 'Coupon campaign is inactive.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if (nowMs < new Date(campaign.starts_at).getTime()) {
    return {
      valid: false,
      errorCode: 'not_started',
      error: 'Coupon is not active yet.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if (nowMs > new Date(campaign.expires_at).getTime()) {
    return {
      valid: false,
      errorCode: 'expired',
      error: 'Coupon code has expired.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if (campaign.region_scope !== 'ALL' && campaign.region_scope !== params.regionCode) {
    return {
      valid: false,
      errorCode: 'region_mismatch',
      error: 'Coupon is not valid in this region.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if (campaign.currency_scope && campaign.currency_scope !== params.currency) {
    return {
      valid: false,
      errorCode: 'currency_mismatch',
      error: 'Coupon currency mismatch.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if (
    !Array.isArray(campaign.applicable_plan_codes) ||
    !campaign.applicable_plan_codes.includes(params.planCode)
  ) {
    return {
      valid: false,
      errorCode: 'plan_not_eligible',
      error: 'Coupon is not eligible for this plan.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if (params.authoritativeSubtotalMinor < Number(campaign.min_purchase_minor || 0)) {
    return {
      valid: false,
      errorCode: 'min_purchase_not_met',
      error: 'Minimum purchase requirement not met.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if (codeRow.assigned_user_id && codeRow.assigned_user_id !== params.userId) {
    return {
      valid: false,
      errorCode: 'audience_not_eligible',
      error: 'Coupon is assigned to another account.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }

  const nowIso = new Date().toISOString();
  const [
    { count: totalRedemptions },
    { count: activeHolds },
    { count: userRedemptions },
    { count: userPaidOrders },
  ] = await Promise.all([
    params.supabase
      .from('coupon_redemptions')
      .select('*', { count: 'exact', head: true })
      .eq('campaign_id', campaign.id),
    params.supabase
      .from('coupon_reservation_holds')
      .select('*', { count: 'exact', head: true })
      .eq('campaign_id', campaign.id)
      .eq('status', 'held')
      .gt('expires_at', nowIso),
    params.supabase
      .from('coupon_redemptions')
      .select('*', { count: 'exact', head: true })
      .eq('campaign_id', campaign.id)
      .eq('user_id', params.userId),
    params.supabase
      .from('membership_purchase_orders')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', params.userId)
      .eq('status', 'paid'),
  ]);

  if (campaign.audience_rule === 'new_customers' && (userPaidOrders ?? 0) > 0) {
    return {
      valid: false,
      errorCode: 'audience_not_eligible',
      error: 'This coupon is reserved for first-time Pro members.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }

  if (
    campaign.max_total_redemptions !== null &&
    (totalRedemptions ?? 0) + (activeHolds ?? 0) >=
      Number(campaign.max_total_redemptions)
  ) {
    return {
      valid: false,
      errorCode: 'usage_limit_reached',
      error: 'Coupon usage limit reached.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }
  if ((userRedemptions ?? 0) >= Number(campaign.max_redemptions_per_user || 1)) {
    return {
      valid: false,
      errorCode: 'per_user_limit_reached',
      error: 'Per-user redemption limit reached.',
      discountAmountMinor: 0,
      finalAmountMinor: params.authoritativeSubtotalMinor,
    };
  }

  let rawDiscount =
    campaign.discount_type === 'percentage'
      ? Math.floor(
          (params.authoritativeSubtotalMinor *
            Math.min(100, Number(campaign.discount_value))) /
            100,
        )
      : Number(campaign.discount_value);

  if (campaign.max_discount_minor !== null) {
    rawDiscount = Math.min(rawDiscount, Number(campaign.max_discount_minor));
  }

  const discountAmountMinor = Math.min(
    params.authoritativeSubtotalMinor,
    Math.max(0, rawDiscount),
  );

  return {
    valid: true,
    normalizedCode,
    campaignId: campaign.id,
    couponCodeId: codeRow.id,
    discountAmountMinor,
    finalAmountMinor: Math.max(
      0,
      params.authoritativeSubtotalMinor - discountAmountMinor,
    ),
  };
}

export function computeServerTaxBreakdown(params: {
  discountedAmountMinor: number;
  currency: 'INR' | 'USD';
  gstEnabled: boolean;
  gstRateBps: number;
  gstPricesInclusive: boolean;
}) {
  let subtotalMinor = params.discountedAmountMinor;
  let taxAmountMinor = 0;
  let finalAmountMinor = params.discountedAmountMinor;
  const taxRateBps =
    params.gstEnabled && params.currency === 'INR' ? params.gstRateBps : 0;

  if (taxRateBps > 0 && params.discountedAmountMinor > 0) {
    if (params.gstPricesInclusive) {
      subtotalMinor = Math.round(
        (params.discountedAmountMinor * 10000) / (10000 + taxRateBps),
      );
      taxAmountMinor = params.discountedAmountMinor - subtotalMinor;
      finalAmountMinor = params.discountedAmountMinor;
    } else {
      taxAmountMinor = Math.round(
        (params.discountedAmountMinor * taxRateBps) / 10000,
      );
      finalAmountMinor = subtotalMinor + taxAmountMinor;
    }
  }

  return {
    subtotalMinor,
    taxAmountMinor,
    taxRateBps,
    finalAmountMinor,
  };
}
