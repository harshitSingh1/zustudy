import { resolveAuthoritativeStudyTargets } from '@/services/student/canonicalStudentService';
import {
  calculateDurationMinutes,
  getIsoDayOfWeek,
  minutesToTime,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';

export { calculateDurationMinutes, minutesToTime, timeToMinutes };

import type {
  Commitment,
  ExpandedTimetableOccurrence,
  ScheduleConflictItem,
  StudentOnboardingProfile,
  StudyPeriodKey,
} from '@/types/domain';

const PREFERRED_PERIOD_WINDOWS: Record<StudyPeriodKey, Array<[number, number]>> = {
  early_morning: [[4 * 60, 7 * 60]], // 04:00 - 07:00
  morning: [[7 * 60, 12 * 60]], // 07:00 - 12:00
  afternoon: [[12 * 60, 17 * 60]], // 12:00 - 17:00
  evening: [[17 * 60, 21 * 60]], // 17:00 - 21:00
  night: [
    [21 * 60, 24 * 60],
    [0, 4 * 60],
  ], // 21:00 - 04:00
};

export interface CandidateScheduleSlot {
  id?: string;
  masterBlockId?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  title?: string;
}

export function getIntervalOverlapMinutes(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): number {
  if (startA >= endB || endA <= startB) {
    return 0;
  }
  return Math.max(0, Math.min(endA, endB) - Math.max(startA, startB));
}

export function getActiveCommitmentsForDate(
  dateKey: string,
  profile: StudentOnboardingProfile,
): Commitment[] {
  const isoDay = getIsoDayOfWeek(dateKey);
  const fixed = profile.availability?.fixedCommitments ?? [];
  const coaching = profile.education?.coachingSchedule ?? [];
  const all = [...fixed, ...coaching];

  // Deduplicate by id in case coaching schedule was also copied into fixedCommitments
  const seen = new Set<string>();
  const active: Commitment[] = [];

  for (const c of all) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    if (c.days.includes(isoDay)) {
      active.push(c);
    }
  }

  return active;
}

/**
 * Detects hard conflicts and soft availability warnings for a candidate study session
 * on a given date against existing occurrences and onboarding availability.
 */
export function detectSessionConflicts(
  candidate: CandidateScheduleSlot,
  existingOccurrencesOnDate: ExpandedTimetableOccurrence[],
  profile: StudentOnboardingProfile,
): ScheduleConflictItem[] {
  const conflicts: ScheduleConflictItem[] = [];
  const startMin = timeToMinutes(candidate.startTime);
  const endMin = timeToMinutes(candidate.endTime);
  const candidateDuration = Math.max(0, endMin - startMin);

  if (candidateDuration <= 0) {
    return conflicts;
  }

  // 1. Hard conflict: overlapping scheduled study sessions on the same date
  for (const other of existingOccurrencesOnDate) {
    if (other.date !== candidate.date) continue;
    if (other.status === 'skipped') continue;

    // Ignore self when editing an existing session or occurrence
    if (candidate.id && other.id === candidate.id) continue;
    if (
      candidate.masterBlockId &&
      other.masterBlockId === candidate.masterBlockId &&
      other.date === candidate.date
    ) {
      continue;
    }

    const otherStart = timeToMinutes(other.startTime);
    const otherEnd = timeToMinutes(other.endTime);
    const overlap = getIntervalOverlapMinutes(startMin, endMin, otherStart, otherEnd);

    if (overlap > 0) {
      conflicts.push({
        id: `session_overlap_${other.id}`,
        severity: 'hard',
        kind: 'session_overlap',
        conflictingId: other.id,
        conflictingTitle: other.title || other.subjectName,
        timeRangeLabel: `${other.startTime} – ${other.endTime}`,
        overlapMinutes: overlap,
      });
    }
  }

  // 2. Hard conflict: overlapping fixed commitments or coaching schedule from onboarding
  const activeCommitments = getActiveCommitmentsForDate(candidate.date, profile);
  for (const commitment of activeCommitments) {
    const commStart = timeToMinutes(commitment.startTime);
    const commEnd = timeToMinutes(commitment.endTime);

    let overlap = 0;
    if (commitment.crossesMidnight || commEnd <= commStart) {
      overlap =
        getIntervalOverlapMinutes(startMin, endMin, commStart, 1440) +
        getIntervalOverlapMinutes(startMin, endMin, 0, commEnd);
    } else {
      overlap = getIntervalOverlapMinutes(startMin, endMin, commStart, commEnd);
    }

    if (overlap > 0) {
      conflicts.push({
        id: `fixed_commitment_${commitment.id}`,
        severity: 'hard',
        kind: 'fixed_commitment',
        conflictingId: commitment.id,
        conflictingTitle: commitment.title,
        timeRangeLabel: `${commitment.startTime} – ${commitment.endTime}`,
        overlapMinutes: overlap,
      });
    }
  }

  // 3. Soft warning: day is not marked as an available study day in onboarding
  const isoDay = getIsoDayOfWeek(candidate.date);
  const availableDays = profile.availability?.availableDays ?? [];
  if (availableDays.length > 0 && !availableDays.includes(isoDay)) {
    conflicts.push({
      id: `unavailable_day_${candidate.date}`,
      severity: 'soft',
      kind: 'unavailable_day',
    });
  }

  // 4. Soft warning: outside wake-up / sleep hours
  const wakeTime = profile.availability?.wakeUpTime;
  const sleepTime = profile.availability?.sleepTime;
  let flaggedWakeSleep = false;

  if (wakeTime && sleepTime) {
    const wakeMin = timeToMinutes(wakeTime);
    const sleepMin = timeToMinutes(sleepTime);

    if (sleepMin > wakeMin) {
      // Normal daytime wake window, e.g. 06:30 to 23:00
      if (startMin < wakeMin || endMin > sleepMin) {
        flaggedWakeSleep = true;
      }
    } else if (sleepMin < wakeMin) {
      // Late-night sleep window crossing midnight, e.g. wake 07:00, sleep 01:00
      // Sleeping interval is [sleepMin, wakeMin)
      const sleepOverlap = getIntervalOverlapMinutes(startMin, endMin, sleepMin, wakeMin);
      if (sleepOverlap > 0) {
        flaggedWakeSleep = true;
      }
    }

    if (flaggedWakeSleep) {
      conflicts.push({
        id: `outside_wake_sleep_${candidate.date}`,
        severity: 'soft',
        kind: 'outside_wake_sleep',
        timeRangeLabel: `${wakeTime} – ${sleepTime}`,
      });
    }
  }

  // 5. Soft warning: outside preferred study periods (if not already outside wake/sleep)
  const preferredPeriods = profile.availability?.preferredPeriods ?? [];
  if (!flaggedWakeSleep && preferredPeriods.length > 0) {
    let overlapsAnyPreferred = false;
    for (const periodKey of preferredPeriods) {
      const windows = PREFERRED_PERIOD_WINDOWS[periodKey] ?? [];
      for (const [winStart, winEnd] of windows) {
        if (getIntervalOverlapMinutes(startMin, endMin, winStart, winEnd) > 0) {
          overlapsAnyPreferred = true;
          break;
        }
      }
      if (overlapsAnyPreferred) break;
    }

    if (!overlapsAnyPreferred) {
      conflicts.push({
        id: `outside_preferred_period_${candidate.date}`,
        severity: 'soft',
        kind: 'outside_preferred_period',
      });
    }
  }

  // 6. Soft warning: exceeds daily study target
  const dailyTargetMinutes = resolveAuthoritativeStudyTargets({
    profile,
  }).dailyTargetMinutes;

  if (dailyTargetMinutes > 0) {
    const otherPlannedMinutes = existingOccurrencesOnDate
      .filter((other) => {
        if (other.date !== candidate.date) return false;
        if (other.status === 'skipped') return false;
        if (candidate.id && other.id === candidate.id) return false;
        if (
          candidate.masterBlockId &&
          other.masterBlockId === candidate.masterBlockId &&
          other.date === candidate.date
        ) {
          return false;
        }
        return true;
      })
      .reduce((acc, item) => acc + item.plannedMinutes, 0);

    const proposedTotal = otherPlannedMinutes + candidateDuration;
    if (proposedTotal > dailyTargetMinutes) {
      conflicts.push({
        id: `exceeds_daily_target_${candidate.date}`,
        severity: 'soft',
        kind: 'exceeds_daily_target',
        excessMinutes: proposedTotal - dailyTargetMinutes,
      });
    }
  }

  return conflicts;
}

/**
 * Assigns side-by-side visual column indices (`columnIndex` and `totalColumns`)
 * for a single day's occurrences so overlapping sessions never hide each other.
 */
export function assignOverlapColumns(
  dayOccurrences: ExpandedTimetableOccurrence[],
): ExpandedTimetableOccurrence[] {
  if (dayOccurrences.length === 0) {
    return [];
  }

  const sorted = [...dayOccurrences].sort((a, b) => {
    const startDiff = timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    if (startDiff !== 0) return startDiff;
    const durDiff = b.plannedMinutes - a.plannedMinutes;
    if (durDiff !== 0) return durDiff;
    return a.id.localeCompare(b.id);
  });

  // Group into connected overlap clusters
  const clusters: ExpandedTimetableOccurrence[][] = [];
  let currentCluster: ExpandedTimetableOccurrence[] = [];
  let clusterMaxEnd = -1;

  for (const item of sorted) {
    const startMin = timeToMinutes(item.startTime);
    const endMin = Math.max(startMin + 15, timeToMinutes(item.endTime));

    if (currentCluster.length === 0 || startMin < clusterMaxEnd) {
      currentCluster.push(item);
      clusterMaxEnd = Math.max(clusterMaxEnd, endMin);
    } else {
      clusters.push(currentCluster);
      currentCluster = [item];
      clusterMaxEnd = endMin;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const positioned: ExpandedTimetableOccurrence[] = [];

  for (const cluster of clusters) {
    const columnEndTimes: number[] = [];
    const assignedCols: number[] = [];

    for (const item of cluster) {
      const startMin = timeToMinutes(item.startTime);
      const endMin = Math.max(startMin + 15, timeToMinutes(item.endTime));

      let placedCol = -1;
      for (let col = 0; col < columnEndTimes.length; col += 1) {
        if (columnEndTimes[col] <= startMin) {
          placedCol = col;
          columnEndTimes[col] = endMin;
          break;
        }
      }

      if (placedCol === -1) {
        placedCol = columnEndTimes.length;
        columnEndTimes.push(endMin);
      }

      assignedCols.push(placedCol);
    }

    const totalColumns = Math.max(1, columnEndTimes.length);
    cluster.forEach((item, idx) => {
      positioned.push({
        ...item,
        columnIndex: assignedCols[idx],
        totalColumns,
      });
    });
  }

  return positioned;
}

/**
 * Computes the visible hour range `[startHour, endHour]` for Daily and Weekly grids.
 * Defaults to student's wake/sleep window (e.g. 06:00–23:00), automatically expanding
 * if any scheduled session or commitment falls outside that window, or returning `[0, 24]`
 * when `showFullDayHours` is enabled.
 */
export function computeVisibleHourRange(
  profile: StudentOnboardingProfile,
  occurrences: ExpandedTimetableOccurrence[],
  showFullDayHours: boolean,
): { startHour: number; endHour: number } {
  if (showFullDayHours) {
    return { startHour: 0, endHour: 24 };
  }

  const wakeMin = profile.availability?.wakeUpTime
    ? timeToMinutes(profile.availability.wakeUpTime)
    : 6 * 60;
  const sleepMin = profile.availability?.sleepTime
    ? timeToMinutes(profile.availability.sleepTime)
    : 23 * 60;

  let minHour = Math.max(0, Math.floor(wakeMin / 60) - 1);
  let maxHour =
    sleepMin > wakeMin ? Math.min(24, Math.ceil(sleepMin / 60) + 1) : 24;

  for (const occ of occurrences) {
    const sHour = Math.floor(timeToMinutes(occ.startTime) / 60);
    const eHour = Math.ceil(
      (timeToMinutes(occ.startTime) +
        Math.max(15, calculateDurationMinutes(occ.startTime, occ.endTime))) /
        60,
    );
    if (sHour < minHour) minHour = Math.max(0, sHour);
    if (eHour > maxHour) maxHour = Math.min(24, eHour);
  }

  for (const comm of profile.availability?.fixedCommitments ?? []) {
    const sHour = Math.floor(timeToMinutes(comm.startTime) / 60);
    const eHour = Math.ceil(timeToMinutes(comm.endTime) / 60);
    if (sHour < minHour) minHour = Math.max(0, sHour);
    if (eHour > maxHour && eHour <= 24) maxHour = Math.min(24, eHour);
  }

  if (maxHour - minHour < 8) {
    maxHour = Math.min(24, minHour + 12);
  }

  return { startHour: minHour, endHour: maxHour };
}

export const detectCandidateConflicts = detectSessionConflicts;

export function getFixedCommitmentsForDate(
  profile: StudentOnboardingProfile,
  dateKey: string,
): Commitment[] {
  return getActiveCommitmentsForDate(dateKey, profile);
}

/**
 * Adds `durationMinutes` to an `HH:mm` start time, clamping safely at `23:59`.
 */
export function addMinutesToTimeString(startTime: string, durationMinutes: number): string {
  const startMin = timeToMinutes(startTime);
  const endMin = Math.min(23 * 60 + 59, Math.max(startMin + 15, startMin + durationMinutes));
  return minutesToTime(endMin);
}

/**
 * Suggests the next sensible non-overlapping start time on `dateKey` for a new study session.
 * Defaults to `09:00` when free, or finds the next clean slot after existing sessions/commitments.
 */
export function suggestNextAvailableStartTime(
  dateKey: string,
  existingOccurrencesOnDate: ExpandedTimetableOccurrence[],
  profile?: StudentOnboardingProfile,
  durationMinutes = 60,
): string {
  const daySessions = existingOccurrencesOnDate.filter(
    (occ) => occ.date === dateKey && occ.status !== 'skipped',
  );
  const commitments = profile ? getActiveCommitmentsForDate(dateKey, profile) : [];

  const isRangeFree = (candidateStartMin: number): boolean => {
    const candidateEndMin = candidateStartMin + durationMinutes;
    if (candidateEndMin > 23 * 60 + 45) return false;

    for (const occ of daySessions) {
      const occStart = timeToMinutes(occ.startTime);
      const occEnd = Math.max(occStart + 15, timeToMinutes(occ.endTime)) + (occ.breakMinutes || 0);
      if (getIntervalOverlapMinutes(candidateStartMin, candidateEndMin, occStart, occEnd) > 0) {
        return false;
      }
    }

    for (const comm of commitments) {
      const commStart = timeToMinutes(comm.startTime);
      const commEnd = timeToMinutes(comm.endTime);
      if (
        commEnd > commStart &&
        getIntervalOverlapMinutes(candidateStartMin, candidateEndMin, commStart, commEnd) > 0
      ) {
        return false;
      }
    }

    return true;
  };

  // Prefer 09:00 first if free
  const nineAm = 9 * 60;
  if (isRangeFree(nineAm)) {
    return '09:00';
  }

  // Otherwise check right after the latest session or scan 15-min slots from 09:00 onward
  for (let slot = nineAm; slot <= 22 * 60; slot += 15) {
    if (isRangeFree(slot)) {
      return minutesToTime(slot);
    }
  }

  // Fallback to early morning slots if daytime is full
  for (let slot = 6 * 60; slot < nineAm; slot += 30) {
    if (isRangeFree(slot)) {
      return minutesToTime(slot);
    }
  }

  return '09:00';
}

