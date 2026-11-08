import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
  TimetablePeriodSummary,
  TimetableSessionBlock,
  TimetableSessionStatus,
  TimetableSessionUpsertInput,
} from '@/types/domain';

export interface TimetableRepository {
  getMasterBlocks(userId?: string): Promise<TimetableSessionBlock[]>;
  saveMasterBlocks(
    blocks: TimetableSessionBlock[],
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;
  getOccurrencesForRange(
    startDateKey: string,
    endDateKey: string,
    userId?: string,
  ): Promise<ExpandedTimetableOccurrence[]>;
  getOccurrencesForSubject(
    subjectId: string,
    startDateKey: string,
    endDateKey: string,
    userId?: string,
  ): Promise<ExpandedTimetableOccurrence[]>;
  createSession(
    input: TimetableSessionUpsertInput,
    userId?: string,
  ): Promise<TimetableSessionBlock>;
  updateSessionOccurrence(
    target: ExpandedTimetableOccurrence,
    changes: Partial<TimetableSessionBlock>,
    scope: RecurrenceModificationScope,
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;
  deleteSessionOccurrence(
    target: ExpandedTimetableOccurrence,
    scope: RecurrenceModificationScope,
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;
  duplicateSessionOccurrence(
    target: ExpandedTimetableOccurrence,
    targetDate?: string,
    userId?: string,
  ): Promise<TimetableSessionBlock>;
  updateOccurrenceStatus(
    target: ExpandedTimetableOccurrence,
    status: TimetableSessionStatus,
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;
  computePeriodSummary(
    occurrences: ExpandedTimetableOccurrence[],
    startDate: string,
    endDate: string,
  ): TimetablePeriodSummary;
}
