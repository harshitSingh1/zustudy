import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import {
  addDaysToDateKey,
  formatLocalDateKey,
  getIsoDayOfWeek,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import type {
  AnalyticsPeriodPreset,
  PeriodComparisonSummary,
  ResolvedDateRange,
  StudyPeriodKey,
} from '@/types/domain';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_KEY_REGEX = /^\d{4}-\d{2}$/;

/**
 * Strictly validates that a string is a real YYYY-MM-DD calendar date
 * (rejecting invalid dates like 2026-02-29 or 2026-13-01).
 */
export function isValidDateKey(dateKey: string | undefined | null): boolean {
  if (!dateKey || !DATE_KEY_REGEX.test(dateKey.trim())) {
    return false;
  }
  const [y, m, d] = dateKey
    .trim()
    .split('-')
    .map((part) => Number(part));
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) {
    return false;
  }
  const candidate = new Date(y, m - 1, d, 12, 0, 0, 0);
  return (
    candidate.getFullYear() === y &&
    candidate.getMonth() === m - 1 &&
    candidate.getDate() === d
  );
}

export function isValidMonthKey(monthKey: string | undefined | null): boolean {
  if (!monthKey || !MONTH_KEY_REGEX.test(monthKey.trim())) {
    return false;
  }
  const [y, m] = monthKey
    .trim()
    .split('-')
    .map((part) => Number(part));
  return Boolean(y && m >= 1 && m <= 12);
}

/**
 * Returns every YYYY-MM-DD date key in [startDateKey, endDateKey] inclusive.
 * Capped at 730 days for safety.
 */
export function enumerateDateRange(
  startDateKey: string,
  endDateKey: string,
): string[] {
  if (!isValidDateKey(startDateKey) || !isValidDateKey(endDateKey)) {
    return [];
  }
  if (startDateKey > endDateKey) {
    return [];
  }
  const start = parseLocalDateKey(startDateKey);
  const end = parseLocalDateKey(endDateKey);
  const totalDays = Math.min(730, differenceInCalendarDays(end, start) + 1);
  const dates: string[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    dates.push(formatLocalDateKey(addDays(start, i)));
  }
  return dates;
}

/**
 * Returns the Monday..Sunday date keys for the ISO week containing `dateKey`.
 */
export function getIsoWeekBounds(dateKey: string): {
  weekStartDate: string;
  weekEndDate: string;
} {
  const anchor = parseLocalDateKey(dateKey);
  const weekStart = startOfWeek(anchor, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(anchor, { weekStartsOn: 1 });
  return {
    weekStartDate: formatLocalDateKey(weekStart),
    weekEndDate: formatLocalDateKey(weekEnd),
  };
}

/**
 * Returns the 1st and last day YYYY-MM-DD keys for a month Key (`YYYY-MM`) or date Key (`YYYY-MM-DD`).
 */
export function getMonthBounds(monthOrDateKey: string): {
  monthKey: string;
  startDate: string;
  endDate: string;
  previousMonthKey: string;
  previousStartDate: string;
  previousEndDate: string;
  nextMonthKey: string;
} {
  let anchor: Date;
  if (isValidMonthKey(monthOrDateKey)) {
    const [y, m] = monthOrDateKey.split('-').map(Number);
    anchor = new Date(y, m - 1, 15, 12, 0, 0, 0);
  } else if (isValidDateKey(monthOrDateKey)) {
    anchor = parseLocalDateKey(monthOrDateKey);
  } else {
    const now = new Date();
    anchor = new Date(now.getFullYear(), now.getMonth(), 15, 12, 0, 0, 0);
  }

  const mStart = startOfMonth(anchor);
  const mEnd = endOfMonth(anchor);
  const prevAnchor = subMonths(mStart, 1);
  const prevStart = startOfMonth(prevAnchor);
  const prevEnd = endOfMonth(prevAnchor);
  const nextAnchor = addMonths(mStart, 1);

  return {
    monthKey: format(mStart, 'yyyy-MM'),
    startDate: formatLocalDateKey(mStart),
    endDate: formatLocalDateKey(mEnd),
    previousMonthKey: format(prevStart, 'yyyy-MM'),
    previousStartDate: formatLocalDateKey(prevStart),
    previousEndDate: formatLocalDateKey(prevEnd),
    nextMonthKey: format(startOfMonth(nextAnchor), 'yyyy-MM'),
  };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const bounds = getMonthBounds(monthKey);
  const [y, m] = bounds.monthKey.split('-').map(Number);
  const shifted = addMonths(new Date(y, m - 1, 15, 12, 0, 0, 0), deltaMonths);
  return format(shifted, 'yyyy-MM');
}

/**
 * Resolves any preset or custom date range into a complete `ResolvedDateRange`,
 * including the equivalent prior period for trend comparison and elapsed day counts.
 */
export function resolveAnalyticsDateRange(
  preset: AnalyticsPeriodPreset,
  referenceDateKey = formatLocalDateKey(new Date()),
  customStartDate?: string,
  customEndDate?: string,
): ResolvedDateRange {
  const safeRefKey = isValidDateKey(referenceDateKey)
    ? referenceDateKey
    : formatLocalDateKey(new Date());
  const refDate = parseLocalDateKey(safeRefKey);

  let startDate = safeRefKey;
  let endDate = safeRefKey;
  let previousStartDate = addDaysToDateKey(safeRefKey, -1);
  let previousEndDate = addDaysToDateKey(safeRefKey, -1);
  let isValid = true;
  let validationError: ResolvedDateRange['validationError'];

  switch (preset) {
    case 'today': {
      startDate = safeRefKey;
      endDate = safeRefKey;
      previousStartDate = addDaysToDateKey(safeRefKey, -1);
      previousEndDate = addDaysToDateKey(safeRefKey, -1);
      break;
    }
    case 'yesterday': {
      const yesterdayKey = addDaysToDateKey(safeRefKey, -1);
      const twoDaysAgoKey = addDaysToDateKey(safeRefKey, -2);
      startDate = yesterdayKey;
      endDate = yesterdayKey;
      previousStartDate = twoDaysAgoKey;
      previousEndDate = twoDaysAgoKey;
      break;
    }
    case 'last_7_days': {
      startDate = addDaysToDateKey(safeRefKey, -6);
      endDate = safeRefKey;
      previousStartDate = addDaysToDateKey(safeRefKey, -13);
      previousEndDate = addDaysToDateKey(safeRefKey, -7);
      break;
    }
    case 'last_30_days': {
      startDate = addDaysToDateKey(safeRefKey, -29);
      endDate = safeRefKey;
      previousStartDate = addDaysToDateKey(safeRefKey, -59);
      previousEndDate = addDaysToDateKey(safeRefKey, -30);
      break;
    }
    case 'this_week': {
      const { weekStartDate, weekEndDate } = getIsoWeekBounds(safeRefKey);
      startDate = weekStartDate;
      endDate = weekEndDate;
      previousStartDate = addDaysToDateKey(weekStartDate, -7);
      previousEndDate = addDaysToDateKey(weekEndDate, -7);
      break;
    }
    case 'last_week': {
      const { weekStartDate, weekEndDate } = getIsoWeekBounds(safeRefKey);
      startDate = addDaysToDateKey(weekStartDate, -7);
      endDate = addDaysToDateKey(weekEndDate, -7);
      previousStartDate = addDaysToDateKey(weekStartDate, -14);
      previousEndDate = addDaysToDateKey(weekEndDate, -14);
      break;
    }
    case 'this_month': {
      const bounds = getMonthBounds(safeRefKey);
      startDate = bounds.startDate;
      endDate = bounds.endDate;
      previousStartDate = bounds.previousStartDate;
      previousEndDate = bounds.previousEndDate;
      break;
    }
    case 'last_month': {
      const currentBounds = getMonthBounds(safeRefKey);
      const lastMonthBounds = getMonthBounds(currentBounds.previousMonthKey);
      startDate = lastMonthBounds.startDate;
      endDate = lastMonthBounds.endDate;
      previousStartDate = lastMonthBounds.previousStartDate;
      previousEndDate = lastMonthBounds.previousEndDate;
      break;
    }
    case 'all_time': {
      // 365 days back from reference date for all time view
      startDate = addDaysToDateKey(safeRefKey, -364);
      endDate = safeRefKey;
      previousStartDate = addDaysToDateKey(safeRefKey, -729);
      previousEndDate = addDaysToDateKey(safeRefKey, -365);
      break;
    }
    case 'custom': {
      const trimmedStart = customStartDate?.trim() ?? '';
      const trimmedEnd = customEndDate?.trim() ?? '';
      if (!trimmedStart || !trimmedEnd) {
        isValid = false;
        validationError = 'empty_dates';
        startDate = addDaysToDateKey(safeRefKey, -6);
        endDate = safeRefKey;
      } else if (!isValidDateKey(trimmedStart) || !isValidDateKey(trimmedEnd)) {
        isValid = false;
        validationError = 'invalid_format';
        startDate = addDaysToDateKey(safeRefKey, -6);
        endDate = safeRefKey;
      } else if (trimmedStart > trimmedEnd) {
        isValid = false;
        validationError = 'start_after_end';
        startDate = trimmedEnd;
        endDate = trimmedEnd;
      } else {
        startDate = trimmedStart;
        endDate = trimmedEnd;
      }
      const spanDays = Math.max(
        1,
        differenceInCalendarDays(
          parseLocalDateKey(endDate),
          parseLocalDateKey(startDate),
        ) + 1,
      );
      previousEndDate = addDaysToDateKey(startDate, -1);
      previousStartDate = addDaysToDateKey(startDate, -spanDays);
      break;
    }
  }

  const startObj = parseLocalDateKey(startDate);
  const endObj = parseLocalDateKey(endDate);
  const totalCalendarDays = Math.max(
    1,
    differenceInCalendarDays(endObj, startObj) + 1,
  );

  // Elapsed days in [startDate, endDate] up to referenceDateKey (future dates do not inflate denominator)
  let elapsedCalendarDays = totalCalendarDays;
  if (startDate > safeRefKey) {
    elapsedCalendarDays = 1;
  } else if (endDate > safeRefKey) {
    elapsedCalendarDays = Math.max(
      1,
      differenceInCalendarDays(refDate, startObj) + 1,
    );
  }

  return {
    preset,
    startDate,
    endDate,
    referenceDate: safeRefKey,
    totalCalendarDays,
    elapsedCalendarDays,
    previousStartDate,
    previousEndDate,
    isValid,
    validationError,
  };
}

/**
 * Classifies a local hour (0..23) into ZUSTUDY's 5 study periods.
 */
export function classifyStudyPeriodByHour(hour: number): StudyPeriodKey {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  if (normalized >= 4 && normalized < 8) return 'early_morning';
  if (normalized >= 8 && normalized < 12) return 'morning';
  if (normalized >= 12 && normalized < 17) return 'afternoon';
  if (normalized >= 17 && normalized < 21) return 'evening';
  return 'night';
}

/**
 * Computes safe period-over-period comparison without division by zero
 * or misleading percentages when the previous period had 0 minutes.
 */
export function computePeriodComparison(
  currentMinutes: number,
  previousMinutes: number,
): PeriodComparisonSummary {
  const curr = Math.max(0, Math.round(currentMinutes));
  const prev = Math.max(0, Math.round(previousMinutes));
  const deltaMinutes = curr - prev;

  if (curr === 0 && prev === 0) {
    return {
      currentMinutes: 0,
      previousMinutes: 0,
      deltaMinutes: 0,
      percentageChange: null,
      direction: 'no_activity',
    };
  }

  if (prev === 0 && curr > 0) {
    return {
      currentMinutes: curr,
      previousMinutes: 0,
      deltaMinutes: curr,
      percentageChange: null, // Never divide by zero or invent a fake percentage
      direction: 'new_activity',
    };
  }

  const percentageChange = Math.round(((curr - prev) / prev) * 100);
  const direction =
    deltaMinutes > 0 ? 'up' : deltaMinutes < 0 ? 'down' : 'same';

  return {
    currentMinutes: curr,
    previousMinutes: prev,
    deltaMinutes,
    percentageChange,
    direction,
  };
}

export { addDaysToDateKey, formatLocalDateKey, getIsoDayOfWeek, parseLocalDateKey };
