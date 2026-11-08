import { z } from 'zod';

export const questionImportFormatSchema = z.enum(['csv', 'json']);

export const questionImportModeSchema = z.enum([
  'add_new',
  'skip_duplicates',
  'update_existing',
  'import_as_draft',
]);

export const questionImportBatchRecordSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().min(1),
  format: questionImportFormatSchema,
  mode: questionImportModeSchema,
  forceDraft: z.boolean(),
  totalDetected: z.number().int().min(0),
  importedCount: z.number().int().min(0),
  updatedCount: z.number().int().min(0),
  skippedCount: z.number().int().min(0),
  rejectedCount: z.number().int().min(0),
  status: z.enum(['completed', 'partial', 'failed']),
  summaryNotes: z.string(),
  errorSummary: z.array(z.string()),
  importedQuestionIds: z.array(z.string()),
  updatedQuestionIds: z.array(z.string()),
  contentFingerprint: z.string().min(1),
  createdAt: z.string().min(10),
});

export const questionImportBatchListSchema = z.array(
  questionImportBatchRecordSchema,
);

export const questionJsonImportEnvelopeSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string().optional(),
  source: z.string().optional(),
  questions: z.array(z.unknown()),
});
