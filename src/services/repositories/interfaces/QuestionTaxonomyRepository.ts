import type {
  Id,
  QuestionTaxonomySnapshot,
  TaxonomyExamRecord,
  TaxonomyExamUpsertInput,
  TaxonomySubjectRecord,
  TaxonomySubjectUpsertInput,
  TaxonomyTopicRecord,
  TaxonomyTopicUpsertInput,
} from '@/types/domain';

export interface QuestionTaxonomyRepository {
  getSnapshot(): Promise<QuestionTaxonomySnapshot>;
  upsertSubject(input: TaxonomySubjectUpsertInput): Promise<TaxonomySubjectRecord>;
  toggleSubjectActive(subjectId: Id, isActive: boolean): Promise<TaxonomySubjectRecord>;
  archiveSubject(subjectId: Id, isArchived?: boolean): Promise<TaxonomySubjectRecord>;
  deleteSubject(subjectId: Id, referencedSubjectIds: Set<Id>): Promise<void>;
  reorderSubject(subjectId: Id, direction: 'up' | 'down'): Promise<TaxonomySubjectRecord[]>;

  upsertTopic(input: TaxonomyTopicUpsertInput): Promise<TaxonomyTopicRecord>;
  toggleTopicActive(topicId: Id, isActive: boolean): Promise<TaxonomyTopicRecord>;
  archiveTopic(topicId: Id, isArchived?: boolean): Promise<TaxonomyTopicRecord>;
  deleteTopic(topicId: Id, referencedTopicIds: Set<Id>): Promise<void>;
  reorderTopic(topicId: Id, direction: 'up' | 'down'): Promise<TaxonomyTopicRecord[]>;

  upsertExam(input: TaxonomyExamUpsertInput): Promise<TaxonomyExamRecord>;
  toggleExamActive(examId: Id, isActive: boolean): Promise<TaxonomyExamRecord>;
  archiveExam(examId: Id, isArchived?: boolean): Promise<TaxonomyExamRecord>;
  deleteExam(examId: Id, referencedExamIds: Set<Id>): Promise<void>;

  resetToStarterTaxonomy(): Promise<QuestionTaxonomySnapshot>;
}
