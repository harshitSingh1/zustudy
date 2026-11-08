import type {
  ActiveFocusTimerRecord,
  FocusSessionHistoryFilter,
  FocusSessionHistorySummary,
  FocusTimerPreferences,
  RecordedStudySession,
  SaveFocusSessionInput,
  TimetableSessionActualSummary,
  UpdateRecordedSessionInput,
} from '@/types/domain';

export interface FocusSessionRepository {
  getActiveTimer(): Promise<ActiveFocusTimerRecord | null>;
  saveActiveTimer(record: ActiveFocusTimerRecord): Promise<ActiveFocusTimerRecord>;
  clearActiveTimer(): Promise<void>;

  getPreferences(): Promise<FocusTimerPreferences>;
  savePreferences(
    patch: Partial<Omit<FocusTimerPreferences, 'userId' | 'updatedAt'>>,
  ): Promise<FocusTimerPreferences>;

  getRecordedSessions(
    filter?: FocusSessionHistoryFilter,
  ): Promise<RecordedStudySession[]>;
  saveFocusSession(input: SaveFocusSessionInput): Promise<RecordedStudySession>;
  updateRecordedSession(
    input: UpdateRecordedSessionInput,
  ): Promise<RecordedStudySession | null>;
  deleteRecordedSession(sessionId: string): Promise<void>;

  getTimetableSessionActualSummary(
    timetableSessionId: string,
    plannedMinutes: number,
  ): Promise<TimetableSessionActualSummary>;

  computeHistorySummary(
    allSessions: RecordedStudySession[],
    filteredSessions: RecordedStudySession[],
    referenceDate?: Date,
  ): FocusSessionHistorySummary;
}
