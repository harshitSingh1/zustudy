import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { computeProgressAnalyticsSnapshot } from '@/services/analytics/analyticsEngine';
import {
  computePeriodComparison,
  getMonthBounds,
  isValidDateKey,
  resolveAnalyticsDateRange,
} from '@/services/analytics/dateRangeUtils';
import {
  normalizeAndSplitSessions,
  splitSessionAcrossLocalMidnight,
} from '@/services/analytics/studyTimeAggregator';
import {
  focusSessionRepository,
  onboardingRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import { useFocusStore } from '@/store/useFocusStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useProgressStore } from '@/store/useProgressStore';
import type {
  RecordedStudySession,
  StudentOnboardingProfile,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';
import { renderRoute } from './renderRoute';

function createMockProfile(
  overrides: Partial<StudentOnboardingProfile> = {},
): StudentOnboardingProfile {
  const now = '2026-11-05T08:00:00.000Z';
  return {
    id: 'profile-1',
    userId: DEMO_USER_ID,
    source: 'user',
    fullName: 'Aarav Sharma',
    displayName: 'Aarav',
    avatarKey: 'owl',
    preferredLanguage: 'en',
    timezone: 'Asia/Kolkata',
    exploringExaminations: false,
    examinations: [],
    education: {
      type: 'aspirant',
      academicSubjects: [],
      coachingSchedule: [],
    },
    subjects: [
      {
        id: 'subj-math',
        subjectKey: 'mathematics',
        name: 'Mathematics',
        category: 'competitive',
        iconKey: 'Calculator',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'hard',
        dailyTargetMinutes: 90,
        isActive: true,
        examIds: [],
        isCustom: false,
      },
      {
        id: 'subj-physics',
        subjectKey: 'physics',
        name: 'Physics',
        category: 'competitive',
        iconKey: 'Atom',
        colorKey: 'mint',
        priority: 'high',
        difficulty: 'medium',
        dailyTargetMinutes: 60,
        isActive: true,
        examIds: [],
        isCustom: false,
      },
    ],
    availability: {
      wakeUpTime: '06:00',
      sleepTime: '22:30',
      preferredPeriods: ['morning', 'evening'],
      dailyAvailableMinutes: 240,
      availableDays: [1, 2, 3, 4, 5, 6, 7],
      fixedCommitments: [],
    },
    preferences: {
      sessionDurationMinutes: 45,
      breakDurationMinutes: 10,
      learningStyles: ['practice_questions'],
      studyEnvironment: 'quiet',
    },
    goals: {
      dailyStudyMinutes: 120,
      weeklyStudyMinutes: 840,
      primaryGoal: 'crack_exam',
      challenges: ['consistency'],
    },
    onboardingCompleted: true,
    onboardingCompletedAt: now,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createMockSubject(
  id: string,
  name: string,
  overrides: Partial<SubjectRecord> = {},
): SubjectRecord {
  const now = '2026-11-05T08:00:00.000Z';
  return {
    id,
    userId: 'user-1',
    subjectKey: id,
    name,
    category: 'competitive',
    iconKey: 'BookOpen',
    colorKey: 'sky',
    priority: 'high',
    difficulty: 'medium',
    dailyTargetMinutes: 60,
    examIds: [],
    isActive: true,
    isCustom: false,
    displayOrder: 0,
    source: 'user',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('Progress Analytics & Productivity Dashboard (Prompt 13)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  it('1. handles completely empty state honestly with 0m study time, 0 streak, and null adherence', () => {
    const snap = computeProgressAnalyticsSnapshot({
      preset: 'last_7_days',
      referenceDateKey: '2026-11-05',
      sessions: [],
      masterBlocks: [],
      subjects: [],
      topics: [],
      profile: null,
    });

    expect(snap.hasAnyHistoricalData).toBe(false);
    expect(snap.hasPeriodActivity).toBe(false);
    expect(snap.kpis.totalActualMinutes).toBe(0);
    expect(snap.kpis.timerMinutes).toBe(0);
    expect(snap.kpis.manualMinutes).toBe(0);
    expect(snap.kpis.dailyAverageMinutes).toBe(0);
    expect(snap.kpis.totalSessionsCount).toBe(0);
    expect(snap.kpis.currentStreakDays).toBe(0);
    expect(snap.kpis.hasConfiguredGoal).toBe(false);
    expect(snap.kpis.goalCompletionPercentage).toBeNull();
    expect(snap.kpis.timetableAdherencePercentage).toBeNull();
    expect(snap.plannedVsActual.timeCompletionPercentage).toBeNull();
    expect(snap.insights).toHaveLength(0);
  });

  it('2. does NOT count planned timetable blocks or unlogged completed blocks as actual study time', () => {
    const blocks: TimetableSessionBlock[] = [
      {
        id: 'block-1',
        userId: 'user-1',
        date: '2026-11-05',
        title: 'Calculus Practice',
        subjectId: 'subj-math',
        subjectName: 'Mathematics',
        iconKey: 'Calculator',
        colorKey: 'sky',
        startTime: '09:00',
        endTime: '10:00',
        plannedMinutes: 60,
        status: 'planned',
        source: 'user',
        createdAt: '2026-11-05T08:00:00.000Z',
        updatedAt: '2026-11-05T08:00:00.000Z',
      },
      {
        id: 'block-2',
        userId: 'user-1',
        date: '2026-11-05',
        title: 'Mechanics Revision',
        subjectId: 'subj-physics',
        subjectName: 'Physics',
        iconKey: 'Atom',
        colorKey: 'mint',
        startTime: '11:00',
        endTime: '12:00',
        plannedMinutes: 60,
        status: 'completed', // Marked completed without any RecordedStudySession
        source: 'user',
        createdAt: '2026-11-05T08:00:00.000Z',
        updatedAt: '2026-11-05T08:00:00.000Z',
      },
    ];

    const snap = computeProgressAnalyticsSnapshot({
      preset: 'today',
      referenceDateKey: '2026-11-05',
      sessions: [],
      masterBlocks: blocks,
      subjects: [
        createMockSubject('subj-math', 'Mathematics'),
        createMockSubject('subj-physics', 'Physics'),
      ],
      topics: [],
      profile: createMockProfile(),
    });

    expect(snap.plannedVsActual.plannedMinutes).toBe(120);
    // Crucial: actual study time must remain 0m because no focus/manual session was recorded
    expect(snap.kpis.totalActualMinutes).toBe(0);
    expect(snap.plannedVsActual.actualMinutes).toBe(0);
    expect(snap.plannedVsActual.completedWithoutTimeLogCount).toBe(1);
    expect(snap.plannedVsActual.completedOccurrencesCount).toBe(1);
  });

  it('3. distinguishes timer vs manual study time, excludes break & paused time, and prevents double counting', () => {
    const blocks: TimetableSessionBlock[] = [
      {
        id: 'block-math',
        userId: 'user-1',
        date: '2026-11-05',
        title: 'Algebra Deep Dive',
        subjectId: 'subj-math',
        subjectName: 'Mathematics',
        iconKey: 'Calculator',
        colorKey: 'sky',
        startTime: '09:00',
        endTime: '10:00',
        plannedMinutes: 60,
        status: 'completed',
        source: 'user',
        createdAt: '2026-11-05T08:00:00.000Z',
        updatedAt: '2026-11-05T08:00:00.000Z',
      },
    ];

    const sessions: RecordedStudySession[] = [
      {
        id: 'sess-timer-1',
        userId: 'user-1',
        localDate: '2026-11-05',
        subjectId: 'subj-math',
        subjectName: 'Mathematics',
        timetableBlockId: 'block-math',
        recordingMethod: 'timer',
        timerMode: 'pomodoro',
        status: 'completed',
        activeMs: 50 * 60_000, // 50m focused
        pausedMs: 10 * 60_000, // 10m paused (excluded)
        breakMs: 15 * 60_000, // 15m break (excluded)
        startedAt: '2026-11-05T09:00:00.000Z',
        endedAt: '2026-11-05T10:15:00.000Z',
        source: 'user',
      },
      // Duplicate of sess-timer-1 to verify deduplication
      {
        id: 'sess-timer-1',
        userId: 'user-1',
        localDate: '2026-11-05',
        subjectId: 'subj-math',
        subjectName: 'Mathematics',
        timetableBlockId: 'block-math',
        recordingMethod: 'timer',
        timerMode: 'pomodoro',
        status: 'completed',
        activeMs: 50 * 60_000,
        pausedMs: 10 * 60_000,
        breakMs: 15 * 60_000,
        startedAt: '2026-11-05T09:00:00.000Z',
        endedAt: '2026-11-05T10:15:00.000Z',
        source: 'user',
      },
      {
        id: 'sess-manual-1',
        userId: 'user-1',
        localDate: '2026-11-05',
        subjectId: 'subj-physics',
        subjectName: 'Physics',
        recordingMethod: 'manual',
        status: 'completed',
        activeMs: 30 * 60_000, // 30m manual
        startedAt: '2026-11-05T14:00:00.000Z',
        endedAt: '2026-11-05T14:30:00.000Z',
        source: 'user',
      },
    ];

    const snap = computeProgressAnalyticsSnapshot({
      preset: 'today',
      referenceDateKey: '2026-11-05',
      sessions,
      masterBlocks: blocks,
      subjects: [
        createMockSubject('subj-math', 'Mathematics'),
        createMockSubject('subj-physics', 'Physics'),
      ],
      topics: [],
      profile: createMockProfile(),
    });

    expect(snap.kpis.timerMinutes).toBe(50);
    expect(snap.kpis.manualMinutes).toBe(30);
    expect(snap.kpis.totalActualMinutes).toBe(80);
    expect(snap.kpis.totalBreakMinutes).toBe(15);
    expect(snap.kpis.totalPausedMinutes).toBe(10);
    expect(snap.kpis.totalSessionsCount).toBe(2);
    expect(snap.kpis.timerSessionsCount).toBe(1);
    expect(snap.kpis.manualSessionsCount).toBe(1);
    expect(snap.plannedVsActual.plannedMinutes).toBe(60);
    expect(snap.plannedVsActual.actualMinutes).toBe(80);
    expect(snap.plannedVsActual.unscheduledActualMinutes).toBe(30);
  });

  it('4. splits a timer session crossing local midnight proportionally across the two local dates', () => {
    const startLocal = new Date(2026, 10, 4, 23, 30, 0, 0); // Nov 4, 23:30 local
    const endLocal = new Date(2026, 10, 5, 0, 30, 0, 0); // Nov 5, 00:30 local

    const midnightSession: RecordedStudySession = {
      id: 'sess-midnight',
      userId: 'user-1',
      localDate: '2026-11-04',
      subjectId: 'subj-math',
      subjectName: 'Mathematics',
      recordingMethod: 'timer',
      timerMode: 'stopwatch',
      status: 'completed',
      activeMs: 60 * 60_000, // 60 minutes total
      startedAt: startLocal.toISOString(),
      endedAt: endLocal.toISOString(),
      source: 'user',
    };

    const slices = splitSessionAcrossLocalMidnight(midnightSession);
    expect(slices).toHaveLength(2);
    expect(slices[0].localDate).toBe('2026-11-04');
    expect(slices[1].localDate).toBe('2026-11-05');
    expect(Math.round(slices[0].activeMs / 60_000)).toBe(30);
    expect(Math.round(slices[1].activeMs / 60_000)).toBe(30);
    expect(slices[0].activeMs + slices[1].activeMs).toBe(60 * 60_000);

    // Verify in a 7-day range that totalActualMinutes is 60m and unique session count is 1
    const snap = computeProgressAnalyticsSnapshot({
      preset: 'last_7_days',
      referenceDateKey: '2026-11-05',
      sessions: [midnightSession],
      masterBlocks: [],
      subjects: [createMockSubject('subj-math', 'Mathematics')],
      topics: [],
      profile: createMockProfile(),
    });

    expect(snap.kpis.totalActualMinutes).toBe(60);
    expect(snap.kpis.totalSessionsCount).toBe(1);
    expect(snap.dailyReport.date).toBe('2026-11-05');
    expect(snap.dailyReport.actualMinutes).toBe(30);
  });

  it('5. preserves historical study time for deleted/archived subjects and separates time from topic completion', () => {
    const activeSubject = createMockSubject('subj-math', 'Mathematics');
    const topics: TopicRecord[] = [
      {
        id: 'top-1',
        userId: 'user-1',
        subjectId: 'subj-math',
        name: 'Limits',
        status: 'completed',
        priority: 'high',
        difficulty: 'medium',
        estimatedMinutes: 45,
        order: 0,
        source: 'user',
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
      {
        id: 'top-2',
        userId: 'user-1',
        subjectId: 'subj-math',
        name: 'Derivatives',
        status: 'needs_revision',
        priority: 'high',
        difficulty: 'hard',
        estimatedMinutes: 60,
        order: 1,
        source: 'user',
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
    ];

    const sessions: RecordedStudySession[] = [
      {
        id: 'sess-deleted-subj',
        userId: 'user-1',
        localDate: '2026-11-05',
        subjectId: 'subj-deleted-chemistry',
        subjectName: 'Organic Chemistry',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 45 * 60_000,
        startedAt: '2026-11-05T08:00:00.000Z',
        endedAt: '2026-11-05T08:45:00.000Z',
        source: 'user',
      },
    ];

    const snap = computeProgressAnalyticsSnapshot({
      preset: 'today',
      referenceDateKey: '2026-11-05',
      sessions,
      masterBlocks: [],
      subjects: [activeSubject],
      topics,
      profile: null,
    });

    const mathAnalytics = snap.subjectAnalytics.find(
      (s) => s.subjectId === 'subj-math',
    );
    const archivedAnalytics = snap.subjectAnalytics.find(
      (s) => s.subjectId === 'subj-deleted-chemistry',
    );

    // Math has 50% topic completion but 0m study time today (never conflated!)
    expect(mathAnalytics?.actualMinutes).toBe(0);
    expect(mathAnalytics?.topicProgress.completionPercentage).toBe(50);
    expect(mathAnalytics?.topicProgress.needsRevisionTopics).toBe(1);

    // Deleted subject is preserved with 45m and 100% share of total study time
    expect(archivedAnalytics?.isArchivedOrDeleted).toBe(true);
    expect(archivedAnalytics?.subjectName).toBe('Organic Chemistry');
    expect(archivedAnalytics?.actualMinutes).toBe(45);
    expect(archivedAnalytics?.shareOfTotalStudyPercentage).toBe(100);
  });

  it('6. validates custom date ranges, leap years, year boundaries, and safe 0-base period comparisons', () => {
    expect(isValidDateKey('2028-02-29')).toBe(true); // Leap year
    expect(isValidDateKey('2026-02-29')).toBe(false); // Non-leap year

    const janBounds = getMonthBounds('2026-01');
    expect(janBounds.previousMonthKey).toBe('2025-12');
    expect(janBounds.previousStartDate).toBe('2025-12-01');
    expect(janBounds.previousEndDate).toBe('2025-12-31');

    const invalidCustom = resolveAnalyticsDateRange(
      'custom',
      '2026-11-05',
      '2026-11-10',
      '2026-11-02',
    );
    expect(invalidCustom.isValid).toBe(false);
    expect(invalidCustom.validationError).toBe('start_after_end');

    // Safe period comparison when previous period had 0 minutes
    const cmpNew = computePeriodComparison(90, 0);
    expect(cmpNew.direction).toBe('new_activity');
    expect(cmpNew.percentageChange).toBeNull();

    const cmpUp = computePeriodComparison(150, 100);
    expect(cmpUp.direction).toBe('up');
    expect(cmpUp.percentageChange).toBe(50);
  });

  it('7. computes real study streaks and ignores future/corrupted sessions', () => {
    const rawSessions: RecordedStudySession[] = [
      {
        id: 's-1',
        userId: 'user-1',
        localDate: '2026-11-03',
        subjectId: 'subj-math',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 30 * 60_000,
        startedAt: '2026-11-03T10:00:00.000Z',
        endedAt: '2026-11-03T10:30:00.000Z',
        source: 'user',
      },
      {
        id: 's-2',
        userId: 'user-1',
        localDate: '2026-11-04',
        subjectId: 'subj-math',
        recordingMethod: 'manual',
        status: 'completed',
        activeMs: 40 * 60_000,
        startedAt: '2026-11-04T10:00:00.000Z',
        endedAt: '2026-11-04T10:40:00.000Z',
        source: 'user',
      },
      {
        id: 's-3',
        userId: 'user-1',
        localDate: '2026-11-05',
        subjectId: 'subj-math',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 50 * 60_000,
        startedAt: '2026-11-05T10:00:00.000Z',
        endedAt: '2026-11-05T10:50:00.000Z',
        source: 'user',
      },
      // Future session (should be ignored for 2026-11-05 reference date)
      {
        id: 's-future',
        userId: 'user-1',
        localDate: '2026-11-09',
        subjectId: 'subj-math',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 120 * 60_000,
        startedAt: '2026-11-09T10:00:00.000Z',
        endedAt: '2026-11-09T12:00:00.000Z',
        source: 'user',
      },
      // Corrupted negative duration session
      {
        id: 's-corrupt',
        userId: 'user-1',
        localDate: '2026-11-05',
        subjectId: 'subj-math',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: -5000,
        startedAt: '2026-11-05T10:00:00.000Z',
        endedAt: '2026-11-05T10:50:00.000Z',
        source: 'user',
      },
      // Impossible 1,447-hour runaway session (must be excluded so it cannot distort totals or streaks)
      {
        id: 's-runaway-1447h',
        userId: 'user-1',
        localDate: '2026-11-02',
        subjectId: 'subj-math',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 1447 * 3_600_000,
        startedAt: '2026-09-01T10:00:00.000Z',
        endedAt: '2026-11-02T10:00:00.000Z',
        source: 'user',
      },
    ];

    const slices = normalizeAndSplitSessions(rawSessions, '2026-11-05');
    expect(slices).toHaveLength(3);

    const snap = computeProgressAnalyticsSnapshot({
      preset: 'last_7_days',
      referenceDateKey: '2026-11-05',
      sessions: rawSessions,
      masterBlocks: [],
      subjects: [createMockSubject('subj-math', 'Mathematics')],
      topics: [],
      profile: createMockProfile(),
    });

    expect(snap.kpis.currentStreakDays).toBe(3);
    expect(snap.kpis.totalActualMinutes).toBe(120);
  });

  it('8. renders unified /app/progress with 12-month activity calendar, day detail drawer, live updates, and Hindi localization', async () => {
    const profile = createMockProfile();
    await onboardingRepository.saveProfile(profile);
    await subjectRepository.saveSubject({
      id: 'subj-math',
      name: 'Mathematics',
      category: 'competitive',
      iconKey: 'Calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'hard',
      dailyTargetMinutes: 90,
      isActive: true,
    });
    await timetableRepository.createSession({
      title: 'Morning Calculus',
      date: '2026-11-05',
      subjectId: 'subj-math',
      subjectName: 'Mathematics',
      iconKey: 'Calculator',
      colorKey: 'sky',
      startTime: '08:00',
      endTime: '09:00',
      status: 'completed',
    });

    const todayKey = useProgressStore.getState().referenceDateKey;
    await focusSessionRepository.saveFocusSession({
      subjectId: 'subj-math',
      subjectName: 'Mathematics',
      sessionTitle: 'Morning Calculus',
      recordingMethod: 'timer',
      timerMode: 'countdown',
      status: 'completed',
      activeMs: 60 * 60_000,
      startedAt: `${todayKey}T08:00:00.000Z`,
      endedAt: `${todayKey}T09:00:00.000Z`,
      localDate: todayKey,
    });

    renderRoute('/app/progress');

    expect(
      await screen.findByTestId('progress-page-title'),
    ).toHaveTextContent('Your Progress');

    await waitFor(() => {
      expect(
        screen.getByTestId('kpi-total-study-time-value'),
      ).toHaveTextContent('1h');
    });

    // Verify 12-month activity calendar is rendered and clicking today's tile opens the day detail drawer
    expect(
      screen.getByTestId('progress-activity-calendar-section'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`calendar-day-${todayKey}`));
    expect(
      await screen.findByTestId('progress-day-detail-drawer'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('day-drawer-total-time')).toHaveTextContent('1h');
    fireEvent.click(screen.getByTestId('close-day-detail-drawer'));

    // Log a manual session via useFocusStore and verify immediate analytics update
    await useFocusStore.getState().logManualStudySession({
      subjectId: 'subj-math',
      subjectName: 'Mathematics',
      durationMinutes: 30,
      localDate: todayKey,
    });

    await waitFor(() => {
      expect(
        screen.getByTestId('kpi-total-study-time-value'),
      ).toHaveTextContent('1h 30m');
    });

    // Switch to Hindi and verify localization
    await usePreferenceStore.getState().setInterfaceLanguage('hi');
    await waitFor(() => {
      expect(screen.getByTestId('progress-page-title')).toHaveTextContent(
        'आपकी प्रगति',
      );
    });
  });
});
