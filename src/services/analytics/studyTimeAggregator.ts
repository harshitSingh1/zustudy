import {
  classifyStudyPeriodByHour,
  enumerateDateRange,
  formatLocalDateKey,
  getIsoDayOfWeek,
  isValidDateKey,
} from '@/services/analytics/dateRangeUtils';
import { computeAuthoritativeStreakAndConsistency } from '@/services/consistency/streakEngine';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  GoalRecord,
  HeatmapDayCell,
  NormalizedStudySlice,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudyPeriodDistributionItem,
  StudyPeriodKey,
  WeekdayProductivityItem,
} from '@/types/domain';


const ALL_STUDY_PERIODS: StudyPeriodKey[] = [
  'early_morning',
  'morning',
  'afternoon',
  'evening',
  'night',
];

/**
 * Splits a recorded study session across local midnight boundaries if it is a timer
 * session whose `[startedAt, endedAt]` timestamps cross local midnight.
 *
 * Manual logs with an explicit `localDate` remain anchored to their `localDate`.
 */
export function splitSessionAcrossLocalMidnight(
  session: RecordedStudySession,
): NormalizedStudySlice[] {
  const safeActiveMs = Math.max(0, Math.round(session.activeMs || 0));
  const safePausedMs = Math.max(0, Math.round(session.pausedMs || 0));
  const safeBreakMs = Math.max(0, Math.round(session.breakMs || 0));

  const startMs = Date.parse(session.startedAt);
  const endMs = Date.parse(session.endedAt);
  const hasValidTimestamps =
    Number.isFinite(startMs) &&
    Number.isFinite(endMs) &&
    endMs >= startMs;

  const fallbackLocalDate = isValidDateKey(session.localDate)
    ? session.localDate
    : hasValidTimestamps
      ? formatLocalDateKey(new Date(startMs))
      : formatLocalDateKey(new Date());

  const startHourLocal = hasValidTimestamps
    ? new Date(startMs).getHours()
    : 9;

  // If timestamps are missing, invalid, or manual log for a specific localDate, do not split
  if (!hasValidTimestamps || endMs === startMs) {
    return [
      {
        sliceId: `${session.id}__slice_0`,
        sessionId: session.id,
        isPrimarySlice: true,
        localDate: fallbackLocalDate,
        subjectId: session.subjectId,
        subjectName: session.subjectName ?? session.subjectId,
        topicId: session.topicId,
        topicTitle: session.topicTitle,
        timetableBlockId: session.timetableBlockId,
        sessionTitle:
          session.sessionTitle ?? session.topicTitle ?? session.subjectName ?? 'Study Session',
        sessionType: session.sessionType ?? 'study',
        timerMode: session.timerMode,
        recordingMethod: session.recordingMethod,
        status: session.status,
        activeMs: safeActiveMs,
        pausedMs: safePausedMs,
        breakMs: safeBreakMs,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        startHourLocal,
        studyPeriod: classifyStudyPeriodByHour(startHourLocal),
        notes: session.notes,
      },
    ];
  }

  const startDateObj = new Date(startMs);
  const endDateObj = new Date(endMs);
  const startKey = formatLocalDateKey(startDateObj);
  const endKey = formatLocalDateKey(endDateObj);

  // Only split if the session actually crossed local midnight, spanned <= 48h,
  // and its localDate matches startKey (or wasn't manually overridden to a different historical date)
  const shouldSplitAcrossMidnight =
    startKey < endKey &&
    endMs - startMs <= 48 * 3_600_000 &&
    (session.recordingMethod === 'timer' || session.localDate === startKey);

  if (!shouldSplitAcrossMidnight) {
    return [
      {
        sliceId: `${session.id}__slice_0`,
        sessionId: session.id,
        isPrimarySlice: true,
        localDate: fallbackLocalDate,
        subjectId: session.subjectId,
        subjectName: session.subjectName ?? session.subjectId,
        topicId: session.topicId,
        topicTitle: session.topicTitle,
        timetableBlockId: session.timetableBlockId,
        sessionTitle:
          session.sessionTitle ?? session.topicTitle ?? session.subjectName ?? 'Study Session',
        sessionType: session.sessionType ?? 'study',
        timerMode: session.timerMode,
        recordingMethod: session.recordingMethod,
        status: session.status,
        activeMs: safeActiveMs,
        pausedMs: safePausedMs,
        breakMs: safeBreakMs,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        startHourLocal,
        studyPeriod: classifyStudyPeriodByHour(startHourLocal),
        notes: session.notes,
      },
    ];
  }

  // Split proportionally across each local calendar day overlapped by [startMs, endMs]
  const totalWallMs = endMs - startMs;
  const rawSegments: Array<{
    dateKey: string;
    segStartMs: number;
    segEndMs: number;
    wallMs: number;
  }> = [];

  let cursorMs = startMs;
  let guard = 0;
  while (cursorMs < endMs && guard < 4) {
    const cursorDate = new Date(cursorMs);
    const nextMidnight = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate() + 1,
      0,
      0,
      0,
      0,
    ).getTime();
    const segEndMs = Math.min(endMs, nextMidnight);
    const wallMs = Math.max(0, segEndMs - cursorMs);
    if (wallMs > 0) {
      rawSegments.push({
        dateKey: formatLocalDateKey(cursorDate),
        segStartMs: cursorMs,
        segEndMs,
        wallMs,
      });
    }
    cursorMs = segEndMs;
    guard += 1;
  }

  if (rawSegments.length <= 1) {
    return [
      {
        sliceId: `${session.id}__slice_0`,
        sessionId: session.id,
        isPrimarySlice: true,
        localDate: fallbackLocalDate,
        subjectId: session.subjectId,
        subjectName: session.subjectName ?? session.subjectId,
        topicId: session.topicId,
        topicTitle: session.topicTitle,
        timetableBlockId: session.timetableBlockId,
        sessionTitle:
          session.sessionTitle ?? session.topicTitle ?? session.subjectName ?? 'Study Session',
        sessionType: session.sessionType ?? 'study',
        timerMode: session.timerMode,
        recordingMethod: session.recordingMethod,
        status: session.status,
        activeMs: safeActiveMs,
        pausedMs: safePausedMs,
        breakMs: safeBreakMs,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        startHourLocal,
        studyPeriod: classifyStudyPeriodByHour(startHourLocal),
        notes: session.notes,
      },
    ];
  }

  let remainingActiveMs = safeActiveMs;
  let remainingPausedMs = safePausedMs;
  let remainingBreakMs = safeBreakMs;

  const slices: NormalizedStudySlice[] = [];

  rawSegments.forEach((seg, index) => {
    const isLast = index === rawSegments.length - 1;
    const ratio = seg.wallMs / totalWallMs;

    const sliceActiveMs = isLast
      ? remainingActiveMs
      : Math.min(remainingActiveMs, Math.round(safeActiveMs * ratio));
    const slicePausedMs = isLast
      ? remainingPausedMs
      : Math.min(remainingPausedMs, Math.round(safePausedMs * ratio));
    const sliceBreakMs = isLast
      ? remainingBreakMs
      : Math.min(remainingBreakMs, Math.round(safeBreakMs * ratio));

    remainingActiveMs = Math.max(0, remainingActiveMs - sliceActiveMs);
    remainingPausedMs = Math.max(0, remainingPausedMs - slicePausedMs);
    remainingBreakMs = Math.max(0, remainingBreakMs - sliceBreakMs);

    if (sliceActiveMs <= 0) {
      return;
    }

    const segStartHour = new Date(seg.segStartMs).getHours();
    slices.push({
      sliceId: `${session.id}__slice_${index}`,
      sessionId: session.id,
      isPrimarySlice: slices.length === 0,
      localDate: seg.dateKey,
      subjectId: session.subjectId,
      subjectName: session.subjectName ?? session.subjectId,
      topicId: session.topicId,
      topicTitle: session.topicTitle,
      timetableBlockId: session.timetableBlockId,
      sessionTitle:
        session.sessionTitle ?? session.topicTitle ?? session.subjectName ?? 'Study Session',
      sessionType: session.sessionType ?? 'study',
      timerMode: session.timerMode,
      recordingMethod: session.recordingMethod,
      status: session.status,
      activeMs: sliceActiveMs,
      pausedMs: slicePausedMs,
      breakMs: sliceBreakMs,
      startedAt: new Date(seg.segStartMs).toISOString(),
      endedAt: new Date(seg.segEndMs).toISOString(),
      startHourLocal: segStartHour,
      studyPeriod: classifyStudyPeriodByHour(segStartHour),
      notes: session.notes,
    });
  });

  return slices;
}

/**
 * Validates, deduplicates, filters out corrupted/non-user/future sessions,
 * and splits midnight-spanning sessions into normalized daily slices.
 */
export function normalizeAndSplitSessions(
  rawSessions: RecordedStudySession[],
  maxAllowedDateKey?: string,
): NormalizedStudySlice[] {
  if (!Array.isArray(rawSessions) || rawSessions.length === 0) {
    return [];
  }

  // 1. Filter valid user sessions with positive focused activeMs
  const validSessions: RecordedStudySession[] = [];
  for (const session of rawSessions) {
    if (!session || typeof session !== 'object') continue;
    if (session.source !== 'user') continue;
    if (!session.id || !session.subjectId) continue;
    if (typeof session.activeMs !== 'number' || !Number.isFinite(session.activeMs)) {
      continue;
    }
    if (session.activeMs <= 0) continue;

    // Reject corrupted timestamps where startedAt > endedAt
    const startMs = Date.parse(session.startedAt);
    const endMs = Date.parse(session.endedAt);
    if (
      Number.isFinite(startMs) &&
      Number.isFinite(endMs) &&
      startMs > endMs
    ) {
      continue;
    }

    validSessions.push(session);
  }

  // 2. Deduplicate by ID and by identical signature
  const byId = new Map<string, RecordedStudySession>();
  for (const session of validSessions) {
    const existing = byId.get(session.id);
    if (!existing) {
      byId.set(session.id, session);
    } else {
      const existingUpdated = existing.updatedAt ?? existing.endedAt ?? '';
      const nextUpdated = session.updatedAt ?? session.endedAt ?? '';
      if (nextUpdated >= existingUpdated) {
        byId.set(session.id, session);
      }
    }
  }

  const seenSignatures = new Set<string>();
  const dedupedSessions: RecordedStudySession[] = [];
  for (const session of byId.values()) {
    const signature = [
      session.subjectId,
      session.timetableBlockId ?? '',
      session.recordingMethod,
      session.localDate,
      session.startedAt,
      Math.round(session.activeMs),
    ].join('|');
    if (seenSignatures.has(signature)) {
      continue;
    }
    seenSignatures.add(signature);
    dedupedSessions.push(session);
  }

  // 3. Split across midnight and filter out slices beyond maxAllowedDateKey (future dates)
  const slices: NormalizedStudySlice[] = [];
  for (const session of dedupedSessions) {
    const sessionSlices = splitSessionAcrossLocalMidnight(session);
    for (const slice of sessionSlices) {
      if (!isValidDateKey(slice.localDate)) continue;
      if (maxAllowedDateKey && slice.localDate > maxAllowedDateKey) {
        continue;
      }
      slices.push(slice);
    }
  }

  return slices.sort((a, b) => {
    const dateCmp = a.localDate.localeCompare(b.localDate);
    if (dateCmp !== 0) return dateCmp;
    return a.startedAt.localeCompare(b.startedAt);
  });
}

/**
 * Filters normalized study slices to `[startDate, endDate]` inclusive.
 */
export function filterSlicesForDateRange(
  slices: NormalizedStudySlice[],
  startDate: string,
  endDate: string,
): NormalizedStudySlice[] {
  return slices.filter(
    (slice) => slice.localDate >= startDate && slice.localDate <= endDate,
  );
}

/**
 * Aggregates focused study minutes from a list of slices.
 * Note: Sums exact activeMs first and rounds to integer minutes so small slices
 * on the same day/period combine accurately, while guaranteeing >= 1m when activeMs > 0.
 */
export function sumSlicesMinutes(slices: NormalizedStudySlice[]): {
  totalActualMs: number;
  totalActualMinutes: number;
  timerMinutes: number;
  manualMinutes: number;
  totalPausedMinutes: number;
  totalBreakMinutes: number;
  uniqueSessionsCount: number;
  timerSessionsCount: number;
  manualSessionsCount: number;
  completedSessionsCount: number;
  interruptedSessionsCount: number;
} {
  let timerMs = 0;
  let manualMs = 0;
  let pausedMs = 0;
  let breakMs = 0;

  const uniqueSessions = new Map<
    string,
    { recordingMethod: 'timer' | 'manual'; status: 'completed' | 'interrupted' }
  >();

  for (const slice of slices) {
    if (slice.recordingMethod === 'timer') {
      timerMs += slice.activeMs;
    } else {
      manualMs += slice.activeMs;
    }
    pausedMs += slice.pausedMs;
    breakMs += slice.breakMs;

    if (!uniqueSessions.has(slice.sessionId)) {
      uniqueSessions.set(slice.sessionId, {
        recordingMethod: slice.recordingMethod,
        status: slice.status,
      });
    }
  }

  const timerMinutes =
    timerMs > 0 ? Math.max(1, Math.round(timerMs / 60_000)) : 0;
  const manualMinutes =
    manualMs > 0 ? Math.max(1, Math.round(manualMs / 60_000)) : 0;
  const totalActualMinutes = timerMinutes + manualMinutes;
  const totalActualMs = timerMs + manualMs;

  let timerSessionsCount = 0;
  let manualSessionsCount = 0;
  let completedSessionsCount = 0;
  let interruptedSessionsCount = 0;

  for (const meta of uniqueSessions.values()) {
    if (meta.recordingMethod === 'timer') {
      timerSessionsCount += 1;
    } else {
      manualSessionsCount += 1;
    }
    if (meta.status === 'completed') {
      completedSessionsCount += 1;
    } else {
      interruptedSessionsCount += 1;
    }
  }

  return {
    totalActualMs,
    totalActualMinutes,
    timerMinutes,
    manualMinutes,
    totalPausedMinutes: Math.round(pausedMs / 60_000),
    totalBreakMinutes: Math.round(breakMs / 60_000),
    uniqueSessionsCount: uniqueSessions.size,
    timerSessionsCount,
    manualSessionsCount,
    completedSessionsCount,
    interruptedSessionsCount,
  };
}

/**
 * Computes time-of-day study distribution across ZUSTUDY's 5 study periods.
 */
export function computeStudyPeriodDistribution(
  slices: NormalizedStudySlice[],
): StudyPeriodDistributionItem[] {
  const byPeriod = new Map<
    StudyPeriodKey,
    { activeMs: number; sessionIds: Set<string> }
  >();
  for (const p of ALL_STUDY_PERIODS) {
    byPeriod.set(p, { activeMs: 0, sessionIds: new Set() });
  }

  for (const slice of slices) {
    const bucket = byPeriod.get(slice.studyPeriod);
    if (bucket) {
      bucket.activeMs += slice.activeMs;
      bucket.sessionIds.add(slice.sessionId);
    }
  }

  const items: StudyPeriodDistributionItem[] = ALL_STUDY_PERIODS.map(
    (period) => {
      const bucket = byPeriod.get(period)!;
      const minutes =
        bucket.activeMs > 0
          ? Math.max(1, Math.round(bucket.activeMs / 60_000))
          : 0;
      return {
        period,
        minutes,
        sessionsCount: bucket.sessionIds.size,
        percentage: 0,
      };
    },
  );

  const totalMinutes = items.reduce((acc, item) => acc + item.minutes, 0);
  return items.map((item) => ({
    ...item,
    percentage:
      totalMinutes > 0 ? Math.round((item.minutes / totalMinutes) * 100) : 0,
  }));
}

/**
 * Computes Monday..Sunday (1..7) productivity breakdown for a date range.
 */
export function computeWeekdayProductivity(
  startDate: string,
  endDate: string,
  referenceDate: string,
  slices: NormalizedStudySlice[],
  plannedMinutesByDate: Map<string, number>,
): WeekdayProductivityItem[] {
  const dates = enumerateDateRange(startDate, endDate);
  const byDay = new Map<
    number,
    {
      activeMs: number;
      plannedMinutes: number;
      sessionIds: Set<string>;
      elapsedOccurrences: number;
    }
  >();

  for (let d = 1; d <= 7; d += 1) {
    byDay.set(d, {
      activeMs: 0,
      plannedMinutes: 0,
      sessionIds: new Set(),
      elapsedOccurrences: 0,
    });
  }

  for (const dateKey of dates) {
    const isoDay = getIsoDayOfWeek(dateKey);
    const bucket = byDay.get(isoDay)!;
    bucket.plannedMinutes += plannedMinutesByDate.get(dateKey) ?? 0;
    if (dateKey <= referenceDate) {
      bucket.elapsedOccurrences += 1;
    }
  }

  for (const slice of slices) {
    if (slice.localDate < startDate || slice.localDate > endDate) continue;
    const isoDay = getIsoDayOfWeek(slice.localDate);
    const bucket = byDay.get(isoDay)!;
    bucket.activeMs += slice.activeMs;
    bucket.sessionIds.add(slice.sessionId);
  }

  const results: WeekdayProductivityItem[] = [];
  for (let dayOfWeek = 1; dayOfWeek <= 7; dayOfWeek += 1) {
    const bucket = byDay.get(dayOfWeek)!;
    const totalMinutes =
      bucket.activeMs > 0
        ? Math.max(1, Math.round(bucket.activeMs / 60_000))
        : 0;
    const divisor = Math.max(1, bucket.elapsedOccurrences);
    results.push({
      dayOfWeek,
      totalMinutes,
      averageMinutes: Math.round(totalMinutes / divisor),
      plannedMinutes: bucket.plannedMinutes,
      sessionsCount: bucket.sessionIds.size,
      occurrencesCount: bucket.elapsedOccurrences,
    });
  }

  return results;
}

/**
 * Classifies daily study minutes into a 5-step heatmap intensity level (0..4).
 */
export function getHeatmapIntensity(
  actualMinutes: number,
): 0 | 1 | 2 | 3 | 4 {
  if (actualMinutes <= 0) return 0;
  if (actualMinutes < 30) return 1;
  if (actualMinutes < 60) return 2;
  if (actualMinutes < 120) return 3;
  return 4;
}

/**
 * Builds calendar activity heatmap cells for `[startDate, endDate]`.
 */
export function buildActivityHeatmapCells(
  startDate: string,
  endDate: string,
  referenceDate: string,
  slices: NormalizedStudySlice[],
  plannedMinutesByDate: Map<string, number>,
): HeatmapDayCell[] {
  const dates = enumerateDateRange(startDate, endDate);
  const byDate = new Map<
    string,
    { activeMs: number; sessionIds: Set<string> }
  >();

  for (const slice of slices) {
    if (slice.localDate < startDate || slice.localDate > endDate) continue;
    const current = byDate.get(slice.localDate) ?? {
      activeMs: 0,
      sessionIds: new Set<string>(),
    };
    current.activeMs += slice.activeMs;
    current.sessionIds.add(slice.sessionId);
    byDate.set(slice.localDate, current);
  }

  return dates.map((date) => {
    const entry = byDate.get(date);
    const actualMinutes =
      entry && entry.activeMs > 0
        ? Math.max(1, Math.round(entry.activeMs / 60_000))
        : 0;
    const plannedMinutes = plannedMinutesByDate.get(date) ?? 0;
    return {
      date,
      dayOfWeek: getIsoDayOfWeek(date),
      actualMinutes,
      plannedMinutes,
      sessionsCount: entry ? entry.sessionIds.size : 0,
      intensity: getHeatmapIntensity(actualMinutes),
      isCurrentPeriod: true,
      isToday: date === referenceDate,
      isFuture: date > referenceDate,
    };
  });
}

/**
 * Computes current study streak, longest all-time streak, and longest streak within `[periodStartDate, periodEndDate]`
 * by delegating to the authoritative consistency engine (`streakEngine.ts`).
 */
export function computeStudyStreaks(
  allValidSlices: NormalizedStudySlice[],
  referenceDateKey: string,
  periodStartDate: string,
  periodEndDate: string,
  preferences?: ConsistencyPreferences | null,
  comebackState?: ComebackModeState | null,
  goals?: GoalRecord[],
  profile?: StudentOnboardingProfile | null,
): {
  currentStreakDays: number;
  longestStreakDaysInPeriod: number;
  longestStreakDaysAllTime: number;
  qualifyingStudyDaysCount: number;
  eligibleStudyDaysCount: number;
  consistencyPercentage: number | null;
  nextStreakMilestoneDays: number;
  hasHistoricalActivity: boolean;
} {
  const summary = computeAuthoritativeStreakAndConsistency({
    allValidSlices,
    referenceDateKey,
    periodStartDate,
    periodEndDate,
    preferences,
    comebackState,
    goals,
    profile,
  });

  return {
    currentStreakDays: summary.currentStreakDays,
    longestStreakDaysInPeriod: summary.longestStreakInPeriodDays,
    longestStreakDaysAllTime: summary.longestStreakDays,
    qualifyingStudyDaysCount: summary.periodQualifyingDays,
    eligibleStudyDaysCount: summary.periodEligibleDays,
    consistencyPercentage: summary.consistencyPercentage,
    nextStreakMilestoneDays: summary.nextMilestone?.days ?? 100,
    hasHistoricalActivity: summary.hasHistoricalActivity,
  };
}

export function formatStudyDuration(minutes: number): string {
  const safeMinutes = Math.max(0, Math.round(minutes || 0));
  if (safeMinutes === 0) return '0m';
  const hours = Math.floor(safeMinutes / 60);
  const rem = safeMinutes % 60;
  if (hours > 0 && rem > 0) return `${hours}h ${rem}m`;
  if (hours > 0) return `${hours}h`;
  return `${rem}m`;
}


