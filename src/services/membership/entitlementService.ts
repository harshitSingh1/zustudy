import type { PlanningHorizonPreset } from '../../types/planner';

type DifficultyLevel = 'easy' | 'medium' | 'hard';
type Question = { id: string; difficulty: DifficultyLevel };
import {
  FREE_MAX_PLANNER_DAYS,
  FREE_TOPIC_QUESTION_LIMIT,
  PRO_FEATURE_CATALOG,
  PRO_MAX_PLANNER_DAYS,
  PRO_TOPIC_QUESTION_LIMIT,
  getMembershipPolicy,
} from './membershipPolicy';
import type {
  FeatureGateEvaluation,
  MembershipStatus,
  MembershipTier,
  PlannerHorizonGateResult,
  ProFeatureKey,
  ResolvedUserEntitlements,
  StudyRoomCreationGateResult,
  UserMembershipEntitlementRecord,
} from './membershipTypes';

const ACTIVE_PRO_STATUSES: ReadonlySet<MembershipStatus> = new Set([
  'active',
  'grace_period',
]);

/**
 * Determine whether development-only membership override is permitted.
 * Strictly disabled in production builds (`import.meta.env.PROD`).
 */
export const isDevMembershipOverrideAllowed = (): boolean => {
  if (import.meta.env.PROD) {
    return false;
  }
  return Boolean(import.meta.env.DEV || import.meta.env.MODE === 'test');
};

/**
 * Resolve effective tier from a persisted membership record and current timestamp.
 * Handles expired memberships safely by falling back to `'free'`.
 */
export const resolveEffectiveTierFromRecord = (
  record: Partial<UserMembershipEntitlementRecord> | null | undefined,
  nowMs: number = Date.now()
): MembershipTier => {
  if (!record || record.tier !== 'pro') {
    return 'free';
  }

  const status: MembershipStatus = record.status ?? 'active';
  if (!ACTIVE_PRO_STATUSES.has(status)) {
    return 'free';
  }

  if (record.expiresAt) {
    const expiryMs = Date.parse(record.expiresAt);
    if (!Number.isNaN(expiryMs) && expiryMs <= nowMs) {
      return 'free';
    }
  }

  return 'pro';
};

/**
 * Build a full `ResolvedUserEntitlements` snapshot combining backend record and optional dev override.
 */
export const buildResolvedEntitlements = (params: {
  userId?: string | null;
  record?: Partial<UserMembershipEntitlementRecord> | null;
  devOverrideTier?: MembershipTier | null;
  allowDevOverride?: boolean;
  nowMs?: number;
}): ResolvedUserEntitlements => {
  const {
    userId = null,
    record = null,
    devOverrideTier = null,
    allowDevOverride = isDevMembershipOverrideAllowed(),
    nowMs = Date.now(),
  } = params;

  const baseTier: MembershipTier = record?.tier === 'pro' ? 'pro' : 'free';
  const baseEffectiveTier = resolveEffectiveTierFromRecord(record, nowMs);

  const isDevOverrideActive = Boolean(
    allowDevOverride && (devOverrideTier === 'free' || devOverrideTier === 'pro')
  );

  const effectiveTier: MembershipTier = isDevOverrideActive && devOverrideTier
    ? devOverrideTier
    : baseEffectiveTier;

  const policy = getMembershipPolicy(effectiveTier);

  return {
    userId: record?.userId ?? userId ?? null,
    tier: baseTier,
    effectiveTier,
    status: record?.status ?? 'active',
    source: isDevOverrideActive
      ? 'dev_override'
      : record?.source ?? 'default_free',
    isPro: effectiveTier === 'pro',
    isFree: effectiveTier === 'free',
    isDevOverrideActive,
    devOverrideTier: isDevOverrideActive ? devOverrideTier : null,
    startedAt: record?.startedAt ?? null,
    expiresAt: record?.expiresAt ?? null,
    cancelledAt: record?.cancelledAt ?? null,
    policy,
  };
};

/**
 * Evaluate whether a specific ProFeatureKey is accessible under the given tier.
 */
export const evaluateFeatureGate = (
  featureKey: ProFeatureKey,
  tier: MembershipTier
): FeatureGateEvaluation => {
  const catalog = PRO_FEATURE_CATALOG[featureKey];
  const allowed = tier === 'pro';

  return {
    allowed,
    featureKey,
    effectiveTier: tier,
    requiredTier: 'pro',
    reason: allowed ? null : `${featureKey}_requires_pro`,
    titleKey: catalog.titleKey,
    descriptionKey: catalog.descriptionKey,
  };
};

/**
 * Deterministic, difficulty-balanced selection of topic questions.
 * - Pro tier receives up to 50 questions (the full topic question bank).
 * - Free tier receives a stable, deterministic subset of 25 questions per topic,
 *   balanced across Easy, Medium, and Hard difficulties so Free users get a fair,
 *   authentic learning experience and consistent revision history across sessions.
 */
export const selectEntitledTopicQuestions = <
  T extends Pick<Question, 'id' | 'difficulty'> & {
    questionOrder?: number;
    topicId?: string;
  }
>(
  questions: readonly T[],
  tier: MembershipTier
): T[] => {
  if (!Array.isArray(questions) || questions.length === 0) {
    return [];
  }

  // Sort deterministically by questionOrder (if present) then by id
  const sorted = [...questions].sort((a, b) => {
    const orderA = typeof a.questionOrder === 'number' ? a.questionOrder : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.questionOrder === 'number' ? b.questionOrder : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return String(a.id).localeCompare(String(b.id));
  });

  const limit = tier === 'pro' ? PRO_TOPIC_QUESTION_LIMIT : FREE_TOPIC_QUESTION_LIMIT;
  if (sorted.length <= limit) {
    return sorted;
  }

  if (tier === 'pro') {
    return sorted.slice(0, limit);
  }

  // Difficulty-balanced deterministic selection for Free tier (25 questions target: ~9 easy, 9 medium, 7 hard)
  const easyBucket: T[] = [];
  const mediumBucket: T[] = [];
  const hardBucket: T[] = [];

  for (const q of sorted) {
    if (q.difficulty === 'easy') {
      easyBucket.push(q);
    } else if (q.difficulty === 'hard') {
      hardBucket.push(q);
    } else {
      mediumBucket.push(q);
    }
  }

  const targetEasy = Math.min(easyBucket.length, 9);
  const targetMedium = Math.min(mediumBucket.length, 9);
  const targetHard = Math.min(hardBucket.length, 7);

  const selectedIds = new Set<string>();
  const pickEvenly = (bucket: readonly T[], count: number) => {
    if (count <= 0 || bucket.length === 0) return;
    if (bucket.length <= count) {
      for (const item of bucket) selectedIds.add(item.id);
      return;
    }
    // Deterministic first-N selection within each difficulty bucket preserves pedagogical sequence
    for (let i = 0; i < count; i += 1) {
      selectedIds.add(bucket[i].id);
    }
  };

  pickEvenly(easyBucket, targetEasy);
  pickEvenly(mediumBucket, targetMedium);
  pickEvenly(hardBucket, targetHard);

  // Fill any remaining slots up to 25 in deterministic order
  if (selectedIds.size < limit) {
    for (const q of sorted) {
      if (selectedIds.size >= limit) break;
      if (!selectedIds.has(q.id)) {
        selectedIds.add(q.id);
      }
    }
  }

  return sorted.filter((q) => selectedIds.has(q.id)).slice(0, limit);
};

/**
 * Evaluate Study Planner horizon & custom date range access for a given membership tier.
 */
export const evaluatePlannerHorizonAccess = (params: {
  horizon: PlanningHorizonPreset;
  tier: MembershipTier;
  startDateKey?: string;
  endDateKey?: string;
}): PlannerHorizonGateResult => {
  const { horizon, tier, startDateKey, endDateKey } = params;
  const policy = getMembershipPolicy(tier);

  const horizonDefaultDays: Record<PlanningHorizonPreset, number> = {
    today: 1,
    tomorrow: 1,
    next_7_days: 7,
    next_14_days: 14,
    one_month: 30,
    custom: 14,
  };

  let requestedDays = horizonDefaultDays[horizon] ?? 7;
  if (startDateKey && endDateKey) {
    const startMs = Date.parse(`${startDateKey}T00:00:00Z`);
    const endMs = Date.parse(`${endDateKey}T00:00:00Z`);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs >= startMs) {
      requestedDays = Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
    }
  }

  if (tier === 'pro') {
    return {
      allowed: true,
      horizon,
      effectiveTier: 'pro',
      maxDaysAllowed: PRO_MAX_PLANNER_DAYS,
      requestedDays,
      reason: null,
      featureKey: 'extended_study_planner',
    };
  }

  if (horizon === 'custom') {
    return {
      allowed: false,
      horizon,
      effectiveTier: 'free',
      maxDaysAllowed: FREE_MAX_PLANNER_DAYS,
      requestedDays,
      reason: 'custom_range_requires_pro',
      featureKey: 'extended_study_planner',
    };
  }

  if (!policy.allowedPlannerHorizons.includes(horizon)) {
    return {
      allowed: false,
      horizon,
      effectiveTier: 'free',
      maxDaysAllowed: FREE_MAX_PLANNER_DAYS,
      requestedDays,
      reason: 'horizon_requires_pro',
      featureKey: 'extended_study_planner',
    };
  }

  if (requestedDays > FREE_MAX_PLANNER_DAYS) {
    return {
      allowed: false,
      horizon,
      effectiveTier: 'free',
      maxDaysAllowed: FREE_MAX_PLANNER_DAYS,
      requestedDays,
      reason: 'duration_exceeds_free_limit',
      featureKey: 'extended_study_planner',
    };
  }

  return {
    allowed: true,
    horizon,
    effectiveTier: 'free',
    maxDaysAllowed: FREE_MAX_PLANNER_DAYS,
    requestedDays,
    reason: null,
    featureKey: 'extended_study_planner',
  };
};

/**
 * Evaluate Study Room creation & privacy rules for Free and Pro users.
 * - Free: can create 1 active Public Study Room; cannot create new Private Study Rooms.
 *   Existing Private Study Rooms owned by Free users remain active (grandfathered).
 * - Pro: can create up to 5 active Study Rooms in any combination of Public or Private.
 */
export const evaluateStudyRoomCreationAccess = (params: {
  existingOwnedRooms: ReadonlyArray<{
    id?: string;
    visibility?: 'public' | 'private';
    privacy?: 'public' | 'private';
    status?: string;
  }>;
  requestedPrivacy: 'public' | 'private';
  tier: MembershipTier;
}): StudyRoomCreationGateResult => {
  const { existingOwnedRooms, requestedPrivacy, tier } = params;
  const policy = getMembershipPolicy(tier);

  const activeOwnedRooms = existingOwnedRooms.filter(
    (room) => !room.status || room.status === 'active'
  );
  const activePublicRooms = activeOwnedRooms.filter(
    (room) => (room.visibility ?? room.privacy ?? 'public') === 'public'
  );
  const activePrivateRooms = activeOwnedRooms.filter(
    (room) => (room.visibility ?? room.privacy ?? 'public') === 'private'
  );

  if (tier === 'free') {
    if (requestedPrivacy === 'private') {
      return {
        allowed: false,
        effectiveTier: 'free',
        reason: 'private_room_requires_pro',
        maxAllowedRooms: policy.maxActiveStudyRooms,
        activeOwnedRoomsCount: activeOwnedRooms.length,
        activeOwnedPublicRoomsCount: activePublicRooms.length,
        activeOwnedPrivateRoomsCount: activePrivateRooms.length,
        canCreatePrivateRoom: false,
        featureKey: 'private_study_rooms',
        message:
          'Private Study Rooms are available with ZUSTUDY Pro. Free accounts can create 1 Public Study Room and join any room via invite.',
      };
    }

    if (activePublicRooms.length >= policy.maxActiveStudyRooms) {
      return {
        allowed: false,
        effectiveTier: 'free',
        reason: 'free_room_limit_reached',
        maxAllowedRooms: policy.maxActiveStudyRooms,
        activeOwnedRoomsCount: activeOwnedRooms.length,
        activeOwnedPublicRoomsCount: activePublicRooms.length,
        activeOwnedPrivateRoomsCount: activePrivateRooms.length,
        canCreatePrivateRoom: false,
        featureKey: 'multi_study_rooms',
        message:
          'You have reached the Free limit of 1 active Public Study Room. Upgrade to ZUSTUDY Pro to create up to 5 Public or Private rooms.',
      };
    }

    return {
      allowed: true,
      effectiveTier: 'free',
      reason: null,
      maxAllowedRooms: policy.maxActiveStudyRooms,
      activeOwnedRoomsCount: activeOwnedRooms.length,
      activeOwnedPublicRoomsCount: activePublicRooms.length,
      activeOwnedPrivateRoomsCount: activePrivateRooms.length,
      canCreatePrivateRoom: false,
      featureKey: 'multi_study_rooms',
      message: null,
    };
  }

  // Pro tier: up to 5 active rooms in any combination of Public or Private
  if (activeOwnedRooms.length >= policy.maxActiveStudyRooms) {
    return {
      allowed: false,
      effectiveTier: 'pro',
      reason: 'pro_room_limit_reached',
      maxAllowedRooms: policy.maxActiveStudyRooms,
      activeOwnedRoomsCount: activeOwnedRooms.length,
      activeOwnedPublicRoomsCount: activePublicRooms.length,
      activeOwnedPrivateRoomsCount: activePrivateRooms.length,
      canCreatePrivateRoom: true,
      featureKey: 'multi_study_rooms',
      message:
        'You have reached the maximum of 5 active Study Rooms for ZUSTUDY Pro.',
    };
  }

  return {
    allowed: true,
    effectiveTier: 'pro',
    reason: null,
    maxAllowedRooms: policy.maxActiveStudyRooms,
    activeOwnedRoomsCount: activeOwnedRooms.length,
    activeOwnedPublicRoomsCount: activePublicRooms.length,
    activeOwnedPrivateRoomsCount: activePrivateRooms.length,
    canCreatePrivateRoom: true,
    featureKey: 'multi_study_rooms',
    message: null,
  };
};
