import type { DataSource, Id, IsoDateTime } from '@/types/common';

export type SubjectTargetSource = 'provisional' | 'planner' | 'manual_override';

export type StudyActivitySource =
  | 'focus_mode'
  | 'subject_engagement'
  | 'practice'
  | 'revision'
  | 'manual_plan_completion'
  | 'manual_log';

export interface StudyActivityRecord {
  id: Id;
  userId: Id;
  subjectId?: Id;
  topicId?: Id;
  timetableBlockId?: Id;
  sourceType: StudyActivitySource;
  localDate: string; // YYYY-MM-DD in student's configured local timezone
  startedAt: IsoDateTime;
  endedAt: IsoDateTime;
  durationMs: number; // integer milliseconds
  activeSeconds: number; // integer seconds
  idempotencyKey: string;
  tabId?: string;
  metadata?: Record<string, unknown>;
  source: DataSource;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface DailySubjectTarget {
  id: Id;
  userId: Id;
  localDate: string; // YYYY-MM-DD
  subjectId: Id;
  targetMinutes: number;
  targetSource: SubjectTargetSource;
  planBatchId?: string;
  source: DataSource;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export type SubjectTargetCompletionStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed';

export interface DailyGoalSubjectSnapshot {
  subjectId: Id;
  targetMinutes: number;
  targetSource: SubjectTargetSource;
  plannedMinutes: number;
  focusMinutes: number;
  engagementMinutes: number;
  practiceMinutes: number;
  revisionMinutes: number;
  trackedStudyMinutes: number;
  manualLogMinutes: number;
  manualCompletionCreditMinutes: number;
  measuredStudyMinutes: number;
  rawTotalMinutes: number;
  creditedProgressMinutes: number;
  remainingMinutes: number;
  completionPercentage: number;
  completionStatus: SubjectTargetCompletionStatus;
}

export interface DailyGoalSnapshot {
  date: string; // YYYY-MM-DD
  timezone: string;
  canonicalDailyGoalMinutes: number;
  dailyAvailableMinMinutes: number;
  dailyAvailableMaxMinutes: number;
  allocatedTotalMinutes: number;
  plannedStudyMinutes: number;
  hasActiveStudyPlan: boolean;
  planBatchId?: string;
  /** Focus Mode active study minutes (strictly excluding breaks & pauses) */
  timerStudyMinutes: number;
  /** Automatic active subject/practice/revision engagement minutes */
  engagementMinutes: number;
  /** Manual Study Session logs (RecordedStudySession with recordingMethod='manual') */
  manualStudyMinutes: number;
  /** Manual completion credit from marking planned timetable/planner sessions complete */
  manualCompletionCreditMinutes: number;
  /** Total deduplicated measured active study (Focus Mode + engagement + manual log), excluding manual completion credit */
  measuredStudyMinutes: number;
  /** Unclipped total actual study + manual completion credit */
  actualStudyMinutes: number;
  /** Credited daily progress capped cleanly at canonical daily goal for completion ratio */
  creditedGoalMinutes: number;
  remainingTargetMinutes: number;
  completionPercentage: number;
  completedSessionsCount: number;
  pendingSessionsCount: number;
  bySubject: Record<Id, DailyGoalSubjectSnapshot>;
}

export interface ProfileAvailabilityChangeState {
  hasSavedPlan: boolean;
  hasDivergence: boolean;
  profileDailyGoalMinutes: number;
  plannedDailyMinutesToday: number;
  plannerPreferenceTargetMinutes: number;
  missingSubjectIds: Id[];
  extraSubjectIds: Id[];
}

export interface TimeIntervalMs {
  startMs: number;
  endMs: number;
  subjectId?: Id;
  sourceType: StudyActivitySource;
  localDate?: string;
}
