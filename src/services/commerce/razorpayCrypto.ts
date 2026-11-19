/**
 * HMAC-SHA256 verification utilities mirroring Razorpay Standard Checkout
 * and Razorpay Webhook signature verification using standard Web Crypto API.
 */

export async function computeHmacSha256Hex(
  secret: string,
  payload: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(payload);

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('Web Crypto API is unavailable in this runtime.');
  }

  const cryptoKey = await cryptoObj.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const signatureBuffer = await cryptoObj.subtle.sign('HMAC', cryptoKey, messageData);
  const bytes = new Uint8Array(signatureBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies Razorpay Checkout signature: HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret)
 */
export async function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): Promise<boolean> {
  if (
    !params.razorpayOrderId ||
    !params.razorpayPaymentId ||
    !params.razorpaySignature ||
    !params.keySecret
  ) {
    return false;
  }
  const expected = await computeHmacSha256Hex(
    params.keySecret,
    `${params.razorpayOrderId}|${params.razorpayPaymentId}`,
  );
  return timingSafeEqualStrings(
    expected.toLowerCase(),
    params.razorpaySignature.trim().toLowerCase(),
  );
}

/**
 * Verifies Razorpay Webhook signature against exact raw payload string.
 */
export async function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string;
  webhookSecret: string;
}): Promise<boolean> {
  if (!params.rawBody || !params.signatureHeader || !params.webhookSecret) {
    return false;
  }
  const expected = await computeHmacSha256Hex(params.webhookSecret, params.rawBody);
  return timingSafeEqualStrings(
    expected.toLowerCase(),
    params.signatureHeader.trim().toLowerCase(),
  );
}
