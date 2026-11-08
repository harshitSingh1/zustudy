import { z } from 'zod';
import {
  questionDifficultySchema,
  questionTypeSchema,
} from '@/lib/validation/question';
import {
  evaluationOutcomeStatusSchema,
  quizQuestionSnapshotSchema,
  studentQuestionResponseValueSchema,
} from '@/lib/validation/practice';

export const revisionReviewOutcomeSchema = z.enum([
  'did_not_remember',
  'remembered_with_difficulty',
  'remembered_easily',
]);

export const revisionScheduleStatusSchema = z.enum([
  'due',
  'upcoming',
  'mastered',
  'snoozed',
  'archived',
]);

export const mistakeCaptureSourceSchema = z.enum([
  'auto_incorrect',
  'manual_mistake',
  'manual_from_saved',
]);

export const mistakeAttemptOccurrenceSchema = z.object({
  attemptId: z.string().min(1),
  attemptTitle: z.string().min(1),
  occurredAt: z.string().min(1),
  submittedAnswer: studentQuestionResponseValueSchema.nullable(),
  formattedSubmittedAnswer: z.string(),
  evaluationStatus: evaluationOutcomeStatusSchema,
});

export const mistakeNotebookEntrySchema = z.object({
  id: z.string().min(1),
  sourceQuestionId: z.string().min(1),
  questionSnapshot: quizQuestionSnapshotSchema,
  sourceAttemptId: z.string().nullable(),
  sourceAttemptItemId: z.string().nullable(),
  studentSubjectId: z.string().nullable(),
  globalSubjectId: z.string().min(1),
  topicId: z.string().min(1),
  subtopicId: z.string().nullable(),
  examIds: z.array(z.string()),
  difficulty: questionDifficultySchema,
  questionType: questionTypeSchema,
  captureSource: mistakeCaptureSourceSchema,
  firstMistakenAt: z.string().min(1),
  lastMistakenAt: z.string().min(1),
  mistakeCount: z.number().int().nonnegative(),
  lastAttemptedAt: z.string().min(1),
  lastSubmittedAnswer: studentQuestionResponseValueSchema.nullable(),
  formattedLastSubmittedAnswer: z.string(),
  latestEvaluationStatus: evaluationOutcomeStatusSchema,
  mistakeHistory: z.array(mistakeAttemptOccurrenceSchema),
  personalNote: z.string(),
  isBookmarked: z.boolean(),
  scheduleId: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  archivedAt: z.string().nullable(),
});

export const mistakeNotebookEntryListSchema = z.array(mistakeNotebookEntrySchema);

export const savedQuestionEntrySchema = z.object({
  id: z.string().min(1),
  sourceQuestionId: z.string().min(1),
  questionSnapshot: quizQuestionSnapshotSchema,
  sourceAttemptId: z.string().nullable(),
  studentSubjectId: z.string().nullable(),
  globalSubjectId: z.string().min(1),
  topicId: z.string().min(1),
  subtopicId: z.string().nullable(),
  examIds: z.array(z.string()),
  savedAt: z.string().min(1),
  personalNote: z.string(),
  tags: z.array(z.string()),
  linkedNotebookEntryId: z.string().nullable(),
  linkedScheduleId: z.string().nullable(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  archivedAt: z.string().nullable(),
});

export const savedQuestionEntryListSchema = z.array(savedQuestionEntrySchema);

export const revisionReviewHistoryEventSchema = z.object({
  id: z.string().min(1),
  scheduleId: z.string().min(1),
  notebookEntryId: z.string().min(1),
  sourceQuestionId: z.string().min(1),
  reviewedAt: z.string().min(1),
  localDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  outcome: revisionReviewOutcomeSchema,
  previousIntervalIndex: z.number().int().nonnegative(),
  newIntervalIndex: z.number().int().nonnegative(),
  previousIntervalDays: z.number().int().positive(),
  newIntervalDays: z.number().int().positive(),
  previousDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  newDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  previousStatus: revisionScheduleStatusSchema,
  newStatus: revisionScheduleStatusSchema,
  reflectionNote: z.string().optional(),
});

export const revisionScheduleEntrySchema = z.object({
  id: z.string().min(1),
  notebookEntryId: z.string().min(1),
  sourceQuestionId: z.string().min(1),
  currentIntervalIndex: z.number().int().nonnegative(),
  intervalDays: z.number().int().positive(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  snoozedUntilDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  lastReviewedAt: z.string().nullable(),
  reviewCount: z.number().int().nonnegative(),
  consecutiveSuccessfulReviews: z.number().int().nonnegative(),
  lastReviewOutcome: revisionReviewOutcomeSchema.nullable(),
  status: revisionScheduleStatusSchema,
  reviewHistory: z.array(revisionReviewHistoryEventSchema),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const revisionScheduleEntryListSchema = z.array(revisionScheduleEntrySchema);

export const revisionPreferencesSchema = z.object({
  autoCaptureMistakes: z.boolean(),
  intervalSequenceDays: z
    .array(z.number().int().min(1).max(365))
    .min(1)
    .max(10),
  dailyRevisionReminderEnabled: z.boolean(),
  dailyRevisionTargetCount: z.number().int().min(1).max(100),
  preferredSessionQuestionCount: z.number().int().min(1).max(50),
  allowUnansweredManualCapture: z.boolean(),
  estimatedMinutesPerRevisionQuestion: z.number().min(1).max(30),
  updatedAt: z.string().min(1),
});
