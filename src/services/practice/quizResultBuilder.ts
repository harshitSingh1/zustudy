import {
  evaluateQuestionResponse,
  formatCorrectAnswerText,
  formatStudentResponseText,
  getQuestionPaletteState,
} from '@/services/practice/answerEvaluator';
import { computeWeakAreaRecommendations } from '@/services/practice/questionSelector';
import { computeQuizScoreSummary } from '@/services/practice/scoringEngine';
import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';
import { formatLocalDateKey } from '@/services/timetable/recurrenceEngine';
import type {
  Id,
  PracticeArenaOverviewStats,
  PracticeExamDiscoveryItem,
  PracticeSubjectDiscoveryItem,
  PracticeTopicDiscoveryItem,
  QuestionDifficulty,
  QuestionRecord,
  QuestionTaxonomySnapshot,
  QuizAttemptRecord,
  QuizDetailedResultReport,
  QuizPerformanceBucket,
  QuizQuestionReviewItem,
} from '@/types/domain';

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Builds a complete, historical-snapshot-safe `QuizDetailedResultReport` from any `QuizAttemptRecord`.
 * Relies exclusively on `attempt.questionSnapshots` so later question edits, archiving, or
 * taxonomy renames never mutate historical attempt results.
 */
export function buildQuizDetailedResultReport(
  attempt: QuizAttemptRecord,
): QuizDetailedResultReport {
  const { summary: computedSummary, evaluationsByQuestionId } =
    computeQuizScoreSummary(
      attempt.questionSnapshots,
      attempt.itemStates,
      attempt.scoreSummary?.totalTimeTakenMs ??
        attempt.timer.accumulatedElapsedMs,
    );

  const scoreSummary = attempt.scoreSummary ?? computedSummary;

  const subjectMap = new Map<string, QuizPerformanceBucket>();
  const topicMap = new Map<string, QuizPerformanceBucket>();
  const difficultyMap = new Map<string, QuizPerformanceBucket>();
  const typeMap = new Map<string, QuizPerformanceBucket>();

  const reviewItems: QuizQuestionReviewItem[] = [];
  const incorrectQuestionIds: Id[] = [];
  const unansweredQuestionIds: Id[] = [];

  attempt.questionSnapshots.forEach((snapshot, idx) => {
    const itemState = attempt.itemStates[snapshot.questionId] ?? {
      questionId: snapshot.questionId,
      visited: false,
      markedForReview: false,
      hintRevealed: false,
      immediateChecked: false,
      response: null,
      timeSpentMs: 0,
    };

    const evaluation =
      itemState.evaluation ??
      evaluationsByQuestionId[snapshot.questionId] ??
      evaluateQuestionResponse(snapshot, itemState.response);

    if (evaluation.status === 'incorrect') {
      incorrectQuestionIds.push(snapshot.questionId);
    } else if (evaluation.status === 'unanswered') {
      unansweredQuestionIds.push(snapshot.questionId);
    }

    reviewItems.push({
      index: idx,
      snapshot,
      itemState,
      paletteState: getQuestionPaletteState(itemState),
      evaluation,
      formattedStudentAnswer: formatStudentResponseText(
        snapshot,
        itemState.response,
      ),
      formattedCorrectAnswer: formatCorrectAnswerText(snapshot),
    });

    accumulateBucket(
      subjectMap,
      snapshot.subjectId,
      snapshot.subjectName,
      snapshot.subjectNameHi,
      evaluation,
      itemState.timeSpentMs,
    );

    accumulateBucket(
      topicMap,
      snapshot.topicId,
      snapshot.topicName,
      snapshot.topicNameHi,
      evaluation,
      itemState.timeSpentMs,
    );

    accumulateBucket(
      difficultyMap,
      snapshot.difficulty,
      snapshot.difficulty.toUpperCase(),
      undefined,
      evaluation,
      itemState.timeSpentMs,
    );

    accumulateBucket(
      typeMap,
      snapshot.type,
      snapshot.type.replace(/_/g, ' '),
      undefined,
      evaluation,
      itemState.timeSpentMs,
    );
  });

  const finalizeBuckets = (
    map: Map<string, QuizPerformanceBucket>,
  ): QuizPerformanceBucket[] =>
    Array.from(map.values()).map((b) => {
      const gradableAttempted = b.correctCount + b.incorrectCount;
      const accuracyPercentage =
        gradableAttempted > 0
          ? roundTwo((b.correctCount / gradableAttempted) * 100)
          : 0;
      return {
        ...b,
        marksEarned: roundTwo(b.marksEarned),
        negativeMarksDeducted: roundTwo(b.negativeMarksDeducted),
        netMarks: roundTwo(b.marksEarned - b.negativeMarksDeducted),
        accuracyPercentage,
      };
    });

  return {
    attempt,
    scoreSummary,
    bySubject: finalizeBuckets(subjectMap),
    byTopic: finalizeBuckets(topicMap),
    byDifficulty: finalizeBuckets(difficultyMap),
    byQuestionType: finalizeBuckets(typeMap),
    reviewItems,
    incorrectQuestionIds,
    unansweredQuestionIds,
  };
}

function accumulateBucket(
  map: Map<string, QuizPerformanceBucket>,
  id: string,
  label: string,
  labelHi: string | undefined,
  evaluation: QuizQuestionReviewItem['evaluation'],
  timeSpentMs: number,
) {
  const existing = map.get(id) ?? {
    id,
    label,
    labelHi,
    totalQuestions: 0,
    attemptedCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    unansweredCount: 0,
    pendingManualReviewCount: 0,
    maxMarks: 0,
    marksEarned: 0,
    negativeMarksDeducted: 0,
    netMarks: 0,
    accuracyPercentage: 0,
    timeSpentMs: 0,
  };

  existing.totalQuestions += 1;
  existing.maxMarks += evaluation.maxMarks;
  existing.timeSpentMs += Math.max(0, timeSpentMs);

  if (evaluation.status === 'correct') {
    existing.attemptedCount += 1;
    existing.correctCount += 1;
    existing.marksEarned += evaluation.marksAwarded;
  } else if (evaluation.status === 'incorrect') {
    existing.attemptedCount += 1;
    existing.incorrectCount += 1;
    existing.negativeMarksDeducted += evaluation.negativeMarksDeducted;
  } else if (evaluation.status === 'pending_manual_review') {
    existing.attemptedCount += 1;
    existing.pendingManualReviewCount += 1;
  } else {
    existing.unansweredCount += 1;
  }

  map.set(id, existing);
}

/**
 * Computes Practice Arena landing overview stats, subject discovery items, and exam discovery items
 * strictly from real published questions and real student attempts.
 */
export function computePracticeDiscoveryAndOverview(params: {
  questions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
  attempts: QuizAttemptRecord[];
  todayDateKey?: string;
}): {
  overview: PracticeArenaOverviewStats;
  subjects: PracticeSubjectDiscoveryItem[];
  exams: PracticeExamDiscoveryItem[];
  attemptedQuestionIds: Set<Id>;
} {
  const {
    questions,
    taxonomy,
    attempts,
    todayDateKey = formatLocalDateKey(new Date()),
  } = params;

  const publishedQuestions = getPublishedQuestionsForPractice(
    questions,
    taxonomy,
  );

  // Track student's actual attempt stats per question, topic, subject, and exam
  const attemptedQuestionIds = new Set<Id>();
  const subjectAttemptStats = new Map<
    Id,
    { attemptedQuestions: Set<Id>; correct: number; gradableAttempted: number }
  >();
  const topicAttemptStats = new Map<
    Id,
    { attemptedQuestions: Set<Id>; correct: number; gradableAttempted: number }
  >();
  const examAttemptStats = new Map<
    Id,
    { attemptedCount: number; correct: number; gradableAttempted: number }
  >();

  let completedAttemptsCount = 0;
  let inProgressAttemptsCount = 0;
  let questionsAttemptedToday = 0;
  let totalGradableAttempted = 0;
  let totalCorrect = 0;
  let sumScorePct = 0;
  let totalPracticeTimeMs = 0;

  for (const attempt of attempts) {
    if (attempt.status === 'in_progress' || attempt.status === 'paused') {
      inProgressAttemptsCount += 1;
    }
    const isFinished =
      attempt.status === 'completed' || attempt.status === 'expired';
    if (!isFinished) continue;

    completedAttemptsCount += 1;
    const submittedDateKey = attempt.submittedAt
      ? formatLocalDateKey(new Date(attempt.submittedAt))
      : formatLocalDateKey(new Date(attempt.startedAt));

    if (attempt.scoreSummary) {
      totalPracticeTimeMs += attempt.scoreSummary.totalTimeTakenMs;
      sumScorePct += attempt.scoreSummary.scorePercentage;
      if (submittedDateKey === todayDateKey) {
        questionsAttemptedToday += attempt.scoreSummary.attemptedCount;
      }
    }

    for (const snap of attempt.questionSnapshots) {
      const state = attempt.itemStates[snap.questionId];
      const evalRes =
        state?.evaluation ?? evaluateQuestionResponse(snap, state?.response);
      if (!evalRes.isAttempted) continue;

      attemptedQuestionIds.add(snap.questionId);

      // Subject stats
      const sStat = subjectAttemptStats.get(snap.subjectId) ?? {
        attemptedQuestions: new Set<Id>(),
        correct: 0,
        gradableAttempted: 0,
      };
      sStat.attemptedQuestions.add(snap.questionId);
      if (!evalRes.requiresManualReview) {
        sStat.gradableAttempted += 1;
        totalGradableAttempted += 1;
        if (evalRes.isCorrect) {
          sStat.correct += 1;
          totalCorrect += 1;
        }
      }
      subjectAttemptStats.set(snap.subjectId, sStat);

      // Topic stats
      const tStat = topicAttemptStats.get(snap.topicId) ?? {
        attemptedQuestions: new Set<Id>(),
        correct: 0,
        gradableAttempted: 0,
      };
      tStat.attemptedQuestions.add(snap.questionId);
      if (!evalRes.requiresManualReview) {
        tStat.gradableAttempted += 1;
        if (evalRes.isCorrect) {
          tStat.correct += 1;
        }
      }
      topicAttemptStats.set(snap.topicId, tStat);

      if (snap.subtopicId) {
        const subStat = topicAttemptStats.get(snap.subtopicId) ?? {
          attemptedQuestions: new Set<Id>(),
          correct: 0,
          gradableAttempted: 0,
        };
        subStat.attemptedQuestions.add(snap.questionId);
        if (!evalRes.requiresManualReview) {
          subStat.gradableAttempted += 1;
          if (evalRes.isCorrect) {
            subStat.correct += 1;
          }
        }
        topicAttemptStats.set(snap.subtopicId, subStat);
      }

      for (const examId of snap.examCategoryIds) {
        const eStat = examAttemptStats.get(examId) ?? {
          attemptedCount: 0,
          correct: 0,
          gradableAttempted: 0,
        };
        eStat.attemptedCount += 1;
        if (!evalRes.requiresManualReview) {
          eStat.gradableAttempted += 1;
          if (evalRes.isCorrect) {
            eStat.correct += 1;
          }
        }
        examAttemptStats.set(examId, eStat);
      }
    }
  }

  // Build Subject Discovery & Topic Hierarchy (deduplicated by ID for safety)
  const activeSubjects = Array.from(
    new Map(
      taxonomy.subjects
        .filter((s) => s.isActive && !s.isArchived)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((s) => [s.id, s]),
    ).values(),
  );

  const activeTopics = Array.from(
    new Map(
      taxonomy.topics
        .filter((t) => t.isActive && !t.isArchived)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((t) => [t.id, t]),
    ).values(),
  );

  const subjects: PracticeSubjectDiscoveryItem[] = activeSubjects.map(
    (subj) => {
      const subjQuestions = publishedQuestions.filter(
        (q) => q.subjectId === subj.id,
      );
      const byDifficulty: Record<QuestionDifficulty, number> = {
        easy: 0,
        medium: 0,
        hard: 0,
      };
      for (const q of subjQuestions) {
        byDifficulty[q.difficulty] += 1;
      }

      const topLevelTopics = activeTopics.filter(
        (t) => t.subjectId === subj.id && t.parentTopicId === null,
      );

      const topicItems: PracticeTopicDiscoveryItem[] = topLevelTopics.map(
        (top) => {
          const topQuestions = subjQuestions.filter(
            (q) => q.topicId === top.id,
          );
          const topDiff: Record<QuestionDifficulty, number> = {
            easy: 0,
            medium: 0,
            hard: 0,
          };
          for (const q of topQuestions) {
            topDiff[q.difficulty] += 1;
          }

          const childSubtopics = activeTopics
            .filter((st) => st.parentTopicId === top.id)
            .map((st) => {
              const stQuestions = topQuestions.filter(
                (q) => q.subtopicId === st.id,
              );
              const stDiff: Record<QuestionDifficulty, number> = {
                easy: 0,
                medium: 0,
                hard: 0,
              };
              for (const q of stQuestions) {
                stDiff[q.difficulty] += 1;
              }
              const stAttempt = topicAttemptStats.get(st.id);
              return {
                topicId: st.id,
                subjectId: subj.id,
                parentTopicId: top.id,
                name: st.name,
                nameHi: st.nameHi,
                description: st.description,
                publishedQuestionCount: stQuestions.length,
                byDifficulty: stDiff,
                attemptedQuestionCount:
                  stAttempt?.attemptedQuestions.size ?? 0,
                correctQuestionCount: stAttempt?.correct ?? 0,
                accuracyPercentage:
                  stAttempt && stAttempt.gradableAttempted > 0
                    ? Math.round(
                        (stAttempt.correct / stAttempt.gradableAttempted) * 100,
                      )
                    : null,
                subtopics: [],
              };
            });

          const tAttempt = topicAttemptStats.get(top.id);
          return {
            topicId: top.id,
            subjectId: subj.id,
            parentTopicId: null,
            name: top.name,
            nameHi: top.nameHi,
            description: top.description,
            publishedQuestionCount: topQuestions.length,
            byDifficulty: topDiff,
            attemptedQuestionCount: tAttempt?.attemptedQuestions.size ?? 0,
            correctQuestionCount: tAttempt?.correct ?? 0,
            accuracyPercentage:
              tAttempt && tAttempt.gradableAttempted > 0
                ? Math.round(
                    (tAttempt.correct / tAttempt.gradableAttempted) * 100,
                  )
                : null,
            subtopics: childSubtopics,
          };
        },
      );

      const sAttempt = subjectAttemptStats.get(subj.id);
      return {
        subjectId: subj.id,
        slug: subj.slug,
        name: subj.name,
        nameHi: subj.nameHi,
        description: subj.description,
        colorKey: subj.colorKey,
        iconKey: subj.iconKey,
        mappedStudentSubjectKeys: subj.mappedStudentSubjectKeys,
        publishedQuestionCount: subjQuestions.length,
        topicCount: topicItems.length,
        byDifficulty,
        attemptedQuestionCount: sAttempt?.attemptedQuestions.size ?? 0,
        correctQuestionCount: sAttempt?.correct ?? 0,
        accuracyPercentage:
          sAttempt && sAttempt.gradableAttempted > 0
            ? Math.round((sAttempt.correct / sAttempt.gradableAttempted) * 100)
            : null,
        topics: topicItems,
      };
    },
  );

  // Build Exam Discovery (only active, non-archived exams)
  const activeExams = taxonomy.exams
    .filter((e) => e.isActive && !e.isArchived)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const exams: PracticeExamDiscoveryItem[] = activeExams.map((exam) => {
    const examQuestions = publishedQuestions.filter((q) =>
      q.examCategoryIds.includes(exam.id),
    );
    const subjCounts = new Map<Id, number>();
    for (const q of examQuestions) {
      subjCounts.set(q.subjectId, (subjCounts.get(q.subjectId) ?? 0) + 1);
    }

    const availableSubjects = Array.from(subjCounts.entries())
      .map(([sId, count]) => {
        const sObj = activeSubjects.find((s) => s.id === sId);
        return {
          subjectId: sId,
          name: sObj?.name ?? sId,
          nameHi: sObj?.nameHi,
          questionCount: count,
        };
      })
      .filter((s) => s.questionCount > 0);

    const eAttempt = examAttemptStats.get(exam.id);
    return {
      examId: exam.id,
      slug: exam.slug,
      name: exam.name,
      nameHi: exam.nameHi,
      category: exam.category,
      description: exam.description,
      publishedQuestionCount: examQuestions.length,
      availableSubjectIds: availableSubjects.map((s) => s.subjectId),
      availableSubjects,
      attemptedCount: eAttempt?.attemptedCount ?? 0,
      accuracyPercentage:
        eAttempt && eAttempt.gradableAttempted > 0
          ? Math.round((eAttempt.correct / eAttempt.gradableAttempted) * 100)
          : null,
    };
  });

  const weakAreaEval = computeWeakAreaRecommendations(
    attempts,
    questions,
    taxonomy,
  );

  const overview: PracticeArenaOverviewStats = {
    totalPublishedQuestions: publishedQuestions.length,
    availableSubjectsCount: subjects.filter((s) => s.publishedQuestionCount > 0)
      .length,
    availableExamsCount: exams.filter((e) => e.publishedQuestionCount > 0)
      .length,
    totalAttemptsCount: attempts.length,
    completedAttemptsCount,
    inProgressAttemptsCount,
    uniqueQuestionsAttempted: attemptedQuestionIds.size,
    questionsAttemptedToday,
    overallAccuracyPercentage:
      totalGradableAttempted > 0
        ? roundTwo((totalCorrect / totalGradableAttempted) * 100)
        : null,
    averageScorePercentage:
      completedAttemptsCount > 0
        ? roundTwo(sumScorePct / completedAttemptsCount)
        : null,
    totalPracticeTimeMs,
    hasSufficientHistoryForWeakAreas:
      weakAreaEval.hasSufficientHistory &&
      weakAreaEval.recommendations.length > 0,
    weakAreas: weakAreaEval.recommendations,
  };

  return {
    overview,
    subjects,
    exams,
    attemptedQuestionIds,
  };
}
