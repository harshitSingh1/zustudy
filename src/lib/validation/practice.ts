import { z } from 'zod';
import {
  questionDifficultySchema,
  questionOptionSchema,
  questionTypeSchema,
  structuredQuestionAnswerSchema,
} from '@/lib/validation/question';

export const practiceModeSchema = z.enum([
  'quick_practice',
  'topic_practice',
  'exam_practice',
  'timed_quiz',
  'mixed_practice',
  'weak_area_practice',
  'retry_incorrect',
]);

export const practiceFeedbackModeSchema = z.enum([
  'immediate',
  'review_at_end',
]);

export const practiceTimingModeSchema = z.enum(['untimed', 'timed']);

export const practicePausePolicySchema = z.enum(['allowed', 'disabled']);

export const quizAttemptStatusSchema = z.enum([
  'in_progress',
  'paused',
  'completed',
  'expired',
  'abandoned',
]);

export const studentQuestionResponseValueSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('single_choice'),
    selectedOptionId: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('multiple_select'),
    selectedOptionIds: z.array(z.string()),
  }),
  z.object({
    kind: z.literal('true_false'),
    selectedBoolean: z.boolean().nullable(),
  }),
  z.object({
    kind: z.literal('numerical'),
    rawInput: z.string(),
    numericValue: z.number().finite().nullable(),
  }),
  z.object({
    kind: z.literal('fill_blank'),
    textValue: z.string(),
  }),
  z.object({
    kind: z.literal('short_answer'),
    textValue: z.string(),
  }),
]);

export const evaluationOutcomeStatusSchema = z.enum([
  'correct',
  'incorrect',
  'unanswered',
  'pending_manual_review',
]);

export const questionEvaluationResultSchema = z.object({
  questionId: z.string().min(1),
  status: evaluationOutcomeStatusSchema,
  isAttempted: z.boolean(),
  isCorrect: z.boolean(),
  requiresManualReview: z.boolean(),
  maxMarks: z.number().nonnegative(),
  negativeMarks: z.number().nonnegative(),
  marksAwarded: z.number().nonnegative(),
  negativeMarksDeducted: z.number().nonnegative(),
  netMarks: z.number(),
  feedbackMessage: z.string().optional(),
});

export const quizQuestionSnapshotSchema = z.object({
  questionId: z.string().min(1),
  version: z.number().int().positive(),
  type: questionTypeSchema,
  statement: z.string().min(1),
  language: z.enum(['en', 'hi']),
  latexExpression: z.string().optional(),
  mediaUrl: z.string().optional(),
  mediaAlt: z.string().optional(),
  options: z.array(questionOptionSchema),
  optionOrderIds: z.array(z.string()),
  answerSnapshot: structuredQuestionAnswerSchema,
  explanation: z.string(),
  solutionSteps: z.string().optional(),
  hintText: z.string().optional(),
  subjectId: z.string().min(1),
  subjectName: z.string().min(1),
  subjectNameHi: z.string().optional(),
  topicId: z.string().min(1),
  topicName: z.string().min(1),
  topicNameHi: z.string().optional(),
  subtopicId: z.string().nullable().optional(),
  subtopicName: z.string().optional(),
  examCategoryIds: z.array(z.string()),
  examNames: z.array(z.string()),
  difficulty: questionDifficultySchema,
  marks: z.number().positive(),
  negativeMarks: z.number().nonnegative(),
  estimatedSeconds: z.number().int().positive(),
  tags: z.array(z.string()),
});

export const quizAttemptItemStateSchema = z.object({
  questionId: z.string().min(1),
  visited: z.boolean(),
  markedForReview: z.boolean(),
  hintRevealed: z.boolean(),
  immediateChecked: z.boolean(),
  response: studentQuestionResponseValueSchema.nullable(),
  evaluation: questionEvaluationResultSchema.optional(),
  timeSpentMs: z.number().nonnegative(),
  lastAnsweredAt: z.string().optional(),
});

export const quizTimerStateSchema = z.object({
  timingMode: practiceTimingModeSchema,
  pausePolicy: practicePausePolicySchema,
  configuredDurationMs: z.number().positive().nullable(),
  startedAtMs: z.number().nonnegative(),
  lastTransitionAtMs: z.number().nonnegative(),
  lastHeartbeatAtMs: z.number().nonnegative(),
  pausedAtMs: z.number().nonnegative().nullable(),
  accumulatedPausedMs: z.number().nonnegative(),
  accumulatedElapsedMs: z.number().nonnegative(),
  submittedAtMs: z.number().nonnegative().nullable(),
  expiredByTimer: z.boolean(),
  ownerTabId: z.string().min(1),
  hasClockAnomaly: z.boolean(),
  clockAnomalyNote: z.string().optional(),
});

export const quizScoreSummarySchema = z.object({
  totalQuestions: z.number().int().nonnegative(),
  attemptedCount: z.number().int().nonnegative(),
  correctCount: z.number().int().nonnegative(),
  incorrectCount: z.number().int().nonnegative(),
  unansweredCount: z.number().int().nonnegative(),
  pendingManualReviewCount: z.number().int().nonnegative(),
  markedForReviewCount: z.number().int().nonnegative(),
  totalPossibleMarks: z.number().nonnegative(),
  autoGradablePossibleMarks: z.number().nonnegative(),
  marksEarned: z.number().nonnegative(),
  negativeMarksDeducted: z.number().nonnegative(),
  netScore: z.number(),
  scorePercentage: z.number().min(0).max(100),
  accuracyPercentage: z.number().min(0).max(100),
  isProvisionalScore: z.boolean(),
  totalTimeTakenMs: z.number().nonnegative(),
  averageTimePerAttemptedMs: z.number().nonnegative(),
});

export const quizAttemptConfigSchema = z.object({
  mode: practiceModeSchema,
  title: z.string().min(1),
  examId: z.string().optional(),
  subjectIds: z.array(z.string()),
  topicId: z.string().optional(),
  subtopicId: z.string().optional(),
  difficulty: z.union([questionDifficultySchema, z.literal('mixed')]),
  questionTypes: z.array(questionTypeSchema),
  language: z.union([z.literal('en'), z.literal('hi'), z.literal('all')]),
  tag: z.string().optional(),
  requestedQuestionCount: z.number().int().min(1).max(200),
  timingMode: practiceTimingModeSchema,
  durationMinutes: z.number().min(1).max(360).nullable(),
  pausePolicy: practicePausePolicySchema,
  feedbackMode: practiceFeedbackModeSchema,
  shuffleQuestions: z.boolean(),
  shuffleOptions: z.boolean(),
  excludeAttemptedQuestions: z.boolean(),
  sourceAttemptId: z.string().optional(),
});

export const quizAttemptRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  config: quizAttemptConfigSchema,
  status: quizAttemptStatusSchema,
  currentQuestionIndex: z.number().int().nonnegative(),
  questionIds: z.array(z.string()),
  questionSnapshots: z.array(quizQuestionSnapshotSchema),
  itemStates: z.record(z.string(), quizAttemptItemStateSchema),
  timer: quizTimerStateSchema,
  scoreSummary: quizScoreSummarySchema.nullable(),
  selectionWarnings: z.array(z.string()),
  startedAt: z.string().min(1),
  submittedAt: z.string().nullable(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const quizAttemptRecordListSchema = z.array(quizAttemptRecordSchema);
