import type { Id, IsoDateTime } from '@/types/common';
import type { SubjectCategoryKey, SubjectColorKey } from '@/types/onboarding';

export type CompetitiveExamCategoryKey =
  | 'ssc'
  | 'banking'
  | 'railway'
  | 'state_govt'
  | 'police'
  | 'defence'
  | 'teaching'
  | 'civil_services'
  | 'cuet'
  | 'other';

export type TopicContentPublishStatus =
  | 'draft'
  | 'review'
  | 'published'
  | 'archived';

export interface TopicFormulaItem {
  id: string;
  title: string;
  titleHi?: string;
  expression: string;
  note?: string;
  noteHi?: string;
}

export interface TopicShortcutItem {
  id: string;
  title: string;
  titleHi?: string;
  rule: string;
  ruleHi?: string;
  category?: 'shortcut' | 'trap' | 'rule' | 'fact';
}

export interface TopicSolvedExample {
  id: string;
  question: string;
  questionHi?: string;
  solution: string;
  solutionHi?: string;
}

export interface TopicLearningContent {
  introduction: string;
  introductionHi?: string;
  coreConcepts: string[];
  coreConceptsHi?: string[];
  formulas: TopicFormulaItem[];
  shortcutsAndTricks: TopicShortcutItem[];
  commonMistakes: string[];
  commonMistakesHi?: string[];
  solvedExamples: TopicSolvedExample[];
  importantFacts?: string[];
  importantFactsHi?: string[];
  status: TopicContentPublishStatus;
  version: number;
  authorName?: string;
  updatedAt: IsoDateTime;
}

export interface TaxonomySubjectRecord {
  id: Id;
  slug: string;
  name: string;
  nameHi?: string;
  category: SubjectCategoryKey;
  colorKey: SubjectColorKey;
  iconKey: string;
  description?: string;
  /** Optional mapping to student workspace subject keys (e.g. 'quantitative_aptitude', 'verbal_reasoning') */
  mappedStudentSubjectKeys: string[];
  displayOrder: number;
  isActive: boolean;
  isArchived: boolean;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface TaxonomyTopicRecord {
  id: Id;
  subjectId: Id;
  /** Optional parentTopicId when this entry represents a subtopic */
  parentTopicId: Id | null;
  /** Chapter grouping within the subject syllabus (e.g. 'Arithmetic', 'Algebra') */
  chapterName?: string;
  chapterNameHi?: string;
  slug: string;
  name: string;
  nameHi?: string;
  description?: string;
  applicableExamIds?: Id[];
  difficulty?: 'easy' | 'medium' | 'hard';
  learningContent?: TopicLearningContent;
  displayOrder: number;
  isActive: boolean;
  isArchived: boolean;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface TaxonomyExamRecord {
  id: Id;
  slug: string;
  name: string;
  nameHi?: string;
  category: CompetitiveExamCategoryKey;
  description?: string;
  subjectIds: Id[];
  displayOrder: number;
  isActive: boolean;
  isArchived: boolean;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface TaxonomySubjectUpsertInput {
  id?: Id;
  name: string;
  nameHi?: string;
  category?: SubjectCategoryKey;
  colorKey?: SubjectColorKey;
  iconKey?: string;
  description?: string;
  mappedStudentSubjectKeys?: string[];
  displayOrder?: number;
  isActive?: boolean;
}

export interface TaxonomyTopicUpsertInput {
  id?: Id;
  subjectId: Id;
  parentTopicId?: Id | null;
  chapterName?: string;
  chapterNameHi?: string;
  name: string;
  nameHi?: string;
  description?: string;
  applicableExamIds?: Id[];
  difficulty?: 'easy' | 'medium' | 'hard';
  learningContent?: TopicLearningContent;
  displayOrder?: number;
  isActive?: boolean;
}

export interface TaxonomyExamUpsertInput {
  id?: Id;
  name: string;
  nameHi?: string;
  category: CompetitiveExamCategoryKey;
  description?: string;
  subjectIds?: Id[];
  displayOrder?: number;
  isActive?: boolean;
}

export interface QuestionTaxonomySnapshot {
  subjects: TaxonomySubjectRecord[];
  topics: TaxonomyTopicRecord[];
  exams: TaxonomyExamRecord[];
}
