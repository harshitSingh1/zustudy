import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  addDaysToDateKey,
  formatLocalDateKey,
} from '@/services/analytics/dateRangeUtils';
import {
  fetchAdminStudentDetail,
  fetchAdminStudents,
} from '@/services/admin/adminUserRepository';
import {
  goalsStore,
  onboardingProfileStore,
  plannerPreferencesStore,
  quizAttemptsStore,
  recordedSessionsStore,
  subjectsStore,
  syncRepository,
  gamificationAchievementsStore,
  gamificationLedgerStore,
  gamificationProfileStore,
  gamificationRewardsStore,
} from '@/services/repositories';
import {
  mapAcademicProfileToRow,
  mapGamificationProfileToRow,
  mapQuizAttemptToRow,
  mapRevisionScheduleToRow,
  mapRowToAcademicProfile,
  mapRowToGamificationProfile,
  mapRowToSubject,
  mapStudySessionToRow,
  mapSubjectToRow,
} from '@/services/repositories/supabase/mappers';
import { applySyncOperationToSupabase } from '@/services/repositories/supabase/supabaseEntityAdapter';
import {
  buildCanonicalProfileCompletionSummary,
  resolveAuthoritativeStudyTargets,
  resolveEducationSummary,
  resolveTargetExamSummary,
  sanitizeOptionalCollegeName,
} from '@/services/student/canonicalStudentService';
import {
  reconcileLocalStudentDataToSupabase,
  resetReconciliationTrackerForTesting,
} from '@/services/sync/localToRemoteReconciler';
import { pullAndReconcileRemoteStudentData } from '@/services/sync/remotePullService';
import { computeLevelProgressionSnapshot } from '@/services/gamification/levelEngine';
import { createDefaultPersonalizationProfile } from '@/services/gamification/rewardEngine';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useFocusStore } from '@/store/useFocusStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePlannerStore } from '@/store/usePlannerStore';
import { useProgressStore } from '@/store/useProgressStore';
import { StudentProfilePage } from '@/features/gamification/pages/StudentProfilePage';
import { AdminUserDetailPage } from '@/features/admin/pages/AdminUserDetailPage';
import type {
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionScheduleEntry,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  SubjectRecord,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  XpTransactionRecord,
} from '@/types/domain';
import * as supabaseClientModule from '@/lib/supabase/client';

function buildDateTimeIso(dateKey: string, hour: number, minute = 0): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0).toISOString();
}

describe('ZUSTUDY Critical Student Data Consistency & Profile Reconciliation', () => {
  const AUTH_USER_ID = '11111111-2222-4333-8444-555555555555';

  beforeEach(() => {
    localStorage.clear();
    // Most scenarios intentionally exercise local multi-user reconciliation
    // with synthetic user IDs. Never send them to a real Supabase project.
    // Dedicated remote-adapter scenarios below explicitly opt in and mock
    // the Supabase client, preserving strict remote error assertions.
    vi.restoreAllMocks();
    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: AUTH_USER_ID,
        email: 'harshit.ibps@zustudy.internal',
        fullName: 'Harshit Singh',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
        lastSignInAt: new Date().toISOString(),
      },
    });
    useAdminStore.setState({
      isAdmin: true,
      adminRole: 'super_admin',
      adminEmail: 'sharshitsingh007@gmail.com',
      adminUserId: 'admin-001',
      selectedStudent: null,
      students: [],
    });
    useOnboardingStore.setState({ status: 'idle', error: null });
    useDashboardStore.setState({ status: 'idle', snapshot: null, error: null });
    useProgressStore.setState({ status: 'idle', snapshot: null, twelveMonthSummary: null });
    usePlannerStore.setState({ status: 'idle' });
    useConsistencyStore.setState({ status: 'idle', goals: [], streakSummary: null });
    useGamificationStore.setState({
      status: 'idle',
      ledger: [],
      unlockedAchievements: [],
      analyticsSummary: null,
    });
  });

  function seedAuthoritativeStudentScenario() {
    const todayKey = formatLocalDateKey(new Date());
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    const twoDaysAgoKey = addDaysToDateKey(todayKey, -2);

    const nowIso = new Date().toISOString();
    const profile: StudentOnboardingProfile = {
      id: `prof-${AUTH_USER_ID}`,
      userId: AUTH_USER_ID,
      source: 'user',
      displayName: 'Harshit Singh',
      fullName: 'Harshit Singh',
      avatarKey: 'scholar',
      preferredLanguage: 'en',
      timezone: 'Asia/Kolkata',
      examinations: [
        {
          id: 'exam-ibps-so',
          examKey: 'ibps_so',
          name: 'IBPS SO',
          category: 'banking',
          targetYear: 2027,
        },
      ],
      exploringExaminations: false,
      education: {
        type: 'aspirant',
        educationStage: 'graduate',
        course: 'B.Tech Computer Science',
        stream: 'IT Officer & Banking Aptitude',
        academicSubjects: [],
        attendsCoaching: false,
        coachingSchedule: [],
      },
      subjects: [
        {
          id: 'sub-quant',
          subjectKey: 'quant',
          name: 'Quantitative Aptitude',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'medium',
          examIds: ['exam-ibps-so'],
          isCustom: false,
        },
        {
          id: 'sub-reasoning',
          subjectKey: 'reasoning',
          name: 'Reasoning',
          category: 'competitive',
          iconKey: 'brain',
          colorKey: 'violet',
          priority: 'high',
          difficulty: 'medium',
          examIds: ['exam-ibps-so'],
          isCustom: false,
        },
        {
          id: 'sub-english',
          subjectKey: 'english',
          name: 'English Language',
          category: 'competitive',
          iconKey: 'book',
          colorKey: 'mint',
          priority: 'medium',
          difficulty: 'easy',
          examIds: ['exam-ibps-so'],
          isCustom: false,
        },
      ],
      availability: {
        dailyAvailableMinutes: 120,
        availableDays: [1, 2, 3, 4, 5, 6, 7],
        preferredPeriods: ['morning', 'evening'],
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
      onboardingCompletedAt: nowIso,
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      updatedAt: nowIso,
    };

    onboardingProfileStore.write(profile);

    goalsStore.write([
      {
        id: `goal-daily-${AUTH_USER_ID}`,
        userId: AUTH_USER_ID,
        type: 'daily_study_time',
        title: 'Daily Study Time Goal',
        frequency: 'daily',
        targetValue: 120,
        unit: 'minutes',
        startDate: twoDaysAgoKey,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    plannerPreferencesStore.write({
      userId: AUTH_USER_ID,
      horizonPreset: 'next_7_days',
      defaultDailyTargetMinutes: 120,
      preferredSessionDurationMinutes: 45,
      breakDurationMinutes: 10,
      minimumGapMinutes: 10,
      maxConsecutiveStudyMinutes: 90,
      preferredPeriods: ['morning', 'evening'],
      maxSubjectsPerDay: 3,
      revisionFrequency: 'balanced',
      includeNeedsRevisionTopics: true,
      autoRefreshGeneratedInPreview: true,
      protectManualSessions: true,
      excludedSubjectIds: [],
      updatedAt: new Date().toISOString(),
    });

    // 3 consecutive days: 3m two days ago + 2m yesterday + 3m today = 8m total
    const sessions: RecordedStudySession[] = [
      {
        id: 'sess-day-2',
        userId: AUTH_USER_ID,
        localDate: twoDaysAgoKey,
        subjectId: 'sub-quant',
        subjectName: 'Quantitative Aptitude',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 180_000, // 3m
        focusedSeconds: 180,
        startedAt: buildDateTimeIso(twoDaysAgoKey, 9, 0),
        endedAt: buildDateTimeIso(twoDaysAgoKey, 9, 3),
        source: 'user',
      },
      {
        id: 'sess-day-1',
        userId: AUTH_USER_ID,
        localDate: yesterdayKey,
        subjectId: 'sub-reasoning',
        subjectName: 'Reasoning',
        recordingMethod: 'manual',
        status: 'completed',
        activeMs: 120_000, // 2m
        focusedSeconds: 120,
        startedAt: buildDateTimeIso(yesterdayKey, 10, 0),
        endedAt: buildDateTimeIso(yesterdayKey, 10, 2),
        source: 'user',
      },
      {
        id: 'sess-today',
        userId: AUTH_USER_ID,
        localDate: todayKey,
        subjectId: 'sub-english',
        subjectName: 'English Language',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 180_000, // 3m
        focusedSeconds: 180,
        startedAt: buildDateTimeIso(todayKey, 11, 0),
        endedAt: buildDateTimeIso(todayKey, 11, 3),
        source: 'user',
      },
    ];
    recordedSessionsStore.write(sessions);
    quizAttemptsStore.write([]);

    return { todayKey, profile, sessions };
  }

  it('reconciles target exam, graduate stage, optional college, 120m daily target, 8m study, 3d streak, XP, and 100% completion across all workspaces', async () => {
    seedAuthoritativeStudentScenario();

    // Canonical selectors
    const storedProfile = onboardingProfileStore.read()!;
    const examSummary = resolveTargetExamSummary(storedProfile);
    expect(examSummary.primaryExamLabel).toBe('IBPS SO · 2027');

    const eduSummary = resolveEducationSummary(storedProfile);
    expect(eduSummary.stageLabel).toBe('Graduate');
    expect(eduSummary.prepStatusLabel).toBe('Full-time Exam Aspirant');
    expect(eduSummary.collegeName).toBeNull();
    expect(sanitizeOptionalCollegeName('College / University')).toBeNull();

    const completion = buildCanonicalProfileCompletionSummary({
      profile: storedProfile,
      authUser: useAuthStore.getState().user,
    });
    expect(completion.percent).toBe(100);
    expect(completion.isComplete).toBe(true);

    // Hydrate all stores
    await useOnboardingStore.getState().load();
    await useDashboardStore.getState().loadDashboard();
    await usePlannerStore.getState().loadPlanner();
    await useProgressStore.getState().loadProgressAnalytics();
    await useConsistencyStore.getState().loadConsistencyModule({ emitNotifications: false });
    await useGamificationStore.getState().hydrateAndSync({ emitNotifications: false });

    const dashSnapshot = useDashboardStore.getState().snapshot!;
    const progressState = useProgressStore.getState();
    const plannerPrefs = usePlannerStore.getState().preferences!;
    const consistencyStreak = useConsistencyStore.getState().streakSummary!;
    const gamificationState = useGamificationStore.getState();

    // 1. Daily target = 120m across Dashboard, Planner, Progress
    expect(dashSnapshot.overview.dailyTargetMinutes).toBe(120);
    expect(plannerPrefs.defaultDailyTargetMinutes).toBe(120);

    // 2. Study time = 8m past 12 months (3m today)
    expect(dashSnapshot.overview.actualStudyMinutes).toBe(3);
    expect(progressState.twelveMonthSummary?.totalStudyMinutes).toBe(8);
    expect(gamificationState.analyticsSummary?.totalStudyMinutes).toBe(8);

    // 3. Current streak = 3d identically everywhere
    expect(progressState.twelveMonthSummary?.currentStreakDays).toBe(3);
    expect(consistencyStreak.currentStreakDays).toBe(3);
    expect(gamificationState.analyticsSummary?.currentStreakDays).toBe(3);

    // 4. Admin Directory & Admin Detail match 100%
    const directory = await fetchAdminStudents({ search: 'Harshit' });
    const adminRow = directory.students.find((s) => s.id === AUTH_USER_ID);
    expect(adminRow).toBeDefined();
    expect(adminRow?.targetExam).toBe('IBPS SO');
    expect(adminRow?.targetExamLabel).toBe('IBPS SO · 2027');
    expect(adminRow?.educationCategory).toBe('Graduate');
    expect(adminRow?.collegeName).toBeNull();
    expect(adminRow?.profileCompletion).toBe(100);
    expect(adminRow?.totalStudySeconds).toBe(480); // 8m = 480s
    expect(adminRow?.currentStreak).toBe(3);
    expect(adminRow?.xpTotal).toBe(gamificationState.levelSnapshot.totalXp);
    expect(adminRow?.currentLevel).toBe(gamificationState.levelSnapshot.currentLevel);

    const adminDetail = await fetchAdminStudentDetail(AUTH_USER_ID);
    expect(adminDetail).not.toBeNull();
    expect(adminDetail?.academicProfile.educationLevel).toBe('Graduate');
    expect(adminDetail?.academicProfile.prepStatus).toBe('Full-time Exam Aspirant');
    expect(adminDetail?.academicProfile.collegeName).toBeNull();
    expect(adminDetail?.academicProfile.targetExams).toEqual(['IBPS SO · 2027']);
    expect(adminDetail?.academicProfile.dailyTargetMinutes).toBe(120);
    expect(adminDetail?.goalsAndProgress.dailyTargetHours).toBe(2);
    expect(adminDetail?.goalsAndProgress.totalStudySeconds).toBe(480);
    expect(adminDetail?.goalsAndProgress.currentStreak).toBe(3);
    expect(adminDetail?.goalsAndProgress.totalXpEarned).toBe(
      gamificationState.levelSnapshot.totalXp,
    );
    expect(adminDetail?.goalsAndProgress.unlockedAchievementsCount).toBe(
      gamificationState.unlockedAchievements.length,
    );
  });

  it('propagates study target updates bi-directionally between Planner, Consistency, Onboarding, Dashboard, and Admin', async () => {
    seedAuthoritativeStudentScenario();
    await useOnboardingStore.getState().load();
    await useDashboardStore.getState().loadDashboard();
    await usePlannerStore.getState().loadPlanner();
    await useConsistencyStore.getState().loadConsistencyModule({ emitNotifications: false });

    // Update target via Planner -> 150m
    await usePlannerStore.getState().savePreferences({ defaultDailyTargetMinutes: 150 });

    const targetsAfterPlanner = resolveAuthoritativeStudyTargets({
      profile: onboardingProfileStore.read(),
      goals: goalsStore.read() ?? [],
      plannerPreferences: plannerPreferencesStore.read(),
    });
    expect(targetsAfterPlanner.dailyTargetMinutes).toBe(150);
    expect(useDashboardStore.getState().snapshot?.overview.dailyTargetMinutes).toBe(150);

    // Update target via Consistency goal -> 180m (3h)
    await useConsistencyStore.getState().saveGoal({
      id: `goal-daily-${AUTH_USER_ID}`,
      type: 'daily_study_time',
      title: 'Daily Study Time Goal',
      frequency: 'daily',
      targetValue: 180,
    });

    expect(onboardingProfileStore.read()?.goals?.dailyStudyMinutes).toBe(180);
    expect(plannerPreferencesStore.read()?.defaultDailyTargetMinutes).toBe(180);
    expect(useDashboardStore.getState().snapshot?.overview.dailyTargetMinutes).toBe(180);

    const adminDetail = await fetchAdminStudentDetail(AUTH_USER_ID);
    expect(adminDetail?.goalsAndProgress.dailyTargetMinutes).toBe(180);
    expect(adminDetail?.goalsAndProgress.dailyTargetHours).toBe(3);
  });

  it('fixes Supabase academic profile mapping and sync adapter payload detection', async () => {
    const { profile } = seedAuthoritativeStudentScenario();

    // Mapper must preserve 'graduate' in education_stage instead of collapsing to 'aspirant'
    const row = mapAcademicProfileToRow(AUTH_USER_ID, profile);
    expect(row.education_stage).toBe('graduate');
    expect(row.exam_goals).toEqual([
      {
        id: 'exam-ibps-so',
        examKey: 'ibps_so',
        name: 'IBPS SO',
        category: 'banking',
        targetYear: 2027,
      },
    ]);

    const roundTrip = mapRowToAcademicProfile({
      user_id: row.user_id,
      onboarding_completed: Boolean(row.onboarding_completed),
      completed_at: row.completed_at ?? null,
      education_stage: row.education_stage,
      exam_goals: row.exam_goals ?? null,
      subjects: row.subjects ?? null,
      availability: row.availability ?? null,
      fixed_commitments: row.fixed_commitments ?? null,
      preferences: row.preferences ?? null,
      personal_motivation: row.personal_motivation ?? null,
      payload: row.payload,
      updated_at: profile.updatedAt,
    });
    expect(roundTrip.education.educationStage).toBe('graduate');
    expect(roundTrip.examinations[0]?.name).toBe('IBPS SO');
    expect(roundTrip.examinations[0]?.targetYear).toBe(2027);

    // Sync adapter must route entityType: 'profile' with 'education' key to 'academic_profiles'
    const upsertSpy = vi.fn().mockResolvedValue({ error: null });
    const fromSpy = vi.fn().mockReturnValue({ upsert: upsertSpy });
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue({
      from: fromSpy,
    } as never);

    await applySyncOperationToSupabase(
      {
        id: 'sync-op-1',
        entityType: 'profile',
        entityId: AUTH_USER_ID,
        operationType: 'UPDATE',
        localVersion: 1,
        idempotencyKey: 'idem-sync-op-1',
        payload: profile as unknown as Record<string, unknown>,
        timestamp: new Date().toISOString(),
        retryCount: 0,
        status: 'pending',
      },
      AUTH_USER_ID,
    );

    expect(fromSpy).toHaveBeenCalledWith('profiles');
    expect(fromSpy).toHaveBeenCalledWith('academic_profiles');
    expect(upsertSpy).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });

  it('renders identical Student Profile and Admin Student Detail data without fallbacks or placeholders', async () => {
    seedAuthoritativeStudentScenario();
    await useOnboardingStore.getState().load();
    await useGamificationStore.getState().hydrateAndSync({ emitNotifications: false });

    const { unmount } = render(
      <MemoryRouter>
        <StudentProfilePage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText(/IBPS SO · 2027/i).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText(/Graduate/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/8m/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/3d/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/College \/ University/i)).toBeNull();
    expect(screen.queryByText(/Not selected yet/i)).toBeNull();
    unmount();

    render(
      <MemoryRouter initialEntries={[`/app/admin/users/${AUTH_USER_ID}`]}>
        <Routes>
          <Route path="/app/admin/users/:userId" element={<AdminUserDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Harshit Singh')).toBeTruthy();
    });
    expect(screen.getByText(/IBPS SO · 2027/i)).toBeTruthy();
    expect(screen.getAllByText(/8m/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Past 12 Months/i)).toBeTruthy();
    expect(screen.getAllByText(/3 Days/i).length).toBeGreaterThanOrEqual(1);
  });

  it('strictly isolates multi-user accounts and splits midnight-crossing timer sessions cleanly', async () => {
    seedAuthoritativeStudentScenario();

    // Add a 10-minute session crossing local midnight for AUTH_USER_ID only
    const todayKey = formatLocalDateKey(new Date());
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    const [y, m, d] = yesterdayKey.split('-').map(Number);
    const crossStart = new Date(y, m - 1, d, 23, 55, 0, 0).toISOString();
    const crossEnd = new Date(y, m - 1, d, 23, 55, 0, 0);
    crossEnd.setMinutes(crossEnd.getMinutes() + 10);

    const existing = recordedSessionsStore.read() ?? [];
    recordedSessionsStore.write([
      ...existing,
      {
        id: 'sess-midnight-cross',
        userId: AUTH_USER_ID,
        localDate: yesterdayKey,
        subjectId: 'sub-quant',
        subjectName: 'Quantitative Aptitude',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 600_000, // 10m across midnight (5m yesterday + 5m today)
        focusedSeconds: 600,
        startedAt: crossStart,
        endedAt: crossEnd.toISOString(),
        source: 'user',
      },
    ]);

    await useProgressStore.getState().loadProgressAnalytics(todayKey);
    const progress = useProgressStore.getState();
    // 8m previous + 10m midnight cross = 18m total across 12m; today = 3m + 5m = 8m
    expect(progress.twelveMonthSummary?.totalStudyMinutes).toBe(18);
    expect(progress.twelveMonthSummary?.daysByDate[todayKey]?.actualMinutes).toBe(8);

    // Other students must never absorb AUTH_USER_ID's IBPS SO profile or study minutes
    const nehaDetail = await fetchAdminStudentDetail('usr-student-noactivity');
    expect(nehaDetail?.student.targetExam).toBe('Railway RRB');
    expect(nehaDetail?.student.totalStudySeconds).toBe(0);
    expect(nehaDetail?.student.currentStreak).toBe(0);

    const devDetail = await fetchAdminStudentDetail('usr-student-incomplete');
    expect(devDetail?.student.profileCompletion).toBe(35);
    expect(devDetail?.student.totalStudySeconds).toBe(0);

    // Gamification level snapshot matches ledger
    const ledger = gamificationLedgerStore.read() ?? [];
    const expectedSnapshot = computeLevelProgressionSnapshot(
      ledger.reduce((sum, tx) => sum + tx.totalXp, 0),
    );
    const authDetail = await fetchAdminStudentDetail(AUTH_USER_ID);
    expect(authDetail?.goalsAndProgress.currentLevel).toBe(expectedSnapshot.currentLevel);
    expect(authDetail?.goalsAndProgress.totalXpEarned).toBe(expectedSnapshot.totalXp);
    expect(gamificationAchievementsStore.read()).toBeDefined();
  });

  it('never excludes allowlisted admin (sharshitsingh007@gmail.com) from owning their own local student profile, 420m target, motto, favorites, quizzes, XP, and showcase badges', async () => {
    const ADMIN_LEARNER_UID = 'admin-harshit-uid-007';
    const todayKey = formatLocalDateKey(new Date());
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    const twoDaysAgoKey = addDaysToDateKey(todayKey, -2);
    const nowIso = new Date().toISOString();

    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: ADMIN_LEARNER_UID,
        email: 'sharshitsingh007@gmail.com',
        fullName: 'Harshit',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
        lastSignInAt: nowIso,
      },
    });

    const subjects: SubjectRecord[] = [
      {
        id: 'sub-quant',
        userId: ADMIN_LEARNER_UID,
        subjectKey: 'quant',
        name: 'Quantitative Aptitude',
        category: 'competitive',
        iconKey: 'Calculator',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'medium',
        dailyTargetMinutes: 120,
        examIds: ['ibps_so'],
        isActive: true,
        isCustom: false,
        displayOrder: 1,
        source: 'user',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sub-verbal-reasoning',
        userId: ADMIN_LEARNER_UID,
        subjectKey: 'verbal_reasoning',
        name: 'Verbal Reasoning',
        category: 'competitive',
        iconKey: 'Brain',
        colorKey: 'violet',
        priority: 'high',
        difficulty: 'medium',
        dailyTargetMinutes: 100,
        examIds: ['ibps_so'],
        isActive: true,
        isCustom: false,
        displayOrder: 2,
        source: 'user',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sub-speed-maths',
        userId: ADMIN_LEARNER_UID,
        subjectKey: 'speed_maths',
        name: 'Speed Maths',
        category: 'competitive',
        iconKey: 'Zap',
        colorKey: 'amber',
        priority: 'medium',
        difficulty: 'easy',
        dailyTargetMinutes: 100,
        examIds: ['ibps_so'],
        isActive: true,
        isCustom: false,
        displayOrder: 3,
        source: 'user',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sub-english',
        userId: ADMIN_LEARNER_UID,
        subjectKey: 'english',
        name: 'English',
        category: 'competitive',
        iconKey: 'BookOpen',
        colorKey: 'mint',
        priority: 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 100,
        examIds: ['ibps_so'],
        isActive: true,
        isCustom: false,
        displayOrder: 4,
        source: 'user',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];
    subjectsStore.write(subjects);

    onboardingProfileStore.write({
      id: `prof-${ADMIN_LEARNER_UID}`,
      userId: ADMIN_LEARNER_UID,
      source: 'user',
      displayName: 'Harshit',
      fullName: 'Harshit',
      avatarKey: 'scholar',
      preferredLanguage: 'en',
      timezone: 'Asia/Kolkata',
      examinations: [
        {
          id: 'exam-ibps-so',
          examKey: 'ibps_so',
          name: 'IBPS SO',
          category: 'banking',
          targetYear: 2027,
        },
      ],
      exploringExaminations: false,
      education: {
        type: 'aspirant',
        educationStage: 'graduate',
        course: 'Graduate',
        stream: 'Banking & Specialist Officer Aptitude',
        academicSubjects: [],
        attendsCoaching: false,
        coachingSchedule: [],
      },
      subjects: subjects.map((s) => ({
        id: s.id,
        subjectKey: s.subjectKey,
        name: s.name,
        category: 'competitive',
        iconKey: s.iconKey,
        colorKey: s.colorKey,
        priority: s.priority,
        difficulty: 'medium',
        examIds: ['exam-ibps-so'],
        isCustom: false,
      })),
      availability: {
        dailyAvailableMinutes: 420,
        availableDays: [1, 2, 3, 4, 5, 6, 7],
        preferredPeriods: ['morning', 'evening'],
        fixedCommitments: [],
      },
      preferences: {
        sessionDurationMinutes: 50,
        breakDurationMinutes: 10,
        learningStyles: ['practice_questions', 'books_notes'],
        studyEnvironment: 'quiet',
      },
      goals: {
        dailyStudyMinutes: 420,
        weeklyStudyMinutes: 2940,
        primaryGoal: 'crack_exam',
        challenges: ['consistency'],
      },
      onboardingCompleted: true,
      onboardingCompletedAt: nowIso,
      createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      updatedAt: nowIso,
    });

    goalsStore.write([
      {
        id: `goal-daily-${ADMIN_LEARNER_UID}`,
        userId: ADMIN_LEARNER_UID,
        type: 'daily_study_time',
        title: 'Daily Study Time Goal',
        frequency: 'daily',
        targetValue: 420,
        unit: 'minutes',
        startDate: twoDaysAgoKey,
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: `goal-weekly-${ADMIN_LEARNER_UID}`,
        userId: ADMIN_LEARNER_UID,
        type: 'weekly_study_time',
        title: 'Weekly Study Time Goal',
        frequency: 'weekly',
        targetValue: 2940,
        unit: 'minutes',
        startDate: twoDaysAgoKey,
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ]);

    recordedSessionsStore.write([
      {
        id: 'sess-h-1',
        userId: ADMIN_LEARNER_UID,
        localDate: twoDaysAgoKey,
        subjectId: 'sub-quant',
        subjectName: 'Quantitative Aptitude',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 1800_000, // 30m
        focusedSeconds: 1800,
        startedAt: buildDateTimeIso(twoDaysAgoKey, 9, 0),
        endedAt: buildDateTimeIso(twoDaysAgoKey, 9, 30),
        source: 'user',
      },
      {
        id: 'sess-h-2',
        userId: ADMIN_LEARNER_UID,
        localDate: yesterdayKey,
        subjectId: 'sub-verbal-reasoning',
        subjectName: 'Verbal Reasoning',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 1500_000, // 25m
        focusedSeconds: 1500,
        startedAt: buildDateTimeIso(yesterdayKey, 10, 0),
        endedAt: buildDateTimeIso(yesterdayKey, 10, 25),
        source: 'user',
      },
      {
        id: 'sess-h-3',
        userId: ADMIN_LEARNER_UID,
        localDate: todayKey,
        subjectId: 'sub-speed-maths',
        subjectName: 'Speed Maths',
        recordingMethod: 'manual',
        status: 'completed',
        activeMs: 1380_000, // 23m -> total 78m = 4680s (1.3h)
        focusedSeconds: 1380,
        startedAt: buildDateTimeIso(todayKey, 11, 0),
        endedAt: buildDateTimeIso(todayKey, 11, 23),
        source: 'user',
      },
    ]);

    const makeQuiz = (id: string, status: QuizAttemptRecord['status']): QuizAttemptRecord => ({
      id,
      userId: ADMIN_LEARNER_UID,
      config: {
        mode: 'quick_practice',
        title: 'IBPS SO Drill',
        subjectIds: ['sub-quant'],
        difficulty: 'mixed',
        questionTypes: ['single_choice'],
        language: 'en',
        requestedQuestionCount: 10,
        timingMode: 'untimed',
        durationMinutes: null,
        pausePolicy: 'allowed',
        feedbackMode: 'review_at_end',
        shuffleQuestions: true,
        shuffleOptions: true,
        excludeAttemptedQuestions: false,
      },
      status,
      currentQuestionIndex: 9,
      questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
      questionSnapshots: [],
      itemStates: {},
      timer: {
        timingMode: 'untimed',
        pausePolicy: 'allowed',
        configuredDurationMs: null,
        startedAtMs: Date.now() - 600000,
        lastTransitionAtMs: Date.now() - 600000,
        lastHeartbeatAtMs: Date.now() - 600000,
        pausedAtMs: null,
        accumulatedPausedMs: 0,
        accumulatedElapsedMs: 600000,
        submittedAtMs: status === 'completed' ? Date.now() : null,
        expiredByTimer: false,
        ownerTabId: 'tab-1',
        hasClockAnomaly: false,
      },
      scoreSummary: {
        totalQuestions: 5,
        attemptedCount: 5,
        correctCount: 4,
        incorrectCount: 1,
        unansweredCount: 0,
        pendingManualReviewCount: 0,
        markedForReviewCount: 0,
        totalPossibleMarks: 5,
        autoGradablePossibleMarks: 5,
        marksEarned: 4,
        negativeMarksDeducted: 0.25,
        netScore: 3.75,
        scorePercentage: 80,
        accuracyPercentage: 80,
        isProvisionalScore: false,
        totalTimeTakenMs: 600000,
        averageTimePerAttemptedMs: 120000,
      },
      selectionWarnings: [],
      startedAt: nowIso,
      submittedAt: status === 'completed' ? nowIso : null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    quizAttemptsStore.write([
      makeQuiz('q-done-1', 'completed'),
      makeQuiz('q-done-2', 'completed'),
      makeQuiz('q-abandoned-3', 'abandoned'), // Must NOT count toward completed quizzes
    ]);

    const txList: XpTransactionRecord[] = [
      {
        id: 'tx-1',
        eventId: 'evt-harshit-1',
        userId: ADMIN_LEARNER_UID,
        eventType: 'focus_session_completed',
        category: 'focus',
        sourceEntityId: 'sess-h-1',
        description: 'Focus XP',
        baseXp: 500,
        bonusXp: 0,
        totalXp: 500,
        localDateKey: todayKey,
        awardedAt: nowIso,
      },
      {
        id: 'tx-2',
        eventId: 'evt-harshit-2',
        userId: ADMIN_LEARNER_UID,
        eventType: 'practice_quiz_completed',
        category: 'practice',
        sourceEntityId: 'q-done-1',
        description: 'Quiz XP',
        baseXp: 308,
        bonusXp: 0,
        totalXp: 308,
        localDateKey: todayKey,
        awardedAt: nowIso,
      },
    ];
    gamificationLedgerStore.write(txList);

    const achIds = Array.from({ length: 11 }, (_, i) => `ach_test_${i + 1}`);
    const unlockedAchievements: UnlockedAchievementRecord[] = achIds.map((id) => ({
      achievementId: id,
      userId: ADMIN_LEARNER_UID,
      unlockedAt: nowIso,
      xpAwarded: 25,
    }));
    gamificationAchievementsStore.write(unlockedAchievements);

    const unlockedRewards: UnlockedRewardRecord[] = [
      {
        rewardId: 'reward_showcase_slot_6',
        userId: ADMIN_LEARNER_UID,
        unlockedAt: nowIso,
        unlockReason: 'Level 5 unlocked',
      },
    ];
    gamificationRewardsStore.write(unlockedRewards);

    const basePersonalization = createDefaultPersonalizationProfile('Harshit');
    const personalization: StudentPersonalizationProfile = {
      ...basePersonalization,
      userId: ADMIN_LEARNER_UID,
      displayName: 'Harshit',
      bioStatus: 'Focused on daily consistency and conceptual clarity.',
      academicFocus: 'IBPS SO · 2027',
      favoriteSubjectIds: [
        'sub-quant',
        'sub-verbal-reasoning',
        'sub-speed-maths',
        'sub-english',
      ],
      showcaseAchievementIds: achIds.slice(0, 6),
      acknowledgedLevelUpLevel: 6,
      updatedAt: nowIso,
    };
    gamificationProfileStore.write(personalization);

    const dir = await fetchAdminStudents({ search: 'Harshit' });
    const entry = dir.students.find((s) => s.id === ADMIN_LEARNER_UID);
    expect(entry).toBeDefined();
    expect(entry?.isAdmin).toBe(true);
    expect(entry?.targetExamLabel).toBe('IBPS SO · 2027');
    expect(entry?.educationCategory).toBe('Graduate');
    expect(entry?.collegeName).toBeNull();
    expect(entry?.profileCompletion).toBe(100);
    expect(entry?.totalStudySeconds).toBe(4680);
    expect(entry?.currentStreak).toBe(3);
    expect(entry?.xpTotal).toBe(808);
    expect(entry?.currentLevel).toBe(6);
    expect(entry?.unlockedAchievementsCount).toBe(11);

    const detail = await fetchAdminStudentDetail(ADMIN_LEARNER_UID);
    expect(detail).not.toBeNull();
    expect(detail?.academicProfile.dailyTargetMinutes).toBe(420);
    expect(detail?.academicProfile.weeklyTargetMinutes).toBe(2940);
    expect(detail?.goalsAndProgress.dailyTargetHours).toBe(7);
    expect(detail?.goalsAndProgress.weeklyTargetHours).toBe(49);
    expect(detail?.academicProfile.studyMotto).toBe(
      'Focused on daily consistency and conceptual clarity.',
    );
    expect(detail?.academicProfile.favoriteSubjectNames).toEqual([
      'Quantitative Aptitude',
      'Verbal Reasoning',
      'Speed Maths',
      'English',
    ]);
    expect(detail?.goalsAndProgress.totalQuizzesAttempted).toBe(2);
    expect(detail?.goalsAndProgress.pinnedShowcaseBadgeCount).toBe(6);
    expect(detail?.goalsAndProgress.maxShowcaseSlots).toBe(6);
    expect(detail?.goalsAndProgress.totalXpEarned).toBe(808);
    expect(detail?.goalsAndProgress.currentLevel).toBe(6);
  });

  it('retrieves accurate XP (xp_delta), achievements (gamification_profiles), subjects, and 100% completion from Supabase mode', async () => {
    const REMOTE_UID = '99999999-8888-4777-8666-555555555555';
    const todayKey = formatLocalDateKey(new Date());
    const nowIso = new Date().toISOString();

    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: REMOTE_UID,
        email: 'sharshitsingh007@gmail.com',
        fullName: 'Harshit',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: nowIso,
        lastSignInAt: nowIso,
      },
    });

    const remoteProfileRow = {
      id: REMOTE_UID,
      display_name: 'Harshit',
      created_at: nowIso,
      updated_at: nowIso,
      academic_profiles: {
        user_id: REMOTE_UID,
        onboarding_completed: true,
        completed_at: nowIso,
        education_stage: 'graduate',
        exam_goals: [{ id: 'exam-ibps-so', name: 'IBPS SO', targetYear: 2027 }],
        subjects: [
          { id: 'sub-quant', subjectKey: 'quant', name: 'Quantitative Aptitude' },
          { id: 'sub-verbal', subjectKey: 'verbal_reasoning', name: 'Verbal Reasoning' },
          { id: 'sub-speed', subjectKey: 'speed_maths', name: 'Speed Maths' },
          { id: 'sub-english', subjectKey: 'english', name: 'English' },
        ],
        availability: {
          availableDays: [1, 2, 3, 4, 5, 6, 7],
          preferredPeriods: ['morning', 'evening'],
          dailyAvailableMinutes: 420,
        },
        preferences: {
          sessionDurationMinutes: 45,
          breakDurationMinutes: 10,
          learningStyles: ['practice_questions'],
          studyEnvironment: 'quiet',
        },
        personal_motivation: 'Focused on daily consistency and conceptual clarity.',
        payload: {
          email: 'sharshitsingh007@gmail.com',
          displayName: 'Harshit',
          fullName: 'Harshit',
          education: {
            type: 'aspirant',
            educationStage: 'graduate',
            stream: 'Banking Aptitude',
          },
          goals: {
            dailyStudyMinutes: 420,
            weeklyStudyMinutes: 2940,
            primaryGoal: 'crack_exam',
          },
        },
        updated_at: nowIso,
      },
    };

    const tableData: Record<string, unknown[]> = {
      study_sessions: [
        {
          id: 'rs-1',
          user_id: REMOTE_UID,
          subject_id: 'sub-quant',
          duration_minutes: 45,
          active_ms: 2700000,
          started_at: nowIso,
          ended_at: nowIso,
          date_key: todayKey,
          source: 'timer',
          mode: 'pomodoro',
          notes: null,
          payload: {
            recordingMethod: 'timer',
            subjectName: 'Quantitative Aptitude',
            focusedSeconds: 2700,
            activeMs: 2700000,
          },
        },
      ],
      quiz_attempts: [
        {
          id: 'rq-1',
          user_id: REMOTE_UID,
          status: 'completed',
          subject_id: 'sub-quant',
          started_at: nowIso,
          completed_at: nowIso,
          payload: {
            questionIds: ['q1', 'q2'],
            scoreSummary: {
              totalQuestions: 2,
              attemptedCount: 2,
              correctCount: 2,
              incorrectCount: 0,
              scorePercentage: 100,
              accuracyPercentage: 100,
            },
          },
        },
        {
          id: 'rq-2-incomplete',
          user_id: REMOTE_UID,
          status: 'abandoned',
          subject_id: 'sub-quant',
          started_at: nowIso,
          completed_at: null,
          payload: {},
        },
      ],
      study_goals: [
        {
          id: 'rg-daily',
          user_id: REMOTE_UID,
          type: 'daily_study_time',
          title: 'Daily Study Time Goal',
          frequency: 'daily',
          target_value: 420,
          status: 'active',
          start_date: todayKey,
          created_at: nowIso,
          updated_at: nowIso,
        },
      ],
      user_subjects: [
        {
          id: 'sub-quant',
          user_id: REMOTE_UID,
          name: 'Quantitative Aptitude',
          code: 'quant',
          is_archived: false,
        },
        {
          id: 'sub-verbal',
          user_id: REMOTE_UID,
          name: 'Verbal Reasoning',
          code: 'verbal_reasoning',
          is_archived: false,
        },
        {
          id: 'sub-speed',
          user_id: REMOTE_UID,
          name: 'Speed Maths',
          code: 'speed_maths',
          is_archived: false,
        },
        {
          id: 'sub-english',
          user_id: REMOTE_UID,
          name: 'English',
          code: 'english',
          is_archived: false,
        },
      ],
      xp_transactions: [
        { event_id: 'evt-1', user_id: REMOTE_UID, xp_delta: 500, payload: { totalXp: 500 } },
        { event_id: 'evt-1', user_id: REMOTE_UID, xp_delta: 500, payload: { totalXp: 500 } }, // duplicate event_id ignored
        { event_id: 'evt-2', user_id: REMOTE_UID, xp_delta: 308, payload: { totalXp: 308 } },
      ],
      gamification_profiles: [
        {
          user_id: REMOTE_UID,
          unlocked_achievements: Array.from({ length: 11 }, (_, i) => ({
            achievementId: `ach_${i + 1}`,
          })),
          unlocked_rewards: [{ rewardId: 'reward_showcase_slot_6' }],
          personalization: {
            bioStatus: 'Focused on daily consistency and conceptual clarity.',
            favoriteSubjectIds: ['sub-quant', 'sub-verbal', 'sub-speed', 'sub-english'],
            showcaseAchievementIds: ['ach_1', 'ach_2', 'ach_3', 'ach_4', 'ach_5', 'ach_6'],
          },
          updated_at: nowIso,
        },
      ],
    };

    const createTableBuilder = (tableName: string) => {
      const builder: Record<string, unknown> = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        in: vi.fn().mockReturnThis(),
        ilike: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockImplementation(async () => ({
          data: tableName === 'profiles' ? [remoteProfileRow] : (tableData[tableName] ?? []),
          error: null,
          count: tableName === 'profiles' ? 1 : undefined,
        })),
        maybeSingle: vi.fn().mockImplementation(async () => ({
          data:
            tableName === 'profiles'
              ? remoteProfileRow
              : (tableData[tableName]?.[0] ?? null),
          error: null,
        })),
        then: (resolve: (val: unknown) => void) =>
          resolve({
            data: tableName === 'profiles' ? [remoteProfileRow] : (tableData[tableName] ?? []),
            error: null,
          }),
      };
      return builder;
    };

    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue({
      from: vi.fn((table: string) => createTableBuilder(table)),
    } as never);

    try {
      const directory = await fetchAdminStudents();
      expect(directory.students).toHaveLength(1);
      const row = directory.students[0];
      expect(row.name).toBe('Harshit');
      expect(row.targetExamLabel).toBe('IBPS SO · 2027');
      expect(row.educationCategory).toBe('Graduate');
      expect(row.profileCompletion).toBe(100);
      expect(row.xpTotal).toBe(808);
      expect(row.currentLevel).toBe(6);
      expect(row.unlockedAchievementsCount).toBe(11);
      expect(row.totalStudySeconds).toBe(2700);
      expect(row.currentStreak).toBe(1);

      const detail = await fetchAdminStudentDetail(REMOTE_UID);
      expect(detail).not.toBeNull();
      expect(detail?.student.profileCompletion).toBe(100);
      expect(detail?.academicProfile.dailyTargetMinutes).toBe(420);
      expect(detail?.academicProfile.weeklyTargetMinutes).toBe(2940);
      expect(detail?.academicProfile.collegeName).toBeNull();
      expect(detail?.academicProfile.favoriteSubjectNames).toEqual([
        'Quantitative Aptitude',
        'Verbal Reasoning',
        'Speed Maths',
        'English',
      ]);
      expect(detail?.academicProfile.studyMotto).toBe(
        'Focused on daily consistency and conceptual clarity.',
      );
      expect(detail?.goalsAndProgress.totalXpEarned).toBe(808);
      expect(detail?.goalsAndProgress.currentLevel).toBe(6);
      expect(detail?.goalsAndProgress.unlockedAchievementsCount).toBe(11);
      expect(detail?.goalsAndProgress.pinnedShowcaseBadgeCount).toBe(6);
      expect(detail?.goalsAndProgress.maxShowcaseSlots).toBe(6);
      expect(detail?.goalsAndProgress.totalQuizzesAttempted).toBe(1);
      expect(detail?.goalsAndProgress.subjectDistribution).toEqual([
        { subject: 'Quantitative Aptitude', seconds: 2700 },
      ]);
      expect(detail?.activityTimeline[0]?.type).toBe('focus_session');

      // Test gamification_profile mapper + sync adapter
      const mappedRow = mapGamificationProfileToRow(REMOTE_UID, {
        personalization: tableData.gamification_profiles[0] as never,
        unlockedAchievements: [{ achievementId: 'ach_1', userId: REMOTE_UID, unlockedAt: nowIso, xpAwarded: 25 }],
        unlockedRewards: [{ rewardId: 'reward_showcase_slot_6', userId: REMOTE_UID, unlockedAt: nowIso, unlockReason: 'XP threshold' }],
      });
      const roundTrippedGam = mapRowToGamificationProfile(mappedRow as never);
      expect(roundTrippedGam.unlockedAchievements).toHaveLength(1);
      expect(roundTrippedGam.unlockedRewards).toHaveLength(1);

      const gamUpsertSpy = vi.fn().mockResolvedValue({ error: null });
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue({
        from: vi.fn().mockReturnValue({ upsert: gamUpsertSpy }),
      } as never);

      await applySyncOperationToSupabase(
        {
          id: 'sync-gam-1',
          entityType: 'gamification_profile',
          entityId: REMOTE_UID,
          operationType: 'UPDATE',
          localVersion: 1,
          idempotencyKey: 'idem-sync-gam-1',
          payload: {
            personalization: { displayName: 'Harshit', bioStatus: 'Keep going' },
            unlockedAchievements: [{ achievementId: 'ach_1', userId: REMOTE_UID, unlockedAt: nowIso, xpAwarded: 25 }],
            unlockedRewards: [],
          },
          timestamp: nowIso,
          retryCount: 0,
          status: 'pending',
        },
        REMOTE_UID,
      );
      expect(gamUpsertSpy).toHaveBeenCalledTimes(1);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('enforces PostgreSQL constraints in mappers and updates quiz_attempts without ignoreDuplicates', async () => {
    const nowIso = new Date().toISOString();

    const subjectRow = mapSubjectToRow(AUTH_USER_ID, {
      id: 'sub_speed_maths',
      userId: AUTH_USER_ID,
      subjectKey: 'speed_maths',
      name: 'Speed Maths',
      category: 'competitive',
      iconKey: 'zap',
      colorKey: 'amber',
      priority: 'medium',
      difficulty: 'medium',
      dailyTargetMinutes: 30,
      examIds: ['ibps_so'],
      isActive: true,
      isCustom: false,
      displayOrder: 3,
      source: 'user',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    expect(subjectRow.difficulty).toBe('moderate');
    expect('icon_key' in subjectRow).toBe(false);
    expect('is_custom' in subjectRow).toBe(false);

    const roundTrippedSub = mapRowToSubject({
      id: subjectRow.id,
      user_id: subjectRow.user_id,
      name: subjectRow.name,
      code: subjectRow.code ?? null,
      color_key: subjectRow.color_key ?? 'amber',
      exam_tag: subjectRow.exam_tag ?? null,
      priority: subjectRow.priority ?? 'medium',
      difficulty: subjectRow.difficulty ?? 'moderate',
      daily_target_minutes: subjectRow.daily_target_minutes ?? 30,
      weekly_target_minutes: subjectRow.weekly_target_minutes ?? 210,
      sort_order: subjectRow.sort_order ?? 3,
      payload: subjectRow.payload,
      is_archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    });
    expect(roundTrippedSub.difficulty).toBe('medium');

    const sessionRow = mapStudySessionToRow(AUTH_USER_ID, {
      id: 'sess-sql-check',
      userId: AUTH_USER_ID,
      localDate: formatLocalDateKey(new Date()),
      subjectId: 'sub_speed_maths',
      subjectName: 'Speed Maths',
      recordingMethod: 'timer',
      status: 'completed',
      activeMs: 25 * 60 * 1000,
      focusedSeconds: 1500,
      startedAt: nowIso,
      endedAt: nowIso,
      source: 'user',
    });
    expect(sessionRow.source).toBe('timer');
    expect(sessionRow.duration_minutes).toBeGreaterThanOrEqual(1);

    const expiredQuiz: QuizAttemptRecord = {
      id: 'quiz-expired-1',
      userId: AUTH_USER_ID,
      config: {
        mode: 'quick_practice',
        title: 'Timed Sprint',
        subjectIds: ['sub_quant'],
        difficulty: 'mixed',
        questionTypes: ['single_choice'],
        language: 'en',
        requestedQuestionCount: 5,
        timingMode: 'timed',
        durationMinutes: 5,
        pausePolicy: 'disabled',
        feedbackMode: 'review_at_end',
        shuffleQuestions: true,
        shuffleOptions: true,
        excludeAttemptedQuestions: false,
      },
      status: 'expired',
      currentQuestionIndex: 4,
      questionIds: ['q1', 'q2'],
      questionSnapshots: [],
      itemStates: {},
      timer: {
        timingMode: 'timed',
        pausePolicy: 'disabled',
        configuredDurationMs: 300000,
        startedAtMs: Date.now() - 300000,
        lastTransitionAtMs: Date.now(),
        lastHeartbeatAtMs: Date.now(),
        pausedAtMs: null,
        accumulatedPausedMs: 0,
        accumulatedElapsedMs: 300000,
        submittedAtMs: Date.now(),
        expiredByTimer: true,
        ownerTabId: 'tab-1',
        hasClockAnomaly: false,
      },
      scoreSummary: {
        totalQuestions: 2,
        attemptedCount: 2,
        correctCount: 1,
        incorrectCount: 1,
        unansweredCount: 0,
        pendingManualReviewCount: 0,
        markedForReviewCount: 0,
        totalPossibleMarks: 2,
        autoGradablePossibleMarks: 2,
        marksEarned: 1,
        negativeMarksDeducted: 0.25,
        netScore: 0.75,
        scorePercentage: 50,
        accuracyPercentage: 50,
        isProvisionalScore: false,
        totalTimeTakenMs: 300000,
        averageTimePerAttemptedMs: 150000,
      },
      selectionWarnings: [],
      startedAt: nowIso,
      submittedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const quizRow = mapQuizAttemptToRow(AUTH_USER_ID, expiredQuiz);
    expect(quizRow.status).toBe('completed');

    const revEntry: RevisionScheduleEntry & { sourceType: string } = {
      id: 'rev-1',
      notebookEntryId: 'mn-1',
      sourceQuestionId: 'q1',
      sourceType: 'mistake_notebook',
      currentIntervalIndex: 0,
      intervalDays: 1,
      dueDate: formatLocalDateKey(new Date()),
      snoozedUntilDate: null,
      lastReviewedAt: null,
      reviewCount: 0,
      consecutiveSuccessfulReviews: 0,
      lastReviewOutcome: null,
      status: 'due',
      reviewHistory: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const revRow = mapRevisionScheduleToRow(AUTH_USER_ID, revEntry);
    expect(revRow.source_type).toBe('mistake');

    const quizUpsertSpy = vi.fn().mockResolvedValue({ error: null });
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue({
      from: vi.fn().mockReturnValue({ upsert: quizUpsertSpy }),
    } as never);

    try {
      await applySyncOperationToSupabase(
        {
          id: 'op-quiz-1',
          entityType: 'quiz_attempt',
          entityId: expiredQuiz.id,
          operationType: 'UPDATE',
          localVersion: 1,
          idempotencyKey: 'idem-op-quiz-1',
          payload: expiredQuiz as unknown as Record<string, unknown>,
          timestamp: nowIso,
          retryCount: 0,
          status: 'pending',
        },
        AUTH_USER_ID,
      );
      expect(quizUpsertSpy).toHaveBeenCalledTimes(1);
      const upsertOptions = quizUpsertSpy.mock.calls[0]?.[1] as Record<string, unknown>;
      expect(upsertOptions?.onConflict).toBe('user_id,id');
      expect(upsertOptions?.ignoreDuplicates).toBeUndefined();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('protects completed local profiles from empty trigger shells and idempotently reconciles historical local records up to Supabase', async () => {
    resetReconciliationTrackerForTesting();
    const { profile, sessions } = seedAuthoritativeStudentScenario();
    const nowIso = new Date().toISOString();

    // Add a legacy local session belonging to default owner + another student's isolated session
    recordedSessionsStore.write([
      ...sessions,
      {
        id: 'sess-legacy-local',
        userId: 'demo-student',
        localDate: formatLocalDateKey(new Date()),
        subjectId: 'sub_speed_maths',
        subjectName: 'Speed Maths',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 600_000,
        focusedSeconds: 600,
        startedAt: nowIso,
        endedAt: nowIso,
        source: 'user',
      },
      {
        id: 'sess-other-user-isolated',
        userId: 'usr-student-002',
        localDate: formatLocalDateKey(new Date()),
        subjectId: 'sub-reasoning',
        subjectName: 'Reasoning',
        recordingMethod: 'timer',
        status: 'completed',
        activeMs: 900_000,
        focusedSeconds: 900,
        startedAt: nowIso,
        endedAt: nowIso,
        source: 'user',
      },
    ]);

    gamificationLedgerStore.write([
      {
        id: 'tx-sync-1',
        eventId: 'evt-sync-1',
        userId: AUTH_USER_ID,
        eventType: 'focus_session_completed',
        category: 'focus',
        sourceEntityId: 'sess-legacy-local',
        description: 'Focus XP',
        baseXp: 520,
        bonusXp: 0,
        totalXp: 520,
        localDateKey: formatLocalDateKey(new Date()),
        awardedAt: nowIso,
      },
    ]);
    gamificationAchievementsStore.write([
      {
        achievementId: 'ach_first_step',
        userId: AUTH_USER_ID,
        unlockedAt: nowIso,
        xpAwarded: 25,
      },
    ]);
    gamificationRewardsStore.write([
      {
        rewardId: 'reward_showcase_slot_6',
        userId: AUTH_USER_ID,
        unlockedAt: nowIso,
        unlockReason: 'XP threshold',
      },
    ]);
    gamificationProfileStore.write({
      ...createDefaultPersonalizationProfile('Harshit'),
      userId: AUTH_USER_ID,
      displayName: 'Harshit',
      bioStatus: 'Consistent daily effort',
      equippedTitleId: 'reward_title_explorer',
      favoriteSubjectIds: ['sub-quant', 'sub_speed_maths'],
      showcaseAchievementIds: ['ach_first_step'],
      updatedAt: nowIso,
    });

    const emptyTriggerShellRow = {
      user_id: AUTH_USER_ID,
      onboarding_completed: false,
      completed_at: null,
      education_stage: 'aspirant',
      exam_goals: [],
      subjects: [],
      availability: {},
      preferences: {},
      personal_motivation: null,
      payload: null,
      created_at: nowIso,
      updated_at: new Date(Date.now() + 60_000).toISOString(), // newer timestamp from DB trigger!
    };

    const upsertedByTable = new Map<string, Array<Record<string, unknown>>>();

    const makeMockTable = (tableName: string) => {
      const builder: Record<string, unknown> = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        in: vi.fn().mockReturnThis(),
        upsert: vi.fn().mockImplementation(async (rows: unknown) => {
          const arr = Array.isArray(rows) ? rows : [rows];
          const existing = upsertedByTable.get(tableName) ?? [];
          upsertedByTable.set(tableName, [...existing, ...(arr as Array<Record<string, unknown>>)]);
          return { error: null };
        }),
        maybeSingle: vi.fn().mockImplementation(async () => ({
          data: tableName === 'academic_profiles' ? emptyTriggerShellRow : null,
          error: null,
        })),
        then: (resolve: (val: unknown) => void) =>
          resolve({
            data: tableName === 'academic_profiles' ? [emptyTriggerShellRow] : [],
            error: null,
          }),
      };
      return builder;
    };

    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue({
      from: vi.fn((table: string) => makeMockTable(table)),
    } as never);

    try {
      const authUser = useAuthStore.getState().user!;

      // 1. Remote pull must NOT overwrite completed local onboarding profile with empty DB trigger shell
      await pullAndReconcileRemoteStudentData(authUser);
      expect(onboardingProfileStore.read()?.onboardingCompleted).toBe(true);
      expect(onboardingProfileStore.read()?.examinations[0]?.name).toBe('IBPS SO');

      // 2. Historical reconciler uploads profile, synthesized missing subject 'sub_speed_maths', sessions (excluding usr-student-002), goals, XP, and gamification
      const summary = await reconcileLocalStudentDataToSupabase(authUser);
      expect(summary?.reconciled).toBe(true);
      expect(summary?.uploadedCounts.academicProfile).toBe(1);
      expect(summary?.uploadedCounts.studySessions).toBe(4); // 3 from seed + 1 legacy, NEVER usr-student-002
      expect(summary?.uploadedCounts.xpTransactions).toBe(1);
      expect(summary?.uploadedCounts.gamificationProfile).toBe(1);

      const uploadedSessionIds = (upsertedByTable.get('study_sessions') ?? []).map((r) => r.id);
      expect(uploadedSessionIds).toContain('sess-legacy-local');
      expect(uploadedSessionIds).not.toContain('sess-other-user-isolated');

      const uploadedSubjectIds = (upsertedByTable.get('user_subjects') ?? []).map((r) => r.id);
      expect(uploadedSubjectIds).toContain('sub_speed_maths');

      const uploadedGamification = upsertedByTable.get('gamification_profiles') ?? [];
      expect(uploadedGamification.length).toBeGreaterThanOrEqual(1);
      expect(profile.userId).toBe(AUTH_USER_ID);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('tracks mutations in the sync outbox when Focus, Consistency, and Gamification stores save records', async () => {
    seedAuthoritativeStudentScenario();

    await useFocusStore.getState().logManualStudySession({
      localDate: formatLocalDateKey(new Date()),
      subjectId: 'sub-quant',
      durationMinutes: 30,
      notes: 'Timed arithmetic sets',
    });

    await useConsistencyStore.getState().saveGoal({
      id: `goal-manual-${AUTH_USER_ID}`,
      type: 'daily_study_time',
      title: 'Daily Study Time Goal',
      frequency: 'daily',
      targetValue: 300,
    });

    await useGamificationStore.getState().updatePersonalizationProfile({
      bioStatus: 'Sharpening quantitative speed every morning',
    });

    const outbox = await syncRepository.getOutbox();
    const entityTypes = new Set(outbox.map((op) => op.entityType));
    expect(entityTypes.has('study_session')).toBe(true);
    expect(entityTypes.has('goal')).toBe(true);
    expect(entityTypes.has('gamification_profile')).toBe(true);
    expect(entityTypes.has('profile')).toBe(true);
  });

  it('resolves canonical gamification parity (title, showcase badges, level XP progress, Speed Maths) and surfaces Supabase errors explicitly', async () => {
    const REMOTE_UID = '22222222-3333-4444-8555-666666666666';
    const todayKey = formatLocalDateKey(new Date());
    const nowIso = new Date().toISOString();

    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: REMOTE_UID,
        email: 'sharshitsingh007@gmail.com',
        fullName: 'Harshit Singh',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: nowIso,
        lastSignInAt: nowIso,
      },
    });

    // Build mock where query_attempts uses payload.status = 'expired' and user uses sub_speed_maths + ach_first_step
    const remoteProfileRow = {
      id: REMOTE_UID,
      display_name: 'Harshit Singh',
      created_at: nowIso,
      updated_at: nowIso,
      academic_profiles: {
        user_id: REMOTE_UID,
        onboarding_completed: true,
        completed_at: nowIso,
        education_stage: 'graduate',
        exam_goals: [{ id: 'exam-ibps-so', name: 'IBPS SO', targetYear: 2027 }],
        subjects: [
          { id: 'sub_quant', subjectKey: 'quantitative_aptitude', name: 'Quantitative Aptitude' },
          { id: 'sub_speed_maths', subjectKey: 'speed_maths', name: 'Speed Maths' },
        ],
        availability: { availableDays: [1, 2, 3, 4, 5, 6, 7], dailyAvailableMinutes: 420 },
        preferences: { sessionDurationMinutes: 45, breakDurationMinutes: 10 },
        payload: {
          email: 'sharshitsingh007@gmail.com',
          displayName: 'Harshit',
          fullName: 'Harshit Singh',
          education: {
            type: 'aspirant',
            educationStage: 'graduate',
            institutionName: 'Bennett University',
          },
          goals: { dailyStudyMinutes: 420, weeklyStudyMinutes: 2940 },
        },
        updated_at: nowIso,
      },
    };

    const tableData: Record<string, unknown[]> = {
      study_sessions: [
        {
          id: 'sess-speed-1',
          user_id: REMOTE_UID,
          subject_id: 'sub_speed_maths',
          duration_minutes: 30,
          active_ms: 1800000,
          started_at: nowIso,
          ended_at: nowIso,
          date_key: todayKey,
          source: 'timer',
          mode: 'pomodoro',
          payload: { subjectId: 'sub_speed_maths', focusedSeconds: 1800 },
        },
      ],
      quiz_attempts: [],
      study_goals: [],
      user_subjects: [], // deliberately empty to verify CORE_SUBJECT_TEMPLATES resolves sub_speed_maths!
      xp_transactions: [
        { event_id: 'evt-808', user_id: REMOTE_UID, xp_delta: 808, payload: { totalXp: 808 } },
      ],
      gamification_profiles: [
        {
          user_id: REMOTE_UID,
          unlocked_achievements: [
            { achievementId: 'ach_first_step' },
            { achievementId: 'ach_first_quiz' },
          ],
          unlocked_rewards: [{ rewardId: 'reward_showcase_slot_6' }],
          personalization: {
            displayName: 'Harshit',
            equippedTitleId: 'reward_title_explorer',
            bioStatus: 'Steady daily practice.',
            favoriteSubjectIds: ['sub_quant', 'sub_speed_maths'],
            showcaseAchievementIds: ['ach_first_step', 'ach_first_quiz'],
          },
          updated_at: nowIso,
        },
      ],
    };

    const makeBuilder = (tableName: string, shouldFailXp = false) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      upsert: vi.fn().mockResolvedValue({ error: null }),
      range: vi.fn().mockImplementation(async () => ({
        data: tableName === 'profiles' ? [remoteProfileRow] : (tableData[tableName] ?? []),
        error: null,
        count: 1,
      })),
      maybeSingle: vi.fn().mockImplementation(async () => ({
        data:
          tableName === 'profiles'
            ? remoteProfileRow
            : (tableData[tableName]?.[0] ?? null),
        error: null,
      })),
      then: (resolve: (val: unknown) => void) =>
        resolve({
          data: shouldFailXp && tableName === 'xp_transactions' ? null : (tableData[tableName] ?? []),
          error:
            shouldFailXp && tableName === 'xp_transactions'
              ? { code: '42501', message: 'permission denied for table xp_transactions' }
              : null,
        }),
    });

    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
    let failXp = false;
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue({
      from: vi.fn((table: string) => makeBuilder(table, failXp)),
    } as never);

    try {
      const detail = await fetchAdminStudentDetail(REMOTE_UID);
      expect(detail).not.toBeNull();
      expect(detail?.student.name).toBe('Harshit');
      expect(detail?.academicProfile.collegeName).toBe('Bennett University');
      expect(detail?.academicProfile.favoriteSubjectNames).toEqual([
        'Quantitative Aptitude',
        'Speed Maths',
      ]);
      expect(detail?.goalsAndProgress.subjectDistribution).toEqual([
        { subject: 'Speed Maths', seconds: 1800 },
      ]);
      expect(detail?.goalsAndProgress.totalXpEarned).toBe(808);
      expect(detail?.goalsAndProgress.currentLevel).toBe(6);
      expect(detail?.goalsAndProgress.xpIntoCurrentLevel).toBe(108);
      expect(detail?.goalsAndProgress.nextLevelSpan).toBe(200);
      expect(detail?.goalsAndProgress.levelProgressPercentage).toBe(54);
      expect(detail?.goalsAndProgress.xpNeededForNextLevel).toBe(92);
      expect(detail?.goalsAndProgress.equippedTitleId).toBe('reward_title_explorer');
      expect(detail?.goalsAndProgress.equippedTitleName).toBe('Syllabus Explorer Title');
      expect(detail?.goalsAndProgress.pinnedShowcaseBadges?.map((b) => b.name)).toEqual([
        'First Step',
        'First Quiz',
      ]);

      // When Supabase fails on a sub-table query, must throw explicitly and render error alert in UI (never fallback to 0s/mock users)
      failXp = true;
      await expect(fetchAdminStudents()).rejects.toThrow(/xp_transactions/i);
      await expect(fetchAdminStudentDetail(REMOTE_UID)).rejects.toThrow(/xp_transactions/i);

      await useAdminStore.getState().loadStudentDetail(REMOTE_UID);
      render(
        <MemoryRouter initialEntries={[`/app/admin/users/${REMOTE_UID}`]}>
          <Routes>
            <Route path="/app/admin/users/:userId" element={<AdminUserDetailPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeTruthy();
      });
      expect(screen.getByText(/Unable to load student profile/i)).toBeTruthy();
    } finally {
      vi.restoreAllMocks();
    }
  });
});

