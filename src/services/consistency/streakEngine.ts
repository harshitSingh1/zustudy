import {
  addDaysToDateKey,
  enumerateDateRange,
  getIsoDayOfWeek,
  getIsoWeekBounds,
  getMonthBounds,
  isValidDateKey,
} from '@/services/analytics/dateRangeUtils';
import { normalizeAndSplitSessions } from '@/services/analytics/studyTimeAggregator';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  GoalRecord,
  NormalizedStudySlice,
  RecordedStudySession,
  StreakAndConsistencySummary,
  StreakMilestoneItem,
  StudentOnboardingProfile,
} from '@/types/domain';

export const STREAK_MILESTONE_DAYS = [3, 7, 14, 30, 60, 100] as const;
export const SUGGESTED_THRESHOLD_MINUTES = 25;

export interface DailyAggregatedStudyStats {
  date: string;
  actualMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  sessionsCount: number;
}

/**
 * Aggregates normalized study slices by local calendar date (`YYYY-MM-DD`).
 */
export function aggregateDailyStudyStatsByDate(
  slices: NormalizedStudySlice[],
  referenceDateKey: string,
): Map<string, DailyAggregatedStudyStats> {
  const byDate = new Map<
    string,
    {
      timerMs: number;
      manualMs: number;
      sessionIds: Set<string>;
    }
  >();

  for (const slice of slices) {
    if (slice.activeMs <= 0) continue;
    if (slice.localDate > referenceDateKey) continue;
    const entry = byDate.get(slice.localDate) ?? {
      timerMs: 0,
      manualMs: 0,
      sessionIds: new Set<string>(),
    };
    if (slice.recordingMethod === 'timer') {
      entry.timerMs += slice.activeMs;
    } else {
      entry.manualMs += slice.activeMs;
    }
    entry.sessionIds.add(slice.sessionId);
    byDate.set(slice.localDate, entry);
  }

  const result = new Map<string, DailyAggregatedStudyStats>();
  for (const [date, entry] of byDate.entries()) {
    const timerMinutes =
      entry.timerMs > 0 ? Math.max(1, Math.round(entry.timerMs / 60_000)) : 0;
    const manualMinutes =
      entry.manualMs > 0 ? Math.max(1, Math.round(entry.manualMs / 60_000)) : 0;
    const actualMinutes = timerMinutes + manualMinutes;
    if (actualMinutes > 0) {
      result.set(date, {
        date,
        actualMinutes,
        timerMinutes,
        manualMinutes,
        sessionsCount: entry.sessionIds.size,
      });
    }
  }

  return result;
}

/**
 * Resolves the normal daily study target from active goals or onboarding profile.
 */
export function resolveNormalDailyTargetMinutes(
  goals: GoalRecord[],
  profile: StudentOnboardingProfile | null,
): number {
  const activeDailyGoal = goals.find(
    (g) => g.type === 'daily_study_time' && g.status === 'active',
  );
  if (activeDailyGoal && activeDailyGoal.targetValue > 0) {
    return activeDailyGoal.targetValue;
  }
  const profileDaily = profile?.goals?.dailyStudyMinutes ?? 0;
  if (profileDaily > 0) {
    return profileDaily;
  }
  return 0;
}

/**
 * Resolves the required qualifying minutes for a given calendar date.
 * - When `thresholdMode === 'unconfigured'`, returns `1` (any valid study session with >=1m qualifies)
 *   so we never silently impose an arbitrary threshold without user consent.
 * - When `thresholdMode === 'custom_minutes'`, uses `customThresholdMinutes` (or reduced comeback target if active).
 * - When `thresholdMode === 'daily_goal'`, uses the normal daily target (or reduced comeback target if active).
 */
export function resolveRequiredThresholdForDate(params: {
  dateKey: string;
  preferences?: ConsistencyPreferences | null;
  normalDailyTargetMinutes: number;
  comebackState?: ComebackModeState | null;
}): number {
  const {
    dateKey,
    preferences,
    normalDailyTargetMinutes,
    comebackState,
  } = params;

  const isComebackWindowDay =
    comebackState?.status === 'active' &&
    comebackState.eligibleDatesInWindow.includes(dateKey);

  if (!preferences || preferences.thresholdMode === 'unconfigured') {
    if (isComebackWindowDay && comebackState) {
      return Math.max(1, comebackState.comebackDailyTargetMinutes);
    }
    return 1;
  }

  let baseThreshold = SUGGESTED_THRESHOLD_MINUTES;
  if (preferences.thresholdMode === 'custom_minutes') {
    baseThreshold = Math.max(5, preferences.customThresholdMinutes);
  } else if (preferences.thresholdMode === 'daily_goal') {
    baseThreshold =
      normalDailyTargetMinutes > 0
        ? normalDailyTargetMinutes
        : Math.max(5, preferences.customThresholdMinutes || SUGGESTED_THRESHOLD_MINUTES);
  }

  if (isComebackWindowDay && comebackState) {
    return Math.max(
      5,
      Math.min(baseThreshold, comebackState.comebackDailyTargetMinutes),
    );
  }

  return baseThreshold;
}

/**
 * Determines the earliest date (`YYYY-MM-DD`) for which historical tracking exists,
 * so dates prior to the student's history are never labeled as missed days.
 */
export function resolveEarliestTrackedDateKey(params: {
  dailyStatsMap: Map<string, DailyAggregatedStudyStats>;
  goals?: GoalRecord[];
  profile?: StudentOnboardingProfile | null;
  explicitTrackingStartDateKey?: string;
  referenceDateKey: string;
}): string | null {
  const {
    dailyStatsMap,
    goals = [],
    profile,
    explicitTrackingStartDateKey,
    referenceDateKey,
  } = params;

  const candidates: string[] = [];

  if (
    explicitTrackingStartDateKey &&
    isValidDateKey(explicitTrackingStartDateKey)
  ) {
    candidates.push(explicitTrackingStartDateKey);
  }

  for (const dateKey of dailyStatsMap.keys()) {
    if (isValidDateKey(dateKey) && dateKey <= referenceDateKey) {
      candidates.push(dateKey);
    }
  }

  for (const goal of goals) {
    if (isValidDateKey(goal.startDate) && goal.startDate <= referenceDateKey) {
      candidates.push(goal.startDate);
    }
  }

  if (profile?.onboardingCompletedAt) {
    const completedDate = profile.onboardingCompletedAt.slice(0, 10);
    if (isValidDateKey(completedDate) && completedDate <= referenceDateKey) {
      candidates.push(completedDate);
    }
  } else if (profile?.createdAt) {
    const createdDate = profile.createdAt.slice(0, 10);
    if (isValidDateKey(createdDate) && createdDate <= referenceDateKey) {
      candidates.push(createdDate);
    }
  }

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort();
  return candidates[0];
}

/**
 * Computes streak milestone items (`3, 7, 14, 30, 60, 100` days) from current and longest streak.
 */
export function computeStreakMilestones(
  currentStreakDays: number,
  longestStreakDays: number,
): {
  milestones: StreakMilestoneItem[];
  nextMilestone: StreakMilestoneItem | null;
} {
  const milestones: StreakMilestoneItem[] = STREAK_MILESTONE_DAYS.map(
    (days) => {
      const reached = currentStreakDays >= days;
      const achievedEver = longestStreakDays >= days || reached;
      const progressPercentage = Math.min(
        100,
        Math.round((currentStreakDays / days) * 100),
      );
      const remainingDays = Math.max(0, days - currentStreakDays);
      return {
        days,
        reached,
        achievedEver,
        progressPercentage,
        remainingDays,
      };
    },
  );

  const nextMilestone =
    milestones.find((m) => !m.reached) ?? milestones[milestones.length - 1];

  return { milestones, nextMilestone };
}

/**
 * Authoritative Streak & Consistency Engine.
 * Used across Progress Analytics, Dashboard, Goals Centre, Missions, and Consistency Calendar.
 */
export function computeAuthoritativeStreakAndConsistency(params: {
  allValidSlices: NormalizedStudySlice[];
  referenceDateKey: string;
  periodStartDate?: string;
  periodEndDate?: string;
  preferences?: ConsistencyPreferences | null;
  comebackState?: ComebackModeState | null;
  goals?: GoalRecord[];
  profile?: StudentOnboardingProfile | null;
  explicitTrackingStartDateKey?: string;
}): StreakAndConsistencySummary {
  const {
    allValidSlices,
    referenceDateKey,
    preferences = null,
    comebackState = null,
    goals = [],
    profile = null,
    explicitTrackingStartDateKey,
  } = params;

  const periodStartDate =
    params.periodStartDate && isValidDateKey(params.periodStartDate)
      ? params.periodStartDate
      : addDaysToDateKey(referenceDateKey, -6);
  const periodEndDate =
    params.periodEndDate && isValidDateKey(params.periodEndDate)
      ? params.periodEndDate
      : referenceDateKey;

  const dailyStatsMap = aggregateDailyStudyStatsByDate(
    allValidSlices,
    referenceDateKey,
  );
  const hasHistoricalActivity = dailyStatsMap.size > 0;

  const normalDailyTargetMinutes =
    resolveNormalDailyTargetMinutes(goals, profile) ||
    (comebackState?.normalDailyTargetSnapshotMinutes ?? 0);

  const restDaysSet = new Set<number>(
    preferences?.restDays ??
      (profile?.availability?.availableDays
        ? [1, 2, 3, 4, 5, 6, 7].filter(
            (d) => !profile.availability.availableDays.includes(d),
          )
        : []),
  );

  const isRestDayKey = (dateKey: string): boolean => {
    const dow = getIsoDayOfWeek(dateKey);
    return restDaysSet.has(dow);
  };

  const isDateQualifying = (dateKey: string): boolean => {
    if (dateKey > referenceDateKey) return false;
    const stats = dailyStatsMap.get(dateKey);
    if (!stats || stats.actualMinutes <= 0) return false;
    const req = resolveRequiredThresholdForDate({
      dateKey,
      preferences,
      normalDailyTargetMinutes,
      comebackState,
    });
    return stats.actualMinutes >= req;
  };

  const earliestTrackedDateKey = resolveEarliestTrackedDateKey({
    dailyStatsMap,
    goals,
    profile,
    explicitTrackingStartDateKey,
    referenceDateKey,
  });

  // 1. All-time qualifying days & Longest all-time streak
  let totalQualifyingDays = 0;
  let longestStreakDays = 0;

  if (earliestTrackedDateKey && earliestTrackedDateKey <= referenceDateKey) {
    const allDates = enumerateDateRange(
      earliestTrackedDateKey,
      referenceDateKey,
    );
    let running = 0;
    for (const dKey of allDates) {
      if (isDateQualifying(dKey)) {
        totalQualifyingDays += 1;
        running += 1;
        if (running > longestStreakDays) {
          longestStreakDays = running;
        }
      } else if (isRestDayKey(dKey)) {
        // Configured rest day preserves streak continuity without inflating count
      } else {
        running = 0;
      }
    }
  }

  // 2. Current Streak walking backward from referenceDateKey
  let currentStreakDays = 0;
  if (hasHistoricalActivity && earliestTrackedDateKey) {
    let cursorKey = referenceDateKey;
    const todayQualifies = isDateQualifying(referenceDateKey);
    if (!todayQualifies) {
      // Today is still in progress; evaluate streak up through yesterday
      cursorKey = addDaysToDateKey(referenceDateKey, -1);
    }

    let guard = 0;
    while (
      cursorKey >= earliestTrackedDateKey &&
      guard < 400
    ) {
      if (isDateQualifying(cursorKey)) {
        currentStreakDays += 1;
      } else if (isRestDayKey(cursorKey)) {
        // Rest day bridges across adjacent qualifying study days
      } else {
        break;
      }
      cursorKey = addDaysToDateKey(cursorKey, -1);
      guard += 1;
    }
  }

  if (currentStreakDays > longestStreakDays) {
    longestStreakDays = currentStreakDays;
  }

  // 3. Longest Streak & Qualifying/Eligible Days within [periodStartDate, min(periodEndDate, referenceDateKey)]
  const effectivePeriodEnd =
    periodEndDate > referenceDateKey ? referenceDateKey : periodEndDate;
  const periodDates =
    periodStartDate <= effectivePeriodEnd
      ? enumerateDateRange(periodStartDate, effectivePeriodEnd)
      : [];

  let longestStreakInPeriodDays = 0;
  let periodQualifyingDays = 0;
  let periodEligibleDays = 0;
  let runningPeriodStreak = 0;

  for (const dKey of periodDates) {
    const qualifies = isDateQualifying(dKey);
    const rest = isRestDayKey(dKey);
    if (!rest) {
      periodEligibleDays += 1;
    }
    if (qualifies) {
      periodQualifyingDays += 1;
      runningPeriodStreak += 1;
      if (runningPeriodStreak > longestStreakInPeriodDays) {
        longestStreakInPeriodDays = runningPeriodStreak;
      }
    } else if (rest) {
      // Rest day bridges streak in period
    } else {
      runningPeriodStreak = 0;
    }
  }

  const consistencyPercentage = !hasHistoricalActivity
    ? null
    : periodEligibleDays > 0
      ? Math.min(
          100,
          Math.round((periodQualifyingDays / periodEligibleDays) * 100),
        )
      : periodQualifyingDays > 0
        ? 100
        : null;

  // 4. This Week & This Month Qualifying / Eligible Days
  const { weekStartDate } = getIsoWeekBounds(referenceDateKey);
  const weekDates = enumerateDateRange(weekStartDate, referenceDateKey);
  let thisWeekQualifyingDays = 0;
  let thisWeekEligibleDays = 0;
  for (const dKey of weekDates) {
    if (!isRestDayKey(dKey)) thisWeekEligibleDays += 1;
    if (isDateQualifying(dKey)) thisWeekQualifyingDays += 1;
  }

  const monthBounds = getMonthBounds(referenceDateKey.slice(0, 7));
  const monthElapsedEnd =
    monthBounds.endDate > referenceDateKey
      ? referenceDateKey
      : monthBounds.endDate;
  const monthDates =
    monthBounds.startDate <= monthElapsedEnd
      ? enumerateDateRange(monthBounds.startDate, monthElapsedEnd)
      : [];
  let thisMonthQualifyingDays = 0;
  let thisMonthEligibleDays = 0;
  for (const dKey of monthDates) {
    if (!isRestDayKey(dKey)) thisMonthEligibleDays += 1;
    if (isDateQualifying(dKey)) thisMonthQualifyingDays += 1;
  }

  // 5. Missed Eligible Study Days Detection (strictly past dates < referenceDateKey and >= earliestTrackedDateKey)
  let consecutiveMissedEligibleDays = 0;
  const missedEligibleDates: string[] = [];

  if (earliestTrackedDateKey && earliestTrackedDateKey < referenceDateKey) {
    let checkKey = addDaysToDateKey(referenceDateKey, -1);
    let guard = 0;
    while (checkKey >= earliestTrackedDateKey && guard < 90) {
      if (isRestDayKey(checkKey)) {
        // Planned rest day is not a missed study day
      } else if (isDateQualifying(checkKey)) {
        break;
      } else {
        consecutiveMissedEligibleDays += 1;
        missedEligibleDates.push(checkKey);
      }
      checkKey = addDaysToDateKey(checkKey, -1);
      guard += 1;
    }
  }

  const comebackTrigger = preferences?.comebackTriggerMissedDays ?? 3;
  const isDismissedToday =
    comebackState?.dismissedForDate === referenceDateKey;
  const todayStats = dailyStatsMap.get(referenceDateKey);
  const todayActualMinutes = todayStats?.actualMinutes ?? 0;
  const isTodayQualifying = isDateQualifying(referenceDateKey);

  const needsRecoveryPrompt =
    consecutiveMissedEligibleDays >= 1 &&
    !isTodayQualifying &&
    !isDismissedToday;

  const isEligibleForComebackMode =
    consecutiveMissedEligibleDays >= comebackTrigger &&
    comebackState?.status !== 'active';

  const effectiveThresholdMinutes = resolveRequiredThresholdForDate({
    dateKey: referenceDateKey,
    preferences,
    normalDailyTargetMinutes,
    comebackState,
  });

  const isComebackActiveToday =
    comebackState?.status === 'active' &&
    comebackState.eligibleDatesInWindow.includes(referenceDateKey);

  const effectiveTodayTargetMinutes =
    isComebackActiveToday && comebackState
      ? comebackState.comebackDailyTargetMinutes
      : normalDailyTargetMinutes;

  const todayRemainingToQualifyMinutes = Math.max(
    0,
    effectiveThresholdMinutes - todayActualMinutes,
  );

  const { milestones, nextMilestone } = computeStreakMilestones(
    currentStreakDays,
    longestStreakDays,
  );

  const safeComebackState: ComebackModeState = comebackState ?? {
    userId: preferences?.userId ?? 'demo-student-1',
    status: 'inactive',
    activatedAtDate: null,
    dismissedForDate: null,
    durationEligibleDays: 3,
    targetReductionRatio: 0.5,
    comebackDailyTargetMinutes: Math.max(
      20,
      Math.round((normalDailyTargetMinutes || 60) * 0.5),
    ),
    normalDailyTargetSnapshotMinutes: normalDailyTargetMinutes || 60,
    eligibleDatesInWindow: [],
    updatedAt: new Date().toISOString(),
  };

  return {
    currentStreakDays,
    longestStreakDays,
    longestStreakInPeriodDays,
    totalQualifyingDays,
    thisWeekQualifyingDays,
    thisWeekEligibleDays,
    thisMonthQualifyingDays,
    thisMonthEligibleDays,
    periodQualifyingDays,
    periodEligibleDays,
    consistencyPercentage,
    thresholdMode: preferences?.thresholdMode ?? 'unconfigured',
    effectiveThresholdMinutes,
    suggestedThresholdMinutes: SUGGESTED_THRESHOLD_MINUTES,
    isThresholdConfigured:
      Boolean(preferences) && preferences!.thresholdMode !== 'unconfigured',
    hasHistoricalActivity,
    earliestTrackedDateKey,
    milestones,
    nextMilestone,
    consecutiveMissedEligibleDays,
    missedEligibleDates,
    needsRecoveryPrompt,
    isEligibleForComebackMode,
    comebackState: safeComebackState,
    effectiveTodayTargetMinutes,
    normalTodayTargetMinutes: normalDailyTargetMinutes,
    isTodayQualifying,
    todayActualMinutes,
    todayRemainingToQualifyMinutes,
  };
}

/**
 * Convenience wrapper for raw `RecordedStudySession[]` so callers that pass raw sessions
 * use the exact same authoritative streak engine.
 */
export function computeStreaksFromRawSessions(params: {
  sessions: RecordedStudySession[];
  referenceDateKey: string;
  periodStartDate?: string;
  periodEndDate?: string;
  preferences?: ConsistencyPreferences | null;
  comebackState?: ComebackModeState | null;
  goals?: GoalRecord[];
  profile?: StudentOnboardingProfile | null;
}): StreakAndConsistencySummary {
  const allValidSlices = normalizeAndSplitSessions(
    params.sessions,
    params.referenceDateKey,
  );
  return computeAuthoritativeStreakAndConsistency({
    ...params,
    allValidSlices,
  });
}
