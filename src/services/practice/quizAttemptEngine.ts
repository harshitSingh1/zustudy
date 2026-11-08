import { generateId } from '@/lib/utils/id';
import {
  evaluateQuestionResponse,
  isQuestionResponseAttempted,
} from '@/services/practice/answerEvaluator';
import { selectQuestionsForQuizAttempt } from '@/services/practice/questionSelector';
import {
  computeQuizTimerSnapshot,
  createInitialQuizTimerState,
  finalizeQuizTimer,
  getQuizTabId,
  pauseQuizTimer,
  resumeQuizTimer,
} from '@/services/practice/quizTimerEngine';
import { computeQuizScoreSummary } from '@/services/practice/scoringEngine';
import type {
  Id,
  QuestionRecord,
  QuestionTaxonomySnapshot,
  QuizAttemptConfig,
  QuizAttemptItemState,
  QuizAttemptRecord,
  QuizQuestionSnapshot,
  StudentQuestionResponseValue,
} from '@/types/domain';

/**
 * Builds default sensible session configuration for a given practice mode.
 */
export function buildDefaultPracticeConfig(
  partial: Partial<QuizAttemptConfig> = {},
): QuizAttemptConfig {
  const mode = partial.mode ?? 'quick_practice';
  const isTimedDefault = mode === 'timed_quiz';
  const isImmediateDefault =
    mode === 'quick_practice' ||
    mode === 'topic_practice' ||
    mode === 'weak_area_practice' ||
    mode === 'retry_incorrect';

  const defaultQuestionCount =
    mode === 'timed_quiz'
      ? 15
      : mode === 'mixed_practice' || mode === 'exam_practice'
        ? 10
        : 5;

  const defaultDurationMinutes = isTimedDefault
    ? Math.max(5, Math.round((partial.requestedQuestionCount ?? defaultQuestionCount) * 1.5))
    : null;

  return {
    mode,
    title: partial.title?.trim() || getDefaultModeTitle(mode),
    examId: partial.examId ?? 'all',
    subjectIds: partial.subjectIds ?? [],
    topicId: partial.topicId ?? 'all',
    subtopicId: partial.subtopicId ?? 'all',
    difficulty: partial.difficulty ?? 'mixed',
    questionTypes: partial.questionTypes ?? [],
    language: partial.language ?? 'all',
    tag: partial.tag ?? '',
    requestedQuestionCount:
      partial.requestedQuestionCount ?? defaultQuestionCount,
    timingMode: partial.timingMode ?? (isTimedDefault ? 'timed' : 'untimed'),
    durationMinutes:
      partial.timingMode === 'untimed'
        ? null
        : partial.durationMinutes ?? defaultDurationMinutes,
    pausePolicy:
      partial.pausePolicy ?? (isTimedDefault ? 'disabled' : 'allowed'),
    feedbackMode:
      partial.feedbackMode ??
      (isImmediateDefault ? 'immediate' : 'review_at_end'),
    shuffleQuestions: partial.shuffleQuestions ?? true,
    shuffleOptions: partial.shuffleOptions ?? false,
    excludeAttemptedQuestions: partial.excludeAttemptedQuestions ?? false,
    sourceAttemptId: partial.sourceAttemptId,
  };
}

function getDefaultModeTitle(mode: QuizAttemptConfig['mode']): string {
  switch (mode) {
    case 'quick_practice':
      return 'Quick Practice Session';
    case 'topic_practice':
      return 'Topic-Wise Practice';
    case 'exam_practice':
      return 'Exam-Targeted Practice';
    case 'timed_quiz':
      return 'Timed Competitive Quiz';
    case 'mixed_practice':
      return 'Mixed Subject Practice';
    case 'weak_area_practice':
      return 'Weak-Area Booster Session';
    case 'retry_incorrect':
      return 'Retry Incorrect Questions';
    default:
      return 'Practice Session';
  }
}

/**
 * Creates a new `QuizAttemptRecord` with immutable `QuizQuestionSnapshot[]`.
 */
export function createQuizAttemptRecord(params: {
  userId?: Id;
  config: QuizAttemptConfig;
  questions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
  previouslyAttemptedQuestionIds?: Set<Id>;
  specificQuestionIds?: Id[];
  nowMs?: number;
  seed?: string;
  attemptId?: Id;
}): QuizAttemptRecord {
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const { selectedSnapshots, warnings } = selectQuestionsForQuizAttempt({
    questions: params.questions,
    taxonomy: params.taxonomy,
    config: params.config,
    previouslyAttemptedQuestionIds: params.previouslyAttemptedQuestionIds,
    specificQuestionIds: params.specificQuestionIds,
    seed: params.seed,
  });

  if (selectedSnapshots.length === 0) {
    throw new Error(
      'No eligible published questions match the selected filters.',
    );
  }

  const itemStates: Record<Id, QuizAttemptItemState> = {};
  selectedSnapshots.forEach((snap, idx) => {
    itemStates[snap.questionId] = {
      questionId: snap.questionId,
      visited: idx === 0,
      markedForReview: false,
      hintRevealed: false,
      immediateChecked: false,
      response: null,
      timeSpentMs: 0,
    };
  });

  const timer = createInitialQuizTimerState({
    timingMode: params.config.timingMode,
    durationMinutes: params.config.durationMinutes,
    pausePolicy: params.config.pausePolicy,
    nowMs,
  });

  return {
    id: params.attemptId ?? `attempt_${generateId()}`,
    userId: params.userId ?? 'demo-student',
    config: {
      ...params.config,
      requestedQuestionCount: selectedSnapshots.length,
    },
    status: 'in_progress',
    currentQuestionIndex: 0,
    questionIds: selectedSnapshots.map((s) => s.questionId),
    questionSnapshots: selectedSnapshots,
    itemStates,
    timer,
    scoreSummary: null,
    selectionWarnings: warnings,
    startedAt: nowIso,
    submittedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Updates the student's response for a specific question in an active attempt.
 */
export function updateAttemptQuestionResponse(params: {
  attempt: QuizAttemptRecord;
  questionId: Id;
  response: StudentQuestionResponseValue | null;
  elapsedOnQuestionMs?: number;
  nowMs?: number;
}): QuizAttemptRecord {
  const { attempt, questionId, response, elapsedOnQuestionMs = 0 } = params;
  if (attempt.status !== 'in_progress') {
    return attempt;
  }

  const existingItem = attempt.itemStates[questionId];
  const snapshot = attempt.questionSnapshots.find(
    (s) => s.questionId === questionId,
  );
  if (!existingItem || !snapshot) {
    return attempt;
  }

  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const isAttempted = isQuestionResponseAttempted(response);

  // If immediate feedback was already checked and the student changes their answer before final submit,
  // re-evaluate immediately if immediateChecked is true.
  const nextEvaluation = existingItem.immediateChecked
    ? evaluateQuestionResponse(snapshot, response)
    : existingItem.evaluation;

  const updatedItem: QuizAttemptItemState = {
    ...existingItem,
    visited: true,
    response: isAttempted ? response : null,
    evaluation: nextEvaluation,
    timeSpentMs: Math.max(0, existingItem.timeSpentMs + Math.max(0, elapsedOnQuestionMs)),
    lastAnsweredAt: isAttempted ? nowIso : existingItem.lastAnsweredAt,
  };

  return {
    ...attempt,
    itemStates: {
      ...attempt.itemStates,
      [questionId]: updatedItem,
    },
    timer: {
      ...attempt.timer,
      lastHeartbeatAtMs: nowMs,
    },
    updatedAt: nowIso,
  };
}

/**
 * Evaluates and reveals immediate feedback for a single question when in `'immediate'` feedback mode.
 */
export function checkQuestionImmediateFeedback(params: {
  attempt: QuizAttemptRecord;
  questionId: Id;
  nowMs?: number;
}): QuizAttemptRecord {
  const { attempt, questionId } = params;
  if (attempt.status !== 'in_progress') {
    return attempt;
  }
  const existingItem = attempt.itemStates[questionId];
  const snapshot = attempt.questionSnapshots.find(
    (s) => s.questionId === questionId,
  );
  if (!existingItem || !snapshot) {
    return attempt;
  }

  const evaluation = evaluateQuestionResponse(snapshot, existingItem.response);
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  return {
    ...attempt,
    itemStates: {
      ...attempt.itemStates,
      [questionId]: {
        ...existingItem,
        visited: true,
        immediateChecked: true,
        evaluation,
      },
    },
    updatedAt: nowIso,
  };
}

/**
 * Toggles the "Marked for Review" flag on a question.
 */
export function toggleQuestionMarkForReview(params: {
  attempt: QuizAttemptRecord;
  questionId: Id;
  nowMs?: number;
}): QuizAttemptRecord {
  const { attempt, questionId } = params;
  if (attempt.status !== 'in_progress') {
    return attempt;
  }
  const existingItem = attempt.itemStates[questionId];
  if (!existingItem) return attempt;

  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  return {
    ...attempt,
    itemStates: {
      ...attempt.itemStates,
      [questionId]: {
        ...existingItem,
        visited: true,
        markedForReview: !existingItem.markedForReview,
      },
    },
    updatedAt: nowIso,
  };
}

/**
 * Explicitly reveals the hint for a question without revealing the answer.
 */
export function revealQuestionHint(params: {
  attempt: QuizAttemptRecord;
  questionId: Id;
  nowMs?: number;
}): QuizAttemptRecord {
  const { attempt, questionId } = params;
  if (attempt.status !== 'in_progress') {
    return attempt;
  }
  const existingItem = attempt.itemStates[questionId];
  if (!existingItem) return attempt;

  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  return {
    ...attempt,
    itemStates: {
      ...attempt.itemStates,
      [questionId]: {
        ...existingItem,
        visited: true,
        hintRevealed: true,
      },
    },
    updatedAt: nowIso,
  };
}

/**
 * Navigates to a target question index, attributing elapsed time to the previous question
 * and marking the target question as visited.
 */
export function navigateAttemptToQuestionIndex(params: {
  attempt: QuizAttemptRecord;
  nextIndex: number;
  elapsedOnCurrentQuestionMs?: number;
  nowMs?: number;
}): QuizAttemptRecord {
  const { attempt, nextIndex, elapsedOnCurrentQuestionMs = 0 } = params;
  if (
    attempt.status !== 'in_progress' ||
    nextIndex < 0 ||
    nextIndex >= attempt.questionSnapshots.length
  ) {
    return attempt;
  }

  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const currentQuestion = attempt.questionSnapshots[attempt.currentQuestionIndex];
  const targetQuestion = attempt.questionSnapshots[nextIndex];
  if (!targetQuestion) return attempt;

  const nextItemStates = { ...attempt.itemStates };

  if (currentQuestion && nextItemStates[currentQuestion.questionId]) {
    const prevItem = nextItemStates[currentQuestion.questionId];
    nextItemStates[currentQuestion.questionId] = {
      ...prevItem,
      visited: true,
      timeSpentMs: Math.max(
        0,
        prevItem.timeSpentMs + Math.max(0, elapsedOnCurrentQuestionMs),
      ),
    };
  }

  const targetItem = nextItemStates[targetQuestion.questionId];
  if (targetItem) {
    nextItemStates[targetQuestion.questionId] = {
      ...targetItem,
      visited: true,
    };
  }

  return {
    ...attempt,
    currentQuestionIndex: nextIndex,
    itemStates: nextItemStates,
    timer: {
      ...attempt.timer,
      lastHeartbeatAtMs: nowMs,
    },
    updatedAt: nowIso,
  };
}

/**
 * Pauses or resumes an active quiz attempt according to its pausePolicy.
 */
export function setQuizAttemptPaused(params: {
  attempt: QuizAttemptRecord;
  paused: boolean;
  nowMs?: number;
}): QuizAttemptRecord {
  const { attempt, paused } = params;
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (paused && attempt.status === 'in_progress') {
    const nextTimer = pauseQuizTimer(attempt.timer, nowMs);
    if (nextTimer.pausedAtMs === null) {
      // Pausing disabled by policy
      return attempt;
    }
    return {
      ...attempt,
      status: 'paused',
      timer: nextTimer,
      updatedAt: nowIso,
    };
  }

  if (!paused && attempt.status === 'paused') {
    const nextTimer = resumeQuizTimer(attempt.timer, nowMs);
    return {
      ...attempt,
      status: 'in_progress',
      timer: nextTimer,
      updatedAt: nowIso,
    };
  }

  return attempt;
}

/**
 * Transfers tab ownership of an active attempt to the current browser tab.
 */
export function claimQuizAttemptOwnership(
  attempt: QuizAttemptRecord,
  newOwnerTabId: string = getQuizTabId(),
  nowMs: number = Date.now(),
): QuizAttemptRecord {
  const nowIso = new Date(nowMs).toISOString();
  return {
    ...attempt,
    timer: {
      ...attempt.timer,
      ownerTabId: newOwnerTabId,
      lastHeartbeatAtMs: nowMs,
    },
    updatedAt: nowIso,
  };
}

/**
 * Idempotently submits a quiz attempt (either manually or upon timer expiry).
 * Calling `submitQuizAttempt` on an already completed or expired attempt returns it unchanged,
 * preventing duplicate submissions or altered scores.
 */
export function submitQuizAttempt(params: {
  attempt: QuizAttemptRecord;
  expiredByTimer?: boolean;
  elapsedOnCurrentQuestionMs?: number;
  nowMs?: number;
}): QuizAttemptRecord {
  const {
    attempt,
    expiredByTimer = false,
    elapsedOnCurrentQuestionMs = 0,
  } = params;

  // Idempotent guard: never re-evaluate or overwrite a completed/expired attempt
  if (attempt.status === 'completed' || attempt.status === 'expired') {
    return attempt;
  }

  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const finalizedTimer = finalizeQuizTimer(
    attempt.timer,
    nowMs,
    expiredByTimer,
  );
  const timerSnapshot = computeQuizTimerSnapshot(finalizedTimer, nowMs);

  const nextItemStates: Record<Id, QuizAttemptItemState> = {
    ...attempt.itemStates,
  };

  const currentQuestion =
    attempt.questionSnapshots[attempt.currentQuestionIndex];
  if (
    currentQuestion &&
    nextItemStates[currentQuestion.questionId] &&
    elapsedOnCurrentQuestionMs > 0
  ) {
    const cur = nextItemStates[currentQuestion.questionId];
    nextItemStates[currentQuestion.questionId] = {
      ...cur,
      timeSpentMs: Math.max(0, cur.timeSpentMs + elapsedOnCurrentQuestionMs),
    };
  }

  const { summary, evaluationsByQuestionId } = computeQuizScoreSummary(
    attempt.questionSnapshots,
    nextItemStates,
    timerSnapshot.elapsedActiveMs,
  );

  for (const snap of attempt.questionSnapshots) {
    const prev = nextItemStates[snap.questionId] ?? {
      questionId: snap.questionId,
      visited: false,
      markedForReview: false,
      hintRevealed: false,
      immediateChecked: false,
      response: null,
      timeSpentMs: 0,
    };
    nextItemStates[snap.questionId] = {
      ...prev,
      evaluation: evaluationsByQuestionId[snap.questionId],
    };
  }

  const finalStatus = finalizedTimer.expiredByTimer ? 'expired' : 'completed';

  return {
    ...attempt,
    status: finalStatus,
    itemStates: nextItemStates,
    timer: finalizedTimer,
    scoreSummary: summary,
    submittedAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Creates a brand-new retry attempt containing the incorrect (and optionally unanswered)
 * questions from a completed historical attempt, without modifying the historical attempt.
 */
export function createRetryIncorrectQuizAttempt(params: {
  historicalAttempt: QuizAttemptRecord;
  questions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
  includeUnanswered?: boolean;
  nowMs?: number;
}): QuizAttemptRecord {
  const {
    historicalAttempt,
    questions,
    taxonomy,
    includeUnanswered = false,
    nowMs = Date.now(),
  } = params;

  const targetSnapshots: QuizQuestionSnapshot[] = [];
  for (const snap of historicalAttempt.questionSnapshots) {
    const evalRes = historicalAttempt.itemStates[snap.questionId]?.evaluation;
    if (!evalRes) continue;
    if (
      evalRes.status === 'incorrect' ||
      (includeUnanswered && evalRes.status === 'unanswered')
    ) {
      targetSnapshots.push(snap);
    }
  }

  if (targetSnapshots.length === 0) {
    throw new Error('There are no incorrect questions to retry from this attempt.');
  }

  // Prefer currently published questions where available, falling back to the historical snapshot
  // if a question was still valid so the student can always practice their mistakes.
  const targetIds = targetSnapshots.map((s) => s.questionId);
  const retryConfig: QuizAttemptConfig = buildDefaultPracticeConfig({
    mode: 'retry_incorrect',
    title: `Retry: ${historicalAttempt.config.title}`,
    subjectIds: historicalAttempt.config.subjectIds,
    examId: historicalAttempt.config.examId,
    topicId: historicalAttempt.config.topicId,
    difficulty: 'mixed',
    timingMode: 'untimed',
    feedbackMode: 'immediate',
    requestedQuestionCount: targetIds.length,
    shuffleQuestions: false,
    shuffleOptions: false,
    sourceAttemptId: historicalAttempt.id,
  });

  try {
    return createQuizAttemptRecord({
      userId: historicalAttempt.userId,
      config: retryConfig,
      questions,
      taxonomy,
      specificQuestionIds: targetIds,
      nowMs,
    });
  } catch {
    // If all original questions were later archived in the question bank, build the retry attempt
    // from the preserved snapshots so the student can still retry without modifying history.
    const nowIso = new Date(nowMs).toISOString();
    const itemStates: Record<Id, QuizAttemptItemState> = {};
    targetSnapshots.forEach((snap, idx) => {
      itemStates[snap.questionId] = {
        questionId: snap.questionId,
        visited: idx === 0,
        markedForReview: false,
        hintRevealed: false,
        immediateChecked: false,
        response: null,
        timeSpentMs: 0,
      };
    });

    return {
      id: `attempt_${generateId()}`,
      userId: historicalAttempt.userId,
      config: {
        ...retryConfig,
        requestedQuestionCount: targetSnapshots.length,
      },
      status: 'in_progress',
      currentQuestionIndex: 0,
      questionIds: targetSnapshots.map((s) => s.questionId),
      questionSnapshots: targetSnapshots.map((s) => structuredClone(s)),
      itemStates,
      timer: createInitialQuizTimerState({
        timingMode: 'untimed',
        durationMinutes: null,
        pausePolicy: 'allowed',
        nowMs,
      }),
      scoreSummary: null,
      selectionWarnings: [
        'Using preserved question snapshots from your original attempt.',
      ],
      startedAt: nowIso,
      submittedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }
}
