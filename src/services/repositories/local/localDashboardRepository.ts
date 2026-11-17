import { DEMO_USER_ID } from '@/lib/constants/app';
import { addDays, format, startOfWeek } from 'date-fns';
import { computeAuthoritativeStreakAndConsistency } from '@/services/consistency/streakEngine';
import {
  resolveAuthoritativeStudyTargets,
  sessionBelongsToStudent,
} from '@/services/student/canonicalStudentService';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import {
  buildMergedNormalizedStudySlices,
  computeUnifiedDailySnapshot,
} from '@/services/studyTracking/studyGoalEngine';
import type { DashboardRepository } from '@/services/repositories/interfaces/DashboardRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  DailyStudyOverview,
  DailySubjectTarget,
  DashboardSnapshot,
  GoalRecord,
  GoalsAndConsistencySummary,
  PlannerPreferences,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudyActivityRecord,
  SubjectProgressSummary,
  SubjectRecord,
  TimetableSessionBlock,
  WeeklyConsistencyDay,
} from '@/types/domain';

export function formatLocalDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/**
 * Calculates consecutive study days ending on `todayKey` or `yesterdayKey`
 * by delegating to the authoritative `computeAuthoritativeStreakAndConsistency` engine.
 * Never fabricates streaks when no sessions exist.
 */
export function computeRealStudyStreak(
  sessions: RecordedStudySession[],
  referenceDate: Date,
  options?: {
    activityRecords?: StudyActivityRecord[];
    preferences?: ConsistencyPreferences | null;
    comebackState?: ComebackModeState | null;
    goals?: GoalRecord[];
    profile?: StudentOnboardingProfile | null;
  },
): number {
  const referenceDateKey = formatLocalDateKey(referenceDate);
  const { combinedSlices } = buildMergedNormalizedStudySlices({
    recordedSessions: sessions,
    activityRecords: options?.activityRecords ?? [],
    profile: options?.profile,
    referenceDateKey,
  });
  const summary = computeAuthoritativeStreakAndConsistency({
    allValidSlices: combinedSlices,
    referenceDateKey,
    preferences: options?.preferences,
    comebackState: options?.comebackState,
    goals: options?.goals,
    profile: options?.profile,
  });
  return summary.currentStreakDays;
}

export interface LocalDashboardUnifiedStores {
  subjectsStore?: VersionedStore<SubjectRecord[]>;
  activityRecordsStore?: VersionedStore<StudyActivityRecord[]>;
  dailySubjectTargetsStore?: VersionedStore<DailySubjectTarget[]>;
  plannerPreferencesStore?: VersionedStore<PlannerPreferences>;
}

export function createLocalDashboardRepository(
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  recordedSessionsStore: VersionedStore<RecordedStudySession[]>,
  consistencyPreferencesStore?: VersionedStore<ConsistencyPreferences>,
  comebackStateStore?: VersionedStore<ComebackModeState>,
  goalsStore?: VersionedStore<GoalRecord[]>,
  unifiedStores?: LocalDashboardUnifiedStores,
): DashboardRepository {
  return {
    async getTimetableBlocks(userId) {
      const all = timetableBlocksStore.read() ?? [];
      return all.filter(
        (b) =>
          b.userId === userId ||
          (userId === DEMO_USER_ID && !b.userId.startsWith('usr-student-')),
      );
    },

    async getTimetableBlocksForDate(userId, date) {
      const all = (timetableBlocksStore.read() ?? []).filter(
        (b) =>
          b.userId === userId ||
          (userId === DEMO_USER_ID && !b.userId.startsWith('usr-student-')),
      );
      return expandBlocksForDateRange(all, date, date);
    },

    async saveTimetableBlocks(userId, blocks) {
      const existing = (timetableBlocksStore.read() ?? []).filter((b) => b.userId !== userId);
      const next = [...existing, ...blocks];
      timetableBlocksStore.write(next);
      return blocks;
    },

    async getRecordedSessions(userId) {
      const all = recordedSessionsStore.read() ?? [];
      return all.filter(
        (s) =>
          sessionBelongsToStudent(s, userId) ||
          (userId === DEMO_USER_ID &&
            !s.userId.startsWith('usr-student-') &&
            sessionBelongsToStudent(s, s.userId)),
      );
    },

    async saveRecordedSessions(userId, sessions) {
      const existing = (recordedSessionsStore.read() ?? []).filter((s) => s.userId !== userId);
      const next = [...existing, ...sessions];
      recordedSessionsStore.write(next);
      return sessions;
    },

    async getDashboardSnapshot(userId, profile, referenceDate = new Date()): Promise<DashboardSnapshot> {
      const todayKey = formatLocalDateKey(referenceDate);
      const allBlocks = (timetableBlocksStore.read() ?? []).filter((b) =>
        recordBelongsToLocalUser(b.userId, userId, profile?.userId),
      );
      const allSessions = (recordedSessionsStore.read() ?? []).filter(
        (s) =>
          sessionBelongsToStudent(s, userId) ||
          (userId === DEMO_USER_ID &&
            (profile?.userId
              ? sessionBelongsToStudent(s, profile.userId)
              : !s.userId.startsWith('usr-student-') &&
                sessionBelongsToStudent(s, s.userId))),
      );
      const storedPrefs = consistencyPreferencesStore?.read() ?? null;
      const storedComeback = comebackStateStore?.read() ?? null;
      const storedGoals = (goalsStore?.read() ?? []).filter((g) =>
        recordBelongsToLocalUser(g.userId, userId, profile?.userId),
      );

      const storedSubjects = (unifiedStores?.subjectsStore?.read() ?? []).filter((s) =>
        recordBelongsToLocalUser(s.userId, userId, profile?.userId),
      );
      const storedActivities = (unifiedStores?.activityRecordsStore?.read() ?? []).filter((a) =>
        recordBelongsToLocalUser(a.userId, userId, profile?.userId),
      );
      const storedDailyTargets = (unifiedStores?.dailySubjectTargetsStore?.read() ?? []).filter((t) =>
        recordBelongsToLocalUser(t.userId, userId, profile?.userId),
      );
      const rawPlannerPrefs = unifiedStores?.plannerPreferencesStore?.read();
      const plannerPreferences =
        rawPlannerPrefs && recordBelongsToLocalUser(rawPlannerPrefs.userId, userId, profile?.userId)
          ? rawPlannerPrefs
          : null;

      // Fallback SubjectRecords from profile when subjectsStore hasn't been hydrated yet
      const effectiveSubjects: SubjectRecord[] =
        storedSubjects.length > 0
          ? storedSubjects
          : profile.subjects.map((s, idx) => ({
              id: s.id,
              userId,
              subjectKey: s.subjectKey,
              name: s.name,
              description: s.description,
              category: s.category,
              iconKey: s.iconKey,
              colorKey: s.colorKey,
              priority: s.priority,
              difficulty: s.difficulty,
              dailyTargetMinutes: s.dailyTargetMinutes ?? 45,
              targetSource: 'provisional',
              examIds: s.examIds ?? [],
              targetCompletionDate: s.targetCompletionDate,
              isActive: Boolean(s.isActive ?? true),
              isCustom: Boolean(s.isCustom),
              displayOrder: idx,
              source: 'user',
              createdAt: profile.createdAt,
              updatedAt: profile.updatedAt,
            }));

      const todayTimetableBlocks = expandBlocksForDateRange(allBlocks, todayKey, todayKey);
      const unifiedToday = computeUnifiedDailySnapshot({
        date: todayKey,
        userId,
        profile,
        subjects: effectiveSubjects,
        masterBlocks: allBlocks,
        recordedSessions: allSessions,
        activityRecords: storedActivities,
        dailySubjectTargets: storedDailyTargets,
        goals: storedGoals,
        plannerPreferences,
        timezone: profile?.timezone,
      });

      const targets = resolveAuthoritativeStudyTargets({
        profile,
        goals: storedGoals,
        plannerPreferences,
      });

      const overview: DailyStudyOverview = {
        date: todayKey,
        dailyTargetMinutes: unifiedToday.canonicalDailyGoalMinutes,
        plannedStudyMinutes: unifiedToday.plannedStudyMinutes,
        timerStudyMinutes: unifiedToday.timerStudyMinutes,
        engagementMinutes: unifiedToday.engagementMinutes,
        manualStudyMinutes: unifiedToday.manualStudyMinutes,
        manualCompletionCreditMinutes: unifiedToday.manualCompletionCreditMinutes,
        measuredStudyMinutes: unifiedToday.measuredStudyMinutes,
        actualStudyMinutes: unifiedToday.actualStudyMinutes,
        creditedGoalMinutes: unifiedToday.creditedGoalMinutes,
        remainingTargetMinutes: unifiedToday.remainingTargetMinutes,
        completedSessionsCount: unifiedToday.completedSessionsCount,
        pendingSessionsCount: unifiedToday.pendingSessionsCount,
        completionPercentage: unifiedToday.completionPercentage,
        hasActiveStudyPlan: unifiedToday.hasActiveStudyPlan,
      };

      const subjectProgress: SubjectProgressSummary[] = effectiveSubjects
        .filter((s) => s.isActive !== false)
        .map((subject) => {
          const subSnap = unifiedToday.bySubject[subject.id];
          return {
            subject,
            dailyTargetMinutes:
              subSnap?.targetMinutes ?? subject.dailyTargetMinutes ?? 45,
            targetSource: subSnap?.targetSource,
            plannedMinutesToday: subSnap?.plannedMinutes ?? 0,
            timerMinutesToday: subSnap?.focusMinutes ?? 0,
            engagementMinutesToday: subSnap?.engagementMinutes ?? 0,
            manualMinutesToday: subSnap?.manualLogMinutes ?? 0,
            manualCompletionCreditMinutesToday:
              subSnap?.manualCompletionCreditMinutes ?? 0,
            actualMinutesToday: subSnap?.rawTotalMinutes ?? 0,
            creditedMinutesToday: subSnap?.creditedProgressMinutes ?? 0,
            completionPercentage: subSnap?.completionPercentage ?? 0,
          };
        });

      // Weekly consistency (Monday through Sunday of current week) via unified engine per day
      const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 });
      const availableDaysSet = new Set<number>(
        storedPrefs?.preferredStudyDays?.length
          ? storedPrefs.preferredStudyDays
          : profile?.availability?.availableDays ?? [1, 2, 3, 4, 5, 6],
      );

      const weeklyDays: WeeklyConsistencyDay[] = Array.from({ length: 7 }, (_, idx) => {
        const dayDate = addDays(weekStart, idx);
        const dayKey = formatLocalDateKey(dayDate);
        const jsDay = dayDate.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay; // 1 (Mon) .. 7 (Sun)
        const isScheduledStudyDay = availableDaysSet.has(dayOfWeek);

        const daySnap =
          dayKey === todayKey
            ? unifiedToday
            : computeUnifiedDailySnapshot({
                date: dayKey,
                userId,
                profile,
                subjects: effectiveSubjects,
                masterBlocks: allBlocks,
                recordedSessions: allSessions,
                activityRecords: storedActivities,
                dailySubjectTargets: storedDailyTargets,
                goals: storedGoals,
                plannerPreferences,
                timezone: profile?.timezone,
              });

        return {
          date: dayKey,
          dayOfWeek,
          isScheduledStudyDay,
          actualMinutes: daySnap.actualStudyMinutes,
          plannedMinutes: daySnap.plannedStudyMinutes,
          targetMinutes: isScheduledStudyDay ? unifiedToday.canonicalDailyGoalMinutes : 0,
          hasActivity: daySnap.actualStudyMinutes > 0,
        };
      });

      const weeklyTargetMinutes = targets.weeklyTargetMinutes;
      const weeklyActualMinutes = weeklyDays.reduce((acc, d) => acc + d.actualMinutes, 0);
      const weeklyCompletionPercentage =
        weeklyTargetMinutes > 0
          ? Math.min(100, Math.round((weeklyActualMinutes / weeklyTargetMinutes) * 100))
          : 0;

      const currentStreakDays = computeRealStudyStreak(allSessions, referenceDate, {
        activityRecords: storedActivities,
        preferences: storedPrefs,
        comebackState: storedComeback,
        goals: storedGoals,
        profile,
      });

      const hasRecordedSessions =
        allSessions.some((s) => s.status === 'completed' && s.activeMs > 0) ||
        storedActivities.some((a) => a.durationMs > 0);

      const goalsAndConsistency: GoalsAndConsistencySummary = {
        dailyTargetMinutes: unifiedToday.canonicalDailyGoalMinutes,
        weeklyTargetMinutes,
        weeklyActualMinutes,
        weeklyCompletionPercentage,
        currentStreakDays,
        hasRecordedSessions,
        weeklyDays,
        primaryGoal: profile.goals.primaryGoal,
        customGoalNote: profile.goals.customGoalNote,
      };

      return {
        date: todayKey,
        profile,
        overview,
        todayTimetableBlocks,
        subjectProgress,
        goalsAndConsistency,
      };
    },
  };
}
