import {
  MAX_VALID_DAILY_STUDY_MS,
  normalizeAndSplitSessions,
  reconcileAndValidateStudySession,
} from '@/services/analytics/studyTimeAggregator';
import { classifyStudyPeriodByHour, isValidDateKey } from '@/services/analytics/dateRangeUtils';
import {
  PROVISIONAL_SUBJECT_TARGET_MINUTES,
  resolveCanonicalDailyGoalFromProfile,
} from '@/services/student/availabilityGoalCalculator';
import { resolveAuthoritativeStudyTargets, sessionBelongsToStudent } from '@/services/student/canonicalStudentService';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import {
  expandBlocksForDateRange,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import type {
  DailyGoalSnapshot,
  DailyGoalSubjectSnapshot,
  DailySubjectTarget,
  ExpandedTimetableOccurrence,
  GoalRecord,
  NormalizedStudySlice,
  PlannerPreferences,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudyActivityRecord,
  StudyActivitySource,
  SubjectRecord,
  SubjectTargetCompletionStatus,
  SubjectTargetSource,
  TimeIntervalMs,
  TimetableSessionBlock,
} from '@/types/domain';

interface SanitizedInterval extends TimeIntervalMs {
  id: string;
  priority: number; // Higher wins on overlapping non-focus engagement windows
}

function getSourceOverlapPriority(sourceType: StudyActivitySource): number {
  switch (sourceType) {
    case 'focus_mode':
      return 100;
    case 'practice':
      return 40;
    case 'revision':
      return 30;
    case 'subject_engagement':
      return 20;
    default:
      return 10;
  }
}

/**
 * Formats an epoch millisecond instant into YYYY-MM-DD in the specified local timezone.
 * Falls back safely to system local timezone if Intl rejects the timezone string.
 */
export function formatDateKeyInTimezone(
  epochMs: number,
  timezone?: string,
): string {
  const date = new Date(epochMs);
  if (timezone && timezone.trim()) {
    try {
      const formatted = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone.trim(),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);
      if (isValidDateKey(formatted)) {
        return formatted;
      }
    } catch {
      // Fallback to local Date formatting
    }
  }
  return formatLocalDateKey(date);
}

/**
 * Subtracts a set of `[s, e]` blocker intervals from a target `[a, b]` interval,
 * returning sorted non-overlapping remaining intervals.
 */
function subtractIntervalRanges(
  target: { startMs: number; endMs: number },
  blockers: Array<{ startMs: number; endMs: number }>,
): Array<{ startMs: number; endMs: number }> {
  if (target.endMs <= target.startMs) return [];
  let segments: Array<{ startMs: number; endMs: number }> = [
    { startMs: target.startMs, endMs: target.endMs },
  ];

  for (const blocker of blockers) {
    if (blocker.endMs <= blocker.startMs) continue;
    const nextSegments: Array<{ startMs: number; endMs: number }> = [];
    for (const seg of segments) {
      if (blocker.endMs <= seg.startMs || blocker.startMs >= seg.endMs) {
        nextSegments.push(seg);
      } else {
        if (blocker.startMs > seg.startMs) {
          nextSegments.push({ startMs: seg.startMs, endMs: blocker.startMs });
        }
        if (blocker.endMs < seg.endMs) {
          nextSegments.push({ startMs: blocker.endMs, endMs: seg.endMs });
        }
      }
    }
    segments = nextSegments;
    if (segments.length === 0) break;
  }

  return segments;
}

/**
 * Merges a sorted list of non-focus intervals so that no wall-clock millisecond
 * is ever credited more than once across multiple tabs, screens, or sources.
 * Higher-priority / later-started active contexts claim shared overlap spans.
 */
function resolveDisjointNonFocusIntervals(
  intervals: SanitizedInterval[],
): SanitizedInterval[] {
  if (intervals.length <= 1) return intervals;

  // Sort highest priority first, then later startMs so active tab/screen wins overlaps
  const ordered = [...intervals].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (b.startMs !== a.startMs) return b.startMs - a.startMs;
    return b.endMs - a.endMs;
  });

  const claimedRanges: Array<{ startMs: number; endMs: number }> = [];
  const accepted: SanitizedInterval[] = [];

  for (const item of ordered) {
    const remainingParts = subtractIntervalRanges(
      { startMs: item.startMs, endMs: item.endMs },
      claimedRanges,
    );
    for (const part of remainingParts) {
      if (part.endMs - part.startMs <= 0) continue;
      claimedRanges.push(part);
      accepted.push({
        ...item,
        startMs: part.startMs,
        endMs: part.endMs,
      });
    }
  }

  return accepted.sort((a, b) => a.startMs - b.startMs);
}

/**
 * Splits a `[startMs, endMs]` measured interval across local calendar day
 * boundaries in `timezone`, returning `[dateKey, ms]` slices.
 */
function sliceIntervalByLocalDate(
  startMs: number,
  endMs: number,
  timezone?: string,
  preferredDateKey?: string,
): Array<{ dateKey: string; segStartMs: number; segEndMs: number; durationMs: number }> {
  if (endMs <= startMs) return [];

  // Guard extremely corrupted spans > 24h by anchoring to preferredDateKey if present
  if (endMs - startMs > 24 * 3_600_000) {
    const dk =
      preferredDateKey && isValidDateKey(preferredDateKey)
        ? preferredDateKey
        : formatDateKeyInTimezone(startMs, timezone);
    const clampedDuration = Math.min(endMs - startMs, MAX_VALID_DAILY_STUDY_MS);
    return [{ dateKey: dk, segStartMs: startMs, segEndMs: startMs + clampedDuration, durationMs: clampedDuration }];
  }

  const startDateKey = formatDateKeyInTimezone(startMs, timezone);
  const endDateKey = formatDateKeyInTimezone(endMs - 1, timezone);

  if (startDateKey === endDateKey) {
    return [{ dateKey: startDateKey, segStartMs: startMs, segEndMs: endMs, durationMs: endMs - startMs }];
  }

  // Step boundary cleanly using local midnights when timezone isn't exotic,
  // or binary-search the exact day transition in `timezone`.
  const slices: Array<{ dateKey: string; segStartMs: number; segEndMs: number; durationMs: number }> = [];
  let cursor = startMs;
  let guard = 0;

  while (cursor < endMs && guard < 4) {
    const curKey = formatDateKeyInTimezone(cursor, timezone);
    // Find the transition instant where dateKey changes
    let lo = cursor;
    let hi = endMs;
    while (hi - lo > 1000) {
      const mid = Math.floor((lo + hi) / 2);
      if (formatDateKeyInTimezone(mid, timezone) === curKey) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const nextBoundary =
      formatDateKeyInTimezone(endMs - 1, timezone) === curKey ? endMs : hi;
    if (nextBoundary > cursor) {
      slices.push({
        dateKey: curKey,
        segStartMs: cursor,
        segEndMs: nextBoundary,
        durationMs: nextBoundary - cursor,
      });
    }
    cursor = nextBoundary;
    guard += 1;
  }

  return slices;
}

export interface ComputeUnifiedDailySnapshotParams {
  date: string; // YYYY-MM-DD
  userId: string;
  profile?: StudentOnboardingProfile | null;
  subjects: SubjectRecord[];
  masterBlocks: TimetableSessionBlock[];
  recordedSessions: RecordedStudySession[];
  activityRecords?: StudyActivityRecord[];
  dailySubjectTargets?: DailySubjectTarget[];
  goals?: GoalRecord[];
  plannerPreferences?: PlannerPreferences | null;
  timezone?: string;
}

/**
 * Single authoritative Study Time and Daily Goal calculation engine.
 * Used across Dashboard, Subjects, Study Planner, Timetable, Focus Mode,
 * Progress, and Profile so every screen displays identical numbers.
 */
export function computeUnifiedDailySnapshot(
  params: ComputeUnifiedDailySnapshotParams,
): DailyGoalSnapshot {
  const {
    date,
    userId,
    profile,
    subjects,
    masterBlocks,
    recordedSessions,
    activityRecords = [],
    dailySubjectTargets = [],
    goals = [],
    plannerPreferences,
    timezone = profile?.timezone,
  } = params;

  const profileGoalRange = resolveCanonicalDailyGoalFromProfile(profile);
  const canonicalTargets = resolveAuthoritativeStudyTargets({
    profile,
    goals,
    plannerPreferences,
  });

  // Overall goal prioritizes Academic Profile canonical goal / active user daily goal
  const canonicalDailyGoalMinutes = Math.max(
    15,
    canonicalTargets.dailyTargetMinutes || profileGoalRange.canonicalDailyGoalMinutes,
  );

  // 1. Collect scheduled occurrences on `date`
  const dayOccurrences = expandBlocksForDateRange(masterBlocks, date, date);
  const nonSkippedOccurrences = dayOccurrences.filter((o) => o.status !== 'skipped');

  let completedSessionsCount = 0;
  let pendingSessionsCount = 0;
  const plannedMinutesBySubject = new Map<string, number>();
  let hasGeneratedPlanOnDate = false;
  let planBatchId: string | undefined;

  for (const occ of nonSkippedOccurrences) {
    plannedMinutesBySubject.set(
      occ.subjectId,
      (plannedMinutesBySubject.get(occ.subjectId) ?? 0) + (occ.plannedMinutes || 0),
    );
    if (occ.status === 'completed') {
      completedSessionsCount += 1;
    } else if (occ.status === 'planned' || occ.status === 'in_progress') {
      pendingSessionsCount += 1;
    }
    if (
      occ.generationSource === 'generated' ||
      occ.generationSource === 'optimized'
    ) {
      hasGeneratedPlanOnDate = true;
      if (occ.generationBatchId && !planBatchId) {
        planBatchId = occ.generationBatchId;
      }
    }
  }

  // Check stored DailySubjectTarget rows for `date`
  const savedTargetBySubject = new Map<string, DailySubjectTarget>();
  for (const tgt of dailySubjectTargets) {
    if (tgt.localDate !== date) continue;
    savedTargetBySubject.set(tgt.subjectId, tgt);
    if (tgt.targetSource === 'planner') {
      hasGeneratedPlanOnDate = true;
      if (tgt.planBatchId && !planBatchId) {
        planBatchId = tgt.planBatchId;
      }
    }
  }

  // 2. Deduplicate StudyActivityRecord entries by idempotencyKey
  const dedupedActivitiesMap = new Map<string, StudyActivityRecord>();
  for (const rec of activityRecords) {
    if (!rec || !rec.id) continue;
    if (
      rec.userId &&
      userId &&
      !recordBelongsToLocalUser(rec.userId, userId, profile?.userId)
    ) {
      continue;
    }
    const key = rec.idempotencyKey || rec.id;
    const prev = dedupedActivitiesMap.get(key);
    if (!prev || (rec.updatedAt ?? '') >= (prev.updatedAt ?? '')) {
      dedupedActivitiesMap.set(key, rec);
    }
  }
  const uniqueActivities = Array.from(dedupedActivitiesMap.values());

  // 3. Gather user RecordedStudySessions (Focus timer + manual study logs)
  const validUserSessions = recordedSessions
    .filter((s) => sessionBelongsToStudent(s, userId, profile?.userId))
    .map(reconcileAndValidateStudySession)
    .filter((s): s is RecordedStudySession => s !== null);

  // Deduplicate identical RecordedStudySession signatures
  const seenSessionIds = new Set<string>();
  const seenSessionSignatures = new Set<string>();
  const dedupedUserSessions: RecordedStudySession[] = [];
  for (const sess of validUserSessions) {
    if (seenSessionIds.has(sess.id)) continue;
    const sig = `${sess.subjectId}|${sess.recordingMethod}|${sess.localDate}|${sess.startedAt}|${sess.activeMs}`;
    if (seenSessionSignatures.has(sig)) continue;
    seenSessionIds.add(sess.id);
    seenSessionSignatures.add(sig);
    dedupedUserSessions.push(sess);
  }

  // 4. Separate Focus Mode active time, Manual Logs, Manual Completion Credits,
  //    and Page/Practice/Revision Engagement Intervals with strict Focus-Mode precedence.
  const focusMsBySubject = new Map<string, number>();
  const manualLogMsBySubject = new Map<string, number>();
  const manualCompletionCreditMinutesBySubject = new Map<string, number>();
  const focusBlockerWindows: Array<{ startMs: number; endMs: number }> = [];
  let totalFocusMs = 0;
  let totalManualLogMs = 0;

  // Build focus blocker windows & focus duration from RecordedStudySessions
  for (const sess of dedupedUserSessions) {
    const startMs = Date.parse(sess.startedAt);
    const endMs = Date.parse(sess.endedAt);

    if (sess.recordingMethod === 'manual') {
      if (sess.localDate === date) {
        totalManualLogMs += sess.activeMs;
        manualLogMsBySubject.set(
          sess.subjectId,
          (manualLogMsBySubject.get(sess.subjectId) ?? 0) + sess.activeMs,
        );
      }
      continue;
    }

    // Timer session (Focus Mode): credit strictly activeMs (which already excludes pausedMs & breakMs)
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      // Suppress overlapping engagement windows during this active focus interval
      const activeEndMs = Math.min(endMs, startMs + sess.activeMs);
      if (activeEndMs > startMs) {
        focusBlockerWindows.push({ startMs, endMs: activeEndMs });
      } else {
        focusBlockerWindows.push({ startMs, endMs });
      }

      // Attribute proportional activeMs to `date` when timestamps cross midnight
      const wallSlices = sliceIntervalByLocalDate(
        startMs,
        endMs,
        timezone,
        sess.localDate,
      );
      const totalWall = wallSlices.reduce((sum, s) => sum + s.durationMs, 0);
      for (const slice of wallSlices) {
        if (slice.dateKey !== date) continue;
        const shareMs =
          totalWall > 0
            ? Math.round((sess.activeMs * slice.durationMs) / totalWall)
            : sess.localDate === date
              ? sess.activeMs
              : 0;
        if (shareMs > 0) {
          totalFocusMs += shareMs;
          focusMsBySubject.set(
            sess.subjectId,
            (focusMsBySubject.get(sess.subjectId) ?? 0) + shareMs,
          );
        }
      }
    } else if (sess.localDate === date) {
      totalFocusMs += sess.activeMs;
      focusMsBySubject.set(
        sess.subjectId,
        (focusMsBySubject.get(sess.subjectId) ?? 0) + sess.activeMs,
      );
    }
  }

  // Also include Focus Mode `StudyActivityRecord`s ONLY if there isn't already a matching
  // RecordedStudySession covering the same window (prevents double-counting Focus Mode),
  // and add any `manual_plan_completion` credits and collect engagement intervals.
  const rawEngagementIntervals: SanitizedInterval[] = [];

  for (const act of uniqueActivities) {
    if (act.durationMs <= 0) continue;

    if (act.sourceType === 'manual_plan_completion') {
      if (act.localDate === date && act.subjectId) {
        const creditMins = Math.max(0, Math.round(act.durationMs / 60_000));
        manualCompletionCreditMinutesBySubject.set(
          act.subjectId,
          (manualCompletionCreditMinutesBySubject.get(act.subjectId) ?? 0) + creditMins,
        );
      }
      continue;
    }

    if (act.sourceType === 'manual_log') {
      if (act.localDate === date && act.subjectId) {
        totalManualLogMs += act.durationMs;
        manualLogMsBySubject.set(
          act.subjectId,
          (manualLogMsBySubject.get(act.subjectId) ?? 0) + act.durationMs,
        );
      }
      continue;
    }

    const startMs = Date.parse(act.startedAt);
    const endMs = Date.parse(act.endedAt);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      continue;
    }

    // Clamp interval end to active duration if durationMs < wall span (safety guard)
    const effectiveEndMs = Math.min(endMs, startMs + act.durationMs);
    if (effectiveEndMs <= startMs) continue;

    if (act.sourceType === 'focus_mode') {
      // Only add if NOT already covered by a RecordedStudySession focusBlockerWindow
      const remaining = subtractIntervalRanges(
        { startMs, endMs: effectiveEndMs },
        focusBlockerWindows,
      );
      for (const seg of remaining) {
        focusBlockerWindows.push(seg);
        const slices = sliceIntervalByLocalDate(
          seg.startMs,
          seg.endMs,
          timezone,
          act.localDate,
        );
        for (const s of slices) {
          if (s.dateKey !== date) continue;
          totalFocusMs += s.durationMs;
          if (act.subjectId) {
            focusMsBySubject.set(
              act.subjectId,
              (focusMsBySubject.get(act.subjectId) ?? 0) + s.durationMs,
            );
          }
        }
      }
      continue;
    }

    if (
      act.sourceType === 'subject_engagement' ||
      act.sourceType === 'practice' ||
      act.sourceType === 'revision'
    ) {
      if (!act.subjectId) continue;
      rawEngagementIntervals.push({
        id: act.id,
        startMs,
        endMs: effectiveEndMs,
        subjectId: act.subjectId,
        sourceType: act.sourceType,
        localDate: act.localDate,
        priority: getSourceOverlapPriority(act.sourceType),
      });
    }
  }

  // Subtract Focus Mode windows from every engagement interval, then resolve overlaps
  // across multi-tab / multi-source engagement intervals cleanly.
  const nonFocusAfterFocusPrecedence: SanitizedInterval[] = [];
  for (const interval of rawEngagementIntervals) {
    const surviving = subtractIntervalRanges(
      { startMs: interval.startMs, endMs: interval.endMs },
      focusBlockerWindows,
    );
    for (const seg of surviving) {
      if (seg.endMs - seg.startMs <= 0) continue;
      nonFocusAfterFocusPrecedence.push({
        ...interval,
        startMs: seg.startMs,
        endMs: seg.endMs,
      });
    }
  }

  const disjointEngagement = resolveDisjointNonFocusIntervals(
    nonFocusAfterFocusPrecedence,
  );

  const pageEngagementMsBySubject = new Map<string, number>();
  const practiceMsBySubject = new Map<string, number>();
  const revisionMsBySubject = new Map<string, number>();
  const totalEngagementMsBySubject = new Map<string, number>();
  let totalEngagementMs = 0;

  for (const item of disjointEngagement) {
    const slices = sliceIntervalByLocalDate(
      item.startMs,
      item.endMs,
      timezone,
      item.localDate,
    );
    for (const s of slices) {
      if (s.dateKey !== date || !item.subjectId) continue;
      totalEngagementMs += s.durationMs;
      totalEngagementMsBySubject.set(
        item.subjectId,
        (totalEngagementMsBySubject.get(item.subjectId) ?? 0) + s.durationMs,
      );
      if (item.sourceType === 'practice') {
        practiceMsBySubject.set(
          item.subjectId,
          (practiceMsBySubject.get(item.subjectId) ?? 0) + s.durationMs,
        );
      } else if (item.sourceType === 'revision') {
        revisionMsBySubject.set(
          item.subjectId,
          (revisionMsBySubject.get(item.subjectId) ?? 0) + s.durationMs,
        );
      } else {
        pageEngagementMsBySubject.set(
          item.subjectId,
          (pageEngagementMsBySubject.get(item.subjectId) ?? 0) + s.durationMs,
        );
      }
    }
  }

  // 5. Build authoritative per-subject breakdown
  const allSubjectIds = new Set<string>();
  for (const s of subjects) {
    if (s.isActive) allSubjectIds.add(s.id);
  }
  for (const id of plannedMinutesBySubject.keys()) allSubjectIds.add(id);
  for (const id of savedTargetBySubject.keys()) allSubjectIds.add(id);
  for (const id of focusMsBySubject.keys()) allSubjectIds.add(id);
  for (const id of totalEngagementMsBySubject.keys()) allSubjectIds.add(id);
  for (const id of manualLogMsBySubject.keys()) allSubjectIds.add(id);
  for (const id of manualCompletionCreditMinutesBySubject.keys()) {
    allSubjectIds.add(id);
  }

  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const bySubject: Record<string, DailyGoalSubjectSnapshot> = {};

  let allocatedTotalMinutes = 0;
  let plannedStudyMinutes = 0;
  let totalCreditedFromSubjects = 0;
  let totalManualCompletionCreditMinutes = 0;

  for (const subjectId of allSubjectIds) {
    const subj = subjectById.get(subjectId);
    const savedTarget = savedTargetBySubject.get(subjectId);
    const plannedMinutes = plannedMinutesBySubject.get(subjectId) ?? 0;
    plannedStudyMinutes += plannedMinutes;

    let targetMinutes = PROVISIONAL_SUBJECT_TARGET_MINUTES;
    let targetSource: SubjectTargetSource = 'provisional';

    if (plannedMinutes > 0) {
      targetMinutes = plannedMinutes;
      targetSource =
        savedTarget?.targetSource === 'manual_override'
          ? 'manual_override'
          : hasGeneratedPlanOnDate
            ? 'planner'
            : subj?.targetSource === 'manual_override'
              ? 'manual_override'
              : 'planner';
    } else if (hasGeneratedPlanOnDate) {
      targetMinutes = savedTarget?.targetMinutes ?? 0;
      targetSource = savedTarget?.targetSource ?? 'planner';
    } else if (savedTarget && savedTarget.targetMinutes > 0) {
      targetMinutes = savedTarget.targetMinutes;
      targetSource = savedTarget.targetSource;
    } else if (
      subj?.targetSource === 'manual_override' &&
      subj.dailyTargetMinutes > 0
    ) {
      targetMinutes = subj.dailyTargetMinutes;
      targetSource = 'manual_override';
    } else {
      targetMinutes = PROVISIONAL_SUBJECT_TARGET_MINUTES;
      targetSource = 'provisional';
    }

    if (subj?.isActive || plannedMinutes > 0 || savedTarget) {
      allocatedTotalMinutes += hasGeneratedPlanOnDate ? targetMinutes : plannedMinutes;
    }

    const focusMs = focusMsBySubject.get(subjectId) ?? 0;
    const focusMinutes =
      focusMs > 0 ? Math.max(1, Math.round(focusMs / 60_000)) : 0;

    const engMs = totalEngagementMsBySubject.get(subjectId) ?? 0;
    const engagementMinutes =
      engMs > 0 ? Math.max(1, Math.round(engMs / 60_000)) : 0;
    const practiceMs = practiceMsBySubject.get(subjectId) ?? 0;
    const practiceMinutes =
      practiceMs > 0 ? Math.max(1, Math.round(practiceMs / 60_000)) : 0;
    const revisionMs = revisionMsBySubject.get(subjectId) ?? 0;
    const revisionMinutes =
      revisionMs > 0 ? Math.max(1, Math.round(revisionMs / 60_000)) : 0;

    const manualLogMs = manualLogMsBySubject.get(subjectId) ?? 0;
    const manualLogMinutes =
      manualLogMs > 0 ? Math.max(1, Math.round(manualLogMs / 60_000)) : 0;

    const manualCredit =
      manualCompletionCreditMinutesBySubject.get(subjectId) ?? 0;
    totalManualCompletionCreditMinutes += manualCredit;

    const trackedStudyMinutes = focusMinutes + engagementMinutes;
    const measuredStudyMinutes = trackedStudyMinutes + manualLogMinutes;
    const rawTotalMinutes = measuredStudyMinutes + manualCredit;

    const creditedProgressMinutes =
      targetMinutes > 0
        ? Math.min(targetMinutes, rawTotalMinutes)
        : rawTotalMinutes;

    totalCreditedFromSubjects +=
      targetMinutes > 0 ? Math.min(targetMinutes, rawTotalMinutes) : 0;

    const remainingMinutes = Math.max(0, targetMinutes - creditedProgressMinutes);
    const completionPercentage =
      targetMinutes > 0
        ? Math.min(100, Math.round((creditedProgressMinutes / targetMinutes) * 100))
        : rawTotalMinutes > 0
          ? 100
          : 0;

    const completionStatus: SubjectTargetCompletionStatus =
      targetMinutes > 0 && creditedProgressMinutes >= targetMinutes
        ? 'completed'
        : rawTotalMinutes > 0
          ? 'in_progress'
          : 'not_started';

    bySubject[subjectId] = {
      subjectId,
      targetMinutes,
      targetSource,
      plannedMinutes,
      focusMinutes,
      engagementMinutes,
      practiceMinutes,
      revisionMinutes,
      trackedStudyMinutes,
      manualLogMinutes,
      manualCompletionCreditMinutes: manualCredit,
      measuredStudyMinutes,
      rawTotalMinutes,
      creditedProgressMinutes,
      remainingMinutes,
      completionPercentage,
      completionStatus,
    };
  }

  // 6. Compute overall daily metrics consistently from exact same totals
  const timerStudyMinutes =
    totalFocusMs > 0 ? Math.max(1, Math.round(totalFocusMs / 60_000)) : 0;
  const engagementMinutes =
    totalEngagementMs > 0
      ? Math.max(1, Math.round(totalEngagementMs / 60_000))
      : 0;
  const manualStudyMinutes =
    totalManualLogMs > 0 ? Math.max(1, Math.round(totalManualLogMs / 60_000)) : 0;

  const measuredStudyMinutes =
    timerStudyMinutes + engagementMinutes + manualStudyMinutes;
  const actualStudyMinutes =
    measuredStudyMinutes + totalManualCompletionCreditMinutes;

  // Before a plan exists, every active minute counts toward the canonical daily goal (up to dailyGoal).
  // Once a plan exists, aggregate across subject target caps so overflowing one subject doesn't mask undone subjects.
  const creditedGoalMinutes = hasGeneratedPlanOnDate && allocatedTotalMinutes > 0
    ? Math.min(canonicalDailyGoalMinutes, totalCreditedFromSubjects)
    : Math.min(canonicalDailyGoalMinutes, actualStudyMinutes);

  const remainingTargetMinutes = Math.max(
    0,
    canonicalDailyGoalMinutes - creditedGoalMinutes,
  );
  const completionPercentage =
    canonicalDailyGoalMinutes > 0
      ? Math.min(
          100,
          Math.round((creditedGoalMinutes / canonicalDailyGoalMinutes) * 100),
        )
      : 0;

  return {
    date,
    timezone: timezone || 'UTC',
    canonicalDailyGoalMinutes,
    dailyAvailableMinMinutes: profileGoalRange.minMinutes,
    dailyAvailableMaxMinutes: profileGoalRange.maxMinutes,
    allocatedTotalMinutes: hasGeneratedPlanOnDate
      ? allocatedTotalMinutes
      : plannedStudyMinutes,
    plannedStudyMinutes,
    hasActiveStudyPlan: hasGeneratedPlanOnDate,
    planBatchId,
    timerStudyMinutes,
    engagementMinutes,
    manualStudyMinutes,
    manualCompletionCreditMinutes: totalManualCompletionCreditMinutes,
    measuredStudyMinutes,
    actualStudyMinutes,
    creditedGoalMinutes,
    remainingTargetMinutes,
    completionPercentage,
    completedSessionsCount,
    pendingSessionsCount,
    bySubject,
  };
}

/**
 * Reconciles manual completion credit when a planned timetable/planner session
 * is marked completed, unmarked, edited in duration, or deleted.
 *
 * Rule (Phase 4):
 * - Credit = max(0, plannedMinutes - actualTrackedMinutesForThatSession).
 * - Never double-counts already tracked Focus/Engagement minutes.
 * - Uses deterministic `idempotencyKey = manual_comp:${occurrence.id}` so repeated
 *   clicks never create duplicate credits.
 */
export function reconcileManualSessionCompletionRecords(params: {
  occurrence: ExpandedTimetableOccurrence;
  nextStatus: TimetableSessionBlock['status'];
  nextPlannedMinutes?: number;
  userId: string;
  dayOccurrences: ExpandedTimetableOccurrence[];
  recordedSessions: RecordedStudySession[];
  activityRecords: StudyActivityRecord[];
  timezone?: string;
}): {
  updatedActivityRecords: StudyActivityRecord[];
  changedRecord: StudyActivityRecord | null;
  removedRecordId: string | null;
  creditMinutes: number;
} {
  const {
    occurrence,
    nextStatus,
    nextPlannedMinutes,
    userId,
    dayOccurrences,
    recordedSessions,
    activityRecords,
    timezone,
  } = params;

  const targetDate = occurrence.date;
  const idempotencyKey = `manual_comp:${occurrence.id}`;
  const recordId = `act_manual_comp_${occurrence.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

  const existingRecord = activityRecords.find(
    (a) => a.idempotencyKey === idempotencyKey || a.id === recordId,
  );

  if (nextStatus !== 'completed') {
    if (!existingRecord) {
      return {
        updatedActivityRecords: activityRecords,
        changedRecord: null,
        removedRecordId: null,
        creditMinutes: 0,
      };
    }
    return {
      updatedActivityRecords: activityRecords.filter(
        (a) => a.id !== existingRecord.id && a.idempotencyKey !== idempotencyKey,
      ),
      changedRecord: null,
      removedRecordId: existingRecord.id,
      creditMinutes: 0,
    };
  }

  const plannedMinutes = Math.max(
    1,
    Math.round(nextPlannedMinutes ?? occurrence.plannedMinutes),
  );

  // Determine how much tracked active study is already recorded for this occurrence
  // 1) Directly linked sessions/activities (timetableBlockId matches occurrence.id or masterBlockId on targetDate)
  const matchingIds = new Set([occurrence.id, occurrence.masterBlockId]);
  let directTrackedMs = 0;

  for (const s of recordedSessions) {
    if (!sessionBelongsToStudent(s, userId)) continue;
    if (s.localDate !== targetDate) continue;
    if (s.timetableBlockId && matchingIds.has(s.timetableBlockId)) {
      directTrackedMs += Math.max(0, s.activeMs);
    }
  }

  for (const a of activityRecords) {
    if (a.sourceType === 'manual_plan_completion') continue;
    if (a.localDate !== targetDate) continue;
    if (a.timetableBlockId && matchingIds.has(a.timetableBlockId)) {
      directTrackedMs += Math.max(0, a.durationMs);
    }
  }

  // 2) Unlinked active study on the same date & subject not already absorbed by earlier completed occurrences
  let unlinkedSubjectTrackedMs = 0;
  for (const s of recordedSessions) {
    if (!sessionBelongsToStudent(s, userId)) continue;
    if (s.localDate !== targetDate || s.subjectId !== occurrence.subjectId) continue;
    if (!s.timetableBlockId) {
      unlinkedSubjectTrackedMs += Math.max(0, s.activeMs);
    }
  }

  // Include deduplicated engagement on targetDate for the subject (without existing manual credit)
  const snapshotWithoutThisManual = computeUnifiedDailySnapshot({
    date: targetDate,
    userId,
    subjects: [],
    masterBlocks: dayOccurrences,
    recordedSessions,
    activityRecords: activityRecords.filter(
      (a) => a.sourceType !== 'manual_plan_completion',
    ),
    timezone,
  });

  const subjectSnap = snapshotWithoutThisManual.bySubject[occurrence.subjectId];
  const totalSubjectMeasuredMs = subjectSnap
    ? subjectSnap.measuredStudyMinutes * 60_000
    : directTrackedMs + unlinkedSubjectTrackedMs;

  // Subtract measured minutes already credited by OTHER completed occurrences of this subject on targetDate
  let absorbedByOtherCompletedMinutes = 0;
  for (const other of dayOccurrences) {
    if (
      other.id === occurrence.id ||
      other.subjectId !== occurrence.subjectId ||
      other.status !== 'completed'
    ) {
      continue;
    }
    const existingOtherComp = activityRecords.find(
      (a) => a.idempotencyKey === `manual_comp:${other.id}`,
    );
    const otherCredit = existingOtherComp
      ? Math.round(existingOtherComp.durationMs / 60_000)
      : 0;
    absorbedByOtherCompletedMinutes += Math.max(0, other.plannedMinutes - otherCredit);
  }

  const availableMeasuredMinutes = Math.max(
    Math.round(directTrackedMs / 60_000),
    Math.max(
      0,
      Math.round(totalSubjectMeasuredMs / 60_000) - absorbedByOtherCompletedMinutes,
    ),
  );

  const creditMinutes = Math.max(0, plannedMinutes - availableMeasuredMinutes);

  if (creditMinutes <= 0) {
    if (!existingRecord) {
      return {
        updatedActivityRecords: activityRecords,
        changedRecord: null,
        removedRecordId: null,
        creditMinutes: 0,
      };
    }
    return {
      updatedActivityRecords: activityRecords.filter(
        (a) => a.id !== existingRecord.id && a.idempotencyKey !== idempotencyKey,
      ),
      changedRecord: null,
      removedRecordId: existingRecord.id,
      creditMinutes: 0,
    };
  }

  const nowIso = new Date().toISOString();
  const nextRecord: StudyActivityRecord = {
    id: existingRecord?.id ?? recordId,
    userId,
    subjectId: occurrence.subjectId,
    topicId: occurrence.topicId,
    timetableBlockId: occurrence.id,
    sourceType: 'manual_plan_completion',
    localDate: targetDate,
    startedAt: existingRecord?.startedAt ?? nowIso,
    endedAt: nowIso,
    durationMs: creditMinutes * 60_000,
    activeSeconds: creditMinutes * 60,
    idempotencyKey,
    metadata: {
      masterBlockId: occurrence.masterBlockId,
      plannedMinutes,
      trackedMinutesAtCompletion: availableMeasuredMinutes,
    },
    source: 'user',
    createdAt: existingRecord?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };

  const filtered = activityRecords.filter(
    (a) => a.id !== nextRecord.id && a.idempotencyKey !== idempotencyKey,
  );
  return {
    updatedActivityRecords: [...filtered, nextRecord],
    changedRecord: nextRecord,
    removedRecordId: null,
    creditMinutes,
  };
}

/**
 * Computes `DailySubjectTarget` updates for a date range from the authoritative
 * `TimetableSessionBlock` list and active `SubjectRecord`s, plus updated subject
 * records reflecting the reference date's active plan allocation (while respecting
 * explicit `manual_override` when no planned session overrides it).
 */
export function buildSyncedDailySubjectTargetsFromSchedule(params: {
  userId: string;
  dates: string[];
  referenceDateKey: string;
  masterBlocks: TimetableSessionBlock[];
  subjects: SubjectRecord[];
  existingTargets: DailySubjectTarget[];
  planBatchId?: string;
}): {
  dailyTargets: DailySubjectTarget[];
  changedTargets: DailySubjectTarget[];
  updatedSubjects: SubjectRecord[];
  changedSubjects: SubjectRecord[];
} {
  const {
    userId,
    dates,
    referenceDateKey,
    masterBlocks,
    subjects,
    existingTargets,
    planBatchId,
  } = params;

  const nowIso = new Date().toISOString();
  const targetMap = new Map<string, DailySubjectTarget>();
  for (const t of existingTargets) {
    targetMap.set(`${t.localDate}__${t.subjectId}`, t);
  }

  const changedTargets: DailySubjectTarget[] = [];

  for (const dateKey of dates) {
    const occs = expandBlocksForDateRange(masterBlocks, dateKey, dateKey).filter(
      (o) => o.status !== 'skipped',
    );
    const hasGeneratedForDate = occs.some(
      (o) =>
        o.generationSource === 'generated' || o.generationSource === 'optimized',
    );
    if (!hasGeneratedForDate && occs.length === 0) {
      continue;
    }

    const minutesBySubject = new Map<string, number>();
    let batchForDate = planBatchId;
    for (const occ of occs) {
      minutesBySubject.set(
        occ.subjectId,
        (minutesBySubject.get(occ.subjectId) ?? 0) + occ.plannedMinutes,
      );
      if (occ.generationBatchId && !batchForDate) {
        batchForDate = occ.generationBatchId;
      }
    }

    for (const subj of subjects) {
      if (!subj.isActive && !minutesBySubject.has(subj.id)) continue;
      const planned = minutesBySubject.get(subj.id) ?? 0;
      const key = `${dateKey}__${subj.id}`;
      const existing = targetMap.get(key);

      if (!hasGeneratedForDate && planned === 0) {
        continue;
      }

      const nextSource: SubjectTargetSource = hasGeneratedForDate
        ? 'planner'
        : subj.targetSource === 'manual_override'
          ? 'manual_override'
          : 'planner';

      const targetId = existing?.id ?? `dst_${dateKey}_${subj.id}`;
      const nextTarget: DailySubjectTarget = {
        id: targetId,
        userId,
        localDate: dateKey,
        subjectId: subj.id,
        targetMinutes: planned,
        targetSource: nextSource,
        planBatchId: batchForDate ?? existing?.planBatchId,
        source: 'user',
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };

      if (
        !existing ||
        existing.targetMinutes !== nextTarget.targetMinutes ||
        existing.targetSource !== nextTarget.targetSource
      ) {
        targetMap.set(key, nextTarget);
        changedTargets.push(nextTarget);
      }
    }
  }

  // Sync SubjectRecord.dailyTargetMinutes from referenceDateKey's authoritative plan
  const refOccs = expandBlocksForDateRange(
    masterBlocks,
    referenceDateKey,
    referenceDateKey,
  ).filter((o) => o.status !== 'skipped');
  const refHasPlan = refOccs.some(
    (o) =>
      o.generationSource === 'generated' || o.generationSource === 'optimized',
  );
  const refPlannedBySubject = new Map<string, number>();
  for (const occ of refOccs) {
    refPlannedBySubject.set(
      occ.subjectId,
      (refPlannedBySubject.get(occ.subjectId) ?? 0) + occ.plannedMinutes,
    );
  }

  const changedSubjects: SubjectRecord[] = [];
  const updatedSubjects = subjects.map((subj) => {
    if (!subj.isActive) return subj;
    const plannedToday = refPlannedBySubject.get(subj.id);
    if (refHasPlan) {
      const nextMinutes = plannedToday ?? 0;
      const nextDisplayMinutes = Math.max(5, nextMinutes);
      if (
        subj.targetSource !== 'planner' ||
        (nextMinutes > 0 && subj.dailyTargetMinutes !== nextDisplayMinutes)
      ) {
        const updated: SubjectRecord = {
          ...subj,
          dailyTargetMinutes: nextMinutes > 0 ? nextMinutes : subj.dailyTargetMinutes,
          targetSource: 'planner',
          updatedAt: nowIso,
        };
        changedSubjects.push(updated);
        return updated;
      }
      return subj;
    }

    if (plannedToday && plannedToday > 0 && subj.targetSource !== 'manual_override') {
      const updated: SubjectRecord = {
        ...subj,
        dailyTargetMinutes: plannedToday,
        targetSource: 'planner',
        updatedAt: nowIso,
      };
      changedSubjects.push(updated);
      return updated;
    }

    return subj;
  });

  return {
    dailyTargets: Array.from(targetMap.values()),
    changedTargets,
    updatedSubjects,
    changedSubjects,
  };
}

/**
 * Merges historical `RecordedStudySession[]` with `StudyActivityRecord[]`
 * (automatic engagement, practice, revision, and manual plan completion credits)
 * into clean `NormalizedStudySlice[]` with strict Focus-Mode precedence and
 * cross-tab / cross-source deduplication.
 */
export function buildMergedNormalizedStudySlices(params: {
  recordedSessions: RecordedStudySession[];
  activityRecords?: StudyActivityRecord[];
  subjects?: SubjectRecord[];
  profile?: StudentOnboardingProfile | null;
  referenceDateKey: string;
  userId?: string;
  timezone?: string;
}): {
  measuredSlices: NormalizedStudySlice[];
  manualCreditSlices: NormalizedStudySlice[];
  combinedSlices: NormalizedStudySlice[];
} {
  const {
    recordedSessions,
    activityRecords = [],
    subjects = [],
    profile = null,
    referenceDateKey,
    userId,
    timezone = profile?.timezone,
  } = params;

  const filteredSessions = userId
    ? recordedSessions.filter((s) =>
        sessionBelongsToStudent(s, userId, profile?.userId),
      )
    : recordedSessions;

  const baseSessionSlices = normalizeAndSplitSessions(
    filteredSessions,
    referenceDateKey,
  ).map((slice) => ({
    ...slice,
    activitySource: (slice.recordingMethod === 'timer'
      ? 'focus_mode'
      : 'manual_log') as StudyActivitySource,
  }));

  if (!activityRecords || activityRecords.length === 0) {
    return {
      measuredSlices: baseSessionSlices,
      manualCreditSlices: [],
      combinedSlices: baseSessionSlices,
    };
  }

  const subjectNameMap = new Map<string, string>();
  for (const subj of subjects) {
    subjectNameMap.set(subj.id, subj.name);
  }
  if (profile?.subjects) {
    for (const subj of profile.subjects) {
      if (!subjectNameMap.has(subj.id)) {
        subjectNameMap.set(subj.id, subj.name);
      }
    }
  }

  // Build focus blocker windows from RecordedStudySession timer records
  const focusBlockerWindows: Array<{ startMs: number; endMs: number }> = [];
  for (const sess of filteredSessions) {
    const validated = reconcileAndValidateStudySession(sess);
    if (!validated || validated.recordingMethod !== 'timer') continue;
    const startMs = Date.parse(validated.startedAt);
    const endMs = Date.parse(validated.endedAt);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      const activeEndMs = Math.min(endMs, startMs + validated.activeMs);
      focusBlockerWindows.push({
        startMs,
        endMs: activeEndMs > startMs ? activeEndMs : endMs,
      });
    }
  }

  // Deduplicate StudyActivityRecord by idempotencyKey
  const dedupedMap = new Map<string, StudyActivityRecord>();
  for (const rec of activityRecords) {
    if (!rec || !rec.id || rec.durationMs <= 0) continue;
    if (
      userId &&
      rec.userId &&
      !recordBelongsToLocalUser(rec.userId, userId, profile?.userId)
    ) {
      continue;
    }
    const key = rec.idempotencyKey || rec.id;
    const prev = dedupedMap.get(key);
    if (!prev || (rec.updatedAt ?? '') >= (prev.updatedAt ?? '')) {
      dedupedMap.set(key, rec);
    }
  }

  const extraMeasuredSlices: NormalizedStudySlice[] = [];
  const manualCreditSlices: NormalizedStudySlice[] = [];
  const rawEngagementIntervals: Array<
    SanitizedInterval & { act: StudyActivityRecord }
  > = [];

  for (const act of dedupedMap.values()) {
    if (!act.subjectId) continue;
    const subjectName = subjectNameMap.get(act.subjectId) ?? act.subjectId;

    if (act.sourceType === 'manual_plan_completion') {
      if (!isValidDateKey(act.localDate) || act.localDate > referenceDateKey) {
        continue;
      }
      const startMs = Date.parse(act.startedAt);
      const startHourLocal = Number.isFinite(startMs)
        ? new Date(startMs).getHours()
        : 9;
      manualCreditSlices.push({
        sliceId: `${act.id}__slice_0`,
        sessionId: act.id,
        isPrimarySlice: true,
        localDate: act.localDate,
        subjectId: act.subjectId,
        subjectName,
        topicId: act.topicId,
        timetableBlockId: act.timetableBlockId,
        sessionTitle: subjectName,
        sessionType: 'study',
        recordingMethod: 'manual',
        activitySource: 'manual_plan_completion',
        status: 'completed',
        activeMs: Math.round(act.durationMs),
        pausedMs: 0,
        breakMs: 0,
        startedAt: act.startedAt,
        endedAt: act.endedAt,
        startHourLocal,
        studyPeriod: classifyStudyPeriodByHour(startHourLocal),
      });
      continue;
    }

    if (act.sourceType === 'manual_log') {
      if (!isValidDateKey(act.localDate) || act.localDate > referenceDateKey) {
        continue;
      }
      const startMs = Date.parse(act.startedAt);
      const startHourLocal = Number.isFinite(startMs)
        ? new Date(startMs).getHours()
        : 9;
      extraMeasuredSlices.push({
        sliceId: `${act.id}__slice_0`,
        sessionId: act.id,
        isPrimarySlice: true,
        localDate: act.localDate,
        subjectId: act.subjectId,
        subjectName,
        topicId: act.topicId,
        timetableBlockId: act.timetableBlockId,
        sessionTitle: subjectName,
        sessionType: 'study',
        recordingMethod: 'manual',
        activitySource: 'manual_log',
        status: 'completed',
        activeMs: Math.round(act.durationMs),
        pausedMs: 0,
        breakMs: 0,
        startedAt: act.startedAt,
        endedAt: act.endedAt,
        startHourLocal,
        studyPeriod: classifyStudyPeriodByHour(startHourLocal),
      });
      continue;
    }

    const startMs = Date.parse(act.startedAt);
    const endMs = Date.parse(act.endedAt);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      continue;
    }
    const effectiveEndMs = Math.min(endMs, startMs + act.durationMs);
    if (effectiveEndMs <= startMs) continue;

    if (act.sourceType === 'focus_mode') {
      const remaining = subtractIntervalRanges(
        { startMs, endMs: effectiveEndMs },
        focusBlockerWindows,
      );
      remaining.forEach((seg, segIdx) => {
        focusBlockerWindows.push(seg);
        const daySlices = sliceIntervalByLocalDate(
          seg.startMs,
          seg.endMs,
          timezone,
          act.localDate,
        );
        daySlices.forEach((ds, dayIdx) => {
          if (!isValidDateKey(ds.dateKey) || ds.dateKey > referenceDateKey) {
            return;
          }
          const startHourLocal = new Date(ds.segStartMs).getHours();
          extraMeasuredSlices.push({
            sliceId: `${act.id}__focus_${segIdx}_${dayIdx}`,
            sessionId: act.id,
            isPrimarySlice: segIdx === 0 && dayIdx === 0,
            localDate: ds.dateKey,
            subjectId: act.subjectId!,
            subjectName,
            topicId: act.topicId,
            timetableBlockId: act.timetableBlockId,
            sessionTitle: subjectName,
            sessionType: 'study',
            recordingMethod: 'timer',
            activitySource: 'focus_mode',
            status: 'completed',
            activeMs: ds.durationMs,
            pausedMs: 0,
            breakMs: 0,
            startedAt: new Date(ds.segStartMs).toISOString(),
            endedAt: new Date(ds.segEndMs).toISOString(),
            startHourLocal,
            studyPeriod: classifyStudyPeriodByHour(startHourLocal),
          });
        });
      });
      continue;
    }

    if (
      act.sourceType === 'subject_engagement' ||
      act.sourceType === 'practice' ||
      act.sourceType === 'revision'
    ) {
      rawEngagementIntervals.push({
        id: act.id,
        startMs,
        endMs: effectiveEndMs,
        subjectId: act.subjectId,
        sourceType: act.sourceType,
        localDate: act.localDate,
        priority: getSourceOverlapPriority(act.sourceType),
        act,
      });
    }
  }

  // Subtract focus blocker windows & resolve disjoint non-focus engagement windows
  const afterFocus: SanitizedInterval[] = [];
  for (const item of rawEngagementIntervals) {
    const surviving = subtractIntervalRanges(
      { startMs: item.startMs, endMs: item.endMs },
      focusBlockerWindows,
    );
    for (const seg of surviving) {
      if (seg.endMs - seg.startMs <= 0) continue;
      afterFocus.push({
        ...item,
        startMs: seg.startMs,
        endMs: seg.endMs,
      });
    }
  }

  const disjointEngagement = resolveDisjointNonFocusIntervals(afterFocus);
  for (const item of disjointEngagement) {
    if (!item.subjectId) continue;
    const subjectName = subjectNameMap.get(item.subjectId) ?? item.subjectId;
    const daySlices = sliceIntervalByLocalDate(
      item.startMs,
      item.endMs,
      timezone,
      item.localDate,
    );
    daySlices.forEach((ds, dayIdx) => {
      if (!isValidDateKey(ds.dateKey) || ds.dateKey > referenceDateKey) {
        return;
      }
      const startHourLocal = new Date(ds.segStartMs).getHours();
      extraMeasuredSlices.push({
        sliceId: `${item.id}__eng_${dayIdx}_${ds.segStartMs}`,
        sessionId: item.id,
        isPrimarySlice: dayIdx === 0,
        localDate: ds.dateKey,
        subjectId: item.subjectId!,
        subjectName,
        sessionTitle: subjectName,
        sessionType:
          item.sourceType === 'revision'
            ? 'revision'
            : item.sourceType === 'practice'
              ? 'practice'
              : 'study',
        recordingMethod: 'timer',
        activitySource: item.sourceType,
        status: 'completed',
        activeMs: ds.durationMs,
        pausedMs: 0,
        breakMs: 0,
        startedAt: new Date(ds.segStartMs).toISOString(),
        endedAt: new Date(ds.segEndMs).toISOString(),
        startHourLocal,
        studyPeriod: classifyStudyPeriodByHour(startHourLocal),
      });
    });
  }

  const measuredSlices = [...baseSessionSlices, ...extraMeasuredSlices].sort((a, b) => {
    const dateCmp = a.localDate.localeCompare(b.localDate);
    if (dateCmp !== 0) return dateCmp;
    return a.startedAt.localeCompare(b.startedAt);
  });

  const combinedSlices = [...measuredSlices, ...manualCreditSlices].sort((a, b) => {
    const dateCmp = a.localDate.localeCompare(b.localDate);
    if (dateCmp !== 0) return dateCmp;
    return a.startedAt.localeCompare(b.startedAt);
  });

  return {
    measuredSlices,
    manualCreditSlices,
    combinedSlices,
  };
}
