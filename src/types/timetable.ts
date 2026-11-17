import type { DataSource, Id, IsoDateTime } from '@/types/common';
import type { SubjectColorKey, SubjectPriority } from '@/types/onboarding';

export type TimetableViewMode = 'day' | 'week' | 'month';

export type TimetableSessionStatus =
  | 'planned'
  | 'in_progress'
  | 'completed'
  | 'missed'
  | 'skipped';

export type TimetableSessionType =
  | 'study'
  | 'revision'
  | 'practice'
  | 'mock_test'
  | 'college_work'
  | 'other';

export type RecurrenceFrequency =
  | 'none'
  | 'daily'
  | 'weekdays'
  | 'weekly'
  | 'custom_weekdays'
  | 'monthly';

export type RecurrenceEndType = 'never' | 'until_date' | 'after_occurrences';

export type RecurrenceModificationScope = 'single' | 'future' | 'all';

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval: number; // default 1
  daysOfWeek?: number[]; // 1 = Monday .. 7 = Sunday
  endType?: RecurrenceEndType;
  untilDate?: string; // YYYY-MM-DD
  maxOccurrences?: number;
}

export type SessionGenerationSource =
  | 'manual'
  | 'generated'
  | 'optimized'
  | 'recovered';

export interface TimetableOccurrenceOverride {
  originalDate: string; // YYYY-MM-DD in the master series
  targetDate?: string; // YYYY-MM-DD if moved to a different date
  title?: string;
  subjectId?: Id;
  subjectName?: string;
  iconKey?: string;
  colorKey?: SubjectColorKey;
  topicId?: Id;
  topicTitle?: string;
  description?: string;
  notes?: string;
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  plannedMinutes?: number;
  breakMinutes?: number;
  priority?: SubjectPriority;
  sessionType?: TimetableSessionType;
  tags?: string[];
  status?: TimetableSessionStatus;
  generationSource?: SessionGenerationSource;
  generationBatchId?: string;
  explanation?: string;
  reasonKeys?: string[];
  isLocked?: boolean;
  recoveredFromSessionId?: Id;
  recoveredFromDate?: string;
  recoveryResolvedBySessionId?: Id;
  recoveryDismissed?: boolean;
  manualCompletionCreditMinutes?: number;
  completedAt?: IsoDateTime;
  updatedAt?: IsoDateTime;
}

export interface TimetableSessionBlock {
  id: Id;
  userId: Id;
  date: string; // YYYY-MM-DD in local time (anchor date for recurring series)
  title?: string;
  subjectId: Id;
  subjectName: string;
  iconKey: string;
  colorKey: SubjectColorKey;
  topicId?: Id;
  topicTitle?: string;
  description?: string;
  notes?: string;
  startTime: string; // HH:mm (24h)
  endTime: string; // HH:mm (24h)
  plannedMinutes: number; // integer minutes
  breakMinutes?: number;
  priority?: SubjectPriority;
  sessionType?: TimetableSessionType;
  tags?: string[];
  status: TimetableSessionStatus;
  recurrence?: RecurrenceRule;
  excludedDates?: string[]; // YYYY-MM-DD dates skipped/deleted from series
  overrides?: Record<string, TimetableOccurrenceOverride>; // keyed by originalDate YYYY-MM-DD
  seriesId?: Id;
  occurrenceDate?: string; // YYYY-MM-DD when materialized
  isRecurringOccurrence?: boolean;
  occurrenceIndex?: number;
  generationSource?: SessionGenerationSource;
  generationBatchId?: string;
  explanation?: string;
  reasonKeys?: string[];
  isLocked?: boolean;
  recoveredFromSessionId?: Id;
  recoveredFromDate?: string;
  recoveryResolvedBySessionId?: Id;
  recoveryDismissed?: boolean;
  manualCompletionCreditMinutes?: number;
  completedAt?: IsoDateTime;
  timezone?: string;
  source: DataSource;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface ExpandedTimetableOccurrence extends TimetableSessionBlock {
  masterBlockId: Id;
  occurrenceDate: string; // YYYY-MM-DD
  originalOccurrenceDate: string; // YYYY-MM-DD before any single-occurrence move
  isRecurring: boolean;
  occurrenceIndex: number;
  columnIndex?: number;
  totalColumns?: number;
}

export type ScheduleConflictSeverity = 'hard' | 'soft';

export type ScheduleConflictKind =
  | 'session_overlap'
  | 'fixed_commitment'
  | 'unavailable_day'
  | 'outside_wake_sleep'
  | 'outside_preferred_period'
  | 'exceeds_daily_target';

export interface ScheduleConflictItem {
  id: string;
  severity: ScheduleConflictSeverity;
  kind: ScheduleConflictKind;
  conflictingId?: string;
  conflictingTitle?: string;
  timeRangeLabel?: string;
  overlapMinutes?: number;
  excessMinutes?: number;
}

export interface TimetableSessionUpsertInput {
  id?: Id;
  title: string;
  date: string; // YYYY-MM-DD
  subjectId: Id;
  subjectName?: string;
  iconKey?: string;
  colorKey?: SubjectColorKey;
  topicId?: Id;
  topicTitle?: string;
  description?: string;
  notes?: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  breakMinutes?: number;
  priority?: SubjectPriority;
  sessionType?: TimetableSessionType;
  tags?: string[];
  status?: TimetableSessionStatus;
  recurrence?: RecurrenceRule;
  generationSource?: SessionGenerationSource;
  generationBatchId?: string;
  explanation?: string;
  reasonKeys?: string[];
  isLocked?: boolean;
  recoveredFromSessionId?: Id;
  recoveredFromDate?: string;
}

export interface TimetableSubjectSummaryItem {
  subjectId: Id;
  subjectName: string;
  colorKey: SubjectColorKey;
  iconKey: string;
  plannedMinutes: number;
  sessionsCount: number;
  completedCount: number;
}

export interface TimetablePeriodSummary {
  startDate: string;
  endDate: string;
  totalPlannedMinutes: number;
  totalSessionsCount: number;
  completedCount: number;
  pendingCount: number;
  skippedCount: number;
  missedCount: number;
  bySubject: TimetableSubjectSummaryItem[];
}
