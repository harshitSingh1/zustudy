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
  | 'other';

export interface TaxonomySubjectRecord {
  id: Id;
  slug: string;
  name: string;
  nameHi?: string;
  category: SubjectCategoryKey;
  colorKey: SubjectColorKey;
  iconKey: string;
  description?: string;
  /** Optional mapping to student workspace subject keys (e.g. 'mathematics', 'reasoning') */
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
  slug: string;
  name: string;
  nameHi?: string;
  description?: string;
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
  name: string;
  nameHi?: string;
  description?: string;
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
