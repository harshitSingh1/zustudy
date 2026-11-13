import { DEMO_USER_ID } from '@/lib/constants/app';
import { addDays, format, startOfWeek } from 'date-fns';
import {
  filterSlicesForDateRange,
  normalizeAndSplitSessions,
  sumSlicesMinutes,
} from '@/services/analytics/studyTimeAggregator';
import { computeStreaksFromRawSessions } from '@/services/consistency/streakEngine';
import {
  resolveAuthoritativeStudyTargets,
  sessionBelongsToStudent,
} from '@/services/student/canonicalStudentService';
import type { DashboardRepository } from '@/services/repositories/interfaces/DashboardRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  DailyStudyOverview,
  DashboardSnapshot,
  GoalRecord,
  GoalsAndConsistencySummary,
  RecordedStudySession,
  StudentOnboardingProfile,
  SubjectProgressSummary,
  TimetableSessionBlock,
  WeeklyConsistencyDay,
} from '@/types/domain';

export function formatLocalDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/**
 * Calculates consecutive study days ending on `todayKey` or `yesterdayKey`
 * by delegating to the authoritative `computeStreaksFromRawSessions` engine.
 * Never fabricates streaks when no sessions exist.
 */
export function computeRealStudyStreak(
  sessions: RecordedStudySession[],
  referenceDate: Date,
  options?: {
    preferences?: ConsistencyPreferences | null;
    comebackState?: ComebackModeState | null;
    goals?: GoalRecord[];
    profile?: StudentOnboardingProfile | null;
  },
): number {
  const referenceDateKey = formatLocalDateKey(referenceDate);
  const summary = computeStreaksFromRawSessions({
    sessions,
    referenceDateKey,
    preferences: options?.preferences,
    comebackState: options?.comebackState,
    goals: options?.goals,
    profile: options?.profile,
  });
  return summary.currentStreakDays;
}


export function createLocalDashboardRepository(
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  recordedSessionsStore: VersionedStore<RecordedStudySession[]>,
  consistencyPreferencesStore?: VersionedStore<ConsistencyPreferences>,
  comebackStateStore?: VersionedStore<ComebackModeState>,
  goalsStore?: VersionedStore<GoalRecord[]>,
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
      const allBlocks = (timetableBlocksStore.read() ?? []).filter(
        (b) =>
          b.userId === userId ||
          (userId === DEMO_USER_ID && Boolean(profile?.userId) && b.userId === profile.userId),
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
      const storedGoals = (goalsStore?.read() ?? []).filter(
        (g) =>
          g.userId === userId ||
          (profile?.userId && g.userId === profile.userId) ||
          (userId === DEMO_USER_ID && !profile?.userId && !g.userId.startsWith('usr-student-')),
      );

      const todayTimetableBlocks = expandBlocksForDateRange(allBlocks, todayKey, todayKey);
      const activeTodayBlocks = todayTimetableBlocks.filter((b) => b.status !== 'skipped');

      const allValidSlices = normalizeAndSplitSessions(allSessions, todayKey);
      const todaySlices = filterSlicesForDateRange(allValidSlices, todayKey, todayKey);
      const todaySessions = allSessions.filter(
        (s) => s.localDate === todayKey && s.status === 'completed',
      );

      const targets = resolveAuthoritativeStudyTargets({
        profile,
        goals: storedGoals,
      });
      const dailyTargetMinutes = targets.dailyTargetMinutes;

      const plannedStudyMinutes = activeTodayBlocks.reduce(
        (acc, block) => acc + block.plannedMinutes,
        0,
      );

      const timerStudyMinutes = sumSlicesMinutes(
        todaySlices.filter((s) => s.recordingMethod === 'timer'),
      ).totalActualMinutes;
      const manualStudyMinutes = sumSlicesMinutes(
        todaySlices.filter((s) => s.recordingMethod === 'manual'),
      ).totalActualMinutes;
      const actualStudyMinutes = sumSlicesMinutes(todaySlices).totalActualMinutes;
      const remainingTargetMinutes = Math.max(0, dailyTargetMinutes - actualStudyMinutes);

      const completedBlockCount = activeTodayBlocks.filter(
        (b) => b.status === 'completed',
      ).length;
      const completedSessionsCount = Math.max(completedBlockCount, todaySessions.length);
      const pendingSessionsCount = activeTodayBlocks.filter(
        (b) => b.status === 'planned' || b.status === 'in_progress',
      ).length;

      const completionPercentage =
        dailyTargetMinutes > 0
          ? Math.min(100, Math.round((actualStudyMinutes / dailyTargetMinutes) * 100))
          : 0;

      const overview: DailyStudyOverview = {
        date: todayKey,
        dailyTargetMinutes,
        plannedStudyMinutes,
        timerStudyMinutes,
        manualStudyMinutes,
        actualStudyMinutes,
        remainingTargetMinutes,
        completedSessionsCount,
        pendingSessionsCount,
        completionPercentage,
      };

      const defaultPerSubjectTarget = Math.max(
        30,
        Math.round(dailyTargetMinutes / Math.max(1, profile.subjects.length)),
      );

      const subjectProgress: SubjectProgressSummary[] = profile.subjects.map((subject) => {
        const subjectTarget = subject.dailyTargetMinutes ?? defaultPerSubjectTarget;
        const plannedForSubject = activeTodayBlocks
          .filter((b) => b.subjectId === subject.id)
          .reduce((acc, b) => acc + b.plannedMinutes, 0);

        const subjectTodaySlices = todaySlices.filter(
          (s) => s.subjectId === subject.id,
        );
        const subjectTimerMinutes = sumSlicesMinutes(
          subjectTodaySlices.filter((s) => s.recordingMethod === 'timer'),
        ).totalActualMinutes;
        const subjectManualMinutes = sumSlicesMinutes(
          subjectTodaySlices.filter((s) => s.recordingMethod === 'manual'),
        ).totalActualMinutes;
        const subjectActualMinutes = sumSlicesMinutes(subjectTodaySlices).totalActualMinutes;
        const subjectCompletion =
          subjectTarget > 0
            ? Math.min(100, Math.round((subjectActualMinutes / subjectTarget) * 100))
            : 0;

        return {
          subject,
          dailyTargetMinutes: subjectTarget,
          plannedMinutesToday: plannedForSubject,
          timerMinutesToday: subjectTimerMinutes,
          manualMinutesToday: subjectManualMinutes,
          actualMinutesToday: subjectActualMinutes,
          completionPercentage: subjectCompletion,
        };
      });

      // Weekly consistency (Monday through Sunday of current week)
      const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 });
      const weekStartKey = formatLocalDateKey(weekStart);
      const weekEndKey = formatLocalDateKey(addDays(weekStart, 6));
      const weekExpandedBlocks = expandBlocksForDateRange(allBlocks, weekStartKey, weekEndKey);
      const availableDaysSet = new Set<number>(
        storedPrefs?.preferredStudyDays?.length
          ? storedPrefs.preferredStudyDays
          : profile.availability.availableDays,
      );

      const weeklyDays: WeeklyConsistencyDay[] = Array.from({ length: 7 }, (_, idx) => {
        const dayDate = addDays(weekStart, idx);
        const dayKey = formatLocalDateKey(dayDate);
        const jsDay = dayDate.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay; // 1 (Mon) .. 7 (Sun)
        const isScheduledStudyDay = availableDaysSet.has(dayOfWeek);

        const dayActualMinutes = sumSlicesMinutes(
          filterSlicesForDateRange(allValidSlices, dayKey, dayKey),
        ).totalActualMinutes;

        const dayPlannedMinutes = weekExpandedBlocks
          .filter((b) => b.date === dayKey && b.status !== 'skipped')
          .reduce((acc, b) => acc + b.plannedMinutes, 0);

        return {
          date: dayKey,
          dayOfWeek,
          isScheduledStudyDay,
          actualMinutes: dayActualMinutes,
          plannedMinutes: dayPlannedMinutes,
          targetMinutes: isScheduledStudyDay ? dailyTargetMinutes : 0,
          hasActivity: dayActualMinutes > 0,
        };
      });

      const weeklyTargetMinutes = targets.weeklyTargetMinutes;

      const weeklyActualMinutes = weeklyDays.reduce((acc, d) => acc + d.actualMinutes, 0);
      const weeklyCompletionPercentage =
        weeklyTargetMinutes > 0
          ? Math.min(100, Math.round((weeklyActualMinutes / weeklyTargetMinutes) * 100))
          : 0;

      const currentStreakDays = computeRealStudyStreak(allSessions, referenceDate, {
        preferences: storedPrefs,
        comebackState: storedComeback,
        goals: storedGoals,
        profile,
      });

      const hasRecordedSessions = allSessions.some(
        (s) => s.status === 'completed' && s.activeMs > 0,
      );

      const goalsAndConsistency: GoalsAndConsistencySummary = {
        dailyTargetMinutes,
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
