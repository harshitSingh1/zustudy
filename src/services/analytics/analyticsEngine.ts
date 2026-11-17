import { format } from 'date-fns';
import {
  addDaysToDateKey,
  computePeriodComparison,
  enumerateDateRange,
  formatLocalDateKey,
  getIsoWeekBounds,
  getMonthBounds,
  isValidDateKey,
  resolveAnalyticsDateRange,
} from '@/services/analytics/dateRangeUtils';
import { computePlannedVsActualAnalytics } from '@/services/analytics/plannedActualCalculator';
import { generateProductivityInsights } from '@/services/analytics/productivityInsights';
import {
  buildActivityHeatmapCells,
  computeStudyPeriodDistribution,
  computeStudyStreaks,
  computeWeekdayProductivity,
  filterSlicesForDateRange,
  sumSlicesMinutes,
} from '@/services/analytics/studyTimeAggregator';
import { computeSubjectAnalytics } from '@/services/analytics/subjectAnalytics';
import { buildMergedNormalizedStudySlices } from '@/services/studyTracking/studyGoalEngine';
import type {
  AnalyticsPeriodPreset,
  ComebackModeState,
  ConsistencyPreferences,
  DailyReportData,
  DailyTimelineEntry,
  GoalProgressSummary,
  GoalRecord,
  MonthlyReportData,
  MonthlyWeekBucket,
  NormalizedStudySlice,
  PeriodKpiSummary,
  ProgressAnalyticsSnapshot,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudyActivityRecord,
  SubjectAnalyticsItem,
  SubjectColorKey,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
  WeeklyReportData,
} from '@/types/domain';

export interface AnalyticsEngineInput {
  preset: AnalyticsPeriodPreset;
  customStartDate?: string;
  customEndDate?: string;
  referenceDateKey?: string;
  reportDateKey?: string;
  reportWeekDateKey?: string;
  reportMonthKey?: string;
  sessions: RecordedStudySession[];
  activityRecords?: StudyActivityRecord[];
  masterBlocks: TimetableSessionBlock[];
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  profile: StudentOnboardingProfile | null;
  consistencyPreferences?: ConsistencyPreferences | null;
  comebackState?: ComebackModeState | null;
  goals?: GoalRecord[];
}


function buildSubjectLookupMap(
  subjects: SubjectRecord[],
  profile: StudentOnboardingProfile | null,
): Map<string, { name: string; colorKey: SubjectColorKey; iconKey: string }> {
  const map = new Map<
    string,
    { name: string; colorKey: SubjectColorKey; iconKey: string }
  >();
  for (const subj of subjects) {
    map.set(subj.id, {
      name: subj.name,
      colorKey: subj.colorKey,
      iconKey: subj.iconKey,
    });
  }
  if (profile?.subjects) {
    for (const subj of profile.subjects) {
      if (!map.has(subj.id)) {
        map.set(subj.id, {
          name: subj.name,
          colorKey: subj.colorKey,
          iconKey: subj.iconKey,
        });
      }
    }
  }
  return map;
}

/**
 * Computes a complete Daily Report for a specific YYYY-MM-DD date.
 */
export function computeDailyReportData(params: {
  dateKey: string;
  referenceDateKey: string;
  allSlices: NormalizedStudySlice[];
  masterBlocks: TimetableSessionBlock[];
  subjects: SubjectRecord[];
  profile: StudentOnboardingProfile | null;
}): DailyReportData {
  const {
    dateKey,
    referenceDateKey,
    allSlices,
    masterBlocks,
    subjects,
    profile,
  } = params;

  const safeDate = isValidDateKey(dateKey) ? dateKey : referenceDateKey;
  const subjectLookup = buildSubjectLookupMap(subjects, profile);
  const daySlices = filterSlicesForDateRange(allSlices, safeDate, safeDate);

  const pva = computePlannedVsActualAnalytics(
    masterBlocks,
    daySlices,
    safeDate,
    safeDate,
    referenceDateKey,
    subjectLookup,
  );

  const dayTotals = sumSlicesMinutes(daySlices);
  const dailyGoalMinutes = Math.max(
    0,
    profile?.goals?.dailyStudyMinutes ?? 0,
  );
  const goalCompletionPercentage =
    dailyGoalMinutes > 0
      ? Math.round((dayTotals.totalActualMinutes / dailyGoalMinutes) * 100)
      : null;

  const periodDistribution = computeStudyPeriodDistribution(daySlices);
  const strongestStudyPeriod =
    [...periodDistribution]
      .filter((p) => p.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes)[0] ?? null;

  // Subject breakdown for the day
  const bySubject = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      colorKey: SubjectColorKey;
      iconKey: string;
      timerMs: number;
      manualMs: number;
      plannedMinutes: number;
    }
  >();

  for (const slice of daySlices) {
    const meta = subjectLookup.get(slice.subjectId);
    const cur = bySubject.get(slice.subjectId) ?? {
      subjectId: slice.subjectId,
      subjectName: meta?.name ?? slice.subjectName,
      colorKey: meta?.colorKey ?? 'sky',
      iconKey: meta?.iconKey ?? 'BookOpen',
      timerMs: 0,
      manualMs: 0,
      plannedMinutes: 0,
    };
    if (slice.recordingMethod === 'timer') {
      cur.timerMs += slice.activeMs;
    } else {
      cur.manualMs += slice.activeMs;
    }
    bySubject.set(slice.subjectId, cur);
  }

  for (const ev of pva.occurrenceEvaluations) {
    if (ev.state === 'skipped') continue;
    const occ = ev.occurrence;
    const meta = subjectLookup.get(occ.subjectId);
    const cur = bySubject.get(occ.subjectId) ?? {
      subjectId: occ.subjectId,
      subjectName: meta?.name ?? occ.subjectName,
      colorKey: meta?.colorKey ?? occ.colorKey ?? 'sky',
      iconKey: meta?.iconKey ?? occ.iconKey ?? 'BookOpen',
      timerMs: 0,
      manualMs: 0,
      plannedMinutes: 0,
    };
    cur.plannedMinutes += occ.plannedMinutes;
    bySubject.set(occ.subjectId, cur);
  }

  const rawSubjectBreakdown = Array.from(bySubject.values()).map((item) => {
    const timerMinutes =
      item.timerMs > 0 ? Math.max(1, Math.round(item.timerMs / 60_000)) : 0;
    const manualMinutes =
      item.manualMs > 0 ? Math.max(1, Math.round(item.manualMs / 60_000)) : 0;
    const actualMinutes = timerMinutes + manualMinutes;
    return {
      subjectId: item.subjectId,
      subjectName: item.subjectName,
      colorKey: item.colorKey,
      iconKey: item.iconKey,
      actualMinutes,
      timerMinutes,
      manualMinutes,
      plannedMinutes: item.plannedMinutes,
      percentage: 0,
    };
  });

  const totalSubjActual = rawSubjectBreakdown.reduce(
    (sum, s) => sum + s.actualMinutes,
    0,
  );

  const subjectBreakdown = rawSubjectBreakdown
    .map((s) => ({
      ...s,
      percentage:
        totalSubjActual > 0
          ? Math.round((s.actualMinutes / totalSubjActual) * 100)
          : 0,
    }))
    .sort((a, b) => b.actualMinutes - a.actualMinutes || b.plannedMinutes - a.plannedMinutes);

  // Chronological timeline combining recorded sessions and planned occurrences
  const timeline: DailyTimelineEntry[] = [];

  for (const slice of daySlices) {
    const meta = subjectLookup.get(slice.subjectId);
    const startMs = Date.parse(slice.startedAt);
    const endMs = Date.parse(slice.endedAt);
    const startLabel = Number.isFinite(startMs)
      ? format(new Date(startMs), 'HH:mm')
      : '09:00';
    const endLabel = Number.isFinite(endMs)
      ? format(new Date(endMs), 'HH:mm')
      : '10:00';
    const durationMinutes = Math.max(1, Math.round(slice.activeMs / 60_000));

    timeline.push({
      id: slice.sliceId,
      kind: 'recorded_session',
      title: slice.sessionTitle,
      subjectId: slice.subjectId,
      subjectName: meta?.name ?? slice.subjectName,
      colorKey: meta?.colorKey ?? 'sky',
      iconKey: meta?.iconKey ?? 'BookOpen',
      topicTitle: slice.topicTitle,
      startTimeLabel: startLabel,
      endTimeLabel: endLabel,
      durationMinutes,
      recordingMethod: slice.recordingMethod,
      timerMode: slice.timerMode,
      studyPeriod: slice.studyPeriod,
    });
  }

  for (const ev of pva.occurrenceEvaluations) {
    const occ = ev.occurrence;
    const meta = subjectLookup.get(occ.subjectId);
    timeline.push({
      id: `occ-${occ.id}`,
      kind: 'planned_occurrence',
      title: occ.title || occ.subjectName,
      subjectId: occ.subjectId,
      subjectName: meta?.name ?? occ.subjectName,
      colorKey: meta?.colorKey ?? occ.colorKey ?? 'sky',
      iconKey: meta?.iconKey ?? occ.iconKey ?? 'BookOpen',
      topicTitle: occ.topicTitle,
      startTimeLabel: occ.startTime,
      endTimeLabel: occ.endTime,
      durationMinutes: ev.attributedMinutes,
      plannedMinutes: occ.plannedMinutes,
      occurrenceStatus: occ.status,
    });
  }

  timeline.sort((a, b) => a.startTimeLabel.localeCompare(b.startTimeLabel));

  // Missed or partially completed occurrences
  const missedOrPartialOccurrences: DailyReportData['missedOrPartialOccurrences'] =
    [];
  for (const ev of pva.occurrenceEvaluations) {
    if (
      ev.state === 'missed' ||
      ev.state === 'partial' ||
      ev.completedWithoutTimeLog
    ) {
      const occ = ev.occurrence;
      const meta = subjectLookup.get(occ.subjectId);
      missedOrPartialOccurrences.push({
        occurrenceId: occ.id,
        title: occ.title || occ.subjectName,
        subjectId: occ.subjectId,
        subjectName: meta?.name ?? occ.subjectName,
        colorKey: meta?.colorKey ?? occ.colorKey ?? 'sky',
        startTime: occ.startTime,
        endTime: occ.endTime,
        plannedMinutes: occ.plannedMinutes,
        actualMinutes: ev.attributedMinutes,
        status: ev.completedWithoutTimeLog
          ? 'completed_unlogged'
          : ev.state === 'partial'
            ? 'partial'
            : 'missed',
      });
    }
  }

  return {
    date: safeDate,
    actualMinutes: dayTotals.totalActualMinutes,
    timerMinutes: dayTotals.timerMinutes,
    manualMinutes: dayTotals.manualMinutes,
    plannedMinutes: pva.summary.plannedMinutes,
    dailyGoalMinutes,
    goalCompletionPercentage,
    adherencePercentage: pva.summary.sessionAdherencePercentage,
    sessionsCompletedCount: dayTotals.uniqueSessionsCount,
    timerSessionsCount: dayTotals.timerSessionsCount,
    manualSessionsCount: dayTotals.manualSessionsCount,
    eligibleOccurrencesCount: pva.summary.eligibleOccurrencesCount,
    completedOccurrencesCount: pva.summary.completedOccurrencesCount,
    partialOccurrencesCount: pva.summary.partialOccurrencesCount,
    missedOccurrencesCount: pva.summary.missedOccurrencesCount,
    strongestStudyPeriod,
    periodDistribution,
    subjectBreakdown,
    timeline,
    missedOrPartialOccurrences,
  };
}

/**
 * Computes a complete Weekly Report (Monday..Sunday) for the week containing `weekAnchorDateKey`.
 */
export function computeWeeklyReportData(params: {
  weekAnchorDateKey: string;
  referenceDateKey: string;
  allSlices: NormalizedStudySlice[];
  masterBlocks: TimetableSessionBlock[];
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  profile: StudentOnboardingProfile | null;
}): WeeklyReportData {
  const {
    weekAnchorDateKey,
    referenceDateKey,
    allSlices,
    masterBlocks,
    subjects,
    topics,
    profile,
  } = params;

  const safeAnchor = isValidDateKey(weekAnchorDateKey)
    ? weekAnchorDateKey
    : referenceDateKey;
  const { weekStartDate, weekEndDate } = getIsoWeekBounds(safeAnchor);
  const prevWeekStart = addDaysToDateKey(weekStartDate, -7);
  const prevWeekEnd = addDaysToDateKey(weekEndDate, -7);

  const weekRange = resolveAnalyticsDateRange(
    'custom',
    referenceDateKey,
    weekStartDate,
    weekEndDate,
  );

  const weekSlices = filterSlicesForDateRange(
    allSlices,
    weekStartDate,
    weekEndDate,
  );
  const prevWeekSlices = filterSlicesForDateRange(
    allSlices,
    prevWeekStart,
    prevWeekEnd,
  );

  const subjectLookup = buildSubjectLookupMap(subjects, profile);
  const pva = computePlannedVsActualAnalytics(
    masterBlocks,
    weekSlices,
    weekStartDate,
    weekEndDate,
    referenceDateKey,
    subjectLookup,
  );

  const weekTotals = sumSlicesMinutes(weekSlices);
  const prevWeekTotals = sumSlicesMinutes(prevWeekSlices);

  const subjectBreakdown = computeSubjectAnalytics({
    subjects,
    onboardingSubjects: profile?.subjects,
    topics,
    periodSlices: weekSlices,
    previousPeriodSlices: prevWeekSlices,
    allHistoricalSlices: allSlices,
    occurrenceEvaluations: pva.occurrenceEvaluations,
    elapsedCalendarDays: weekRange.elapsedCalendarDays,
  });

  const activeDaysCount = pva.summary.dailyBreakdown.filter(
    (d) => d.actualMinutes > 0,
  ).length;
  const dailyAverageMinutes = Math.round(
    weekTotals.totalActualMinutes / Math.max(1, weekRange.elapsedCalendarDays),
  );

  const weeklyGoalMinutes = Math.max(
    0,
    profile?.goals?.weeklyStudyMinutes ??
      (profile?.goals?.dailyStudyMinutes
        ? profile.goals.dailyStudyMinutes * 7
        : 0),
  );
  const goalCompletionPercentage =
    weeklyGoalMinutes > 0
      ? Math.round((weekTotals.totalActualMinutes / weeklyGoalMinutes) * 100)
      : null;

  const mostProductiveDay =
    [...pva.summary.dailyBreakdown]
      .filter((d) => d.actualMinutes > 0)
      .sort((a, b) => b.actualMinutes - a.actualMinutes)[0] ?? null;

  return {
    weekStartDate,
    weekEndDate,
    totalActualMinutes: weekTotals.totalActualMinutes,
    timerMinutes: weekTotals.timerMinutes,
    manualMinutes: weekTotals.manualMinutes,
    plannedMinutes: pva.summary.plannedMinutes,
    dailyAverageMinutes,
    activeDaysCount,
    sessionsCompletedCount: weekTotals.uniqueSessionsCount,
    weeklyGoalMinutes,
    goalCompletionPercentage,
    adherencePercentage: pva.summary.sessionAdherencePercentage,
    mostProductiveDay,
    dailyItems: pva.summary.dailyBreakdown,
    subjectBreakdown,
    comparisonWithPreviousWeek: computePeriodComparison(
      weekTotals.totalActualMinutes,
      prevWeekTotals.totalActualMinutes,
    ),
  };
}

/**
 * Computes a complete Monthly Report for `monthKey` (`YYYY-MM`).
 */
export function computeMonthlyReportData(params: {
  monthKey: string;
  referenceDateKey: string;
  allSlices: NormalizedStudySlice[];
  masterBlocks: TimetableSessionBlock[];
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  profile: StudentOnboardingProfile | null;
}): MonthlyReportData {
  const {
    monthKey,
    referenceDateKey,
    allSlices,
    masterBlocks,
    subjects,
    topics,
    profile,
  } = params;

  const bounds = getMonthBounds(monthKey || referenceDateKey);
  const monthRange = resolveAnalyticsDateRange(
    'custom',
    referenceDateKey,
    bounds.startDate,
    bounds.endDate,
  );

  const monthSlices = filterSlicesForDateRange(
    allSlices,
    bounds.startDate,
    bounds.endDate,
  );
  const prevMonthSlices = filterSlicesForDateRange(
    allSlices,
    bounds.previousStartDate,
    bounds.previousEndDate,
  );

  const subjectLookup = buildSubjectLookupMap(subjects, profile);
  const pva = computePlannedVsActualAnalytics(
    masterBlocks,
    monthSlices,
    bounds.startDate,
    bounds.endDate,
    referenceDateKey,
    subjectLookup,
  );

  const monthTotals = sumSlicesMinutes(monthSlices);
  const prevMonthTotals = sumSlicesMinutes(prevMonthSlices);

  const subjectBreakdown = computeSubjectAnalytics({
    subjects,
    onboardingSubjects: profile?.subjects,
    topics,
    periodSlices: monthSlices,
    previousPeriodSlices: prevMonthSlices,
    allHistoricalSlices: allSlices,
    occurrenceEvaluations: pva.occurrenceEvaluations,
    elapsedCalendarDays: monthRange.elapsedCalendarDays,
  });

  const heatmapCells = buildActivityHeatmapCells(
    bounds.startDate,
    bounds.endDate,
    referenceDateKey,
    monthSlices,
    pva.plannedMinutesByDate,
  );

  const activeStudyDaysCount = heatmapCells.filter(
    (c) => c.actualMinutes > 0,
  ).length;
  const dailyAverageMinutes = Math.round(
    monthTotals.totalActualMinutes /
      Math.max(1, monthRange.elapsedCalendarDays),
  );

  const dailyGoal = Math.max(0, profile?.goals?.dailyStudyMinutes ?? 0);
  const monthlyGoalMinutes = dailyGoal * monthRange.totalCalendarDays;
  const goalCompletionPercentage =
    monthlyGoalMinutes > 0
      ? Math.round((monthTotals.totalActualMinutes / monthlyGoalMinutes) * 100)
      : null;

  // Group month dates into 7-day weekly buckets (Weeks 1..5)
  const allMonthDates = enumerateDateRange(bounds.startDate, bounds.endDate);
  const weeklyBreakdown: MonthlyWeekBucket[] = [];
  for (let i = 0; i < allMonthDates.length; i += 7) {
    const chunk = allMonthDates.slice(i, i + 7);
    const wStart = chunk[0];
    const wEnd = chunk[chunk.length - 1];
    const wSlices = filterSlicesForDateRange(monthSlices, wStart, wEnd);
    const wTotals = sumSlicesMinutes(wSlices);
    let wPlanned = 0;
    let wActiveDays = 0;
    for (const d of chunk) {
      wPlanned += pva.plannedMinutesByDate.get(d) ?? 0;
      if (wSlices.some((s) => s.localDate === d && s.activeMs > 0)) {
        wActiveDays += 1;
      }
    }
    weeklyBreakdown.push({
      weekIndex: weeklyBreakdown.length + 1,
      startDate: wStart,
      endDate: wEnd,
      actualMinutes: wTotals.totalActualMinutes,
      plannedMinutes: wPlanned,
      sessionsCount: wTotals.uniqueSessionsCount,
      activeDaysCount: wActiveDays,
    });
  }

  return {
    monthKey: bounds.monthKey,
    startDate: bounds.startDate,
    endDate: bounds.endDate,
    totalCalendarDays: monthRange.totalCalendarDays,
    elapsedCalendarDays: monthRange.elapsedCalendarDays,
    totalActualMinutes: monthTotals.totalActualMinutes,
    timerMinutes: monthTotals.timerMinutes,
    manualMinutes: monthTotals.manualMinutes,
    plannedMinutes: pva.summary.plannedMinutes,
    dailyAverageMinutes,
    activeStudyDaysCount,
    totalSessionsCount: monthTotals.uniqueSessionsCount,
    monthlyGoalMinutes,
    goalCompletionPercentage,
    adherencePercentage: pva.summary.sessionAdherencePercentage,
    weeklyBreakdown,
    heatmapCells,
    subjectBreakdown,
    comparisonWithPreviousMonth: computePeriodComparison(
      monthTotals.totalActualMinutes,
      prevMonthTotals.totalActualMinutes,
    ),
  };
}

/**
 * Computes Goal Progress Summary across Daily, Weekly, Selected Period, and Per-Subject Targets.
 */
export function computeGoalProgressSummary(params: {
  profile: StudentOnboardingProfile | null;
  subjectAnalytics: SubjectAnalyticsItem[];
  allSlices: NormalizedStudySlice[];
  referenceDateKey: string;
  periodElapsedDays: number;
  periodActualMinutes: number;
}): GoalProgressSummary {
  const {
    profile,
    subjectAnalytics,
    allSlices,
    referenceDateKey,
    periodElapsedDays,
    periodActualMinutes,
  } = params;

  const dailyGoalMinutes = Math.max(0, profile?.goals?.dailyStudyMinutes ?? 0);
  const weeklyGoalMinutes = Math.max(
    0,
    profile?.goals?.weeklyStudyMinutes ?? 0,
  );
  const hasConfiguredGoals = dailyGoalMinutes > 0 || weeklyGoalMinutes > 0;

  const todaySlices = filterSlicesForDateRange(
    allSlices,
    referenceDateKey,
    referenceDateKey,
  );
  const todayActualMinutes = sumSlicesMinutes(todaySlices).totalActualMinutes;
  const dailyRemainingMinutes = Math.max(
    0,
    dailyGoalMinutes - todayActualMinutes,
  );
  const dailyCompletionPercentage =
    dailyGoalMinutes > 0
      ? Math.round((todayActualMinutes / dailyGoalMinutes) * 100)
      : null;

  const { weekStartDate, weekEndDate } = getIsoWeekBounds(referenceDateKey);
  const thisWeekSlices = filterSlicesForDateRange(
    allSlices,
    weekStartDate,
    weekEndDate,
  );
  const thisWeekActualMinutes =
    sumSlicesMinutes(thisWeekSlices).totalActualMinutes;
  const weeklyRemainingMinutes = Math.max(
    0,
    weeklyGoalMinutes - thisWeekActualMinutes,
  );
  const weeklyCompletionPercentage =
    weeklyGoalMinutes > 0
      ? Math.round((thisWeekActualMinutes / weeklyGoalMinutes) * 100)
      : null;

  const periodTargetMinutes =
    dailyGoalMinutes > 0
      ? dailyGoalMinutes * Math.max(1, periodElapsedDays)
      : weeklyGoalMinutes > 0
        ? Math.round((weeklyGoalMinutes / 7) * Math.max(1, periodElapsedDays))
        : 0;
  const periodRemainingMinutes = Math.max(
    0,
    periodTargetMinutes - periodActualMinutes,
  );
  const periodCompletionPercentage =
    periodTargetMinutes > 0
      ? Math.round((periodActualMinutes / periodTargetMinutes) * 100)
      : null;

  const subjectTargets = subjectAnalytics
    .filter((s) => s.isActive && !s.isArchivedOrDeleted && s.dailyTargetMinutes > 0)
    .map((s) => {
      const subjPeriodTarget =
        s.dailyTargetMinutes * Math.max(1, periodElapsedDays);
      const remainingMinutes = Math.max(0, subjPeriodTarget - s.actualMinutes);
      const completionPercentage =
        subjPeriodTarget > 0
          ? Math.round((s.actualMinutes / subjPeriodTarget) * 100)
          : null;
      return {
        subjectId: s.subjectId,
        subjectName: s.subjectName,
        colorKey: s.colorKey,
        dailyTargetMinutes: s.dailyTargetMinutes,
        periodTargetMinutes: subjPeriodTarget,
        periodActualMinutes: s.actualMinutes,
        remainingMinutes,
        completionPercentage,
      };
    });

  return {
    hasConfiguredGoals,
    primaryGoal: profile?.goals?.primaryGoal ?? null,
    customGoalNote: profile?.goals?.customGoalNote,
    dailyGoalMinutes,
    todayActualMinutes,
    dailyRemainingMinutes,
    dailyCompletionPercentage,
    weeklyGoalMinutes,
    thisWeekActualMinutes,
    weeklyRemainingMinutes,
    weeklyCompletionPercentage,
    periodTargetMinutes,
    periodActualMinutes,
    periodRemainingMinutes,
    periodCompletionPercentage,
    subjectTargets,
  };
}

/**
 * Primary Analytics Engine entrypoint: computes the complete `ProgressAnalyticsSnapshot`.
 */
export function computeProgressAnalyticsSnapshot(
  input: AnalyticsEngineInput,
): ProgressAnalyticsSnapshot {
  const referenceDateKey =
    input.referenceDateKey && isValidDateKey(input.referenceDateKey)
      ? input.referenceDateKey
      : formatLocalDateKey(new Date());

  const range = resolveAnalyticsDateRange(
    input.preset,
    referenceDateKey,
    input.customStartDate,
    input.customEndDate,
  );

  // Normalize, deduplicate, and split sessions + activity records across local midnight
  const { combinedSlices: allValidSlices } = buildMergedNormalizedStudySlices({
    recordedSessions: input.sessions,
    activityRecords: input.activityRecords ?? [],
    subjects: input.subjects,
    profile: input.profile,
    referenceDateKey,
  });

  const periodSlices = filterSlicesForDateRange(
    allValidSlices,
    range.startDate,
    range.endDate,
  );
  const previousPeriodSlices = filterSlicesForDateRange(
    allValidSlices,
    range.previousStartDate,
    range.previousEndDate,
  );

  const subjectLookup = buildSubjectLookupMap(input.subjects, input.profile);
  const pvaResult = computePlannedVsActualAnalytics(
    input.masterBlocks,
    periodSlices,
    range.startDate,
    range.endDate,
    referenceDateKey,
    subjectLookup,
  );

  const periodTotals = sumSlicesMinutes(periodSlices);
  const prevTotals = sumSlicesMinutes(previousPeriodSlices);

  const streaks = computeStudyStreaks(
    allValidSlices,
    referenceDateKey,
    range.startDate,
    range.endDate,
    input.consistencyPreferences,
    input.comebackState,
    input.goals,
    input.profile,
  );

  const activeStudyDaysCount = new Set(
    periodSlices.map((s) => s.localDate),
  ).size;

  const dailyAverageMinutes = Math.round(
    periodTotals.totalActualMinutes / Math.max(1, range.elapsedCalendarDays),
  );
  const activeDayAverageMinutes =
    activeStudyDaysCount > 0
      ? Math.round(periodTotals.totalActualMinutes / activeStudyDaysCount)
      : 0;

  const subjectAnalytics = computeSubjectAnalytics({
    subjects: input.subjects,
    onboardingSubjects: input.profile?.subjects,
    topics: input.topics,
    periodSlices,
    previousPeriodSlices,
    allHistoricalSlices: allValidSlices,
    occurrenceEvaluations: pvaResult.occurrenceEvaluations,
    elapsedCalendarDays: range.elapsedCalendarDays,
  });

  const goalProgress = computeGoalProgressSummary({
    profile: input.profile,
    subjectAnalytics,
    allSlices: allValidSlices,
    referenceDateKey,
    periodElapsedDays: range.elapsedCalendarDays,
    periodActualMinutes: periodTotals.totalActualMinutes,
  });

  const kpis: PeriodKpiSummary = {
    totalActualMinutes: periodTotals.totalActualMinutes,
    totalActualMs: periodTotals.totalActualMs,
    timerMinutes: periodTotals.timerMinutes,
    engagementMinutes: periodTotals.engagementMinutes,
    manualMinutes: periodTotals.manualMinutes,
    manualCompletionCreditMinutes: periodTotals.manualCompletionCreditMinutes,
    measuredStudyMinutes: periodTotals.measuredStudyMinutes,
    totalBreakMinutes: periodTotals.totalBreakMinutes,
    totalPausedMinutes: periodTotals.totalPausedMinutes,
    dailyAverageMinutes,
    activeDayAverageMinutes,
    activeStudyDaysCount,
    elapsedCalendarDays: range.elapsedCalendarDays,
    totalCalendarDays: range.totalCalendarDays,
    totalSessionsCount: periodTotals.uniqueSessionsCount,
    timerSessionsCount: periodTotals.timerSessionsCount,
    manualSessionsCount: periodTotals.manualSessionsCount,
    completedSessionsCount: periodTotals.completedSessionsCount,
    interruptedSessionsCount: periodTotals.interruptedSessionsCount,
    goalTargetMinutes: goalProgress.periodTargetMinutes,
    goalCompletionPercentage: goalProgress.periodCompletionPercentage,
    hasConfiguredGoal: goalProgress.hasConfiguredGoals,
    timetableAdherencePercentage: pvaResult.summary.sessionAdherencePercentage,
    eligiblePlannedSessionsCount: pvaResult.summary.eligibleOccurrencesCount,
    completedPlannedSessionsCount: pvaResult.summary.completedOccurrencesCount,
    currentStreakDays: streaks.currentStreakDays,
    longestStreakDaysInPeriod: streaks.longestStreakDaysInPeriod,
    longestStreakDaysAllTime: streaks.longestStreakDaysAllTime,
    qualifyingStudyDaysCount: streaks.qualifyingStudyDaysCount,
    eligibleStudyDaysCount: streaks.eligibleStudyDaysCount,
    consistencyPercentage: streaks.consistencyPercentage,
    nextStreakMilestoneDays: streaks.nextStreakMilestoneDays,
    hasHistoricalActivity: streaks.hasHistoricalActivity,
  };

  const weekdayProductivity = computeWeekdayProductivity(
    range.startDate,
    range.endDate,
    referenceDateKey,
    periodSlices,
    pvaResult.plannedMinutesByDate,
  );

  const studyPeriodDistribution = computeStudyPeriodDistribution(periodSlices);

  const heatmapCells = buildActivityHeatmapCells(
    range.startDate,
    range.endDate,
    referenceDateKey,
    periodSlices,
    pvaResult.plannedMinutesByDate,
  );

  const comparisonWithPreviousPeriod = computePeriodComparison(
    periodTotals.totalActualMinutes,
    prevTotals.totalActualMinutes,
  );

  const insights = generateProductivityInsights({
    comparison: comparisonWithPreviousPeriod,
    plannedVsActual: pvaResult.summary,
    subjectAnalytics,
    studyPeriodDistribution,
    weekdayProductivity,
    currentStreakDays: streaks.currentStreakDays,
    nextStreakMilestoneDays: streaks.nextStreakMilestoneDays,
  });


  const dailyReport = computeDailyReportData({
    dateKey: input.reportDateKey || referenceDateKey,
    referenceDateKey,
    allSlices: allValidSlices,
    masterBlocks: input.masterBlocks,
    subjects: input.subjects,
    profile: input.profile,
  });

  const weeklyReport = computeWeeklyReportData({
    weekAnchorDateKey: input.reportWeekDateKey || referenceDateKey,
    referenceDateKey,
    allSlices: allValidSlices,
    masterBlocks: input.masterBlocks,
    subjects: input.subjects,
    topics: input.topics,
    profile: input.profile,
  });

  const monthlyReport = computeMonthlyReportData({
    monthKey: input.reportMonthKey || referenceDateKey.slice(0, 7),
    referenceDateKey,
    allSlices: allValidSlices,
    masterBlocks: input.masterBlocks,
    subjects: input.subjects,
    topics: input.topics,
    profile: input.profile,
  });

  const hasAnyHistoricalData =
    allValidSlices.length > 0 || input.masterBlocks.length > 0;
  const hasPeriodActivity =
    periodTotals.totalActualMinutes > 0 ||
    pvaResult.summary.eligibleOccurrencesCount > 0;

  return {
    range,
    kpis,
    plannedVsActual: pvaResult.summary,
    subjectAnalytics,
    weekdayProductivity,
    studyPeriodDistribution,
    heatmapCells,
    goalProgress,
    insights,
    comparisonWithPreviousPeriod,
    dailyReport,
    weeklyReport,
    monthlyReport,
    hasAnyHistoricalData,
    hasPeriodActivity,
  };
}
