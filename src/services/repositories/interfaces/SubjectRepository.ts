import type {
  StudentSubject,
  SubjectDeletionImpact,
  SubjectMigrationResult,
  SubjectRecord,
  SubjectUpsertInput,
  SubjectWithMetrics,
  TopicProgressSummary,
  TopicRecord,
  TopicStatus,
  TopicUpsertInput,
} from '@/types/domain';

export interface SubjectRepository {
  getSubjects(userId: string): Promise<SubjectRecord[]>;
  getSubjectById(subjectId: string, userId?: string): Promise<SubjectRecord | null>;
  saveSubject(input: SubjectUpsertInput, userId?: string): Promise<SubjectRecord>;
  deleteSubject(subjectId: string, userId?: string): Promise<void>;
  getSubjectDeletionImpact(
    subjectId: string,
    userId?: string,
  ): Promise<SubjectDeletionImpact>;
  migrateLegacySubjects(
    userId?: string,
    options?: { ensureAllCoreSubjects?: boolean },
  ): Promise<SubjectMigrationResult>;

  getTopicsBySubject(subjectId: string): Promise<TopicRecord[]>;
  saveTopic(input: TopicUpsertInput, userId?: string): Promise<TopicRecord>;
  deleteTopic(topicId: string): Promise<void>;
  reorderTopics(subjectId: string, orderedTopicIds: string[]): Promise<TopicRecord[]>;
  updateTopicStatus(topicId: string, status: TopicStatus): Promise<TopicRecord | null>;

  syncFromOnboardingSubjects(
    userId: string,
    onboardingSubjects: StudentSubject[],
    defaultDailyTargetMinutes?: number,
  ): Promise<SubjectRecord[]>;

  activateCuratedSubject(
    optionIdOrKey: string,
    userId?: string,
    examIds?: string[],
  ): Promise<SubjectRecord>;

  getSubjectsWithMetrics(
    userId: string,
    referenceDate?: Date,
  ): Promise<SubjectWithMetrics[]>;

  getSubjectWithMetricsById(
    subjectId: string,
    userId?: string,
    referenceDate?: Date,
  ): Promise<SubjectWithMetrics | null>;

  computeTopicProgress(topics: TopicRecord[]): TopicProgressSummary;
}
