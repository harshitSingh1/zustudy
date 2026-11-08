import type { Id, IsoDateTime, Language } from '@/types/common';

export type QuestionType =
  | 'single_choice'
  | 'multiple_select'
  | 'true_false'
  | 'numerical'
  | 'fill_blank'
  | 'short_answer';

export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export type QuestionStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'archived';

export type QuestionLicenseType =
  | 'original_zustudy'
  | 'public_domain'
  | 'cc_by'
  | 'cc_by_sa'
  | 'licensed_partner'
  | 'internal_sample';

export type QuestionSourceType =
  | 'original'
  | 'sample'
  | 'csv_import'
  | 'json_import'
  | 'partner_feed';

export interface QuestionOption {
  /** Stable option identifier (e.g., 'opt_a', 'opt_b', or custom UUID) */
  id: string;
  text: string;
  explanation?: string;
  mediaUrl?: string;
}

export type StructuredQuestionAnswer =
  | {
      kind: 'single_choice';
      correctOptionId: string;
    }
  | {
      kind: 'multiple_select';
      correctOptionIds: string[];
    }
  | {
      kind: 'true_false';
      correctBoolean: boolean;
    }
  | {
      kind: 'numerical';
      value: number;
      tolerance?: number;
      unit?: string;
    }
  | {
      kind: 'fill_blank';
      acceptedAnswers: string[];
      caseSensitive?: boolean;
    }
  | {
      kind: 'short_answer';
      expectedAnswerGuide: string;
      keyPoints?: string[];
      requiresManualReview: boolean;
    };

export interface QuestionSourceMetadata {
  sourceType: QuestionSourceType;
  sourceName: string;
  sourceUrl?: string;
  licenseType: QuestionLicenseType;
  licenseNotes?: string;
  isSampleData: boolean;
  redistributable: boolean;
  importBatchId?: string;
}

export interface QuestionReviewMetadata {
  submittedAt?: IsoDateTime;
  submittedBy?: string;
  reviewedAt?: IsoDateTime;
  reviewedBy?: string;
  reviewerNotes?: string;
  rejectionReason?: string;
  approvedAt?: IsoDateTime;
  publishedAt?: IsoDateTime;
}

export interface QuestionVersionEntry {
  version: number;
  timestamp: IsoDateTime;
  actor: string;
  summary: string;
  status: QuestionStatus;
  previousStatement?: string;
}

export interface QuestionRecord {
  id: Id;
  type: QuestionType;
  statement: string;
  language: Language;
  options: QuestionOption[];
  answer: StructuredQuestionAnswer;
  explanation: string;
  solutionSteps?: string;
  latexExpression?: string;
  mediaUrl?: string;
  mediaAlt?: string;
  subjectId: Id;
  topicId: Id;
  subtopicId?: Id | null;
  examCategoryIds: Id[];
  examName?: string;
  examYear?: number | null;
  difficulty: QuestionDifficulty;
  marks: number;
  negativeMarks: number;
  estimatedSeconds: number;
  tags: string[];
  source: QuestionSourceMetadata;
  review: QuestionReviewMetadata;
  status: QuestionStatus;
  version: number;
  versionHistory: QuestionVersionEntry[];
  authorName: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface QuestionUpsertInput {
  id?: Id;
  type: QuestionType;
  statement: string;
  language: Language;
  options?: QuestionOption[];
  answer: StructuredQuestionAnswer;
  explanation: string;
  solutionSteps?: string;
  latexExpression?: string;
  mediaUrl?: string;
  mediaAlt?: string;
  subjectId: Id;
  topicId: Id;
  subtopicId?: Id | null;
  examCategoryIds?: Id[];
  examName?: string;
  examYear?: number | null;
  difficulty: QuestionDifficulty;
  marks: number;
  negativeMarks: number;
  estimatedSeconds: number;
  tags?: string[];
  source?: Partial<QuestionSourceMetadata>;
  status?: QuestionStatus;
  authorName?: string;
  reviewerNotes?: string;
}

export type QuestionSortField =
  | 'updatedAt'
  | 'createdAt'
  | 'difficulty'
  | 'marks';

export type SortDirection = 'asc' | 'desc';

export interface QuestionSearchFilters {
  query?: string;
  subjectId?: Id | 'all';
  topicId?: Id | 'all';
  subtopicId?: Id | 'all';
  examId?: Id | 'all';
  difficulty?: QuestionDifficulty | 'all';
  type?: QuestionType | 'all';
  language?: Language | 'all';
  status?: QuestionStatus | 'all';
  tag?: string;
  sourceType?: QuestionSourceType | 'all';
  onlyPublished?: boolean;
  includeArchived?: boolean;
  sortBy?: QuestionSortField;
  sortDirection?: SortDirection;
}

export interface QuestionBankAnalyticsSummary {
  totalQuestions: number;
  publishedCount: number;
  draftCount: number;
  pendingReviewCount: number;
  approvedCount: number;
  rejectedCount: number;
  archivedCount: number;
  sampleQuestionsCount: number;
  bySubject: Array<{
    subjectId: Id;
    subjectName: string;
    total: number;
    published: number;
    draft: number;
  }>;
  byExam: Array<{
    examId: Id;
    examName: string;
    total: number;
    published: number;
  }>;
  byDifficulty: Record<QuestionDifficulty, number>;
  byType: Record<QuestionType, number>;
  byLanguage: Record<Language, number>;
}
