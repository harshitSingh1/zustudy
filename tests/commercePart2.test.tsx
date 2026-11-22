import { setLocalBackendModeForTesting } from '@/lib/supabase/client';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ZustudyRewardsMenu } from '@/components/layout/ZustudyRewardsMenu';
import { MembershipPage } from '@/features/commerce/pages/MembershipPage';
import { RewardsShopPage } from '@/features/commerce/pages/RewardsShopPage';
import { WalletPage } from '@/features/commerce/pages/WalletPage';
import { AdminCommercePage } from '@/features/admin/pages/AdminCommercePage';
import {
  addCalendarMonthsUtc,
  computeProPeriodWindow,
} from '@/services/commerce/calendarDuration';
import { commerceRepository } from '@/services/commerce/commerceRepository';
import {
  SEED_MEMBERSHIP_PLANS,
  SEED_MEMBERSHIP_PRICES,
} from '@/services/commerce/commerceSeeds';
import {
  generateBulkCouponCodes,
  normalizeCouponCode,
  validateCouponForCheckout,
} from '@/services/commerce/couponEngine';
import {
  buildCheckoutSummary,
  evaluatePlanPricing,
  formatMinorCurrency,
  resolveRegionFromCountry,
} from '@/services/commerce/pricingEngine';
import {
  computeHmacSha256Hex,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '@/services/commerce/razorpayCrypto';
import {
  buildReferralShareLink,
  generateReferralCodeForUser,
} from '@/services/commerce/referralEngine';
import { reconcileWalletFromLedger } from '@/services/commerce/zcoinEngine';
import {
  createDefaultPersonalizationProfile,
  evaluateUnlockedRewards,
  isAvatarItemUnlocked,
} from '@/services/gamification/rewardEngine';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import type {
  CouponCampaignRecord,
  CouponCodeRecord,
} from '@/services/commerce/commerceTypes';

const TEST_ADMIN = {
  adminId: 'admin-qa-1',
  adminEmail: 'qa-admin@zustudy.com',
};

describe('ZUSTUDY 2.0 Part 2 - Complete Monetization, Pricing, Razorpay, Coupons, Z-Coins, Referrals & Rewards Shop', () => {
  beforeEach(() => {
    setLocalBackendModeForTesting(true);
    window.localStorage.clear();
    commerceRepository.clearAllForTests();
    useMembershipStore.getState().setDevOverrideTier(null);
    useMembershipStore.getState().resetMembershipToGuest();
  });
  afterEach(() => setLocalBackendModeForTesting(false));

  // ---------------------------------------------------------------------------
  // A. PRICING, INTEGER MINOR UNITS, REGIONAL HONESTY & 30-DAY PRICE HISTORY
  // ---------------------------------------------------------------------------
  describe('A. Pricing, Minor Units, Regional Rules & 30-Day Price History Compliance', () => {
    it('formats INR paise and USD cents accurately and maps India vs International regions', () => {
      expect(formatMinorCurrency(9900, 'INR')).toBe('₹99');
      expect(formatMinorCurrency(124900, 'INR')).toBe('₹1,249');
      expect(formatMinorCurrency(399, 'USD')).toBe('$3.99');
      expect(formatMinorCurrency(4999, 'USD')).toBe('$49.99');

      expect(resolveRegionFromCountry('IN')).toEqual({
        regionCode: 'IN',
        currency: 'INR',
        normalizedCountry: 'IN',
      });
      expect(resolveRegionFromCountry('US')).toEqual({
        regionCode: 'INTL',
        currency: 'USD',
        normalizedCountry: 'US',
      });
    });

    it('never shows a fabricated strikethrough discount when 30-day lowest charged price history is missing or equal to offer price', () => {
      const monthlyPlan = SEED_MEMBERSHIP_PLANS.find(
        (p) => p.code === 'pro_monthly',
      )!;
      const monthlyInr = SEED_MEMBERSHIP_PRICES.find(
        (p) => p.planCode === 'pro_monthly' && p.regionCode === 'IN',
      )!;

      // Seeded introductory launch price: reference=19900, offer=9900, history lowest=9900
      const evaluatedNoHigherHistory = evaluatePlanPricing({
        plan: monthlyPlan,
        price: monthlyInr,
        priceHistory: [
          {
            id: 'hist-1',
            planCode: 'pro_monthly',
            regionCode: 'IN',
            currency: 'INR',
            actualChargedAmountMinor: 9900,
            referenceAmountMinor: 19900,
            recordedAt: new Date(Date.now() - 10 * 86_400_000).toISOString(),
            changeReason: 'Launch price',
          },
        ],
        promotions: [],
      });

      expect(evaluatedNoHigherHistory.canDisplayStrikeThroughDiscount).toBe(
        false,
      );
      expect(evaluatedNoHigherHistory.compliantDiscountPercent).toBeNull();
      expect(evaluatedNoHigherHistory.displayLabelType).toBe(
        'introductory_launch',
      );

      // Now add verifiable 30-day prior charged price of ₹199 (19900 paise) while offering ₹99 (9900 paise)
      const evaluatedCompliantDiscount = evaluatePlanPricing({
        plan: monthlyPlan,
        price: { ...monthlyInr, pricingMode: 'promotional' },
        priceHistory: [
          {
            id: 'hist-prior',
            planCode: 'pro_monthly',
            regionCode: 'IN',
            currency: 'INR',
            actualChargedAmountMinor: 19900,
            referenceAmountMinor: 19900,
            recordedAt: new Date(Date.now() - 20 * 86_400_000).toISOString(),
            changeReason: 'Standard ₹199 period',
          },
        ],
        promotions: [],
      });

      expect(evaluatedCompliantDiscount.canDisplayStrikeThroughDiscount).toBe(
        true,
      );
      expect(evaluatedCompliantDiscount.referenceAmountMinor).toBe(19900);
      expect(evaluatedCompliantDiscount.compliantDiscountPercent).toBe(50);
    });

    it('blocks International USD checkout honestly when RAZORPAY_INTERNATIONAL_ENABLED is false without silently charging INR', () => {
      const annualPlan = SEED_MEMBERSHIP_PLANS.find(
        (p) => p.code === 'pro_annual',
      )!;
      const annualUsd = SEED_MEMBERSHIP_PRICES.find(
        (p) => p.planCode === 'pro_annual' && p.regionCode === 'INTL',
      )!;

      const evaluatedPricing = evaluatePlanPricing({
        plan: annualPlan,
        price: annualUsd,
        priceHistory: [],
        promotions: [],
      });

      const summary = buildCheckoutSummary({
        planCode: 'pro_annual',
        evaluatedPricing,
        billingCountry: 'US',
        detectedCountry: 'US',
        flags: {
          commerceLiveEnabled: true,
          razorpayInternationalEnabled: false,
          enableSubscriptionCoinRedemption: false,
          gstEnabled: false,
          gstRateBps: 1800,
          gstPricesInclusive: true,
        },
        couponValidation: null,
      });

      expect(summary.currency).toBe('USD');
      expect(summary.finalAmountMinor).toBe(1999);
      expect(summary.gatewayAvailable).toBe(false);
      expect(summary.gatewayNotice).toMatch(/International USD checkout/i);
    });
  });

  // ---------------------------------------------------------------------------
  // B. COUPON ENGINE, BULK GENERATION, HOLD RESERVATIONS & 100% ACTIVATION
  // ---------------------------------------------------------------------------
  describe('B. Coupon Validation, Bulk Generation, Hold Lifecycle & 100% Activation', () => {
    it('normalizes codes case-insensitively and enforces status, region, plan, min purchase, max cap, per-user, and total limits', () => {
      expect(normalizeCouponCode('  diwali-25 ')).toBe('DIWALI-25');

      const campaign: CouponCampaignRecord = {
        id: 'camp-1',
        name: 'Festival Study Offer',
        description: '25% off up to ₹200',
        codeMode: 'shared',
        discountType: 'percentage',
        discountValue: 25,
        maxDiscountMinor: 20000,
        minPurchaseMinor: 20000,
        applicablePlanCodes: ['pro_quarterly', 'pro_annual'],
        regionScope: 'IN',
        currencyScope: 'INR',
        audienceRule: 'all',
        allowedUserIds: [],
        maxTotalRedemptions: 2,
        maxRedemptionsPerUser: 1,
        startsAt: new Date(Date.now() - 86_400_000).toISOString(),
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const codeRecord: CouponCodeRecord = {
        id: 'code-1',
        campaignId: 'camp-1',
        code: 'FESTIVAL25',
        isActive: true,
        assignedUserId: null,
        maxRedemptions: 2,
        redeemedCount: 0,
        createdAt: new Date().toISOString(),
      };

      // Wrong region
      expect(
        validateCouponForCheckout({
          rawCode: 'festival25',
          userId: 'u1',
          isNewCustomer: true,
          planCode: 'pro_annual',
          regionCode: 'INTL',
          currency: 'USD',
          orderSubtotalMinor: 4999,
          campaigns: [campaign],
          codes: [codeRecord],
          redemptions: [],
          holds: [],
        }).errorCode,
      ).toBe('region_mismatch');

      // Wrong plan
      expect(
        validateCouponForCheckout({
          rawCode: 'festival25',
          userId: 'u1',
          isNewCustomer: true,
          planCode: 'pro_monthly',
          regionCode: 'IN',
          currency: 'INR',
          orderSubtotalMinor: 9900,
          campaigns: [campaign],
          codes: [codeRecord],
          redemptions: [],
          holds: [],
        }).errorCode,
      ).toBe('plan_not_eligible');

      // Valid on Annual INR ₹1,249 (25% = 31225 paise, capped at 20000 paise)
      const ok = validateCouponForCheckout({
        rawCode: '  festival25 ',
        userId: 'u1',
        isNewCustomer: true,
        planCode: 'pro_annual',
        regionCode: 'IN',
        currency: 'INR',
        orderSubtotalMinor: 124900,
        campaigns: [campaign],
        codes: [codeRecord],
        redemptions: [],
        holds: [],
      });
      expect(ok.valid).toBe(true);
      expect(ok.discountAmountMinor).toBe(20000);
      expect(ok.finalAmountMinor).toBe(104900);
    });

    it('generates collision-free bulk coupon codes and supports hold release + 100% coupon Pro activation', async () => {
      const bulk = generateBulkCouponCodes({
        prefix: 'SCHOLAR',
        count: 15,
        existingCodes: new Set(['SCHOLAR-EXIST']),
      });
      expect(bulk).toHaveLength(15);
      expect(new Set(bulk).size).toBe(15);

      // Create a 50% coupon with total limit = 1 and test reservation hold release on failed order
      await commerceRepository.adminCreateCouponCampaign({
        campaign: {
          name: 'Single Hold Test',
          description: 'Single use coupon',
          codeMode: 'shared',
          discountType: 'percentage',
          discountValue: 50,
          maxDiscountMinor: null,
          minPurchaseMinor: 0,
          applicablePlanCodes: ['pro_monthly'],
          regionScope: 'IN',
          currencyScope: 'INR',
          audienceRule: 'all',
          allowedUserIds: [],
          maxTotalRedemptions: 1,
          maxRedemptionsPerUser: 1,
          startsAt: new Date(Date.now() - 3600_000).toISOString(),
          expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
          status: 'active',
        },
        sharedCode: 'ONEUSE50',
        admin: TEST_ADMIN,
      });

      const orderRes = await commerceRepository.createPurchaseOrder({
        userId: 'student-hold-1',
        planCode: 'pro_monthly',
        billingCountry: 'IN',
        detectedCountry: 'IN',
        couponCode: 'ONEUSE50',
        allowDevSandboxBypass: true,
      });

      // While order 1 is pending, student 2 is blocked by active hold
      const blockedCheck = await commerceRepository.getCheckoutSummary({
        userId: 'student-hold-2',
        planCode: 'pro_monthly',
        billingCountry: 'IN',
        detectedCountry: 'IN',
        couponCode: 'ONEUSE50',
      });
      expect(blockedCheck.couponValidation?.valid).toBe(false);
      expect(blockedCheck.couponValidation?.errorCode).toBe(
        'usage_limit_reached',
      );

      // Fail order 1 -> hold released -> student 2 can now use ONEUSE50
      await commerceRepository.failOrCancelOrder({
        orderId: orderRes.order.id,
        status: 'failed',
      });
      const releasedCheck = await commerceRepository.getCheckoutSummary({
        userId: 'student-hold-2',
        planCode: 'pro_monthly',
        billingCountry: 'IN',
        detectedCountry: 'IN',
        couponCode: 'ONEUSE50',
      });
      expect(releasedCheck.couponValidation?.valid).toBe(true);

      // Now create a 100% coupon and activate Pro directly without gateway charge
      await commerceRepository.adminCreateCouponCampaign({
        campaign: {
          name: 'Scholarship 100%',
          description: 'Full scholarship',
          codeMode: 'shared',
          discountType: 'percentage',
          discountValue: 100,
          maxDiscountMinor: null,
          minPurchaseMinor: 0,
          applicablePlanCodes: ['pro_monthly'],
          regionScope: 'IN',
          currencyScope: 'INR',
          audienceRule: 'all',
          allowedUserIds: [],
          maxTotalRedemptions: 5,
          maxRedemptionsPerUser: 1,
          startsAt: new Date(Date.now() - 3600_000).toISOString(),
          expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
          status: 'active',
        },
        sharedCode: 'SCHOLAR100',
        admin: TEST_ADMIN,
      });

      const freeActivation = await commerceRepository.createPurchaseOrder({
        userId: 'student-scholar',
        planCode: 'pro_monthly',
        billingCountry: 'IN',
        detectedCountry: 'IN',
        couponCode: 'SCHOLAR100',
      });
      expect(freeActivation.order.status).toBe('paid');
      expect(freeActivation.order.finalAmountMinor).toBe(0);
      expect(freeActivation.activatedEntitlement?.tier).toBe('pro');
      expect(freeActivation.activatedEntitlement?.source).toBe('promo_grant');
    });
  });

  // ---------------------------------------------------------------------------
  // C. RAZORPAY HMAC SIGNATURES, IDEMPOTENCY & OUT-OF-ORDER WEBHOOK PROTECTION
  // ---------------------------------------------------------------------------
  describe('C. Razorpay HMAC Verification, Idempotent Finalization & Webhooks', () => {
    it('verifies valid Razorpay payment and webhook HMAC-SHA256 signatures and rejects tampered payloads', async () => {
      const secret = 'rzp_test_secret_12345';
      const orderId = 'order_Rzp001';
      const paymentId = 'pay_Rzp999';
      const validPaymentSig = await computeHmacSha256Hex(
        secret,
        `${orderId}|${paymentId}`,
      );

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
          razorpayPaymentId: 'pay_TAMPERED',
          razorpaySignature: validPaymentSig,
          keySecret: secret,
        }),
      ).toBe(false);

      const rawBody = JSON.stringify({ event: 'payment.captured', id: 'evt_1' });
      const validHookSig = await computeHmacSha256Hex('whsec_test', rawBody);
      expect(
        await verifyRazorpayWebhookSignature({
          rawBody,
          signatureHeader: validHookSig,
          webhookSecret: 'whsec_test',
        }),
      ).toBe(true);
      expect(
        await verifyRazorpayWebhookSignature({
          rawBody: rawBody + ' ',
          signatureHeader: validHookSig,
          webhookSecret: 'whsec_test',
        }),
      ).toBe(false);
    });

    it('guarantees idempotent payment finalization and prevents out-of-order payment.failed webhooks from downgrading a paid order', async () => {
      const created = await commerceRepository.createPurchaseOrder({
        userId: 'student-pay-1',
        planCode: 'pro_monthly',
        billingCountry: 'IN',
        detectedCountry: 'IN',
        allowDevSandboxBypass: true,
      });
      const rzpOrderId = created.order.razorpayOrderId!;

      // First verification activates Pro
      const first = await commerceRepository.finalizeVerifiedPayment({
        orderId: created.order.id,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: 'pay_idem_1',
        signatureVerified: true,
        paymentMethod: 'upi',
      });
      expect(first.alreadyProcessed).toBe(false);
      const firstExpiry = first.entitlement.expiresAt;

      // Second verification for the same order does NOT extend Pro a second time
      const second = await commerceRepository.finalizeVerifiedPayment({
        orderId: created.order.id,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: 'pay_idem_1',
        signatureVerified: true,
        paymentMethod: 'upi',
      });
      expect(second.alreadyProcessed).toBe(true);
      expect(second.entitlement.expiresAt).toBe(firstExpiry);

      // Out-of-order payment.failed webhook must NOT downgrade paid order
      const failedHook = await commerceRepository.processWebhookEvent({
        eventId: 'evt_late_fail_1',
        eventType: 'payment.failed',
        signatureValid: true,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: 'pay_idem_1',
      });
      expect(failedHook.processed).toBe(true);
      const dbAfter = commerceRepository.getSnapshot();
      expect(
        dbAfter.orders.find((o) => o.id === created.order.id)?.status,
      ).toBe('paid');

      // Duplicate webhook event ID is deduplicated
      const dupHook = await commerceRepository.processWebhookEvent({
        eventId: 'evt_late_fail_1',
        eventType: 'payment.failed',
        signatureValid: true,
        razorpayOrderId: rzpOrderId,
      });
      expect(dupHook.deduplicated).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // D. CALENDAR-MONTH SUBSCRIPTION ARITHMETIC & ACTIVE EXTENSION
  // ---------------------------------------------------------------------------
  describe('D. UTC Calendar-Month Arithmetic & Active Pro Extension', () => {
    it('handles month-end clamping and leap years accurately in UTC', () => {
      // Jan 31, 2027 + 1 month -> Feb 28, 2027
      expect(
        addCalendarMonthsUtc('2027-01-31T10:30:00.000Z', 1).toISOString(),
      ).toBe('2027-02-28T10:30:00.000Z');

      // Jan 31, 2028 (leap year) + 1 month -> Feb 29, 2028
      expect(
        addCalendarMonthsUtc('2028-01-31T10:30:00.000Z', 1).toISOString(),
      ).toBe('2028-02-29T10:30:00.000Z');

      // Feb 29, 2028 + 12 months -> Feb 28, 2029
      expect(
        addCalendarMonthsUtc('2028-02-29T12:00:00.000Z', 12).toISOString(),
      ).toBe('2029-02-28T12:00:00.000Z');
    });

    it('extends an active Pro entitlement from its existing expiry date without losing remaining days', () => {
      const now = new Date('2026-11-19T00:00:00.000Z');
      const existingExpiry = '2026-12-15T00:00:00.000Z';
      const period = computeProPeriodWindow({
        existingTier: 'pro',
        existingStatus: 'active',
        existingExpiresAt: existingExpiry,
        durationMonths: 3,
        now,
      });

      expect(period.wasExtended).toBe(true);
      expect(period.startsAt).toBe(existingExpiry);
      expect(period.endsAt).toBe('2027-03-15T00:00:00.000Z');
    });
  });

  // ---------------------------------------------------------------------------
  // E. Z-COINS WALLET, IMMUTABLE LEDGER & LEAGUE SNAPSHOT INTEGRATION
  // ---------------------------------------------------------------------------
  describe('E. Z-Coins Wallet, Ledger Integrity & League Rewards', () => {
    it('credits +200 signup bonus idempotently, blocks negative balances, and reconciles ledger to wallet', async () => {
      const userId = 'student-zcoin-1';
      await commerceRepository.grantSignupBonusIfEligible(userId);
      await commerceRepository.grantSignupBonusIfEligible(userId);

      const wallet = commerceRepository.getOrCreateWallet(userId);
      expect(wallet.balance).toBe(200);
      expect(wallet.lifetimeEarned).toBe(200);

      await expect(
        commerceRepository.applyZCoinTransaction({
          userId,
          transactionType: 'cosmetic_redemption',
          amount: -250,
          referenceType: 'shop_test',
          referenceId: 'overspend-1',
          idempotencyKey: 'overspend-1',
          description: 'Attempted overspend',
        }),
      ).rejects.toThrow(/Insufficient Z-Coins/i);

      const db = commerceRepository.getSnapshot();
      const userLedger = db.coinLedger.filter((e) => e.userId === userId);
      const reconciled = reconcileWalletFromLedger(userId, userLedger);
      expect(reconciled.balance).toBe(wallet.balance);
    });

    it('awards +10 League submission and one-time +50 first participation globally, freezes season snapshots, and awards rank bonuses idempotently', async () => {
      const userId = 'student-league-1';
      const seasonWeekly = 'season-w-101';
      const seasonBiweekly = 'season-b-201';

      // Freeze weekly snapshot with default amounts (+10 submission, #1=+700, #2=+300, #3-10=+100)
      commerceRepository.freezeSeasonRewardSnapshot(seasonWeekly, 'weekly');

      // Admin later raises weekly rank 1 reward to 1200 -> existing frozen weekly season must NOT change
      await commerceRepository.adminUpdateCoinRewardConfig({
        rewardKey: 'weekly_league_rank_1',
        coinAmount: 1200,
        isEnabled: true,
        admin: TEST_ADMIN,
      });

      const wAward = await commerceRepository.awardLeagueSubmissionCoins({
        userId,
        seasonId: seasonWeekly,
        leagueType: 'weekly',
      });
      expect(wAward.submissionAwarded).toBe(10);
      expect(wAward.firstParticipationAwarded).toBe(50);

      // Participating in Biweekly later must NOT grant first-participation +50 again
      const bAward = await commerceRepository.awardLeagueSubmissionCoins({
        userId,
        seasonId: seasonBiweekly,
        leagueType: 'biweekly',
      });
      expect(bAward.submissionAwarded).toBe(10);
      expect(bAward.firstParticipationAwarded).toBe(0);

      // Finalize frozen weekly season -> rank #1 gets frozen 700 (not new 1200), rank #2 gets 300, rank #5 gets 100
      const fin1 = await commerceRepository.finalizeLeagueSeasonRankCoins({
        seasonId: seasonWeekly,
        leagueType: 'weekly',
        rankedEntries: [
          { userId, rank: 1 },
          { userId: 'student-rank-2', rank: 2 },
          { userId: 'student-rank-5', rank: 5 },
          { userId: 'student-rank-11', rank: 11 },
        ],
      });
      expect(fin1.awardedCount).toBe(3);
      expect(fin1.totalCoinsAwarded).toBe(700 + 300 + 100);
      expect(commerceRepository.getOrCreateWallet(userId).balance).toBe(
        10 + 50 + 10 + 700,
      );

      // Re-running finalization is strictly idempotent
      const fin2 = await commerceRepository.finalizeLeagueSeasonRankCoins({
        seasonId: seasonWeekly,
        leagueType: 'weekly',
        rankedEntries: [{ userId, rank: 1 }],
      });
      expect(fin2.awardedCount).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // F. REWARDS SHOP, POLICY-GATED Z-COINS PRO REDEMPTION, ADMIN TOGGLE & OWNERSHIP
  // ---------------------------------------------------------------------------
  describe('F. Rewards Shop, Z-Coins to Pro Redemption, Admin Control & Permanent Ownership', () => {
    it('keeps Z-Coins to Pro redemption disabled by default for national launch safety, unlocks cleanly via admin toggle, stacks calendar months accurately, enforces idempotency, and blocks again when paused', async () => {
      const userId = 'student-rich';
      await commerceRepository.applyZCoinTransaction({
        userId,
        transactionType: 'admin_adjustment',
        amount: 25000,
        referenceType: 'admin_seed',
        referenceId: 'seed-rich',
        idempotencyKey: 'seed-rich',
        description: 'Earned study balance',
      });

      const baseNow = new Date('2026-11-19T00:00:00.000Z');

      // Disabled by default under national launch policy (closed-loop cosmetics only until admin opts in)
      expect(
        commerceRepository.getSnapshot().flags.enableSubscriptionCoinRedemption,
      ).toBe(false);

      await expect(
        commerceRepository.redeemShopReward({
          userId,
          rewardItemId: 'shop_pro_1m',
          idempotencyKey: 'pro-redeem-blocked-default',
          now: baseNow,
        }),
      ).rejects.toThrow(/currently paused by the administrator/i);

      // Admin explicitly enables Z-Coins to Pro redemption
      const enabledFlags = await commerceRepository.adminUpdateCommerceFlags({
        patch: { enableSubscriptionCoinRedemption: true },
        admin: TEST_ADMIN,
        reason: 'Enable closed-loop loyalty Pro redemption after review',
      });
      expect(enabledFlags.enableSubscriptionCoinRedemption).toBe(true);

      // 1. Redeem 1 Month Pro (2,000 Z-Coins)
      const first = await commerceRepository.redeemShopReward({
        userId,
        rewardItemId: 'shop_pro_1m',
        idempotencyKey: 'pro-redeem-idem-1',
        now: baseNow,
      });
      expect(first.wallet.balance).toBe(23000);
      expect(first.activatedEntitlement?.tier).toBe('pro');
      expect(first.activatedEntitlement?.source).toBe('coin_redemption');
      expect(first.activatedEntitlement?.expiresAt).toBe(
        '2026-12-19T00:00:00.000Z',
      );

      // 2. Duplicate call with same idempotency key does NOT deduct or extend again
      const duplicate = await commerceRepository.redeemShopReward({
        userId,
        rewardItemId: 'shop_pro_1m',
        idempotencyKey: 'pro-redeem-idem-1',
        now: baseNow,
      });
      expect(duplicate.wallet.balance).toBe(23000);
      expect(duplicate.activatedEntitlement?.expiresAt).toBe(
        '2026-12-19T00:00:00.000Z',
      );

      // 3. Redeem 3 Months Pro (5,000 Z-Coins) while Pro is active -> extends from Dec 19 to Mar 19
      const extended = await commerceRepository.redeemShopReward({
        userId,
        rewardItemId: 'shop_pro_3m',
        idempotencyKey: 'pro-redeem-idem-2',
        now: baseNow,
      });
      expect(extended.wallet.balance).toBe(18000);
      expect(extended.activatedEntitlement?.expiresAt).toBe(
        '2027-03-19T00:00:00.000Z',
      );

      // 4. Admin disables Z-Coins to Pro redemption -> subsequent Pro coin redemption is blocked
      const pausedFlags = await commerceRepository.adminUpdateCommerceFlags({
        patch: { enableSubscriptionCoinRedemption: false },
        admin: TEST_ADMIN,
        reason: 'Temporary pause for review',
      });
      expect(pausedFlags.enableSubscriptionCoinRedemption).toBe(false);

      await expect(
        commerceRepository.redeemShopReward({
          userId,
          rewardItemId: 'shop_pro_12m',
          idempotencyKey: 'pro-redeem-idem-3',
          now: baseNow,
        }),
      ).rejects.toThrow(/currently paused by the administrator/i);

      // 5. Admin re-enables -> 12 Months Pro (15,000 Z-Coins) succeeds and extends by 12 months
      const resumedFlags = await commerceRepository.adminUpdateCommerceFlags({
        patch: { enableSubscriptionCoinRedemption: true },
        admin: TEST_ADMIN,
        reason: 'Re-enabled after review',
      });
      expect(resumedFlags.enableSubscriptionCoinRedemption).toBe(true);

      const annual = await commerceRepository.redeemShopReward({
        userId,
        rewardItemId: 'shop_pro_12m',
        idempotencyKey: 'pro-redeem-idem-4',
        now: baseNow,
      });
      expect(annual.wallet.balance).toBe(3000);
      expect(annual.activatedEntitlement?.expiresAt).toBe(
        '2028-03-19T00:00:00.000Z',
      );

      // 6. Admin catalog validation rejects unsupported cosmetic asset keys
      await expect(
        commerceRepository.adminUpdateRewardCatalogItem({
          item: {
            id: 'shop_invalid_asset',
            category: 'avatar_frame',
            name: 'Invalid Frame',
            nameHi: 'अमान्य फ्रेम',
            description: 'Unsupported key test',
            descriptionHi: 'असमर्थित कुंजी परीक्षण',
            coinPrice: 300,
            rarity: 'gold',
            assetKey: 'unsupported_nonexistent_frame',
            linkedRewardId: null,
            linkedPlanCode: null,
            isActive: true,
            requiresFeatureFlag: null,
            displayOrder: 99,
          },
          admin: TEST_ADMIN,
        }),
      ).rejects.toThrow(/Unsupported cosmetic asset key/i);
    });

    it('deducts Z-Coins for cosmetics and preserves permanent ownership in rewardEngine even after Pro expires (Free tier)', async () => {
      const userId = 'student-cosmetic';
      await commerceRepository.applyZCoinTransaction({
        userId,
        transactionType: 'admin_adjustment',
        amount: 2000,
        referenceType: 'admin_seed',
        referenceId: 'seed-cosmetic-balance',
        idempotencyKey: 'seed-cosmetic-balance',
        description: 'Earned study balance',
      });

      // Redeem Cosmic Frame (400 Z-Coins) and Community Profile Theme (500 Z-Coins)
      await commerceRepository.redeemShopReward({
        userId,
        rewardItemId: 'shop_frame_cosmic',
      });
      await commerceRepository.redeemShopReward({
        userId,
        rewardItemId: 'shop_theme_community',
      });

      expect(commerceRepository.getOrCreateWallet(userId).balance).toBe(1100);

      // Even on Free tier (e.g., after Pro expires), permanent ownership unlocks the frame & theme
      useMembershipStore.getState().setDevOverrideTier('free');
      const baseProfile = {
        ...createDefaultPersonalizationProfile(),
        userId,
        equippedFrameId: 'frame_cosmic_nebula',
        equippedProfileThemeId: 'reward_theme_community_scholar',
      };

      const evaluatedRewards = evaluateUnlockedRewards({
        totalXp: 0,
        currentLevel: 1,
        unlockedAchievements: [],
        existingUnlockedRewards: [],
        profile: baseProfile,
      });

      const communityTheme = evaluatedRewards.find(
        (r) => r.definition.id === 'reward_theme_community_scholar',
      );
      expect(communityTheme?.isUnlocked).toBe(true);
      expect(
        isAvatarItemUnlocked('frame_cosmic_nebula', evaluatedRewards),
      ).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // G. REFERRAL SYSTEM & ANTI-ABUSE QUALIFICATION
  // ---------------------------------------------------------------------------
  describe('G. Referral Code Generation, Self-Referral Prevention & Qualification Payout', () => {
    it('generates unique referral codes, blocks self/duplicate referrals, and credits +300 once to inviter upon qualification', async () => {
      const inviterId = 'student-inviter-1';
      const inviteeId = 'student-invitee-1';
      const codeRec = commerceRepository.getOrCreateReferralCode(
        inviterId,
        'Aarav Sharma',
      );
      expect(codeRec.referralCode).toBeTruthy();
      expect(
        buildReferralShareLink(codeRec.referralCode, 'https://zustudy.app'),
      ).toContain(`/signup?ref=${codeRec.referralCode}`);

      // Generated code for another user is distinct
      const secondCode = generateReferralCodeForUser(
        inviteeId,
        'Aarav Sharma',
        new Set([codeRec.referralCode]),
      );
      expect(secondCode).not.toBe(codeRec.referralCode);

      // Self-referral blocked
      const selfAttempt = await commerceRepository.attributeReferralSignup({
        inviteeUserId: inviterId,
        rawReferralCode: codeRec.referralCode,
      });
      expect(selfAttempt.ok).toBe(false);

      // Valid attribution starts as pending (no payout yet)
      const attributed = await commerceRepository.attributeReferralSignup({
        inviteeUserId: inviteeId,
        inviteeLabel: 'Priya',
        rawReferralCode: codeRec.referralCode.toLowerCase(),
      });
      expect(attributed.ok).toBe(true);
      expect(attributed.attribution?.status).toBe('pending');
      expect(commerceRepository.getOrCreateWallet(inviterId).balance).toBe(0);

      // Duplicate attribution for same invitee blocked
      const dupAttr = await commerceRepository.attributeReferralSignup({
        inviteeUserId: inviteeId,
        rawReferralCode: codeRec.referralCode,
      });
      expect(dupAttr.ok).toBe(false);

      // Partial progress (email verified + onboarding, but no study activity yet) stays pending
      const partial =
        await commerceRepository.updateReferralQualificationProgress({
          inviteeUserId: inviteeId,
          emailVerified: true,
          onboardingCompleted: true,
          studyActivityCompleted: false,
        });
      expect(partial.rewardedCoins).toBe(0);
      expect(commerceRepository.getOrCreateWallet(inviterId).balance).toBe(0);

      // Completing first study activity qualifies and credits +300 to inviter ONLY
      const qualified =
        await commerceRepository.updateReferralQualificationProgress({
          inviteeUserId: inviteeId,
          studyActivityCompleted: true,
        });
      expect(qualified.rewardedCoins).toBe(300);
      expect(commerceRepository.getOrCreateWallet(inviterId).balance).toBe(300);
      expect(commerceRepository.getOrCreateWallet(inviteeId).balance).toBe(0);

      // Re-triggering qualification does not double-pay
      const repeat =
        await commerceRepository.updateReferralQualificationProgress({
          inviteeUserId: inviteeId,
          emailVerified: true,
          onboardingCompleted: true,
          studyActivityCompleted: true,
        });
      expect(repeat.rewardedCoins).toBe(0);
      expect(commerceRepository.getOrCreateWallet(inviterId).balance).toBe(300);
    });
  });

  // ---------------------------------------------------------------------------
  // H. UI & NAVIGATION TESTS FOR ZUSTUDY 2.0 COMMERCE & REWARDS MENU
  // ---------------------------------------------------------------------------
  describe('H. ZUSTUDY Rewards 2x2 Navigation & Student/Admin Commerce UI Tests', () => {
    it('renders ZustudyRewardsMenu 2x2 popover with live balance, all 4 destinations, and Escape key close', async () => {
      await useCommerceStore
        .getState()
        .hydrateCommerce('student-nav-test', 'Demo Scholar');

      const onOpenTour = vi.fn();
      const view = render(
        <MemoryRouter>
          <ZustudyRewardsMenu onOpenTour={onOpenTour} />
        </MemoryRouter>,
      );

      const trigger = screen.getByTestId('zustudy-rewards-menu-trigger');
      fireEvent.click(trigger);

      expect(screen.getByTestId('zustudy-rewards-menu-popover')).toBeInTheDocument();
      expect(screen.getByTestId('rewards-menu-pro')).toBeInTheDocument();
      expect(screen.getByTestId('rewards-menu-wallet')).toBeInTheDocument();
      expect(screen.getByTestId('rewards-menu-shop')).toBeInTheDocument();
      expect(screen.getByTestId('rewards-menu-tour')).toBeInTheDocument();
      expect(screen.getByTestId('rewards-menu-wallet-balance')).toHaveTextContent(
        '200 Z-Coins',
      );

      fireEvent.click(screen.getByTestId('rewards-menu-tour'));
      expect(onOpenTour).toHaveBeenCalledTimes(1);

      // Re-open and close with Escape
      fireEvent.click(trigger);
      expect(screen.getByTestId('zustudy-rewards-menu-popover')).toBeInTheDocument();
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await waitFor(() => {
        expect(screen.queryByTestId('zustudy-rewards-menu-popover')).toBeNull();
      });

      view.unmount();
    });

    it('renders MembershipPage, WalletPage, RewardsShopPage, and AdminCommercePage with ZUSTUDY 2.0 features', async () => {
      await useCommerceStore
        .getState()
        .hydrateCommerce('student-ui-smoke', 'Demo Scholar');

      const m = render(
        <MemoryRouter>
          <MembershipPage />
        </MemoryRouter>,
      );
      expect(screen.getByTestId('membership-page')).toBeInTheDocument();
      expect(
        screen.getByText(/Go deeper on every subject, without losing fair play\./i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /Unlock more ways to learn, plan and understand your progress with ZUSTUDY Pro\./i,
        ),
      ).toBeInTheDocument();
      m.unmount();

      const w = render(
        <MemoryRouter>
          <WalletPage />
        </MemoryRouter>,
      );
      expect(screen.getByTestId('wallet-page')).toBeInTheDocument();
      expect(screen.getByTestId('wallet-balance-value')).toHaveTextContent('200');
      w.unmount();

      const s = render(
        <MemoryRouter>
          <RewardsShopPage />
        </MemoryRouter>,
      );
      expect(screen.getByTestId('rewards-shop-page')).toBeInTheDocument();
      expect(screen.getByTestId('shop-live-preview-studio')).toBeInTheDocument();
      expect(screen.getByTestId('shop-pro-passes-section')).toBeInTheDocument();
      // Live preview and reset interaction
      fireEvent.click(screen.getByTestId('shop-preview-btn-shop_frame_cosmic'));
      expect(screen.getByTestId('shop-reset-preview-btn')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('shop-reset-preview-btn'));
      expect(screen.queryByTestId('shop-reset-preview-btn')).toBeNull();
      s.unmount();

      const a = render(
        <MemoryRouter>
          <AdminCommercePage />
        </MemoryRouter>,
      );
      expect(screen.getByTestId('admin-commerce-page')).toBeInTheDocument();
      a.unmount();
    });
  });
});
