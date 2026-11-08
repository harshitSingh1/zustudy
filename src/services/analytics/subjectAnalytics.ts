import { sumSlicesMinutes } from '@/services/analytics/studyTimeAggregator';
import type { OccurrenceEvaluationItem } from '@/services/analytics/plannedActualCalculator';
import type {
  NormalizedStudySlice,
  StudentSubject,
  SubjectAnalyticsItem,
  SubjectAnalyticsSortKey,
  SubjectRecord,
  TopicProgressSummary,
  TopicRecord,
} from '@/types/domain';

function computeTopicSummaryForSubject(
  topics: TopicRecord[],
): TopicProgressSummary {
  const totalTopics = topics.length;
  let completedTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;
  let needsRevisionTopics = 0;
  let totalEstimatedMinutes = 0;

  for (const topic of topics) {
    totalEstimatedMinutes += Math.max(0, topic.estimatedMinutes || 0);
    switch (topic.status) {
      case 'completed':
        completedTopics += 1;
        break;
      case 'in_progress':
        inProgressTopics += 1;
        break;
      case 'needs_revision':
        needsRevisionTopics += 1;
        break;
      case 'not_started':
      default:
        notStartedTopics += 1;
        break;
    }
  }

  const completionPercentage =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    totalTopics,
    completedTopics,
    inProgressTopics,
    notStartedTopics,
    needsRevisionTopics,
    completionPercentage,
    totalEstimatedMinutes,
  };
}

/**
 * Computes subject-wise analytics across all active subjects, onboarding subjects,
 * AND any archived/deleted subjects referenced by historical study records or timetable blocks.
 *
 * Strictly separates study-time metrics from syllabus topic completion metrics.
 */
export function computeSubjectAnalytics(params: {
  subjects: SubjectRecord[];
  onboardingSubjects?: StudentSubject[];
  topics: TopicRecord[];
  periodSlices: NormalizedStudySlice[];
  previousPeriodSlices: NormalizedStudySlice[];
  allHistoricalSlices: NormalizedStudySlice[];
  occurrenceEvaluations: OccurrenceEvaluationItem[];
  elapsedCalendarDays: number;
}): SubjectAnalyticsItem[] {
  const {
    subjects,
    onboardingSubjects = [],
    topics,
    periodSlices,
    previousPeriodSlices,
    allHistoricalSlices,
    occurrenceEvaluations,
    elapsedCalendarDays,
  } = params;

  // 1. Build unified subject metadata map (preserving archived/deleted subjects from sessions)
  const subjectMap = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      category: SubjectRecord['category'];
      colorKey: SubjectRecord['colorKey'];
      iconKey: string;
      priority: SubjectRecord['priority'];
      difficulty: SubjectRecord['difficulty'];
      dailyTargetMinutes: number;
      isActive: boolean;
      isArchivedOrDeleted: boolean;
      displayOrder: number;
    }
  >();

  subjects.forEach((subj, idx) => {
    subjectMap.set(subj.id, {
      subjectId: subj.id,
      subjectName: subj.name,
      category: subj.category,
      colorKey: subj.colorKey,
      iconKey: subj.iconKey,
      priority: subj.priority,
      difficulty: subj.difficulty,
      dailyTargetMinutes: subj.dailyTargetMinutes ?? 60,
      isActive: subj.isActive !== false,
      isArchivedOrDeleted: false,
      displayOrder: subj.displayOrder ?? idx,
    });
  });

  onboardingSubjects.forEach((subj, idx) => {
    if (!subjectMap.has(subj.id)) {
      subjectMap.set(subj.id, {
        subjectId: subj.id,
        subjectName: subj.name,
        category: subj.category,
        colorKey: subj.colorKey,
        iconKey: subj.iconKey,
        priority: subj.priority,
        difficulty: subj.difficulty,
        dailyTargetMinutes: subj.dailyTargetMinutes ?? 60,
        isActive: subj.isActive !== false,
        isArchivedOrDeleted: false,
        displayOrder: subjects.length + idx,
      });
    }
  });

  // Discover any deleted/archived subjects referenced in slices or planned occurrences
  for (const slice of [...allHistoricalSlices, ...periodSlices]) {
    if (!subjectMap.has(slice.subjectId)) {
      subjectMap.set(slice.subjectId, {
        subjectId: slice.subjectId,
        subjectName: slice.subjectName || 'Archived Subject',
        category: 'custom',
        colorKey: 'violet',
        iconKey: 'BookOpen',
        priority: 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 0,
        isActive: false,
        isArchivedOrDeleted: true,
        displayOrder: 999,
      });
    }
  }

  for (const ev of occurrenceEvaluations) {
    const occ = ev.occurrence;
    if (!subjectMap.has(occ.subjectId)) {
      subjectMap.set(occ.subjectId, {
        subjectId: occ.subjectId,
        subjectName: occ.subjectName || 'Archived Subject',
        category: 'custom',
        colorKey: occ.colorKey ?? 'violet',
        iconKey: occ.iconKey ?? 'BookOpen',
        priority: occ.priority ?? 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 0,
        isActive: false,
        isArchivedOrDeleted: true,
        displayOrder: 999,
      });
    }
  }

  // 2. Compute raw items
  const rawItems: SubjectAnalyticsItem[] = [];
  const safeElapsedDays = Math.max(1, elapsedCalendarDays);

  for (const meta of subjectMap.values()) {
    const subjPeriodSlices = periodSlices.filter(
      (s) => s.subjectId === meta.subjectId,
    );
    const subjPrevSlices = previousPeriodSlices.filter(
      (s) => s.subjectId === meta.subjectId,
    );
    const subjAllSlices = allHistoricalSlices.filter(
      (s) => s.subjectId === meta.subjectId,
    );
    const subjEvals = occurrenceEvaluations.filter(
      (ev) =>
        ev.occurrence.subjectId === meta.subjectId && ev.state !== 'skipped',
    );
    const subjTopics = topics.filter((t) => t.subjectId === meta.subjectId);

    const periodStats = sumSlicesMinutes(subjPeriodSlices);
    const prevStats = sumSlicesMinutes(subjPrevSlices);

    let plannedMinutes = 0;
    let missedPlannedMinutes = 0;
    let adherenceWeightSum = 0;

    for (const ev of subjEvals) {
      plannedMinutes += ev.occurrence.plannedMinutes;
      missedPlannedMinutes += ev.missingMinutes;
      if (ev.state === 'completed') {
        adherenceWeightSum += 1;
      } else if (ev.state === 'partial') {
        adherenceWeightSum += Math.min(
          0.95,
          ev.attributedMinutes / Math.max(1, ev.occurrence.plannedMinutes),
        );
      }
    }

    const actualMinutes = periodStats.totalActualMinutes;
    const beyondPlanMinutes = Math.max(0, actualMinutes - plannedMinutes);
    const timeCompletionPercentage =
      plannedMinutes > 0
        ? Math.round((actualMinutes / plannedMinutes) * 100)
        : null;
    const adherencePercentage =
      subjEvals.length > 0
        ? Math.round((adherenceWeightSum / subjEvals.length) * 100)
        : null;

    const activeDates = new Set(subjPeriodSlices.map((s) => s.localDate));
    const activeDaysCount = activeDates.size;
    const consistencyPercentage = Math.min(
      100,
      Math.round((activeDaysCount / safeElapsedDays) * 100),
    );

    let lastStudiedDate: string | null = null;
    for (const s of subjAllSlices) {
      if (!lastStudiedDate || s.localDate > lastStudiedDate) {
        lastStudiedDate = s.localDate;
      }
    }

    const previousPeriodMinutes = prevStats.totalActualMinutes;
    let recentTrend: SubjectAnalyticsItem['recentTrend'] = 'none';
    if (actualMinutes === 0 && previousPeriodMinutes === 0) {
      recentTrend = 'none';
    } else if (actualMinutes > previousPeriodMinutes) {
      recentTrend = 'up';
    } else if (actualMinutes < previousPeriodMinutes) {
      recentTrend = 'down';
    } else {
      recentTrend = 'steady';
    }

    rawItems.push({
      subjectId: meta.subjectId,
      subjectName: meta.subjectName,
      category: meta.category,
      colorKey: meta.colorKey,
      iconKey: meta.iconKey,
      priority: meta.priority,
      difficulty: meta.difficulty,
      dailyTargetMinutes: meta.dailyTargetMinutes,
      isActive: meta.isActive,
      isArchivedOrDeleted: meta.isArchivedOrDeleted,
      actualMinutes,
      timerMinutes: periodStats.timerMinutes,
      manualMinutes: periodStats.manualMinutes,
      sessionsCount: periodStats.uniqueSessionsCount,
      timerSessionsCount: periodStats.timerSessionsCount,
      manualSessionsCount: periodStats.manualSessionsCount,
      plannedMinutes,
      missedPlannedMinutes,
      beyondPlanMinutes,
      timeCompletionPercentage,
      adherencePercentage,
      shareOfTotalStudyPercentage: 0,
      activeDaysCount,
      consistencyPercentage,
      lastStudiedDate,
      previousPeriodMinutes,
      recentTrend,
      rankByStudyTime: 0,
      topicProgress: computeTopicSummaryForSubject(subjTopics),
    });
  }

  // 3. Compute share of total study time & rank by study time
  const totalStudyMinutesAcrossSubjects = rawItems.reduce(
    (sum, item) => sum + item.actualMinutes,
    0,
  );

  const rankedByTime = [...rawItems].sort((a, b) => {
    if (b.actualMinutes !== a.actualMinutes) {
      return b.actualMinutes - a.actualMinutes;
    }
    if (b.plannedMinutes !== a.plannedMinutes) {
      return b.plannedMinutes - a.plannedMinutes;
    }
    return a.subjectName.localeCompare(b.subjectName);
  });

  const rankMap = new Map<string, number>();
  rankedByTime.forEach((item, index) => {
    rankMap.set(item.subjectId, index + 1);
  });

  return rankedByTime.map((item) => ({
    ...item,
    rankByStudyTime: rankMap.get(item.subjectId) ?? 1,
    shareOfTotalStudyPercentage:
      totalStudyMinutesAcrossSubjects > 0
        ? Math.round(
            (item.actualMinutes / totalStudyMinutesAcrossSubjects) * 100,
          )
        : 0,
  }));
}

/**
 * Sorts subject analytics items by the user's chosen sort key.
 */
export function sortSubjectAnalyticsItems(
  items: SubjectAnalyticsItem[],
  sortBy: SubjectAnalyticsSortKey,
): SubjectAnalyticsItem[] {
  return [...items].sort((a, b) => {
    switch (sortBy) {
      case 'progress': {
        const diff =
          b.topicProgress.completionPercentage -
          a.topicProgress.completionPercentage;
        if (diff !== 0) return diff;
        return b.actualMinutes - a.actualMinutes;
      }
      case 'adherence': {
        const aVal = a.adherencePercentage ?? a.timeCompletionPercentage ?? -1;
        const bVal = b.adherencePercentage ?? b.timeCompletionPercentage ?? -1;
        if (bVal !== aVal) return bVal - aVal;
        return b.actualMinutes - a.actualMinutes;
      }
      case 'recent_activity': {
        const aDate = a.lastStudiedDate ?? '';
        const bDate = b.lastStudiedDate ?? '';
        if (bDate !== aDate) return bDate.localeCompare(aDate);
        return b.actualMinutes - a.actualMinutes;
      }
      case 'study_time':
      default: {
        if (b.actualMinutes !== a.actualMinutes) {
          return b.actualMinutes - a.actualMinutes;
        }
        return a.subjectName.localeCompare(b.subjectName);
      }
    }
  });
}
