import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  commerceRepository,
  type AdminActorMeta,
  type LocalCommerceDatabase,
} from '@/services/commerce/commerceRepository';
import type {
  CheckoutSummaryResult,
  CoinLedgerEntry,
  CoinRewardConfigRecord,
  CoinWalletRecord,
  CommerceFeatureFlags,
  CouponCampaignRecord,
  CouponCodeRecord,
  CouponRedemptionRecord,
  CouponValidationResult,
  LeagueSeasonRewardSnapshot,
  MembershipPaymentRecord,
  MembershipPeriodRecord,
  MembershipPlanRecord,
  MembershipPriceHistoryRecord,
  MembershipPriceRecord,
  MembershipPromotionRecord,
  MembershipPurchaseOrderRecord,
  PaymentWebhookEventRecord,
  PlanCode,
  ReferralAttributionRecord,
  ReferralStatus,
  UserReferralCodeRecord,
  UserRewardInventoryRecord,
  ZCoinRewardCatalogItem,
} from '@/services/commerce/commerceTypes';
import { resolveRegionFromCountry } from '@/services/commerce/pricingEngine';
import { createEmptyCoinWallet } from '@/services/commerce/zcoinEngine';

function resolveActiveUserId(overrideUserId?: string | null): string {
  if (overrideUserId && overrideUserId.trim()) return overrideUserId.trim();
  const authUser = useAuthStore.getState().user;
  return authUser?.id || DEMO_USER_ID;
}

function detectBrowserCountry(): string {
  if (typeof Intl !== 'undefined') {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Kolkata') || tz.includes('Calcutta') || tz.includes('India')) {
        return 'IN';
      }
    } catch {
      // ignore
    }
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    if (navigator.language.toUpperCase().endsWith('-IN') || navigator.language.startsWith('hi')) {
      return 'IN';
    }
  }
  return 'IN';
}

interface CommerceStoreState {
  isHydrated: boolean;
  isLoading: boolean;
  activeUserId: string;
  detectedCountry: string;
  selectedBillingCountry: string;

  flags: CommerceFeatureFlags;
  plans: MembershipPlanRecord[];
  prices: MembershipPriceRecord[];
  priceHistory: MembershipPriceHistoryRecord[];
  promotions: MembershipPromotionRecord[];

  couponCampaigns: CouponCampaignRecord[];
  couponCodes: CouponCodeRecord[];
  couponRedemptions: CouponRedemptionRecord[];

  orders: MembershipPurchaseOrderRecord[];
  payments: MembershipPaymentRecord[];
  webhookEvents: PaymentWebhookEventRecord[];
  membershipPeriods: MembershipPeriodRecord[];

  wallet: CoinWalletRecord;
  coinLedger: CoinLedgerEntry[];
  allCoinLedger: CoinLedgerEntry[];
  coinRewardConfigs: CoinRewardConfigRecord[];
  leagueRewardSnapshots: Record<string, LeagueSeasonRewardSnapshot>;

  referralCode: UserReferralCodeRecord | null;
  referralAttributions: ReferralAttributionRecord[];
  allReferralAttributions: ReferralAttributionRecord[];

  rewardCatalog: ZCoinRewardCatalogItem[];
  userInventory: UserRewardInventoryRecord[];

  hydrateCommerce: (userId?: string | null, displayName?: string | null) => Promise<void>;
  hydrateAdminCoupons: () => Promise<void>;
  setSelectedBillingCountry: (countryCode: string) => void;

  getCheckoutSummary: (params: {
    planCode: PlanCode;
    couponCode?: string | null;
  }) => Promise<{
    summary: CheckoutSummaryResult;
    couponValidation: CouponValidationResult | null;
  }>;

  createOrderAndCheckout: (params: {
    planCode: PlanCode;
    couponCode?: string | null;
    allowDevSandboxBypass?: boolean;
  }) => Promise<{
    order: MembershipPurchaseOrderRecord;
    summary: CheckoutSummaryResult;
    razorpayKeyId?: string | null;
  }>;

  completeVerifiedOrder: (params: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    signatureVerified: boolean;
    paymentMethod?: string;
    razorpaySignature?: string;
  }) => Promise<void>;

  redeemReward: (rewardItemId: string) => Promise<void>;

  // Admin actions
  adminUpdatePrice: (params: {
    priceId: string;
    referenceAmountMinor: number;
    offerAmountMinor: number;
    pricingMode: MembershipPriceRecord['pricingMode'];
    reason: string;
    admin: AdminActorMeta;
  }) => Promise<void>;

  adminSavePromotion: (params: {
    promotion: Omit<MembershipPromotionRecord, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    };
    admin: AdminActorMeta;
    reason?: string;
  }) => Promise<void>;

  adminCreateCouponCampaign: (params: {
    campaign: Omit<CouponCampaignRecord, 'id' | 'createdAt' | 'updatedAt'>;
    sharedCode?: string;
    bulkPrefix?: string;
    bulkCount?: number;
    admin: AdminActorMeta;
  }) => Promise<{ campaign: CouponCampaignRecord; codes: CouponCodeRecord[] }>;

  adminUpdateCouponStatus: (params: {
    campaignId: string;
    status: CouponCampaignRecord['status'];
    admin: AdminActorMeta;
  }) => Promise<void>;

  adminAdjustMembership: (params: {
    targetUserId: string;
    action: 'grant_pro' | 'extend_pro' | 'revoke_to_free';
    durationMonths?: number;
    planCode?: PlanCode;
    reason: string;
    admin: AdminActorMeta;
  }) => Promise<void>;

  adminUpdateCoinRewardConfig: (params: {
    rewardKey: CoinRewardConfigRecord['rewardKey'];
    coinAmount: number;
    isEnabled: boolean;
    admin: AdminActorMeta;
  }) => Promise<void>;

  adminCreateCoinAdjustment: (params: {
    targetUserId: string;
    amount: number;
    reason: string;
    admin: AdminActorMeta;
  }) => Promise<void>;

  adminUpdateRewardItem: (params: {
    item: ZCoinRewardCatalogItem;
    admin: AdminActorMeta;
  }) => Promise<void>;

  adminUpdateReferralStatus: (params: {
    attributionId: string;
    status: ReferralStatus;
    reason: string;
    admin: AdminActorMeta;
  }) => Promise<void>;

  adminUpdateFlags: (params: {
    patch: Partial<CommerceFeatureFlags>;
    admin: AdminActorMeta;
    reason: string;
  }) => Promise<void>;
}

function projectDbToState(
  db: LocalCommerceDatabase,
  userId: string,
  referralCode: UserReferralCodeRecord,
) {
  const wallet = db.walletsByUser[userId] ?? createEmptyCoinWallet(userId);
  return {
    flags: db.flags,
    plans: db.plans,
    prices: db.prices,
    priceHistory: db.priceHistory,
    promotions: db.promotions,
    couponCampaigns: db.couponCampaigns,
    couponCodes: db.couponCodes,
    couponRedemptions: db.couponRedemptions,
    orders: db.orders,
    payments: db.payments,
    webhookEvents: db.webhookEvents,
    membershipPeriods: db.membershipPeriods,
    wallet,
    coinLedger: db.coinLedger.filter((e) => e.userId === userId),
    allCoinLedger: db.coinLedger,
    coinRewardConfigs: db.coinRewardConfigs,
    leagueRewardSnapshots: db.leagueRewardSnapshots,
    referralCode,
    referralAttributions: db.referralAttributions.filter(
      (a) => a.inviterUserId === userId || a.inviteeUserId === userId,
    ),
    allReferralAttributions: db.referralAttributions,
    rewardCatalog: db.rewardCatalog,
    userInventory: db.userInventory.filter((i) => i.userId === userId),
  };
}

const initialDetected = detectBrowserCountry();

export const useCommerceStore = create<CommerceStoreState>((set, get) => ({
  isHydrated: false,
  isLoading: false,
  activeUserId: DEMO_USER_ID,
  detectedCountry: initialDetected,
  selectedBillingCountry: initialDetected,

  flags: commerceRepository.getSnapshot().flags,
  plans: commerceRepository.getSnapshot().plans,
  prices: commerceRepository.getSnapshot().prices,
  priceHistory: commerceRepository.getSnapshot().priceHistory,
  promotions: [],
  couponCampaigns: [],
  couponCodes: [],
  couponRedemptions: [],
  orders: [],
  payments: [],
  webhookEvents: [],
  membershipPeriods: [],
  wallet: createEmptyCoinWallet(DEMO_USER_ID),
  coinLedger: [],
  allCoinLedger: [],
  coinRewardConfigs: commerceRepository.getSnapshot().coinRewardConfigs,
  leagueRewardSnapshots: {},
  referralCode: null,
  referralAttributions: [],
  allReferralAttributions: [],
  rewardCatalog: commerceRepository.getSnapshot().rewardCatalog,
  userInventory: [],

  hydrateCommerce: async (overrideUserId?: string | null, displayName?: string | null) => {
    set({ isLoading: true });
    const userId = resolveActiveUserId(overrideUserId);
    const authUser = useAuthStore.getState().user;

    // In connected environments a guest cannot hydrate a previous user's
    // commerce records or make authenticated commerce requests.
    if (isSupabaseConfigured() && !authUser?.id) {
      set((state) => ({
        isLoading: false,
        isHydrated: true,
        activeUserId: DEMO_USER_ID,
        flags: {
          ...state.flags,
          commerceLiveEnabled: false,
          commerceLiveDatabaseEnabled: false,
          commerceLiveEnvironmentEnabled: false,
          razorpayInternationalEnabled: false,
          enableSubscriptionCoinRedemption: false,
        },
        plans: [],
        prices: [],
        priceHistory: [],
        promotions: [],
        couponCampaigns: [],
        couponCodes: [],
        couponRedemptions: [],
        orders: [],
        payments: [],
        webhookEvents: [],
        membershipPeriods: [],
        wallet: createEmptyCoinWallet(DEMO_USER_ID),
        coinLedger: [],
        allCoinLedger: [],
        coinRewardConfigs: [],
        leagueRewardSnapshots: {},
        referralCode: null,
        referralAttributions: [],
        allReferralAttributions: [],
        rewardCatalog: [],
        userInventory: [],
      }));
      return;
    }

    // Ensure welcome signup Z-Coins bonus is credited idempotently once
    await commerceRepository.grantSignupBonusIfEligible(userId);
    const refCode = commerceRepository.getOrCreateReferralCode(
      userId,
      displayName ?? authUser?.fullName ?? 'Student',
    );
    const db = commerceRepository.getSnapshot();

    // Sync Part 1 membership store if a persisted entitlement exists
    const persistedEnt = db.entitlementsByUser[userId];
    // In connected environments membership must come from Supabase only.
    // Local commerce snapshots must never grant or restore a Pro entitlement.
    if (persistedEnt && !isSupabaseConfigured()) {
      useMembershipStore.getState().setMembershipRecord(persistedEnt);
    }

    const projected = projectDbToState(db, userId, refCode);
    if (isSupabaseConfigured()) {
      // Shared server prices are the only source of truth for every account.
      // Fail visibly rather than silently showing browser-only prices.
      try {
        const sharedPricing = await commerceRepository.fetchSharedPricingSnapshot();
        projected.prices = sharedPricing.prices;
        projected.priceHistory = sharedPricing.history;
        projected.flags = sharedPricing.flags;
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    }
    // Cloud coupon lists are fetched separately through the admin-only
    // server endpoint. Do not replace them with an unrelated browser cache.
    if (isSupabaseConfigured()) {
      projected.couponCampaigns = get().couponCampaigns;
      projected.couponCodes = get().couponCodes;
      projected.couponRedemptions = get().couponRedemptions;
    }
    // Ignore late responses belonging to an account that signed out/switched.
    if (isSupabaseConfigured() && useAuthStore.getState().user?.id !== userId) {
      return;
    }
    set({
      ...projected,
      activeUserId: userId,
      isHydrated: true,
      isLoading: false,
    });
  },

  hydrateAdminCoupons: async () => {
    if (!isSupabaseConfigured()) return;
    const server = await commerceRepository.fetchSharedCouponSnapshot();
    set({
      couponCampaigns: server.campaigns,
      couponCodes: server.codes,
      couponRedemptions: server.redemptions,
    });
  },

  setSelectedBillingCountry: (countryCode: string) => {
    const { normalizedCountry } = resolveRegionFromCountry(countryCode);
    set({ selectedBillingCountry: normalizedCountry });
  },

  getCheckoutSummary: async ({ planCode, couponCode }) => {
    const state = get();
    return commerceRepository.getCheckoutSummary({
      userId: state.activeUserId,
      planCode,
      billingCountry: state.selectedBillingCountry,
      detectedCountry: state.detectedCountry,
      couponCode,
    });
  },

  createOrderAndCheckout: async ({ planCode, couponCode, allowDevSandboxBypass }) => {
    const state = get();
    const authUser = useAuthStore.getState().user;
    const res = await commerceRepository.createPurchaseOrder({
      userId: state.activeUserId,
      userEmail: authUser?.email ?? undefined,
      planCode,
      billingCountry: state.selectedBillingCountry,
      detectedCountry: state.detectedCountry,
      couponCode,
      allowDevSandboxBypass,
    });

    if (isSupabaseConfigured() && useAuthStore.getState().user?.id !== state.activeUserId) throw new Error('Account changed during checkout');
    if (res.activatedEntitlement) {
      useMembershipStore.getState().setMembershipRecord(res.activatedEntitlement);
      void useGamificationStore.getState().hydrateAndSync({ emitNotifications: false });
    }

    await get().hydrateCommerce(state.activeUserId);
    return { order: res.order, summary: res.summary, razorpayKeyId: res.razorpayKeyId };
  },

  completeVerifiedOrder: async (params) => {
    const userId = get().activeUserId;
    const res = await commerceRepository.finalizeVerifiedPayment(params);
    if (isSupabaseConfigured() && (useAuthStore.getState().user?.id !== userId || res.entitlement.userId !== userId)) return;
    useMembershipStore.getState().setMembershipRecord(res.entitlement);
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: false });
    await get().hydrateCommerce(userId);
  },

  redeemReward: async (rewardItemId: string) => {
    const userId = get().activeUserId;
    const res = await commerceRepository.redeemShopReward({
      userId,
      rewardItemId,
    });
    if (res.activatedEntitlement) {
      useMembershipStore.getState().setMembershipRecord(res.activatedEntitlement);
    }
    await get().hydrateCommerce(userId);
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: false });
  },

  adminUpdatePrice: async (params) => {
    await commerceRepository.adminUpdatePlanPrice(params);
    await get().hydrateCommerce(get().activeUserId);
  },

  adminSavePromotion: async (params) => {
    await commerceRepository.adminSavePromotion(params);
    await get().hydrateCommerce(get().activeUserId);
  },

  adminCreateCouponCampaign: async (params) => {
    const created = await commerceRepository.adminCreateCouponCampaign(params);
    await get().hydrateCommerce(get().activeUserId);
    await get().hydrateAdminCoupons();
    return created;
  },

  adminUpdateCouponStatus: async (params) => {
    await commerceRepository.adminUpdateCouponCampaignStatus(params);
    await get().hydrateCommerce(get().activeUserId);
    await get().hydrateAdminCoupons();
  },

  adminAdjustMembership: async (params) => {
    const updated = await commerceRepository.adminAdjustStudentMembership(params);
    if (params.targetUserId === get().activeUserId) {
      useMembershipStore.getState().setMembershipRecord(updated);
    }
    await get().hydrateCommerce(get().activeUserId);
  },

  adminUpdateCoinRewardConfig: async (params) => {
    await commerceRepository.adminUpdateCoinRewardConfig(params);
    await get().hydrateCommerce(get().activeUserId);
  },

  adminCreateCoinAdjustment: async (params) => {
    await commerceRepository.adminCreateCoinAdjustment(params);
    await get().hydrateCommerce(get().activeUserId);
  },

  adminUpdateRewardItem: async (params) => {
    await commerceRepository.adminUpdateRewardCatalogItem(params);
    await get().hydrateCommerce(get().activeUserId);
  },

  adminUpdateReferralStatus: async (params) => {
    await commerceRepository.adminUpdateReferralStatus(params);
    await get().hydrateCommerce(get().activeUserId);
  },

  adminUpdateFlags: async (params) => {
    await commerceRepository.adminUpdateCommerceFlags(params);
    await get().hydrateCommerce(get().activeUserId);
  },
}));
