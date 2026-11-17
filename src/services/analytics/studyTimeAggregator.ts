import {
  addDaysToDateKey,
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

/**
 * Maximum realistic focused duration for a single recorded study session (12 hours = 720 minutes).
 * Any session exceeding this (e.g., 100h, 289h, 1,447h, or 5,000h from an unpaused multi-day timer or unit bug)
 * is either safely reconciled from trusted timestamps/planned duration or excluded so it cannot corrupt analytics.
 */
export const MAX_VALID_SINGLE_SESSION_MS = 12 * 60 * 60 * 1000;

/**
 * Maximum realistic total study duration within a single calendar day (16 hours = 960 minutes).
 */
export const MAX_VALID_DAILY_STUDY_MS = 16 * 60 * 60 * 1000;

const ALL_STUDY_PERIODS: StudyPeriodKey[] = [
  'early_morning',
  'morning',
  'afternoon',
  'evening',
  'night',
];

/**
 * Safely validates and reconciles a raw RecordedStudySession's activeMs.
 * Returns a sanitized RecordedStudySession, or `null` if the record is corrupted and cannot be safely reconciled.
 */
export function reconcileAndValidateStudySession(
  session: RecordedStudySession,
): RecordedStudySession | null {
  if (!session || typeof session !== 'object') return null;
  if (session.source !== 'user') return null;
  if (!session.id || !session.subjectId) return null;
  if (
    typeof session.activeMs !== 'number' ||
    !Number.isFinite(session.activeMs) ||
    session.activeMs <= 0
  ) {
    return null;
  }

  const startMs = Date.parse(session.startedAt);
  const endMs = Date.parse(session.endedAt);
  const hasTimestamps = Number.isFinite(startMs) && Number.isFinite(endMs);

  // Reject inverted timestamps where startedAt > endedAt
  if (hasTimestamps && startMs > endMs) {
    return null;
  }

  const safePausedMs =
    typeof session.pausedMs === 'number' && Number.isFinite(session.pausedMs) && session.pausedMs > 0
      ? Math.round(session.pausedMs)
      : 0;
  const safeBreakMs =
    typeof session.breakMs === 'number' && Number.isFinite(session.breakMs) && session.breakMs > 0
      ? Math.round(session.breakMs)
      : 0;

  let reconciledActiveMs = Math.round(session.activeMs);

  // Check if activeMs exceeds the maximum plausible single-session bound (12 hours)
  if (reconciledActiveMs > MAX_VALID_SINGLE_SESSION_MS) {
    // Attempt 1: Check if unit conversion multiplied milliseconds by 60_000 an extra time
    // (e.g., 45m = 2,700,000ms accidentally multiplied by 60_000 -> 162,000,000,000ms)
    const dividedByMinuteMs = Math.round(reconciledActiveMs / 60_000);
    if (
      dividedByMinuteMs >= 60_000 &&
      dividedByMinuteMs <= MAX_VALID_SINGLE_SESSION_MS
    ) {
      if (
        session.plannedMinutes &&
        Math.abs(dividedByMinuteMs - session.plannedMinutes * 60_000) <= 5 * 60_000
      ) {
        reconciledActiveMs = dividedByMinuteMs;
      } else if (
        hasTimestamps &&
        endMs > startMs &&
        Math.abs(dividedByMinuteMs - (endMs - startMs)) <= 10 * 60_000
      ) {
        reconciledActiveMs = dividedByMinuteMs;
      }
    }

    // Attempt 2: Check if trusted wall-clock timestamps [startedAt, endedAt] span a realistic window (1m to 4h)
    // and match the planned duration
    if (
      reconciledActiveMs > MAX_VALID_SINGLE_SESSION_MS &&
      hasTimestamps &&
      endMs > startMs
    ) {
      const wallSpanMs = endMs - startMs;
      const netWallMs = Math.max(0, wallSpanMs - safePausedMs - safeBreakMs);
      if (
        netWallMs >= 60_000 &&
        netWallMs <= 4 * 3_600_000 &&
        session.plannedMinutes &&
        Math.abs(netWallMs - session.plannedMinutes * 60_000) <= 15 * 60_000
      ) {
        reconciledActiveMs = netWallMs;
      }
    }

    // If still > 12 hours (e.g. runaway unpaused timer over days/weeks like 100h, 289h, 1,447h, 5,000h),
    // exclude the corrupted record so it does not distort study totals, streaks, or calendar intensity.
    if (reconciledActiveMs > MAX_VALID_SINGLE_SESSION_MS) {
      return null;
    }
  }

  // For timer sessions with valid distinct timestamps, activeMs cannot legitimately exceed the wall-clock span
  // between startedAt and endedAt (plus a 5-minute tolerance for clock rounding)
  if (
    session.recordingMethod === 'timer' &&
    hasTimestamps &&
    endMs > startMs
  ) {
    const wallSpanMs = endMs - startMs;
    if (wallSpanMs > MAX_VALID_SINGLE_SESSION_MS * 2) {
      // Multi-day wall-clock span on a single timer session is an unpaused runaway timer
      return null;
    }
    if (reconciledActiveMs > wallSpanMs + 5 * 60_000) {
      reconciledActiveMs = Math.max(60_000, wallSpanMs);
    }
  }

  return {
    ...session,
    activeMs: reconciledActiveMs,
    pausedMs: safePausedMs,
    breakMs: safeBreakMs,
  };
}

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

  // Only split if the session actually crossed local midnight, spanned <= 24h,
  // and its localDate matches startKey (or wasn't manually overridden to a different historical date)
  const shouldSplitAcrossMidnight =
    startKey < endKey &&
    endMs - startMs <= 24 * 3_600_000 &&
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

  // 1. Reconcile & filter valid user sessions with realistic focused activeMs
  const validSessions: RecordedStudySession[] = [];
  for (const raw of rawSessions) {
    const validated = reconcileAndValidateStudySession(raw);
    if (validated) {
      validSessions.push(validated);
    }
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

  // 3. Split across midnight, filter out slices beyond maxAllowedDateKey (future dates),
  // and guard against any single calendar day accumulating > MAX_VALID_DAILY_STUDY_MS (16h)
  const rawSlices: NormalizedStudySlice[] = [];
  for (const session of dedupedSessions) {
    const sessionSlices = splitSessionAcrossLocalMidnight(session);
    for (const slice of sessionSlices) {
      if (!isValidDateKey(slice.localDate)) continue;
      if (maxAllowedDateKey && slice.localDate > maxAllowedDateKey) {
        continue;
      }
      rawSlices.push(slice);
    }
  }

  rawSlices.sort((a, b) => {
    const dateCmp = a.localDate.localeCompare(b.localDate);
    if (dateCmp !== 0) return dateCmp;
    return a.startedAt.localeCompare(b.startedAt);
  });

  const dailyAccumulatedMs = new Map<string, number>();
  const slices: NormalizedStudySlice[] = [];
  for (const slice of rawSlices) {
    const currentDayMs = dailyAccumulatedMs.get(slice.localDate) ?? 0;
    if (currentDayMs >= MAX_VALID_DAILY_STUDY_MS) {
      continue;
    }
    const allowedActiveMs = Math.min(
      slice.activeMs,
      MAX_VALID_DAILY_STUDY_MS - currentDayMs,
    );
    if (allowedActiveMs <= 0) continue;

    dailyAccumulatedMs.set(slice.localDate, currentDayMs + allowedActiveMs);
    slices.push(
      allowedActiveMs === slice.activeMs
        ? slice
        : { ...slice, activeMs: allowedActiveMs },
    );
  }

  return slices;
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
  engagementMinutes: number;
  manualMinutes: number;
  manualCompletionCreditMinutes: number;
  measuredStudyMinutes: number;
  totalPausedMinutes: number;
  totalBreakMinutes: number;
  uniqueSessionsCount: number;
  timerSessionsCount: number;
  manualSessionsCount: number;
  completedSessionsCount: number;
  interruptedSessionsCount: number;
} {
  let timerMs = 0;
  let engagementMs = 0;
  let manualMs = 0;
  let manualCreditMs = 0;
  let pausedMs = 0;
  let breakMs = 0;

  const uniqueSessions = new Map<
    string,
    { recordingMethod: 'timer' | 'manual'; status: 'completed' | 'interrupted' }
  >();

  for (const slice of slices) {
    const src = slice.activitySource;
    if (
      src === 'subject_engagement' ||
      src === 'practice' ||
      src === 'revision'
    ) {
      engagementMs += slice.activeMs;
    } else if (src === 'manual_plan_completion') {
      manualCreditMs += slice.activeMs;
    } else if (src === 'focus_mode') {
      timerMs += slice.activeMs;
    } else if (src === 'manual_log') {
      manualMs += slice.activeMs;
    } else if (slice.recordingMethod === 'timer') {
      timerMs += slice.activeMs;
    } else {
      manualMs += slice.activeMs;
    }
    pausedMs += slice.pausedMs;
    breakMs += slice.breakMs;

    if (
      src !== 'subject_engagement' &&
      src !== 'practice' &&
      src !== 'revision' &&
      src !== 'manual_plan_completion' &&
      !uniqueSessions.has(slice.sessionId)
    ) {
      uniqueSessions.set(slice.sessionId, {
        recordingMethod: slice.recordingMethod,
        status: slice.status,
      });
    }
  }

  const timerMinutes =
    timerMs > 0 ? Math.max(1, Math.round(timerMs / 60_000)) : 0;
  const engagementMinutes =
    engagementMs > 0 ? Math.max(1, Math.round(engagementMs / 60_000)) : 0;
  const manualMinutes =
    manualMs > 0 ? Math.max(1, Math.round(manualMs / 60_000)) : 0;
  const manualCompletionCreditMinutes =
    manualCreditMs > 0 ? Math.round(manualCreditMs / 60_000) : 0;
  const measuredStudyMinutes = timerMinutes + engagementMinutes + manualMinutes;
  const totalActualMinutes = measuredStudyMinutes + manualCompletionCreditMinutes;
  const totalActualMs = timerMs + engagementMs + manualMs + manualCreditMs;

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
    engagementMinutes,
    manualMinutes,
    manualCompletionCreditMinutes,
    measuredStudyMinutes,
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
 * Classifies daily study minutes into a 5-step heatmap intensity level (0..4)
 * relative to the student's daily study target (default 120 minutes).
 */
export function getHeatmapIntensity(
  actualMinutes: number,
  dailyTargetMinutes: number = 120,
): 0 | 1 | 2 | 3 | 4 {
  if (actualMinutes <= 0) return 0;
  const safeTarget = Math.max(30, dailyTargetMinutes || 120);
  const lowThreshold = Math.max(15, Math.round(safeTarget * 0.25));
  const moderateThreshold = Math.max(30, Math.round(safeTarget * 0.5));
  const highThreshold = Math.max(60, Math.round(safeTarget * 0.85));

  if (actualMinutes < lowThreshold) return 1;
  if (actualMinutes < moderateThreshold) return 2;
  if (actualMinutes < highThreshold) return 3;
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
  dailyTargetMinutes: number = 120,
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
      intensity: getHeatmapIntensity(actualMinutes, dailyTargetMinutes),
      isCurrentPeriod: true,
      isToday: date === referenceDate,
      isFuture: date > referenceDate,
    };
  });
}

export interface ContributionDayRecord {
  date: string;
  dayOfWeek: number; // 1 (Mon) .. 7 (Sun)
  actualMinutes: number;
  timerMinutes: number;
  engagementMinutes?: number;
  manualMinutes: number;
  manualCompletionCreditMinutes?: number;
  measuredStudyMinutes?: number;
  sessionsCount: number;
  intensity: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
  isQualifyingDay: boolean;
  subjectsStudied: string[];
  slices: NormalizedStudySlice[];
}

export interface TwelveMonthActivitySummary {
  startDate: string;
  endDate: string;
  referenceDateKey: string;
  dailyTargetMinutes: number;
  totalStudyMinutes: number;
  timerStudyMinutes: number;
  engagementStudyMinutes?: number;
  manualStudyMinutes: number;
  manualCompletionCreditMinutes?: number;
  measuredStudyMinutes?: number;
  qualifyingStudyDaysCount: number;
  currentStreakDays: number;
  longestStreakDays: number;
  days: ContributionDayRecord[];
  daysByDate: Record<string, ContributionDayRecord>;
}

/**
 * Builds the authoritative 12-month contribution calendar and summary statistics
 * from the exact same normalized study slices and qualification rules.
 */
export function buildTwelveMonthActivitySummary(params: {
  allValidSlices: NormalizedStudySlice[];
  referenceDateKey: string;
  dailyTargetMinutes?: number;
  preferences?: ConsistencyPreferences | null;
  comebackState?: ComebackModeState | null;
  goals?: GoalRecord[];
  profile?: StudentOnboardingProfile | null;
}): TwelveMonthActivitySummary {
  const {
    allValidSlices,
    referenceDateKey,
    dailyTargetMinutes: rawDailyTarget,
    preferences,
    comebackState,
    goals = [],
    profile = null,
  } = params;

  const dailyTargetMinutes = Math.max(
    30,
    rawDailyTarget ?? profile?.goals?.dailyStudyMinutes ?? 120,
  );

  // Align the 52-week contribution window to start on Monday of the week 52 weeks ago
  // and end on Sunday of the current week so the 7-row weekday grid is always complete.
  const rawStartKey = addDaysToDateKey(referenceDateKey, -364);
  const startIsoDay = getIsoDayOfWeek(rawStartKey);
  const gridStartDate = addDaysToDateKey(rawStartKey, -(startIsoDay - 1));

  const refIsoDay = getIsoDayOfWeek(referenceDateKey);
  const gridEndDate = addDaysToDateKey(referenceDateKey, 7 - refIsoDay);

  // Summary metrics strictly cover the 365-day window [rawStartKey, referenceDateKey]
  const windowStartDate = rawStartKey;
  const windowEndDate = referenceDateKey;

  const slicesByDate = new Map<string, NormalizedStudySlice[]>();
  for (const slice of allValidSlices) {
    if (slice.localDate < gridStartDate || slice.localDate > windowEndDate) {
      continue;
    }
    const list = slicesByDate.get(slice.localDate) ?? [];
    list.push(slice);
    slicesByDate.set(slice.localDate, list);
  }

  const gridDates = enumerateDateRange(gridStartDate, gridEndDate);
  const days: ContributionDayRecord[] = [];
  const daysByDate: Record<string, ContributionDayRecord> = {};

  let totalStudyMinutes = 0;
  let timerStudyMinutes = 0;
  let engagementStudyMinutes = 0;
  let manualStudyMinutes = 0;
  let manualCompletionCreditMinutes = 0;
  let measuredStudyMinutes = 0;
  let qualifyingStudyDaysCount = 0;

  for (const date of gridDates) {
    const daySlices = slicesByDate.get(date) ?? [];
    const stats = sumSlicesMinutes(daySlices);
    const isFuture = date > referenceDateKey;
    const isToday = date === referenceDateKey;
    const actualMinutes = isFuture ? 0 : stats.totalActualMinutes;
    const isQualifyingDay = !isFuture && actualMinutes >= 1;

    const subjectNamesSet = new Set<string>();
    for (const s of daySlices) {
      if (s.subjectName) {
        subjectNamesSet.add(s.subjectName);
      }
    }

    const record: ContributionDayRecord = {
      date,
      dayOfWeek: getIsoDayOfWeek(date),
      actualMinutes,
      timerMinutes: isFuture ? 0 : stats.timerMinutes,
      engagementMinutes: isFuture ? 0 : stats.engagementMinutes,
      manualMinutes: isFuture ? 0 : stats.manualMinutes,
      manualCompletionCreditMinutes: isFuture ? 0 : stats.manualCompletionCreditMinutes,
      measuredStudyMinutes: isFuture ? 0 : stats.measuredStudyMinutes,
      sessionsCount: isFuture ? 0 : stats.uniqueSessionsCount,
      intensity: getHeatmapIntensity(actualMinutes, dailyTargetMinutes),
      isToday,
      isFuture,
      isQualifyingDay,
      subjectsStudied: Array.from(subjectNamesSet),
      slices: isFuture ? [] : daySlices,
    };

    days.push(record);
    daysByDate[date] = record;

    if (date >= windowStartDate && date <= windowEndDate) {
      totalStudyMinutes += actualMinutes;
      timerStudyMinutes += record.timerMinutes;
      engagementStudyMinutes += record.engagementMinutes ?? 0;
      manualStudyMinutes += record.manualMinutes;
      manualCompletionCreditMinutes += record.manualCompletionCreditMinutes ?? 0;
      measuredStudyMinutes += record.measuredStudyMinutes ?? 0;
      if (isQualifyingDay) {
        qualifyingStudyDaysCount += 1;
      }
    }
  }

  const streakSummary = computeAuthoritativeStreakAndConsistency({
    allValidSlices,
    referenceDateKey,
    periodStartDate: windowStartDate,
    periodEndDate: windowEndDate,
    preferences,
    comebackState,
    goals,
    profile,
  });

  return {
    startDate: gridStartDate,
    endDate: gridEndDate,
    referenceDateKey,
    dailyTargetMinutes,
    totalStudyMinutes,
    timerStudyMinutes,
    engagementStudyMinutes,
    manualStudyMinutes,
    manualCompletionCreditMinutes,
    measuredStudyMinutes,
    qualifyingStudyDaysCount,
    currentStreakDays: streakSummary.currentStreakDays,
    longestStreakDays: streakSummary.longestStreakDays,
    days,
    daysByDate,
  };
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



