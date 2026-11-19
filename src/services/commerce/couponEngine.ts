import type {
  CommerceCurrency,
  CommerceRegionCode,
  CouponCampaignRecord,
  CouponCodeRecord,
  CouponRedemptionRecord,
  CouponReservationHoldRecord,
  CouponValidationResult,
  PlanCode,
} from './commerceTypes';

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Generates collision-resistant unique uppercase codes for bulk campaigns.
 */
export function generateBulkCouponCodes(params: {
  prefix: string;
  count: number;
  existingCodes?: ReadonlySet<string>;
}): string[] {
  const cleanPrefix = params.prefix
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10) || 'ZUSTUDY';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existing = new Set(params.existingCodes ?? []);
  const generated: string[] = [];
  const safeCount = Math.min(500, Math.max(1, Math.floor(params.count)));

  let attempts = 0;
  while (generated.length < safeCount && attempts < safeCount * 20) {
    attempts += 1;
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      const idx = Math.floor(Math.random() * alphabet.length);
      suffix += alphabet[idx];
    }
    const candidate = `${cleanPrefix}-${suffix}`;
    if (!existing.has(candidate)) {
      existing.add(candidate);
      generated.push(candidate);
    }
  }
  return generated;
}

/**
 * Validates a coupon code against every campaign, schedule, usage, hold,
 * regional, currency, plan, audience, and minimum purchase constraint.
 */
export function validateCouponForCheckout(params: {
  rawCode: string;
  userId: string;
  isNewCustomer: boolean;
  planCode: PlanCode;
  regionCode: CommerceRegionCode;
  currency: CommerceCurrency;
  orderSubtotalMinor: number;
  campaigns: readonly CouponCampaignRecord[];
  codes: readonly CouponCodeRecord[];
  redemptions: readonly CouponRedemptionRecord[];
  holds: readonly CouponReservationHoldRecord[];
  now?: Date;
}): CouponValidationResult {
  const normalizedCode = normalizeCouponCode(params.rawCode);
  const nowMs = (params.now ?? new Date()).getTime();

  const fail = (
    errorCode: CouponValidationResult['errorCode'],
    errorMessage: string,
    campaign: CouponCampaignRecord | null = null,
    couponCode: CouponCodeRecord | null = null,
  ): CouponValidationResult => ({
    valid: false,
    normalizedCode,
    errorCode,
    errorMessage,
    campaign,
    couponCode,
    discountAmountMinor: 0,
    finalAmountMinor: params.orderSubtotalMinor,
  });

  if (!normalizedCode) {
    return fail('empty_code', 'Please enter a coupon code.');
  }

  const codeRecord = params.codes.find(
    (c) => normalizeCouponCode(c.code) === normalizedCode,
  );
  if (!codeRecord || !codeRecord.isActive) {
    return fail('not_found', 'Coupon code not found or no longer active.');
  }

  const campaign = params.campaigns.find((c) => c.id === codeRecord.campaignId);
  if (!campaign) {
    return fail('not_found', 'Coupon campaign not found.');
  }

  if (campaign.status !== 'active' && campaign.status !== 'scheduled') {
    return fail(
      'campaign_inactive',
      'This coupon campaign is currently paused or inactive.',
      campaign,
      codeRecord,
    );
  }

  const startsAtMs = new Date(campaign.startsAt).getTime();
  const expiresAtMs = new Date(campaign.expiresAt).getTime();

  if (!Number.isNaN(startsAtMs) && nowMs < startsAtMs) {
    return fail(
      'not_started',
      'This coupon code is not active yet.',
      campaign,
      codeRecord,
    );
  }

  if (!Number.isNaN(expiresAtMs) && nowMs > expiresAtMs) {
    return fail(
      'expired',
      'This coupon code has expired.',
      campaign,
      codeRecord,
    );
  }

  if (campaign.regionScope !== 'ALL' && campaign.regionScope !== params.regionCode) {
    return fail(
      'region_mismatch',
      campaign.regionScope === 'IN'
        ? 'This coupon is valid only for India (INR) billing.'
        : 'This coupon is valid only for International (USD) billing.',
      campaign,
      codeRecord,
    );
  }

  if (campaign.currencyScope && campaign.currencyScope !== params.currency) {
    return fail(
      'currency_mismatch',
      `This coupon is valid only for ${campaign.currencyScope} orders.`,
      campaign,
      codeRecord,
    );
  }

  if (!campaign.applicablePlanCodes.includes(params.planCode)) {
    return fail(
      'plan_not_eligible',
      'This coupon does not apply to the selected membership plan.',
      campaign,
      codeRecord,
    );
  }

  if (params.orderSubtotalMinor < campaign.minPurchaseMinor) {
    return fail(
      'min_purchase_not_met',
      'Order total does not meet the minimum purchase requirement for this coupon.',
      campaign,
      codeRecord,
    );
  }

  if (codeRecord.assignedUserId && codeRecord.assignedUserId !== params.userId) {
    return fail(
      'audience_not_eligible',
      'This coupon code is assigned to another account.',
      campaign,
      codeRecord,
    );
  }

  if (campaign.audienceRule === 'new_users_only' && !params.isNewCustomer) {
    return fail(
      'audience_not_eligible',
      'This coupon is valid for first-time ZUSTUDY Pro subscribers only.',
      campaign,
      codeRecord,
    );
  }

  if (campaign.audienceRule === 'returning_users_only' && params.isNewCustomer) {
    return fail(
      'audience_not_eligible',
      'This coupon is reserved for returning ZUSTUDY Pro subscribers.',
      campaign,
      codeRecord,
    );
  }

  if (
    campaign.audienceRule === 'specific_users' &&
    !campaign.allowedUserIds.includes(params.userId)
  ) {
    return fail(
      'audience_not_eligible',
      'Your account is not eligible for this private coupon.',
      campaign,
      codeRecord,
    );
  }

  // Active unexpired holds count against limits to prevent race conditions
  const activeHoldsForCampaign = params.holds.filter(
    (h) =>
      h.campaignId === campaign.id &&
      h.status === 'held' &&
      new Date(h.expiresAt).getTime() > nowMs,
  );
  const activeHoldsForCode = activeHoldsForCampaign.filter(
    (h) => h.couponCodeId === codeRecord.id,
  );

  const campaignRedemptions = params.redemptions.filter(
    (r) => r.campaignId === campaign.id,
  );
  const codeRedemptions = campaignRedemptions.filter(
    (r) => r.couponCodeId === codeRecord.id,
  );

  if (
    campaign.maxTotalRedemptions !== null &&
    campaignRedemptions.length + activeHoldsForCampaign.length >=
      campaign.maxTotalRedemptions
  ) {
    return fail(
      'usage_limit_reached',
      'This coupon campaign has reached its maximum redemption limit.',
      campaign,
      codeRecord,
    );
  }

  if (
    codeRecord.maxRedemptions !== null &&
    Math.max(codeRecord.redeemedCount, codeRedemptions.length) +
      activeHoldsForCode.length >=
      codeRecord.maxRedemptions
  ) {
    return fail(
      'usage_limit_reached',
      'This coupon code has already been redeemed.',
      campaign,
      codeRecord,
    );
  }

  const userCampaignRedemptions = campaignRedemptions.filter(
    (r) => r.userId === params.userId,
  );
  const userActiveHolds = activeHoldsForCampaign.filter(
    (h) => h.userId === params.userId,
  );

  if (
    userCampaignRedemptions.length + userActiveHolds.length >=
    campaign.maxRedemptionsPerUser
  ) {
    return fail(
      'per_user_limit_reached',
      'You have already used this coupon the maximum number of times allowed.',
      campaign,
      codeRecord,
    );
  }

  // Compute integer minor unit discount
  let rawDiscount = 0;
  if (campaign.discountType === 'percentage') {
    const pct = Math.min(100, Math.max(0, campaign.discountValue));
    rawDiscount = Math.floor((params.orderSubtotalMinor * pct) / 100);
  } else {
    rawDiscount = Math.max(0, campaign.discountValue);
  }

  if (campaign.maxDiscountMinor !== null) {
    rawDiscount = Math.min(rawDiscount, campaign.maxDiscountMinor);
  }

  const discountAmountMinor = Math.min(params.orderSubtotalMinor, rawDiscount);
  const finalAmountMinor = Math.max(0, params.orderSubtotalMinor - discountAmountMinor);

  return {
    valid: true,
    normalizedCode,
    errorCode: null,
    errorMessage: null,
    campaign,
    couponCode: codeRecord,
    discountAmountMinor,
    finalAmountMinor,
  };
}
