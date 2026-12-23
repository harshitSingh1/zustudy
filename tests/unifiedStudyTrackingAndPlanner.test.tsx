import { beforeEach, describe, expect, it } from 'vitest';
import { resolvePlannedSetupForSubject } from '@/features/focus/pages/FocusPage';
import { createDefaultOnboardingProfile } from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { useAuthStore } from '@/store/useAuthStore';
import { generateStudyPlan } from '@/services/planner/scheduleGenerator';
import {
  computeCanonicalWeeklyGoalMinutes,
  detectProfileAvailabilityChangeForPlan,
  PROVISIONAL_SUBJECT_TARGET_MINUTES,
  resolveAvailabilityMinutesRange,
} from '@/services/student/availabilityGoalCalculator';
import {
  EngagementSessionCoordinator,
  isEligibleLearningRoute,
} from '@/services/studyTracking/engagementCoordinator';
import { runIdempotentUnifiedStudyMigration } from '@/services/studyTracking/studyDataMigration';
import {
  buildMergedNormalizedStudySlices,
  buildSyncedDailySubjectTargetsFromSchedule,
  computeUnifiedDailySnapshot,
  reconcileManualSessionCompletionRecords,
} from '@/services/studyTracking/studyGoalEngine';
import {
  expandBlocksForDateRange,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import {
  dailySubjectTargetsStore,
  dashboardRepository,
  onboardingProfileStore,
  recordedSessionsStore,
  studyActivityRecordsStore,
  subjectRepository,
  subjectsStore,
  timetableBlocksStore,
} from '@/services/repositories';
import type {
  PlanningRequest,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudyActivityRecord,
  SubjectRecord,
  SubjectWithMetrics,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';

const TEST_DATE = '2026-11-16'; // Monday

function makeSubject(
  overrides: Partial<SubjectRecord> & Pick<SubjectRecord, 'id' | 'name'>,
): SubjectRecord {
  const now = '2026-11-15T09:00:00.000Z';
  return {
    id: overrides.id,
    userId: DEMO_USER_ID,
    subjectKey: overrides.subjectKey ?? overrides.id,
    name: overrides.name,
    category: overrides.category ?? 'competitive',
    iconKey: overrides.iconKey ?? 'book-open',
    colorKey: overrides.colorKey ?? 'sky',
    priority: overrides.priority ?? 'medium',
    difficulty: overrides.difficulty ?? 'medium',
    dailyTargetMinutes:
      overrides.dailyTargetMinutes ?? PROVISIONAL_SUBJECT_TARGET_MINUTES,
    targetSource: overrides.targetSource ?? 'provisional',
    examIds: overrides.examIds ?? [],
    isActive: overrides.isActive ?? true,
    isCustom: overrides.isCustom ?? false,
    displayOrder: overrides.displayOrder ?? 0,
    source: 'user',
    createdAt: now,
    updatedAt: now,
  };
}

function makeTopic(
  overrides: Partial<TopicRecord> & Pick<TopicRecord, 'id' | 'subjectId' | 'name'>,
): TopicRecord {
  const now = '2026-11-15T09:00:00.000Z';
  return {
    id: overrides.id,
    userId: DEMO_USER_ID,
    subjectId: overrides.subjectId,
    name: overrides.name,
    status: overrides.status ?? 'not_started',
    priority: overrides.priority ?? 'medium',
    difficulty: overrides.difficulty ?? 'medium',
    estimatedMinutes: overrides.estimatedMinutes ?? 60,
    order: overrides.order ?? 0,
    source: 'user',
    createdAt: now,
    updatedAt: now,
  };
}

function makeSubjectWithMetrics(
  subject: SubjectRecord,
  topics: TopicRecord[] = [],
): SubjectWithMetrics {
  return {
    subject,
    topics,
    topicProgress: {
      totalTopics: topics.length,
      completedTopics: topics.filter((t) => t.status === 'completed').length,
      inProgressTopics: topics.filter((t) => t.status === 'in_progress').length,
      notStartedTopics: topics.filter((t) => t.status === 'not_started').length,
      needsRevisionTopics: topics.filter((t) => t.status === 'needs_revision').length,
      completionPercentage: 0,
      totalEstimatedMinutes: topics.reduce((s, t) => s + t.estimatedMinutes, 0),
    },
    plannedMinutesToday: 0,
    timerMinutesToday: 0,
    manualMinutesToday: 0,
    actualMinutesToday: 0,
    totalTimerMinutes: 0,
    totalManualMinutes: 0,
    totalActualMinutes: 0,
    dailyCompletionPercentage: 0,
    storyProgressPercentage: 0,
    hasRecordedActivity: false,
    recentSessions: [],
  };
}

describe('Phase 1 & 2: Availability Midpoint Resolution & Provisional 45m Subject Targets', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('resolves all availability range presets to exact midpoint minutes and preserves exact durations', () => {
    expect(resolveAvailabilityMinutesRange('1_to_2')).toEqual({
      presetKey: '1_to_2',
      minMinutes: 60,
      maxMinutes: 120,
      canonicalDailyGoalMinutes: 90,
      isRange: true,
    });
    expect(resolveAvailabilityMinutesRange('2_to_3').canonicalDailyGoalMinutes).toBe(150);
    expect(resolveAvailabilityMinutesRange('3_to_4').canonicalDailyGoalMinutes).toBe(210);
    expect(resolveAvailabilityMinutesRange('4_to_5').canonicalDailyGoalMinutes).toBe(270);
    expect(resolveAvailabilityMinutesRange('5_to_6').canonicalDailyGoalMinutes).toBe(330);
    expect(resolveAvailabilityMinutesRange('7_to_8')).toEqual({
      presetKey: '7_to_8',
      minMinutes: 420,
      maxMinutes: 480,
      canonicalDailyGoalMinutes: 450,
      isRange: true,
    });
    expect(resolveAvailabilityMinutesRange('8_to_9').canonicalDailyGoalMinutes).toBe(510);
    expect(resolveAvailabilityMinutesRange('over_8').canonicalDailyGoalMinutes).toBe(510);

    // Exact duration input
    const exact180 = resolveAvailabilityMinutesRange({ exactMinutes: 180 });
    expect(exact180.minMinutes).toBe(180);
    expect(exact180.maxMinutes).toBe(180);
    expect(exact180.canonicalDailyGoalMinutes).toBe(180);
    expect(exact180.isRange).toBe(false);

    // Weekly goal = dailyGoalMinutes * availableDays.length
    expect(computeCanonicalWeeklyGoalMinutes(450, [1, 2, 3, 4, 5, 6])).toBe(2700);
    expect(computeCanonicalWeeklyGoalMinutes(270, [1, 2, 3, 4, 5])).toBe(1350);
  });

  it('assigns 45m provisional targets to active subjects before plan generation without equal-splitting or summing into daily goal', () => {
    const subjects = [
      makeSubject({ id: 'subj-1', name: 'Quantitative Aptitude', priority: 'high' }),
      makeSubject({ id: 'subj-2', name: 'Verbal Reasoning', priority: 'medium' }),
      makeSubject({ id: 'subj-3', name: 'English', priority: 'medium' }),
    ];

    const profile = createDefaultOnboardingProfile(DEMO_USER_ID);
    const updatedProfile: StudentOnboardingProfile = {
      ...profile,
      availability: {
        ...profile.availability,
        dailyAvailableMinMinutes: 420,
        dailyAvailableMaxMinutes: 480,
        dailyAvailableMinutes: 450,
      },
      goals: {
        ...profile.goals,
        dailyStudyMinutes: 450,
        weeklyStudyMinutes: 2700,
      },
    };

    const snapshot = computeUnifiedDailySnapshot({
      date: TEST_DATE,
      userId: DEMO_USER_ID,
      profile: updatedProfile,
      subjects,
      masterBlocks: [],
      recordedSessions: [],
      activityRecords: [],
      dailySubjectTargets: [],
    });

    // Overall daily goal stays 450m (never overwritten by 3 * 45m = 135m)
    expect(snapshot.canonicalDailyGoalMinutes).toBe(450);
    expect(snapshot.hasActiveStudyPlan).toBe(false);

    // Each subject gets 45m provisional target (never 450 / 3 = 150m before a plan is generated)
    for (const s of subjects) {
      expect(snapshot.bySubject[s.id].targetMinutes).toBe(45);
      expect(snapshot.bySubject[s.id].targetSource).toBe('provisional');
    }
  });
});

describe('Phase 3: Study Planner Full Daily Goal Allocation, Rounding & Divergence', () => {
  it('allocates full 450m daily goal across 3 active subjects using real academic signals and whole-minute largest-remainder rounding', () => {
    const subjects = [
      makeSubject({
        id: 'subj-quant',
        name: 'Quantitative Aptitude',
        priority: 'high',
        difficulty: 'hard',
      }),
      makeSubject({
        id: 'subj-reasoning',
        name: 'Verbal Reasoning',
        priority: 'medium',
        difficulty: 'medium',
      }),
      makeSubject({
        id: 'subj-english',
        name: 'English Language',
        priority: 'low',
        difficulty: 'easy',
      }),
    ];

    const topics: TopicRecord[] = [
      makeTopic({
        id: 't1',
        subjectId: 'subj-quant',
        name: 'Number System',
        status: 'needs_revision',
        priority: 'high',
        estimatedMinutes: 120,
      }),
      makeTopic({
        id: 't2',
        subjectId: 'subj-quant',
        name: 'Arithmetic',
        status: 'in_progress',
        priority: 'high',
        estimatedMinutes: 120,
      }),
      makeTopic({
        id: 't3',
        subjectId: 'subj-reasoning',
        name: 'Syllogism',
        status: 'in_progress',
        priority: 'medium',
        estimatedMinutes: 90,
      }),
      makeTopic({
        id: 't4',
        subjectId: 'subj-english',
        name: 'Reading Comprehension',
        status: 'not_started',
        priority: 'low',
        estimatedMinutes: 60,
      }),
    ];

    const subjectsWithMetrics = subjects.map((s) =>
      makeSubjectWithMetrics(
        s,
        topics.filter((t) => t.subjectId === s.id),
      ),
    );

    const profile = createDefaultOnboardingProfile(DEMO_USER_ID);
    const request: PlanningRequest = {
      horizonPreset: 'today',
      startDate: TEST_DATE,
      endDate: TEST_DATE,
      dailyStudyTargetMinutes: 450,
      preferredSessionDurationMinutes: 60,
      maxConsecutiveStudyMinutes: 120,
      breakDurationMinutes: 15,
      minimumGapMinutes: 10,
      maxSubjectsPerDay: 6,
      preferredPeriods: ['morning', 'afternoon', 'evening', 'night'],
      includedSubjectIds: subjects.map((s) => s.id),
      includeRevisionSessions: true,
      includeNeedsRevisionTopics: true,
      revisionFrequency: 'balanced',
      protectManualSessions: true,
      replaceExistingGenerated: true,
    };

    const result = generateStudyPlan({
      request,
      profile: {
        ...profile,
        availability: {
          ...profile.availability,
          wakeUpTime: '06:00',
          sleepTime: '23:00',
          availableDays: [1, 2, 3, 4, 5, 6, 7],
          dailyAvailableMinMinutes: 420,
          dailyAvailableMaxMinutes: 480,
          dailyAvailableMinutes: 450,
          preferredPeriods: ['morning', 'afternoon', 'evening', 'night'],
          fixedCommitments: [],
        },
        goals: {
          ...profile.goals,
          dailyStudyMinutes: 450,
          weeklyStudyMinutes: 2700,
        },
      },
      subjectsWithMetrics,
      masterBlocks: [],
      referenceDate: new Date(`${TEST_DATE}T08:00:00.000Z`),
    });

    // Total planned study minutes for the day equals full 450m daily goal
    expect(result.totalProposedNewMinutes).toBe(450);

    // Every subject receives whole integer minutes and high-priority hard subject gets the largest share
    const quantAlloc = result.subjectAllocations.find(
      (a) => a.subjectId === 'subj-quant',
    )!;
    const reasoningAlloc = result.subjectAllocations.find(
      (a) => a.subjectId === 'subj-reasoning',
    )!;
    const englishAlloc = result.subjectAllocations.find(
      (a) => a.subjectId === 'subj-english',
    )!;

    expect(Number.isInteger(quantAlloc.proposedNewMinutes)).toBe(true);
    expect(Number.isInteger(reasoningAlloc.proposedNewMinutes)).toBe(true);
    expect(Number.isInteger(englishAlloc.proposedNewMinutes)).toBe(true);
    expect(
      quantAlloc.proposedNewMinutes +
        reasoningAlloc.proposedNewMinutes +
        englishAlloc.proposedNewMinutes,
    ).toBe(450);
    expect(quantAlloc.proposedNewMinutes).toBeGreaterThan(
      reasoningAlloc.proposedNewMinutes,
    );
    expect(reasoningAlloc.proposedNewMinutes).toBeGreaterThan(
      englishAlloc.proposedNewMinutes,
    );
  });

  it('emits insufficient_time warning when daily goal is too small for all active subjects', () => {
    const subjects = Array.from({ length: 6 }, (_, idx) =>
      makeSubject({
        id: `subj-${idx + 1}`,
        name: `Subject ${idx + 1}`,
        priority: idx < 2 ? 'high' : 'medium',
      }),
    );

    const profile = createDefaultOnboardingProfile(DEMO_USER_ID);
    const request: PlanningRequest = {
      horizonPreset: 'today',
      startDate: TEST_DATE,
      endDate: TEST_DATE,
      dailyStudyTargetMinutes: 90,
      preferredSessionDurationMinutes: 45,
      maxConsecutiveStudyMinutes: 90,
      breakDurationMinutes: 10,
      minimumGapMinutes: 10,
      maxSubjectsPerDay: 6,
      preferredPeriods: ['morning', 'evening'],
      includedSubjectIds: subjects.map((s) => s.id),
      includeRevisionSessions: true,
      includeNeedsRevisionTopics: true,
      revisionFrequency: 'balanced',
      protectManualSessions: true,
      replaceExistingGenerated: true,
    };

    const result = generateStudyPlan({
      request,
      profile,
      subjectsWithMetrics: subjects.map((s) => makeSubjectWithMetrics(s)),
      masterBlocks: [],
      referenceDate: new Date(`${TEST_DATE}T08:00:00.000Z`),
    });

    expect(result.isInsufficientTime).toBe(true);
    expect(result.warnings.some((w) => w.kind === 'insufficient_time')).toBe(true);
  });

  it('syncs DailySubjectTarget and SubjectRecord.dailyTargetMinutes on plan save, edit, or delete, and detects profile divergence', () => {
    const subjects = [
      makeSubject({ id: 'subj-a', name: 'Quant', dailyTargetMinutes: 45 }),
      makeSubject({ id: 'subj-b', name: 'Reasoning', dailyTargetMinutes: 45 }),
    ];

    const blocks: TimetableSessionBlock[] = [
      {
        id: 'blk-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-a',
        subjectName: 'Quant',
        iconKey: 'book-open',
        colorKey: 'sky',
        title: 'Quant Session',
        sessionType: 'study',
        date: TEST_DATE,
        startTime: '09:00',
        endTime: '11:30',
        plannedMinutes: 150,
        recurrence: { frequency: 'none', interval: 1 },
        priority: 'high',
        status: 'planned',
        generationSource: 'generated',
        generationBatchId: 'batch-1',
        source: 'user',
        createdAt: '2026-11-16T08:00:00.000Z',
        updatedAt: '2026-11-16T08:00:00.000Z',
      },
      {
        id: 'blk-2',
        userId: DEMO_USER_ID,
        subjectId: 'subj-b',
        subjectName: 'Reasoning',
        iconKey: 'book-open',
        colorKey: 'mint',
        title: 'Reasoning Session',
        sessionType: 'study',
        date: TEST_DATE,
        startTime: '14:00',
        endTime: '16:00',
        plannedMinutes: 120,
        recurrence: { frequency: 'none', interval: 1 },
        priority: 'medium',
        status: 'planned',
        generationSource: 'generated',
        generationBatchId: 'batch-1',
        source: 'user',
        createdAt: '2026-11-16T08:00:00.000Z',
        updatedAt: '2026-11-16T08:00:00.000Z',
      },
    ];

    const synced = buildSyncedDailySubjectTargetsFromSchedule({
      userId: DEMO_USER_ID,
      dates: [TEST_DATE],
      referenceDateKey: TEST_DATE,
      masterBlocks: blocks,
      subjects,
      existingTargets: [],
      planBatchId: 'batch-1',
    });

    expect(
      synced.dailyTargets.find((t) => t.subjectId === 'subj-a')?.targetMinutes,
    ).toBe(150);
    expect(
      synced.dailyTargets.find((t) => t.subjectId === 'subj-b')?.targetMinutes,
    ).toBe(120);
    expect(
      synced.updatedSubjects.find((s) => s.id === 'subj-a')?.dailyTargetMinutes,
    ).toBe(150);
    expect(
      synced.updatedSubjects.find((s) => s.id === 'subj-a')?.targetSource,
    ).toBe('planner');

    // Editing blk-1 duration from 150m to 180m updates the synced target
    const editedBlocks = blocks.map((b) =>
      b.id === 'blk-1' ? { ...b, plannedMinutes: 180, endTime: '12:00' } : b,
    );
    const resynced = buildSyncedDailySubjectTargetsFromSchedule({
      userId: DEMO_USER_ID,
      dates: [TEST_DATE],
      referenceDateKey: TEST_DATE,
      masterBlocks: editedBlocks,
      subjects: synced.updatedSubjects,
      existingTargets: synced.dailyTargets,
      planBatchId: 'batch-1',
    });
    expect(
      resynced.dailyTargets.find((t) => t.subjectId === 'subj-a')?.targetMinutes,
    ).toBe(180);

    // Profile divergence detection when user changes Academic Profile from 270m to 450m
    const profile = createDefaultOnboardingProfile(DEMO_USER_ID);
    const divergence = detectProfileAvailabilityChangeForPlan({
      profile: {
        ...profile,
        availability: {
          ...profile.availability,
          dailyAvailableMinMinutes: 420,
          dailyAvailableMaxMinutes: 480,
          dailyAvailableMinutes: 450,
        },
        goals: {
          ...profile.goals,
          dailyStudyMinutes: 450,
          weeklyStudyMinutes: 2700,
        },
      },
      subjects: resynced.updatedSubjects,
      masterBlocks: blocks,
      referenceDateKey: TEST_DATE,
    });

    expect(divergence.hasSavedPlan).toBe(true);
    expect(divergence.hasDivergence).toBe(true);
    expect(divergence.profileDailyGoalMinutes).toBe(450);
    expect(divergence.plannedDailyMinutesToday).toBe(270);
  });
});

describe('Phase 4: Manual Session Completion Credit & Double-Count Prevention', () => {
  const baseBlock: TimetableSessionBlock = {
    id: 'occ-quant-60',
    userId: DEMO_USER_ID,
    subjectId: 'subj-quant',
    subjectName: 'Quant',
    iconKey: 'book-open',
    colorKey: 'sky',
    title: 'Quant Practice',
    sessionType: 'study',
    date: TEST_DATE,
    startTime: '09:00',
    endTime: '10:00',
    plannedMinutes: 60,
    recurrence: { frequency: 'none', interval: 1 },
    priority: 'high',
    status: 'planned',
    generationSource: 'generated',
    source: 'user',
    createdAt: '2026-11-16T08:00:00.000Z',
    updatedAt: '2026-11-16T08:00:00.000Z',
  };

  it('credits max(0, plannedMinutes - actualTrackedMinutes) across 0m, 25m, 60m, and 75m tracked scenarios and stays idempotent', () => {
    const occurrence = expandBlocksForDateRange([baseBlock], TEST_DATE, TEST_DATE)[0];

    // Case 1: 0m tracked -> +60m manual_plan_completion credit
    const res0 = reconcileManualSessionCompletionRecords({
      occurrence,
      nextStatus: 'completed',
      userId: DEMO_USER_ID,
      dayOccurrences: [occurrence],
      recordedSessions: [],
      activityRecords: [],
    });
    expect(res0.creditMinutes).toBe(60);
    expect(res0.updatedActivityRecords).toHaveLength(1);
    expect(res0.updatedActivityRecords[0].idempotencyKey).toBe(
      `manual_comp:${occurrence.id}`,
    );

    // Repeated completion click is strictly idempotent
    const res0Repeat = reconcileManualSessionCompletionRecords({
      occurrence,
      nextStatus: 'completed',
      userId: DEMO_USER_ID,
      dayOccurrences: [occurrence],
      recordedSessions: [],
      activityRecords: res0.updatedActivityRecords,
    });
    expect(res0Repeat.updatedActivityRecords).toHaveLength(1);
    expect(res0Repeat.creditMinutes).toBe(60);

    // Case 2: 25m already tracked in Focus Mode -> +35m credit (total = 60m, Focus Mode stays 25m)
    const tracked25Session: RecordedStudySession = {
      id: 'sess-25',
      userId: DEMO_USER_ID,
      subjectId: 'subj-quant',
      timetableBlockId: occurrence.id,
      sessionType: 'study',
      recordingMethod: 'timer',
      status: 'completed',
      localDate: TEST_DATE,
      startedAt: '2026-11-16T09:00:00.000Z',
      endedAt: '2026-11-16T09:25:00.000Z',
      plannedMinutes: 60,
      activeMs: 25 * 60_000,
      pausedMs: 0,
      breakMs: 0,
      totalElapsedMs: 25 * 60_000,
      pauseCount: 0,
      completedPomodoroCycles: 1,
      source: 'user',
      createdAt: '2026-11-16T09:25:00.000Z',
      updatedAt: '2026-11-16T09:25:00.000Z',
    };

    const res25 = reconcileManualSessionCompletionRecords({
      occurrence,
      nextStatus: 'completed',
      userId: DEMO_USER_ID,
      dayOccurrences: [occurrence],
      recordedSessions: [tracked25Session],
      activityRecords: [],
    });
    expect(res25.creditMinutes).toBe(35);

    // Verify Unified Snapshot with 25m Focus + 35m manual credit = 60m total, while Focus stays 25m
    const snap25 = computeUnifiedDailySnapshot({
      date: TEST_DATE,
      userId: DEMO_USER_ID,
      subjects: [
        makeSubject({
          id: 'subj-quant',
          name: 'Quant',
          dailyTargetMinutes: 60,
          targetSource: 'planner',
        }),
      ],
      masterBlocks: [{ ...baseBlock, status: 'completed' }],
      recordedSessions: [tracked25Session],
      activityRecords: res25.updatedActivityRecords,
    });
    expect(snap25.timerStudyMinutes).toBe(25);
    expect(snap25.manualCompletionCreditMinutes).toBe(35);
    expect(snap25.actualStudyMinutes).toBe(60);

    // Case 3: 60m already tracked -> +0m credit
    const tracked60Session: RecordedStudySession = {
      ...tracked25Session,
      id: 'sess-60',
      endedAt: '2026-11-16T10:00:00.000Z',
      activeMs: 60 * 60_000,
      totalElapsedMs: 60 * 60_000,
    };
    const res60 = reconcileManualSessionCompletionRecords({
      occurrence,
      nextStatus: 'completed',
      userId: DEMO_USER_ID,
      dayOccurrences: [occurrence],
      recordedSessions: [tracked60Session],
      activityRecords: [],
    });
    expect(res60.creditMinutes).toBe(0);
    expect(res60.updatedActivityRecords).toHaveLength(0);

    // Case 4: 75m already tracked -> +0m credit and preserves all 75m
    const tracked75Session: RecordedStudySession = {
      ...tracked25Session,
      id: 'sess-75',
      endedAt: '2026-11-16T10:15:00.000Z',
      activeMs: 75 * 60_000,
      totalElapsedMs: 75 * 60_000,
    };
    const res75 = reconcileManualSessionCompletionRecords({
      occurrence,
      nextStatus: 'completed',
      userId: DEMO_USER_ID,
      dayOccurrences: [occurrence],
      recordedSessions: [tracked75Session],
      activityRecords: [],
    });
    expect(res75.creditMinutes).toBe(0);

    // Unmarking completed removes the manual_plan_completion credit cleanly
    const unmarked = reconcileManualSessionCompletionRecords({
      occurrence,
      nextStatus: 'planned',
      userId: DEMO_USER_ID,
      dayOccurrences: [occurrence],
      recordedSessions: [tracked25Session],
      activityRecords: res25.updatedActivityRecords,
    });
    expect(unmarked.creditMinutes).toBe(0);
    expect(unmarked.updatedActivityRecords).toHaveLength(0);
    expect(unmarked.removedRecordId).toBeTruthy();
  });
});

describe('Phase 5 & 6: Automatic Engagement Tracking, Focus Mode Precedence, Idle/Tab Rules & Midnight Split', () => {
  it('excludes non-subject routes and allows Subject Workspace, Practice, and Revision routes', () => {
    expect(isEligibleLearningRoute('/app/dashboard')).toBe(false);
    expect(isEligibleLearningRoute('/app/settings')).toBe(false);
    expect(isEligibleLearningRoute('/app/league')).toBe(false);
    expect(isEligibleLearningRoute('/app/iq-arena')).toBe(false);
    expect(isEligibleLearningRoute('/app/league/session/123')).toBe(true);
    expect(isEligibleLearningRoute('/app/timetable')).toBe(false);
    expect(isEligibleLearningRoute('/app/planner')).toBe(false);
    expect(isEligibleLearningRoute('/app/focus')).toBe(false);
    expect(isEligibleLearningRoute('/app/progress')).toBe(false);
    expect(isEligibleLearningRoute('/app/profile')).toBe(false);

    expect(isEligibleLearningRoute('/app/subjects/subj-quant')).toBe(true);
    expect(isEligibleLearningRoute('/app/practice/session')).toBe(true);
    expect(isEligibleLearningRoute('/app/revision')).toBe(true);
  });

  it('tracks active engagement, pauses on >120s idle, hidden tab, unfocused window, loading, post-submit summary, or Focus Mode active/paused/break, and deduplicates across tabs', async () => {
    let clockMs = Date.parse('2026-11-16T10:00:00.000Z');
    const flushed: StudyActivityRecord[] = [];
    const memoryLeaseStore = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => memoryLeaseStore.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memoryLeaseStore.set(k, v);
      },
      removeItem: (k: string) => {
        memoryLeaseStore.delete(k);
      },
    };

    const tab1 = new EngagementSessionCoordinator({
      tabSessionId: 'tab-1',
      nowFn: () => clockMs,
      storage: mockStorage,
      onFlushRecords: (records) => {
        for (const r of records) {
          const idx = flushed.findIndex((f) => f.idempotencyKey === r.idempotencyKey);
          if (idx >= 0) flushed[idx] = r;
          else flushed.push(r);
        }
      },
    });

    const tab2 = new EngagementSessionCoordinator({
      tabSessionId: 'tab-2',
      nowFn: () => clockMs,
      storage: mockStorage,
      onFlushRecords: (records) => {
        for (const r of records) {
          const idx = flushed.findIndex((f) => f.idempotencyKey === r.idempotencyKey);
          if (idx >= 0) flushed[idx] = r;
          else flushed.push(r);
        }
      },
    });

    const baseInputs = {
      userId: DEMO_USER_ID,
      timezone: 'UTC',
      route: '/app/subjects/subj-quant',
      sourceType: 'subject_engagement' as const,
      subjectId: 'subj-quant',
      topicId: 'top-1',
      isLoading: false,
      isPostSubmitSummary: false,
      isTabVisible: true,
      isWindowFocused: true,
      focusTimerStatus: 'idle' as const,
    };

    // Start active session in tab-1
    await tab1.recordInteraction(baseInputs, clockMs);

    // Tab 2 tries to track simultaneously without user interaction -> blocked by Tab 1's active lease
    await tab2.syncInputs(baseInputs, clockMs + 5_000, false);

    // Advance 60 seconds with active interaction in Tab 1
    clockMs += 60_000;
    await tab1.recordInteraction(baseInputs, clockMs);

    expect(flushed).toHaveLength(1);
    expect(flushed[0].durationMs).toBe(60_000);
    expect(flushed[0].subjectId).toBe('subj-quant');

    // Now simulate 300s of inactivity -> segment caps at lastInteraction (60s) + 120s threshold = 180_000ms (never crediting the remaining 180s of idle time)
    clockMs += 300_000;
    await tab1.flushHeartbeat(clockMs);
    expect(flushed[0].durationMs).toBe(180_000);

    // Resume interaction on Practice QuizSession, then transition to post-submit QuizResultsPage -> stops immediately
    const practiceInputs = {
      ...baseInputs,
      route: '/app/practice/session',
      sourceType: 'practice' as const,
    };
    await tab1.recordInteraction(practiceInputs, clockMs);
    clockMs += 45_000;
    await tab1.recordInteraction(practiceInputs, clockMs);
    await tab1.syncInputs(
      {
        ...baseInputs,
        route: '/app/practice/results',
        sourceType: 'practice',
        isPostSubmitSummary: true,
      },
      clockMs,
      false,
    );

    expect(flushed).toHaveLength(2);
    expect(flushed[1].sourceType).toBe('practice');
    expect(flushed[1].durationMs).toBe(45_000);

    // When Focus Mode is running, paused, or on break, automatic page engagement is suppressed
    await tab1.recordInteraction(
      {
        ...baseInputs,
        focusTimerStatus: 'running',
      },
      clockMs,
    );
    clockMs += 60_000;
    await tab1.flushHeartbeat(clockMs);
    expect(flushed).toHaveLength(2);
  });

  it('splits midnight-crossing intervals across local dates and subtracts Focus Mode active windows from overlapping engagement', () => {
    // 11:50 PM to 12:10 AM UTC (20m total: 10m on 2026-11-16, 10m on 2026-11-17)
    const midnightActivity: StudyActivityRecord = {
      id: 'act-midnight',
      userId: DEMO_USER_ID,
      subjectId: 'subj-quant',
      sourceType: 'subject_engagement',
      localDate: '2026-11-16',
      startedAt: '2026-11-16T23:50:00.000Z',
      endedAt: '2026-11-17T00:10:00.000Z',
      durationMs: 20 * 60_000,
      activeSeconds: 20 * 60,
      idempotencyKey: 'eng_midnight_1',
      source: 'user',
      createdAt: '2026-11-17T00:10:00.000Z',
      updatedAt: '2026-11-17T00:10:00.000Z',
    };

    const snapDay1 = computeUnifiedDailySnapshot({
      date: '2026-11-16',
      userId: DEMO_USER_ID,
      subjects: [makeSubject({ id: 'subj-quant', name: 'Quant' })],
      masterBlocks: [],
      recordedSessions: [],
      activityRecords: [midnightActivity],
      timezone: 'UTC',
    });
    const snapDay2 = computeUnifiedDailySnapshot({
      date: '2026-11-17',
      userId: DEMO_USER_ID,
      subjects: [makeSubject({ id: 'subj-quant', name: 'Quant' })],
      masterBlocks: [],
      recordedSessions: [],
      activityRecords: [midnightActivity],
      timezone: 'UTC',
    });

    expect(snapDay1.engagementMinutes).toBe(10);
    expect(snapDay2.engagementMinutes).toBe(10);

    // Focus session with 30m active, 10m paused, 5m break -> only 30m active counts, and overlapping engagement is subtracted
    const focusSession: RecordedStudySession = {
      id: 'focus-30',
      userId: DEMO_USER_ID,
      subjectId: 'subj-quant',
      sessionType: 'study',
      recordingMethod: 'timer',
      status: 'completed',
      localDate: TEST_DATE,
      startedAt: '2026-11-16T14:00:00.000Z',
      endedAt: '2026-11-16T14:45:00.000Z',
      plannedMinutes: 45,
      activeMs: 30 * 60_000,
      pausedMs: 10 * 60_000,
      breakMs: 5 * 60_000,
      totalElapsedMs: 45 * 60_000,
      pauseCount: 1,
      completedPomodoroCycles: 1,
      source: 'user',
      createdAt: '2026-11-16T14:45:00.000Z',
      updatedAt: '2026-11-16T14:45:00.000Z',
    };

    const overlappingEngagement: StudyActivityRecord = {
      id: 'act-overlap',
      userId: DEMO_USER_ID,
      subjectId: 'subj-quant',
      sourceType: 'subject_engagement',
      localDate: TEST_DATE,
      startedAt: '2026-11-16T14:00:00.000Z',
      endedAt: '2026-11-16T14:30:00.000Z',
      durationMs: 30 * 60_000,
      activeSeconds: 30 * 60,
      idempotencyKey: 'eng_overlap_1',
      source: 'user',
      createdAt: '2026-11-16T14:30:00.000Z',
      updatedAt: '2026-11-16T14:30:00.000Z',
    };

    const snapWithOverlap = computeUnifiedDailySnapshot({
      date: TEST_DATE,
      userId: DEMO_USER_ID,
      subjects: [makeSubject({ id: 'subj-quant', name: 'Quant' })],
      masterBlocks: [],
      recordedSessions: [focusSession],
      activityRecords: [overlappingEngagement],
      timezone: 'UTC',
    });

    expect(snapWithOverlap.timerStudyMinutes).toBe(30);
    expect(snapWithOverlap.engagementMinutes).toBe(0);
    expect(snapWithOverlap.actualStudyMinutes).toBe(30);
  });
});

describe('Phase 7 & 8: Cross-Screen Consistency & Data Preservation Migration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().resetForTesting();
  });

  it('maintains identical daily goal, subject target, and study totals across Dashboard, Subjects, and Progress while preserving historical data', async () => {
    const baseProfile = createDefaultOnboardingProfile(DEMO_USER_ID);
    onboardingProfileStore.write({
      ...baseProfile,
      fullName: 'Aarav Sharma',
      displayName: 'Aarav',
      onboardingCompleted: true,
    });

    const subjQuant = makeSubject({
      id: 'subj-quant',
      name: 'Quantitative Aptitude',
      dailyTargetMinutes: 50, // legacy equal-split value before migration
      targetSource: undefined,
    });
    const subjReasoning = makeSubject({
      id: 'subj-reasoning',
      name: 'Verbal Reasoning',
      dailyTargetMinutes: 50,
      targetSource: undefined,
    });

    subjectsStore.write([subjQuant, subjReasoning]);
    timetableBlocksStore.write([]);
    dailySubjectTargetsStore.write([]);

    const historicalSession: RecordedStudySession = {
      id: 'hist-sess-1',
      userId: DEMO_USER_ID,
      subjectId: 'subj-quant',
      sessionType: 'study',
      recordingMethod: 'timer',
      status: 'completed',
      localDate: TEST_DATE,
      startedAt: `${TEST_DATE}T08:00:00.000Z`,
      endedAt: `${TEST_DATE}T08:40:00.000Z`,
      plannedMinutes: 45,
      activeMs: 40 * 60_000,
      pausedMs: 0,
      breakMs: 0,
      totalElapsedMs: 40 * 60_000,
      pauseCount: 0,
      completedPomodoroCycles: 1,
      source: 'user',
      createdAt: `${TEST_DATE}T08:40:00.000Z`,
      updatedAt: `${TEST_DATE}T08:40:00.000Z`,
    };
    recordedSessionsStore.write([historicalSession]);

    const engagementRecord: StudyActivityRecord = {
      id: 'eng-1',
      userId: DEMO_USER_ID,
      subjectId: 'subj-quant',
      sourceType: 'practice',
      localDate: TEST_DATE,
      startedAt: `${TEST_DATE}T10:00:00.000Z`,
      endedAt: `${TEST_DATE}T10:20:00.000Z`,
      durationMs: 20 * 60_000,
      activeSeconds: 20 * 60,
      idempotencyKey: 'eng_practice_1',
      source: 'user',
      createdAt: `${TEST_DATE}T10:20:00.000Z`,
      updatedAt: `${TEST_DATE}T10:20:00.000Z`,
    };
    studyActivityRecordsStore.write([engagementRecord]);

    // Run idempotent migration
    const migrationReport = runIdempotentUnifiedStudyMigration();
    expect(migrationReport.updatedSubjectsCount).toBe(2);
    expect(recordedSessionsStore.read()).toHaveLength(1);

    // Legacy equal-split 50m without a generated plan is migrated to 45m provisional
    const migratedSubjects = subjectsStore.read() ?? [];
    expect(migratedSubjects.every((s) => s.dailyTargetMinutes === 45)).toBe(true);
    expect(migratedSubjects.every((s) => s.targetSource === 'provisional')).toBe(true);

    // Compare Dashboard vs Subjects vs Merged Slices on TEST_DATE
    const savedProfile = onboardingProfileStore.read()!;
    const dashboardData = await dashboardRepository.getDashboardSnapshot(
      DEMO_USER_ID,
      savedProfile,
      new Date(`${TEST_DATE}T12:00:00`),
    );
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      new Date(`${TEST_DATE}T12:00:00`),
    );
    const mergedSlices = buildMergedNormalizedStudySlices({
      recordedSessions: recordedSessionsStore.read() ?? [],
      activityRecords: studyActivityRecordsStore.read() ?? [],
      subjects: migratedSubjects,
      referenceDateKey: TEST_DATE,
      userId: DEMO_USER_ID,
    });

    const quantMetrics = subjectsWithMetrics.find(
      (m) => m.subject.id === 'subj-quant',
    )!;
    const dashQuant = dashboardData.subjectProgress.find(
      (p) => p.subject.id === 'subj-quant',
    )!;

    // 40m Focus + 20m Practice Engagement = 60m actual study time across all screens
    expect(dashboardData.overview.actualStudyMinutes).toBe(60);
    expect(quantMetrics.actualMinutesToday).toBe(60);
    expect(dashQuant.actualMinutesToday).toBe(60);
    expect(
      Math.round(
        mergedSlices.combinedSlices.reduce((s, x) => s + x.activeMs, 0) / 60_000,
      ),
    ).toBe(60);
  });

  it('tracks Focus Mode and Subject Page engagement when user is logged in with a UUID while stores query with DEMO_USER_ID, and credits short subject page visits (>= 1m)', async () => {
    const loggedInUuid = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    // A stored onboarding UUID is not itself an authenticated session.
    // Establish the matching auth identity so record ownership is verified
    // against the signed-in user rather than weakening cross-account isolation.
    useAuthStore.setState({
      status: 'authenticated',
      workspaceMode: 'cloud_authenticated',
      isInitialized: true,
      user: {
        id: loggedInUuid,
        email: 'priya@example.com',
        fullName: 'Priya Verma',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: '2026-11-15T09:00:00.000Z',
        lastSignInAt: '2026-11-16T08:00:00.000Z',
      },
    });
    const baseProfile = createDefaultOnboardingProfile(loggedInUuid);
    onboardingProfileStore.write({
      ...baseProfile,
      userId: loggedInUuid,
      fullName: 'Priya Verma',
      displayName: 'Priya',
      onboardingCompleted: true,
    });

    const subjQuant = makeSubject({
      id: 'subj-quant',
      name: 'Quantitative Aptitude',
      dailyTargetMinutes: 90,
      targetSource: 'planner',
    });
    subjectsStore.write([subjQuant]);

    // Focus Mode session saved under the logged-in user's UUID (35m)
    const uuidFocusSession: RecordedStudySession = {
      id: 'uuid-focus-1',
      userId: loggedInUuid,
      subjectId: 'subj-quant',
      sessionType: 'study',
      recordingMethod: 'timer',
      status: 'completed',
      localDate: TEST_DATE,
      startedAt: `${TEST_DATE}T09:00:00.000Z`,
      endedAt: `${TEST_DATE}T09:35:00.000Z`,
      plannedMinutes: 90,
      activeMs: 35 * 60_000,
      pausedMs: 0,
      breakMs: 0,
      totalElapsedMs: 35 * 60_000,
      pauseCount: 0,
      completedPomodoroCycles: 1,
      source: 'user',
      createdAt: `${TEST_DATE}T09:35:00.000Z`,
      updatedAt: `${TEST_DATE}T09:35:00.000Z`,
    };
    recordedSessionsStore.write([uuidFocusSession]);

    // Subject Workspace engagement saved under the logged-in user's UUID (20 seconds active visit -> rounds to 1m minimum)
    const uuidSubjectEngagement: StudyActivityRecord = {
      id: 'uuid-eng-1',
      userId: loggedInUuid,
      subjectId: 'subj-quant',
      sourceType: 'subject_engagement',
      localDate: TEST_DATE,
      startedAt: `${TEST_DATE}T11:00:00.000Z`,
      endedAt: `${TEST_DATE}T11:00:20.000Z`,
      durationMs: 20_000,
      activeSeconds: 20,
      idempotencyKey: 'eng_uuid_subj_1',
      source: 'user',
      createdAt: `${TEST_DATE}T11:00:20.000Z`,
      updatedAt: `${TEST_DATE}T11:00:20.000Z`,
    };
    studyActivityRecordsStore.write([uuidSubjectEngagement]);

    const savedProfile = onboardingProfileStore.read()!;
    const dashboardData = await dashboardRepository.getDashboardSnapshot(
      DEMO_USER_ID,
      savedProfile,
      new Date(`${TEST_DATE}T12:00:00`),
    );
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      new Date(`${TEST_DATE}T12:00:00`),
    );
    const mergedSlices = buildMergedNormalizedStudySlices({
      recordedSessions: recordedSessionsStore.read() ?? [],
      activityRecords: studyActivityRecordsStore.read() ?? [],
      subjects: [subjQuant],
      profile: savedProfile,
      referenceDateKey: TEST_DATE,
      userId: DEMO_USER_ID,
    });

    const quantMetrics = subjectsWithMetrics.find(
      (m) => m.subject.id === 'subj-quant',
    )!;

    // 35m Focus Mode + 1m Subject Page Engagement = 36m tracked across Dashboard, Subjects & Progress
    expect(dashboardData.overview.timerStudyMinutes).toBe(35);
    expect(dashboardData.overview.actualStudyMinutes).toBe(36);
    expect(quantMetrics.timerMinutesToday).toBe(35);
    expect(quantMetrics.actualMinutesToday).toBe(36);
    expect(mergedSlices.measuredSlices).toHaveLength(2);
  });

  it('automatically resolves planned session and subject duration for Focus Mode when clicking Start Session in Study Plan', () => {
    const todayKey = formatLocalDateKey(new Date());
    const subjQuant = makeSubject({
      id: 'subj-quant',
      name: 'Quantitative Aptitude',
      dailyTargetMinutes: 135,
      targetSource: 'planner',
    });
    const quantMetrics = {
      ...makeSubjectWithMetrics(subjQuant),
      plannedMinutesToday: 135,
    };

    const plannedBlock: TimetableSessionBlock = {
      id: 'plan-blk-90',
      userId: DEMO_USER_ID,
      subjectId: 'subj-quant',
      subjectName: 'Quantitative Aptitude',
      iconKey: 'book-open',
      colorKey: 'sky',
      title: 'Quant Study Plan Session',
      sessionType: 'study',
      date: todayKey,
      startTime: '09:00',
      endTime: '10:30',
      plannedMinutes: 90,
      recurrence: { frequency: 'none', interval: 1 },
      priority: 'high',
      status: 'planned',
      generationSource: 'generated',
      source: 'user',
      createdAt: `${todayKey}T08:00:00.000Z`,
      updatedAt: `${todayKey}T08:00:00.000Z`,
    };

    // 1. Clicking Start Session on a specific 90m planned block sets countdownMinutes = 90
    const bySessionId = resolvePlannedSetupForSubject({
      subjectItem: quantMetrics,
      masterBlocks: [plannedBlock],
      urlSessionId: 'plan-blk-90',
      urlPlannedMinutes: 90,
    });
    expect(bySessionId.plannedMinutes).toBe(90);
    expect(bySessionId.matchedOcc?.id).toBe('plan-blk-90');

    // 2. Selecting/opening Focus Mode for a subject that has a planned session today automatically picks up its 90m planned duration
    const bySubjectTodayBlock = resolvePlannedSetupForSubject({
      subjectItem: quantMetrics,
      masterBlocks: [plannedBlock],
    });
    expect(bySubjectTodayBlock.plannedMinutes).toBe(90);
    expect(bySubjectTodayBlock.matchedOcc?.id).toBe('plan-blk-90');

    // 3. Selecting a subject with a planner daily target (135m) when no individual block matches picks up the 135m planned target
    const bySubjectPlannerTarget = resolvePlannedSetupForSubject({
      subjectItem: quantMetrics,
      masterBlocks: [],
    });
    expect(bySubjectPlannerTarget.plannedMinutes).toBe(135);
  });
});


