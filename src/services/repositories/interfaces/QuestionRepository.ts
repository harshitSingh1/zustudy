import type {
  Id,
  QuestionRecord,
  QuestionSearchFilters,
  QuestionStatus,
  QuestionTaxonomySnapshot,
  QuestionUpsertInput,
} from '@/types/domain';

export interface QuestionRepository {
  getPublishedIndex?(): Promise<import('@/services/questionBank/publishedBankIndex').PublishedBankIndex>;
  getAll(): Promise<QuestionRecord[]>;
  getById(questionId: Id): Promise<QuestionRecord | null>;
  saveQuestion(
    input: QuestionUpsertInput,
    taxonomy?: QuestionTaxonomySnapshot,
  ): Promise<QuestionRecord>;
  replaceAll(questions: QuestionRecord[]): Promise<QuestionRecord[]>;
  duplicateQuestion(questionId: Id): Promise<QuestionRecord>;
  transitionStatus(params: {
    questionId: Id;
    nextStatus: QuestionStatus;
    actor?: string;
    reviewerNotes?: string;
    rejectionReason?: string;
    taxonomy?: QuestionTaxonomySnapshot;
  }): Promise<QuestionRecord>;
  bulkTransitionStatus(params: {
    questionIds: Id[];
    nextStatus: QuestionStatus;
    actor?: string;
    reviewerNotes?: string;
    taxonomy?: QuestionTaxonomySnapshot;
  }): Promise<QuestionRecord[]>;
  deleteQuestion(questionId: Id): Promise<void>;
  seedSampleQuestions(params?: {
    initialStatus?: QuestionStatus;
  }): Promise<{
    addedCount: number;
    skippedCount: number;
    questions: QuestionRecord[];
  }>;
  publishAllSampleQuestions(
    taxonomy?: QuestionTaxonomySnapshot,
  ): Promise<QuestionRecord[]>;
  getPublishedForPractice(
    taxonomy: QuestionTaxonomySnapshot,
    filters?: Omit<
      QuestionSearchFilters,
      'status' | 'onlyPublished' | 'includeArchived'
    >,
  ): Promise<QuestionRecord[]>;
  clearAll(): Promise<void>;
}
