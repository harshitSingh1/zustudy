import {
  enumerateDateRange,
  getIsoDayOfWeek,
  getMonthBounds,
  shiftMonthKey,
} from '@/services/analytics/dateRangeUtils';

export { shiftMonthKey };
import {
  aggregateDailyStudyStatsByDate,
  resolveEarliestTrackedDateKey,
  resolveNormalDailyTargetMinutes,
  resolveRequiredThresholdForDate,
} from '@/services/consistency/streakEngine';
import type {
  ComebackModeState,
  ConsistencyCalendarDay,
  ConsistencyDayStatus,
  ConsistencyPreferences,
  GoalRecord,
  MissionInstance,
  NormalizedStudySlice,
  StudentOnboardingProfile,
} from '@/types/domain';

/**
 * Builds the complete calendar grid of `ConsistencyCalendarDay` cells for a given `monthKey` (`YYYY-MM`).
 * Distinguishes:
 * - `'qualifying'`: Studied and met the qualifying threshold
 * - `'partial_activity'`: Studied (>0m) but below the qualifying threshold
 * - `'comeback_day'`: Part of an active Comeback Mode window
 * - `'rest_day'`: Configured rest day (not penalized)
 * - `'today_pending'`: Today in progress before qualifying
 * - `'missed_eligible'`: Past eligible study day within tracking history with 0m
 * - `'future'`: Future calendar day (`date > referenceDateKey`)
 * - `'unavailable'`: Prior to the student's earliest tracking history (never shown as confirmed inactivity)
 */
export function buildConsistencyCalendarMonth(params: {
  monthKey: string; // YYYY-MM
  referenceDateKey: string; // YYYY-MM-DD
  allValidSlices: NormalizedStudySlice[];
  preferences: ConsistencyPreferences | null;
  comebackState: ComebackModeState | null;
  goals: GoalRecord[];
  profile: StudentOnboardingProfile | null;
  missions: MissionInstance[];
  explicitTrackingStartDateKey?: string;
}): {
  monthKey: string;
  startDate: string;
  endDate: string;
  days: ConsistencyCalendarDay[];
  monthQualifyingDays: number;
  monthEligibleDays: number;
  monthConsistencyPercentage: number | null;
} {
  const {
    monthKey,
    referenceDateKey,
    allValidSlices,
    preferences,
    comebackState,
    goals,
    profile,
    missions,
    explicitTrackingStartDateKey,
  } = params;

  const bounds = getMonthBounds(monthKey || referenceDateKey.slice(0, 7));
  const dailyStatsMap = aggregateDailyStudyStatsByDate(
    allValidSlices,
    referenceDateKey,
  );
  const normalDailyTargetMinutes = resolveNormalDailyTargetMinutes(
    goals,
    profile,
  );
  const earliestTrackedDateKey = resolveEarliestTrackedDateKey({
    dailyStatsMap,
    goals,
    profile,
    explicitTrackingStartDateKey,
    referenceDateKey,
  });

  const restDaysSet = new Set<number>(
    preferences?.restDays ??
      (profile?.availability?.availableDays
        ? [1, 2, 3, 4, 5, 6, 7].filter(
            (d) => !profile.availability.availableDays.includes(d),
          )
        : []),
  );

  const dailyMissionsByDate = new Map<
    string,
    { completed: number; total: number }
  >();
  for (const m of missions) {
    if (m.horizon !== 'daily' || m.status === 'dismissed') continue;
    const cur = dailyMissionsByDate.get(m.periodKey) ?? {
      completed: 0,
      total: 0,
    };
    cur.total += 1;
    if (m.status === 'completed') {
      cur.completed += 1;
    }
    dailyMissionsByDate.set(m.periodKey, cur);
  }

  const dates = enumerateDateRange(bounds.startDate, bounds.endDate);
  let monthQualifyingDays = 0;
  let monthEligibleDays = 0;

  const days: ConsistencyCalendarDay[] = dates.map((date) => {
    const dayOfWeek = getIsoDayOfWeek(date);
    const isToday = date === referenceDateKey;
    const isFuture = date > referenceDateKey;
    const isRestDay = restDaysSet.has(dayOfWeek);
    const isComebackDay = Boolean(
      comebackState &&
        (comebackState.status === 'active' ||
          comebackState.status === 'completed') &&
        comebackState.eligibleDatesInWindow.includes(date),
    );

    const hasHistoricalTracking =
      !isFuture &&
      Boolean(
        earliestTrackedDateKey && date >= earliestTrackedDateKey,
      );

    const stats = dailyStatsMap.get(date);
    const actualMinutes = stats?.actualMinutes ?? 0;
    const timerMinutes = stats?.timerMinutes ?? 0;
    const manualMinutes = stats?.manualMinutes ?? 0;
    const sessionsCount = stats?.sessionsCount ?? 0;

    const requiredThresholdMinutes = resolveRequiredThresholdForDate({
      dateKey: date,
      preferences,
      normalDailyTargetMinutes,
      comebackState,
    });

    const dailyTargetMinutes =
      isComebackDay && comebackState
        ? comebackState.comebackDailyTargetMinutes
        : normalDailyTargetMinutes;

    const isQualifyingDay =
      !isFuture &&
      actualMinutes > 0 &&
      actualMinutes >= requiredThresholdMinutes;

    const isEligibleStudyDay =
      !isFuture && !isRestDay && (hasHistoricalTracking || isToday);

    if (!isFuture && !isRestDay && hasHistoricalTracking) {
      monthEligibleDays += 1;
    }
    if (isQualifyingDay) {
      monthQualifyingDays += 1;
    }

    let status: ConsistencyDayStatus = 'unavailable';
    if (isFuture) {
      status = 'future';
    } else if (isQualifyingDay) {
      status = 'qualifying';
    } else if (actualMinutes > 0) {
      status = 'partial_activity';
    } else if (isComebackDay) {
      status = 'comeback_day';
    } else if (isRestDay) {
      status = 'rest_day';
    } else if (isToday) {
      status = 'today_pending';
    } else if (!hasHistoricalTracking) {
      status = 'unavailable';
    } else {
      status = 'missed_eligible';
    }

    const missionStats = dailyMissionsByDate.get(date) ?? {
      completed: 0,
      total: 0,
    };

    return {
      date,
      dayOfWeek,
      status,
      isToday,
      isFuture,
      isRestDay,
      isEligibleStudyDay,
      isQualifyingDay,
      isComebackDay,
      hasHistoricalTracking,
      actualMinutes,
      timerMinutes,
      manualMinutes,
      sessionsCount,
      requiredThresholdMinutes,
      dailyTargetMinutes,
      completedMissionsCount: missionStats.completed,
      totalMissionsCount: missionStats.total,
    };
  });

  const monthConsistencyPercentage =
    monthEligibleDays > 0
      ? Math.min(
          100,
          Math.round((monthQualifyingDays / monthEligibleDays) * 100),
        )
      : monthQualifyingDays > 0
        ? 100
        : null;

  return {
    monthKey: bounds.monthKey,
    startDate: bounds.startDate,
    endDate: bounds.endDate,
    days,
    monthQualifyingDays,
    monthEligibleDays,
    monthConsistencyPercentage,
  };
}
