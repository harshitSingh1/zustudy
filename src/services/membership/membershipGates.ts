import type { PlanningHorizonPreset } from '../../types/planner';

type DifficultyLevel = 'easy' | 'medium' | 'hard';
type Question = { id: string; difficulty: DifficultyLevel };
import {
  evaluateFeatureGate,
  evaluatePlannerHorizonAccess,
  evaluateStudyRoomCreationAccess,
  selectEntitledTopicQuestions,
} from './entitlementService';
import { getMembershipPolicy } from './membershipPolicy';
import type {
  FeatureGateEvaluation,
  MembershipTier,
  PlannerHorizonGateResult,
  ProFeatureKey,
  StudyRoomCreationGateResult,
} from './membershipTypes';

export const canAccessProFeature = (
  featureKey: ProFeatureKey,
  tier: MembershipTier
): boolean => evaluateFeatureGate(featureKey, tier).allowed;

export const getFeatureGateDetails = (
  featureKey: ProFeatureKey,
  tier: MembershipTier
): FeatureGateEvaluation => evaluateFeatureGate(featureKey, tier);

export const getEntitledQuestionsForTopic = <
  T extends Pick<Question, 'id' | 'difficulty'> & {
    questionOrder?: number;
    topicId?: string;
  }
>(
  questions: readonly T[],
  tier: MembershipTier
): T[] => selectEntitledTopicQuestions(questions, tier);

export const canUsePlannerHorizon = (
  horizon: PlanningHorizonPreset,
  tier: MembershipTier
): boolean => evaluatePlannerHorizonAccess({ horizon, tier }).allowed;

export const validatePlannerDateRange = (params: {
  horizon: PlanningHorizonPreset;
  tier: MembershipTier;
  startDateKey?: string;
  endDateKey?: string;
}): PlannerHorizonGateResult => evaluatePlannerHorizonAccess(params);

export const canLaunchSpeedMathEndlessSurvival = (tier: MembershipTier): boolean =>
  getMembershipPolicy(tier).allowSpeedMathEndlessSurvival;

export const validateStudyRoomCreation = (params: {
  existingOwnedRooms: ReadonlyArray<{
    id?: string;
    visibility?: 'public' | 'private';
    privacy?: 'public' | 'private';
    status?: string;
  }>;
  requestedPrivacy: 'public' | 'private';
  tier: MembershipTier;
}): StudyRoomCreationGateResult => evaluateStudyRoomCreationAccess(params);

export const canAccessAdvancedProgressAnalytics = (tier: MembershipTier): boolean =>
  getMembershipPolicy(tier).allowAdvancedProgressAnalytics;

export const canAccessAdvancedWeakAreaInsights = (tier: MembershipTier): boolean =>
  getMembershipPolicy(tier).allowAdvancedWeakAreaInsights;

export const canEquipProCosmetic = (tier: MembershipTier): boolean =>
  getMembershipPolicy(tier).allowProCosmeticsEquip;
