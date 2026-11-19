// Shared utilities for ZUSTUDY Commerce & Razorpay Supabase Edge Functions.
// Runs on Deno Edge Runtime; never exposes secret keys to the frontend.

// @ts-expect-error Deno URL import resolved by Supabase Edge Runtime
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
};

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-razorpay-signature',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

export function getServiceSupabase() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getAuthenticatedUser(req: Request) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return null;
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
  return clean === 'IN'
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

export async function loadCommerceFlags(supabase: ReturnType<typeof getServiceSupabase>) {
  const { data } = await supabase
    .from('commerce_settings')
    .select('key, value_json');
  const map = new Map<string, unknown>(
    (data ?? []).map((row: { key: string; value_json: unknown }) => [
      row.key,
      row.value_json,
    ]),
  );

  return {
    commerceLiveEnabled:
      Deno.env.get('COMMERCE_LIVE_ENABLED') === 'true' ||
      map.get('COMMERCE_LIVE_ENABLED') === true,
    razorpayInternationalEnabled:
      Deno.env.get('RAZORPAY_INTERNATIONAL_ENABLED') === 'true' ||
      map.get('RAZORPAY_INTERNATIONAL_ENABLED') === true,
    enableSubscriptionCoinRedemption:
      Deno.env.get('ENABLE_SUBSCRIPTION_COIN_REDEMPTION') !== 'false' &&
      map.get('ENABLE_SUBSCRIPTION_COIN_REDEMPTION') === true,
    gstEnabled: map.get('GST_ENABLED') === true,
    gstRateBps: Number(map.get('GST_RATE_BPS') ?? 1800),
    gstPricesInclusive: map.get('GST_PRICES_INCLUSIVE') !== false,
  };
}
