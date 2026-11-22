import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import {
  computeInitialRevisionSchedule,
  evaluateSpacedRepetitionReview,
  reopenMasteredSchedule,
  snoozeRevisionSchedule,
} from '@/services/revision/spacedRepetitionEngine';
import {
  captureMistakesFromFinalizedAttempt,
  manuallyAddQuestionToMistakeNotebook,
  toggleSavedQuestionBookmark,
} from '@/services/revision/mistakeCaptureEngine';
import {
  buildDueRevisionQueue,
  buildRevisionCalendarMonth,
  enrichNotebookItems,
  filterAndSortNotebookItems,
} from '@/services/revision/revisionQueueAndCalendarEngine';
import {
  buildTimetableBlocksForRevisionSelection,
  computePlannerRevisionSuggestions,
  computeRevisionAnalyticsSummary,
} from '@/services/revision/revisionInsightsEngine';
import { createDefaultRevisionPreferences } from '@/services/repositories/local/localRevisionRepository';
import { useRevisionStore } from '@/store/useRevisionStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import type {
  QuizAttemptRecord,
  QuizQuestionSnapshot,
} from '@/types/domain';
import { renderRoute } from './renderRoute';

function makeSnapshot(
  overrides: Partial<QuizQuestionSnapshot> = {},
): QuizQuestionSnapshot {
  return {
    questionId: overrides.questionId ?? 'q-phys-1',
    version: 1,
    type: overrides.type ?? 'single_choice',
    statement:
      overrides.statement ??
      'What is the SI unit of electric field intensity?',
    language: 'en',
    options: overrides.options ?? [
      { id: 'opt-a', text: 'Volt per meter (V/m)' },
      { id: 'opt-b', text: 'Tesla (T)' },
      { id: 'opt-c', text: 'Weber (Wb)' },
      { id: 'opt-d', text: 'Farad (F)' },
    ],
    optionOrderIds: ['opt-a', 'opt-b', 'opt-c', 'opt-d'],
    answerSnapshot: overrides.answerSnapshot ?? {
      kind: 'single_choice',
      correctOptionId: 'opt-a',
    },
    explanation:
      overrides.explanation ??
      'Electric field intensity E = -dV/dr, so its SI unit is V/m or N/C.',
    solutionSteps: 'Step 1: Recall E = F/q = V/d.',
    subjectId: overrides.subjectId ?? 'tax-subj-physics',
    subjectName: overrides.subjectName ?? 'Physics',
    topicId: overrides.topicId ?? 'tax-topic-electrostatics',
    topicName: overrides.topicName ?? 'Electrostatics',
    subtopicId: null,
    examCategoryIds: overrides.examCategoryIds ?? ['tax-exam-jee'],
    examNames: ['JEE Main'],
    difficulty: overrides.difficulty ?? 'medium',
    marks: 4,
    negativeMarks: 1,
    estimatedSeconds: 90,
    tags: ['electrostatics', 'units'],
  };
}

function makeFinalizedAttempt(params: {
  id: string;
  submittedAt: string;
  snapshots: QuizQuestionSnapshot[];
  responses: Record<
    string,
    {
      response: QuizAttemptRecord['itemStates'][string]['response'];
      status: 'correct' | 'incorrect' | 'unanswered' | 'pending_manual_review';
    }
  >;
}): QuizAttemptRecord {
  const itemStates: QuizAttemptRecord['itemStates'] = {};
  for (const snap of params.snapshots) {
    const entry = params.responses[snap.questionId] ?? {
      response: null,
      status: 'unanswered',
    };
    itemStates[snap.questionId] = {
      questionId: snap.questionId,
      visited: true,
      markedForReview: false,
      hintRevealed: false,
      immediateChecked: false,
      response: entry.response,
      evaluation: {
        questionId: snap.questionId,
        status: entry.status,
        isAttempted: entry.status !== 'unanswered',
        isCorrect: entry.status === 'correct',
        requiresManualReview: entry.status === 'pending_manual_review',
        maxMarks: 4,
        negativeMarks: 1,
        marksAwarded: entry.status === 'correct' ? 4 : 0,
        negativeMarksDeducted: entry.status === 'incorrect' ? 1 : 0,
        netMarks:
          entry.status === 'correct' ? 4 : entry.status === 'incorrect' ? -1 : 0,
      },
      timeSpentMs: 12000,
      lastAnsweredAt: params.submittedAt,
    };
  }

  return {
    id: params.id,
    userId: 'local-student',
    config: {
      mode: 'quick_practice',
      title: 'Physics Electrostatics Quiz',
      subjectIds: ['tax-subj-physics'],
      difficulty: 'mixed',
      questionTypes: ['single_choice', 'short_answer'],
      language: 'all',
      requestedQuestionCount: params.snapshots.length,
      timingMode: 'untimed',
      durationMinutes: null,
      pausePolicy: 'allowed',
      feedbackMode: 'review_at_end',
      shuffleQuestions: false,
      shuffleOptions: false,
      excludeAttemptedQuestions: false,
    },
    status: 'completed',
    currentQuestionIndex: 0,
    questionIds: params.snapshots.map((s) => s.questionId),
    questionSnapshots: params.snapshots,
    itemStates,
    timer: {
      timingMode: 'untimed',
      pausePolicy: 'allowed',
      configuredDurationMs: null,
      startedAtMs: 1000,
      lastTransitionAtMs: 2000,
      lastHeartbeatAtMs: 2000,
      pausedAtMs: null,
      accumulatedPausedMs: 0,
      accumulatedElapsedMs: 20000,
      submittedAtMs: 21000,
      expiredByTimer: false,
      ownerTabId: 'tab-1',
      hasClockAnomaly: false,
    },
    scoreSummary: {
      totalQuestions: params.snapshots.length,
      attemptedCount: Object.values(params.responses).filter(
        (r) => r.status !== 'unanswered',
      ).length,
      correctCount: Object.values(params.responses).filter(
        (r) => r.status === 'correct',
      ).length,
      incorrectCount: Object.values(params.responses).filter(
        (r) => r.status === 'incorrect',
      ).length,
      unansweredCount: Object.values(params.responses).filter(
        (r) => r.status === 'unanswered',
      ).length,
      pendingManualReviewCount: Object.values(params.responses).filter(
        (r) => r.status === 'pending_manual_review',
      ).length,
      markedForReviewCount: 0,
      totalPossibleMarks: params.snapshots.length * 4,
      autoGradablePossibleMarks: params.snapshots.length * 4,
      marksEarned: 0,
      negativeMarksDeducted: 1,
      netScore: -1,
      scorePercentage: 0,
      accuracyPercentage: 0,
      isProvisionalScore: false,
      totalTimeTakenMs: 20000,
      averageTimePerAttemptedMs: 10000,
    },
    selectionWarnings: [],
    startedAt: params.submittedAt,
    submittedAt: params.submittedAt,
    createdAt: params.submittedAt,
    updatedAt: params.submittedAt,
  };
}

describe('Prompt 17: Mistake Notebook, Saved Questions & Smart Revision Centre', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('automatically captures only evaluated incorrect questions and ignores correct, unanswered, and pending_manual_review questions', () => {
    const qIncorrect = makeSnapshot({ questionId: 'q-wrong' });
    const qCorrect = makeSnapshot({ questionId: 'q-right' });
    const qUnanswered = makeSnapshot({ questionId: 'q-unanswered' });
    const qShortPending = makeSnapshot({
      questionId: 'q-short',
      type: 'short_answer',
      answerSnapshot: {
        kind: 'short_answer',
        expectedAnswerGuide: 'State Gauss Law.',
        requiresManualReview: true,
      },
    });

    const attempt = makeFinalizedAttempt({
      id: 'attempt-1',
      submittedAt: '2026-11-05T10:00:00.000Z',
      snapshots: [qIncorrect, qCorrect, qUnanswered, qShortPending],
      responses: {
        'q-wrong': {
          response: { kind: 'single_choice', selectedOptionId: 'opt-b' },
          status: 'incorrect',
        },
        'q-right': {
          response: { kind: 'single_choice', selectedOptionId: 'opt-a' },
          status: 'correct',
        },
        'q-unanswered': {
          response: null,
          status: 'unanswered',
        },
        'q-short': {
          response: { kind: 'short_answer', textValue: 'Flux is q/epsilon0' },
          status: 'pending_manual_review',
        },
      },
    });

    const prefs = createDefaultRevisionPreferences();
    const res = captureMistakesFromFinalizedAttempt({
      attempt,
      existingEntries: [],
      existingSchedules: [],
      existingSaved: [],
      preferences: prefs,
      todayDateKey: '2026-11-05',
    });

    expect(res.entries).toHaveLength(1);
    expect(res.entries[0]?.sourceQuestionId).toBe('q-wrong');
    expect(res.entries[0]?.mistakeCount).toBe(1);
    expect(res.entries[0]?.formattedLastSubmittedAnswer).toBe('Tesla (T)');
    expect(res.schedules).toHaveLength(1);
    expect(res.schedules[0]?.dueDate).toBe('2026-11-06'); // +1 day initial interval

    // Reprocessing the exact same finalized attempt is 100% idempotent
    const secondPass = captureMistakesFromFinalizedAttempt({
      attempt,
      existingEntries: res.entries,
      existingSchedules: res.schedules,
      existingSaved: res.saved,
      preferences: prefs,
      todayDateKey: '2026-11-05',
    });
    expect(secondPass.entries).toHaveLength(1);
    expect(secondPass.entries[0]?.mistakeCount).toBe(1);
    expect(secondPass.newlyCapturedEntryIds).toHaveLength(0);
    expect(secondPass.updatedEntryIds).toHaveLength(0);
  });

  it('increments mistakeCount, preserves firstMistakenAt, and resets schedule to 1-day interval on a new repeated mistake attempt', () => {
    const q = makeSnapshot({ questionId: 'q-repeat' });
    const prefs = createDefaultRevisionPreferences();

    const attempt1 = makeFinalizedAttempt({
      id: 'attempt-1',
      submittedAt: '2026-11-01T09:00:00.000Z',
      snapshots: [q],
      responses: {
        'q-repeat': {
          response: { kind: 'single_choice', selectedOptionId: 'opt-b' },
          status: 'incorrect',
        },
      },
    });

    const pass1 = captureMistakesFromFinalizedAttempt({
      attempt: attempt1,
      existingEntries: [],
      existingSchedules: [],
      existingSaved: [],
      preferences: prefs,
      todayDateKey: '2026-11-01',
    });

    // Advance schedule via an easy review on 2026-11-02 (1d -> 3d)
    const rev1 = evaluateSpacedRepetitionReview({
      schedule: pass1.schedules[0]!,
      outcome: 'remembered_easily',
      todayDateKey: '2026-11-02',
      nowIso: '2026-11-02T10:00:00.000Z',
    });
    expect(rev1.updatedSchedule.intervalDays).toBe(3);

    // Student gets the same question wrong in a second quiz on 2026-11-04
    const attempt2 = makeFinalizedAttempt({
      id: 'attempt-2',
      submittedAt: '2026-11-04T15:00:00.000Z',
      snapshots: [q],
      responses: {
        'q-repeat': {
          response: { kind: 'single_choice', selectedOptionId: 'opt-c' },
          status: 'incorrect',
        },
      },
    });

    const pass2 = captureMistakesFromFinalizedAttempt({
      attempt: attempt2,
      existingEntries: pass1.entries,
      existingSchedules: [rev1.updatedSchedule],
      existingSaved: pass1.saved,
      preferences: prefs,
      todayDateKey: '2026-11-04',
    });

    expect(pass2.entries).toHaveLength(1);
    const updatedEntry = pass2.entries[0]!;
    expect(updatedEntry.mistakeCount).toBe(2);
    expect(updatedEntry.firstMistakenAt).toBe('2026-11-01T09:00:00.000Z');
    expect(updatedEntry.lastMistakenAt).toBe('2026-11-04T15:00:00.000Z');
    expect(updatedEntry.mistakeHistory).toHaveLength(2);

    const updatedSched = pass2.schedules[0]!;
    expect(updatedSched.intervalDays).toBe(1);
    expect(updatedSched.dueDate).toBe('2026-11-05');
    // Past review history is preserved!
    expect(updatedSched.reviewHistory).toHaveLength(1);
  });

  it('progresses spaced-repetition intervals across 1 -> 3 -> 7 -> 14 -> 30 -> mastered and handles difficulty, failure, leap years, and reopen', () => {
    // Leap year boundary check: 2024-02-28 + 1 day = 2024-02-29
    let sched = computeInitialRevisionSchedule({
      scheduleId: 'sched-1',
      notebookEntryId: 'nb-1',
      sourceQuestionId: 'q-1',
      initialMistakeAtIso: '2024-02-28T10:00:00.000Z',
      todayDateKey: '2024-02-28',
    });
    expect(sched.dueDate).toBe('2024-02-29');
    expect(sched.intervalDays).toBe(1);

    // Step 1 -> 3 days
    sched = evaluateSpacedRepetitionReview({
      schedule: sched,
      outcome: 'remembered_easily',
      todayDateKey: '2024-02-29',
      nowIso: '2024-02-29T10:00:00.000Z',
    }).updatedSchedule;
    expect(sched.intervalDays).toBe(3);
    expect(sched.dueDate).toBe('2024-03-03');

    // Step 3 -> 7 days
    sched = evaluateSpacedRepetitionReview({
      schedule: sched,
      outcome: 'remembered_easily',
      todayDateKey: '2024-03-03',
      nowIso: '2024-03-03T10:00:00.000Z',
    }).updatedSchedule;
    expect(sched.intervalDays).toBe(7);
    expect(sched.dueDate).toBe('2024-03-10');

    // Remembered with difficulty at 7d steps back one interval to 3d
    sched = evaluateSpacedRepetitionReview({
      schedule: sched,
      outcome: 'remembered_with_difficulty',
      todayDateKey: '2024-03-10',
      nowIso: '2024-03-10T10:00:00.000Z',
    }).updatedSchedule;
    expect(sched.intervalDays).toBe(3);
    expect(sched.dueDate).toBe('2024-03-13');

    // Didn't remember resets to 1d
    sched = evaluateSpacedRepetitionReview({
      schedule: sched,
      outcome: 'did_not_remember',
      todayDateKey: '2024-03-13',
      nowIso: '2024-03-13T10:00:00.000Z',
    }).updatedSchedule;
    expect(sched.intervalDays).toBe(1);
    expect(sched.dueDate).toBe('2024-03-14');

    // Advance 1 -> 3 -> 7 -> 14 -> 30 -> mastered
    const dates = ['2024-03-14', '2024-03-17', '2024-03-24', '2024-04-07'];
    const expectedIntervals = [3, 7, 14, 30];
    dates.forEach((d, idx) => {
      sched = evaluateSpacedRepetitionReview({
        schedule: sched,
        outcome: 'remembered_easily',
        todayDateKey: d,
        nowIso: `${d}T10:00:00.000Z`,
      }).updatedSchedule;
      expect(sched.intervalDays).toBe(expectedIntervals[idx]);
      expect(sched.status).toBe('upcoming');
    });

    // Completing the 30-day review easily marks it as mastered!
    sched = evaluateSpacedRepetitionReview({
      schedule: sched,
      outcome: 'remembered_easily',
      todayDateKey: '2024-05-07',
      nowIso: '2024-05-07T10:00:00.000Z',
    }).updatedSchedule;
    expect(sched.status).toBe('mastered');

    // Reopening a mastered schedule resets to active due without losing reviewHistory
    const historyLenBefore = sched.reviewHistory.length;
    const reopened = reopenMasteredSchedule(
      sched,
      '2024-05-10',
      undefined,
      '2024-05-10T10:00:00.000Z',
    );
    expect(reopened.status).toBe('due');
    expect(reopened.intervalDays).toBe(1);
    expect(reopened.reviewHistory).toHaveLength(historyLenBefore);

    // Snoozing a schedule moves dueDate forward
    const snoozed = snoozeRevisionSchedule(
      reopened,
      3,
      '2024-05-10',
      '2024-05-10T11:00:00.000Z',
    );
    expect(snoozed.status).toBe('snoozed');
    expect(snoozed.dueDate).toBe('2024-05-13');
  });

  it('supports Saved Questions bookmarking and explicit Add to Revision without duplicating saved records', () => {
    const snap = makeSnapshot({ questionId: 'q-saved-1' });
    const prefs = createDefaultRevisionPreferences();

    const saveRes = toggleSavedQuestionBookmark({
      snapshot: snap,
      tags: ['formula', 'important'],
      personalNote: 'Important Gauss law formula',
      existingSaved: [],
      existingEntries: [],
    });

    expect(saveRes.isSaved).toBe(true);
    expect(saveRes.saved).toHaveLength(1);
    expect(saveRes.entries).toHaveLength(0); // Not automatically added to revision!

    // Explicit Add to Revision links a schedule and notebook entry without duplicating saved record
    const addRevRes = manuallyAddQuestionToMistakeNotebook({
      snapshot: snap,
      captureSource: 'manual_from_saved',
      personalNote: saveRes.saved[0]?.personalNote,
      existingEntries: saveRes.entries,
      existingSchedules: [],
      existingSaved: saveRes.saved,
      preferences: prefs,
      todayDateKey: '2026-11-05',
    });

    expect(addRevRes.entries).toHaveLength(1);
    expect(addRevRes.schedules).toHaveLength(1);
    expect(addRevRes.saved).toHaveLength(1);
    expect(addRevRes.saved[0]?.linkedNotebookEntryId).toBe(
      addRevRes.entry.id,
    );
  });

  it('prioritizes overdue and repeated mistakes in DueRevisionQueue and computes calendar, insights, and non-duplicate planner timetable blocks', () => {
    const prefs = createDefaultRevisionPreferences();
    const qOverdue = makeSnapshot({
      questionId: 'q-overdue',
      topicId: 't-1',
      topicName: 'Capacitors',
    });
    const qDueTodayRepeated = makeSnapshot({
      questionId: 'q-due-repeated',
      topicId: 't-2',
      topicName: 'Current Electricity',
    });

    const nb1 = manuallyAddQuestionToMistakeNotebook({
      snapshot: qOverdue,
      existingEntries: [],
      existingSchedules: [],
      existingSaved: [],
      preferences: prefs,
      nowIso: '2026-11-01T10:00:00.000Z',
      todayDateKey: '2026-11-01',
    });

    const nb2 = manuallyAddQuestionToMistakeNotebook({
      snapshot: qDueTodayRepeated,
      existingEntries: nb1.entries,
      existingSchedules: nb1.schedules,
      existingSaved: nb1.saved,
      preferences: prefs,
      nowIso: '2026-11-04T10:00:00.000Z',
      todayDateKey: '2026-11-04',
    });
    // Make qDueTodayRepeated have mistakeCount = 3
    nb2.entries = nb2.entries.map((e) =>
      e.sourceQuestionId === 'q-due-repeated' ? { ...e, mistakeCount: 3 } : e,
    );

    const queue = buildDueRevisionQueue(
      nb2.entries,
      nb2.schedules,
      nb2.saved,
      '2026-11-05',
    );
    expect(queue.overdue).toHaveLength(1);
    expect(queue.dueToday).toHaveLength(1);
    // Overdue comes before dueToday in actionableQueue
    expect(queue.actionableQueue[0]?.entry.sourceQuestionId).toBe('q-overdue');
    expect(queue.actionableQueue[1]?.entry.sourceQuestionId).toBe(
      'q-due-repeated',
    );

    // Filter repeated mistakes only
    const enriched = enrichNotebookItems(
      nb2.entries,
      nb2.schedules,
      nb2.saved,
      '2026-11-05',
    );
    const repeatedOnly = filterAndSortNotebookItems(enriched, {
      searchQuery: '',
      subjectId: 'all',
      topicId: 'all',
      subtopicId: 'all',
      examId: 'all',
      difficulty: 'all',
      questionType: 'all',
      status: 'all_active',
      repeatedOnly: true,
      bookmarkedOnly: false,
      hasNotesOnly: false,
      sortBy: 'highest_mistake_count',
    });
    expect(repeatedOnly).toHaveLength(1);
    expect(repeatedOnly[0]?.entry.sourceQuestionId).toBe('q-due-repeated');

    // Calendar month check
    const calMonth = buildRevisionCalendarMonth(
      '2026-11-05',
      nb2.entries,
      nb2.schedules,
      nb2.saved,
      '2026-11-05',
    );
    const nov2Cell = calMonth.cells.find((c) => c.dateKey === '2026-11-02');
    const nov5Cell = calMonth.cells.find((c) => c.dateKey === '2026-11-05');
    expect(nov2Cell?.overdueCount).toBe(1);
    expect(nov5Cell?.dueCount).toBe(1);

    // Weak areas & insights check
    const analytics = computeRevisionAnalyticsSummary({
      entries: nb2.entries,
      schedules: nb2.schedules,
      saved: nb2.saved,
      todayDateKey: '2026-11-05',
    });
    expect(analytics.totalDueNowCount).toBe(2);
    expect(analytics.repeatedMistakesCount).toBe(1);
    expect(analytics.weakTopics.length).toBeGreaterThanOrEqual(2);

    // Planner suggestions & non-duplicate timetable scheduling
    const suggestions = computePlannerRevisionSuggestions({
      entries: nb2.entries,
      schedules: nb2.schedules,
      saved: nb2.saved,
      preferences: prefs,
      todayDateKey: '2026-11-05',
    });
    expect(suggestions.length).toBe(2);

    const firstSchedulePass = buildTimetableBlocksForRevisionSelection({
      selectedSuggestions: suggestions,
      existingBlocks: [],
      studentSubjects: [],
      targetDateKey: '2026-11-05',
    });
    expect(firstSchedulePass.newBlocks).toHaveLength(2);

    const secondSchedulePass = buildTimetableBlocksForRevisionSelection({
      selectedSuggestions: suggestions,
      existingBlocks: firstSchedulePass.newBlocks,
      studentSubjects: [],
      targetDateKey: '2026-11-05',
    });
    expect(secondSchedulePass.newBlocks).toHaveLength(0);
    expect(secondSchedulePass.skippedDuplicateSuggestionIds).toHaveLength(2);
  });

  it('renders Revision Centre, Mistake Notebook, Saved Questions, and Interactive Due Recall Session routes and records spaced-repetition outcomes', async () => {
    const snap = makeSnapshot({
      questionId: 'q-ui-1',
      statement: 'State the dimensional formula of Planck constant.',
    });

    await useRevisionStore.getState().manuallyAddQuestionToNotebook({
      snapshot: snap,
      attemptTitle: 'Physics Mock 1',
      response: { kind: 'single_choice', selectedOptionId: 'opt-b' },
      evaluationStatus: 'incorrect',
      personalNote: 'Remember E = h * f',
    });

    // Make the schedule due today so it appears in the actionable queue
    const { revisionRepository } = await import('@/services/repositories');
    const { formatLocalDateKey } = await import(
      '@/services/timetable/recurrenceEngine'
    );
    const todayKey = formatLocalDateKey(new Date());
    const schedules = useRevisionStore.getState().schedules.map((s) => ({
      ...s,
      dueDate: todayKey,
      status: 'due' as const,
    }));
    await revisionRepository.saveSchedules(schedules);
    useRevisionStore.setState({ schedules });

    await usePracticeStore.getState().loadPracticeArena();

    const { unmount } = renderRoute('/app/revision/notebook');

    // 1. Verify Mistake Notebook Page renders the captured question
    await waitFor(() => {
      expect(screen.getByTestId('revision-centre-page')).toBeInTheDocument();
    });
    expect(
      screen.getByText('State the dimensional formula of Planck constant.'),
    ).toBeInTheDocument();

    unmount();

    // 2. Navigate to Due Revision Page and run an interactive recall session
    renderRoute('/app/revision/due');
    await waitFor(() => {
      expect(screen.getByTestId('revision-centre-page')).toBeInTheDocument();
    });

    const startBtn = screen.getByTestId('due-page-start-session-btn');
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(
        screen.getByTestId('revision-active-recall-session'),
      ).toBeInTheDocument();
    });

    // Reveal the answer & explanation
    const revealBtn = screen.getByTestId('revision-reveal-answer-btn');
    fireEvent.click(revealBtn);

    await waitFor(() => {
      expect(
        screen.getByTestId('revision-revealed-solution-panel'),
      ).toBeInTheDocument();
    });

    // Revealing without attempting records a failed recall; the legacy
    // test-id below belongs to the Next / Finish button, not an Easy outcome.
    const finishBtn = screen.getByTestId('outcome-remembered-easily-btn');
    fireEvent.click(finishBtn);

    await waitFor(() => {
      expect(
        screen.getByTestId('revision-session-summary'),
      ).toBeInTheDocument();
    });

    // Revealing the solution is NOT evidence of remembering. The schedule
    // must remain at a one-day interval and record the unsuccessful review.
    const updatedSched = useRevisionStore
      .getState()
      .schedules.find((s) => s.sourceQuestionId === 'q-ui-1');
    expect(updatedSched?.intervalDays).toBe(1);
    expect(updatedSched?.reviewCount).toBe(1);
    expect(updatedSched?.lastReviewOutcome).toBe('did_not_remember');
  });
});
