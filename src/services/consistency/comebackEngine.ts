import {
  addDaysToDateKey,
  getIsoDayOfWeek,
} from '@/services/analytics/dateRangeUtils';
import type { DailyAggregatedStudyStats } from '@/services/consistency/streakEngine';
import type {
  ComebackModeState,
  ConsistencyPreferences,
} from '@/types/domain';


/**
 * Computes the next `durationEligibleDays` (default 3) eligible study dates
 * starting on `startDateKey`, skipping any configured rest days.
 */
export function computeComebackEligibleWindow(
  startDateKey: string,
  durationEligibleDays: number,
  restDays: number[],
): string[] {
  const restSet = new Set(restDays);
  const count = Math.max(1, Math.min(7, Math.round(durationEligibleDays)));
  const result: string[] = [];

  let cursor = startDateKey;
  let guard = 0;
  while (result.length < count && guard < 30) {
    const dow = getIsoDayOfWeek(cursor);
    // Always include the activation day if all 7 days were somehow marked rest, otherwise skip rest days
    if (!restSet.has(dow) || restSet.size >= 7) {
      result.push(cursor);
    }
    cursor = addDaysToDateKey(cursor, 1);
    guard += 1;
  }

  return result;
}

/**
 * Computes a gentle, achievable reduced daily target for Comeback Mode
 * without modifying or overwriting the student's normal goals.
 */
export function computeComebackDailyTargetMinutes(
  normalDailyTargetMinutes: number,
  reductionRatio = 0.5,
): number {
  const base = normalDailyTargetMinutes > 0 ? normalDailyTargetMinutes : 60;
  const clampedRatio = Math.max(0.25, Math.min(0.85, reductionRatio));
  const raw = Math.round((base * clampedRatio) / 5) * 5;
  return Math.max(15, Math.min(90, raw));
}

/**
 * Creates an active `ComebackModeState` for a student activating Comeback Mode on `referenceDateKey`.
 */
export function buildActivatedComebackState(params: {
  userId: string;
  referenceDateKey: string;
  normalDailyTargetMinutes: number;
  preferences: ConsistencyPreferences;
  customComebackTargetMinutes?: number;
  durationEligibleDays?: number;
}): ComebackModeState {
  const {
    userId,
    referenceDateKey,
    normalDailyTargetMinutes,
    preferences,
    customComebackTargetMinutes,
    durationEligibleDays = 3,
  } = params;

  const eligibleDatesInWindow = computeComebackEligibleWindow(
    referenceDateKey,
    durationEligibleDays,
    preferences.restDays,
  );

  const comebackDailyTargetMinutes =
    customComebackTargetMinutes && customComebackTargetMinutes >= 10
      ? Math.round(customComebackTargetMinutes)
      : computeComebackDailyTargetMinutes(normalDailyTargetMinutes, 0.5);

  return {
    userId,
    status: 'active',
    activatedAtDate: referenceDateKey,
    dismissedForDate: null,
    durationEligibleDays,
    targetReductionRatio: 0.5,
    comebackDailyTargetMinutes,
    normalDailyTargetSnapshotMinutes:
      normalDailyTargetMinutes > 0 ? normalDailyTargetMinutes : 60,
    eligibleDatesInWindow,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Evaluates an existing `ComebackModeState` against `referenceDateKey` and actual study stats.
 * Automatically transitions to `'completed'` if the 3-day window has passed or all 3 days met the comeback target.
 */
export function evaluateComebackModeProgress(params: {
  comebackState: ComebackModeState;
  referenceDateKey: string;
  dailyStatsMap: Map<string, DailyAggregatedStudyStats>;
}): {
  updatedState: ComebackModeState;
  completedWindowDaysCount: number;
  remainingWindowDaysCount: number;
  justCompletedComeback: boolean;
} {
  const { comebackState, referenceDateKey, dailyStatsMap } = params;

  if (comebackState.status !== 'active') {
    return {
      updatedState: comebackState,
      completedWindowDaysCount: 0,
      remainingWindowDaysCount: 0,
      justCompletedComeback: false,
    };
  }

  let completedWindowDaysCount = 0;
  for (const dKey of comebackState.eligibleDatesInWindow) {
    const stats = dailyStatsMap.get(dKey);
    if (
      stats &&
      stats.actualMinutes >= comebackState.comebackDailyTargetMinutes
    ) {
      completedWindowDaysCount += 1;
    }
  }

  const lastWindowDate =
    comebackState.eligibleDatesInWindow[
      comebackState.eligibleDatesInWindow.length - 1
    ] ?? referenceDateKey;

  const windowElapsed = referenceDateKey > lastWindowDate;
  const allCompleted =
    comebackState.eligibleDatesInWindow.length > 0 &&
    completedWindowDaysCount >= comebackState.eligibleDatesInWindow.length;

  if (windowElapsed || allCompleted) {
    const completedState: ComebackModeState = {
      ...comebackState,
      status: 'completed',
      updatedAt: new Date().toISOString(),
    };
    return {
      updatedState: completedState,
      completedWindowDaysCount,
      remainingWindowDaysCount: 0,
      justCompletedComeback: true,
    };
  }

  const remainingWindowDaysCount = Math.max(
    0,
    comebackState.eligibleDatesInWindow.length - completedWindowDaysCount,
  );

  return {
    updatedState: comebackState,
    completedWindowDaysCount,
    remainingWindowDaysCount,
    justCompletedComeback: false,
  };
}
