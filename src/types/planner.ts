import type { Id, IsoDateTime } from '@/types/common';
import type {
  StudyPeriodKey,
  SubjectColorKey,
  SubjectDifficulty,
  SubjectPriority,
} from '@/types/onboarding';
import type { TopicRecord } from '@/types/subjects';
import type {
  ExpandedTimetableOccurrence,
  SessionGenerationSource,
  TimetableSessionType,
} from '@/types/timetable';

export type PlanningHorizonPreset =
  | 'today'
  | 'tomorrow'
  | 'next_7_days'
  | 'next_14_days'
  | 'one_month'
  | 'custom';

export type RevisionFrequencyPreference = 'low' | 'balanced' | 'high';

export interface PlannerPreferences {
  userId: Id;
  horizonPreset: PlanningHorizonPreset;
  defaultDailyTargetMinutes: number;
  preferredSessionDurationMinutes: number;
  breakDurationMinutes: number;
  minimumGapMinutes: number;
  maxConsecutiveStudyMinutes: number;
  preferredPeriods: StudyPeriodKey[];
  maxSubjectsPerDay: number;
  revisionFrequency: RevisionFrequencyPreference;
  includeNeedsRevisionTopics: boolean;
  autoRefreshGeneratedInPreview: boolean;
  protectManualSessions: boolean;
  excludedSubjectIds: Id[];
  updatedAt: IsoDateTime;
}

export interface SubjectPriorityWeights {
  primaryExamWeight: number;
  secondaryExamWeight: number;
  highPriorityWeight: number;
  mediumPriorityWeight: number;
  lowPriorityWeight: number;
  difficultyHardWeight: number;
  difficultyMediumWeight: number;
  difficultyEasyWeight: number;
  incompleteTopicsWeight: number;
  needsRevisionWeight: number;
  targetDeficitWeight: number;
  examProximityWeight: number;
  recentNeglectWeight: number;
}

export interface SubjectPriorityScoreBreakdown {
  subjectId: Id;
  subjectName: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  totalScore: number;
  examImportanceScore: number;
  priorityLevelScore: number;
  topicStatusScore: number;
  revisionNeedScore: number;
  difficultyScore: number;
  targetDeficitScore: number;
  examProximityScore: number;
  recentDistributionScore: number;
  isPrimaryExamSubject: boolean;
  isSecondaryExamSubject: boolean;
  associatedExamNames: string[];
  incompleteTopicsCount: number;
  needsRevisionTopicsCount: number;
  daysUntilExam?: number;
  periodTargetMinutes: number;
  existingPlannedMinutes: number;
  deficitMinutes: number;
  reasons: string[];
  reasonKeys: string[];
  primaryExplanation: string;
}

export interface AvailableTimeSlot {
  date: string; // YYYY-MM-DD
  startMinutes: number; // 0..1440
  endMinutes: number; // 0..1440
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  isPreferredPeriod: boolean;
  periodKey?: StudyPeriodKey;
}

export interface DailyAvailabilitySummary {
  date: string; // YYYY-MM-DD
  isoDay: number; // 1..7
  isAvailableDay: boolean;
  wakeWindowMinutes: number;
  fixedCommitmentMinutes: number;
  protectedSessionMinutes: number;
  replaceableGeneratedMinutes: number;
  freeStudyMinutes: number;
  dailyTargetMinutes: number;
  freeSlots: AvailableTimeSlot[];
}

export interface PlanningRequest {
  horizonPreset: PlanningHorizonPreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  includedSubjectIds: Id[];
  includeRevisionSessions: boolean;
  includeNeedsRevisionTopics: boolean;
  dailyStudyTargetMinutes: number;
  preferredSessionDurationMinutes: number;
  breakDurationMinutes: number;
  minimumGapMinutes: number;
  maxConsecutiveStudyMinutes: number;
  preferredPeriods: StudyPeriodKey[];
  maxSubjectsPerDay: number;
  revisionFrequency: RevisionFrequencyPreference;
  replaceExistingGenerated: boolean;
  protectManualSessions: boolean;
}

export interface ProposedStudySession {
  id: Id;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  plannedMinutes: number;
  breakAfterMinutes: number;
  title: string;
  subjectId: Id;
  subjectName: string;
  iconKey: string;
  colorKey: SubjectColorKey;
  topicId?: Id;
  topicTitle?: string;
  sessionType: TimetableSessionType;
  priority: SubjectPriority;
  generationSource: SessionGenerationSource;
  generationBatchId: string;
  explanation: string;
  reasons: string[];
  reasonKeys: string[];
  isPreferredSlot: boolean;
  isLocked: boolean;
  selected: boolean;
  recoveredFromSessionId?: Id;
  recoveredFromDate?: string;
}

export interface SubjectAllocationSummary {
  subjectId: Id;
  subjectName: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  targetMinutesInPeriod: number;
  existingKeptMinutes: number;
  proposedNewMinutes: number;
  totalAllocatedMinutes: number;
  sessionsCount: number;
  topicsCovered: string[];
  priorityScore: number;
  explanation: string;
}

export type PlannerWarningKind =
  | 'insufficient_time'
  | 'no_subjects'
  | 'unavailable_days'
  | 'unallocated_target'
  | 'subject_under_target'
  | 'outside_preferred_period'
  | 'high_workload';

export interface PlannerWarningItem {
  id: string;
  kind: PlannerWarningKind;
  severity: 'info' | 'warning';
  message: string;
  subjectId?: Id;
  subjectName?: string;
  date?: string;
  missingMinutes?: number;
}

export interface ProposedSchedulePlan {
  batchId: string;
  createdAt: IsoDateTime;
  startDate: string;
  endDate: string;
  request: PlanningRequest;
  proposedSessions: ProposedStudySession[];
  keptExistingOccurrences: ExpandedTimetableOccurrence[];
  replacedGeneratedOccurrences: ExpandedTimetableOccurrence[];
  dailyAvailability: DailyAvailabilitySummary[];
  subjectAllocations: SubjectAllocationSummary[];
  priorityBreakdowns: SubjectPriorityScoreBreakdown[];
  totalAvailableMinutes: number;
  totalTargetMinutes: number;
  totalExistingKeptMinutes: number;
  totalProposedNewMinutes: number;
  totalPlannedMinutesAfterSave: number;
  unallocatedTargetMinutes: number;
  isInsufficientTime?: boolean;
  profileAvailabilityChanged?: boolean;
  warnings: PlannerWarningItem[];
}

export type ScheduleOptimizationIssueKind =
  | 'unbalanced_subjects'
  | 'insufficient_subject_time'
  | 'outside_preferred_period'
  | 'fragmented_schedule'
  | 'excessive_consecutive'
  | 'unnecessary_gap'
  | 'schedule_conflict'
  | 'exceeds_daily_limit'
  | 'missing_revision'
  | 'urgent_exam_neglected';

export interface ScheduleOptimizationIssue {
  id: string;
  kind: ScheduleOptimizationIssueKind;
  severity: 'info' | 'warning';
  title: string;
  description: string;
  date?: string;
  subjectId?: Id;
  subjectName?: string;
}

export type OptimizationChangeType =
  | 'move_session'
  | 'split_session'
  | 'combine_sessions'
  | 'add_session'
  | 'redistribute_session';

export interface ProposedOptimizationChange {
  id: string;
  changeType: OptimizationChangeType;
  selected: boolean;
  date: string;
  subjectId: Id;
  subjectName: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  topicId?: Id;
  topicTitle?: string;
  originalOccurrence?: ExpandedTimetableOccurrence;
  secondaryOriginalOccurrence?: ExpandedTimetableOccurrence;
  proposedSessions: ProposedStudySession[];
  beforeSummary: string;
  afterSummary: string;
  reason: string;
}

export interface ScheduleOptimizationResult {
  batchId: string;
  createdAt: IsoDateTime;
  startDate: string;
  endDate: string;
  issuesDetected: ScheduleOptimizationIssue[];
  proposedChanges: ProposedOptimizationChange[];
  beforeOccurrences: ExpandedTimetableOccurrence[];
  afterPreviewOccurrences: ExpandedTimetableOccurrence[];
  preservedManualCount: number;
  preservedCompletedCount: number;
  preservedLockedCount: number;
}

export interface MissedSessionCandidate {
  occurrence: ExpandedTimetableOccurrence;
  subjectId: Id;
  subjectName: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  topicId?: Id;
  topicTitle?: string;
  originalDate: string;
  originalStartTime: string;
  originalEndTime: string;
  plannedMinutes: number;
  priority: SubjectPriority;
  daysOverdue: number;
  examNames: string[];
  isAlreadyRecovered: boolean;
  isDismissed: boolean;
}

export type RecoveryStrategy =
  | 'next_available'
  | 'preferred_period'
  | 'selected_date'
  | 'tomorrow'
  | 'next_week'
  | 'split_sessions';

export interface RecoverySessionProposal {
  id: string;
  missedCandidate: MissedSessionCandidate;
  strategy: RecoveryStrategy;
  selected: boolean;
  proposedSessions: ProposedStudySession[];
  explanation: string;
}

export interface MissedSessionRecoveryOverview {
  overdueCandidates: MissedSessionCandidate[];
  actionableCandidates: MissedSessionCandidate[];
  totalOverdueCount: number;
  totalOutstandingMinutes: number;
  highPriorityOverdueCount: number;
  upcomingRecoveryOccurrences: ExpandedTimetableOccurrence[];
  completedRecoveryCount: number;
  totalRecoveryScheduledCount: number;
  recoveryCompletionRate: number;
}

export interface SubjectWorkspacePlannerInsight {
  subjectId: Id;
  recommendedNextTopic: TopicRecord | null;
  revisionTopics: TopicRecord[];
  suggestedSessionMinutes: number;
  upcomingGeneratedSessions: ExpandedTimetableOccurrence[];
  isIncludedInNextPlan: boolean;
  dailyTargetMinutes: number;
  plannedMinutesToday: number;
  isBehindDailyTarget: boolean;
  dailyDeficitMinutes: number;
  weeklyTargetMinutes: number;
  plannedMinutesThisWeek: number;
  isBehindWeeklyTarget: boolean;
  weeklyDeficitMinutes: number;
  recommendationExplanation: string;
}
