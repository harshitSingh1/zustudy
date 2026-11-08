import type {
  DailyStudyDigestRecord,
  NotificationPreferences,
  WeeklyStudyDigestRecord,
} from '@/types/notification';
import type {
  GoalRecord,
  MissionInstance,
  QuizAttemptRecord,
  RecordedStudySession,
  RevisionScheduleEntry,
  TimetableSessionBlock,
} from '@/types/domain';

export function isQuietHoursActive(
  prefs: NotificationPreferences,
  checkDate: Date = new Date(),
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const start = prefs.quietHoursStart; // "22:00"
  const end = prefs.quietHoursEnd; // "07:00"
  if (!start || !end) return false;

  const currentMinutes = checkDate.getHours() * 60 + checkDate.getMinutes();
  const [sH, sM] = start.split(':').map(Number);
  const [eH, eM] = end.split(':').map(Number);
  const startMinutes = (sH ?? 22) * 60 + (sM ?? 0);
  const endMinutes = (eH ?? 7) * 60 + (eM ?? 0);

  if (startMinutes <= endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  }
  // Overnight range, e.g. 22:00 -> 07:00
  return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
}

export function synthesizeDailyDigest(params: {
  dateKey: string; // YYYY-MM-DD
  sessions: RecordedStudySession[];
  timetableBlocks: TimetableSessionBlock[];
  quizAttempts: QuizAttemptRecord[];
  dueSchedules: RevisionScheduleEntry[];
  masteredSchedulesCount: number;
  goals: GoalRecord[];
  missions: MissionInstance[];
  currentStreakDays: number;
  xpToday: number;
  unlockedAchievementsCount: number;
}): DailyStudyDigestRecord {
  const {
    dateKey,
    sessions,
    timetableBlocks,
    quizAttempts,
    dueSchedules,
    masteredSchedulesCount,
    goals,
    missions,
    currentStreakDays,
    xpToday,
    unlockedAchievementsCount,
  } = params;

  // Filter study sessions for today (localDate in RecordedStudySession)
  const todaySessions = sessions.filter((s) => s.localDate === dateKey);
  const timerSessions = todaySessions.filter((s) => s.recordingMethod === 'timer');
  const manualSessions = todaySessions.filter((s) => s.recordingMethod === 'manual');

  const focusMinutesTimer = Math.round(
    timerSessions.reduce((sum, s) => sum + s.activeMs / 1000, 0) / 60,
  );
  const focusMinutesManual = Math.round(
    manualSessions.reduce((sum, s) => sum + s.activeMs / 1000, 0) / 60,
  );
  const actualMinutes = focusMinutesTimer + focusMinutesManual;

  // Subject breakdown
  const subjMap = new Map<string, { subjectId: string; subjectName: string; minutes: number }>();
  for (const s of todaySessions) {
    const mins = Math.round(s.activeMs / 60000);
    const existing = subjMap.get(s.subjectId);
    if (existing) {
      existing.minutes += mins;
    } else {
      subjMap.set(s.subjectId, {
        subjectId: s.subjectId,
        subjectName: s.subjectName || 'Study',
        minutes: mins,
      });
    }
  }

  // Planned minutes from timetable blocks today
  const todayBlocks = timetableBlocks.filter((b) => b.date === dateKey && b.status !== 'skipped');
  const plannedMinutes = todayBlocks.reduce(
    (sum, b) => sum + Math.max(0, b.plannedMinutes || 0),
    0,
  );

  const adherencePercentage =
    plannedMinutes > 0
      ? Math.min(100, Math.round((actualMinutes / plannedMinutes) * 100))
      : actualMinutes > 0
        ? 100
        : 0;

  // Quiz metrics for today
  const todayAttempts = quizAttempts.filter(
    (a) => a.startedAt.slice(0, 10) === dateKey && a.status === 'completed',
  );
  const uniqueQIds = new Set<string>();
  let totalCorrect = 0;
  let totalAnswered = 0;
  for (const att of todayAttempts) {
    for (const snap of att.questionSnapshots) {
      uniqueQIds.add(snap.questionId);
      const state = att.itemStates[snap.questionId];
      if (state && state.lastAnsweredAt) {
        totalAnswered++;
        if (state.evaluation?.isCorrect) totalCorrect++;
      }
    }
  }

  const quizAccuracyPercentage =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  // Revision schedules
  const now = new Date().toISOString().slice(0, 10);
  const dueRevisionCount = dueSchedules.filter(
    (s) => s.status === 'due' || (s.dueDate <= now && s.status !== 'mastered'),
  ).length;
  const overdueRevisionCount = dueSchedules.filter(
    (s) => s.dueDate < now && s.status !== 'mastered',
  ).length;

  // Goal & missions
  const todayGoal = goals.find((g) => g.status === 'active');
  const dailyGoalCompleted = Boolean(todayGoal && todayGoal.status === 'completed');
  const completedMissionsCount = missions.filter(
    (m) => m.periodKey === dateKey && m.status === 'completed',
  ).length;

  return {
    id: `digest_daily_${dateKey}`,
    dateKey,
    focusMinutesTimer,
    focusMinutesManual,
    focusSessionsCount: todaySessions.length,
    plannedMinutes,
    actualMinutes,
    adherencePercentage,
    subjectBreakdown: Array.from(subjMap.values()).sort((a, b) => b.minutes - a.minutes),
    quizzesCompletedCount: todayAttempts.length,
    uniqueQuestionsAttempted: uniqueQIds.size,
    quizAccuracyPercentage,
    questionsRevisedCount: 0,
    questionsMasteredCount: masteredSchedulesCount,
    dueRevisionCount,
    overdueRevisionCount,
    dailyGoalCompleted,
    missionsCompletedCount: completedMissionsCount,
    currentStreakDays,
    xpEarned: xpToday,
    unlockedAchievementsCount,
    motivationalMessageKey:
      actualMinutes >= plannedMinutes && plannedMinutes > 0
        ? 'notif.daily_goal.title'
        : 'digest.daily.subtitle',
    createdAt: new Date().toISOString(),
  };
}

export function synthesizeWeeklyDigest(params: {
  weekKey: string; // e.g. 2026-W45
  startDateKey: string;
  endDateKey: string;
  sessions: RecordedStudySession[];
  quizAttempts: QuizAttemptRecord[];
  totalXpEarned: number;
  newAchievementsCount: number;
  streakDays: number;
}): WeeklyStudyDigestRecord {
  const {
    weekKey,
    startDateKey,
    endDateKey,
    sessions,
    quizAttempts,
    totalXpEarned,
    newAchievementsCount,
    streakDays,
  } = params;

  const weekSessions = sessions.filter(
    (s) => s.localDate >= startDateKey && s.localDate <= endDateKey,
  );
  const totalFocusMinutes = Math.round(
    weekSessions.reduce((sum, s) => sum + s.activeMs / 1000, 0) / 60,
  );
  const dailyAverageMinutes = Math.round(totalFocusMinutes / 7);

  const subjCount = new Map<string, number>();
  for (const s of weekSessions) {
    const name = s.subjectName || 'Study';
    subjCount.set(name, (subjCount.get(name) || 0) + s.activeMs);
  }
  const topSubjectNames = Array.from(subjCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map((e) => e[0]);

  const weekAttempts = quizAttempts.filter(
    (a) =>
      a.startedAt.slice(0, 10) >= startDateKey &&
      a.startedAt.slice(0, 10) <= endDateKey &&
      a.status === 'completed',
  );

  return {
    id: `digest_weekly_${weekKey}`,
    weekKey,
    startDateKey,
    endDateKey,
    totalFocusMinutes,
    dailyAverageMinutes,
    plannedMinutes: totalFocusMinutes,
    actualMinutes: totalFocusMinutes,
    adherencePercentage: 100,
    quizzesCompletedCount: weekAttempts.length,
    questionsRevisedCount: 0,
    goalsAchievedCount: 0,
    totalXpEarned,
    newAchievementsCount,
    topSubjectNames,
    streakDays,
    summaryMessageKey: 'digest.weekly.subtitle',
    createdAt: new Date().toISOString(),
  };
}
