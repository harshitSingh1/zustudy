import { evaluateQuestionResponse } from '@/services/practice/answerEvaluator';
import type {
  Id,
  QuestionEvaluationResult,
  QuizAttemptItemState,
  QuizQuestionSnapshot,
  QuizScoreSummary,
} from '@/types/domain';

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Deterministic scoring engine for quiz attempts.
 * Deduplicates question snapshots by ID so duplicate evaluation can never inflate marks.
 * Separates accuracy percentage from marks percentage, and marks scores as provisional
 * whenever any attempted question requires manual review.
 */
export function computeQuizScoreSummary(
  questionSnapshots: QuizQuestionSnapshot[],
  itemStates: Record<Id, QuizAttemptItemState>,
  totalTimeTakenMs: number,
): {
  summary: QuizScoreSummary;
  evaluationsByQuestionId: Record<Id, QuestionEvaluationResult>;
} {
  const seenIds = new Set<Id>();
  const uniqueSnapshots: QuizQuestionSnapshot[] = [];

  for (const snap of questionSnapshots) {
    if (!seenIds.has(snap.questionId)) {
      seenIds.add(snap.questionId);
      uniqueSnapshots.push(snap);
    }
  }

  let attemptedCount = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let pendingManualReviewCount = 0;
  let markedForReviewCount = 0;

  let totalPossibleMarks = 0;
  let autoGradablePossibleMarks = 0;
  let marksEarned = 0;
  let negativeMarksDeducted = 0;

  const evaluationsByQuestionId: Record<Id, QuestionEvaluationResult> = {};

  for (const snap of uniqueSnapshots) {
    const item = itemStates[snap.questionId];
    if (item?.markedForReview) {
      markedForReviewCount += 1;
    }

    const evaluation = evaluateQuestionResponse(snap, item?.response ?? null);
    evaluationsByQuestionId[snap.questionId] = evaluation;

    totalPossibleMarks += evaluation.maxMarks;
    const isShortManual =
      snap.answerSnapshot.kind === 'short_answer' &&
      snap.answerSnapshot.requiresManualReview !== false;
    if (!isShortManual) {
      autoGradablePossibleMarks += evaluation.maxMarks;
    }

    if (evaluation.status === 'correct') {
      attemptedCount += 1;
      correctCount += 1;
      marksEarned += evaluation.marksAwarded;
    } else if (evaluation.status === 'incorrect') {
      attemptedCount += 1;
      incorrectCount += 1;
      negativeMarksDeducted += evaluation.negativeMarksDeducted;
    } else if (evaluation.status === 'pending_manual_review') {
      attemptedCount += 1;
      pendingManualReviewCount += 1;
    } else {
      unansweredCount += 1;
    }
  }

  // Clamp marksEarned so it can never exceed totalPossibleMarks
  const safeMarksEarned = Math.min(
    roundTwo(totalPossibleMarks),
    roundTwo(marksEarned),
  );
  const safeNegativeMarks = roundTwo(negativeMarksDeducted);
  const netScore = roundTwo(safeMarksEarned - safeNegativeMarks);

  const autoGradableAttempted = correctCount + incorrectCount;
  const accuracyPercentage =
    autoGradableAttempted > 0
      ? Math.min(
          100,
          Math.max(0, roundTwo((correctCount / autoGradableAttempted) * 100)),
        )
      : 0;

  const scorePercentage =
    totalPossibleMarks > 0
      ? Math.min(
          100,
          Math.max(0, roundTwo((Math.max(0, netScore) / totalPossibleMarks) * 100)),
        )
      : 0;

  const safeTotalTimeMs = Math.max(0, Math.round(totalTimeTakenMs));
  const averageTimePerAttemptedMs =
    attemptedCount > 0 ? Math.round(safeTotalTimeMs / attemptedCount) : 0;

  const summary: QuizScoreSummary = {
    totalQuestions: uniqueSnapshots.length,
    attemptedCount,
    correctCount,
    incorrectCount,
    unansweredCount,
    pendingManualReviewCount,
    markedForReviewCount,
    totalPossibleMarks: roundTwo(totalPossibleMarks),
    autoGradablePossibleMarks: roundTwo(autoGradablePossibleMarks),
    marksEarned: safeMarksEarned,
    negativeMarksDeducted: safeNegativeMarks,
    netScore,
    scorePercentage,
    accuracyPercentage,
    isProvisionalScore: pendingManualReviewCount > 0,
    totalTimeTakenMs: safeTotalTimeMs,
    averageTimePerAttemptedMs,
  };

  return { summary, evaluationsByQuestionId };
}
