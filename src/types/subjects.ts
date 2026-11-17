import type { DataSource, Id, IsoDateTime } from '@/types/common';
import type { RecordedStudySession } from '@/types/dashboard';
import type {
  SubjectCategoryKey,
  SubjectColorKey,
  SubjectDifficulty,
  SubjectPriority,
} from '@/types/onboarding';
import type { SubjectTargetSource } from '@/types/studyTracking';

export type TopicStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'needs_revision';

export interface SubjectRecord {
  id: Id;
  userId: Id;
  subjectKey: string;
  name: string;
  description?: string;
  category: SubjectCategoryKey;
  iconKey: string;
  colorKey: SubjectColorKey;
  colorHex?: string;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  dailyTargetMinutes: number;
  targetSource?: SubjectTargetSource;
  examIds: Id[];
  targetCompletionDate?: string; // YYYY-MM-DD
  syllabusWeightage?: number | string;
  targetTopicCount?: number;
  completedTopicCount?: number;
  isActive: boolean;
  isCustom: boolean;
  displayOrder: number;
  source: DataSource;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface TopicRecord {
  id: Id;
  userId: Id;
  subjectId: Id;
  /** Internal globally unique topic code (never displayed in student-facing UI) */
  topicCode?: string;
  name: string;
  nameHi?: string;
  chapterName?: string;
  chapterNameHi?: string;
  description?: string;
  notes?: string;
  status: TopicStatus;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  estimatedMinutes: number;
  targetCompletionDate?: string; // YYYY-MM-DD
  completedAt?: IsoDateTime;
  order: number;
  /** Marks historical records that belong to retired/deprecated standalone topics so they are hidden from the active student catalogue without losing history */
  isDeprecatedHistorical?: boolean;
  source: DataSource;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface TopicProgressSummary {
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  notStartedTopics: number;
  needsRevisionTopics: number;
  completionPercentage: number;
  totalEstimatedMinutes: number;
}

export interface SubjectWithMetrics {
  subject: SubjectRecord;
  topics: TopicRecord[];
  topicProgress: TopicProgressSummary;
  plannedMinutesToday: number;
  timerMinutesToday: number;
  engagementMinutesToday?: number;
  manualMinutesToday: number;
  manualCompletionCreditMinutesToday?: number;
  measuredMinutesToday?: number;
  actualMinutesToday: number;
  totalTimerMinutes: number;
  totalManualMinutes: number;
  totalActualMinutes: number;
  dailyCompletionPercentage: number;
  storyProgressPercentage: number;
  syllabusCorrectQuestions?: number;
  syllabusTotalQuestions?: number;
  targetSource?: SubjectTargetSource;
  hasRecordedActivity: boolean;
  recentSessions: RecordedStudySession[];
}

export interface SubjectUpsertInput {
  id?: Id;
  subjectKey?: string;
  name: string;
  description?: string;
  category: SubjectCategoryKey;
  iconKey: string;
  colorKey: SubjectColorKey;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  dailyTargetMinutes?: number;
  examIds?: Id[];
  targetCompletionDate?: string;
  isActive?: boolean;
  isCustom?: boolean;
}

export interface SubjectDeletionImpact {
  subjectId: Id;
  subjectName: string;
  scheduledBlocksCount: number;
  recordedSessionsCount: number;
  topicsCount: number;
  hasStudyHistory: boolean;
}

export interface SubjectMigrationResult {
  migratedCount: number;
  mergedSubjectIds: Record<string, string>;
  subjects: SubjectRecord[];
}

export interface TopicUpsertInput {
  id?: Id;
  subjectId: Id;
  topicCode?: string;
  name: string;
  nameHi?: string;
  chapterName?: string;
  chapterNameHi?: string;
  description?: string;
  notes?: string;
  status?: TopicStatus;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  estimatedMinutes: number;
  targetCompletionDate?: string;
}
