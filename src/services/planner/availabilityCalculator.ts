import { resolveAuthoritativeStudyTargets } from '@/services/student/canonicalStudentService';
import { getActiveCommitmentsForDate } from '@/services/timetable/conflictDetector';
import {
  addDaysToDateKey,
  expandBlocksForDateRange,
  getIsoDayOfWeek,
  minutesToTime,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import type {
  AvailableTimeSlot,
  DailyAvailabilitySummary,
  ExpandedTimetableOccurrence,
  StudentOnboardingProfile,
  StudyPeriodKey,
  TimetableSessionBlock,
} from '@/types/domain';

export interface TimeInterval {
  start: number; // minutes from 00:00 (0..1440)
  end: number; // minutes from 00:00 (0..1440)
}

export const STUDY_PERIOD_BOUNDARIES: Array<{
  key: StudyPeriodKey;
  start: number;
  end: number;
}> = [
  { key: 'night', start: 0, end: 4 * 60 },
  { key: 'early_morning', start: 4 * 60, end: 7 * 60 },
  { key: 'morning', start: 7 * 60, end: 12 * 60 },
  { key: 'afternoon', start: 12 * 60, end: 17 * 60 },
  { key: 'evening', start: 17 * 60, end: 21 * 60 },
  { key: 'night', start: 21 * 60, end: 24 * 60 },
];

export function subtractIntervalFromList(
  intervals: TimeInterval[],
  blockStart: number,
  blockEnd: number,
): TimeInterval[] {
  const start = Math.max(0, blockStart);
  const end = Math.min(1440, blockEnd);
  if (end <= start) {
    return intervals;
  }

  const next: TimeInterval[] = [];
  for (const current of intervals) {
    if (end <= current.start || start >= current.end) {
      next.push(current);
      continue;
    }
    if (start > current.start) {
      next.push({ start: current.start, end: start });
    }
    if (end < current.end) {
      next.push({ start: end, end: current.end });
    }
  }
  return next;
}

export function getAwakeIntervalsForProfile(
  profile: StudentOnboardingProfile,
): TimeInterval[] {
  const wakeTime = profile.availability?.wakeUpTime || '06:30';
  const sleepTime = profile.availability?.sleepTime || '22:30';
  const wakeMin = timeToMinutes(wakeTime);
  const sleepMin = timeToMinutes(sleepTime);

  if (sleepMin > wakeMin) {
    return [{ start: wakeMin, end: sleepMin }];
  }
  if (sleepMin < wakeMin) {
    // Overnight schedule (e.g., wake 07:00, sleep 01:00)
    const intervals: TimeInterval[] = [];
    if (sleepMin > 0) {
      intervals.push({ start: 0, end: sleepMin });
    }
    if (wakeMin < 1440) {
      intervals.push({ start: wakeMin, end: 1440 });
    }
    return intervals;
  }
  return [{ start: 6 * 60, end: 22 * 60 + 30 }];
}

export function isReplacableGeneratedOccurrence(
  occ: ExpandedTimetableOccurrence,
  todayKey: string,
  replaceExistingGenerated: boolean,
  protectManualSessions: boolean,
): boolean {
  if (!replaceExistingGenerated) return false;
  if (occ.date < todayKey) return false; // Never replace historical sessions
  if (occ.status === 'completed' || occ.status === 'skipped') return false;
  if (occ.isLocked) return false;
  if (occ.isRecurring) return false; // Never overwrite recurring series silently
  if (occ.generationSource === 'recovered') return false;

  const isGenerated = occ.generationSource === 'generated';
  if (isGenerated) {
    return true;
  }

  if (!protectManualSessions && occ.generationSource === 'manual') {
    return true;
  }

  return false;
}

export interface AvailabilityCalculationOptions {
  todayKey?: string;
  preferredPeriods?: StudyPeriodKey[];
  minimumGapMinutes?: number;
  minSlotMinutes?: number;
  replaceExistingGenerated?: boolean;
  protectManualSessions?: boolean;
  ignoreUnavailableDayFlag?: boolean;
  dailyTargetMinutesOverride?: number;
}

export function calculateDailyAvailability(
  dateKey: string,
  profile: StudentOnboardingProfile,
  dayOccurrences: ExpandedTimetableOccurrence[],
  options: AvailabilityCalculationOptions = {},
): DailyAvailabilitySummary {
  const isoDay = getIsoDayOfWeek(dateKey);
  const availableDays = profile.availability?.availableDays ?? [1, 2, 3, 4, 5, 6, 7];
  const isAvailableDay =
    Boolean(options.ignoreUnavailableDayFlag) ||
    availableDays.length === 0 ||
    availableDays.includes(isoDay);

  const preferredPeriods =
    options.preferredPeriods ?? profile.availability?.preferredPeriods ?? [];
  const preferredSet = new Set<StudyPeriodKey>(preferredPeriods);
  const minimumGap = Math.max(0, options.minimumGapMinutes ?? 10);
  const minSlotMinutes = Math.max(15, options.minSlotMinutes ?? 15);
  const todayKey = options.todayKey ?? dateKey;
  const replaceExistingGenerated = options.replaceExistingGenerated ?? true;
  const protectManualSessions = options.protectManualSessions ?? true;

  const dailyTargetMinutes = resolveAuthoritativeStudyTargets({
    profile,
    explicitDailyOverride: options.dailyTargetMinutesOverride,
  }).dailyTargetMinutes;

  const awakeIntervals = getAwakeIntervalsForProfile(profile);
  const wakeWindowMinutes = awakeIntervals.reduce(
    (sum, iv) => sum + Math.max(0, iv.end - iv.start),
    0,
  );

  // Compute fixed commitment intervals for this weekday
  const activeCommitments = getActiveCommitmentsForDate(dateKey, profile);
  let fixedCommitmentMinutes = 0;
  let workingIntervals = isAvailableDay ? [...awakeIntervals] : [];

  for (const comm of activeCommitments) {
    const cStart = timeToMinutes(comm.startTime);
    const cEnd = timeToMinutes(comm.endTime);

    if (comm.crossesMidnight || cEnd <= cStart) {
      fixedCommitmentMinutes += 1440 - cStart + cEnd;
      workingIntervals = subtractIntervalFromList(
        workingIntervals,
        cStart - minimumGap,
        1440,
      );
      workingIntervals = subtractIntervalFromList(
        workingIntervals,
        0,
        cEnd + minimumGap,
      );
    } else {
      fixedCommitmentMinutes += cEnd - cStart;
      workingIntervals = subtractIntervalFromList(
        workingIntervals,
        cStart - minimumGap,
        cEnd + minimumGap,
      );
    }
  }

  let protectedSessionMinutes = 0;
  let replaceableGeneratedMinutes = 0;

  for (const occ of dayOccurrences) {
    if (occ.date !== dateKey) continue;
    if (occ.status === 'skipped') continue;

    if (
      isReplacableGeneratedOccurrence(
        occ,
        todayKey,
        replaceExistingGenerated,
        protectManualSessions,
      )
    ) {
      replaceableGeneratedMinutes += occ.plannedMinutes;
      continue;
    }

    protectedSessionMinutes += occ.plannedMinutes;
    const oStart = timeToMinutes(occ.startTime);
    const oEnd = timeToMinutes(occ.endTime);
    workingIntervals = subtractIntervalFromList(
      workingIntervals,
      oStart - minimumGap,
      oEnd + minimumGap,
    );
  }

  // Split remaining working intervals by STUDY_PERIOD_BOUNDARIES so preferred periods are cleanly tagged
  const rawSlots: AvailableTimeSlot[] = [];

  for (const interval of workingIntervals) {
    for (const boundary of STUDY_PERIOD_BOUNDARIES) {
      const segStartRaw = Math.max(interval.start, boundary.start);
      const segEndRaw = Math.min(interval.end, boundary.end);
      // Snap start up to 5-min boundary and end down to 5-min boundary
      const segStart = Math.ceil(segStartRaw / 5) * 5;
      const segEnd = Math.floor(segEndRaw / 5) * 5;
      const duration = segEnd - segStart;

      if (duration >= minSlotMinutes) {
        const isPreferred =
          preferredSet.size === 0 ? true : preferredSet.has(boundary.key);
        rawSlots.push({
          date: dateKey,
          startMinutes: segStart,
          endMinutes: segEnd,
          startTime: minutesToTime(segStart),
          endTime: minutesToTime(segEnd),
          durationMinutes: duration,
          isPreferredPeriod: isPreferred,
          periodKey: boundary.key,
        });
      }
    }
  }

  // Sort slots so preferred periods come first (chronologically within preferred, then non-preferred chronologically)
  const freeSlots = [...rawSlots].sort((a, b) => {
    if (a.isPreferredPeriod !== b.isPreferredPeriod) {
      return a.isPreferredPeriod ? -1 : 1;
    }
    return a.startMinutes - b.startMinutes;
  });

  const freeStudyMinutes = freeSlots.reduce((sum, s) => sum + s.durationMinutes, 0);

  return {
    date: dateKey,
    isoDay,
    isAvailableDay,
    wakeWindowMinutes,
    fixedCommitmentMinutes,
    protectedSessionMinutes,
    replaceableGeneratedMinutes,
    freeStudyMinutes,
    dailyTargetMinutes: isAvailableDay ? dailyTargetMinutes : 0,
    freeSlots,
  };
}

export function listDateKeysInRange(
  startDateKey: string,
  endDateKey: string,
  maxDays = 60,
): string[] {
  if (endDateKey < startDateKey) {
    return [startDateKey];
  }
  const dates: string[] = [];
  let cursor = startDateKey;
  let guard = 0;
  while (cursor <= endDateKey && guard < maxDays) {
    dates.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
    guard += 1;
  }
  return dates;
}

export function calculateRangeAvailability(
  startDateKey: string,
  endDateKey: string,
  profile: StudentOnboardingProfile,
  masterBlocks: TimetableSessionBlock[],
  options: AvailabilityCalculationOptions = {},
): DailyAvailabilitySummary[] {
  const expanded = expandBlocksForDateRange(masterBlocks, startDateKey, endDateKey);
  const dateKeys = listDateKeysInRange(startDateKey, endDateKey);

  return dateKeys.map((dateKey) => {
    const dayOccs = expanded.filter((o) => o.date === dateKey);
    return calculateDailyAvailability(dateKey, profile, dayOccs, options);
  });
}
