export type CommerceRegionCode = 'IN' | 'INTL';
export type CommerceCurrency = 'INR' | 'USD';
export type PlanCode = 'pro_monthly' | 'pro_quarterly' | 'pro_annual';
export type BillingInterval = 'month' | 'quarter' | 'year';
export type PricingMode = 'standard' | 'introductory_launch' | 'promotional';

export interface CommerceFeatureFlags {
  commerceLiveEnabled: boolean;
  /** Raw database toggle, independent of server-side environment kill switch. */
  commerceLiveDatabaseEnabled?: boolean;
  /** Whether the server-side environment kill switch permits paid checkout. */
  commerceLiveEnvironmentEnabled?: boolean;
  razorpayInternationalEnabled: boolean;
  enableSubscriptionCoinRedemption: boolean;
  gstEnabled: boolean;
  gstRateBps: number; // e.g., 1800 = 18.00%
  gstPricesInclusive: boolean;
}

export interface MembershipPlanRecord {
  code: PlanCode;
  name: string;
  description: string;
  billingInterval: BillingInterval;
  durationMonths: number;
  displayOrder: number;
  isHighlighted: boolean;
  isActive: boolean;
}

export interface MembershipPriceRecord {
  id: string;
  planCode: PlanCode;
  regionCode: CommerceRegionCode;
  currency: CommerceCurrency;
  referenceAmountMinor: number; // paise or cents
  offerAmountMinor: number; // paise or cents
  pricingMode: PricingMode;
  isActive: boolean;
  effectiveFrom: string;
  updatedAt: string;
}

export interface MembershipPriceHistoryRecord {
  id: string;
  planCode: PlanCode;
  regionCode: CommerceRegionCode;
  currency: CommerceCurrency;
  actualChargedAmountMinor: number;
  referenceAmountMinor: number;
  recordedAt: string;
  changeReason: string;
}

export type PromotionCampaignType =
  | 'launch'
  | 'festival'
  | 'seasonal'
  | 'exam_drive'
  | 'custom';

export type PromotionStatus =
  | 'draft'
  | 'scheduled'
  | 'active'
  | 'paused'
  | 'expired'
  | 'archived';

export interface MembershipPromotionRecord {
  id: string;
  name: string;
  slug: string;
  campaignType: PromotionCampaignType;
  regionCode: 'ALL' | CommerceRegionCode;
  planCodes: PlanCode[];
  discountType: 'percentage' | 'fixed_minor' | 'override_minor';
  discountValue: number;
  bannerLabel: string;
  startsAt: string;
  endsAt: string;
  status: PromotionStatus;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface EvaluatedPlanPricing {
  plan: MembershipPlanRecord;
  price: MembershipPriceRecord;
  regionCode: CommerceRegionCode;
  currency: CommerceCurrency;
  referenceAmountMinor: number;
  baseOfferAmountMinor: number;
  promotionDiscountMinor: number;
  effectiveAmountMinor: number;
  perMonthEquivalentMinor: number;
  activePromotion: MembershipPromotionRecord | null;
  /**
   * True only when price history complies with 30-day lowest prior price rules
   * (no fabricated anchor discounts).
   */
  canDisplayStrikeThroughDiscount: boolean;
  compliantDiscountPercent: number | null;
  displayLabelType: 'compliant_discount' | 'introductory_launch' | 'standard';
  lowestChargedPriceLast30DaysMinor: number | null;
}

export type CouponCodeMode = 'shared' | 'bulk_unique';
export type CouponDiscountType = 'percentage' | 'fixed_minor';
export type CouponAudienceRule =
  | 'all'
  | 'new_users_only'
  | 'returning_users_only'
  | 'specific_users';
export type CouponStatus =
  | 'draft'
  | 'scheduled'
  | 'active'
  | 'paused'
  | 'expired'
  | 'archived';

export interface CouponCampaignRecord {
  id: string;
  name: string;
  description: string;
  codeMode: CouponCodeMode;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountMinor: number | null;
  minPurchaseMinor: number;
  regionScope: 'ALL' | CommerceRegionCode;
  currencyScope: CommerceCurrency | null;
  applicablePlanCodes: PlanCode[];
  audienceRule: CouponAudienceRule;
  allowedUserIds: string[];
  maxTotalRedemptions: number | null;
  maxRedemptionsPerUser: number;
  startsAt: string;
  expiresAt: string;
  status: CouponStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CouponCodeRecord {
  id: string;
  campaignId: string;
  code: string;
  maxRedemptions: number | null;
  redeemedCount: number;
  isActive: boolean;
  assignedUserId: string | null;
  createdAt: string;
}

export interface CouponReservationHoldRecord {
  id: string;
  couponCodeId: string;
  campaignId: string;
  userId: string;
  orderId: string;
  status: 'held' | 'converted' | 'released' | 'expired';
  expiresAt: string;
  createdAt: string;
}

export interface CouponRedemptionRecord {
  id: string;
  couponCodeId: string;
  campaignId: string;
  userId: string;
  orderId: string;
  discountAmountMinor: number;
  currency: CommerceCurrency;
  redeemedAt: string;
}

export interface CouponValidationResult {
  valid: boolean;
  normalizedCode: string;
  errorCode:
    | null
    | 'empty_code'
    | 'not_found'
    | 'campaign_inactive'
    | 'not_started'
    | 'expired'
    | 'region_mismatch'
    | 'currency_mismatch'
    | 'plan_not_eligible'
    | 'min_purchase_not_met'
    | 'audience_not_eligible'
    | 'usage_limit_reached'
    | 'per_user_limit_reached';
  errorMessage: string | null;
  campaign: CouponCampaignRecord | null;
  couponCode: CouponCodeRecord | null;
  discountAmountMinor: number;
  finalAmountMinor: number;
}

export interface CheckoutSummaryResult {
  planCode: PlanCode;
  billingCountry: string;
  detectedCountry: string;
  regionCode: CommerceRegionCode;
  currency: CommerceCurrency;
  gatewayAvailable: boolean;
  gatewayNotice: string | null;
  listAmountMinor: number;
  baseOfferAmountMinor: number;
  promotionDiscountMinor: number;
  couponDiscountMinor: number;
  subtotalMinor: number;
  taxAmountMinor: number;
  taxRateBps: number;
  taxInclusive: boolean;
  finalAmountMinor: number;
  appliedPromotionName: string | null;
  appliedCouponCode: string | null;
  pricingEvaluated: EvaluatedPlanPricing;
}

export type PurchaseOrderStatus =
  | 'created'
  | 'pending_payment'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refunded'
  | 'cancelled';

export interface MembershipPurchaseOrderRecord {
  id: string;
  userId: string;
  userEmail?: string;
  planCode: PlanCode;
  billingCountry: string;
  detectedCountry: string | null;
  regionCode: CommerceRegionCode;
  currency: CommerceCurrency;
  listAmountMinor: number;
  baseOfferAmountMinor: number;
  promotionId: string | null;
  promotionDiscountMinor: number;
  couponCodeId: string | null;
  couponCodeSnapshot: string | null;
  couponDiscountMinor: number;
  taxAmountMinor: number;
  taxRateBps: number;
  finalAmountMinor: number;
  gateway: 'razorpay' | 'free_coupon' | 'admin_grant' | 'coin_redemption';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  status: PurchaseOrderStatus;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface MembershipPaymentRecord {
  id: string;
  orderId: string;
  userId: string;
  gateway: 'razorpay';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  razorpaySignatureVerified: boolean;
  paymentMethod: string | null;
  amountMinor: number;
  currency: CommerceCurrency;
  status: 'authorized' | 'captured' | 'failed' | 'refunded' | 'disputed';
  failureCode: string | null;
  failureReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface PaymentWebhookEventRecord {
  id: string;
  provider: 'razorpay';
  eventId: string;
  eventType: string;
  signatureValid: boolean;
  processed: boolean;
  processingError: string | null;
  receivedAt: string;
  processedAt: string | null;
}

export interface MembershipPeriodRecord {
  id: string;
  userId: string;
  planCode: PlanCode | null;
  source: 'payment' | 'manual_grant' | 'promo_grant' | 'coin_redemption' | 'reversal';
  orderId: string | null;
  durationMonths: number;
  startsAt: string;
  endsAt: string;
  status: 'active' | 'extended' | 'expired' | 'revoked' | 'refunded';
  reason: string | null;
  grantedBy: string | null;
  createdAt: string;
}

export type ZCoinTransactionType =
  | 'signup_bonus'
  | 'referral_reward'
  | 'first_league_participation'
  | 'league_submission_reward'
  | 'league_rank_reward'
  | 'cosmetic_redemption'
  | 'pro_subscription_redemption'
  | 'admin_adjustment'
  | 'reversal';

export interface CoinWalletRecord {
  userId: string;
  balance: number;
  lifetimeEarned: number;
  lifetimeSpent: number;
  firstLeagueBonusClaimed: boolean;
  signupBonusClaimed: boolean;
  updatedAt: string;
}

export interface CoinLedgerEntry {
  id: string;
  userId: string;
  transactionType: ZCoinTransactionType;
  amount: number; // positive credit, negative debit
  balanceAfter: number;
  referenceType: string;
  referenceId: string;
  idempotencyKey: string;
  description: string;
  metadata: Record<string, unknown>;
  createdBy: string | null;
  createdAt: string;
}

export interface CoinRewardConfigRecord {
  rewardKey:
    | 'signup_bonus'
    | 'referral_inviter_reward'
    | 'first_league_participation'
    | 'weekly_league_submission'
    | 'weekly_league_rank_1'
    | 'weekly_league_rank_2'
    | 'weekly_league_rank_3_to_10'
    | 'biweekly_league_submission'
    | 'biweekly_league_rank_1'
    | 'biweekly_league_rank_2'
    | 'biweekly_league_rank_3_to_10';
  category: 'onboarding' | 'referral' | 'weekly_league' | 'biweekly_league' | 'general';
  label: string;
  coinAmount: number;
  isEnabled: boolean;
  updatedAt: string;
}

export interface LeagueSeasonRewardSnapshot {
  seasonId: string;
  leagueType: 'weekly' | 'biweekly';
  submissionCoins: number;
  firstParticipationCoins: number;
  rank1Coins: number;
  rank2Coins: number;
  rank3To10Coins: number;
  frozenAt: string;
  finalizedAt: string | null;
}

export type ReferralStatus =
  | 'pending'
  | 'qualified'
  | 'rewarded'
  | 'rejected'
  | 'under_review';

export interface UserReferralCodeRecord {
  userId: string;
  referralCode: string;
  createdAt: string;
}

export interface ReferralAttributionRecord {
  id: string;
  inviterUserId: string;
  inviteeUserId: string;
  inviteeLabel?: string;
  referralCode: string;
  status: ReferralStatus;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  studyActivityCompleted: boolean;
  rejectionReason: string | null;
  qualifiedAt: string | null;
  rewardedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReferralRewardRecord {
  id: string;
  attributionId: string;
  inviterUserId: string;
  inviteeUserId: string;
  coinAmount: number;
  ledgerEntryId: string | null;
  createdAt: string;
}

export type ZCoinRewardCategory =
  | 'pro_membership'
  | 'profile_theme'
  | 'avatar_frame'
  | 'avatar_aura'
  | 'decoration_effect'
  | 'outfit_accessory';

export interface ZCoinRewardCatalogItem {
  id: string;
  category: ZCoinRewardCategory;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  coinPrice: number;
  rarity: 'bronze' | 'silver' | 'gold' | 'diamond';
  assetKey: string;
  linkedRewardId: string | null;
  linkedPlanCode: PlanCode | null;
  isActive: boolean;
  requiresFeatureFlag: string | null;
  displayOrder: number;
}

export interface UserRewardInventoryRecord {
  id: string;
  userId: string;
  rewardItemId: string;
  assetKey: string;
  linkedRewardId: string | null;
  ownershipType: 'permanent_coin_purchase' | 'admin_grant';
  acquiredAt: string;
}

export interface RewardRedemptionTransactionRecord {
  id: string;
  userId: string;
  rewardItemId: string;
  coinsSpent: number;
  ledgerEntryId: string | null;
  status: 'completed' | 'reversed' | 'blocked';
  idempotencyKey: string;
  createdAt: string;
}
