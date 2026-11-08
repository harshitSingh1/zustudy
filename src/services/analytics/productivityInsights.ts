import { ROUTES } from '@/lib/constants/routes';
import type {
  PeriodComparisonSummary,
  PlannedVsActualSummary,
  ProductivityInsight,
  StudyPeriodDistributionItem,
  SubjectAnalyticsItem,
  WeekdayProductivityItem,
} from '@/types/domain';

export function generateProductivityInsights(params: {
  comparison: PeriodComparisonSummary;
  plannedVsActual: PlannedVsActualSummary;
  subjectAnalytics: SubjectAnalyticsItem[];
  studyPeriodDistribution: StudyPeriodDistributionItem[];
  weekdayProductivity: WeekdayProductivityItem[];
  currentStreakDays?: number;
  nextStreakMilestoneDays?: number;
}): ProductivityInsight[] {
  const {
    comparison,
    plannedVsActual,
    subjectAnalytics,
    studyPeriodDistribution,
    weekdayProductivity,
    currentStreakDays = 0,
    nextStreakMilestoneDays = 3,
  } = params;

  const insights: ProductivityInsight[] = [];
  const totalActualMinutes = comparison.currentMinutes;
  const hasPlannedOrActualData =
    totalActualMinutes > 0 ||
    plannedVsActual.plannedMinutes > 0 ||
    comparison.previousMinutes > 0;

  if (!hasPlannedOrActualData) {
    return [];
  }

  // 1. Period-over-Period Comparison Insight (safe from 0-base % distortion)
  if (
    comparison.direction === 'up' &&
    comparison.percentageChange !== null &&
    comparison.percentageChange > 0
  ) {
    insights.push({
      id: 'insight-period-up',
      key: 'period_comparison_up',
      tone: 'positive',
      titleKey: 'progress.insights.periodUp.title',
      descriptionKey: 'progress.insights.periodUp.description',
      params: {
        pct: Math.abs(comparison.percentageChange),
        currentMin: comparison.currentMinutes,
        prevMin: comparison.previousMinutes,
      },
      actionLabelKey: 'progress.insights.action.startFocus',
      actionRoute: ROUTES.focus,
    });
  } else if (comparison.direction === 'new_activity') {
    insights.push({
      id: 'insight-period-new',
      key: 'period_comparison_new',
      tone: 'positive',
      titleKey: 'progress.insights.periodNew.title',
      descriptionKey: 'progress.insights.periodNew.description',
      params: {
        currentMin: comparison.currentMinutes,
      },
      actionLabelKey: 'progress.insights.action.startFocus',
      actionRoute: ROUTES.focus,
    });
  } else if (
    comparison.direction === 'down' &&
    comparison.percentageChange !== null &&
    comparison.currentMinutes > 0
  ) {
    insights.push({
      id: 'insight-period-down',
      key: 'period_comparison_down',
      tone: 'neutral',
      titleKey: 'progress.insights.periodDown.title',
      descriptionKey: 'progress.insights.periodDown.description',
      params: {
        pct: Math.abs(comparison.percentageChange),
        currentMin: comparison.currentMinutes,
        prevMin: comparison.previousMinutes,
      },
      actionLabelKey: 'progress.insights.action.openPlanner',
      actionRoute: ROUTES.planner,
    });
  }

  // 2. Top Subject Share
  const activeSubjectsWithTime = subjectAnalytics.filter(
    (s) => s.actualMinutes > 0,
  );
  if (activeSubjectsWithTime.length > 0) {
    const topSubject = activeSubjectsWithTime[0];
    insights.push({
      id: `insight-top-subject-${topSubject.subjectId}`,
      key: 'top_subject_share',
      tone: 'positive',
      titleKey: 'progress.insights.topSubject.title',
      descriptionKey: 'progress.insights.topSubject.description',
      params: {
        subject: topSubject.subjectName,
        pct: topSubject.shareOfTotalStudyPercentage,
        minutes: topSubject.actualMinutes,
      },
      actionLabelKey: 'progress.insights.action.openSubject',
      actionRoute: topSubject.isArchivedOrDeleted
        ? ROUTES.subjects
        : `${ROUTES.subjects}/${encodeURIComponent(topSubject.subjectId)}`,
    });
  }

  // 3. Neglected High-Priority Subject Alert
  const neglectedHighPriority = subjectAnalytics.find(
    (s) =>
      s.isActive &&
      !s.isArchivedOrDeleted &&
      s.actualMinutes === 0 &&
      (s.priority === 'high' || s.plannedMinutes > 0),
  );
  if (neglectedHighPriority) {
    insights.push({
      id: `insight-neglected-${neglectedHighPriority.subjectId}`,
      key: 'neglected_high_priority_subject',
      tone: 'attention',
      titleKey: 'progress.insights.neglectedSubject.title',
      descriptionKey: 'progress.insights.neglectedSubject.description',
      params: {
        subject: neglectedHighPriority.subjectName,
        targetMin:
          neglectedHighPriority.plannedMinutes > 0
            ? neglectedHighPriority.plannedMinutes
            : neglectedHighPriority.dailyTargetMinutes,
      },
      actionLabelKey: 'progress.insights.action.studySubject',
      actionRoute: `${ROUTES.focus}?subjectId=${encodeURIComponent(
        neglectedHighPriority.subjectId,
      )}`,
    });
  }

  // 4. Planned vs. Actual Adherence Insight
  if (plannedVsActual.plannedMinutes > 0) {
    const adherencePct =
      plannedVsActual.sessionAdherencePercentage ??
      plannedVsActual.timeCompletionPercentage ??
      0;
    if (adherencePct >= 80) {
      insights.push({
        id: 'insight-adherence-strong',
        key: 'planned_vs_actual_strong',
        tone: 'positive',
        titleKey: 'progress.insights.adherenceStrong.title',
        descriptionKey: 'progress.insights.adherenceStrong.description',
        params: {
          pct: adherencePct,
          completed: plannedVsActual.completedOccurrencesCount,
          total: plannedVsActual.eligibleOccurrencesCount,
        },
        actionLabelKey: 'progress.insights.action.openTimetable',
        actionRoute: ROUTES.timetable,
      });
    } else if (plannedVsActual.missedPlannedMinutes >= 15) {
      insights.push({
        id: 'insight-adherence-gap',
        key: 'planned_vs_actual_gap',
        tone: 'attention',
        titleKey: 'progress.insights.adherenceGap.title',
        descriptionKey: 'progress.insights.adherenceGap.description',
        params: {
          missedMin: plannedVsActual.missedPlannedMinutes,
          plannedMin: plannedVsActual.plannedMinutes,
          actualMin: plannedVsActual.actualMinutes,
        },
        actionLabelKey: 'progress.insights.action.rebalancePlan',
        actionRoute: ROUTES.planner,
      });
    }
  }

  // 5. Strongest Study Time-of-Day Window
  const bestPeriod = [...studyPeriodDistribution]
    .filter((p) => p.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)[0];
  if (bestPeriod && totalActualMinutes >= 15) {
    insights.push({
      id: `insight-best-period-${bestPeriod.period}`,
      key: 'strongest_time_of_day',
      tone: 'positive',
      titleKey: 'progress.insights.strongestPeriod.title',
      descriptionKey: 'progress.insights.strongestPeriod.description',
      params: {
        period: bestPeriod.period,
        pct: bestPeriod.percentage,
        minutes: bestPeriod.minutes,
      },
      actionLabelKey: 'progress.insights.action.openTimetable',
      actionRoute: ROUTES.timetable,
    });
  }

  // 6. Weekday vs. Weekend Consistency Pattern
  const weekdayMinutes = weekdayProductivity
    .filter((w) => w.dayOfWeek >= 1 && w.dayOfWeek <= 5)
    .reduce((sum, w) => sum + w.totalMinutes, 0);
  const weekendMinutes = weekdayProductivity
    .filter((w) => w.dayOfWeek >= 6)
    .reduce((sum, w) => sum + w.totalMinutes, 0);

  if (weekdayMinutes + weekendMinutes >= 30) {
    insights.push({
      id: 'insight-weekday-weekend',
      key: 'weekday_weekend_pattern',
      tone: 'neutral',
      titleKey: 'progress.insights.weekdayWeekend.title',
      descriptionKey: 'progress.insights.weekdayWeekend.description',
      params: {
        weekdayMin: weekdayMinutes,
        weekendMin: weekendMinutes,
      },
      actionLabelKey: 'progress.insights.action.openPlanner',
      actionRoute: ROUTES.planner,
    });
  }

  // 7. Topic Revision Reminder
  const revisionSubject = subjectAnalytics.find(
    (s) => !s.isArchivedOrDeleted && s.topicProgress.needsRevisionTopics > 0,
  );
  if (revisionSubject) {
    insights.push({
      id: `insight-revision-${revisionSubject.subjectId}`,
      key: 'topic_revision_reminder',
      tone: 'attention',
      titleKey: 'progress.insights.revisionReminder.title',
      descriptionKey: 'progress.insights.revisionReminder.description',
      params: {
        subject: revisionSubject.subjectName,
        count: revisionSubject.topicProgress.needsRevisionTopics,
      },
      actionLabelKey: 'progress.insights.action.openSubject',
      actionRoute: `${ROUTES.subjects}/${encodeURIComponent(
        revisionSubject.subjectId,
      )}`,
    });
  }

  // 8. Authoritative Streak Momentum Insight
  if (currentStreakDays > 0) {
    insights.push({
      id: `insight-streak-momentum-${currentStreakDays}`,
      key: 'streak_momentum',
      tone: 'positive',
      titleKey: 'consistency.insights.streakMomentum.title',
      descriptionKey: 'consistency.insights.streakMomentum.description',
      params: {
        streak: currentStreakDays,
        milestone: nextStreakMilestoneDays,
      },
      actionLabelKey: 'consistency.missions.action.openConsistency',
      actionRoute: ROUTES.consistency,
    });
  }

  return insights.slice(0, 6);
}

