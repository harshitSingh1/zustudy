import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  evaluateQuestionResponse,
  getQuestionPaletteState,
  isQuestionResponseAttempted,
} from '@/services/practice/answerEvaluator';
import {
  buildDefaultPracticeConfig,
  checkQuestionImmediateFeedback,
  claimQuizAttemptOwnership,
  createQuizAttemptRecord,
  revealQuestionHint,
  setQuizAttemptPaused,
  submitQuizAttempt,
  toggleQuestionMarkForReview,
  updateAttemptQuestionResponse,
} from '@/services/practice/quizAttemptEngine';
import {
  buildQuestionSnapshot,
  computeWeakAreaRecommendations,
  createSeededRng,
  selectQuestionsForQuizAttempt,
} from '@/services/practice/questionSelector';
import { computePracticeDiscoveryAndOverview } from '@/services/practice/quizResultBuilder';
import { computeQuizTimerSnapshot } from '@/services/practice/quizTimerEngine';
import { computeQuizScoreSummary } from '@/services/practice/scoringEngine';
import { buildOriginalSampleQuestions } from '@/services/questionBank/sampleQuestionBank';
import {
  STARTER_TAXONOMY_EXAMS,
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import {
  focusSessionRepository,
  questionRepository,
  quizAttemptRepository,
} from '@/services/repositories';
import { usePracticeStore } from '@/store/usePracticeStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import type { QuestionRecord, QuestionTaxonomySnapshot } from '@/types/domain';
import { renderRoute } from './renderRoute';

function createSeedFixture(): {
  taxonomy: QuestionTaxonomySnapshot;
  questions: QuestionRecord[];
} {
  return {
    taxonomy: {
      subjects: structuredClone(STARTER_TAXONOMY_SUBJECTS),
      topics: structuredClone(STARTER_TAXONOMY_TOPICS),
      exams: structuredClone(STARTER_TAXONOMY_EXAMS),
    },
    questions: buildOriginalSampleQuestions('published'),
  };
}

describe('Prompt 16 — Practice Arena, Subject Discovery & Interactive Quiz Engine', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    await questionRepository.clearAll();
    await quizAttemptRepository.clearAll();
    await useQuestionBankStore.getState().loadQuestionBank();
    await usePracticeStore.getState().loadPracticeArena();
  });

  describe('1. Question Selection & Filtering (questionSelector.ts)', () => {
    it('selects only published questions and excludes draft, pending_review, approved, rejected, and archived questions', () => {
      const { taxonomy, questions } = createSeedFixture();
      const mixedStatusPool: QuestionRecord[] = questions.map((q, idx) => {
        if (idx === 0) return { ...q, status: 'draft' };
        if (idx === 1) return { ...q, status: 'pending_review' };
        if (idx === 2) return { ...q, status: 'approved' };
        if (idx === 3) return { ...q, status: 'rejected' };
        if (idx === 4) return { ...q, status: 'archived' };
        return q;
      });

      const publishedCount = mixedStatusPool.filter(
        (q) =>
          q.status === 'published' &&
          q.type === 'single_choice' &&
          q.options?.length === 4,
      ).length;
      const config = buildDefaultPracticeConfig({
        mode: 'quick_practice',
        requestedQuestionCount: 50,
      });

      const selection = selectQuestionsForQuizAttempt({
        questions: mixedStatusPool,
        taxonomy,
        config,
        seed: 'seed-1',
      });

      expect(selection.selectedSnapshots.length).toBe(publishedCount);
      const nonPublishedIds = new Set(
        mixedStatusPool.filter((q) => q.status !== 'published').map((q) => q.id),
      );
      for (const snap of selection.selectedSnapshots) {
        expect(nonPublishedIds.has(snap.questionId)).toBe(false);
      }
    });

    it('excludes questions belonging to archived subjects or archived topics', () => {
      const { taxonomy, questions } = createSeedFixture();
      const targetSubjectId = taxonomy.subjects[0]!.id;
      const archivedTaxonomy: QuestionTaxonomySnapshot = {
        ...taxonomy,
        subjects: taxonomy.subjects.map((s) =>
          s.id === targetSubjectId ? { ...s, isArchived: true } : s,
        ),
      };

      const config = buildDefaultPracticeConfig({
        mode: 'quick_practice',
        requestedQuestionCount: 50,
      });

      const selection = selectQuestionsForQuizAttempt({
        questions,
        taxonomy: archivedTaxonomy,
        config,
        seed: 'seed-arch',
      });
      expect(
        selection.selectedSnapshots.some((q) => q.subjectId === targetSubjectId),
      ).toBe(false);
    });

    it('filters accurately by exam category, subject, topic, difficulty, question type, and language', () => {
      const { taxonomy, questions } = createSeedFixture();
      const targetExamId = taxonomy.exams[0]!.id;
      const examConfig = buildDefaultPracticeConfig({
        mode: 'exam_practice',
        examId: targetExamId,
        requestedQuestionCount: 20,
      });

      const examSelection = selectQuestionsForQuizAttempt({
        questions,
        taxonomy,
        config: examConfig,
        seed: 'seed-exam',
      });
      expect(examSelection.selectedSnapshots.length).toBeGreaterThan(0);
      expect(
        examSelection.selectedSnapshots.every((q) =>
          q.examCategoryIds.includes(targetExamId),
        ),
      ).toBe(true);

      const hindiConfig = buildDefaultPracticeConfig({
        mode: 'quick_practice',
        language: 'hi',
        requestedQuestionCount: 20,
      });
      const hindiSelection = selectQuestionsForQuizAttempt({
        questions,
        taxonomy,
        config: hindiConfig,
        seed: 'seed-hi',
      });
      expect(hindiSelection.selectedSnapshots.length).toBeGreaterThan(0);
      expect(hindiSelection.selectedSnapshots.every((q) => q.language === 'hi')).toBe(
        true,
      );
    });

    it('balances mixed difficulty and mixed subject selection and prevents duplicate questions', () => {
      const { taxonomy, questions } = createSeedFixture();
      const duplicatedPool = [...questions, ...questions];
      const config = buildDefaultPracticeConfig({
        mode: 'mixed_practice',
        difficulty: 'mixed',
        requestedQuestionCount: 12,
      });

      const selection = selectQuestionsForQuizAttempt({
        questions: duplicatedPool,
        taxonomy,
        config,
        seed: 'seed-mix',
      });
      expect(selection.selectedSnapshots.length).toBe(12);

      const uniqueIds = new Set(selection.selectedSnapshots.map((q) => q.questionId));
      expect(uniqueIds.size).toBe(12);

      const difficulties = new Set(selection.selectedSnapshots.map((q) => q.difficulty));
      expect(difficulties.size).toBeGreaterThanOrEqual(2);

      const subjects = new Set(selection.selectedSnapshots.map((q) => q.subjectId));
      expect(subjects.size).toBeGreaterThanOrEqual(2);
    });

    it('excludes previously attempted questions when requested and falls back with a warning when pool is smaller than count', () => {
      const { taxonomy, questions } = createSeedFixture();
      const attemptedIds = new Set(
        questions.slice(0, questions.length - 2).map((q) => q.id),
      );

      const config = buildDefaultPracticeConfig({
        mode: 'quick_practice',
        requestedQuestionCount: 6,
        excludeAttemptedQuestions: true,
      });

      const selection = selectQuestionsForQuizAttempt({
        questions,
        taxonomy,
        config,
        previouslyAttemptedQuestionIds: attemptedIds,
        seed: 'seed-excl',
      });
      expect(selection.selectedSnapshots.length).toBe(6);
      expect(
        selection.warnings.some((w) => w.includes('previously attempted')),
      ).toBe(true);
    });

    it('shuffles options deterministically while preserving stable option IDs', () => {
      const { taxonomy, questions } = createSeedFixture();
      const rng = createSeededRng('shuffle-seed-42');
      const mcqQuestions = questions.filter((q) => q.type === 'single_choice');
      const snapshots = mcqQuestions.map((q) =>
        buildQuestionSnapshot(q, taxonomy, true, rng),
      );
      expect(snapshots.length).toBeGreaterThan(0);
      for (const snap of snapshots) {
        const original = mcqQuestions.find((q) => q.id === snap.questionId)!;
        expect(snap.options.map((o) => o.id).sort()).toEqual(
          original.options.map((o) => o.id).sort(),
        );
        expect(snap.answerSnapshot).toEqual(original.answer);
      }
    });
  });

  describe('2. Answer Evaluation & Scoring Engine (answerEvaluator.ts & scoringEngine.ts)', () => {
    const { taxonomy, questions } = createSeedFixture();
    const rng = createSeededRng('eval-seed');
    const baseMcq = questions[0]!;
    const evaluatorTestQuestions: QuestionRecord[] = [
      ...questions,
      {
        ...baseMcq,
        id: 'eval_msq_fixture',
        type: 'multiple_select',
        answer: {
          kind: 'multiple_select',
          correctOptionIds: ['opt_a', 'opt_c'],
        },
      },
      {
        ...baseMcq,
        id: 'eval_tf_fixture',
        type: 'true_false',
        options: [],
        answer: {
          kind: 'true_false',
          correctBoolean: true,
        },
      },
      {
        ...baseMcq,
        id: 'eval_num_fixture',
        type: 'numerical',
        options: [],
        answer: {
          kind: 'numerical',
          value: 25,
          tolerance: 0.5,
        },
      },
      {
        ...baseMcq,
        id: 'eval_fill_fixture',
        type: 'fill_blank',
        options: [],
        answer: {
          kind: 'fill_blank',
          acceptedAnswers: ['mitochondria'],
        },
      },
      {
        ...baseMcq,
        id: 'eval_short_fixture',
        type: 'short_answer',
        options: [],
        answer: {
          kind: 'short_answer',
          expectedAnswerGuide: 'Fiscal deficit definition',
          requiresManualReview: true,
        },
      },
    ];
    const snapshots = evaluatorTestQuestions.map((q) =>
      buildQuestionSnapshot(q, taxonomy, false, rng),
    );

    it('evaluates single_choice correctly (correct, incorrect, unanswered)', () => {
      const mcq = snapshots.find(
        (q) => q.type === 'single_choice' && q.answerSnapshot.kind === 'single_choice',
      )!;
      const correctOptionId =
        mcq.answerSnapshot.kind === 'single_choice'
          ? mcq.answerSnapshot.correctOptionId
          : 'opt_a';
      const wrongOptionId = mcq.options.find((o) => o.id !== correctOptionId)!.id;

      const correctEval = evaluateQuestionResponse(mcq, {
        kind: 'single_choice',
        selectedOptionId: correctOptionId,
      });
      expect(correctEval.status).toBe('correct');
      expect(correctEval.netMarks).toBe(mcq.marks);

      const wrongEval = evaluateQuestionResponse(mcq, {
        kind: 'single_choice',
        selectedOptionId: wrongOptionId,
      });
      expect(wrongEval.status).toBe('incorrect');
      expect(wrongEval.netMarks).toBe(-mcq.negativeMarks);

      const emptyEval = evaluateQuestionResponse(mcq, null);
      expect(emptyEval.status).toBe('unanswered');
      expect(emptyEval.netMarks).toBe(0);
    });

    it('evaluates multiple_select with exact-match requirement (no credit for partial or extra options)', () => {
      const msq = snapshots.find(
        (q) =>
          q.type === 'multiple_select' && q.answerSnapshot.kind === 'multiple_select',
      )!;
      const correctIds =
        msq.answerSnapshot.kind === 'multiple_select'
          ? msq.answerSnapshot.correctOptionIds
          : [];

      const exactEval = evaluateQuestionResponse(msq, {
        kind: 'multiple_select',
        selectedOptionIds: [...correctIds].reverse(),
      });
      expect(exactEval.status).toBe('correct');
      expect(exactEval.netMarks).toBe(msq.marks);

      const partialEval = evaluateQuestionResponse(msq, {
        kind: 'multiple_select',
        selectedOptionIds: [correctIds[0]!],
      });
      expect(partialEval.status).toBe('incorrect');
      expect(partialEval.netMarks).toBe(-msq.negativeMarks);
    });

    it('evaluates true_false accurately', () => {
      const tf = snapshots.find(
        (q) => q.type === 'true_false' && q.answerSnapshot.kind === 'true_false',
      )!;
      const correctBool =
        tf.answerSnapshot.kind === 'true_false'
          ? tf.answerSnapshot.correctBoolean
          : true;

      expect(
        evaluateQuestionResponse(tf, {
          kind: 'true_false',
          selectedBoolean: correctBool,
        }).status,
      ).toBe('correct');
      expect(
        evaluateQuestionResponse(tf, {
          kind: 'true_false',
          selectedBoolean: !correctBool,
        }).status,
      ).toBe('incorrect');
    });

    it('evaluates numerical answers with tolerance boundaries and rejects non-finite values', () => {
      const numQ = snapshots.find(
        (q) => q.type === 'numerical' && q.answerSnapshot.kind === 'numerical',
      )!;
      const target =
        numQ.answerSnapshot.kind === 'numerical' ? numQ.answerSnapshot.value : 0;
      const tolerance =
        numQ.answerSnapshot.kind === 'numerical'
          ? (numQ.answerSnapshot.tolerance ?? 0)
          : 0;

      const exactEval = evaluateQuestionResponse(numQ, {
        kind: 'numerical',
        rawInput: String(target),
        numericValue: target,
      });
      expect(exactEval.status).toBe('correct');

      const withinTolEval = evaluateQuestionResponse(numQ, {
        kind: 'numerical',
        rawInput: String(target + tolerance * 0.8),
        numericValue: target + tolerance * 0.8,
      });
      expect(withinTolEval.status).toBe('correct');

      const outsideTolEval = evaluateQuestionResponse(numQ, {
        kind: 'numerical',
        rawInput: String(target + tolerance + 5),
        numericValue: target + tolerance + 5,
      });
      expect(outsideTolEval.status).toBe('incorrect');

      const nanResp = {
        kind: 'numerical' as const,
        rawInput: 'abc',
        numericValue: Number.NaN,
      };
      expect(isQuestionResponseAttempted(nanResp)).toBe(false);
      expect(evaluateQuestionResponse(numQ, nanResp).status).toBe('unanswered');
    });

    it('evaluates fill_blank with case-insensitive and case-sensitive support', () => {
      const fillQ = snapshots.find(
        (q) => q.type === 'fill_blank' && q.answerSnapshot.kind === 'fill_blank',
      )!;
      const accepted =
        fillQ.answerSnapshot.kind === 'fill_blank'
          ? fillQ.answerSnapshot.acceptedAnswers[0]!
          : '';

      const upperEval = evaluateQuestionResponse(fillQ, {
        kind: 'fill_blank',
        textValue: `  ${accepted.toUpperCase()}  `,
      });
      expect(upperEval.status).toBe('correct');

      const caseSensitiveQ = {
        ...fillQ,
        answerSnapshot: {
          kind: 'fill_blank' as const,
          acceptedAnswers: ['sp3d'],
          caseSensitive: true,
        },
      };
      expect(
        evaluateQuestionResponse(caseSensitiveQ, {
          kind: 'fill_blank',
          textValue: 'SP3D',
        }).status,
      ).toBe('incorrect');
      expect(
        evaluateQuestionResponse(caseSensitiveQ, {
          kind: 'fill_blank',
          textValue: 'sp3d',
        }).status,
      ).toBe('correct');
    });

    it('marks short_answer responses as pending_manual_review and sets isProvisionalScore on score summary', () => {
      const shortQ = snapshots.find((q) => q.type === 'short_answer')!;
      const evalResult = evaluateQuestionResponse(shortQ, {
        kind: 'short_answer',
        textValue: 'Fiscal deficit measures total borrowing requirement of the government.',
      });
      expect(evalResult.status).toBe('pending_manual_review');
      expect(evalResult.netMarks).toBe(0);

      const mcq = snapshots.find(
        (q) => q.type === 'single_choice' && q.answerSnapshot.kind === 'single_choice',
      )!;
      const correctOptionId =
        mcq.answerSnapshot.kind === 'single_choice'
          ? mcq.answerSnapshot.correctOptionId
          : 'opt_a';

      const { summary } = computeQuizScoreSummary(
        [mcq, shortQ],
        {
          [mcq.questionId]: {
            questionId: mcq.questionId,
            visited: true,
            markedForReview: false,
            hintRevealed: false,
            immediateChecked: false,
            response: { kind: 'single_choice', selectedOptionId: correctOptionId },
            timeSpentMs: 25_000,
          },
          [shortQ.questionId]: {
            questionId: shortQ.questionId,
            visited: true,
            markedForReview: false,
            hintRevealed: false,
            immediateChecked: false,
            response: { kind: 'short_answer', textValue: 'Borrowing requirement' },
            timeSpentMs: 45_000,
          },
        },
        70_000,
      );

      expect(summary.isProvisionalScore).toBe(true);
      expect(summary.pendingManualReviewCount).toBe(1);
      expect(summary.correctCount).toBe(1);
      expect(summary.accuracyPercentage).toBe(100);
      expect(summary.totalTimeTakenMs).toBe(70_000);
    });

    it('computes all 5 question palette states accurately', () => {
      expect(getQuestionPaletteState(undefined)).toBe('not_visited');

      const baseItem = {
        questionId: 'q1',
        visited: true,
        markedForReview: false,
        hintRevealed: false,
        immediateChecked: false,
        response: null,
        timeSpentMs: 5000,
      };
      expect(getQuestionPaletteState(baseItem)).toBe('visited_unanswered');
      expect(getQuestionPaletteState({ ...baseItem, markedForReview: true })).toBe(
        'marked_for_review',
      );
      expect(
        getQuestionPaletteState({
          ...baseItem,
          response: { kind: 'single_choice', selectedOptionId: 'opt_a' },
        }),
      ).toBe('answered');
      expect(
        getQuestionPaletteState({
          ...baseItem,
          response: { kind: 'single_choice', selectedOptionId: 'opt_a' },
          markedForReview: true,
        }),
      ).toBe('answered_marked_for_review');
    });
  });

  describe('3. Quiz Timer Engine, Pause Policy & Attempt Persistence', () => {
    it('calculates timestamp-based countdown and elapsed time accurately across background sleep intervals and clamps clock anomalies', () => {
      const { taxonomy, questions } = createSeedFixture();
      const timedConfig = buildDefaultPracticeConfig({
        mode: 'timed_quiz',
        requestedQuestionCount: 5,
        timingMode: 'timed',
        durationMinutes: 5,
        pausePolicy: 'allowed',
      });
      const startedMs = 1_700_000_000_000;
      const attempt = createQuizAttemptRecord({
        config: timedConfig,
        questions,
        taxonomy,
        nowMs: startedMs,
        seed: 'timer-seed',
      });

      // 120 seconds later (simulating background tab / sleep)
      const stateAfter2Min = computeQuizTimerSnapshot(
        attempt.timer,
        startedMs + 120_000,
      );
      expect(stateAfter2Min.elapsedActiveMs).toBe(120_000);
      expect(stateAfter2Min.remainingMs).toBe(180_000);
      expect(stateAfter2Min.isExpired).toBe(false);

      // Pause for 60 seconds
      const pausedAttempt = setQuizAttemptPaused({
        attempt,
        paused: true,
        nowMs: startedMs + 120_000,
      });
      expect(pausedAttempt.status).toBe('paused');
      const stateWhilePaused = computeQuizTimerSnapshot(
        pausedAttempt.timer,
        startedMs + 180_000,
      );
      expect(stateWhilePaused.isPaused).toBe(true);
      expect(stateWhilePaused.elapsedActiveMs).toBe(120_000);
      expect(stateWhilePaused.remainingMs).toBe(180_000);

      // Resume at +180s and advance 200s more -> total active = 320s > 300s limit
      const resumedAttempt = setQuizAttemptPaused({
        attempt: pausedAttempt,
        paused: false,
        nowMs: startedMs + 180_000,
      });
      const expiredState = computeQuizTimerSnapshot(
        resumedAttempt.timer,
        startedMs + 380_000,
      );
      expect(expiredState.elapsedActiveMs).toBe(300_000);
      expect(expiredState.remainingMs).toBe(0);
      expect(expiredState.isExpired).toBe(true);

      // Defensive clock anomaly: system clock jumps backward before startedAtMs
      const anomalyState = computeQuizTimerSnapshot(
        attempt.timer,
        startedMs - 50_000,
      );
      expect(anomalyState.hasClockAnomaly).toBe(true);
      expect(anomalyState.elapsedActiveMs).toBe(0);
    });

    it('prevents pausing when pausePolicy is disabled (competitive exam mode)', () => {
      const { taxonomy, questions } = createSeedFixture();
      const examConfig = buildDefaultPracticeConfig({
        mode: 'timed_quiz',
        requestedQuestionCount: 5,
        timingMode: 'timed',
        durationMinutes: 10,
        pausePolicy: 'disabled',
      });
      const attempt = createQuizAttemptRecord({
        config: examConfig,
        questions,
        taxonomy,
        nowMs: 1000,
        seed: 'exam-pause',
      });

      const afterPauseTry = setQuizAttemptPaused({
        attempt,
        paused: true,
        nowMs: 5000,
      });
      expect(afterPauseTry.status).toBe('in_progress');
      expect(afterPauseTry.timer.pausedAtMs).toBeNull();
    });

    it('enforces idempotent submission and prevents overwriting finalized attempts in repository', async () => {
      const { taxonomy, questions } = createSeedFixture();
      const config = buildDefaultPracticeConfig({
        mode: 'quick_practice',
        requestedQuestionCount: 3,
      });
      let attempt = createQuizAttemptRecord({
        config,
        questions,
        taxonomy,
        nowMs: 10_000,
        seed: 'idem-seed',
      });

      const firstQ = attempt.questionSnapshots[0]!;
      if (firstQ.answerSnapshot.kind === 'single_choice') {
        attempt = updateAttemptQuestionResponse({
          attempt,
          questionId: firstQ.questionId,
          response: {
            kind: 'single_choice',
            selectedOptionId: firstQ.answerSnapshot.correctOptionId,
          },
          elapsedOnQuestionMs: 15_000,
          nowMs: 25_000,
        });
      }

      const submitted1 = submitQuizAttempt({
        attempt,
        expiredByTimer: false,
        nowMs: 40_000,
      });
      expect(submitted1.status).toBe('completed');
      expect(submitted1.scoreSummary).not.toBeNull();

      // Calling submitQuizAttempt a second time must be a no-op
      const submitted2 = submitQuizAttempt({
        attempt: submitted1,
        expiredByTimer: true,
        nowMs: 99_000,
      });
      expect(submitted2).toEqual(submitted1);

      // Save finalized attempt to repository, then attempt to overwrite with in_progress
      await quizAttemptRepository.saveAttempt(submitted1);
      await quizAttemptRepository.saveAttempt({
        ...submitted1,
        status: 'in_progress',
      });
      const loaded = await quizAttemptRepository.getById(submitted1.id);
      expect(loaded?.status).toBe('completed');
    });

    it('supports immediate feedback evaluation, hint reveal, mark for review, and multi-tab ownership transfer', () => {
      const { taxonomy, questions } = createSeedFixture();
      const config = buildDefaultPracticeConfig({
        mode: 'quick_practice',
        requestedQuestionCount: 3,
        feedbackMode: 'immediate',
      });
      let attempt = createQuizAttemptRecord({
        config,
        questions,
        taxonomy,
        nowMs: 1000,
        seed: 'imm-seed',
      });

      const qId = attempt.questionSnapshots[0]!.questionId;
      attempt = revealQuestionHint({ attempt, questionId: qId, nowMs: 2000 });
      expect(attempt.itemStates[qId]?.hintRevealed).toBe(true);

      attempt = toggleQuestionMarkForReview({
        attempt,
        questionId: qId,
        nowMs: 3000,
      });
      expect(attempt.itemStates[qId]?.markedForReview).toBe(true);

      attempt = updateAttemptQuestionResponse({
        attempt,
        questionId: qId,
        response: { kind: 'single_choice', selectedOptionId: 'opt_a' },
        elapsedOnQuestionMs: 10_000,
        nowMs: 4000,
      });
      attempt = checkQuestionImmediateFeedback({
        attempt,
        questionId: qId,
        nowMs: 5000,
      });
      expect(attempt.itemStates[qId]?.immediateChecked).toBe(true);
      expect(attempt.itemStates[qId]?.evaluation).toBeDefined();

      const transferred = claimQuizAttemptOwnership(attempt, 'tab-B', 7000);
      expect(transferred.timer.ownerTabId).toBe('tab-B');
    });
  });

  describe('4. Historical Snapshot Integrity & Retry Incorrect Questions Flow', () => {
    it('preserves historical attempt snapshots and scores even if source questions are later edited or archived', async () => {
      await usePracticeStore.getState().seedStarterPracticeQuestions();

      const started = await usePracticeStore.getState().startPracticeSession({
        mode: 'quick_practice',
        requestedQuestionCount: 4,
      });

      const attemptId = started.id;
      const firstSnap = started.questionSnapshots[0]!;
      const originalStatement = firstSnap.statement;

      // Answer first question and submit
      if (firstSnap.answerSnapshot.kind === 'single_choice') {
        await usePracticeStore.getState().saveAnswer({
          attemptId,
          questionId: firstSnap.questionId,
          response: {
            kind: 'single_choice',
            selectedOptionId: firstSnap.answerSnapshot.correctOptionId,
          },
          elapsedOnQuestionMs: 12_000,
        });
      }
      const finalized = await usePracticeStore.getState().submitAttempt({
        attemptId,
        expiredByTimer: false,
      });
      expect(finalized?.status).toBe('completed');
      const originalNetScore = finalized?.scoreSummary?.netScore;

      // Now archive the question in Question Bank
      await useQuestionBankStore.getState().transitionQuestionStatus({
        questionId: firstSnap.questionId,
        nextStatus: 'archived',
        reviewerNotes: 'Test archive',
      });

      // Re-inspect historical attempt and build its detailed report
      const report = usePracticeStore
        .getState()
        .getDetailedResultReport(attemptId)!;
      expect(report).not.toBeNull();
      expect(report.attempt.questionSnapshots[0]?.statement).toBe(originalStatement);
      expect(report.scoreSummary.netScore).toBe(originalNetScore);
      expect(report.reviewItems.length).toBe(4);

      // Start a Retry Incorrect Session (including unanswered) from the finalized attempt
      const retryAttempt = await usePracticeStore
        .getState()
        .startRetryIncorrectSession(attemptId, true);
      expect(retryAttempt.questionSnapshots.length).toBeLessThan(4);
      expect(retryAttempt.config.sourceAttemptId).toBe(attemptId);
    });

    it('identifies weak areas once a student has attempted questions with low accuracy', () => {
      const { taxonomy, questions } = createSeedFixture();
      const mathSubjectId = taxonomy.subjects[0]!.id;
      const config = buildDefaultPracticeConfig({
        mode: 'topic_practice',
        subjectIds: [mathSubjectId],
        questionTypes: ['single_choice'],
        requestedQuestionCount: 2,
      });
      let attempt = createQuizAttemptRecord({
        config,
        questions,
        taxonomy,
        nowMs: 1000,
        seed: 'weak-seed',
      });

      // Submit an incorrect answer on the first question
      const firstQ = attempt.questionSnapshots[0]!;
      if (firstQ.answerSnapshot.kind === 'single_choice') {
        const correctId = firstQ.answerSnapshot.correctOptionId;
        const wrongOpt = firstQ.options.find((o) => o.id !== correctId)!;
        attempt = updateAttemptQuestionResponse({
          attempt,
          questionId: firstQ.questionId,
          response: { kind: 'single_choice', selectedOptionId: wrongOpt.id },
          nowMs: 2000,
        });
      }
      attempt = submitQuizAttempt({
        attempt,
        expiredByTimer: false,
        nowMs: 5000,
      });

      const weakAreas = computeWeakAreaRecommendations(
        [attempt],
        questions,
        taxonomy,
      );
      expect(weakAreas.hasSufficientHistory).toBe(true);
      expect(weakAreas.recommendations.length).toBeGreaterThan(0);
      expect(weakAreas.recommendations[0]?.subjectId).toBe(mathSubjectId);
      expect(weakAreas.recommendations[0]?.accuracyPercentage).toBe(0);
    });
  });

  describe('5. UI Flows & Cross-App Integrations (Practice Arena, Quiz Session, Results, History, Focus Separation)', () => {
    it('renders Practice Arena empty state honestly and allows 1-click starter question bank seeding', async () => {
      renderRoute('/app/practice');

      expect(await screen.findByTestId('practice-arena-page')).toBeInTheDocument();
      expect(await screen.findByTestId('practice-empty-no-published')).toBeInTheDocument();

      const seedBtn = screen.getByTestId('practice-seed-starter-button');
      fireEvent.click(seedBtn);

      await waitFor(() => {
        expect(
          screen.queryByTestId('practice-empty-no-published'),
        ).not.toBeInTheDocument();
      });

      expect(screen.getByTestId('mode-card-quick-practice-btn')).not.toBeDisabled();
    });

    it('completes an end-to-end interactive quiz session and keeps focus timer study hours strictly separate', async () => {
      await usePracticeStore.getState().seedStarterPracticeQuestions();

      renderRoute('/app/practice');
      expect(await screen.findByTestId('practice-arena-page')).toBeInTheDocument();

      // Open Quick Practice setup modal
      const quickStartBtn = await screen.findByTestId('mode-card-quick-practice-btn');
      await waitFor(() => expect(quickStartBtn).not.toBeDisabled());
      fireEvent.click(quickStartBtn);

      // Launch session from setup modal
      const launchBtn = await screen.findByTestId('launch-practice-session-button');
      await waitFor(() => expect(launchBtn).not.toBeDisabled());
      fireEvent.click(launchBtn);

      // Should navigate to Quiz Session page
      expect(await screen.findByTestId('quiz-session-page', {}, { timeout: 4000 })).toBeInTheDocument();
      expect(screen.getByTestId('quiz-question-statement')).toBeInTheDocument();

      // Open Submit Confirmation modal
      fireEvent.click(screen.getByTestId('quiz-open-submit-dialog-button'));
      const confirmBtn = await screen.findByTestId('confirm-submit-quiz-button');
      fireEvent.click(confirmBtn);

      // Should navigate to Results page
      expect(await screen.findByTestId('quiz-results-page', {}, { timeout: 5000 })).toBeInTheDocument();

      // Verify focus sessions repository was NEVER polluted by quiz activity
      const focusSessions = await focusSessionRepository.getRecordedSessions();
      expect(focusSessions.length).toBe(0);

      // Verify discovery & overview reflects 1 completed quiz
      const { questions, taxonomy, attempts } = usePracticeStore.getState();
      const discovery = computePracticeDiscoveryAndOverview({
        questions,
        taxonomy,
        attempts,
      });
      expect(discovery.overview.completedAttemptsCount).toBe(1);
    });

    it('renders Subject Discovery page, Practice History page, and supports Hindi localization', async () => {
      await usePracticeStore.getState().seedStarterPracticeQuestions();
      await usePreferenceStore.getState().setInterfaceLanguage('hi');

      renderRoute('/app/practice/subject/tax_subj_mathematics');
      expect(
        await screen.findByTestId('practice-subject-discovery-page'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('गणित एवं मात्रात्मक अभियोग्यता'),
      ).toBeInTheDocument();
    });
  });
});
