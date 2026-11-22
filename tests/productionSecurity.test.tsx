import { setLocalBackendModeForTesting } from '@/lib/supabase/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateInternalRedirectPath } from '@/services/auth/authService';
import { commerceRepository } from '@/services/commerce/commerceRepository';
import { DEFAULT_COMMERCE_FLAGS } from '@/services/commerce/pricingEngine';
import {
  computeHmacSha256Hex,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '@/services/commerce/razorpayCrypto';

describe('Production Security, Payment Integrity & National Launch Guardrails', () => {
  beforeEach(() => {
    setLocalBackendModeForTesting(true);
    localStorage.clear();
    commerceRepository.clearAllForTests();
  });
  afterEach(() => setLocalBackendModeForTesting(false));

  it('enforces safe national launch commerce defaults (all live/international/coin-sub flags OFF)', () => {
    expect(DEFAULT_COMMERCE_FLAGS.commerceLiveEnabled).toBe(false);
    expect(DEFAULT_COMMERCE_FLAGS.razorpayInternationalEnabled).toBe(false);
    expect(DEFAULT_COMMERCE_FLAGS.enableSubscriptionCoinRedemption).toBe(false);

    const snapshot = commerceRepository.getSnapshot();
    expect(snapshot.flags.commerceLiveEnabled).toBe(false);
    expect(snapshot.flags.razorpayInternationalEnabled).toBe(false);
    expect(snapshot.flags.enableSubscriptionCoinRedemption).toBe(false);
  });

  it('prevents forged webhooks from poisoning eventId deduplication for subsequent genuine Razorpay deliveries', async () => {
    const baseNow = new Date('2026-11-19T06:00:00.000Z');
    const created = await commerceRepository.createPurchaseOrder({
      userId: 'student-webhook-guard',
      userEmail: 'guard@zustudy.xyz',
      planCode: 'pro_monthly',
      billingCountry: 'IN',
      allowDevSandboxBypass: true,
      now: baseNow,
    });

    const rzpOrderId = created.order.razorpayOrderId!;
    const sharedEventId = 'evt_razorpay_genuine_001';

    // 1. Attacker sends forged webhook with invalid signature using the same eventId
    const forged = await commerceRepository.processWebhookEvent({
      eventId: sharedEventId,
      eventType: 'payment.captured',
      signatureValid: false,
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: 'pay_forged_001',
      now: baseNow,
    });
    expect(forged.processed).toBe(false);
    expect(forged.deduplicated).toBe(false);
    expect(
      commerceRepository.getSnapshot().entitlementsByUser['student-webhook-guard'],
    ).toBeUndefined();
    expect(commerceRepository.getSnapshot().webhookEvents.length).toBe(0);

    // 2. Genuine Razorpay webhook with valid signature and the same eventId MUST succeed
    const genuine = await commerceRepository.processWebhookEvent({
      eventId: sharedEventId,
      eventType: 'payment.captured',
      signatureValid: true,
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: 'pay_genuine_001',
      now: baseNow,
    });
    expect(genuine.processed).toBe(true);
    expect(genuine.deduplicated).toBe(false);

    const ent = commerceRepository.getSnapshot().entitlementsByUser['student-webhook-guard'];
    expect(ent?.tier).toBe('pro');
    expect(ent?.status).toBe('active');
    expect(ent?.expiresAt).toBe('2026-12-19T06:00:00.000Z');

    // 3. Replaying the genuine eventId is cleanly deduplicated without extending membership
    const replay = await commerceRepository.processWebhookEvent({
      eventId: sharedEventId,
      eventType: 'payment.captured',
      signatureValid: true,
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: 'pay_genuine_001',
      now: baseNow,
    });
    expect(replay.deduplicated).toBe(true);
    expect(
      commerceRepository.getSnapshot().entitlementsByUser['student-webhook-guard']?.expiresAt,
    ).toBe('2026-12-19T06:00:00.000Z');
  });

  it('revokes Pro membership on refund.processed while preserving other unrevoked active Pro periods', async () => {
    const baseNow = new Date('2026-11-19T08:00:00.000Z');
    const userId = 'student-refund-test';

    // Order 1: 1-month Pro paid
    const order1 = await commerceRepository.createPurchaseOrder({
      userId,
      userEmail: 'refund@zustudy.xyz',
      planCode: 'pro_monthly',
      billingCountry: 'IN',
      allowDevSandboxBypass: true,
      idempotencyKey: 'refund-ord-1',
      now: baseNow,
    });
    await commerceRepository.finalizeVerifiedPayment({
      orderId: order1.order.id,
      razorpayOrderId: order1.order.razorpayOrderId!,
      razorpayPaymentId: 'pay_refund_1',
      signatureVerified: true,
      now: baseNow,
    });
    expect(commerceRepository.getSnapshot().entitlementsByUser[userId]?.tier).toBe('pro');

    // Refund Order 1 -> no other active periods remain -> downgraded to free
    await commerceRepository.processWebhookEvent({
      eventId: 'evt_refund_1',
      eventType: 'refund.processed',
      signatureValid: true,
      razorpayOrderId: order1.order.razorpayOrderId!,
      now: new Date('2026-11-20T08:00:00.000Z'),
    });

    const afterSingleRefund = commerceRepository.getSnapshot().entitlementsByUser[userId];
    expect(afterSingleRefund?.tier).toBe('free');
    expect(afterSingleRefund?.status).toBe('cancelled');
    expect(
      commerceRepository.getSnapshot().orders.find((o) => o.id === order1.order.id)?.status,
    ).toBe('refunded');

    // Now test multi-period case: Order 2 (1m) + Order 3 (3m), then refund Order 3 only -> Order 2 still active
    const userId2 = 'student-refund-multi';
    const ordA = await commerceRepository.createPurchaseOrder({
      userId: userId2,
      userEmail: 'multi@zustudy.xyz',
      planCode: 'pro_monthly',
      billingCountry: 'IN',
      allowDevSandboxBypass: true,
      idempotencyKey: 'multi-ord-a',
      now: baseNow,
    });
    await commerceRepository.finalizeVerifiedPayment({
      orderId: ordA.order.id,
      razorpayOrderId: ordA.order.razorpayOrderId!,
      razorpayPaymentId: 'pay_multi_a',
      signatureVerified: true,
      now: baseNow,
    });

    const ordB = await commerceRepository.createPurchaseOrder({
      userId: userId2,
      userEmail: 'multi@zustudy.xyz',
      planCode: 'pro_quarterly',
      billingCountry: 'IN',
      allowDevSandboxBypass: true,
      idempotencyKey: 'multi-ord-b',
      now: baseNow,
    });
    await commerceRepository.finalizeVerifiedPayment({
      orderId: ordB.order.id,
      razorpayOrderId: ordB.order.razorpayOrderId!,
      razorpayPaymentId: 'pay_multi_b',
      signatureVerified: true,
      now: baseNow,
    });
    expect(commerceRepository.getSnapshot().entitlementsByUser[userId2]?.expiresAt).toBe(
      '2027-03-19T08:00:00.000Z',
    );

    // Refund only Order B -> falls back to Order A's active window (Dec 19)
    await commerceRepository.processWebhookEvent({
      eventId: 'evt_refund_b',
      eventType: 'refund.processed',
      signatureValid: true,
      razorpayOrderId: ordB.order.razorpayOrderId!,
      now: new Date('2026-11-20T08:00:00.000Z'),
    });
    const afterPartialRefund = commerceRepository.getSnapshot().entitlementsByUser[userId2];
    expect(afterPartialRefund?.tier).toBe('pro');
    expect(afterPartialRefund?.status).toBe('active');
    expect(afterPartialRefund?.expiresAt).toBe('2026-12-19T08:00:00.000Z');
  });

  it('prevents cross-user IDOR on shared order idempotency keys', async () => {
    const sharedKey = 'shared-idem-key-001';
    const orderA = await commerceRepository.createPurchaseOrder({
      userId: 'user-alice',
      userEmail: 'alice@zustudy.xyz',
      planCode: 'pro_monthly',
      billingCountry: 'IN',
      idempotencyKey: sharedKey,
      allowDevSandboxBypass: true,
    });

    const orderB = await commerceRepository.createPurchaseOrder({
      userId: 'user-bob',
      userEmail: 'bob@zustudy.xyz',
      planCode: 'pro_monthly',
      billingCountry: 'IN',
      idempotencyKey: sharedKey,
      allowDevSandboxBypass: true,
    });

    expect(orderA.order.userId).toBe('user-alice');
    expect(orderB.order.userId).toBe('user-bob');
    expect(orderB.order.id).not.toBe(orderA.order.id);
  });

  it('blocks open redirects, protocol injection, and auth redirect loops', () => {
    expect(validateInternalRedirectPath('/app/dashboard')).toBe('/app/dashboard');
    expect(validateInternalRedirectPath('/app/membership?plan=pro_annual')).toBe(
      '/app/membership?plan=pro_annual',
    );
    expect(validateInternalRedirectPath('https://evil.example/phish')).toBe('/app/dashboard');
    expect(validateInternalRedirectPath('//evil.example/phish')).toBe('/app/dashboard');
    expect(validateInternalRedirectPath('javascript:alert(1)')).toBe('/app/dashboard');
    expect(validateInternalRedirectPath('/\\evil.example')).toBe('/app/dashboard');
    expect(validateInternalRedirectPath('/login')).toBe('/app/dashboard');
    expect(validateInternalRedirectPath('/auth/callback')).toBe('/app/dashboard');
  });

  it('verifies Razorpay payment and webhook HMAC-SHA256 signatures strictly', async () => {
    const secret = 'rzp_test_secret_unit_check';
    const orderId = 'order_unit_123';
    const paymentId = 'pay_unit_456';
    const validPaymentSig = await computeHmacSha256Hex(secret, `${orderId}|${paymentId}`);

    expect(
      await verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validPaymentSig,
        keySecret: secret,
      }),
    ).toBe(true);

    expect(
      await verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: `${validPaymentSig.slice(0, -1)}0`,
        keySecret: secret,
      }),
    ).toBe(false);

    const rawBody = JSON.stringify({ event: 'payment.captured', payload: { id: 'p_1' } });
    const whSecret = 'whsec_unit_check';
    const validWhSig = await computeHmacSha256Hex(whSecret, rawBody);

    expect(
      await verifyRazorpayWebhookSignature({
        rawBody,
        signatureHeader: validWhSig,
        webhookSecret: whSecret,
      }),
    ).toBe(true);

    expect(
      await verifyRazorpayWebhookSignature({
        rawBody: `${rawBody} `,
        signatureHeader: validWhSig,
        webhookSecret: whSecret,
      }),
    ).toBe(false);
  });
});
