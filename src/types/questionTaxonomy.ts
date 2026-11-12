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

export type ApprovedSubjectCode =
  | 'QA'
  | 'VR'
  | 'EN'
  | 'GA'
  | 'PK'
  | 'SM'
  | 'CK'
  | 'GS'
  | 'HI';

export interface BilingualLearnLanguagePayload {
  overview: string;
  core_concepts: string[];
  formulas_or_rules: string[];
  worked_examples: Array<{
    title: string;
    problem: string;
    solution: string;
  }>;
  key_takeaways: string[];
}

export interface StructuredBilingualLearnContent {
  topic_code: string;
  content_version: number;
  en: BilingualLearnLanguagePayload;
  hi: BilingualLearnLanguagePayload;
  status: 'draft' | 'published';
}

export interface BilingualTricksLanguagePayload {
  shortcuts_and_tricks: string[];
  important_points: string[];
  common_mistakes_to_avoid: string[];
  quick_revision_points: string[];
}

export interface StructuredBilingualTricksContent {
  topic_code: string;
  content_version: number;
  en: BilingualTricksLanguagePayload;
  hi: BilingualTricksLanguagePayload;
  status: 'draft' | 'published';
}

export interface TopicBilingualCompleteness {
  topicId: Id;
  topicCode: string;
  hasEnglishLearn: boolean;
  hasHindiLearn: boolean;
  hasEnglishTricks: boolean;
  hasHindiTricks: boolean;
  isFullyBilingual: boolean;
  isPublishReady: boolean;
  missingFields: string[];
}

export interface TaxonomySubjectRecord {
  id: Id;
  /** Permanent 2-letter subject code (e.g., QA, VR, EN, GA, PK, SM, CK) */
  subjectCode?: ApprovedSubjectCode;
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
  /** Permanent, globally unique topic code (e.g., VR-VER-001, QA-ARI-005) */
  topicCode: string;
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
  /** Optional exam stream keys for exam-dependent subjects like Professional Knowledge */
  applicableExamStreams?: string[];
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
  subjectCode?: ApprovedSubjectCode;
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
  topicCode?: string;
  subjectId: Id;
  parentTopicId?: Id | null;
  chapterName?: string;
  chapterNameHi?: string;
  name: string;
  nameHi?: string;
  description?: string;
  applicableExamIds?: Id[];
  applicableExamStreams?: string[];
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
