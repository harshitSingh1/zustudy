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
