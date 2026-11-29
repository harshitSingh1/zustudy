import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { logAdminAction } from '@/services/admin/adminAuditService';
import { createVersionedStore } from '@/services/storage/versionedStore';
import { isLeagueRewardEligible } from '@/services/league/leaguePracticeCompetitors';
import type { UserMembershipEntitlementRecord } from '@/services/membership/membershipTypes';
import { computeProPeriodWindow, PLAN_DURATION_MONTHS } from './calendarDuration';
import {
  SEED_COIN_REWARD_CONFIGS,
  SEED_MEMBERSHIP_PLANS,
  SEED_MEMBERSHIP_PRICES,
  SEED_PRICE_HISTORY,
  SEED_ZCOIN_REWARD_CATALOG,
} from './commerceSeeds';
import type {
  CheckoutSummaryResult,
  CoinLedgerEntry,
  CoinRewardConfigRecord,
  CoinWalletRecord,
  CommerceFeatureFlags,
  CouponCampaignRecord,
  CouponCodeRecord,
  CouponRedemptionRecord,
  CouponReservationHoldRecord,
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
  ReferralRewardRecord,
  ReferralStatus,
  RewardRedemptionTransactionRecord,
  UserReferralCodeRecord,
  UserRewardInventoryRecord,
  ZCoinRewardCatalogItem,
  ZCoinTransactionType,
} from './commerceTypes';
import {
  generateBulkCouponCodes,
  normalizeCouponCode,
  validateCouponForCheckout,
} from './couponEngine';
import {
  buildCheckoutSummary,
  DEFAULT_COMMERCE_FLAGS,
  evaluatePlanPricing,
  resolveRegionFromCountry,
} from './pricingEngine';
import {
  generateReferralCodeForUser,
  isReferralAttributionQualified,
  normalizeReferralCode,
} from './referralEngine';
import {
  applyLedgerMutation,
  buildSeasonRewardSnapshot,
  createEmptyCoinWallet,
  resolveLeagueRankCoinBonus,
} from './zcoinEngine';

export interface LocalCommerceDatabase {
  flags: CommerceFeatureFlags;
  plans: MembershipPlanRecord[];
  prices: MembershipPriceRecord[];
  priceHistory: MembershipPriceHistoryRecord[];
  promotions: MembershipPromotionRecord[];
  couponCampaigns: CouponCampaignRecord[];
  couponCodes: CouponCodeRecord[];
  couponHolds: CouponReservationHoldRecord[];
  couponRedemptions: CouponRedemptionRecord[];
  orders: MembershipPurchaseOrderRecord[];
  payments: MembershipPaymentRecord[];
  webhookEvents: PaymentWebhookEventRecord[];
  membershipPeriods: MembershipPeriodRecord[];
  entitlementsByUser: Record<string, UserMembershipEntitlementRecord>;
  walletsByUser: Record<string, CoinWalletRecord>;
  coinLedger: CoinLedgerEntry[];
  coinRewardConfigs: CoinRewardConfigRecord[];
  leagueRewardSnapshots: Record<string, LeagueSeasonRewardSnapshot>;
  referralCodes: Record<string, UserReferralCodeRecord>;
  referralAttributions: ReferralAttributionRecord[];
  referralRewards: ReferralRewardRecord[];
  rewardCatalog: ZCoinRewardCatalogItem[];
  userInventory: UserRewardInventoryRecord[];
  redemptionTransactions: RewardRedemptionTransactionRecord[];
  subscriptionCoinRedemptionMigrated?: boolean;
  productionLaunchPolicyMigrated?: boolean;
}

export const SUPPORTED_COSMETIC_ASSET_KEYS = [
  'theme_community_scholar',
  'theme_pro_celestial',
  'frame_cosmic_nebula',
  'frame_diamond_prism',
  'frame_golden_elite',
  'starlight_particles',
  'cosmic_aura',
  'effect_starlight_spark',
  'decor_laurel_ribbon',
  'pro_commander_coat',
  'royal_scholar_brooch',
] as const;

const commerceDbSchema = z.any() as z.ZodType<LocalCommerceDatabase>;

const commerceDbStore = createVersionedStore<LocalCommerceDatabase>(
  'commerce.monetization_db',
  1,
  commerceDbSchema,
);

function createInitialCommerceDb(): LocalCommerceDatabase {
  return {
    flags: { ...DEFAULT_COMMERCE_FLAGS },
    plans: [...SEED_MEMBERSHIP_PLANS],
    prices: [...SEED_MEMBERSHIP_PRICES],
    priceHistory: [...SEED_PRICE_HISTORY],
    promotions: [],
    couponCampaigns: [],
    couponCodes: [],
    couponHolds: [],
    couponRedemptions: [],
    orders: [],
    payments: [],
    webhookEvents: [],
    membershipPeriods: [],
    entitlementsByUser: {},
    walletsByUser: {},
    coinLedger: [],
    coinRewardConfigs: [...SEED_COIN_REWARD_CONFIGS],
    leagueRewardSnapshots: {},
    referralCodes: {},
    referralAttributions: [],
    referralRewards: [],
    rewardCatalog: [...SEED_ZCOIN_REWARD_CATALOG],
    userInventory: [],
    redemptionTransactions: [],
    subscriptionCoinRedemptionMigrated: true,
    productionLaunchPolicyMigrated: true,
  };
}

function readDb(): LocalCommerceDatabase {
  const existing = commerceDbStore.read();
  if (!existing) {
    const initial = createInitialCommerceDb();
    commerceDbStore.write(initial);
    return initial;
  }
  const mergedFlags: CommerceFeatureFlags = {
    ...DEFAULT_COMMERCE_FLAGS,
    ...(existing.flags ?? {}),
  };
  const needsProductionPolicyReset = !existing.productionLaunchPolicyMigrated;
  if (needsProductionPolicyReset) {
    mergedFlags.commerceLiveEnabled = false;
    mergedFlags.razorpayInternationalEnabled = false;
    mergedFlags.enableSubscriptionCoinRedemption = false;
  }
  const merged: LocalCommerceDatabase = {
    ...createInitialCommerceDb(),
    ...existing,
    flags: mergedFlags,
    subscriptionCoinRedemptionMigrated: true,
    productionLaunchPolicyMigrated: true,
  };
  if (needsProductionPolicyReset) {
    commerceDbStore.write(merged);
  }
  return merged;
}

function writeDb(db: LocalCommerceDatabase): LocalCommerceDatabase {
  commerceDbStore.write(db);
  return db;
}

export interface AdminActorMeta {
  adminId: string;
  adminEmail: string;
}

/**
 * Synchronous helper for rewardEngine.ts to check if a student permanently owns
 * a cosmetic via Z-Coins purchase (preserved even after Pro expires).
 */
export function hasPermanentCosmeticOwnershipSync(
  userId: string | null | undefined,
  assetKeyOrRewardId: string,
): boolean {
  if (!userId || !assetKeyOrRewardId) return false;
  const db = commerceDbStore.read();
  if (!db?.userInventory?.length) return false;
  return db.userInventory.some(
    (inv) =>
      inv.userId === userId &&
      (inv.assetKey === assetKeyOrRewardId ||
        inv.linkedRewardId === assetKeyOrRewardId ||
        inv.rewardItemId === assetKeyOrRewardId),
  );
}

/**
 * Synchronous reader for locally persisted entitlement (used by membershipRepository
 * when Supabase is not configured so purchases/admin grants persist across reloads).
 */
export function readLocalPersistedEntitlementSync(
  userId: string | null | undefined,
): UserMembershipEntitlementRecord | null {
  if (!userId) return null;
  const db = commerceDbStore.read();
  return db?.entitlementsByUser?.[userId] ?? null;
}


type CouponApiRow = Record<string, unknown>;

function mapServerCampaign(row: CouponApiRow): CouponCampaignRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ''),
    codeMode: row.code_mode as CouponCampaignRecord['codeMode'],
    discountType: row.discount_type as CouponCampaignRecord['discountType'],
    discountValue: Number(row.discount_value),
    maxDiscountMinor: row.max_discount_minor == null ? null : Number(row.max_discount_minor),
    minPurchaseMinor: Number(row.min_purchase_minor ?? 0),
    regionScope: row.region_scope as CouponCampaignRecord['regionScope'],
    currencyScope: (row.currency_scope ?? null) as CouponCampaignRecord['currencyScope'],
    applicablePlanCodes: row.applicable_plan_codes as PlanCode[],
    audienceRule: row.audience_rule as CouponCampaignRecord['audienceRule'],
    allowedUserIds: (row.allowed_user_ids ?? []) as string[],
    maxTotalRedemptions: row.max_total_redemptions == null ? null : Number(row.max_total_redemptions),
    maxRedemptionsPerUser: Number(row.max_redemptions_per_user ?? 1),
    startsAt: String(row.starts_at),
    expiresAt: String(row.expires_at),
    status: row.status as CouponCampaignRecord['status'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapServerCouponCode(row: CouponApiRow): CouponCodeRecord {
  return {
    id: String(row.id),
    campaignId: String(row.campaign_id),
    code: String(row.code),
    maxRedemptions: row.max_redemptions == null ? null : Number(row.max_redemptions),
    redeemedCount: Number(row.redeemed_count ?? 0),
    isActive: row.is_active === true,
    assignedUserId: row.assigned_user_id == null ? null : String(row.assigned_user_id),
    createdAt: String(row.created_at),
  };
}

function mapServerCouponRedemption(row: CouponApiRow): CouponRedemptionRecord {
  return {
    id: String(row.id),
    couponCodeId: String(row.coupon_code_id),
    campaignId: String(row.campaign_id),
    userId: String(row.user_id),
    orderId: String(row.order_id),
    discountAmountMinor: Number(row.discount_amount_minor),
    currency: row.currency as CouponRedemptionRecord['currency'],
    redeemedAt: String(row.redeemed_at),
  };
}

/** Fail closed on connected deployments: no browser-local coupon or Pro grants. */
async function invokeCouponApi<T>(body: Record<string, unknown>): Promise<T> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Coupon server is unavailable.');
  const { data, error } = await client.functions.invoke<T>('commerce-coupons', { body });
  if (error || !data) {
    // Supabase FunctionsHttpError hides the function's JSON response in
    // error.context. Surface a safe server message/status instead of claiming
    // every authorization, schema or runtime error means "not deployed".
    const context = (error as { context?: unknown } | null)?.context;
    let status: number | null = null;
    let serverMessage: string | null = null;
    if (context && typeof context === 'object' && 'status' in context) {
      const value = Number((context as { status?: unknown }).status);
      if (Number.isFinite(value)) status = value;
    }
    if (context && typeof context === 'object' && 'clone' in context) {
      try {
        const response = context as Response;
        const payload: unknown = await response.clone().json();
        if (payload && typeof payload === 'object' && 'error' in payload) {
          const text = (payload as { error: unknown }).error;
          if (typeof text === 'string' && text.length <= 250) serverMessage = text;
        }
      } catch {
        // Network failures and non-JSON gateway errors are handled below.
      }
    }
    throw new Error(
      serverMessage ??
        (status != null
          ? `Commerce server rejected the request (HTTP ${status}). Check Edge Function logs.`
          : 'Commerce server unavailable. Check your connection and Edge Function logs.'),
    );
  }
  if (typeof data === 'object' && data && 'error' in data) {
    throw new Error(String((data as { error: unknown }).error));
  }
  return data;
}

function mapServerEntitlement(raw: Record<string, unknown>, userId: string): UserMembershipEntitlementRecord {
  return {
    userId, tier: raw.tier === 'pro' ? 'pro' : 'free',
    status: String(raw.status ?? 'active') as UserMembershipEntitlementRecord['status'],
    source: String(raw.source ?? 'default_free') as UserMembershipEntitlementRecord['source'],
    startedAt: String(raw.started_at ?? new Date().toISOString()),
    expiresAt: raw.expires_at == null ? null : String(raw.expires_at),
    cancelledAt: raw.cancelled_at == null ? null : String(raw.cancelled_at),
    grantedBy: raw.granted_by == null ? null : String(raw.granted_by),
    notes: raw.notes == null ? null : String(raw.notes),
    metadata: (raw.metadata ?? {}) as Record<string, unknown>,
    createdAt: String(raw.created_at ?? new Date().toISOString()),
    updatedAt: String(raw.updated_at ?? new Date().toISOString()),
  };
}

function mapServerPurchaseOrder(row: CouponApiRow, userId: string): MembershipPurchaseOrderRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id ?? userId),
    planCode: row.plan_code as PlanCode,
    billingCountry: String(row.billing_country ?? 'IN'),
    detectedCountry: row.detected_country == null ? null : String(row.detected_country),
    regionCode: row.region_code as MembershipPurchaseOrderRecord['regionCode'],
    currency: row.currency as MembershipPurchaseOrderRecord['currency'],
    listAmountMinor: Number(row.list_amount_minor ?? 0),
    baseOfferAmountMinor: Number(row.base_offer_amount_minor ?? 0),
    promotionId: row.promotion_id == null ? null : String(row.promotion_id),
    promotionDiscountMinor: Number(row.promotion_discount_minor ?? 0),
    couponCodeId: row.coupon_code_id == null ? null : String(row.coupon_code_id),
    couponCodeSnapshot: row.coupon_code_snapshot == null ? null : String(row.coupon_code_snapshot),
    couponDiscountMinor: Number(row.coupon_discount_minor ?? 0),
    taxAmountMinor: Number(row.tax_amount_minor ?? 0),
    taxRateBps: Number(row.tax_rate_bps ?? 0),
    finalAmountMinor: Number(row.final_amount_minor ?? 0),
    gateway: row.gateway as MembershipPurchaseOrderRecord['gateway'],
    razorpayOrderId: row.razorpay_order_id == null ? null : String(row.razorpay_order_id),
    razorpayPaymentId: row.razorpay_payment_id == null ? null : String(row.razorpay_payment_id),
    status: row.status as MembershipPurchaseOrderRecord['status'],
    idempotencyKey: String(row.idempotency_key ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    completedAt: row.completed_at == null ? null : String(row.completed_at),
  };
}

export const commerceRepository = {
  getSnapshot(): LocalCommerceDatabase {
    return readDb();
  },

  async fetchMembershipHistory(userId: string): Promise<{
    entitlement: UserMembershipEntitlementRecord;
    orders: MembershipPurchaseOrderRecord[];
    periods: MembershipPeriodRecord[];
  }> {
    const client = getSupabaseClient();
    if (!client) throw new Error('Membership server unavailable');
    type HistoryResponse = { userId: string; entitlement: CouponApiRow; orders: CouponApiRow[]; periods: CouponApiRow[] };
    let data: HistoryResponse | null = null;
    try {
      const result = await client.functions.invoke<HistoryResponse>('get-membership-status', { body: {} });
      if (!result.error) data = result.data;
    } catch {
      // Recover through authenticated row-level security reads.
    }
    if (!data) {
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || auth.user?.id !== userId) throw new Error('Unable to verify membership history');
      const db = client as unknown as SupabaseClient;
      const readRows = async (table: 'membership_periods' | 'membership_purchase_orders') => {
        const rows: CouponApiRow[] = [];
        for (let offset = 0; ; offset += 200) {
          const { data: page, error } = await db.from(table).select('*').eq('user_id', userId)
            .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + 199);
          if (error) throw error;
          rows.push(...(page ?? []));
          if (!page || page.length < 200) return rows;
        }
      };
      const [entitlement, orders, periods] = await Promise.all([
        db.from('user_membership_entitlements').select('*').eq('user_id', userId).maybeSingle(),
        readRows('membership_purchase_orders'), readRows('membership_periods'),
      ]);
      if (entitlement.error) throw entitlement.error;
      const { data: current, error: currentError } = await client.auth.getUser();
      if (currentError || current.user?.id !== userId) throw new Error('Unable to verify membership history');
      data = { userId, entitlement: entitlement.data ?? { user_id: userId, tier: 'free', status: 'active', source: 'default_free' }, orders, periods };
    }
    if (data.userId !== userId || !data.entitlement || data.entitlement.user_id !== userId ||
        !Array.isArray(data.orders) || !Array.isArray(data.periods)) {
      throw new Error('Unable to verify membership history');
    }
    return {
      entitlement: mapServerEntitlement(data.entitlement, userId),
      orders: data.orders.filter(row => row.user_id === userId).map(row => mapServerPurchaseOrder(row, userId)),
      periods: data.periods.filter(row => row.user_id === userId).map(row => ({
        id: String(row.id), userId, planCode: (row.plan_code ?? null) as MembershipPeriodRecord['planCode'],
        source: row.source as MembershipPeriodRecord['source'], orderId: row.order_id == null ? null : String(row.order_id),
        durationMonths: Number(row.duration_months), startsAt: String(row.starts_at), endsAt: String(row.ends_at),
        status: row.status as MembershipPeriodRecord['status'], reason: row.reason == null ? null : String(row.reason),
        grantedBy: row.granted_by == null ? null : String(row.granted_by), createdAt: String(row.created_at),
      })),
    };
  },

  async fetchSharedPricingSnapshot(): Promise<{
    prices: MembershipPriceRecord[];
    history: MembershipPriceHistoryRecord[];
    flags: CommerceFeatureFlags;
  }> {
    const data = await invokeCouponApi<{
      prices: CouponApiRow[];
      history: CouponApiRow[];
      flags: CommerceFeatureFlags;
    }>({ action: 'prices' });
    const prices = data.prices.map((p): MembershipPriceRecord => ({
      id: String(p.id),
      planCode: p.plan_code as MembershipPriceRecord['planCode'],
      regionCode: p.region_code as MembershipPriceRecord['regionCode'],
      currency: p.currency as MembershipPriceRecord['currency'],
      referenceAmountMinor: Number(p.reference_amount_minor),
      offerAmountMinor: Number(p.offer_amount_minor),
      pricingMode: p.pricing_mode as MembershipPriceRecord['pricingMode'],
      isActive: Boolean(p.is_active),
      effectiveFrom: String(p.effective_from ?? p.updated_at ?? ''),
      updatedAt: String(p.updated_at ?? ''),
    }));
    const history = data.history.map((h): MembershipPriceHistoryRecord => ({
      id: String(h.id),
      planCode: h.plan_code as MembershipPriceHistoryRecord['planCode'],
      regionCode: h.region_code as MembershipPriceHistoryRecord['regionCode'],
      currency: h.currency as MembershipPriceHistoryRecord['currency'],
      actualChargedAmountMinor: Number(h.actual_charged_amount_minor),
      referenceAmountMinor: Number(h.reference_amount_minor),
      recordedAt: String(h.recorded_at),
      changeReason: String(h.change_reason ?? ''),
    }));
    return { prices, history, flags: data.flags };
  },

  async fetchSharedCouponSnapshot(): Promise<{
    campaigns: CouponCampaignRecord[];
    codes: CouponCodeRecord[];
    redemptions: CouponRedemptionRecord[];
  }> {
    const data = await invokeCouponApi<{
      campaigns: CouponApiRow[];
      codes: CouponApiRow[];
      redemptions: CouponApiRow[];
    }>({ action: 'list' });
    return {
      campaigns: data.campaigns.map(mapServerCampaign),
      codes: data.codes.map(mapServerCouponCode),
      redemptions: data.redemptions.map(mapServerCouponRedemption),
    };
  },

  clearAllForTests(): void {
    commerceDbStore.clear();
  },

  async invokeEdgeFunction<TResponse>(
    functionName: string,
    body: Record<string, unknown>,
  ): Promise<TResponse | null> {
    if (!isSupabaseConfigured()) return null;
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.functions.invoke<TResponse>(
        functionName,
        { body },
      );
      if (error || !data) return null;
      return data;
    } catch {
      return null;
    }
  },

  // --------------------------------------------------------------------------
  // PRICING, PROMOTIONS & CHECKOUT SUMMARY
  // --------------------------------------------------------------------------
  async getCheckoutSummary(params: {
    userId: string;
    planCode: PlanCode;
    billingCountry: string;
    detectedCountry?: string;
    couponCode?: string | null;
    now?: Date;
  }): Promise<{
    summary: CheckoutSummaryResult;
    couponValidation: CouponValidationResult | null;
  }> {
    const db = readDb();
    if (isSupabaseConfigured()) {
      // Never quote a stale browser price for a real cloud checkout.
      const pricing = await commerceRepository.fetchSharedPricingSnapshot();
      db.prices = pricing.prices;
      db.priceHistory = pricing.history;
      db.flags = pricing.flags;
    }
    const { regionCode, currency, normalizedCountry } = resolveRegionFromCountry(
      params.billingCountry,
    );
    const plan =
      db.plans.find((p) => p.code === params.planCode) ?? db.plans[0]!;
    const price =
      db.prices.find(
        (p) =>
          p.planCode === plan.code &&
          p.regionCode === regionCode &&
          p.currency === currency,
      );
    if (!price || !price.isActive) throw new Error('Pricing unavailable for this plan and region');

    const evaluatedPricing = evaluatePlanPricing({
      plan,
      price,
      priceHistory: db.priceHistory,
      promotions: db.promotions,
      now: params.now,
    });

    const hasPriorPaidOrder = db.orders.some(
      (o) => o.userId === params.userId && o.status === 'paid',
    );

    let couponValidation: CouponValidationResult | null = null;
    if (params.couponCode && params.couponCode.trim().length > 0) {
      couponValidation = validateCouponForCheckout({
        rawCode: params.couponCode,
        userId: params.userId,
        isNewCustomer: !hasPriorPaidOrder,
        planCode: plan.code,
        regionCode,
        currency,
        orderSubtotalMinor: evaluatedPricing.effectiveAmountMinor,
        campaigns: db.couponCampaigns,
        codes: db.couponCodes,
        redemptions: db.couponRedemptions,
        holds: db.couponHolds,
        now: params.now,
      });
    }

    const summary = buildCheckoutSummary({
      planCode: plan.code,
      billingCountry: normalizedCountry,
      detectedCountry: params.detectedCountry || normalizedCountry,
      evaluatedPricing,
      couponValidation,
      flags: db.flags,
    });

    if (isSupabaseConfigured() && params.couponCode?.trim()) {
      try {
        const result = await invokeCouponApi<{
          valid: boolean;
          normalizedCode: string;
          errorCode: CouponValidationResult['errorCode'];
          errorMessage: string | null;
          discountAmountMinor: number;
          finalAmountMinor: number;
          pricing?: {
            listAmountMinor: number;
            baseOfferAmountMinor: number;
            promotionDiscountMinor: number;
            subtotalMinor: number;
            taxAmountMinor: number;
            taxRateBps: number;
            currency: CheckoutSummaryResult['currency'];
            regionCode: CheckoutSummaryResult['regionCode'];
          };
        }>({
          action: 'preview',
          couponCode: params.couponCode,
          planCode: params.planCode,
          billingCountry: params.billingCountry,
        });
        const validated: CouponValidationResult = {
          valid: Boolean(result.valid),
          normalizedCode: result.normalizedCode,
          errorCode: result.errorCode,
          errorMessage: result.errorMessage,
          campaign: null,
          couponCode: null,
          discountAmountMinor: Number(result.discountAmountMinor ?? 0),
          finalAmountMinor: Number(result.finalAmountMinor ?? 0),
        };
        const serverSummary: CheckoutSummaryResult = result.valid ? {
          ...summary,
          listAmountMinor: result.pricing?.listAmountMinor ?? summary.listAmountMinor,
          baseOfferAmountMinor: result.pricing?.baseOfferAmountMinor ?? summary.baseOfferAmountMinor,
          promotionDiscountMinor: result.pricing?.promotionDiscountMinor ?? summary.promotionDiscountMinor,
          couponDiscountMinor: validated.discountAmountMinor,
          subtotalMinor: result.pricing?.subtotalMinor ?? summary.subtotalMinor,
          taxAmountMinor: result.pricing?.taxAmountMinor ?? summary.taxAmountMinor,
          taxRateBps: result.pricing?.taxRateBps ?? summary.taxRateBps,
          finalAmountMinor: validated.finalAmountMinor,
          appliedCouponCode: result.normalizedCode,
          currency: result.pricing?.currency ?? summary.currency,
          regionCode: result.pricing?.regionCode ?? summary.regionCode,
          gatewayAvailable: validated.finalAmountMinor === 0 || summary.gatewayAvailable,
          gatewayNotice: validated.finalAmountMinor === 0 ? null : summary.gatewayNotice,
        } : summary;
        return { summary: serverSummary, couponValidation: validated };
      } catch {
        return {
          summary,
          couponValidation: {
            valid: false,
            normalizedCode: params.couponCode.trim().toUpperCase(),
            errorCode: 'not_found',
            errorMessage: 'Unable to verify this coupon with the server. Please try again.',
            campaign: null,
            couponCode: null,
            discountAmountMinor: 0,
            finalAmountMinor: summary.finalAmountMinor,
          },
        };
      }
    }
    return { summary, couponValidation };
  },

  // --------------------------------------------------------------------------
  // RAZORPAY ORDER CREATION, VERIFICATION & WEBHOOK HANDLING
  // --------------------------------------------------------------------------
  async createPurchaseOrder(params: {
    userId: string;
    userEmail?: string;
    planCode: PlanCode;
    billingCountry: string;
    detectedCountry?: string;
    couponCode?: string | null;
    idempotencyKey?: string;
    allowDevSandboxBypass?: boolean;
    now?: Date;
  }): Promise<{
    order: MembershipPurchaseOrderRecord;
    summary: CheckoutSummaryResult;
    activatedEntitlement?: UserMembershipEntitlementRecord;
    razorpayKeyId?: string | null;
  }> {
    // Authenticated production/staging checkouts must be finalized by the server.
    // Never fall back to local coupon validation or simulated Pro grants.
    if (isSupabaseConfigured()) {
      const client = getSupabaseClient();
      if (!client) throw new Error('Checkout backend unavailable.');
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError || !authData.user || authData.user.id !== params.userId) {
        throw new Error('Sign in to your account before purchasing Pro.');
      }
      const { data, error } = await client.functions.invoke<{
        order?: CouponApiRow;
        activatedEntitlement?: Record<string, unknown> | null;
        razorpayKeyId?: string | null;
        error?: string;
      }>('create-razorpay-order', {
        body: {
          planCode: params.planCode,
          billingCountry: params.billingCountry,
          couponCode: params.couponCode ?? null,
          idempotencyKey: params.idempotencyKey ??
            `ord_${params.userId}_${params.planCode}_${Date.now()}`,
        },
      });
      if (error || !data || !data.order || data.error) {
        throw new Error(data?.error || 'Server checkout failed. No purchase was activated.');
      }
      const order = mapServerPurchaseOrder(data.order, params.userId);
      // Local pricing is display-only. The Edge Function recomputes final amounts.
      const localPreview = await this.getCheckoutSummary({
        userId: params.userId, planCode: params.planCode,
        billingCountry: params.billingCountry,
        detectedCountry: params.detectedCountry,
      });
      const summary: CheckoutSummaryResult = {
        ...localPreview.summary,
        listAmountMinor: order.listAmountMinor,
        baseOfferAmountMinor: order.baseOfferAmountMinor,
        promotionDiscountMinor: order.promotionDiscountMinor,
        couponDiscountMinor: order.couponDiscountMinor,
        subtotalMinor: Math.max(
          0,
          order.baseOfferAmountMinor - order.promotionDiscountMinor - order.couponDiscountMinor,
        ),
        taxAmountMinor: order.taxAmountMinor,
        taxRateBps: order.taxRateBps,
        finalAmountMinor: order.finalAmountMinor,
        appliedCouponCode: order.couponCodeSnapshot,
        currency: order.currency,
        regionCode: order.regionCode,
        gatewayAvailable: order.gateway === 'free_coupon' || localPreview.summary.gatewayAvailable,
      };
      const rawEnt = data.activatedEntitlement;
      const activatedEntitlement =
        rawEnt && String(rawEnt.user_id) === params.userId && rawEnt.tier === 'pro'
          ? mapServerEntitlement(rawEnt, params.userId)
          : undefined;
      if (order.gateway === 'free_coupon' && order.status === 'paid' && !activatedEntitlement) {
        throw new Error('Coupon order was not confirmed as a Pro entitlement. Contact support; do not redeem again.');
      }
      return { order, summary, activatedEntitlement, razorpayKeyId: data.razorpayKeyId };
    }

    const now = params.now ?? new Date();
    const nowIso = now.toISOString();
    const db = readDb();

    const idemKey =
      params.idempotencyKey ||
      `ord_${params.userId}_${params.planCode}_${Date.now()}`;
    const existingOrder = db.orders.find(
      (o) => o.idempotencyKey === idemKey && o.userId === params.userId,
    );
    const { summary, couponValidation } = await this.getCheckoutSummary({
      userId: params.userId,
      planCode: params.planCode,
      billingCountry: params.billingCountry,
      detectedCountry: params.detectedCountry,
      couponCode: params.couponCode,
      now,
    });

    if (existingOrder) {
      return { order: existingOrder, summary };
    }

    if (params.couponCode && couponValidation && !couponValidation.valid) {
      throw new Error(couponValidation.errorMessage || 'Invalid coupon code.');
    }

    if (!summary.gatewayAvailable && summary.finalAmountMinor > 0 && !params.allowDevSandboxBypass) {
      throw new Error(
        summary.gatewayNotice ||
          'Payment checkout is currently unavailable for this region.',
      );
    }

    // If Supabase Edge Function is configured & live, delegate order creation to server
    if (isSupabaseConfigured() && db.flags.commerceLiveEnabled) {
      const remote = await this.invokeEdgeFunction<{
        order: MembershipPurchaseOrderRecord;
      }>('create-razorpay-order', {
        planCode: params.planCode,
        billingCountry: summary.billingCountry,
        couponCode: summary.appliedCouponCode,
        idempotencyKey: idemKey,
      });
      if (remote?.order) {
        return { order: remote.order, summary };
      }
    }

    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const isFreeCouponCheckout = summary.finalAmountMinor === 0;
    const razorpayOrderId = isFreeCouponCheckout
      ? null
      : `order_rzp_${Math.random().toString(36).slice(2, 12)}`;

    const order: MembershipPurchaseOrderRecord = {
      id: orderId,
      userId: params.userId,
      userEmail: params.userEmail,
      planCode: params.planCode,
      billingCountry: summary.billingCountry,
      detectedCountry: summary.detectedCountry,
      regionCode: summary.regionCode,
      currency: summary.currency,
      listAmountMinor: summary.listAmountMinor,
      baseOfferAmountMinor: summary.baseOfferAmountMinor,
      promotionId: summary.pricingEvaluated.activePromotion?.id ?? null,
      promotionDiscountMinor: summary.promotionDiscountMinor,
      couponCodeId: couponValidation?.couponCode?.id ?? null,
      couponCodeSnapshot: summary.appliedCouponCode,
      couponDiscountMinor: summary.couponDiscountMinor,
      taxAmountMinor: summary.taxAmountMinor,
      taxRateBps: summary.taxRateBps,
      finalAmountMinor: summary.finalAmountMinor,
      gateway: isFreeCouponCheckout ? 'free_coupon' : 'razorpay',
      razorpayOrderId,
      razorpayPaymentId: null,
      status: isFreeCouponCheckout ? 'paid' : 'pending_payment',
      idempotencyKey: idemKey,
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: isFreeCouponCheckout ? nowIso : null,
    };

    db.orders.unshift(order);

    // Reserve coupon hold atomically (15-minute expiry)
    if (couponValidation?.valid && couponValidation.couponCode && couponValidation.campaign) {
      const hold: CouponReservationHoldRecord = {
        id: `hold_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        couponCodeId: couponValidation.couponCode.id,
        campaignId: couponValidation.campaign.id,
        userId: params.userId,
        orderId: order.id,
        status: isFreeCouponCheckout ? 'converted' : 'held',
        expiresAt: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
        createdAt: nowIso,
      };
      db.couponHolds.unshift(hold);

      if (isFreeCouponCheckout) {
        db.couponRedemptions.unshift({
          id: `red_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          couponCodeId: couponValidation.couponCode.id,
          campaignId: couponValidation.campaign.id,
          userId: params.userId,
          orderId: order.id,
          discountAmountMinor: summary.couponDiscountMinor,
          currency: summary.currency,
          redeemedAt: nowIso,
        });
        const codeRow = db.couponCodes.find(
          (c) => c.id === couponValidation.couponCode!.id,
        );
        if (codeRow) {
          codeRow.redeemedCount += 1;
        }
      }
    }

    let activatedEntitlement: UserMembershipEntitlementRecord | undefined;
    if (isFreeCouponCheckout) {
      activatedEntitlement = this._activateProPeriodInternal(db, {
        userId: params.userId,
        planCode: params.planCode,
        durationMonths: PLAN_DURATION_MONTHS[params.planCode],
        source: 'promo_grant',
        orderId: order.id,
        reason: `100% coupon redemption (${summary.appliedCouponCode})`,
        now,
      });
    }

    writeDb(db);
    return { order, summary, activatedEntitlement };
  },

  /**
   * Finalizes a Razorpay order after signature verification and capture confirmation.
   * Fully idempotent on orderId / razorpayPaymentId so duplicate verify + webhook calls
   * never extend a subscription twice.
   */
  async finalizeVerifiedPayment(params: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    signatureVerified: boolean;
    paymentMethod?: string;
    razorpaySignature?: string;
    now?: Date;
  }): Promise<{
    order: MembershipPurchaseOrderRecord;
    entitlement: UserMembershipEntitlementRecord;
    alreadyProcessed: boolean;
  }> {
    if (isSupabaseConfigured()) {
      if (!params.razorpaySignature) {
        throw new Error('Missing signed Razorpay checkout response. Membership not activated.');
      }
      const client = getSupabaseClient();
      if (!client) throw new Error('Payment verification server unavailable.');
      const { data: authData } = await client.auth.getUser();
      if (!authData.user) throw new Error('Sign in to verify your payment.');
      const { data, error } = await client.functions.invoke<{
        verified?: boolean;
        error?: string;
        entitlement?: Record<string, unknown>;
        alreadyProcessed?: boolean;
      }>('verify-razorpay-payment', {
        body: {
          razorpay_order_id: params.razorpayOrderId,
          razorpay_payment_id: params.razorpayPaymentId,
          razorpay_signature: params.razorpaySignature,
        },
      });
      if (error || !data?.verified || !data.entitlement || data.error) {
        throw new Error(data?.error || 'Payment verification pending. Please contact support if your account was charged.');
      }
      const entitlement = mapServerEntitlement(data.entitlement, authData.user.id);
      if (entitlement.tier !== 'pro') throw new Error('Payment verified, but Pro activation is pending.');
      return {
        order: mapServerPurchaseOrder({
          id: params.orderId, user_id: authData.user.id, status: 'paid',
          razorpay_order_id: params.razorpayOrderId,
          razorpay_payment_id: params.razorpayPaymentId,
        }, authData.user.id),
        entitlement,
        alreadyProcessed: Boolean(data.alreadyProcessed),
      };
    }
    if (!params.signatureVerified) {
      throw new Error('Payment signature verification failed. Membership not activated.');
    }

    const now = params.now ?? new Date();
    const nowIso = now.toISOString();
    const db = readDb();

    const order = db.orders.find(
      (o) =>
        o.id === params.orderId ||
        (o.razorpayOrderId && o.razorpayOrderId === params.razorpayOrderId),
    );
    if (!order) {
      throw new Error('Purchase order not found.');
    }

    if (order.status === 'paid') {
      const existingEnt = db.entitlementsByUser[order.userId];
      if (!existingEnt) {
        throw new Error('Paid order missing entitlement record.');
      }
      return { order, entitlement: existingEnt, alreadyProcessed: true };
    }

    order.status = 'paid';
    order.razorpayPaymentId = params.razorpayPaymentId;
    order.completedAt = nowIso;
    order.updatedAt = nowIso;

    // Record payment ledger row
    const existingPay = db.payments.find(
      (p) => p.razorpayPaymentId === params.razorpayPaymentId,
    );
    if (!existingPay) {
      const paymentRecord: MembershipPaymentRecord = {
        id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        orderId: order.id,
        userId: order.userId,
        gateway: 'razorpay',
        razorpayOrderId: params.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignatureVerified: true,
        paymentMethod: params.paymentMethod ?? 'upi',
        amountMinor: order.finalAmountMinor,
        currency: order.currency,
        status: 'captured',
        failureCode: null,
        failureReason: null,
        verifiedAt: nowIso,
        createdAt: nowIso,
      };
      db.payments.unshift(paymentRecord);
    }

    // Convert coupon hold -> finalized redemption
    if (order.couponCodeId) {
      const hold = db.couponHolds.find(
        (h) => h.orderId === order.id && h.couponCodeId === order.couponCodeId,
      );
      if (hold) {
        hold.status = 'converted';
      }
      const alreadyRedeemed = db.couponRedemptions.some((r) => r.orderId === order.id);
      if (!alreadyRedeemed) {
        const codeRow = db.couponCodes.find((c) => c.id === order.couponCodeId);
        if (codeRow) {
          codeRow.redeemedCount += 1;
          db.couponRedemptions.unshift({
            id: `red_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            couponCodeId: codeRow.id,
            campaignId: codeRow.campaignId,
            userId: order.userId,
            orderId: order.id,
            discountAmountMinor: order.couponDiscountMinor,
            currency: order.currency,
            redeemedAt: nowIso,
          });
        }
      }
    }

    const entitlement = this._activateProPeriodInternal(db, {
      userId: order.userId,
      planCode: order.planCode,
      durationMonths: PLAN_DURATION_MONTHS[order.planCode],
      source: 'payment',
      orderId: order.id,
      reason: `Razorpay payment verified (${params.razorpayPaymentId})`,
      now,
    });

    writeDb(db);
    return { order, entitlement, alreadyProcessed: false };
  },

  async failOrCancelOrder(params: {
    orderId: string;
    status: 'failed' | 'cancelled' | 'expired';
    failureCode?: string;
    failureReason?: string;
  }): Promise<void> {
    const db = readDb();
    const order = db.orders.find((o) => o.id === params.orderId);
    if (!order || order.status === 'paid') return;

    const nowIso = new Date().toISOString();
    order.status = params.status;
    order.updatedAt = nowIso;

    // Release any held coupon so user is not locked out after failed payment
    for (const hold of db.couponHolds) {
      if (hold.orderId === order.id && hold.status === 'held') {
        hold.status = params.status === 'expired' ? 'expired' : 'released';
      }
    }

    if (params.status === 'failed') {
      db.payments.unshift({
        id: `pay_fail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        orderId: order.id,
        userId: order.userId,
        gateway: 'razorpay',
        razorpayOrderId: order.razorpayOrderId,
        razorpayPaymentId: null,
        razorpaySignatureVerified: false,
        paymentMethod: null,
        amountMinor: order.finalAmountMinor,
        currency: order.currency,
        status: 'failed',
        failureCode: params.failureCode ?? 'PAYMENT_FAILED',
        failureReason: params.failureReason ?? 'Payment was not completed.',
        verifiedAt: null,
        createdAt: nowIso,
      });
    }

    writeDb(db);
  },

  /**
   * Processes a verified Razorpay webhook event idempotently with out-of-order protection.
   */
  async processWebhookEvent(params: {
    eventId: string;
    eventType: 'payment.captured' | 'order.paid' | 'payment.failed' | 'refund.processed';
    signatureValid: boolean;
    razorpayOrderId: string;
    razorpayPaymentId?: string;
    now?: Date;
  }): Promise<{ deduplicated: boolean; processed: boolean }> {
    const now = params.now ?? new Date();
    const nowIso = now.toISOString();
    const db = readDb();

    // Reject invalid signatures BEFORE recording eventId so forged requests cannot poison deduplication
    if (!params.signatureValid) {
      return { deduplicated: false, processed: false };
    }

    const existingEvent = db.webhookEvents.find((e) => e.eventId === params.eventId);
    if (existingEvent) {
      return { deduplicated: true, processed: existingEvent.processed };
    }

    const record: PaymentWebhookEventRecord = {
      id: `wh_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      provider: 'razorpay',
      eventId: params.eventId,
      eventType: params.eventType,
      signatureValid: true,
      processed: false,
      processingError: null,
      receivedAt: nowIso,
      processedAt: null,
    };

    db.webhookEvents.unshift(record);
    writeDb(db);

    const order = readDb().orders.find(
      (o) => o.razorpayOrderId === params.razorpayOrderId,
    );

    if (order) {
      if (
        (params.eventType === 'payment.captured' || params.eventType === 'order.paid') &&
        params.razorpayPaymentId
      ) {
        await this.finalizeVerifiedPayment({
          orderId: order.id,
          razorpayOrderId: params.razorpayOrderId,
          razorpayPaymentId: params.razorpayPaymentId,
          signatureVerified: true,
          now,
        });
      } else if (params.eventType === 'payment.failed') {
        // Out-of-order protection: never downgrade an already paid order on delayed failed event
        if (order.status !== 'paid') {
          await this.failOrCancelOrder({
            orderId: order.id,
            status: 'failed',
            failureReason: 'Reported failed via webhook',
          });
        }
      } else if (params.eventType === 'refund.processed') {
        const nextDb = readDb();
        const targetOrder = nextDb.orders.find((o) => o.id === order.id);
        if (targetOrder) {
          targetOrder.status = 'refunded';
          targetOrder.updatedAt = nowIso;
        }
        const targetPayment = nextDb.payments.find((p) => p.orderId === order.id);
        if (targetPayment) {
          targetPayment.status = 'refunded';
        }
        // Revoke membership periods created by this refunded order and recompute active entitlement
        for (const period of nextDb.membershipPeriods) {
          if (period.orderId === order.id && period.status !== 'revoked') {
            period.status = 'revoked';
            period.reason = `Revoked via refund webhook (${params.eventId})`;
          }
        }
        const remainingActivePeriods = nextDb.membershipPeriods
          .filter(
            (p) =>
              p.userId === order.userId &&
              (p.status === 'active' || p.status === 'extended') &&
              new Date(p.endsAt).getTime() > now.getTime(),
          )
          .sort((a, b) => new Date(b.endsAt).getTime() - new Date(a.endsAt).getTime());

        const existingEnt = nextDb.entitlementsByUser[order.userId];
        if (existingEnt) {
          if (remainingActivePeriods.length > 0) {
            existingEnt.tier = 'pro';
            existingEnt.status = 'active';
            existingEnt.expiresAt = remainingActivePeriods[0]!.endsAt;
            existingEnt.updatedAt = nowIso;
          } else {
            existingEnt.tier = 'free';
            existingEnt.status = 'cancelled';
            existingEnt.expiresAt = nowIso;
            existingEnt.cancelledAt = nowIso;
            existingEnt.notes = `Refund processed (${params.eventId})`;
            existingEnt.updatedAt = nowIso;
          }
        }
        writeDb(nextDb);
      }
    }

    const updatedDb = readDb();
    const savedEvent = updatedDb.webhookEvents.find((e) => e.eventId === params.eventId);
    if (savedEvent) {
      savedEvent.processed = true;
      savedEvent.processedAt = new Date().toISOString();
      writeDb(updatedDb);
    }

    return { deduplicated: false, processed: true };
  },

  _activateProPeriodInternal(
    db: LocalCommerceDatabase,
    params: {
      userId: string;
      planCode: PlanCode | null;
      durationMonths: number;
      source: 'payment' | 'manual_grant' | 'promo_grant' | 'coin_redemption';
      orderId: string | null;
      grantedBy?: string | null;
      reason: string;
      now?: Date;
    },
  ): UserMembershipEntitlementRecord {
    const now = params.now ?? new Date();
    const nowIso = now.toISOString();
    const existing = db.entitlementsByUser[params.userId];

    const window = computeProPeriodWindow({
      existingTier: existing?.tier ?? 'free',
      existingStatus: existing?.status ?? 'active',
      existingExpiresAt: existing?.expiresAt ?? null,
      durationMonths: params.durationMonths,
      now,
    });

    const period: MembershipPeriodRecord = {
      id: `per_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId: params.userId,
      planCode: params.planCode,
      source: params.source,
      orderId: params.orderId,
      durationMonths: params.durationMonths,
      startsAt: window.startsAt,
      endsAt: window.endsAt,
      status: window.wasExtended ? 'extended' : 'active',
      reason: params.reason,
      grantedBy: params.grantedBy ?? null,
      createdAt: nowIso,
    };
    db.membershipPeriods.unshift(period);

    const updatedEntitlement: UserMembershipEntitlementRecord = {
      userId: params.userId,
      tier: 'pro',
      status: 'active',
      source: params.source,
      startedAt: window.wasExtended && existing ? existing.startedAt : nowIso,
      expiresAt: window.endsAt,
      cancelledAt: null,
      grantedBy: params.grantedBy ?? existing?.grantedBy ?? null,
      notes: params.reason,
      metadata: {
        ...(existing?.metadata ?? {}),
        planCode: params.planCode,
        activePeriodId: period.id,
        lastOrderId: params.orderId,
      },
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    db.entitlementsByUser[params.userId] = updatedEntitlement;
    return updatedEntitlement;
  },

  // --------------------------------------------------------------------------
  // Z-COINS WALLET, IMMUTABLE LEDGER & REWARDS
  // --------------------------------------------------------------------------
  getOrCreateWallet(userId: string): CoinWalletRecord {
    const db = readDb();
    if (!db.walletsByUser[userId]) {
      db.walletsByUser[userId] = createEmptyCoinWallet(userId);
      writeDb(db);
    }
    return db.walletsByUser[userId]!;
  },

  async applyZCoinTransaction(params: {
    userId: string;
    transactionType: ZCoinTransactionType;
    amount: number;
    referenceType: string;
    referenceId: string;
    idempotencyKey: string;
    description: string;
    metadata?: Record<string, unknown>;
    createdBy?: string | null;
    nowIso?: string;
  }): Promise<{ wallet: CoinWalletRecord; entry: CoinLedgerEntry; wasDuplicate: boolean }> {
    const db = readDb();
    const wallet = db.walletsByUser[params.userId] ?? createEmptyCoinWallet(params.userId);
    const result = applyLedgerMutation({
      wallet,
      existingLedger: db.coinLedger,
      transactionType: params.transactionType,
      amount: params.amount,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      idempotencyKey: params.idempotencyKey,
      description: params.description,
      metadata: params.metadata,
      createdBy: params.createdBy,
      nowIso: params.nowIso,
    });

    if (!result.wasDuplicate) {
      db.walletsByUser[params.userId] = result.wallet;
      db.coinLedger.unshift(result.entry);
      writeDb(db);
    }
    return result;
  },

  async grantSignupBonusIfEligible(userId: string): Promise<CoinLedgerEntry | null> {
    const db = readDb();
    const cfg = db.coinRewardConfigs.find((c) => c.rewardKey === 'signup_bonus');
    if (!cfg || !cfg.isEnabled || cfg.coinAmount <= 0) return null;

    const wallet = this.getOrCreateWallet(userId);
    if (wallet.signupBonusClaimed) return null;

    const res = await this.applyZCoinTransaction({
      userId,
      transactionType: 'signup_bonus',
      amount: cfg.coinAmount,
      referenceType: 'account_signup',
      referenceId: userId,
      idempotencyKey: `signup_bonus:${userId}`,
      description: 'Welcome signup bonus Z-Coins',
    });
    return res.wasDuplicate ? null : res.entry;
  },

  // --------------------------------------------------------------------------
  // LEAGUE SEASON REWARD SNAPSHOT & IDEMPOTENT COIN AWARDS
  // --------------------------------------------------------------------------
  freezeSeasonRewardSnapshot(
    seasonId: string,
    leagueType: 'weekly' | 'biweekly',
  ): LeagueSeasonRewardSnapshot {
    const db = readDb();
    if (db.leagueRewardSnapshots[seasonId]) {
      return db.leagueRewardSnapshots[seasonId]!;
    }
    const snapshot = buildSeasonRewardSnapshot({
      seasonId,
      leagueType,
      configs: db.coinRewardConfigs,
    });
    db.leagueRewardSnapshots[seasonId] = snapshot;
    writeDb(db);
    return snapshot;
  },

  async awardLeagueSubmissionCoins(params: {
    userId: string;
    seasonId: string;
    leagueType: 'weekly' | 'biweekly';
  }): Promise<{
    submissionAwarded: number;
    firstParticipationAwarded: number;
  }> {
    const snapshot = this.freezeSeasonRewardSnapshot(params.seasonId, params.leagueType);
    let submissionAwarded = 0;
    let firstParticipationAwarded = 0;

    if (snapshot.submissionCoins > 0) {
      const subRes = await this.applyZCoinTransaction({
        userId: params.userId,
        transactionType: 'league_submission_reward',
        amount: snapshot.submissionCoins,
        referenceType: 'league_season',
        referenceId: params.seasonId,
        idempotencyKey: `league_submission:${params.seasonId}:${params.userId}`,
        description: `${params.leagueType === 'weekly' ? 'Weekly' : 'Biweekly'} League valid submission reward`,
        metadata: { seasonId: params.seasonId, leagueType: params.leagueType },
      });
      if (!subRes.wasDuplicate) {
        submissionAwarded = snapshot.submissionCoins;
      }
    }

    const wallet = this.getOrCreateWallet(params.userId);
    if (!wallet.firstLeagueBonusClaimed && snapshot.firstParticipationCoins > 0) {
      const firstRes = await this.applyZCoinTransaction({
        userId: params.userId,
        transactionType: 'first_league_participation',
        amount: snapshot.firstParticipationCoins,
        referenceType: 'league_first_participation',
        referenceId: params.seasonId,
        idempotencyKey: `first_league_participation:${params.userId}`,
        description: 'First ever ZUSTUDY League participation bonus',
        metadata: { seasonId: params.seasonId, leagueType: params.leagueType },
      });
      if (!firstRes.wasDuplicate) {
        firstParticipationAwarded = snapshot.firstParticipationCoins;
      }
    }

    return { submissionAwarded, firstParticipationAwarded };
  },

  async finalizeLeagueSeasonRankCoins(params: {
    seasonId: string;
    leagueType: 'weekly' | 'biweekly';
    seasonEndAt?: string;
    nowMs?: number;
    requireVerifiedEmail?: boolean;
    rankedEntries: Array<{
      userId: string;
      rank: number;
      isGenerated?: boolean;
      emailVerified?: boolean;
    }>;
  }): Promise<{
    awardedCount: number;
    totalCoinsAwarded: number;
    skippedGeneratedCount: number;
    skippedUnverifiedCount: number;
    deferredUntilSeasonEnd: boolean;
  }> {
    if (params.seasonEndAt) {
      const endMs = Date.parse(params.seasonEndAt);
      const nowMs = params.nowMs ?? Date.now();
      if (Number.isFinite(endMs) && nowMs < endMs) {
        return {
          awardedCount: 0,
          totalCoinsAwarded: 0,
          skippedGeneratedCount: 0,
          skippedUnverifiedCount: 0,
          deferredUntilSeasonEnd: true,
        };
      }
    }

    const snapshot = this.freezeSeasonRewardSnapshot(params.seasonId, params.leagueType);
    let awardedCount = 0;
    let totalCoinsAwarded = 0;
    let skippedGeneratedCount = 0;
    let skippedUnverifiedCount = 0;

    for (const entry of params.rankedEntries) {
      const bonus = resolveLeagueRankCoinBonus(entry.rank, snapshot);
      if (bonus <= 0) continue;

      if (
        !isLeagueRewardEligible(entry, {
          requireVerifiedEmail: params.requireVerifiedEmail,
        })
      ) {
        if (
          entry.isGenerated ||
          !isLeagueRewardEligible(
            { userId: entry.userId, isGenerated: entry.isGenerated, emailVerified: true },
            { requireVerifiedEmail: false },
          )
        ) {
          skippedGeneratedCount += 1;
        } else {
          skippedUnverifiedCount += 1;
        }
        continue;
      }

      const res = await this.applyZCoinTransaction({
        userId: entry.userId,
        transactionType: 'league_rank_reward',
        amount: bonus,
        referenceType: 'league_season_rank',
        referenceId: params.seasonId,
        idempotencyKey: `league_rank:${params.seasonId}:${entry.userId}`,
        description: `${params.leagueType === 'weekly' ? 'Weekly' : 'Biweekly'} League Rank #${entry.rank} reward`,
        metadata: {
          seasonId: params.seasonId,
          leagueType: params.leagueType,
          rank: entry.rank,
        },
      });
      if (!res.wasDuplicate) {
        awardedCount += 1;
        totalCoinsAwarded += bonus;
      }
    }

    const db = readDb();
    if (db.leagueRewardSnapshots[params.seasonId]) {
      db.leagueRewardSnapshots[params.seasonId]!.finalizedAt = new Date().toISOString();
      writeDb(db);
    }

    return {
      awardedCount,
      totalCoinsAwarded,
      skippedGeneratedCount,
      skippedUnverifiedCount,
      deferredUntilSeasonEnd: false,
    };
  },

  // --------------------------------------------------------------------------
  // REFERRAL SYSTEM
  // --------------------------------------------------------------------------
  getOrCreateReferralCode(userId: string, displayName?: string | null): UserReferralCodeRecord {
    const db = readDb();
    if (db.referralCodes[userId]) {
      return db.referralCodes[userId]!;
    }
    const existingCodes = new Set(
      Object.values(db.referralCodes).map((r) => r.referralCode),
    );
    const code = generateReferralCodeForUser(userId, displayName, existingCodes);
    const record: UserReferralCodeRecord = {
      userId,
      referralCode: code,
      createdAt: new Date().toISOString(),
    };
    db.referralCodes[userId] = record;
    writeDb(db);
    return record;
  },

  async attributeReferralSignup(params: {
    inviteeUserId: string;
    inviteeLabel?: string;
    rawReferralCode: string;
  }): Promise<{ ok: boolean; error?: string; attribution?: ReferralAttributionRecord }> {
    const db = readDb();
    const code = normalizeReferralCode(params.rawReferralCode);
    if (!code) {
      return { ok: false, error: 'Referral code is empty.' };
    }

    const ownerRecord = Object.values(db.referralCodes).find(
      (r) => normalizeReferralCode(r.referralCode) === code,
    );
    if (!ownerRecord) {
      return { ok: false, error: 'Referral code not found.' };
    }

    if (ownerRecord.userId === params.inviteeUserId) {
      return { ok: false, error: 'Self-referrals are not permitted.' };
    }

    const alreadyAttributed = db.referralAttributions.find(
      (a) => a.inviteeUserId === params.inviteeUserId,
    );
    if (alreadyAttributed) {
      return { ok: false, error: 'Account already has a referral attribution.' };
    }

    const nowIso = new Date().toISOString();
    const attribution: ReferralAttributionRecord = {
      id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      inviterUserId: ownerRecord.userId,
      inviteeUserId: params.inviteeUserId,
      inviteeLabel: params.inviteeLabel,
      referralCode: ownerRecord.referralCode,
      status: 'pending',
      emailVerified: false,
      onboardingCompleted: false,
      studyActivityCompleted: false,
      rejectionReason: null,
      qualifiedAt: null,
      rewardedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.referralAttributions.unshift(attribution);
    writeDb(db);
    return { ok: true, attribution };
  },

  async updateReferralQualificationProgress(params: {
    inviteeUserId: string;
    emailVerified?: boolean;
    onboardingCompleted?: boolean;
    studyActivityCompleted?: boolean;
  }): Promise<{
    attribution: ReferralAttributionRecord | null;
    rewardedCoins: number;
  }> {
    const db = readDb();
    const attr = db.referralAttributions.find(
      (a) => a.inviteeUserId === params.inviteeUserId,
    );
    if (!attr) return { attribution: null, rewardedCoins: 0 };

    if (params.emailVerified !== undefined) attr.emailVerified = params.emailVerified;
    if (params.onboardingCompleted !== undefined) {
      attr.onboardingCompleted = params.onboardingCompleted;
    }
    if (params.studyActivityCompleted !== undefined) {
      attr.studyActivityCompleted = params.studyActivityCompleted;
    }
    attr.updatedAt = new Date().toISOString();

    if (attr.status === 'rewarded' || attr.status === 'rejected' || attr.status === 'under_review') {
      writeDb(db);
      return { attribution: attr, rewardedCoins: 0 };
    }

    let rewardedCoins = 0;
    if (isReferralAttributionQualified(attr)) {
      const nowIso = new Date().toISOString();
      attr.status = 'qualified';
      attr.qualifiedAt = nowIso;
      writeDb(db);

      const cfg = db.coinRewardConfigs.find(
        (c) => c.rewardKey === 'referral_inviter_reward',
      );
      const rewardAmount = cfg && cfg.isEnabled ? cfg.coinAmount : 0;

      if (rewardAmount > 0) {
        const ledgerRes = await this.applyZCoinTransaction({
          userId: attr.inviterUserId,
          transactionType: 'referral_reward',
          amount: rewardAmount,
          referenceType: 'referral_attribution',
          referenceId: attr.id,
          idempotencyKey: `referral_reward:${attr.id}`,
          description: `Referral reward for inviting ${attr.inviteeLabel || 'a new student'}`,
          metadata: {
            attributionId: attr.id,
            inviteeUserId: attr.inviteeUserId,
          },
        });

        const freshDb = readDb();
        const freshAttr = freshDb.referralAttributions.find((a) => a.id === attr.id);
        if (freshAttr) {
          freshAttr.status = 'rewarded';
          freshAttr.rewardedAt = nowIso;
          freshAttr.updatedAt = nowIso;
        }
        if (!ledgerRes.wasDuplicate) {
          freshDb.referralRewards.unshift({
            id: `refrwd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            attributionId: attr.id,
            inviterUserId: attr.inviterUserId,
            inviteeUserId: attr.inviteeUserId,
            coinAmount: rewardAmount,
            ledgerEntryId: ledgerRes.entry.id,
            createdAt: nowIso,
          });
          rewardedCoins = rewardAmount;
        }
        writeDb(freshDb);
        return { attribution: freshAttr ?? attr, rewardedCoins };
      }
    } else {
      writeDb(db);
    }

    return { attribution: attr, rewardedCoins };
  },

  // --------------------------------------------------------------------------
  // REWARDS SHOP REDEMPTION (COSMETICS & GATED PRO SUBSCRIPTION)
  // --------------------------------------------------------------------------
  async redeemShopReward(params: {
    userId: string;
    rewardItemId: string;
    idempotencyKey?: string;
    now?: Date;
  }): Promise<{
    item: ZCoinRewardCatalogItem;
    wallet: CoinWalletRecord;
    inventoryItem?: UserRewardInventoryRecord;
    activatedEntitlement?: UserMembershipEntitlementRecord;
  }> {
    // Browser-local Z-Coin balances are not an authority for granting Pro.
    // Use redeem_zcoin_reward_atomic only after its backend UI wiring is complete.
    if (isSupabaseConfigured()) {
      throw new Error('Cloud Z-Coin redemption is not enabled yet. No coins were deducted.');
    }
    const db = readDb();
    const item = db.rewardCatalog.find(
      (i) => i.id === params.rewardItemId && i.isActive,
    );
    if (!item) {
      throw new Error('Reward item is unavailable.');
    }

    if (item.category === 'pro_membership') {
      if (!db.flags.enableSubscriptionCoinRedemption) {
        throw new Error(
          'Redeeming Z-Coins for Pro subscriptions is currently paused by the administrator. Cosmetics remain available.',
        );
      }
      if (!item.linkedPlanCode) {
        throw new Error('Pro reward item is missing linked plan code.');
      }

      const idemKey =
        params.idempotencyKey ||
        `redeem_pro:${params.userId}:${item.id}:${Date.now()}`;

      // Strict idempotency guard: if this exact redemption request was already processed,
      // return the existing wallet & entitlement without deducting coins or extending twice.
      const existingRedemption = db.redemptionTransactions.find(
        (tx) => tx.idempotencyKey === idemKey,
      );
      if (existingRedemption) {
        return {
          item,
          wallet: this.getOrCreateWallet(params.userId),
          activatedEntitlement: db.entitlementsByUser[params.userId],
        };
      }

      const ledgerRes = await this.applyZCoinTransaction({
        userId: params.userId,
        transactionType: 'pro_subscription_redemption',
        amount: -item.coinPrice,
        referenceType: 'reward_catalog_item',
        referenceId: item.id,
        idempotencyKey: idemKey,
        description: `Redeemed ${item.name} with Z-Coins`,
        metadata: { planCode: item.linkedPlanCode },
      });

      if (ledgerRes.wasDuplicate) {
        const latestDb = readDb();
        return {
          item,
          wallet: ledgerRes.wallet,
          activatedEntitlement: latestDb.entitlementsByUser[params.userId],
        };
      }

      const freshDb = readDb();
      const activatedEntitlement = this._activateProPeriodInternal(freshDb, {
        userId: params.userId,
        planCode: item.linkedPlanCode,
        durationMonths: PLAN_DURATION_MONTHS[item.linkedPlanCode],
        source: 'coin_redemption',
        orderId: null,
        reason: `Redeemed ${item.name} using ${item.coinPrice} Z-Coins`,
        now: params.now,
      });

      freshDb.redemptionTransactions.unshift({
        id: `rtx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId: params.userId,
        rewardItemId: item.id,
        coinsSpent: item.coinPrice,
        ledgerEntryId: ledgerRes.entry.id,
        status: 'completed',
        idempotencyKey: idemKey,
        createdAt: new Date().toISOString(),
      });
      writeDb(freshDb);

      return {
        item,
        wallet: ledgerRes.wallet,
        activatedEntitlement,
      };
    }

    // Cosmetic item: prevent duplicate purchase
    const alreadyOwned = db.userInventory.find(
      (inv) => inv.userId === params.userId && inv.rewardItemId === item.id,
    );
    if (alreadyOwned) {
      throw new Error('You already own this cosmetic permanently.');
    }

    const idemKey =
      params.idempotencyKey || `redeem_cosmetic:${params.userId}:${item.id}`;
    const ledgerRes = await this.applyZCoinTransaction({
      userId: params.userId,
      transactionType: 'cosmetic_redemption',
      amount: -item.coinPrice,
      referenceType: 'reward_catalog_item',
      referenceId: item.id,
      idempotencyKey: idemKey,
      description: `Unlocked ${item.name} permanently with Z-Coins`,
      metadata: { assetKey: item.assetKey },
    });

    const freshDb = readDb();
    const nowIso = new Date().toISOString();
    const inventoryItem: UserRewardInventoryRecord = {
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId: params.userId,
      rewardItemId: item.id,
      assetKey: item.assetKey,
      linkedRewardId: item.linkedRewardId,
      ownershipType: 'permanent_coin_purchase',
      acquiredAt: nowIso,
    };
    freshDb.userInventory.unshift(inventoryItem);
    freshDb.redemptionTransactions.unshift({
      id: `rtx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId: params.userId,
      rewardItemId: item.id,
      coinsSpent: item.coinPrice,
      ledgerEntryId: ledgerRes.entry.id,
      status: 'completed',
      idempotencyKey: idemKey,
      createdAt: nowIso,
    });
    writeDb(freshDb);

    return {
      item,
      wallet: ledgerRes.wallet,
      inventoryItem,
    };
  },

  // --------------------------------------------------------------------------
  // ADMIN COMMERCE MUTATIONS (ALL AUDIT LOGGED)
  // --------------------------------------------------------------------------
  async adminUpdatePlanPrice(params: {
    priceId: string;
    referenceAmountMinor: number;
    offerAmountMinor: number;
    pricingMode: MembershipPriceRecord['pricingMode'];
    reason: string;
    admin: AdminActorMeta;
  }): Promise<MembershipPriceRecord> {
    if (isSupabaseConfigured()) {
      const res = await invokeCouponApi<{ price: CouponApiRow }>({
        action: 'update-price',
        priceId: params.priceId,
        referenceAmountMinor: params.referenceAmountMinor,
        offerAmountMinor: params.offerAmountMinor,
        pricingMode: params.pricingMode,
        reason: params.reason || 'Admin regional pricing update',
      });
      const p = res.price;
      return {
        id: String(p.id),
        planCode: p.plan_code as MembershipPriceRecord['planCode'],
        regionCode: p.region_code as MembershipPriceRecord['regionCode'],
        currency: p.currency as MembershipPriceRecord['currency'],
        referenceAmountMinor: Number(p.reference_amount_minor),
        offerAmountMinor: Number(p.offer_amount_minor),
        pricingMode: p.pricing_mode as MembershipPriceRecord['pricingMode'],
        isActive: Boolean(p.is_active),
        effectiveFrom: String(p.effective_from ?? p.updated_at ?? ''),
        updatedAt: String(p.updated_at ?? ''),
      };
    }
    if (params.offerAmountMinor <= 0 || params.referenceAmountMinor < params.offerAmountMinor) {
      throw new Error('Offer price must be positive and cannot exceed reference price.');
    }
    const db = readDb();
    const target = db.prices.find((p) => p.id === params.priceId);
    if (!target) throw new Error('Price record not found.');

    const nowIso = new Date().toISOString();
    const prev = { ...target };
    target.referenceAmountMinor = Math.round(params.referenceAmountMinor);
    target.offerAmountMinor = Math.round(params.offerAmountMinor);
    target.pricingMode = params.pricingMode;
    target.updatedAt = nowIso;

    db.priceHistory.unshift({
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      planCode: target.planCode,
      regionCode: target.regionCode,
      currency: target.currency,
      actualChargedAmountMinor: target.offerAmountMinor,
      referenceAmountMinor: target.referenceAmountMinor,
      recordedAt: nowIso,
      changeReason: params.reason.trim() || 'Admin price update',
    });

    writeDb(db);
    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_price_update',
      targetType: 'membership_plan',
      targetId: `${target.planCode}:${target.regionCode}`,
      details: { previous: prev, updated: target },
      reason: params.reason,
    });
    return target;
  },

  async adminSavePromotion(params: {
    promotion: Omit<MembershipPromotionRecord, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    };
    admin: AdminActorMeta;
    reason?: string;
  }): Promise<MembershipPromotionRecord> {
    const db = readDb();
    const nowIso = new Date().toISOString();
    const existing = params.promotion.id
      ? db.promotions.find((p) => p.id === params.promotion.id)
      : null;

    let saved: MembershipPromotionRecord;
    if (existing) {
      Object.assign(existing, params.promotion, { updatedAt: nowIso });
      saved = existing;
    } else {
      saved = {
        ...params.promotion,
        id: `promo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.promotions.unshift(saved);
    }

    writeDb(db);
    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_promotion_manage',
      targetType: 'promotion',
      targetId: saved.id,
      details: { promotion: saved },
      reason: params.reason || `Saved promotion ${saved.name}`,
    });
    return saved;
  },

  async adminCreateCouponCampaign(params: {
    campaign: Omit<CouponCampaignRecord, 'id' | 'createdAt' | 'updatedAt'>;
    sharedCode?: string;
    bulkPrefix?: string;
    bulkCount?: number;
    admin: AdminActorMeta;
  }): Promise<{ campaign: CouponCampaignRecord; codes: CouponCodeRecord[] }> {
    if (isSupabaseConfigured()) {
      const result = await invokeCouponApi<{
        campaign: CouponApiRow;
        codes: CouponApiRow[];
      }>({
        action: 'create',
        campaign: params.campaign,
        sharedCode: params.sharedCode ?? null,
        bulkPrefix: params.bulkPrefix ?? null,
        bulkCount: params.bulkCount ?? 10,
      });
      return {
        campaign: mapServerCampaign(result.campaign),
        codes: result.codes.map(mapServerCouponCode),
      };
    }
    const db = readDb();
    const nowIso = new Date().toISOString();
    const campaign: CouponCampaignRecord = {
      ...params.campaign,
      id: `camp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const existingSet = new Set(db.couponCodes.map((c) => normalizeCouponCode(c.code)));
    const rawCodes: string[] = [];

    if (campaign.codeMode === 'shared') {
      const normalized = normalizeCouponCode(params.sharedCode || campaign.name);
      if (!normalized) throw new Error('Shared coupon code cannot be empty.');
      if (existingSet.has(normalized)) {
        throw new Error(`Coupon code ${normalized} already exists.`);
      }
      rawCodes.push(normalized);
    } else {
      const generated = generateBulkCouponCodes({
        prefix: params.bulkPrefix || 'ZUSTUDY',
        count: params.bulkCount ?? 10,
        existingCodes: existingSet,
      });
      rawCodes.push(...generated);
    }

    const codeRecords: CouponCodeRecord[] = rawCodes.map((code, idx) => ({
      id: `cc_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      campaignId: campaign.id,
      code,
      maxRedemptions: campaign.codeMode === 'bulk_unique' ? 1 : campaign.maxTotalRedemptions,
      redeemedCount: 0,
      isActive: true,
      assignedUserId: null,
      createdAt: nowIso,
    }));

    db.couponCampaigns.unshift(campaign);
    db.couponCodes.unshift(...codeRecords);
    writeDb(db);

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_coupon_manage',
      targetType: 'coupon',
      targetId: campaign.id,
      details: { campaignName: campaign.name, codeCount: codeRecords.length },
      reason: `Created coupon campaign ${campaign.name}`,
    });

    return { campaign, codes: codeRecords };
  },

  async adminUpdateCouponCampaignStatus(params: {
    campaignId: string;
    status: CouponCampaignRecord['status'];
    admin: AdminActorMeta;
  }): Promise<CouponCampaignRecord> {
    if (isSupabaseConfigured()) {
      const result = await invokeCouponApi<{ campaign: CouponApiRow }>({
        action: 'update', campaignId: params.campaignId, status: params.status,
      });
      return mapServerCampaign(result.campaign);
    }
    const db = readDb();
    const campaign = db.couponCampaigns.find((c) => c.id === params.campaignId);
    if (!campaign) throw new Error('Coupon campaign not found.');
    campaign.status = params.status;
    campaign.updatedAt = new Date().toISOString();
    writeDb(db);

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_coupon_manage',
      targetType: 'coupon',
      targetId: campaign.id,
      details: { status: params.status },
      reason: `Set coupon campaign ${campaign.name} status to ${params.status}`,
    });
    return campaign;
  },

  async adminAdjustStudentMembership(params: {
    targetUserId: string;
    action: 'grant_pro' | 'extend_pro' | 'revoke_to_free';
    durationMonths?: number;
    planCode?: PlanCode;
    reason: string;
    admin: AdminActorMeta;
  }): Promise<UserMembershipEntitlementRecord> {
    if (isSupabaseConfigured()) {
      throw new Error('Membership grants and revocations require a trusted server action. Local admin changes are disabled.');
    }
    if (!params.reason.trim()) {
      throw new Error('Mandatory audit reason is required for membership adjustments.');
    }
    const db = readDb();
    const now = new Date();
    const nowIso = now.toISOString();
    let result: UserMembershipEntitlementRecord;

    if (params.action === 'revoke_to_free') {
      const existing = db.entitlementsByUser[params.targetUserId];
      result = {
        userId: params.targetUserId,
        tier: 'free',
        status: 'cancelled',
        source: 'manual_grant',
        startedAt: existing?.startedAt ?? nowIso,
        expiresAt: nowIso,
        cancelledAt: nowIso,
        grantedBy: params.admin.adminId,
        notes: params.reason.trim(),
        metadata: { ...(existing?.metadata ?? {}), revokedBy: params.admin.adminEmail },
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      db.entitlementsByUser[params.targetUserId] = result;
      db.membershipPeriods.unshift({
        id: `per_rev_${Date.now()}`,
        userId: params.targetUserId,
        planCode: null,
        source: 'reversal',
        orderId: null,
        durationMonths: 0,
        startsAt: nowIso,
        endsAt: nowIso,
        status: 'revoked',
        reason: params.reason.trim(),
        grantedBy: params.admin.adminId,
        createdAt: nowIso,
      });
      writeDb(db);
    } else {
      const months = Math.max(1, Math.round(params.durationMonths ?? 1));
      result = this._activateProPeriodInternal(db, {
        userId: params.targetUserId,
        planCode: params.planCode ?? (months >= 12 ? 'pro_annual' : months >= 3 ? 'pro_quarterly' : 'pro_monthly'),
        durationMonths: months,
        source: 'manual_grant',
        orderId: null,
        grantedBy: params.admin.adminId,
        reason: params.reason.trim(),
        now,
      });
      writeDb(db);
    }

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_membership_adjust',
      targetType: 'membership_entitlement',
      targetId: params.targetUserId,
      details: {
        action: params.action,
        durationMonths: params.durationMonths,
        resultingTier: result.tier,
        expiresAt: result.expiresAt,
      },
      reason: params.reason.trim(),
    });
    return result;
  },

  async adminUpdateCoinRewardConfig(params: {
    rewardKey: CoinRewardConfigRecord['rewardKey'];
    coinAmount: number;
    isEnabled: boolean;
    admin: AdminActorMeta;
  }): Promise<CoinRewardConfigRecord> {
    if (!Number.isInteger(params.coinAmount) || params.coinAmount < 0) {
      throw new Error('Coin amount must be a non-negative integer.');
    }
    const db = readDb();
    const cfg = db.coinRewardConfigs.find((c) => c.rewardKey === params.rewardKey);
    if (!cfg) throw new Error('Coin reward configuration not found.');
    const previous = { ...cfg };
    cfg.coinAmount = params.coinAmount;
    cfg.isEnabled = params.isEnabled;
    cfg.updatedAt = new Date().toISOString();
    writeDb(db);

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType:
        cfg.category === 'weekly_league' || cfg.category === 'biweekly_league'
          ? 'commerce_league_reward_update'
          : 'commerce_zcoin_config_update',
      targetType: 'zcoin_wallet',
      targetId: cfg.rewardKey,
      details: { previous, updated: cfg },
      reason: `Updated ${cfg.label} to ${cfg.coinAmount} Z-Coins (enabled: ${cfg.isEnabled})`,
    });
    return cfg;
  },

  async adminCreateCoinAdjustment(params: {
    targetUserId: string;
    amount: number;
    reason: string;
    admin: AdminActorMeta;
  }): Promise<{ wallet: CoinWalletRecord; entry: CoinLedgerEntry }> {
    if (!params.reason.trim()) {
      throw new Error('Mandatory audit reason is required for Z-Coin ledger adjustments.');
    }
    const res = await this.applyZCoinTransaction({
      userId: params.targetUserId,
      transactionType: 'admin_adjustment',
      amount: Math.round(params.amount),
      referenceType: 'admin_adjustment',
      referenceId: params.admin.adminId,
      idempotencyKey: `admin_adj:${params.targetUserId}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`,
      description: `Admin adjustment: ${params.reason.trim()}`,
      metadata: { adminEmail: params.admin.adminEmail },
      createdBy: params.admin.adminId,
    });

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_zcoin_adjustment',
      targetType: 'zcoin_wallet',
      targetId: params.targetUserId,
      details: { amount: params.amount, balanceAfter: res.wallet.balance },
      reason: params.reason.trim(),
    });
    return { wallet: res.wallet, entry: res.entry };
  },

  async adminUpdateRewardCatalogItem(params: {
    item: ZCoinRewardCatalogItem;
    admin: AdminActorMeta;
  }): Promise<ZCoinRewardCatalogItem> {
    if (!Number.isInteger(params.item.coinPrice) || params.item.coinPrice <= 0) {
      throw new Error('Reward coin price must be a positive integer.');
    }
    if (
      params.item.category !== 'pro_membership' &&
      !(SUPPORTED_COSMETIC_ASSET_KEYS as readonly string[]).includes(params.item.assetKey)
    ) {
      throw new Error(
        `Unsupported cosmetic asset key "${params.item.assetKey}". Select a supported renderer asset.`,
      );
    }
    const db = readDb();
    const idx = db.rewardCatalog.findIndex((i) => i.id === params.item.id);
    if (idx >= 0) {
      db.rewardCatalog[idx] = { ...params.item };
    } else {
      db.rewardCatalog.push({ ...params.item });
    }
    writeDb(db);

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_reward_catalog_update',
      targetType: 'reward_item',
      targetId: params.item.id,
      details: { item: params.item },
      reason: `Updated Rewards Shop item ${params.item.name} (${params.item.coinPrice} Z-Coins)`,
    });
    return params.item;
  },

  async adminUpdateReferralStatus(params: {
    attributionId: string;
    status: ReferralStatus;
    reason: string;
    admin: AdminActorMeta;
  }): Promise<ReferralAttributionRecord> {
    const db = readDb();
    const attr = db.referralAttributions.find((a) => a.id === params.attributionId);
    if (!attr) throw new Error('Referral attribution not found.');
    attr.status = params.status;
    attr.rejectionReason = params.status === 'rejected' ? params.reason : null;
    attr.updatedAt = new Date().toISOString();
    writeDb(db);

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_referral_review',
      targetType: 'referral',
      targetId: attr.id,
      details: { status: params.status },
      reason: params.reason || `Updated referral status to ${params.status}`,
    });
    return attr;
  },

  async adminUpdateCommerceFlags(params: {
    patch: Partial<CommerceFeatureFlags>;
    admin: AdminActorMeta;
    reason: string;
  }): Promise<CommerceFeatureFlags> {
    if (isSupabaseConfigured()) {
      const result = await invokeCouponApi<{ flags: CommerceFeatureFlags }>({
        action: 'update-flags',
        patch: params.patch,
      });
      return result.flags;
    }
    const db = readDb();
    const prev = { ...db.flags };
    db.flags = {
      ...db.flags,
      ...params.patch,
    };
    db.subscriptionCoinRedemptionMigrated = true;
    db.productionLaunchPolicyMigrated = true;
    writeDb(db);

    await logAdminAction({
      adminId: params.admin.adminId,
      adminEmail: params.admin.adminEmail,
      actionType: 'commerce_flag_update',
      targetType: 'commerce_settings',
      targetId: 'commerce_flags',
      details: { previous: prev, updated: db.flags },
      reason: params.reason || 'Updated commerce settings',
    });
    return db.flags;
  },

  /**
   * Test helper to flip subscription coin redemption directly.
   */
  _setServerLockedSubscriptionCoinRedemptionForTests(enabled: boolean): void {
    const db = readDb();
    db.flags.enableSubscriptionCoinRedemption = enabled;
    db.subscriptionCoinRedemptionMigrated = true;
    db.productionLaunchPolicyMigrated = true;
    writeDb(db);
  },
};
