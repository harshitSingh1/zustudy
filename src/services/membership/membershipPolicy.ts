import type { PlanningHorizonPreset } from '../../types/planner';
import type {
  MembershipFeaturePolicy,
  MembershipTier,
  ProFeatureKey,
} from './membershipTypes';

export const FREE_TOPIC_QUESTION_LIMIT = 25;
export const PRO_TOPIC_QUESTION_LIMIT = 50;

export const FREE_MAX_PLANNER_DAYS = 7;
export const PRO_MAX_PLANNER_DAYS = 90;

export const FREE_MAX_ACTIVE_STUDY_ROOMS = 1;
export const PRO_MAX_ACTIVE_STUDY_ROOMS = 5;

export const FREE_VISIBLE_WEAK_TOPICS_LIMIT = 3;
export const PRO_VISIBLE_WEAK_TOPICS_LIMIT = 25;

export const FREE_ALLOWED_PLANNER_HORIZONS: readonly PlanningHorizonPreset[] = [
  'today',
  'tomorrow',
  'next_7_days',
] as const;

export const PRO_ALLOWED_PLANNER_HORIZONS: readonly PlanningHorizonPreset[] = [
  'today',
  'tomorrow',
  'next_7_days',
  'next_14_days',
  'one_month',
  'custom',
] as const;

export const ALL_PLANNER_HORIZONS: readonly PlanningHorizonPreset[] = [
  'today',
  'tomorrow',
  'next_7_days',
  'next_14_days',
  'one_month',
  'custom',
] as const;

export const MEMBERSHIP_POLICIES: Record<MembershipTier, MembershipFeaturePolicy> = {
  free: {
    tier: 'free',
    maxQuestionsPerTopic: FREE_TOPIC_QUESTION_LIMIT,
    fullTopicQuestionBankCount: PRO_TOPIC_QUESTION_LIMIT,
    allowedPlannerHorizons: FREE_ALLOWED_PLANNER_HORIZONS,
    maxPlannerDays: FREE_MAX_PLANNER_DAYS,
    allowCustomPlannerRange: false,
    allowSpeedMathEndlessSurvival: false,
    maxActiveStudyRooms: FREE_MAX_ACTIVE_STUDY_ROOMS,
    canCreatePrivateStudyRooms: false,
    canJoinPrivateStudyRooms: true,
    allowAdvancedProgressAnalytics: false,
    allowAdvancedWeakAreaInsights: false,
    maxVisibleFreeWeakTopics: FREE_VISIBLE_WEAK_TOPICS_LIMIT,
    allowProCosmeticsEquip: false,
    allowProCosmeticsPreview: true,
  },
  pro: {
    tier: 'pro',
    maxQuestionsPerTopic: PRO_TOPIC_QUESTION_LIMIT,
    fullTopicQuestionBankCount: PRO_TOPIC_QUESTION_LIMIT,
    allowedPlannerHorizons: PRO_ALLOWED_PLANNER_HORIZONS,
    maxPlannerDays: PRO_MAX_PLANNER_DAYS,
    allowCustomPlannerRange: true,
    allowSpeedMathEndlessSurvival: true,
    maxActiveStudyRooms: PRO_MAX_ACTIVE_STUDY_ROOMS,
    canCreatePrivateStudyRooms: true,
    canJoinPrivateStudyRooms: true,
    allowAdvancedProgressAnalytics: true,
    allowAdvancedWeakAreaInsights: true,
    maxVisibleFreeWeakTopics: PRO_VISIBLE_WEAK_TOPICS_LIMIT,
    allowProCosmeticsEquip: true,
    allowProCosmeticsPreview: true,
  },
};

export interface ProFeatureCatalogItem {
  key: ProFeatureKey;
  titleKey: string;
  descriptionKey: string;
  highlightKeys: readonly string[];
  freeTierSummaryKey: string;
  proTierSummaryKey: string;
}

export const PRO_FEATURE_CATALOG: Record<ProFeatureKey, ProFeatureCatalogItem> = {
  full_topic_question_bank: {
    key: 'full_topic_question_bank',
    titleKey: 'membership.feature.full_topic_question_bank.title',
    descriptionKey: 'membership.feature.full_topic_question_bank.description',
    highlightKeys: [
      'membership.feature.full_topic_question_bank.point1',
      'membership.feature.full_topic_question_bank.point2',
      'membership.feature.full_topic_question_bank.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.topicQuestions.free',
    proTierSummaryKey: 'membership.comparison.topicQuestions.pro',
  },
  extended_study_planner: {
    key: 'extended_study_planner',
    titleKey: 'membership.feature.extended_study_planner.title',
    descriptionKey: 'membership.feature.extended_study_planner.description',
    highlightKeys: [
      'membership.feature.extended_study_planner.point1',
      'membership.feature.extended_study_planner.point2',
      'membership.feature.extended_study_planner.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.planner.free',
    proTierSummaryKey: 'membership.comparison.planner.pro',
  },
  endless_survival: {
    key: 'endless_survival',
    titleKey: 'membership.feature.endless_survival.title',
    descriptionKey: 'membership.feature.endless_survival.description',
    highlightKeys: [
      'membership.feature.endless_survival.point1',
      'membership.feature.endless_survival.point2',
      'membership.feature.endless_survival.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.speedMath.free',
    proTierSummaryKey: 'membership.comparison.speedMath.pro',
  },
  private_study_rooms: {
    key: 'private_study_rooms',
    titleKey: 'membership.feature.private_study_rooms.title',
    descriptionKey: 'membership.feature.private_study_rooms.description',
    highlightKeys: [
      'membership.feature.private_study_rooms.point1',
      'membership.feature.private_study_rooms.point2',
      'membership.feature.private_study_rooms.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.studyRooms.free',
    proTierSummaryKey: 'membership.comparison.studyRooms.pro',
  },
  multi_study_rooms: {
    key: 'multi_study_rooms',
    titleKey: 'membership.feature.multi_study_rooms.title',
    descriptionKey: 'membership.feature.multi_study_rooms.description',
    highlightKeys: [
      'membership.feature.multi_study_rooms.point1',
      'membership.feature.multi_study_rooms.point2',
      'membership.feature.multi_study_rooms.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.studyRooms.free',
    proTierSummaryKey: 'membership.comparison.studyRooms.pro',
  },
  advanced_analytics: {
    key: 'advanced_analytics',
    titleKey: 'membership.feature.advanced_analytics.title',
    descriptionKey: 'membership.feature.advanced_analytics.description',
    highlightKeys: [
      'membership.feature.advanced_analytics.point1',
      'membership.feature.advanced_analytics.point2',
      'membership.feature.advanced_analytics.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.analytics.free',
    proTierSummaryKey: 'membership.comparison.analytics.pro',
  },
  advanced_insights: {
    key: 'advanced_insights',
    titleKey: 'membership.feature.advanced_insights.title',
    descriptionKey: 'membership.feature.advanced_insights.description',
    highlightKeys: [
      'membership.feature.advanced_insights.point1',
      'membership.feature.advanced_insights.point2',
      'membership.feature.advanced_insights.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.insights.free',
    proTierSummaryKey: 'membership.comparison.insights.pro',
  },
  pro_cosmetics: {
    key: 'pro_cosmetics',
    titleKey: 'membership.feature.pro_cosmetics.title',
    descriptionKey: 'membership.feature.pro_cosmetics.description',
    highlightKeys: [
      'membership.feature.pro_cosmetics.point1',
      'membership.feature.pro_cosmetics.point2',
      'membership.feature.pro_cosmetics.point3',
    ],
    freeTierSummaryKey: 'membership.comparison.cosmetics.free',
    proTierSummaryKey: 'membership.comparison.cosmetics.pro',
  },
};

export const getMembershipPolicy = (tier: MembershipTier): MembershipFeaturePolicy =>
  MEMBERSHIP_POLICIES[tier] ?? MEMBERSHIP_POLICIES.free;
