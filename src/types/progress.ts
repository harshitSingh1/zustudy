import type { Id, IsoDateTime } from '@/types/common';
import type { FocusTimerMode, StudyRecordingMethod } from '@/types/dashboard';
import type {
  PrimaryGoalKey,
  StudyPeriodKey,
  SubjectCategoryKey,
  SubjectColorKey,
  SubjectDifficulty,
  SubjectPriority,
} from '@/types/onboarding';
import type { TopicProgressSummary } from '@/types/subjects';
import type { StudyActivitySource } from '@/types/studyTracking';
import type { TimetableSessionStatus, TimetableSessionType } from '@/types/timetable';

export type AnalyticsPeriodPreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'all_time'
  | 'custom';

export type AnalyticsReportTab =
  | 'overview'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'subjects'
  | 'reports';

export type SubjectAnalyticsSortKey =
  | 'study_time'
  | 'progress'
  | 'adherence'
  | 'recent_activity';

export interface ResolvedDateRange {
  preset: AnalyticsPeriodPreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  referenceDate: string; // YYYY-MM-DD (today)
  totalCalendarDays: number;
  elapsedCalendarDays: number; // Calendar days up to referenceDate (>= 1 for past/current ranges)
  previousStartDate: string; // YYYY-MM-DD for equivalent prior period comparison
  previousEndDate: string; // YYYY-MM-DD
  isValid: boolean;
  validationError?: 'invalid_format' | 'start_after_end' | 'empty_dates';
}

export interface NormalizedStudySlice {
  sliceId: string;
  sessionId: Id;
  isPrimarySlice: boolean; // True for the first chronological slice of a session
  localDate: string; // YYYY-MM-DD attributed date
  subjectId: Id;
  subjectName: string;
  topicId?: Id;
  topicTitle?: string;
  timetableBlockId?: Id;
  sessionTitle: string;
  sessionType: TimetableSessionType;
  timerMode?: FocusTimerMode;
  recordingMethod: StudyRecordingMethod;
  activitySource?: StudyActivitySource;
  status: 'completed' | 'interrupted';
  activeMs: number; // Strictly focused study ms attributed to this date
  pausedMs: number;
  breakMs: number;
  startedAt: IsoDateTime;
  endedAt: IsoDateTime;
  startHourLocal: number; // 0..23 in local time for time-of-day distribution
  studyPeriod: StudyPeriodKey;
  notes?: string;
}

export interface PeriodKpiSummary {
  totalActualMinutes: number;
  totalActualMs: number;
  timerMinutes: number;
  engagementMinutes?: number;
  manualMinutes: number;
  manualCompletionCreditMinutes?: number;
  measuredStudyMinutes?: number;
  totalBreakMinutes: number;
  totalPausedMinutes: number;
  dailyAverageMinutes: number; // Divided by elapsedCalendarDays
  activeDayAverageMinutes: number; // Divided by activeStudyDaysCount
  activeStudyDaysCount: number;
  elapsedCalendarDays: number;
  totalCalendarDays: number;
  totalSessionsCount: number;
  timerSessionsCount: number;
  manualSessionsCount: number;
  completedSessionsCount: number;
  interruptedSessionsCount: number;
  goalTargetMinutes: number;
  goalCompletionPercentage: number | null; // null if no goal configured
  hasConfiguredGoal: boolean;
  timetableAdherencePercentage: number | null; // null if 0 eligible planned sessions
  eligiblePlannedSessionsCount: number;
  completedPlannedSessionsCount: number;
  currentStreakDays: number;
  longestStreakDaysInPeriod: number;
  longestStreakDaysAllTime?: number;
  qualifyingStudyDaysCount?: number;
  eligibleStudyDaysCount?: number;
  consistencyPercentage?: number | null;
  nextStreakMilestoneDays?: number;
  hasHistoricalActivity: boolean;
}


export interface DayPlannedVsActualItem {
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 1 = Monday .. 7 = Sunday
  plannedMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  actualMinutes: number;
  scheduledActualMinutes: number;
  unscheduledActualMinutes: number;
  beyondPlanMinutes: number;
  missedMinutes: number;
  sessionsCount: number;
  eligibleOccurrencesCount: number;
  completedOccurrencesCount: number;
  partialOccurrencesCount: number;
  missedOccurrencesCount: number;
  skippedOccurrencesCount: number;
  adherencePercentage: number | null;
  completionPercentage: number | null;
}

export interface SubjectPlannedVsActualGap {
  subjectId: Id;
  subjectName: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  plannedMinutes: number;
  actualMinutes: number;
  deficitMinutes: number; // max(0, planned - actual)
  surplusMinutes: number; // max(0, actual - planned)
  completionPercentage: number | null;
}

export interface PlannedVsActualSummary {
  plannedMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  actualMinutes: number;
  scheduledActualMinutes: number;
  unscheduledActualMinutes: number;
  beyondPlanMinutes: number;
  missedPlannedMinutes: number;
  netDifferenceMinutes: number; // actualMinutes - plannedMinutes
  timeCompletionPercentage: number | null; // actual / planned * 100 (null if planned === 0)
  sessionAdherencePercentage: number | null; // weighted session adherence across eligible occurrences
  eligibleOccurrencesCount: number;
  completedOccurrencesCount: number;
  partialOccurrencesCount: number;
  missedOccurrencesCount: number;
  pendingOccurrencesCount: number;
  skippedOccurrencesCount: number;
  completedWithoutTimeLogCount: number;
  dailyBreakdown: DayPlannedVsActualItem[];
  subjectsFallingBehind: SubjectPlannedVsActualGap[];
  strongestAdherenceDay: DayPlannedVsActualItem | null;
}

export interface SubjectAnalyticsItem {
  subjectId: Id;
  subjectName: string;
  category: SubjectCategoryKey;
  colorKey: SubjectColorKey;
  iconKey: string;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  dailyTargetMinutes: number;
  isActive: boolean;
  isArchivedOrDeleted: boolean;
  // Time Metrics (strictly separated from syllabus topic progress)
  actualMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  sessionsCount: number;
  timerSessionsCount: number;
  manualSessionsCount: number;
  plannedMinutes: number;
  missedPlannedMinutes: number;
  beyondPlanMinutes: number;
  timeCompletionPercentage: number | null; // actual / planned * 100
  adherencePercentage: number | null;
  shareOfTotalStudyPercentage: number; // 0..100 of all subjects' actualMinutes in period
  activeDaysCount: number;
  consistencyPercentage: number; // activeDaysCount / elapsedCalendarDays * 100
  lastStudiedDate: string | null; // YYYY-MM-DD across all history
  previousPeriodMinutes: number;
  recentTrend: 'up' | 'down' | 'steady' | 'none';
  rankByStudyTime: number;
  // Syllabus / Topic Progress Metrics
  topicProgress: TopicProgressSummary;
}

export interface StudyPeriodDistributionItem {
  period: StudyPeriodKey;
  minutes: number;
  sessionsCount: number;
  percentage: number;
}

export interface WeekdayProductivityItem {
  dayOfWeek: number; // 1 = Monday .. 7 = Sunday
  totalMinutes: number;
  averageMinutes: number;
  plannedMinutes: number;
  sessionsCount: number;
  occurrencesCount: number;
}

export interface HeatmapDayCell {
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 1..7
  actualMinutes: number;
  plannedMinutes: number;
  sessionsCount: number;
  intensity: 0 | 1 | 2 | 3 | 4; // 0 = 0m, 1 = 1-29m, 2 = 30-59m, 3 = 60-119m, 4 = 120m+
  isCurrentPeriod: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface DailyTimelineEntry {
  id: string;
  kind: 'recorded_session' | 'planned_occurrence';
  title: string;
  subjectId: Id;
  subjectName: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  topicTitle?: string;
  startTimeLabel: string; // HH:mm
  endTimeLabel: string; // HH:mm
  durationMinutes: number;
  plannedMinutes?: number;
  recordingMethod?: StudyRecordingMethod;
  timerMode?: FocusTimerMode;
  occurrenceStatus?: TimetableSessionStatus;
  studyPeriod?: StudyPeriodKey;
}

export interface DailyReportData {
  date: string; // YYYY-MM-DD
  actualMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  plannedMinutes: number;
  dailyGoalMinutes: number;
  goalCompletionPercentage: number | null;
  adherencePercentage: number | null;
  sessionsCompletedCount: number;
  timerSessionsCount: number;
  manualSessionsCount: number;
  eligibleOccurrencesCount: number;
  completedOccurrencesCount: number;
  partialOccurrencesCount: number;
  missedOccurrencesCount: number;
  strongestStudyPeriod: StudyPeriodDistributionItem | null;
  periodDistribution: StudyPeriodDistributionItem[];
  subjectBreakdown: Array<{
    subjectId: Id;
    subjectName: string;
    colorKey: SubjectColorKey;
    iconKey: string;
    actualMinutes: number;
    timerMinutes: number;
    manualMinutes: number;
    plannedMinutes: number;
    percentage: number;
  }>;
  timeline: DailyTimelineEntry[];
  missedOrPartialOccurrences: Array<{
    occurrenceId: Id;
    title: string;
    subjectId: Id;
    subjectName: string;
    colorKey: SubjectColorKey;
    startTime: string;
    endTime: string;
    plannedMinutes: number;
    actualMinutes: number;
    status: 'missed' | 'partial' | 'completed_unlogged';
  }>;
}

export interface PeriodComparisonSummary {
  currentMinutes: number;
  previousMinutes: number;
  deltaMinutes: number; // current - previous
  percentageChange: number | null; // null when previousMinutes === 0 to prevent misleading 0-base %
  direction: 'up' | 'down' | 'same' | 'new_activity' | 'no_activity';
}

export interface WeeklyReportData {
  weekStartDate: string; // YYYY-MM-DD (Monday)
  weekEndDate: string; // YYYY-MM-DD (Sunday)
  totalActualMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  plannedMinutes: number;
  dailyAverageMinutes: number;
  activeDaysCount: number;
  sessionsCompletedCount: number;
  weeklyGoalMinutes: number;
  goalCompletionPercentage: number | null;
  adherencePercentage: number | null;
  mostProductiveDay: DayPlannedVsActualItem | null;
  dailyItems: DayPlannedVsActualItem[];
  subjectBreakdown: SubjectAnalyticsItem[];
  comparisonWithPreviousWeek: PeriodComparisonSummary;
}

export interface MonthlyWeekBucket {
  weekIndex: number; // 1..5
  startDate: string;
  endDate: string;
  actualMinutes: number;
  plannedMinutes: number;
  sessionsCount: number;
  activeDaysCount: number;
}

export interface MonthlyReportData {
  monthKey: string; // YYYY-MM
  startDate: string; // YYYY-MM-01
  endDate: string; // YYYY-MM-DD
  totalCalendarDays: number;
  elapsedCalendarDays: number;
  totalActualMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  plannedMinutes: number;
  dailyAverageMinutes: number;
  activeStudyDaysCount: number;
  totalSessionsCount: number;
  monthlyGoalMinutes: number;
  goalCompletionPercentage: number | null;
  adherencePercentage: number | null;
  weeklyBreakdown: MonthlyWeekBucket[];
  heatmapCells: HeatmapDayCell[];
  subjectBreakdown: SubjectAnalyticsItem[];
  comparisonWithPreviousMonth: PeriodComparisonSummary;
}

export interface GoalProgressSummary {
  hasConfiguredGoals: boolean;
  primaryGoal: PrimaryGoalKey | null;
  customGoalNote?: string;
  dailyGoalMinutes: number;
  todayActualMinutes: number;
  dailyRemainingMinutes: number;
  dailyCompletionPercentage: number | null;
  weeklyGoalMinutes: number;
  thisWeekActualMinutes: number;
  weeklyRemainingMinutes: number;
  weeklyCompletionPercentage: number | null;
  periodTargetMinutes: number;
  periodActualMinutes: number;
  periodRemainingMinutes: number;
  periodCompletionPercentage: number | null;
  subjectTargets: Array<{
    subjectId: Id;
    subjectName: string;
    colorKey: SubjectColorKey;
    dailyTargetMinutes: number;
    periodTargetMinutes: number;
    periodActualMinutes: number;
    remainingMinutes: number;
    completionPercentage: number | null;
  }>;
}

export type ProductivityInsightTone = 'positive' | 'neutral' | 'attention';

export type ProductivityInsightKey =
  | 'period_comparison_up'
  | 'period_comparison_down'
  | 'period_comparison_new'
  | 'top_subject_share'
  | 'neglected_high_priority_subject'
  | 'planned_vs_actual_strong'
  | 'planned_vs_actual_gap'
  | 'strongest_time_of_day'
  | 'weekday_weekend_pattern'
  | 'topic_revision_reminder'
  | 'streak_momentum';


export interface ProductivityInsight {
  id: string;
  key: ProductivityInsightKey;
  tone: ProductivityInsightTone;
  titleKey: string;
  descriptionKey: string;
  params: Record<string, string | number>;
  actionLabelKey?: string;
  actionRoute?: string;
}

export interface ProgressAnalyticsSnapshot {
  range: ResolvedDateRange;
  kpis: PeriodKpiSummary;
  plannedVsActual: PlannedVsActualSummary;
  subjectAnalytics: SubjectAnalyticsItem[];
  weekdayProductivity: WeekdayProductivityItem[];
  studyPeriodDistribution: StudyPeriodDistributionItem[];
  heatmapCells: HeatmapDayCell[];
  goalProgress: GoalProgressSummary;
  insights: ProductivityInsight[];
  comparisonWithPreviousPeriod: PeriodComparisonSummary;
  dailyReport: DailyReportData;
  weeklyReport: WeeklyReportData;
  monthlyReport: MonthlyReportData;
  hasAnyHistoricalData: boolean;
  hasPeriodActivity: boolean;
}
