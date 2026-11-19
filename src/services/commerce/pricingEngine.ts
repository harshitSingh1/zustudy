import type {
  CheckoutSummaryResult,
  CommerceCurrency,
  CommerceFeatureFlags,
  CommerceRegionCode,
  CouponValidationResult,
  EvaluatedPlanPricing,
  MembershipPlanRecord,
  MembershipPriceHistoryRecord,
  MembershipPriceRecord,
  MembershipPromotionRecord,
  PlanCode,
} from './commerceTypes';

export const DEFAULT_COMMERCE_FLAGS: CommerceFeatureFlags = {
  commerceLiveEnabled: false,
  razorpayInternationalEnabled: false,
  enableSubscriptionCoinRedemption: false,
  gstEnabled: false,
  gstRateBps: 1800,
  gstPricesInclusive: true,
};

export const BILLING_COUNTRIES = [
  { code: 'IN', label: 'India', region: 'IN' as CommerceRegionCode, currency: 'INR' as CommerceCurrency },
  { code: 'US', label: 'United States', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'GB', label: 'United Kingdom', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'CA', label: 'Canada', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'AU', label: 'Australia', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'AE', label: 'United Arab Emirates', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'SG', label: 'Singapore', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'NP', label: 'Nepal', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'DE', label: 'Germany', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
  { code: 'OTHER', label: 'Other International Country', region: 'INTL' as CommerceRegionCode, currency: 'USD' as CommerceCurrency },
] as const;

export function resolveRegionFromCountry(countryCode: string | null | undefined): {
  regionCode: CommerceRegionCode;
  currency: CommerceCurrency;
  normalizedCountry: string;
} {
  const clean = (countryCode || 'IN').trim().toUpperCase();
  if (clean === 'IN' || clean === 'INDIA') {
    return { regionCode: 'IN', currency: 'INR', normalizedCountry: 'IN' };
  }
  return { regionCode: 'INTL', currency: 'USD', normalizedCountry: clean || 'US' };
}

/**
 * Formats integer minor units cleanly without floating point drift.
 * INR (paise): 9900 -> "₹99", 49900 -> "₹499", 124900 -> "₹1,249"
 * USD (cents): 399 -> "$3.99", 1999 -> "$19.99"
 */
export function formatMinorCurrency(
  amountMinor: number,
  currency: CommerceCurrency,
  options?: { forceDecimals?: boolean },
): string {
  const safeMinor = Math.round(amountMinor);
  const isNegative = safeMinor < 0;
  const absMinor = Math.abs(safeMinor);
  const major = Math.floor(absMinor / 100);
  const minor = absMinor % 100;

  if (currency === 'INR') {
    const formattedMajor = major.toLocaleString('en-IN');
    const decimalPart =
      minor > 0 || options?.forceDecimals ? `.${String(minor).padStart(2, '0')}` : '';
    return `${isNegative ? '-' : ''}₹${formattedMajor}${decimalPart}`;
  }

  const formattedMajor = major.toLocaleString('en-US');
  const decimalPart = `.${String(minor).padStart(2, '0')}`;
  return `${isNegative ? '-' : ''}$${formattedMajor}${decimalPart}`;
}

/**
 * Calculates discount percentage purely from integer minor units.
 */
export function calculateDiscountPercent(
  referenceMinor: number,
  effectiveMinor: number,
): number {
  if (referenceMinor <= 0 || effectiveMinor >= referenceMinor) {
    return 0;
  }
  return Math.round(((referenceMinor - effectiveMinor) * 100) / referenceMinor);
}

/**
 * Resolves the highest-priority active promotion applicable to a plan & region at `now`.
 */
export function resolveActivePromotion(params: {
  promotions: readonly MembershipPromotionRecord[];
  planCode: PlanCode;
  regionCode: CommerceRegionCode;
  now?: Date;
}): MembershipPromotionRecord | null {
  const nowMs = (params.now ?? new Date()).getTime();
  const eligible = params.promotions.filter((promo) => {
    if (promo.status !== 'active' && promo.status !== 'scheduled') return false;
    const startMs = new Date(promo.startsAt).getTime();
    const endMs = new Date(promo.endsAt).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
    if (nowMs < startMs || nowMs > endMs) return false;
    if (promo.regionCode !== 'ALL' && promo.regionCode !== params.regionCode) return false;
    if (!promo.planCodes.includes(params.planCode)) return false;
    return true;
  });

  if (eligible.length === 0) return null;
  return [...eligible].sort((a, b) => b.priority - a.priority)[0] ?? null;
}

/**
 * Evaluates price-history compliance against the India Consumer Protection
 * (E-Commerce) Amendment Rules 2026:
 * - Crossed-out reference prices and "% off" labels may ONLY be shown when the
 *   effective price is genuinely lower than the lowest actual charged price in
 *   the preceding 30 days (backed by actual price history records).
 * - Otherwise, the offer price is displayed transparently as an introductory or
 *   standard price without a fabricated strikethrough anchor.
 */
export function evaluatePlanPricing(params: {
  plan: MembershipPlanRecord;
  price: MembershipPriceRecord;
  priceHistory: readonly MembershipPriceHistoryRecord[];
  promotions: readonly MembershipPromotionRecord[];
  now?: Date;
}): EvaluatedPlanPricing {
  const now = params.now ?? new Date();
  const { plan, price } = params;
  const activePromotion = resolveActivePromotion({
    promotions: params.promotions,
    planCode: plan.code,
    regionCode: price.regionCode,
    now,
  });

  let effectiveAmountMinor = price.offerAmountMinor;
  let promotionDiscountMinor = 0;

  if (activePromotion) {
    if (activePromotion.discountType === 'percentage') {
      const pct = Math.min(100, Math.max(0, activePromotion.discountValue));
      promotionDiscountMinor = Math.floor((price.offerAmountMinor * pct) / 100);
      effectiveAmountMinor = Math.max(0, price.offerAmountMinor - promotionDiscountMinor);
    } else if (activePromotion.discountType === 'fixed_minor') {
      promotionDiscountMinor = Math.min(price.offerAmountMinor, activePromotion.discountValue);
      effectiveAmountMinor = Math.max(0, price.offerAmountMinor - promotionDiscountMinor);
    } else if (activePromotion.discountType === 'override_minor') {
      const target = Math.max(0, activePromotion.discountValue);
      if (target < price.offerAmountMinor) {
        promotionDiscountMinor = price.offerAmountMinor - target;
        effectiveAmountMinor = target;
      }
    }
  }

  // Filter prior 30-day actual charged history (strictly prior to current moment)
  const thirtyDaysAgoMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  const recentHistory = params.priceHistory.filter((h) => {
    if (
      h.planCode !== plan.code ||
      h.regionCode !== price.regionCode ||
      h.currency !== price.currency
    ) {
      return false;
    }
    const ts = new Date(h.recordedAt).getTime();
    return !Number.isNaN(ts) && ts >= thirtyDaysAgoMs && ts <= now.getTime();
  });

  const lowestChargedPriceLast30DaysMinor =
    recentHistory.length > 0
      ? Math.min(...recentHistory.map((h) => h.actualChargedAmountMinor))
      : null;

  // Compliant discount exists ONLY if there is historical evidence of charging a strictly higher
  // actual price in the prior 30 days than the current effective price.
  const canDisplayStrikeThroughDiscount =
    lowestChargedPriceLast30DaysMinor !== null &&
    lowestChargedPriceLast30DaysMinor > effectiveAmountMinor;

  const compliantReferenceMinor = canDisplayStrikeThroughDiscount
    ? lowestChargedPriceLast30DaysMinor
    : price.referenceAmountMinor;

  const compliantDiscountPercent = canDisplayStrikeThroughDiscount
    ? calculateDiscountPercent(compliantReferenceMinor, effectiveAmountMinor)
    : null;

  const displayLabelType: EvaluatedPlanPricing['displayLabelType'] =
    canDisplayStrikeThroughDiscount
      ? 'compliant_discount'
      : price.pricingMode === 'introductory_launch'
        ? 'introductory_launch'
        : 'standard';

  const perMonthEquivalentMinor = Math.round(
    effectiveAmountMinor / Math.max(1, plan.durationMonths),
  );

  return {
    plan,
    price,
    regionCode: price.regionCode,
    currency: price.currency,
    referenceAmountMinor: canDisplayStrikeThroughDiscount
      ? lowestChargedPriceLast30DaysMinor
      : price.referenceAmountMinor,
    baseOfferAmountMinor: price.offerAmountMinor,
    promotionDiscountMinor,
    effectiveAmountMinor,
    perMonthEquivalentMinor,
    activePromotion,
    canDisplayStrikeThroughDiscount,
    compliantDiscountPercent,
    displayLabelType,
    lowestChargedPriceLast30DaysMinor,
  };
}

/**
 * Builds the authoritative checkout summary including tax and gateway availability rules.
 * Never silently downgrades international users to INR when international payments are disabled.
 */
export function buildCheckoutSummary(params: {
  planCode: PlanCode;
  billingCountry: string;
  detectedCountry: string;
  evaluatedPricing: EvaluatedPlanPricing;
  couponValidation: CouponValidationResult | null;
  flags: CommerceFeatureFlags;
}): CheckoutSummaryResult {
  const { regionCode, currency } = resolveRegionFromCountry(params.billingCountry);
  const { evaluatedPricing, couponValidation, flags } = params;

  const couponDiscountMinor =
    couponValidation && couponValidation.valid ? couponValidation.discountAmountMinor : 0;

  const afterCouponMinor = Math.max(
    0,
    evaluatedPricing.effectiveAmountMinor - couponDiscountMinor,
  );

  let taxAmountMinor = 0;
  let subtotalMinor = afterCouponMinor;
  let finalAmountMinor = afterCouponMinor;
  const taxRateBps = flags.gstEnabled && currency === 'INR' ? flags.gstRateBps : 0;

  if (taxRateBps > 0 && afterCouponMinor > 0) {
    if (flags.gstPricesInclusive) {
      // Tax included in displayed price: tax = total - round(total * 10000 / (10000 + bps))
      subtotalMinor = Math.round((afterCouponMinor * 10000) / (10000 + taxRateBps));
      taxAmountMinor = afterCouponMinor - subtotalMinor;
      finalAmountMinor = afterCouponMinor;
    } else {
      subtotalMinor = afterCouponMinor;
      taxAmountMinor = Math.round((afterCouponMinor * taxRateBps) / 10000);
      finalAmountMinor = subtotalMinor + taxAmountMinor;
    }
  }

  let gatewayAvailable = true;
  let gatewayNotice: string | null = null;

  if (regionCode === 'INTL' && !flags.razorpayInternationalEnabled) {
    gatewayAvailable = false;
    gatewayNotice =
      'International USD checkout via Razorpay is not yet activated. International pricing is shown in USD for transparency, and we do not silently convert or charge INR.';
  } else if (!flags.commerceLiveEnabled && finalAmountMinor > 0) {
    gatewayAvailable = false;
    gatewayNotice =
      'Live Razorpay payments are currently in pre-launch mode (COMMERCE_LIVE_ENABLED is off). Complete Razorpay live activation and legal review before accepting real student payments.';
  }

  return {
    planCode: params.planCode,
    billingCountry: params.billingCountry,
    detectedCountry: params.detectedCountry,
    regionCode,
    currency,
    gatewayAvailable,
    gatewayNotice,
    listAmountMinor: evaluatedPricing.referenceAmountMinor,
    baseOfferAmountMinor: evaluatedPricing.baseOfferAmountMinor,
    promotionDiscountMinor: evaluatedPricing.promotionDiscountMinor,
    couponDiscountMinor,
    subtotalMinor,
    taxAmountMinor,
    taxRateBps,
    taxInclusive: flags.gstPricesInclusive,
    finalAmountMinor,
    appliedPromotionName: evaluatedPricing.activePromotion?.name ?? null,
    appliedCouponCode:
      couponValidation && couponValidation.valid ? couponValidation.normalizedCode : null,
    pricingEvaluated: evaluatedPricing,
  };
}
