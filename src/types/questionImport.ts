import type { Id, IsoDateTime } from '@/types/common';
import type { QuestionRecord } from '@/types/question';

export type QuestionImportFormat = 'csv' | 'json';

export type QuestionImportMode =
  | 'add_new'
  | 'skip_duplicates'
  | 'update_existing'
  | 'import_as_draft';

export type DuplicateMatchType =
  | 'none'
  | 'exact_id'
  | 'exact_content'
  | 'possible_content';

export interface RawImportQuestionRow {
  rowNumber: number;
  questionId?: string;
  questionType?: string;
  questionText?: string;
  language?: string;
  subject?: string;
  topic?: string;
  subtopic?: string;
  exam?: string;
  examYear?: string | number;
  difficulty?: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  options?: Array<{ id: string; text: string; explanation?: string }>;
  correctAnswer?: unknown;
  explanation?: string;
  solutionSteps?: string;
  latexExpression?: string;
  marks?: string | number;
  negativeMarks?: string | number;
  estimatedSeconds?: string | number;
  tags?: string | string[];
  sourceName?: string;
  sourceUrl?: string;
  licenseType?: string;
  licenseNotes?: string;
  status?: string;
}

export interface ImportBeforeAfterDiff {
  questionId: Id;
  previousStatement: string;
  nextStatement: string;
  previousStatus: string;
  nextStatus: string;
  previousVersion: number;
  nextVersion: number;
  changedFields: string[];
}

export interface ImportPreviewRow {
  rowNumber: number;
  rawId?: string;
  statementPreview: string;
  subjectLabel: string;
  topicLabel: string;
  questionTypeLabel: string;
  parsedQuestion: QuestionRecord | null;
  existingQuestion?: QuestionRecord;
  beforeAfterDiff?: ImportBeforeAfterDiff;
  errors: string[];
  warnings: string[];
  missingTaxonomy: string[];
  duplicateMatchType: DuplicateMatchType;
  duplicateTargetId?: Id;
  duplicateReason?: string;
  needsManualReview: boolean;
  plannedAction: 'insert' | 'update' | 'skip' | 'reject';
}

export interface ImportPreviewSummary {
  batchId: Id;
  fileName: string;
  format: QuestionImportFormat;
  mode: QuestionImportMode;
  forceDraft: boolean;
  skipInvalidRows: boolean;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  exactDuplicateCount: number;
  possibleDuplicateCount: number;
  warningCount: number;
  missingTaxonomyCount: number;
  needsManualReviewCount: number;
  insertCount: number;
  updateCount: number;
  skipCount: number;
  rejectCount: number;
  rows: ImportPreviewRow[];
  fatalParseErrors: string[];
}

export interface QuestionImportBatchRecord {
  id: Id;
  fileName: string;
  format: QuestionImportFormat;
  mode: QuestionImportMode;
  forceDraft: boolean;
  totalDetected: number;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  rejectedCount: number;
  status: 'completed' | 'partial' | 'failed';
  summaryNotes: string;
  errorSummary: string[];
  importedQuestionIds: Id[];
  updatedQuestionIds: Id[];
  contentFingerprint: string;
  createdAt: IsoDateTime;
}

export interface QuestionJsonImportEnvelope {
  schemaVersion: number;
  exportedAt?: IsoDateTime;
  source?: string;
  questions: unknown[];
}
