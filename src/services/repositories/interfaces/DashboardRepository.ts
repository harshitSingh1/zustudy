import type { Id } from '@/types/common';
import type {
  DashboardSnapshot,
  RecordedStudySession,
  StudentOnboardingProfile,
  TimetableSessionBlock,
} from '@/types/domain';

export interface DashboardRepository {
  getTimetableBlocks(userId: Id): Promise<TimetableSessionBlock[]>;
  getTimetableBlocksForDate(userId: Id, date: string): Promise<TimetableSessionBlock[]>;
  saveTimetableBlocks(userId: Id, blocks: TimetableSessionBlock[]): Promise<TimetableSessionBlock[]>;
  getRecordedSessions(userId: Id): Promise<RecordedStudySession[]>;
  saveRecordedSessions(userId: Id, sessions: RecordedStudySession[]): Promise<RecordedStudySession[]>;
  getDashboardSnapshot(
    userId: Id,
    profile: StudentOnboardingProfile,
    referenceDate?: Date,
  ): Promise<DashboardSnapshot>;
}
