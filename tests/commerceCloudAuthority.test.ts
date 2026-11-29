import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  setSupabaseClientForTesting,
  type TypedSupabaseClient,
} from '@/lib/supabase/client';
import { commerceRepository } from '@/services/commerce/commerceRepository';

const TEST_USER_ID = '11111111-1111-4111-8111-111111111111';

function injectConnectedBackend(invoke: (name: string) => Promise<unknown>): void {
  setSupabaseClientForTesting({
    auth: {
      getUser: async () => ({
        data: { user: { id: TEST_USER_ID } },
        error: null,
      }),
    },
    functions: {
      invoke,
    },
  } as unknown as TypedSupabaseClient);
}

describe('Cloud commerce never falls back to browser-local Pro authority', () => {
  beforeEach(() => {
    window.localStorage.clear();
    commerceRepository.clearAllForTests();
  });
  afterEach(() => {
    setSupabaseClientForTesting(null);
    commerceRepository.clearAllForTests();
  });

  it('rejects failed Edge checkout without creating a paid local order or Pro entitlement', async () => {
    injectConnectedBackend(async () => ({
      data: null,
      error: new Error('Edge Function missing'),
    }));
    await expect(
      commerceRepository.createPurchaseOrder({
        userId: TEST_USER_ID,
        planCode: 'pro_monthly',
        billingCountry: 'IN',
        couponCode: 'TEST100',
      }),
    ).rejects.toThrow('Server checkout failed');
    const snapshot = commerceRepository.getSnapshot();
    expect(snapshot.orders).toHaveLength(0);
    expect(snapshot.entitlementsByUser[TEST_USER_ID]).toBeUndefined();
    expect(snapshot.couponRedemptions).toHaveLength(0);
  });

  it('refuses a paid free-coupon response unless it contains a server-issued Pro entitlement', async () => {
    injectConnectedBackend(async (name) => {
      if (name === 'commerce-coupons') {
        return {
          data: {
            prices: [{
              id: 'price_in_monthly',
              plan_code: 'pro_monthly',
              region_code: 'IN',
              currency: 'INR',
              reference_amount_minor: 19900,
              offer_amount_minor: 9900,
              pricing_mode: 'introductory_launch',
              is_active: true,
              effective_from: '2026-11-19T00:00:00Z',
              updated_at: '2026-11-19T00:00:00Z',
            }],
            history: [],
            flags: {
              commerceLiveEnabled: false,
              razorpayInternationalEnabled: false,
              enableSubscriptionCoinRedemption: false,
              gstEnabled: false,
              gstRateBps: 1800,
              gstPricesInclusive: true,
            },
          },
          error: null,
        };
      }
      if (name !== 'create-razorpay-order') return { data: null, error: new Error('wrong function') };
      return {
        data: {
          order: {
            id: '22222222-2222-4222-8222-222222222222',
            user_id: TEST_USER_ID,
            plan_code: 'pro_monthly',
            billing_country: 'IN',
            region_code: 'IN',
            currency: 'INR',
            list_amount_minor: 10000,
            base_offer_amount_minor: 10000,
            promotion_discount_minor: 0,
            coupon_discount_minor: 10000,
            final_amount_minor: 0,
            tax_amount_minor: 0,
            gateway: 'free_coupon',
            status: 'paid',
            coupon_code_snapshot: 'TEST100',
          },
          activatedEntitlement: null,
        },
        error: null,
      };
    });
    await expect(
      commerceRepository.createPurchaseOrder({
        userId: TEST_USER_ID,
        planCode: 'pro_monthly',
        billingCountry: 'IN',
        couponCode: 'TEST100',
      }),
    ).rejects.toThrow('not confirmed as a Pro entitlement');
    expect(commerceRepository.getSnapshot().entitlementsByUser[TEST_USER_ID]).toBeUndefined();
  });

  it('loads shared prices and routes admin edits through the server without changing local seed prices', async () => {
    const calls: string[] = [];
    injectConnectedBackend(async (name) => {
      calls.push(name);
      if (name !== 'commerce-coupons') return { data: null, error: new Error('unexpected function') };
      return {
        data: {
          prices: [{
            id: 'price_in_monthly', plan_code: 'pro_monthly', region_code: 'IN',
            currency: 'INR', reference_amount_minor: 19900, offer_amount_minor: 900,
            pricing_mode: 'standard', is_active: true,
            effective_from: '2026-11-22T00:00:00Z', updated_at: '2026-11-22T00:00:00Z',
          }],
          history: [],
          flags: {
            commerceLiveEnabled: false,
            commerceLiveDatabaseEnabled: true,
            commerceLiveEnvironmentEnabled: false,
            razorpayInternationalEnabled: false,
            enableSubscriptionCoinRedemption: false,
            gstEnabled: false,
            gstRateBps: 1800,
            gstPricesInclusive: true,
          },
          price: {
            id: 'price_in_monthly', plan_code: 'pro_monthly', region_code: 'IN',
            currency: 'INR', reference_amount_minor: 19900, offer_amount_minor: 900,
            pricing_mode: 'standard', is_active: true,
            updated_at: '2026-11-22T00:00:00Z',
          },
        },
        error: null,
      };
    });
    const shared = await commerceRepository.fetchSharedPricingSnapshot();
    expect(shared.prices[0].offerAmountMinor).toBe(900);
    expect(shared.flags.commerceLiveEnabled).toBe(false);
    expect(shared.flags.commerceLiveDatabaseEnabled).toBe(true);
    expect(shared.flags.commerceLiveEnvironmentEnabled).toBe(false);
    const updated = await commerceRepository.adminUpdatePlanPrice({
      priceId: 'price_in_monthly',
      offerAmountMinor: 900,
      referenceAmountMinor: 19900,
      pricingMode: 'standard',
      reason: 'Test controlled update',
      admin: { adminId: TEST_USER_ID, adminEmail: 'admin@example.com' },
    });
    expect(updated.offerAmountMinor).toBe(900);
    expect(calls).toEqual(['commerce-coupons', 'commerce-coupons']);
    expect(commerceRepository.getSnapshot().prices.find(p => p.id === 'price_in_monthly')?.offerAmountMinor).toBe(9900);
  });

  it('loads authoritative purchase amounts and stacked membership windows without leaking another account', async () => {
    const own = { user_id: TEST_USER_ID, id: 'order-a', plan_code: 'pro_monthly', currency: 'INR', final_amount_minor: 900, gateway: 'razorpay', status: 'paid', created_at: '2026-11-29T00:00:00Z', updated_at: '2026-11-29T00:00:00Z' };
    injectConnectedBackend(async (name) => {
      expect(name).toBe('get-membership-status');
      return { error: null, data: {
        userId: TEST_USER_ID,
        entitlement: { user_id: TEST_USER_ID, tier: 'pro', status: 'active', expires_at: '2027-12-22T00:00:00Z' },
        orders: [own, { ...own, id: 'other-order', user_id: 'another-user' }],
        periods: [{ id: 'period-a', user_id: TEST_USER_ID, order_id: 'order-a', plan_code: 'pro_monthly', source: 'payment', duration_months: 1, starts_at: '2027-11-22T00:00:00Z', ends_at: '2027-12-22T00:00:00Z', status: 'extended', created_at: own.created_at }],
      } };
    });
    const result = await commerceRepository.fetchMembershipHistory(TEST_USER_ID);
    expect(result.orders).toHaveLength(1);
    expect(result.orders[0].finalAmountMinor).toBe(900);
    expect(result.periods[0].orderId).toBe('order-a');
    expect(result.periods[0].startsAt).toBe('2027-11-22T00:00:00Z');
    expect(result.entitlement.expiresAt).toBe(result.periods[0].endsAt);
  });

  it('rejects mismatched history responses instead of showing local purchases', async () => {
    injectConnectedBackend(async () => ({ error: null, data: { userId: 'another-user', entitlement: {}, orders: [], periods: [] } }));
    await expect(commerceRepository.fetchMembershipHistory(TEST_USER_ID)).rejects.toThrow('Unable to verify membership history');
  });

  it('rejects local admin grants when the backend is configured', async () => {
    injectConnectedBackend(async () => ({ data: null, error: null }));
    await expect(
      commerceRepository.adminAdjustStudentMembership({
        targetUserId: TEST_USER_ID,
        action: 'grant_pro',
        durationMonths: 1,
        planCode: 'pro_monthly',
        reason: 'test',
        admin: { adminId: TEST_USER_ID, adminEmail: 'admin@example.com' },
      }),
    ).rejects.toThrow('trusted server action');
  });
});
