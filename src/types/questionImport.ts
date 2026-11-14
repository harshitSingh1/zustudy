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
  topicCode?: string;
  questionType?: string;
  questionText?: string;
  questionEn?: string;
  questionHi?: string;
  statementHi?: string;
  language?: string;
  subject?: string;
  topic?: string;
  subtopic?: string;
  exam?: string;
  examCodes?: string | string[];
  examYear?: string | number;
  difficulty?: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  optionAEn?: string;
  optionAHi?: string;
  optionBEn?: string;
  optionBHi?: string;
  optionCEn?: string;
  optionCHi?: string;
  optionDEn?: string;
  optionDHi?: string;
  options?: Array<{ id: string; text: string; textHi?: string; explanation?: string; explanationHi?: string }>;
  correctAnswer?: unknown;
  correctOption?: string;
  explanation?: string;
  explanationEn?: string;
  explanationHi?: string;
  solutionSteps?: string;
  solutionStepsHi?: string;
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
  /** True when the row came from the canonical bilingual topic-code CSV/JSON format */
  isBilingualSchema?: boolean;
  /** Non-4 option count or extra option keys detected in JSON/CSV */
  suppliedOptionCount?: number;
  /** Set if multiple correct options were supplied in a single_correct_mcq row */
  hasMultipleCorrectOptions?: boolean;
  /** Set if an image/diagram/media field was supplied on a text-only subject/topic */
  hasDisallowedMediaField?: boolean;
  /** Set if the raw row explicitly omitted exam_codes in bilingual mode */
  missingExamCodes?: boolean;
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
