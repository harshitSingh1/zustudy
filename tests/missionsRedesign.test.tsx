import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { formatLocalDateKey } from '@/services/analytics/dateRangeUtils';
import {
  formatMissionProgressDisplay,
  generateDailyMissionsForDate,
  generateWeeklyMissionsForWeek,
  getMissionXpReward,
  recomputeMissionsProgress,
  resolveRealisticWeeklyChallengeMinutes,
  type MissionProgressFormatLabels,
} from '@/services/consistency/missionEngine';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useFocusStore } from '@/store/useFocusStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { GoalRecord } from '@/types/domain';
import { renderRoute } from './renderRoute';

const EN_LABELS: MissionProgressFormatLabels = {
  unitLabels: {
    minutes: 'min',
    sessions: 'sessions',
    subjects: 'subjects',
    topics: 'topics',
    days: 'days',
    questions: 'questions',
    reviews: 'reviews',
  },
  completedLabel: 'Completed',
};

describe('ZUSTUDY — Missions Page Fantasy Quest Board Redesign', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    useOnboardingStore.getState().resetStoreForTests();
    useSubjectStore.getState().resetStoreForTests();
    await useDashboardStore.getState().resetDashboardData();
    await useConsistencyStore.getState().resetConsistencyForTests();
  });

  it('formats mission progress accurately without malformed percentage concatenation or >100% overflow', () => {
    const studyTimeProgress = formatMissionProgressDisplay(
      {
        currentValue: 35,
        targetValue: 90,
        unit: 'minutes',
        status: 'in_progress',
      },
      EN_LABELS,
    );
    expect(studyTimeProgress.displayString).toBe('35 / 90 min · 39%');
    expect(studyTimeProgress.percentage).toBe(39);

    const sessionsProgress = formatMissionProgressDisplay(
      {
        currentValue: 1,
        targetValue: 2,
        unit: 'sessions',
        status: 'in_progress',
      },
      EN_LABELS,
    );
    expect(sessionsProgress.displayString).toBe('1 / 2 sessions · 50%');

    const completedSubjectProgress = formatMissionProgressDisplay(
      {
        currentValue: 45,
        targetValue: 45,
        unit: 'minutes',
        status: 'completed',
      },
      EN_LABELS,
    );
    expect(completedSubjectProgress.displayString).toBe(
      '45 / 45 min · Completed',
    );
    expect(completedSubjectProgress.percentage).toBe(100);

    const multiSubjectProgress = formatMissionProgressDisplay(
      {
        currentValue: 2,
        targetValue: 3,
        unit: 'subjects',
        status: 'in_progress',
      },
      EN_LABELS,
    );
    expect(multiSubjectProgress.displayString).toBe('2 / 3 subjects · 67%');

    // Guard against zero target or overflow (>100%)
    const overflowProgress = formatMissionProgressDisplay(
      {
        currentValue: 180,
        targetValue: 0,
        unit: 'minutes',
        status: 'in_progress',
      },
      EN_LABELS,
    );
    expect(overflowProgress.percentage).toBe(100);
    expect(overflowProgress.displayString).not.toContain('NaN');
    expect(overflowProgress.displayString).not.toContain('Infinity');
  });

  it('reconciles realistic weekly study-time challenge targets and never assigns an unconfigured 1,440m target for a 60m daily goal', () => {
    const dailyGoal60: GoalRecord = {
      id: 'g-daily-60',
      userId: DEMO_USER_ID,
      type: 'daily_study_time',
      title: 'Daily Study Goal',
      frequency: 'daily',
      targetValue: 60,
      status: 'active',
      startDate: '2026-11-10',
      history: [],
      source: 'user',
      createdAt: '2026-11-10T08:00:00.000Z',
      updatedAt: '2026-11-10T08:00:00.000Z',
    };

    const weeklyTargetFor60 = resolveRealisticWeeklyChallengeMinutes({
      goals: [dailyGoal60],
      profile: useOnboardingStore.getState().profile, // has default 1440 weeklyStudyMinutes in uncompleted draft
      preferences: null,
    });

    expect(weeklyTargetFor60).toBeGreaterThanOrEqual(240);
    expect(weeklyTargetFor60).toBeLessThanOrEqual(360);
    expect(weeklyTargetFor60).not.toBe(1440);

    const dailyGoal120: GoalRecord = {
      ...dailyGoal60,
      id: 'g-daily-120',
      targetValue: 120,
    };
    const weeklyTargetFor120 = resolveRealisticWeeklyChallengeMinutes({
      goals: [dailyGoal120],
      profile: useOnboardingStore.getState().profile,
      preferences: null,
    });
    expect(weeklyTargetFor120).toBeGreaterThanOrEqual(480);
    expect(weeklyTargetFor120).toBeLessThanOrEqual(600);
  });

  it('always generates 4 Daily Quests and 4 Weekly Challenges and evaluates Practice and Revision quests from real records', () => {
    const refDate = '2026-11-10';
    const daily = generateDailyMissionsForDate({
      userId: DEMO_USER_ID,
      referenceDateKey: refDate,
      profile: null,
      subjects: [],
      topics: [],
      masterBlocks: [],
      goals: [],
      preferences: null,
      comebackState: null,
      revisionSchedules: [
        {
          id: 'rev-1',
          notebookEntryId: 'nb-1',
          sourceQuestionId: 'q-1',
          currentIntervalIndex: 0,
          intervalDays: 1,
          dueDate: refDate,
          snoozedUntilDate: null,
          lastReviewedAt: null,
          reviewCount: 0,
          consecutiveSuccessfulReviews: 0,
          lastReviewOutcome: null,
          status: 'due',
          reviewHistory: [],
          createdAt: `${refDate}T08:00:00.000Z`,
          updatedAt: `${refDate}T08:00:00.000Z`,
        },
      ],
    });

    expect(daily).toHaveLength(4);
    expect(daily.some((m) => m.category === 'revision_items')).toBe(true);
    expect(daily.some((m) => m.category === 'practice_questions')).toBe(true);

    const weekly = generateWeeklyMissionsForWeek({
      userId: DEMO_USER_ID,
      referenceDateKey: refDate,
      profile: null,
      subjects: [],
      goals: [],
      preferences: null,
    });
    expect(weekly).toHaveLength(4);

    // Evaluate progress when a practice quiz attempt with 5 answered questions and 1 revision review are recorded
    const recomputed = recomputeMissionsProgress({
      missions: daily,
      allValidSlices: [],
      topics: [],
      goals: [],
      profile: null,
      preferences: null,
      comebackState: null,
      referenceDateKey: refDate,
      quizAttempts: [
        {
          id: 'att-1',
          userId: DEMO_USER_ID,
          status: 'completed',
          config: {
            title: 'Quick Practice',
            mode: 'quick_practice',
            subjectIds: ['sub-math'],
            difficulty: 'mixed',
            questionTypes: [],
            language: 'en',
            requestedQuestionCount: 5,
            timingMode: 'untimed',
            durationMinutes: null,
            pausePolicy: 'allowed',
            feedbackMode: 'immediate',
            shuffleQuestions: false,
            shuffleOptions: false,
            excludeAttemptedQuestions: false,
          },
          questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
          questionSnapshots: [],
          itemStates: {},
          currentQuestionIndex: 0,
          timer: {
            timingMode: 'untimed',
            pausePolicy: 'allowed',
            configuredDurationMs: null,
            startedAtMs: 1_000_000,
            lastTransitionAtMs: 1_600_000,
            lastHeartbeatAtMs: 1_600_000,
            pausedAtMs: null,
            accumulatedPausedMs: 0,
            accumulatedElapsedMs: 600_000,
            submittedAtMs: 1_600_000,
            expiredByTimer: false,
            ownerTabId: 'tab-1',
            hasClockAnomaly: false,
          },
          selectionWarnings: [],
          startedAt: `${refDate}T10:00:00.000Z`,
          submittedAt: `${refDate}T10:10:00.000Z`,
          createdAt: `${refDate}T10:00:00.000Z`,
          updatedAt: `${refDate}T10:10:00.000Z`,
          scoreSummary: {
            totalQuestions: 5,
            attemptedCount: 5,
            unansweredCount: 0,
            correctCount: 4,
            incorrectCount: 1,
            pendingManualReviewCount: 0,
            markedForReviewCount: 0,
            totalPossibleMarks: 20,
            autoGradablePossibleMarks: 20,
            marksEarned: 16,
            negativeMarksDeducted: 1,
            netScore: 15,
            scorePercentage: 75,
            accuracyPercentage: 80,
            isProvisionalScore: false,
            totalTimeTakenMs: 600_000,
            averageTimePerAttemptedMs: 120_000,
          },
        },
      ],
      revisionSchedules: [
        {
          id: 'rev-1',
          notebookEntryId: 'nb-1',
          sourceQuestionId: 'q-1',
          currentIntervalIndex: 1,
          intervalDays: 3,
          dueDate: '2026-11-13',
          snoozedUntilDate: null,
          lastReviewedAt: `${refDate}T11:00:00.000Z`,
          reviewCount: 1,
          consecutiveSuccessfulReviews: 1,
          lastReviewOutcome: 'remembered_easily',
          status: 'upcoming',
          reviewHistory: [
            {
              id: 'ev-1',
              scheduleId: 'rev-1',
              notebookEntryId: 'nb-1',
              sourceQuestionId: 'q-1',
              reviewedAt: `${refDate}T11:00:00.000Z`,
              localDateKey: refDate,
              outcome: 'remembered_easily',
              previousIntervalIndex: 0,
              newIntervalIndex: 1,
              previousIntervalDays: 1,
              newIntervalDays: 3,
              previousDueDate: refDate,
              newDueDate: '2026-11-13',
              previousStatus: 'due',
              newStatus: 'upcoming',
            },
          ],
          createdAt: `${refDate}T08:00:00.000Z`,
          updatedAt: `${refDate}T11:00:00.000Z`,
        },
      ],
    });

    const practiceMission = recomputed.find(
      (m) => m.category === 'practice_questions',
    );
    const revisionMission = recomputed.find(
      (m) => m.category === 'revision_items',
    );

    expect(practiceMission?.status).toBe('completed');
    expect(practiceMission?.currentValue).toBe(5);
    expect(revisionMission?.status).toBe('completed');
    expect(revisionMission?.currentValue).toBe(1);
    expect(getMissionXpReward(practiceMission!)).toBe(15);
    expect(getMissionXpReward(weekly[0])).toBe(50);
  });

  it('renders the RPG Quest Board with Level/XP status, switches smoothly between Daily Quests and Weekly Challenges, enforces the non-deletion rule, and localizes in English, Hindi, and Hinglish', async () => {
    const todayKey = formatLocalDateKey(new Date());

    // Log a 30m study session so the daily study-time quest completes and awards XP
    await useFocusStore.getState().logManualStudySession({
      subjectId: 'sub-math',
      subjectName: 'Mathematics',
      durationMinutes: 30,
      localDate: todayKey,
      sessionTitle: 'Trigonometry Focus',
    });

    const { unmount } = renderRoute('/app/missions');

    // 1. Hero & Level Bar
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Your Quests' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Every study session takes you further.'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('quest-board-level-bar')).toBeInTheDocument();

    // 2. Daily Quests tab is active by default with 4 quest cards
    const dailyGrid = screen.getByTestId('daily-missions-grid');
    const dailyCards = within(dailyGrid).getAllByTestId(/^mission-card-/);
    expect(dailyCards).toHaveLength(4);

    // 3. Non-deletion rule: zero Dismiss, Delete, Skip, or Reroll buttons anywhere
    expect(
      screen.queryByRole('button', { name: /dismiss|delete|skip|reroll/i }),
    ).not.toBeInTheDocument();

    // 4. Switch to Weekly Challenges tab
    const weeklyTab = screen.getByTestId('missions-tab-weekly');
    fireEvent.click(weeklyTab);

    const weeklyGrid = await screen.findByTestId('weekly-missions-grid');
    const weeklyCards = within(weeklyGrid).getAllByTestId(/^mission-card-/);
    expect(weeklyCards.length).toBeGreaterThanOrEqual(3);
    expect(
      screen.getByTestId('weekly-remaining-days-badge'),
    ).toBeInTheDocument();

    // 5. Verify XP reward integrity (refreshing does not duplicate mission XP transactions)
    const ledgerCountBefore = useGamificationStore.getState().ledger.length;
    await useGamificationStore
      .getState()
      .hydrateAndSync({ emitNotifications: false });
    const ledgerCountAfter = useGamificationStore.getState().ledger.length;
    expect(ledgerCountAfter).toBe(ledgerCountBefore);

    // 6. Switch to Hindi and Hinglish
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'आपके क्वेस्ट' }),
    ).toBeInTheDocument();

    await usePreferenceStore.getState().setInterfaceLanguage('hinglish');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aapke Quests' }),
    ).toBeInTheDocument();

    unmount();
  });
});
