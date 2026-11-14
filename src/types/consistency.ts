import type { DataSource, Id, IsoDateTime } from '@/types/common';
import type { SubjectColorKey } from '@/types/onboarding';

export type GoalType =
  | 'daily_study_time'
  | 'weekly_study_time'
  | 'subject_study_time'
  | 'study_sessions'
  | 'topic_completion';

export type GoalFrequency = 'daily' | 'weekly' | 'total';

export type GoalStatus = 'active' | 'paused' | 'archived' | 'completed';

export type GoalHistoryAction =
  | 'created'
  | 'updated'
  | 'paused'
  | 'resumed'
  | 'archived'
  | 'completed';

export interface GoalHistoryEntry {
  id: Id;
  timestamp: IsoDateTime;
  action: GoalHistoryAction;
  previousTargetValue?: number;
  newTargetValue: number;
  note?: string;
}

export interface GoalRecord {
  id: Id;
  userId: Id;
  type: GoalType;
  title: string;
  description?: string;
  frequency: GoalFrequency;
  targetValue: number; // minutes for time goals, count for session/topic goals
  unit?: string;
  subjectId?: Id;
  subjectName?: string;
  subjectColorKey?: SubjectColorKey;
  timerOnly?: boolean;
  status: GoalStatus;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD optional
  isPrimaryOnboardingGoal?: boolean;
  history?: GoalHistoryEntry[];
  source?: DataSource;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface GoalRecentPerformancePoint {
  periodKey: string;
  label: string;
  actualValue: number;
  targetValue: number;
  met: boolean;
}

export interface GoalEvaluatedItem {
  goal: GoalRecord;
  currentValue: number;
  targetValue: number;
  remainingValue: number;
  completionPercentage: number;
  isCompleted: boolean;
  unit: 'minutes' | 'sessions' | 'topics';
  periodLabel: string;
  recentPerformance: GoalRecentPerformancePoint[];
}

export interface GoalRecommendation {
  id: string;
  type: GoalType;
  frequency: GoalFrequency;
  suggestedValue: number;
  currentGoalValue?: number;
  subjectId?: Id;
  subjectName?: string;
  subjectColorKey?: SubjectColorKey;
  titleKey: string;
  reasonKey: string;
  basisKey: string;
  params: Record<string, string | number>;
}

export type MissionHorizon = 'daily' | 'weekly';

export type MissionRarity = 'common' | 'rare' | 'epic' | 'special';

export type MissionCategory =
  | 'study_time'
  | 'focus_sessions'
  | 'subject_study'
  | 'timetable_session'
  | 'topic_progress'
  | 'practice_questions'
  | 'revision_items'
  | 'consistency_target'
  | 'weekly_study_time'
  | 'weekly_focus_sessions'
  | 'weekly_multi_subject'
  | 'weekly_subject_target'
  | 'weekly_qualifying_days';

export type MissionLifecycleStatus =
  | 'available'
  | 'in_progress'
  | 'completed'
  | 'expired'
  | 'dismissed';

export type MissionUnit =
  | 'minutes'
  | 'sessions'
  | 'subjects'
  | 'topics'
  | 'days'
  | 'questions'
  | 'reviews';

export interface MissionInstance {
  id: Id;
  userId: Id;
  horizon: MissionHorizon;
  category: MissionCategory;
  rarity?: MissionRarity;
  periodKey: string; // YYYY-MM-DD for daily, YYYY-MM-DD (weekStartMonday) for weekly
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  titleKey: string;
  descriptionKey: string;
  params: Record<string, string | number>;
  targetValue: number;
  currentValue: number;
  progressPercentage: number;
  unit: MissionUnit;
  status: MissionLifecycleStatus;
  subjectId?: Id;
  subjectName?: string;
  subjectColorKey?: SubjectColorKey;
  topicId?: Id;
  topicTitle?: string;
  timetableOccurrenceId?: Id;
  baselineTopicCompletedCount?: number;
  actionRoute: string;
  actionLabelKey: string;
  secondaryRoute?: string;
  secondaryLabelKey?: string;
  createdAt: IsoDateTime;
  completedAt?: IsoDateTime;
  updatedAt: IsoDateTime;
}

export type ThresholdQualificationMode =
  | 'unconfigured'
  | 'custom_minutes'
  | 'daily_goal';

export interface ConsistencyPreferences {
  userId: Id;
  thresholdMode: ThresholdQualificationMode;
  customThresholdMinutes: number; // default suggested 25
  preferredStudyDays: number[]; // 1 (Mon) .. 7 (Sun)
  restDays: number[]; // 1 (Mon) .. 7 (Sun)
  comebackTriggerMissedDays: number; // default 3
  dismissedRecommendationIds: string[];
  notifiedEventKeys: string[];
  updatedAt: IsoDateTime;
}

export type ComebackStatus = 'inactive' | 'active' | 'completed' | 'dismissed';

export interface ComebackModeState {
  userId: Id;
  status: ComebackStatus;
  activatedAtDate: string | null; // YYYY-MM-DD
  dismissedForDate: string | null; // YYYY-MM-DD
  durationEligibleDays: number; // default 3
  targetReductionRatio: number; // default 0.5
  comebackDailyTargetMinutes: number;
  normalDailyTargetSnapshotMinutes: number;
  eligibleDatesInWindow: string[]; // 3 eligible study dates
  updatedAt: IsoDateTime;
}

export interface StreakMilestoneItem {
  days: number; // 3, 7, 14, 30, 60, 100
  reached: boolean; // currentStreakDays >= days
  achievedEver: boolean; // longestStreakDays >= days
  progressPercentage: number;
  remainingDays: number;
}

export type ConsistencyDayStatus =
  | 'qualifying'
  | 'partial_activity'
  | 'missed_eligible'
  | 'rest_day'
  | 'comeback_day'
  | 'today_pending'
  | 'future'
  | 'unavailable';

export interface ConsistencyCalendarDay {
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 1..7
  status: ConsistencyDayStatus;
  isToday: boolean;
  isFuture: boolean;
  isRestDay: boolean;
  isEligibleStudyDay: boolean;
  isQualifyingDay: boolean;
  isComebackDay: boolean;
  hasHistoricalTracking: boolean;
  actualMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  sessionsCount: number;
  requiredThresholdMinutes: number;
  dailyTargetMinutes: number;
  completedMissionsCount: number;
  totalMissionsCount: number;
}

export interface StreakAndConsistencySummary {
  currentStreakDays: number;
  longestStreakDays: number;
  longestStreakInPeriodDays: number;
  totalQualifyingDays: number;
  thisWeekQualifyingDays: number;
  thisWeekEligibleDays: number;
  thisMonthQualifyingDays: number;
  thisMonthEligibleDays: number;
  periodQualifyingDays: number;
  periodEligibleDays: number;
  consistencyPercentage: number | null;
  thresholdMode: ThresholdQualificationMode;
  effectiveThresholdMinutes: number;
  suggestedThresholdMinutes: number;
  isThresholdConfigured: boolean;
  hasHistoricalActivity: boolean;
  earliestTrackedDateKey: string | null;
  milestones: StreakMilestoneItem[];
  nextMilestone: StreakMilestoneItem | null;
  consecutiveMissedEligibleDays: number;
  missedEligibleDates: string[];
  needsRecoveryPrompt: boolean;
  isEligibleForComebackMode: boolean;
  comebackState: ComebackModeState;
  effectiveTodayTargetMinutes: number;
  normalTodayTargetMinutes: number;
  isTodayQualifying: boolean;
  todayActualMinutes: number;
  todayRemainingToQualifyMinutes: number;
}

export interface MotivationalNotificationItem {
  id: string;
  eventKey: string;
  titleKey: string;
  descriptionKey: string;
  params: Record<string, string | number>;
  timestamp: IsoDateTime;
  read: boolean;
  route?: string;
}
