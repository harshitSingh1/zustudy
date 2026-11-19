import type {
  ReferralAttributionRecord,
  ReferralStatus,
} from './commerceTypes';

const REFERRAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a deterministic-prefix unique referral code for a student.
 */
export function generateReferralCodeForUser(
  userId: string,
  displayName?: string | null,
  existingCodes?: ReadonlySet<string>,
): string {
  const cleanName = (displayName || 'SCHOLAR')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'Z');

  // Simple deterministic hash seed from userId so code is stable per user
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }

  let attempt = 0;
  while (attempt < 20) {
    let suffix = '';
    let rolling = (hash + attempt * 7919) >>> 0;
    for (let i = 0; i < 4; i += 1) {
      suffix += REFERRAL_ALPHABET[rolling % REFERRAL_ALPHABET.length];
      rolling = Math.floor(rolling / REFERRAL_ALPHABET.length) + 17;
    }
    const candidate = `ZU${cleanName}${suffix}`;
    if (!existingCodes || !existingCodes.has(candidate)) {
      return candidate;
    }
    attempt += 1;
  }

  return `ZU${cleanName}${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

export function buildReferralShareLink(referralCode: string, origin?: string): string {
  const base =
    origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://zustudy.app');
  return `${base.replace(/\/$/, '')}/signup?ref=${encodeURIComponent(referralCode.trim().toUpperCase())}`;
}

export function normalizeReferralCode(raw: string | null | undefined): string {
  return (raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

/**
 * Evaluates whether a referral attribution satisfies all qualification gates:
 * 1. Inviter !== Invitee (no self-referral)
 * 2. Invitee email verified
 * 3. Invitee onboarding completed
 * 4. Invitee completed at least 1 qualifying study activity
 */
export function isReferralAttributionQualified(
  attribution: ReferralAttributionRecord,
): boolean {
  if (attribution.inviterUserId === attribution.inviteeUserId) {
    return false;
  }
  if (attribution.status === 'rejected' || attribution.status === 'under_review') {
    return false;
  }
  return (
    attribution.emailVerified &&
    attribution.onboardingCompleted &&
    attribution.studyActivityCompleted
  );
}

export interface ReferralSummaryStats {
  totalReferred: number;
  pendingCount: number;
  qualifiedCount: number;
  rewardedCount: number;
  rejectedCount: number;
  underReviewCount: number;
  totalCoinsEarned: number;
}

export function summarizeUserReferrals(
  inviterUserId: string,
  attributions: readonly ReferralAttributionRecord[],
  rewardCoinsPerReferral: number,
): ReferralSummaryStats {
  const mine = attributions.filter((a) => a.inviterUserId === inviterUserId);
  const countStatus = (s: ReferralStatus) => mine.filter((a) => a.status === s).length;
  const rewardedCount = countStatus('rewarded');

  return {
    totalReferred: mine.length,
    pendingCount: countStatus('pending'),
    qualifiedCount: countStatus('qualified'),
    rewardedCount,
    rejectedCount: countStatus('rejected'),
    underReviewCount: countStatus('under_review'),
    totalCoinsEarned: rewardedCount * rewardCoinsPerReferral,
  };
}
