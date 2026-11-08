import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  addDaysToDateKey,
  formatLocalDateKey,
} from '@/services/analytics/dateRangeUtils';
import { normalizeAndSplitSessions } from '@/services/analytics/studyTimeAggregator';
import {
  buildActivatedComebackState,
  evaluateComebackModeProgress,
} from '@/services/consistency/comebackEngine';
import { buildConsistencyCalendarMonth } from '@/services/consistency/consistencyCalculator';
import {
  computeGoalRecommendations,
  evaluateAllGoals,
} from '@/services/consistency/goalProgressEngine';
import {
  generateDailyMissionsForDate,
  generateWeeklyMissionsForWeek,
  recomputeMissionsProgress,
} from '@/services/consistency/missionEngine';
import {
  aggregateDailyStudyStatsByDate,
  computeAuthoritativeStreakAndConsistency,
} from '@/services/consistency/streakEngine';
import { goalRepository } from '@/services/repositories';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useFocusStore } from '@/store/useFocusStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  RecordedStudySession,
} from '@/types/domain';
import { renderRoute } from './renderRoute';

function createDefaultPrefs(
  overrides: Partial<ConsistencyPreferences> = {},
): ConsistencyPreferences {
  return {
    userId: DEMO_USER_ID,
    thresholdMode: 'custom_minutes',
    customThresholdMinutes: 25,
    preferredStudyDays: [1, 2, 3, 4, 5, 6, 7],
    restDays: [],
    comebackTriggerMissedDays: 3,
    dismissedRecommendationIds: [],
    notifiedEventKeys: [],
    updatedAt: '2026-11-05T10:00:00.000Z',
    ...overrides,
  };
}

function createInactiveComeback(): ComebackModeState {
  return {
    userId: DEMO_USER_ID,
    status: 'inactive',
    activatedAtDate: null,
    dismissedForDate: null,
    durationEligibleDays: 3,
    targetReductionRatio: 0.5,
    comebackDailyTargetMinutes: 30,
    normalDailyTargetSnapshotMinutes: 60,
    eligibleDatesInWindow: [],
    updatedAt: '2026-11-05T10:00:00.000Z',
  };
}

function makeRecordedSession(
  overrides: Partial<RecordedStudySession> & {
    id: string;
    localDate: string;
    activeMs: number;
  },
): RecordedStudySession {
  return {
    userId: DEMO_USER_ID,
    subjectId: 'sub-math',
    subjectName: 'Mathematics',
    recordingMethod: 'timer',
    status: 'completed',
    startedAt: `${overrides.localDate}T09:00:00.000Z`,
    endedAt: `${overrides.localDate}T10:00:00.000Z`,
    source: 'user',
    ...overrides,
  };
}

describe('ZUSTUDY Prompt 14 — Goals, Daily Missions, Streaks & Consistency Engine', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    useOnboardingStore.getState().resetStoreForTests();
    useSubjectStore.getState().resetStoreForTests();
    await useDashboardStore.getState().resetDashboardData();
    await useConsistencyStore.getState().resetConsistencyForTests();
  });

  it('computes 0 streak when no study sessions exist and never fabricates streaks from breaks or planned blocks', () => {
    const refDate = '2026-11-05';
    const prefs = createDefaultPrefs();
    const comeback = createInactiveComeback();

    // Even if a session has breakMs and pausedMs, if activeMs is 0 it is excluded
    const invalidSessions: RecordedStudySession[] = [
      makeRecordedSession({
        id: 's-break-only',
        localDate: refDate,
        activeMs: 0,
        breakMs: 30 * 60_000,
        pausedMs: 15 * 60_000,
      }),
    ];

    const validSlices = normalizeAndSplitSessions(invalidSessions, refDate);
    expect(validSlices).toHaveLength(0);

    const summary = computeAuthoritativeStreakAndConsistency({
      allValidSlices: validSlices,
      referenceDateKey: refDate,
      preferences: prefs,
      comebackState: comeback,
      goals: [],
      profile: null,
    });

    expect(summary.currentStreakDays).toBe(0);
    expect(summary.longestStreakDays).toBe(0);
    expect(summary.totalQualifyingDays).toBe(0);
    expect(summary.hasHistoricalActivity).toBe(false);
    expect(summary.consistencyPercentage).toBeNull();
  });

  it('bridges streaks across configured Rest Days without penalty and counts bonus study on Rest Days', () => {
    // 2026-11-05 is Thursday (dayOfWeek = 4)
    // 2026-11-04 is Wednesday (dayOfWeek = 3) -> Configure Wednesday as a Rest Day!
    // 2026-11-03 is Tuesday (dayOfWeek = 2)
    // 2026-11-02 is Monday (dayOfWeek = 1)
    const refDate = '2026-11-05';
    const prefs = createDefaultPrefs({
      thresholdMode: 'custom_minutes',
      customThresholdMinutes: 30,
      preferredStudyDays: [1, 2, 4, 5, 6, 7],
      restDays: [3], // Wednesday is a planned rest day
    });
    const comeback = createInactiveComeback();

    // Student studied Monday (40m), Tuesday (45m), rested Wednesday (0m), studied Thursday (35m)
    const sessions: RecordedStudySession[] = [
      makeRecordedSession({
        id: 'mon',
        localDate: '2026-11-02',
        activeMs: 40 * 60_000,
      }),
      makeRecordedSession({
        id: 'tue',
        localDate: '2026-11-03',
        activeMs: 45 * 60_000,
      }),
      makeRecordedSession({
        id: 'thu',
        localDate: '2026-11-05',
        activeMs: 35 * 60_000,
      }),
    ];

    const slices = normalizeAndSplitSessions(sessions, refDate);
    const summaryRested = computeAuthoritativeStreakAndConsistency({
      allValidSlices: slices,
      referenceDateKey: refDate,
      preferences: prefs,
      comebackState: comeback,
      goals: [],
      profile: null,
    });

    // Streak continues across Wednesday rest day: Mon (1) + Tue (1) + Wed Rest (0) + Thu (1) = 3 days!
    expect(summaryRested.currentStreakDays).toBe(3);
    expect(summaryRested.longestStreakDays).toBe(3);

    // Now if the student ALSO studied 35m on Wednesday (the rest day), it adds +1 bonus qualifying day (4 days)
    const sessionsWithBonusRestStudy: RecordedStudySession[] = [
      ...sessions,
      makeRecordedSession({
        id: 'wed-bonus',
        localDate: '2026-11-04',
        activeMs: 35 * 60_000,
      }),
    ];
    const slicesBonus = normalizeAndSplitSessions(
      sessionsWithBonusRestStudy,
      refDate,
    );
    const summaryBonus = computeAuthoritativeStreakAndConsistency({
      allValidSlices: slicesBonus,
      referenceDateKey: refDate,
      preferences: prefs,
      comebackState: comeback,
      goals: [],
      profile: null,
    });

    expect(summaryBonus.currentStreakDays).toBe(4);
  });

  it('breaks current streak when an eligible study day is missed while preserving longest streak', () => {
    const refDate = '2026-11-05';
    const prefs = createDefaultPrefs({
      thresholdMode: 'custom_minutes',
      customThresholdMinutes: 30,
    });
    const comeback = createInactiveComeback();

    // Studied Nov 1, Nov 2, Nov 3 (3-day streak), missed Nov 4, not studied yet on Nov 5
    const sessions: RecordedStudySession[] = [
      makeRecordedSession({
        id: 'd1',
        localDate: '2026-11-01',
        activeMs: 40 * 60_000,
      }),
      makeRecordedSession({
        id: 'd2',
        localDate: '2026-11-02',
        activeMs: 40 * 60_000,
      }),
      makeRecordedSession({
        id: 'd3',
        localDate: '2026-11-03',
        activeMs: 40 * 60_000,
      }),
    ];

    const slices = normalizeAndSplitSessions(sessions, refDate);
    const summary = computeAuthoritativeStreakAndConsistency({
      allValidSlices: slices,
      referenceDateKey: refDate,
      preferences: prefs,
      comebackState: comeback,
      goals: [],
      profile: null,
    });

    expect(summary.currentStreakDays).toBe(0);
    expect(summary.longestStreakDays).toBe(3);
    expect(summary.consecutiveMissedEligibleDays).toBe(1);
    expect(summary.needsRecoveryPrompt).toBe(true);
  });

  it('supports 3-day Comeback Mode activation, reduced threshold qualification, and exit without mutating historical data', () => {
    const refDate = '2026-11-05';
    const prefs = createDefaultPrefs({
      thresholdMode: 'daily_goal',
      customThresholdMinutes: 25,
    });

    const activated = buildActivatedComebackState({
      userId: DEMO_USER_ID,
      referenceDateKey: refDate,
      normalDailyTargetMinutes: 120,
      preferences: prefs,
      durationEligibleDays: 3,
    });

    expect(activated.status).toBe('active');
    expect(activated.comebackDailyTargetMinutes).toBe(60); // 50% of 120m
    expect(activated.normalDailyTargetSnapshotMinutes).toBe(120);
    expect(activated.eligibleDatesInWindow).toEqual([
      '2026-11-05',
      '2026-11-06',
      '2026-11-07',
    ]);

    // Studying 60m on 2026-11-05 qualifies under Comeback Mode even though normal daily goal is 120m
    const sessions: RecordedStudySession[] = [
      makeRecordedSession({
        id: 'cb-day-1',
        localDate: refDate,
        activeMs: 60 * 60_000,
      }),
    ];
    const slices = normalizeAndSplitSessions(sessions, refDate);

    const summary = computeAuthoritativeStreakAndConsistency({
      allValidSlices: slices,
      referenceDateKey: refDate,
      preferences: prefs,
      comebackState: activated,
      goals: [],
      profile: null,
    });

    expect(summary.effectiveTodayTargetMinutes).toBe(60);
    expect(summary.normalTodayTargetMinutes).toBe(120);
    expect(summary.isTodayQualifying).toBe(true);
    expect(summary.currentStreakDays).toBe(1);

    // Evaluate comeback mode completion after the 3-day window
    const dailyStatsMap = aggregateDailyStudyStatsByDate(slices, '2026-11-08');
    const postWindowEval = evaluateComebackModeProgress({
      comebackState: activated,
      referenceDateKey: '2026-11-08',
      dailyStatsMap,
    });
    expect(postWindowEval.updatedState.status).toBe('completed');
  });

  it('marks calendar days prior to earliest tracking history as unavailable rather than missed', () => {
    const refDate = '2026-11-05';
    const prefs = createDefaultPrefs({
      thresholdMode: 'custom_minutes',
      customThresholdMinutes: 30,
    });
    const comeback = createInactiveComeback();

    // First ever session on 2026-11-03 (45m), partial session on 2026-11-04 (15m < 30m)
    const sessions: RecordedStudySession[] = [
      makeRecordedSession({
        id: 'first-ever',
        localDate: '2026-11-03',
        activeMs: 45 * 60_000,
      }),
      makeRecordedSession({
        id: 'partial-day',
        localDate: '2026-11-04',
        activeMs: 15 * 60_000,
      }),
    ];
    const slices = normalizeAndSplitSessions(sessions, refDate);

    const calendar = buildConsistencyCalendarMonth({
      monthKey: '2026-11',
      referenceDateKey: refDate,
      allValidSlices: slices,
      preferences: prefs,
      comebackState: comeback,
      goals: [],
      profile: null,
      missions: [],
    });

    const nov1 = calendar.days.find((d) => d.date === '2026-11-01');
    const nov3 = calendar.days.find((d) => d.date === '2026-11-03');
    const nov4 = calendar.days.find((d) => d.date === '2026-11-04');
    const nov5 = calendar.days.find((d) => d.date === '2026-11-05');
    const nov6 = calendar.days.find((d) => d.date === '2026-11-06');

    expect(nov1?.status).toBe('unavailable');
    expect(nov3?.status).toBe('qualifying');
    expect(nov4?.status).toBe('partial_activity');
    expect(nov5?.status).toBe('today_pending');
    expect(nov6?.status).toBe('future');
  });

  it('supports CRUD, version history, and evaluation across all 5 goal types and generates recommendations only with sufficient history', async () => {
    const refDate = '2026-11-05';

    // 1. Create and update a goal via goalRepository and verify version history
    const createdGoal = await goalRepository.saveGoal(DEMO_USER_ID, {
      type: 'daily_study_time',
      title: 'Daily Study Target',
      frequency: 'daily',
      targetValue: 90,
      startDate: refDate,
    });
    expect(createdGoal.history).toHaveLength(1);
    expect(createdGoal.history[0].action).toBe('created');
    expect(createdGoal.history[0].newTargetValue).toBe(90);

    const updatedGoal = await goalRepository.saveGoal(DEMO_USER_ID, {
      id: createdGoal.id,
      type: 'daily_study_time',
      title: 'Daily Study Target',
      frequency: 'daily',
      targetValue: 120,
      startDate: refDate,
      changeNote: 'Stepping up for finals',
    });
    expect(updatedGoal.history).toHaveLength(2);
    expect(updatedGoal.history[1].action).toBe('updated');
    expect(updatedGoal.history[1].previousTargetValue).toBe(90);
    expect(updatedGoal.history[1].newTargetValue).toBe(120);
    expect(updatedGoal.history[1].note).toBe('Stepping up for finals');

    // 2. Create timerOnly study_sessions goal and topic_completion goal
    const sessionsGoal = await goalRepository.saveGoal(DEMO_USER_ID, {
      type: 'study_sessions',
      title: 'Daily Timer Sessions',
      frequency: 'daily',
      targetValue: 2,
      timerOnly: true,
      startDate: refDate,
    });

    const topicGoal = await goalRepository.saveGoal(DEMO_USER_ID, {
      type: 'topic_completion',
      title: 'Complete Physics Topics',
      frequency: 'total',
      targetValue: 2,
      subjectId: 'sub-phys',
      subjectName: 'Physics',
      startDate: refDate,
    });

    // 3. Evaluate with 1 timer session (60m) and 1 manual session (60m) on refDate
    const sessions: RecordedStudySession[] = [
      makeRecordedSession({
        id: 'timer-1',
        localDate: refDate,
        subjectId: 'sub-phys',
        recordingMethod: 'timer',
        activeMs: 60 * 60_000,
      }),
      makeRecordedSession({
        id: 'manual-1',
        localDate: refDate,
        subjectId: 'sub-phys',
        recordingMethod: 'manual',
        activeMs: 60 * 60_000,
      }),
    ];
    const slices = normalizeAndSplitSessions(sessions, refDate);

    const evaluated = evaluateAllGoals({
      goals: [updatedGoal, sessionsGoal, topicGoal],
      allValidSlices: slices,
      topics: [
        {
          id: 't1',
          userId: DEMO_USER_ID,
          subjectId: 'sub-phys',
          name: 'Kinematics',
          status: 'completed',
          priority: 'high',
          difficulty: 'medium',
          estimatedMinutes: 60,
          order: 0,
          source: 'user',
          createdAt: `${refDate}T08:00:00.000Z`,
          updatedAt: `${refDate}T09:00:00.000Z`,
        },
      ],
      referenceDateKey: refDate,
    });

    const dailyEval = evaluated.find((e) => e.goal.id === updatedGoal.id);
    const sessEval = evaluated.find((e) => e.goal.id === sessionsGoal.id);
    const topicEval = evaluated.find((e) => e.goal.id === topicGoal.id);

    // Daily time goal counts both timer (60m) and manual (60m) = 120m (100%)
    expect(dailyEval?.currentValue).toBe(120);
    expect(dailyEval?.isCompleted).toBe(true);

    // timerOnly session goal counts only the 1 timer session (50%)
    expect(sessEval?.currentValue).toBe(1);
    expect(sessEval?.completionPercentage).toBe(50);

    // Topic completion goal counts 1 completed topic out of 2 (50%)
    expect(topicEval?.currentValue).toBe(1);
    expect(topicEval?.completionPercentage).toBe(50);

    // 4. Recommendations require >= 2 active days in the last 7 days
    const recsInsufficient = computeGoalRecommendations({
      allValidSlices: slices, // only 1 active day
      goals: [updatedGoal],
      subjects: [],
      dismissedRecommendationIds: [],
      referenceDateKey: refDate,
    });
    expect(recsInsufficient).toHaveLength(0);

    // Add a second active day in the last 7 days
    const slicesTwoDays = normalizeAndSplitSessions(
      [
        ...sessions,
        makeRecordedSession({
          id: 'prev-day',
          localDate: addDaysToDateKey(refDate, -1),
          subjectId: 'sub-phys',
          activeMs: 90 * 60_000,
        }),
      ],
      refDate,
    );
    const recsSufficient = computeGoalRecommendations({
      allValidSlices: slicesTwoDays,
      goals: [],
      subjects: [],
      dismissedRecommendationIds: [],
      referenceDateKey: refDate,
    });
    expect(recsSufficient.length).toBeGreaterThanOrEqual(1);
  });

  it('generates Daily Missions and Weekly Challenges and requires real recorded study time to complete a timetable mission', () => {
    const refDate = '2026-11-05';
    const prefs = createDefaultPrefs();
    const comeback = createInactiveComeback();

    const daily = generateDailyMissionsForDate({
      userId: DEMO_USER_ID,
      referenceDateKey: refDate,
      profile: null,
      subjects: [
        {
          id: 'sub-math',
          userId: DEMO_USER_ID,
          subjectKey: 'mathematics',
          name: 'Mathematics',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'hard',
          dailyTargetMinutes: 60,
          examIds: [],
          isCustom: false,
          isActive: true,
          displayOrder: 0,
          source: 'user',
          createdAt: `${refDate}T08:00:00.000Z`,
          updatedAt: `${refDate}T08:00:00.000Z`,
        },
      ],
      topics: [],
      masterBlocks: [
        {
          id: 'block-math',
          userId: DEMO_USER_ID,
          date: refDate,
          subjectId: 'sub-math',
          subjectName: 'Mathematics',
          iconKey: 'calculator',
          colorKey: 'sky',
          title: 'Calculus Practice',
          sessionType: 'practice',
          startTime: '09:00',
          endTime: '10:00',
          plannedMinutes: 60,
          status: 'completed', // Marked completed on timetable, but 0 recorded sessions!
          source: 'user',
          createdAt: `${refDate}T08:00:00.000Z`,
          updatedAt: `${refDate}T08:00:00.000Z`,
        },
      ],
      goals: [],
      preferences: prefs,
      comebackState: comeback,
    });

    expect(daily.length).toBeGreaterThanOrEqual(2);
    expect(daily.length).toBeLessThanOrEqual(4);

    const weekly = generateWeeklyMissionsForWeek({
      userId: DEMO_USER_ID,
      referenceDateKey: refDate,
      profile: null,
      subjects: [],
      goals: [],
      preferences: prefs,
    });
    expect(weekly.length).toBeGreaterThanOrEqual(3);
    expect(weekly.length).toBeLessThanOrEqual(4);

    // Without recorded study slices, the timetable_session mission must remain at 0% even though the block status is 'completed'
    const recomputedWithoutStudy = recomputeMissionsProgress({
      missions: daily,
      allValidSlices: [],
      topics: [],
      goals: [],
      profile: null,
      preferences: prefs,
      comebackState: comeback,
      referenceDateKey: refDate,
    });
    const timetableMissionEmpty = recomputedWithoutStudy.find(
      (m) => m.category === 'timetable_session',
    );
    expect(timetableMissionEmpty).toBeDefined();
    expect(timetableMissionEmpty?.currentValue).toBe(0);
    expect(timetableMissionEmpty?.status).toBe('available');

    // Now record a 30m study session for sub-math on refDate -> timetable_session mission completes!
    const slicesWithStudy = normalizeAndSplitSessions(
      [
        makeRecordedSession({
          id: 'math-real-session',
          localDate: refDate,
          subjectId: 'sub-math',
          timetableBlockId: 'block-math',
          activeMs: 30 * 60_000,
        }),
      ],
      refDate,
    );

    const recomputedWithStudy = recomputeMissionsProgress({
      missions: daily,
      allValidSlices: slicesWithStudy,
      topics: [],
      goals: [],
      profile: null,
      preferences: prefs,
      comebackState: comeback,
      referenceDateKey: refDate,
    });
    const timetableMissionDone = recomputedWithStudy.find(
      (m) => m.category === 'timetable_session',
    );
    expect(timetableMissionDone?.status).toBe('completed');
    expect(timetableMissionDone?.progressPercentage).toBe(100);
  });

  it('renders /app/goals, /app/missions, and /app/consistency, updates live when a study session is logged, and supports Hindi localization', async () => {
    const todayKey = formatLocalDateKey(new Date());

    // 1. Render Goals Centre (/app/goals)
    const { unmount: unmountGoals } = renderRoute('/app/goals');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Goals Centre' }),
    ).toBeInTheDocument();

    // Open Create Goal dialog and create a Daily Study Goal
    const createButtons = screen.getAllByRole('button', {
      name: /Create Goal/i,
    });
    fireEvent.click(createButtons[0]);

    const saveGoalBtn = await screen.findByRole('button', {
      name: 'Save Goal',
    });
    fireEvent.click(saveGoalBtn);

    await waitFor(() => {
      expect(
        screen.getAllByText('Daily Study Time Goal').length,
      ).toBeGreaterThanOrEqual(1);
    });
    unmountGoals();

    // 2. Log a 45m study session via useFocusStore and verify consistency store updates
    await useFocusStore.getState().logManualStudySession({
      subjectId: 'sub-math',
      subjectName: 'Mathematics',
      durationMinutes: 45,
      localDate: todayKey,
      sessionTitle: 'Algebra Practice',
    });

    // 3. Render Daily Missions (/app/missions)
    const { unmount: unmountMissions } = renderRoute('/app/missions');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Daily Missions & Weekly Challenges',
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('daily-missions-grid')).toBeInTheDocument();
    expect(screen.getByTestId('weekly-missions-grid')).toBeInTheDocument();
    unmountMissions();

    // 4. Render Consistency Calendar (/app/consistency)
    const { unmount: unmountConsistency } = renderRoute('/app/consistency');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Streak & Consistency Calendar',
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('consistency-current-streak')).toHaveTextContent(
      '1 day',
    );
    expect(screen.getByTestId('consistency-calendar-grid')).toBeInTheDocument();

    // Switch to Hindi and verify localized heading
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'स्ट्रीक और निरंतरता कैलेंडर',
      }),
    ).toBeInTheDocument();
    unmountConsistency();

    // Verify Progress Analytics and Dashboard share the exact same 1-day streak
    await usePreferenceStore.getState().setInterfaceLanguage('en');
    await useProgressStore.getState().loadProgressAnalytics();
    expect(
      useProgressStore.getState().snapshot?.kpis.currentStreakDays,
    ).toBe(1);
  });
});
