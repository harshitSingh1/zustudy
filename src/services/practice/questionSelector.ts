import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';
import type {
  Id,
  Language,
  QuestionDifficulty,
  QuestionOption,
  QuestionRecord,
  QuestionTaxonomySnapshot,
  QuestionType,
  QuizAttemptConfig,
  QuizAttemptRecord,
  QuizQuestionSnapshot,
  WeakAreaRecommendationItem,
} from '@/types/domain';

/**
 * Deterministic seeded PRNG (Mulberry32) so question & option shuffling is reproducible
 * in tests when a seed is provided, or randomized per attempt in production.
 */
export function createSeededRng(seedString: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedString.length; i++) {
    h ^= seedString.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deterministicShuffle<T>(
  items: readonly T[],
  rng: () => number,
): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
  return arr;
}

export interface EligibleQuestionFilterParams {
  questions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
  examId?: Id | 'all';
  subjectIds?: Id[];
  topicId?: Id | 'all';
  subtopicId?: Id | 'all';
  difficulty?: QuestionDifficulty | 'mixed';
  questionTypes?: QuestionType[];
  language?: Language | 'all';
  tag?: string;
  excludeAttemptedQuestions?: boolean;
  previouslyAttemptedQuestionIds?: Set<Id>;
  specificQuestionIds?: Id[];
}

export interface QuestionPoolEvaluation {
  eligibleQuestions: QuestionRecord[];
  totalPublishedBeforeAttemptedFilter: number;
  excludedByHistoryCount: number;
}

/**
 * Retrieves all eligible published questions matching the user's filters.
 * Consumes `getPublishedQuestionsForPractice` as the single authoritative entry point.
 */
export function getEligiblePracticeQuestionPool(
  params: EligibleQuestionFilterParams,
): QuestionPoolEvaluation {
  const {
    questions,
    taxonomy,
    examId,
    subjectIds,
    topicId,
    subtopicId,
    difficulty,
    questionTypes,
    language,
    tag,
    excludeAttemptedQuestions,
    previouslyAttemptedQuestionIds,
    specificQuestionIds,
  } = params;

  const basePublished = getPublishedQuestionsForPractice(questions, taxonomy, {
    examId: examId && examId !== 'all' ? examId : 'all',
    topicId: topicId && topicId !== 'all' ? topicId : 'all',
    subtopicId: subtopicId && subtopicId !== 'all' ? subtopicId : 'all',
    difficulty:
      difficulty && difficulty !== 'mixed' ? difficulty : 'all',
    language: language && language !== 'all' ? language : 'all',
    tag: tag?.trim() || undefined,
  });

  // Deduplicate by question ID so duplicate source entries never appear twice
  const seenIds = new Set<Id>();
  const deduplicated: QuestionRecord[] = [];
  for (const q of basePublished) {
    if (!seenIds.has(q.id)) {
      seenIds.add(q.id);
      deduplicated.push(q);
    }
  }

  const subjectFilterSet =
    subjectIds && subjectIds.length > 0 && !subjectIds.includes('all')
      ? new Set(subjectIds)
      : null;

  const typeFilterSet =
    questionTypes && questionTypes.length > 0
      ? new Set(questionTypes)
      : null;

  const specificIdSet =
    specificQuestionIds && specificQuestionIds.length > 0
      ? new Set(specificQuestionIds)
      : null;

  const matchingPool = deduplicated.filter((q) => {
    if (subjectFilterSet && !subjectFilterSet.has(q.subjectId)) {
      return false;
    }
    if (typeFilterSet && !typeFilterSet.has(q.type)) {
      return false;
    }
    if (specificIdSet && !specificIdSet.has(q.id)) {
      return false;
    }
    return true;
  });

  if (
    excludeAttemptedQuestions &&
    previouslyAttemptedQuestionIds &&
    previouslyAttemptedQuestionIds.size > 0
  ) {
    const unattempted = matchingPool.filter(
      (q) => !previouslyAttemptedQuestionIds.has(q.id),
    );
    return {
      eligibleQuestions: unattempted,
      totalPublishedBeforeAttemptedFilter: matchingPool.length,
      excludedByHistoryCount: matchingPool.length - unattempted.length,
    };
  }

  return {
    eligibleQuestions: matchingPool,
    totalPublishedBeforeAttemptedFilter: matchingPool.length,
    excludedByHistoryCount: 0,
  };
}

/**
 * Converts a `QuestionRecord` into an immutable `QuizQuestionSnapshot`,
 * optionally shuffling options while preserving stable option IDs and answer bindings.
 */
export function buildQuestionSnapshot(
  question: QuestionRecord,
  taxonomy: QuestionTaxonomySnapshot,
  shuffleOptions: boolean,
  rng: () => number,
): QuizQuestionSnapshot {
  const subject = taxonomy.subjects.find((s) => s.id === question.subjectId);
  const topic = taxonomy.topics.find((t) => t.id === question.topicId);
  const subtopic = question.subtopicId
    ? taxonomy.topics.find((t) => t.id === question.subtopicId)
    : undefined;
  const exams = taxonomy.exams.filter((e) =>
    question.examCategoryIds.includes(e.id),
  );

  let snapshotOptions: QuestionOption[] = question.options.map((opt) => ({
    ...opt,
  }));

  if (
    shuffleOptions &&
    (question.type === 'single_choice' || question.type === 'multiple_select') &&
    snapshotOptions.length > 1
  ) {
    snapshotOptions = deterministicShuffle(snapshotOptions, rng);
  } else if (question.type === 'true_false' && snapshotOptions.length === 0) {
    snapshotOptions = [
      { id: 'opt_true', text: 'True' },
      { id: 'opt_false', text: 'False' },
    ];
  }

  // Derive a non-spoiler hint when available from solutionSteps or tags without exposing the answer
  let hintText: string | undefined;
  if (question.solutionSteps && question.solutionSteps.trim().length > 0) {
    const firstStep = question.solutionSteps
      .split(/\n|\.(?=\s)/)
      .map((s) => s.trim())
      .find((s) => s.length > 8);
    if (firstStep) {
      hintText = firstStep.endsWith('.') ? firstStep : `${firstStep}.`;
    }
  } else if (question.tags.length > 0) {
    hintText = `Concept focus: ${question.tags.slice(0, 3).join(', ')}`;
  }

  return {
    questionId: question.id,
    version: question.version,
    type: question.type,
    statement: question.statement,
    statementHi: question.statementHi,
    language: question.language,
    latexExpression: question.latexExpression,
    mediaUrl: question.mediaUrl,
    mediaAlt: question.mediaAlt,
    options: snapshotOptions,
    optionOrderIds: snapshotOptions.map((o) => o.id),
    answerSnapshot: structuredClone(question.answer),
    explanation: question.explanation,
    explanationHi: question.explanationHi,
    solutionSteps: question.solutionSteps,
    solutionStepsHi: question.solutionStepsHi,
    hintText,
    subjectId: question.subjectId,
    subjectName: subject?.name ?? question.subjectId,
    subjectNameHi: subject?.nameHi,
    topicId: question.topicId,
    topicCode: question.topicCode ?? topic?.topicCode,
    topicName: topic?.name ?? question.topicId,
    topicNameHi: topic?.nameHi,
    subtopicId: question.subtopicId ?? null,
    subtopicName: subtopic?.name,
    examCategoryIds: [...question.examCategoryIds],
    examNames: exams.map((e) => e.name),
    difficulty: question.difficulty,
    marks: question.marks,
    negativeMarks: question.negativeMarks,
    estimatedSeconds: question.estimatedSeconds,
    tags: [...question.tags],
  };
}

/**
 * Selects a balanced set of questions across subjects and difficulties when requested,
 * and constructs immutable snapshots for a quiz attempt.
 */
export function selectQuestionsForQuizAttempt(params: {
  questions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
  config: QuizAttemptConfig;
  previouslyAttemptedQuestionIds?: Set<Id>;
  specificQuestionIds?: Id[];
  seed?: string;
}): {
  selectedSnapshots: QuizQuestionSnapshot[];
  warnings: string[];
} {
  const {
    questions,
    taxonomy,
    config,
    previouslyAttemptedQuestionIds,
    specificQuestionIds,
    seed = `${Date.now()}_${Math.random()}`,
  } = params;

  const rng = createSeededRng(seed);
  const warnings: string[] = [];

  const poolEval = getEligiblePracticeQuestionPool({
    questions,
    taxonomy,
    examId: config.examId,
    subjectIds: config.subjectIds,
    topicId: config.topicId,
    subtopicId: config.subtopicId,
    difficulty: config.difficulty,
    questionTypes: config.questionTypes,
    language: config.language,
    tag: config.tag,
    excludeAttemptedQuestions: config.excludeAttemptedQuestions,
    previouslyAttemptedQuestionIds,
    specificQuestionIds,
  });

  let workingPool = poolEval.eligibleQuestions;

  // Fallback if excluding previously attempted questions left fewer than requested
  if (
    config.excludeAttemptedQuestions &&
    workingPool.length < config.requestedQuestionCount &&
    poolEval.totalPublishedBeforeAttemptedFilter > workingPool.length
  ) {
    const fullPoolEval = getEligiblePracticeQuestionPool({
      questions,
      taxonomy,
      examId: config.examId,
      subjectIds: config.subjectIds,
      topicId: config.topicId,
      subtopicId: config.subtopicId,
      difficulty: config.difficulty,
      questionTypes: config.questionTypes,
      language: config.language,
      tag: config.tag,
      excludeAttemptedQuestions: false,
      specificQuestionIds,
    });
    const unattemptedIds = new Set(workingPool.map((q) => q.id));
    const attemptedFillers = fullPoolEval.eligibleQuestions.filter(
      (q) => !unattemptedIds.has(q.id),
    );
    workingPool = [...workingPool, ...attemptedFillers];
    warnings.push(
      'Fewer unattempted questions matched your filters than requested; previously attempted questions were included to complete the set.',
    );
  }

  if (workingPool.length === 0) {
    return { selectedSnapshots: [], warnings };
  }

  const targetCount = Math.min(config.requestedQuestionCount, workingPool.length);
  if (workingPool.length < config.requestedQuestionCount) {
    warnings.push(
      `Only ${workingPool.length} published question(s) matched your filters (requested ${config.requestedQuestionCount}).`,
    );
  }

  // Order candidates before balanced bucketing
  const baseOrdered = config.shuffleQuestions
    ? deterministicShuffle(workingPool, rng)
    : [...workingPool];

  let selectedRecords: QuestionRecord[] = [];

  const requestedMultipleSubjects =
    config.subjectIds.length > 1 ||
    (config.subjectIds.length === 0 &&
      new Set(baseOrdered.map((q) => q.subjectId)).size > 1 &&
      config.mode === 'mixed_practice');

  if (requestedMultipleSubjects) {
    // Balanced round-robin across subjects, with mixed-difficulty awareness inside each subject
    const subjectIdsInPool =
      config.subjectIds.length > 1
        ? config.subjectIds.filter((sId) =>
            baseOrdered.some((q) => q.subjectId === sId),
          )
        : Array.from(new Set(baseOrdered.map((q) => q.subjectId)));

    if (
      config.subjectIds.length > 1 &&
      subjectIdsInPool.length < config.subjectIds.length
    ) {
      warnings.push(
        'Some selected subjects did not have published questions matching all filters; questions were distributed across available subjects.',
      );
    }

    const bucketsBySubject = new Map<Id, QuestionRecord[]>();
    for (const sId of subjectIdsInPool) {
      const subjQuestions = baseOrdered.filter((q) => q.subjectId === sId);
      bucketsBySubject.set(
        sId,
        config.difficulty === 'mixed'
          ? interleaveByDifficulty(subjQuestions)
          : subjQuestions,
      );
    }

    let added = true;
    while (selectedRecords.length < targetCount && added) {
      added = false;
      for (const sId of subjectIdsInPool) {
        if (selectedRecords.length >= targetCount) break;
        const bucket = bucketsBySubject.get(sId);
        if (bucket && bucket.length > 0) {
          const nextQ = bucket.shift()!;
          selectedRecords.push(nextQ);
          added = true;
        }
      }
    }
  } else if (config.difficulty === 'mixed') {
    const easyCount = baseOrdered.filter((q) => q.difficulty === 'easy').length;
    const medCount = baseOrdered.filter((q) => q.difficulty === 'medium').length;
    const hardCount = baseOrdered.filter((q) => q.difficulty === 'hard').length;
    const availableDifficulties = [easyCount > 0, medCount > 0, hardCount > 0].filter(
      Boolean,
    ).length;

    if (availableDifficulties < 3 && targetCount >= 3) {
      warnings.push(
        'Not all difficulty levels had published questions for this filter; balanced selection used available difficulty tiers.',
      );
    }

    selectedRecords = interleaveByDifficulty(baseOrdered).slice(0, targetCount);
    if (config.shuffleQuestions) {
      selectedRecords = deterministicShuffle(selectedRecords, rng);
    }
  } else {
    selectedRecords = baseOrdered.slice(0, targetCount);
  }

  const selectedSnapshots = selectedRecords.map((q) => {
    const snapshot = buildQuestionSnapshot(q, taxonomy, config.shuffleOptions, rng);
    if (q.tags.includes('bilingual') && config.language !== 'all') {
      snapshot.language = config.language === 'hi' ? 'hi' : 'en';
    }
    return snapshot;
  });

  return {
    selectedSnapshots,
    warnings,
  };
}

function interleaveByDifficulty(questions: QuestionRecord[]): QuestionRecord[] {
  const easy = questions.filter((q) => q.difficulty === 'easy');
  const medium = questions.filter((q) => q.difficulty === 'medium');
  const hard = questions.filter((q) => q.difficulty === 'hard');

  const result: QuestionRecord[] = [];
  const maxLen = Math.max(easy.length, medium.length, hard.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < easy.length) result.push(easy[i]);
    if (i < medium.length) result.push(medium[i]);
    if (i < hard.length) result.push(hard[i]);
  }
  return result;
}

/**
 * Analyzes completed quiz attempts to identify weak subjects and topics
 * (accuracy < 75% or multiple incorrect/unanswered questions) that have
 * available published questions in the question bank.
 */
export function computeWeakAreaRecommendations(
  attempts: QuizAttemptRecord[],
  questions: QuestionRecord[],
  taxonomy: QuestionTaxonomySnapshot,
): {
  hasSufficientHistory: boolean;
  recommendations: WeakAreaRecommendationItem[];
} {
  const completedAttempts = attempts.filter(
    (a) =>
      (a.status === 'completed' || a.status === 'expired') &&
      a.scoreSummary &&
      a.scoreSummary.attemptedCount > 0,
  );

  if (completedAttempts.length === 0) {
    return { hasSufficientHistory: false, recommendations: [] };
  }

  const publishedPool = getPublishedQuestionsForPractice(questions, taxonomy);
  const publishedByTopic = new Map<Id, number>();
  const publishedBySubject = new Map<Id, number>();

  for (const q of publishedPool) {
    publishedByTopic.set(q.topicId, (publishedByTopic.get(q.topicId) ?? 0) + 1);
    publishedBySubject.set(
      q.subjectId,
      (publishedBySubject.get(q.subjectId) ?? 0) + 1,
    );
  }

  const topicStats = new Map<
    Id,
    {
      topicId: Id;
      subjectId: Id;
      topicName: string;
      topicNameHi?: string;
      subjectName: string;
      subjectNameHi?: string;
      attempted: number;
      correct: number;
      incorrect: number;
    }
  >();

  for (const attempt of completedAttempts) {
    for (const snap of attempt.questionSnapshots) {
      const state = attempt.itemStates[snap.questionId];
      const evalRes = state?.evaluation;
      if (!evalRes || !evalRes.isAttempted || evalRes.requiresManualReview) {
        continue;
      }

      const existing = topicStats.get(snap.topicId) ?? {
        topicId: snap.topicId,
        subjectId: snap.subjectId,
        topicName: snap.topicName,
        topicNameHi: snap.topicNameHi,
        subjectName: snap.subjectName,
        subjectNameHi: snap.subjectNameHi,
        attempted: 0,
        correct: 0,
        incorrect: 0,
      };

      existing.attempted += 1;
      if (evalRes.isCorrect) {
        existing.correct += 1;
      } else {
        existing.incorrect += 1;
      }
      topicStats.set(snap.topicId, existing);
    }
  }

  const recommendations: WeakAreaRecommendationItem[] = [];

  for (const stat of topicStats.values()) {
    const availableCount = publishedByTopic.get(stat.topicId) ?? 0;
    if (availableCount === 0 || stat.attempted === 0) continue;

    const accuracy = Math.round((stat.correct / stat.attempted) * 100);
    if (accuracy < 75 || stat.incorrect >= 1) {
      recommendations.push({
        id: `weak_topic_${stat.topicId}`,
        kind: 'topic',
        subjectId: stat.subjectId,
        subjectName: stat.subjectName,
        subjectNameHi: stat.subjectNameHi,
        topicId: stat.topicId,
        topicName: stat.topicName,
        topicNameHi: stat.topicNameHi,
        attemptedCount: stat.attempted,
        correctCount: stat.correct,
        incorrectCount: stat.incorrect,
        accuracyPercentage: accuracy,
        availablePublishedCount: availableCount,
        reason:
          accuracy < 60
            ? `Low accuracy (${accuracy}%) across ${stat.attempted} attempted question(s)`
            : `${stat.incorrect} incorrect response(s) in recent practice (${accuracy}% accuracy)`,
      });
    }
  }

  recommendations.sort((a, b) => {
    if (a.accuracyPercentage !== b.accuracyPercentage) {
      return a.accuracyPercentage - b.accuracyPercentage;
    }
    return b.incorrectCount - a.incorrectCount;
  });

  return {
    hasSufficientHistory: Array.from(topicStats.values()).some(
      (s) => s.attempted >= 1,
    ),
    recommendations: recommendations.slice(0, 6),
  };
}
