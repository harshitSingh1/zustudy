import type { PlanningHorizonPreset } from '../../types/planner';

export type MembershipTier = 'free' | 'pro';

export type MembershipStatus =
  | 'active'
  | 'expired'
  | 'cancelled'
  | 'grace_period'
  | 'pending_verification';

export type MembershipSource =
  | 'default_free'
  | 'manual_grant'
  | 'promo_grant'
  | 'payment'
  | 'coin_redemption'
  | 'future_subscription'
  | 'future_coin_redemption'
  | 'dev_override';

export type ProFeatureKey =
  | 'full_topic_question_bank'
  | 'extended_study_planner'
  | 'endless_survival'
  | 'private_study_rooms'
  | 'multi_study_rooms'
  | 'advanced_analytics'
  | 'advanced_insights'
  | 'pro_cosmetics';

export interface UserMembershipEntitlementRecord {
  userId: string;
  tier: MembershipTier;
  status: MembershipStatus;
  source: MembershipSource;
  startedAt: string;
  expiresAt: string | null;
  cancelledAt: string | null;
  grantedBy: string | null;
  notes: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipFeaturePolicy {
  tier: MembershipTier;
  maxQuestionsPerTopic: number;
  fullTopicQuestionBankCount: number;
  allowedPlannerHorizons: readonly PlanningHorizonPreset[];
  maxPlannerDays: number;
  allowCustomPlannerRange: boolean;
  allowSpeedMathEndlessSurvival: boolean;
  maxActiveStudyRooms: number;
  canCreatePrivateStudyRooms: boolean;
  canJoinPrivateStudyRooms: boolean;
  allowAdvancedProgressAnalytics: boolean;
  allowAdvancedWeakAreaInsights: boolean;
  maxVisibleFreeWeakTopics: number;
  allowProCosmeticsEquip: boolean;
  allowProCosmeticsPreview: boolean;
}

export interface ResolvedUserEntitlements {
  userId: string | null;
  tier: MembershipTier;
  effectiveTier: MembershipTier;
  status: MembershipStatus;
  source: MembershipSource;
  isPro: boolean;
  isFree: boolean;
  isDevOverrideActive: boolean;
  devOverrideTier: MembershipTier | null;
  startedAt: string | null;
  expiresAt: string | null;
  cancelledAt: string | null;
  policy: MembershipFeaturePolicy;
}

export interface FeatureGateEvaluation {
  allowed: boolean;
  featureKey: ProFeatureKey;
  effectiveTier: MembershipTier;
  requiredTier: MembershipTier;
  reason: string | null;
  titleKey: string;
  descriptionKey: string;
}

export interface StudyRoomCreationGateResult {
  allowed: boolean;
  effectiveTier: MembershipTier;
  reason:
    | null
    | 'private_room_requires_pro'
    | 'free_room_limit_reached'
    | 'pro_room_limit_reached';
  maxAllowedRooms: number;
  activeOwnedRoomsCount: number;
  activeOwnedPublicRoomsCount: number;
  activeOwnedPrivateRoomsCount: number;
  canCreatePrivateRoom: boolean;
  featureKey: ProFeatureKey;
  message: string | null;
}

export interface PlannerHorizonGateResult {
  allowed: boolean;
  horizon: PlanningHorizonPreset;
  effectiveTier: MembershipTier;
  maxDaysAllowed: number;
  requestedDays: number;
  reason: null | 'horizon_requires_pro' | 'custom_range_requires_pro' | 'duration_exceeds_free_limit';
  featureKey: ProFeatureKey;
}
