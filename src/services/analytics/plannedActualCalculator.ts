import {
  enumerateDateRange,
  getIsoDayOfWeek,
} from '@/services/analytics/dateRangeUtils';
import { sumSlicesMinutes } from '@/services/analytics/studyTimeAggregator';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  DayPlannedVsActualItem,
  ExpandedTimetableOccurrence,
  NormalizedStudySlice,
  PlannedVsActualSummary,
  SubjectColorKey,
  SubjectPlannedVsActualGap,
  TimetableSessionBlock,
} from '@/types/domain';

export interface OccurrenceEvaluationItem {
  occurrence: ExpandedTimetableOccurrence;
  attributedMinutes: number;
  missingMinutes: number;
  state: 'completed' | 'partial' | 'missed' | 'pending' | 'skipped';
  completedWithoutTimeLog: boolean;
}

export interface ComputedPlannedVsActualResult {
  summary: PlannedVsActualSummary;
  plannedMinutesByDate: Map<string, number>;
  occurrenceEvaluations: OccurrenceEvaluationItem[];
}

/**
 * Computes Planned vs. Actual study analytics for `[startDate, endDate]`.
 *
 * Strict Integrity Rules:
 * - Planned timetable sessions are NEVER automatically counted as actual study time.
 * - Marking a timetable session `'completed'` without a focus/manual record does NOT fabricate `actualMinutes`.
 * - Linked focus sessions and manual logs are counted once in `actualMinutes` (never double-counted).
 * - Unscheduled study sessions still count toward `actualMinutes` and `unscheduledActualMinutes`.
 */
export function computePlannedVsActualAnalytics(
  masterBlocks: TimetableSessionBlock[],
  periodSlices: NormalizedStudySlice[],
  startDate: string,
  endDate: string,
  referenceDate: string,
  subjectCatalogMap?: Map<
    string,
    { name: string; colorKey: SubjectColorKey; iconKey: string }
  >,
): ComputedPlannedVsActualResult {
  const occurrences = expandBlocksForDateRange(
    masterBlocks,
    startDate,
    endDate,
  );
  const dates = enumerateDateRange(startDate, endDate);

  // Attribute slices to occurrences (1. direct timetableBlockId match, 2. same-day subject match)
  const sliceRemainingMs = new Map<string, number>();
  for (const slice of periodSlices) {
    sliceRemainingMs.set(slice.sliceId, slice.activeMs);
  }

  const occurrenceAttributedMs = new Map<string, number>();
  for (const occ of occurrences) {
    occurrenceAttributedMs.set(occ.id, 0);
  }

  // Pass 1: Direct timetableBlockId link
  for (const slice of periodSlices) {
    if (!slice.timetableBlockId) continue;
    const remMs = sliceRemainingMs.get(slice.sliceId) ?? 0;
    if (remMs <= 0) continue;

    const matchingOcc = occurrences.find(
      (occ) =>
        occ.status !== 'skipped' &&
        (occ.id === slice.timetableBlockId ||
          (occ.masterBlockId === slice.timetableBlockId &&
            occ.date === slice.localDate)),
    );

    if (matchingOcc) {
      occurrenceAttributedMs.set(
        matchingOcc.id,
        (occurrenceAttributedMs.get(matchingOcc.id) ?? 0) + remMs,
      );
      sliceRemainingMs.set(slice.sliceId, 0);
    }
  }

  // Pass 2: Same-day & same-subject fallback attribution for unlinked study slices
  for (const occ of occurrences) {
    if (occ.status === 'skipped') continue;
    const targetMs = occ.plannedMinutes * 60_000;
    let currentMs = occurrenceAttributedMs.get(occ.id) ?? 0;
    if (currentMs >= targetMs) continue;

    for (const slice of periodSlices) {
      if (slice.localDate !== occ.date || slice.subjectId !== occ.subjectId) {
        continue;
      }
      const availMs = sliceRemainingMs.get(slice.sliceId) ?? 0;
      if (availMs <= 0) continue;

      const neededMs = Math.max(0, targetMs - currentMs);
      const takeMs = Math.min(availMs, neededMs);
      if (takeMs > 0) {
        currentMs += takeMs;
        occurrenceAttributedMs.set(occ.id, currentMs);
        sliceRemainingMs.set(slice.sliceId, availMs - takeMs);
      }
      if (currentMs >= targetMs) break;
    }
  }

  // Evaluate each occurrence
  const occurrenceEvaluations: OccurrenceEvaluationItem[] = [];
  let eligibleOccurrencesCount = 0;
  let completedOccurrencesCount = 0;
  let partialOccurrencesCount = 0;
  let missedOccurrencesCount = 0;
  let pendingOccurrencesCount = 0;
  let skippedOccurrencesCount = 0;
  let completedWithoutTimeLogCount = 0;
  let totalPlannedMinutes = 0;
  let totalMissedPlannedMinutes = 0;

  const plannedMinutesByDate = new Map<string, number>();
  for (const d of dates) {
    plannedMinutesByDate.set(d, 0);
  }

  for (const occ of occurrences) {
    if (occ.status === 'skipped') {
      skippedOccurrencesCount += 1;
      occurrenceEvaluations.push({
        occurrence: occ,
        attributedMinutes: 0,
        missingMinutes: 0,
        state: 'skipped',
        completedWithoutTimeLog: false,
      });
      continue;
    }

    eligibleOccurrencesCount += 1;
    totalPlannedMinutes += occ.plannedMinutes;
    plannedMinutesByDate.set(
      occ.date,
      (plannedMinutesByDate.get(occ.date) ?? 0) + occ.plannedMinutes,
    );

    const attrMs = occurrenceAttributedMs.get(occ.id) ?? 0;
    const attributedMinutes =
      attrMs > 0 ? Math.max(1, Math.round(attrMs / 60_000)) : 0;
    const completionThreshold = Math.max(1, Math.floor(occ.plannedMinutes * 0.8));

    let state: OccurrenceEvaluationItem['state'] = 'pending';
    let completedWithoutTimeLog = false;

    if (attributedMinutes >= completionThreshold) {
      state = 'completed';
      completedOccurrencesCount += 1;
    } else if (occ.status === 'completed') {
      state = 'completed';
      completedOccurrencesCount += 1;
      if (attributedMinutes === 0) {
        completedWithoutTimeLog = true;
        completedWithoutTimeLogCount += 1;
      }
    } else if (attributedMinutes > 0) {
      state = 'partial';
      partialOccurrencesCount += 1;
    } else if (occ.date < referenceDate || occ.status === 'missed') {
      state = 'missed';
      missedOccurrencesCount += 1;
    } else {
      state = 'pending';
      pendingOccurrencesCount += 1;
    }

    const isPastOrDue =
      occ.date <= referenceDate ||
      state === 'completed' ||
      state === 'partial' ||
      state === 'missed';

    const missingMinutes =
      isPastOrDue && !completedWithoutTimeLog
        ? Math.max(0, occ.plannedMinutes - attributedMinutes)
        : 0;

    totalMissedPlannedMinutes += missingMinutes;

    occurrenceEvaluations.push({
      occurrence: occ,
      attributedMinutes,
      missingMinutes,
      state,
      completedWithoutTimeLog,
    });
  }

  // Daily breakdown
  const dailyBreakdown: DayPlannedVsActualItem[] = dates.map((date) => {
    const daySlices = periodSlices.filter((s) => s.localDate === date);
    const dayTotals = sumSlicesMinutes(daySlices);
    const dayEvals = occurrenceEvaluations.filter(
      (ev) => ev.occurrence.date === date,
    );

    let dayPlanned = 0;
    let dayScheduledActual = 0;
    let dayMissed = 0;
    let dayEligibleCount = 0;
    let dayCompletedCount = 0;
    let dayPartialCount = 0;
    let dayMissedCount = 0;
    let daySkippedCount = 0;
    let dayAdherenceWeightSum = 0;

    for (const ev of dayEvals) {
      if (ev.state === 'skipped') {
        daySkippedCount += 1;
        continue;
      }
      dayEligibleCount += 1;
      dayPlanned += ev.occurrence.plannedMinutes;
      dayScheduledActual += Math.min(
        ev.occurrence.plannedMinutes,
        ev.attributedMinutes,
      );
      dayMissed += ev.missingMinutes;

      if (ev.state === 'completed') {
        dayCompletedCount += 1;
        dayAdherenceWeightSum += 1;
      } else if (ev.state === 'partial') {
        dayPartialCount += 1;
        dayAdherenceWeightSum += Math.min(
          0.95,
          ev.attributedMinutes / Math.max(1, ev.occurrence.plannedMinutes),
        );
      } else if (ev.state === 'missed') {
        dayMissedCount += 1;
      }
    }

    const actualMinutes = dayTotals.totalActualMinutes;
    const scheduledActualMinutes = Math.min(actualMinutes, dayScheduledActual);
    const unscheduledActualMinutes = Math.max(
      0,
      actualMinutes - scheduledActualMinutes,
    );
    const beyondPlanMinutes = Math.max(0, actualMinutes - dayPlanned);

    const adherencePercentage =
      dayEligibleCount > 0
        ? Math.round((dayAdherenceWeightSum / dayEligibleCount) * 100)
        : null;
    const completionPercentage =
      dayPlanned > 0 ? Math.round((actualMinutes / dayPlanned) * 100) : null;

    return {
      date,
      dayOfWeek: getIsoDayOfWeek(date),
      plannedMinutes: dayPlanned,
      timerMinutes: dayTotals.timerMinutes,
      manualMinutes: dayTotals.manualMinutes,
      actualMinutes,
      scheduledActualMinutes,
      unscheduledActualMinutes,
      beyondPlanMinutes,
      missedMinutes: dayMissed,
      sessionsCount: dayTotals.uniqueSessionsCount,
      eligibleOccurrencesCount: dayEligibleCount,
      completedOccurrencesCount: dayCompletedCount,
      partialOccurrencesCount: dayPartialCount,
      missedOccurrencesCount: dayMissedCount,
      skippedOccurrencesCount: daySkippedCount,
      adherencePercentage,
      completionPercentage,
    };
  });

  // Overall period totals
  const periodTotals = sumSlicesMinutes(periodSlices);
  const actualMinutes = periodTotals.totalActualMinutes;
  const timerMinutes = periodTotals.timerMinutes;
  const manualMinutes = periodTotals.manualMinutes;

  const totalScheduledActual = dailyBreakdown.reduce(
    (sum, d) => sum + d.scheduledActualMinutes,
    0,
  );
  const scheduledActualMinutes = Math.min(actualMinutes, totalScheduledActual);
  const unscheduledActualMinutes = Math.max(
    0,
    actualMinutes - scheduledActualMinutes,
  );
  const beyondPlanMinutes = Math.max(0, actualMinutes - totalPlannedMinutes);
  const netDifferenceMinutes = actualMinutes - totalPlannedMinutes;

  const timeCompletionPercentage =
    totalPlannedMinutes > 0
      ? Math.round((actualMinutes / totalPlannedMinutes) * 100)
      : null;

  let sessionAdherencePercentage: number | null = null;
  if (eligibleOccurrencesCount > 0) {
    let weightSum = 0;
    for (const ev of occurrenceEvaluations) {
      if (ev.state === 'skipped') continue;
      if (ev.state === 'completed') {
        weightSum += 1;
      } else if (ev.state === 'partial') {
        weightSum += Math.min(
          0.95,
          ev.attributedMinutes / Math.max(1, ev.occurrence.plannedMinutes),
        );
      }
    }
    sessionAdherencePercentage = Math.round(
      (weightSum / eligibleOccurrencesCount) * 100,
    );
  }

  // Subjects falling behind vs exceeding plan
  const bySubjectMap = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      colorKey: SubjectColorKey;
      iconKey: string;
      plannedMinutes: number;
      actualMs: number;
    }
  >();

  for (const ev of occurrenceEvaluations) {
    if (ev.state === 'skipped') continue;
    const occ = ev.occurrence;
    const meta = subjectCatalogMap?.get(occ.subjectId);
    const cur = bySubjectMap.get(occ.subjectId) ?? {
      subjectId: occ.subjectId,
      subjectName: meta?.name ?? occ.subjectName,
      colorKey: meta?.colorKey ?? occ.colorKey ?? 'sky',
      iconKey: meta?.iconKey ?? occ.iconKey ?? 'BookOpen',
      plannedMinutes: 0,
      actualMs: 0,
    };
    cur.plannedMinutes += occ.plannedMinutes;
    bySubjectMap.set(occ.subjectId, cur);
  }

  for (const slice of periodSlices) {
    const meta = subjectCatalogMap?.get(slice.subjectId);
    const cur = bySubjectMap.get(slice.subjectId) ?? {
      subjectId: slice.subjectId,
      subjectName: meta?.name ?? slice.subjectName,
      colorKey: meta?.colorKey ?? 'sky',
      iconKey: meta?.iconKey ?? 'BookOpen',
      plannedMinutes: 0,
      actualMs: 0,
    };
    cur.actualMs += slice.activeMs;
    bySubjectMap.set(slice.subjectId, cur);
  }

  const subjectsFallingBehind: SubjectPlannedVsActualGap[] = Array.from(
    bySubjectMap.values(),
  )
    .map((entry) => {
      const subjActual =
        entry.actualMs > 0
          ? Math.max(1, Math.round(entry.actualMs / 60_000))
          : 0;
      const deficitMinutes = Math.max(0, entry.plannedMinutes - subjActual);
      const surplusMinutes = Math.max(0, subjActual - entry.plannedMinutes);
      return {
        subjectId: entry.subjectId,
        subjectName: entry.subjectName,
        colorKey: entry.colorKey,
        iconKey: entry.iconKey,
        plannedMinutes: entry.plannedMinutes,
        actualMinutes: subjActual,
        deficitMinutes,
        surplusMinutes,
        completionPercentage:
          entry.plannedMinutes > 0
            ? Math.round((subjActual / entry.plannedMinutes) * 100)
            : null,
      };
    })
    .filter((item) => item.deficitMinutes > 0)
    .sort((a, b) => b.deficitMinutes - a.deficitMinutes);

  // Strongest adherence day (highest adherencePercentage with at least 1 eligible session or highest actualMinutes)
  let strongestAdherenceDay: DayPlannedVsActualItem | null = null;
  for (const day of dailyBreakdown) {
    if (day.actualMinutes <= 0 && day.completedOccurrencesCount <= 0) continue;
    if (!strongestAdherenceDay) {
      strongestAdherenceDay = day;
      continue;
    }
    const curScore =
      (day.adherencePercentage ?? 0) * 1000 + day.actualMinutes;
    const bestScore =
      (strongestAdherenceDay.adherencePercentage ?? 0) * 1000 +
      strongestAdherenceDay.actualMinutes;
    if (curScore > bestScore) {
      strongestAdherenceDay = day;
    }
  }

  return {
    summary: {
      plannedMinutes: totalPlannedMinutes,
      timerMinutes,
      manualMinutes,
      actualMinutes,
      scheduledActualMinutes,
      unscheduledActualMinutes,
      beyondPlanMinutes,
      missedPlannedMinutes: totalMissedPlannedMinutes,
      netDifferenceMinutes,
      timeCompletionPercentage,
      sessionAdherencePercentage,
      eligibleOccurrencesCount,
      completedOccurrencesCount,
      partialOccurrencesCount,
      missedOccurrencesCount,
      pendingOccurrencesCount,
      skippedOccurrencesCount,
      completedWithoutTimeLogCount,
      dailyBreakdown,
      subjectsFallingBehind,
      strongestAdherenceDay,
    },
    plannedMinutesByDate,
    occurrenceEvaluations,
  };
}
