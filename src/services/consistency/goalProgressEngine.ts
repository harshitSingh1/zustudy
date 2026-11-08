import {
  addDaysToDateKey,
  getIsoWeekBounds,
} from '@/services/analytics/dateRangeUtils';
import {
  filterSlicesForDateRange,
  sumSlicesMinutes,
} from '@/services/analytics/studyTimeAggregator';
import type {
  GoalEvaluatedItem,
  GoalRecentPerformancePoint,
  GoalRecommendation,
  GoalRecord,
  NormalizedStudySlice,
  StudentOnboardingProfile,
  SubjectRecord,
  TopicRecord,
} from '@/types/domain';

/**
 * Seeds initial `GoalRecord[]` from the student's onboarding profile if no goals exist yet,
 * ensuring seamless continuity between Onboarding / Prompt 13 and the new Goals Centre.
 */
export function buildInitialGoalsFromProfile(params: {
  userId: string;
  profile: StudentOnboardingProfile | null;
  subjects: SubjectRecord[];
  referenceDateKey: string;
}): GoalRecord[] {
  const { userId, profile, subjects, referenceDateKey } = params;
  if (!profile) return [];

  const now = new Date().toISOString();
  const seeded: GoalRecord[] = [];

  const dailyMinutes = Math.max(0, profile.goals?.dailyStudyMinutes ?? 0);
  if (dailyMinutes > 0) {
    seeded.push({
      id: 'goal-primary-daily',
      userId,
      type: 'daily_study_time',
      title: 'Daily Study Time Goal',
      description: profile.goals?.customGoalNote,
      frequency: 'daily',
      targetValue: dailyMinutes,
      status: 'active',
      startDate: referenceDateKey,
      isPrimaryOnboardingGoal: true,
      history: [
        {
          id: 'hist-init-daily',
          timestamp: now,
          action: 'created',
          newTargetValue: dailyMinutes,
        },
      ],
      source: 'user',
      createdAt: now,
      updatedAt: now,
    });
  }

  const weeklyMinutes = Math.max(0, profile.goals?.weeklyStudyMinutes ?? 0);
  if (weeklyMinutes > 0) {
    seeded.push({
      id: 'goal-primary-weekly',
      userId,
      type: 'weekly_study_time',
      title: 'Weekly Study Time Goal',
      frequency: 'weekly',
      targetValue: weeklyMinutes,
      status: 'active',
      startDate: referenceDateKey,
      isPrimaryOnboardingGoal: true,
      history: [
        {
          id: 'hist-init-weekly',
          timestamp: now,
          action: 'created',
          newTargetValue: weeklyMinutes,
        },
      ],
      source: 'user',
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const subj of subjects) {
    if (subj.isActive && subj.dailyTargetMinutes > 0) {
      seeded.push({
        id: `goal-subj-${subj.id}`,
        userId,
        type: 'subject_study_time',
        title: `${subj.name} Daily Study Target`,
        frequency: 'daily',
        targetValue: subj.dailyTargetMinutes,
        subjectId: subj.id,
        subjectName: subj.name,
        subjectColorKey: subj.colorKey,
        status: 'active',
        startDate: referenceDateKey,
        history: [
          {
            id: `hist-init-subj-${subj.id}`,
            timestamp: now,
            action: 'created',
            newTargetValue: subj.dailyTargetMinutes,
          },
        ],
        source: 'user',
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return seeded;
}

/**
 * Evaluates a single `GoalRecord` against actual normalized study slices and syllabus topics,
 * including recent 7-day or 4-week historical performance.
 */
export function evaluateGoalRecord(params: {
  goal: GoalRecord;
  allValidSlices: NormalizedStudySlice[];
  topics: TopicRecord[];
  referenceDateKey: string;
}): GoalEvaluatedItem {
  const { goal, allValidSlices, topics, referenceDateKey } = params;
  const { weekStartDate, weekEndDate } = getIsoWeekBounds(referenceDateKey);

  const filterBySubject = (slices: NormalizedStudySlice[]) =>
    goal.subjectId
      ? slices.filter((s) => s.subjectId === goal.subjectId)
      : slices;

  let currentValue = 0;
  let unit: 'minutes' | 'sessions' | 'topics' = 'minutes';
  let periodLabel = referenceDateKey;
  const recentPerformance: GoalRecentPerformancePoint[] = [];

  if (
    goal.type === 'daily_study_time' ||
    (goal.type === 'subject_study_time' && goal.frequency === 'daily')
  ) {
    unit = 'minutes';
    periodLabel = referenceDateKey;
    const todaySlices = filterBySubject(
      filterSlicesForDateRange(
        allValidSlices,
        referenceDateKey,
        referenceDateKey,
      ),
    );
    currentValue = sumSlicesMinutes(todaySlices).totalActualMinutes;

    // Last 7 days performance
    for (let i = 6; i >= 0; i -= 1) {
      const dKey = addDaysToDateKey(referenceDateKey, -i);
      const dSlices = filterBySubject(
        filterSlicesForDateRange(allValidSlices, dKey, dKey),
      );
      const actual = sumSlicesMinutes(dSlices).totalActualMinutes;
      recentPerformance.push({
        periodKey: dKey,
        label: dKey.slice(5),
        actualValue: actual,
        targetValue: goal.targetValue,
        met: actual >= goal.targetValue,
      });
    }
  } else if (
    goal.type === 'weekly_study_time' ||
    (goal.type === 'subject_study_time' && goal.frequency === 'weekly')
  ) {
    unit = 'minutes';
    periodLabel = `${weekStartDate} – ${weekEndDate}`;
    const weekSlices = filterBySubject(
      filterSlicesForDateRange(allValidSlices, weekStartDate, weekEndDate),
    );
    currentValue = sumSlicesMinutes(weekSlices).totalActualMinutes;

    // Last 4 weeks performance
    for (let w = 3; w >= 0; w -= 1) {
      const wStart = addDaysToDateKey(weekStartDate, -w * 7);
      const wEnd = addDaysToDateKey(weekEndDate, -w * 7);
      const wSlices = filterBySubject(
        filterSlicesForDateRange(allValidSlices, wStart, wEnd),
      );
      const actual = sumSlicesMinutes(wSlices).totalActualMinutes;
      recentPerformance.push({
        periodKey: wStart,
        label: `${wStart.slice(5)}`,
        actualValue: actual,
        targetValue: goal.targetValue,
        met: actual >= goal.targetValue,
      });
    }
  } else if (goal.type === 'study_sessions') {
    unit = 'sessions';
    const isWeekly = goal.frequency === 'weekly';
    const rangeStart = isWeekly ? weekStartDate : referenceDateKey;
    const rangeEnd = isWeekly ? weekEndDate : referenceDateKey;
    periodLabel = isWeekly ? `${weekStartDate} – ${weekEndDate}` : referenceDateKey;

    const rangeSlices = filterBySubject(
      filterSlicesForDateRange(allValidSlices, rangeStart, rangeEnd),
    ).filter(
      (s) =>
        s.status === 'completed' &&
        (!goal.timerOnly || s.recordingMethod === 'timer'),
    );
    currentValue = sumSlicesMinutes(rangeSlices).completedSessionsCount;

    for (let i = 6; i >= 0; i -= 1) {
      const dKey = addDaysToDateKey(referenceDateKey, -i);
      const dSlices = filterBySubject(
        filterSlicesForDateRange(allValidSlices, dKey, dKey),
      ).filter(
        (s) =>
          s.status === 'completed' &&
          (!goal.timerOnly || s.recordingMethod === 'timer'),
      );
      const actual = sumSlicesMinutes(dSlices).completedSessionsCount;
      const dailyTarget = isWeekly
        ? Math.max(1, Math.round(goal.targetValue / 7))
        : goal.targetValue;
      recentPerformance.push({
        periodKey: dKey,
        label: dKey.slice(5),
        actualValue: actual,
        targetValue: dailyTarget,
        met: actual >= dailyTarget,
      });
    }
  } else if (goal.type === 'topic_completion') {
    unit = 'topics';
    periodLabel = goal.frequency === 'weekly' ? `${weekStartDate} – ${weekEndDate}` : 'All Syllabus';
    const relevantTopics = goal.subjectId
      ? topics.filter((t) => t.subjectId === goal.subjectId)
      : topics;
    currentValue = relevantTopics.filter(
      (t) => t.status === 'completed',
    ).length;
  }

  const targetValue = Math.max(1, goal.targetValue);
  const remainingValue = Math.max(0, targetValue - currentValue);
  const completionPercentage = Math.min(
    100,
    Math.round((currentValue / targetValue) * 100),
  );
  const isCompleted = currentValue >= targetValue;

  return {
    goal,
    currentValue,
    targetValue,
    remainingValue,
    completionPercentage,
    isCompleted,
    unit,
    periodLabel,
    recentPerformance,
  };
}

/**
 * Evaluates all goals and returns a comprehensive summary.
 */
export function evaluateAllGoals(params: {
  goals: GoalRecord[];
  allValidSlices: NormalizedStudySlice[];
  topics: TopicRecord[];
  referenceDateKey: string;
}): GoalEvaluatedItem[] {
  const { goals, allValidSlices, topics, referenceDateKey } = params;
  return goals.map((goal) =>
    evaluateGoalRecord({
      goal,
      allValidSlices,
      topics,
      referenceDateKey,
    }),
  );
}

/**
 * Generates optional data-backed Goal Recommendations strictly from real historical study patterns.
 * Returns an empty array when insufficient historical study data exists.
 */
export function computeGoalRecommendations(params: {
  allValidSlices: NormalizedStudySlice[];
  goals: GoalRecord[];
  subjects: SubjectRecord[];
  dismissedRecommendationIds: string[];
  referenceDateKey: string;
}): GoalRecommendation[] {
  const {
    allValidSlices,
    goals,
    subjects,
    dismissedRecommendationIds,
    referenceDateKey,
  } = params;

  const dismissedSet = new Set(dismissedRecommendationIds);
  const sevenDaysAgo = addDaysToDateKey(referenceDateKey, -6);
  const last7Slices = filterSlicesForDateRange(
    allValidSlices,
    sevenDaysAgo,
    referenceDateKey,
  );
  const last7Totals = sumSlicesMinutes(last7Slices);
  const activeDatesLast7 = new Set(last7Slices.map((s) => s.localDate));

  // Require at least 2 active study days and >= 30m total in the last 7 days before recommending
  if (activeDatesLast7.size < 2 || last7Totals.totalActualMinutes < 30) {
    return [];
  }

  const recommendations: GoalRecommendation[] = [];

  // 1. Daily Study-Time Goal Recommendation
  const activeDayAvg = Math.round(
    last7Totals.totalActualMinutes / Math.max(1, activeDatesLast7.size),
  );
  const suggestedDaily = Math.max(
    25,
    Math.min(360, Math.round(activeDayAvg / 15) * 15),
  );
  const activeDailyGoal = goals.find(
    (g) => g.type === 'daily_study_time' && g.status === 'active',
  );
  const dailyRecId = `rec-daily-${suggestedDaily}`;

  if (
    !dismissedSet.has(dailyRecId) &&
    (!activeDailyGoal ||
      Math.abs(activeDailyGoal.targetValue - suggestedDaily) >= 30)
  ) {
    recommendations.push({
      id: dailyRecId,
      type: 'daily_study_time',
      frequency: 'daily',
      suggestedValue: suggestedDaily,
      currentGoalValue: activeDailyGoal?.targetValue,
      titleKey: 'consistency.goals.recommendations.dailyTitle',
      reasonKey: 'consistency.goals.recommendations.dailyReason',
      basisKey: 'consistency.goals.recommendations.dailyBasis',
      params: {
        avgMinutes: activeDayAvg,
        suggestedMinutes: suggestedDaily,
        activeDays: activeDatesLast7.size,
      },
    });
  }

  // 2. Subject-Specific Weekly/Daily Goal Recommendation based on consistent study
  const bySubjectMs = new Map<string, number>();
  for (const slice of last7Slices) {
    bySubjectMs.set(
      slice.subjectId,
      (bySubjectMs.get(slice.subjectId) ?? 0) + slice.activeMs,
    );
  }

  for (const subj of subjects) {
    if (!subj.isActive) continue;
    const ms = bySubjectMs.get(subj.id) ?? 0;
    const subjWeeklyMin = Math.round(ms / 60_000);
    if (subjWeeklyMin < 30) continue;

    const existingSubjGoal = goals.find(
      (g) =>
        g.type === 'subject_study_time' &&
        g.subjectId === subj.id &&
        g.status === 'active',
    );
    const suggestedSubjWeekly = Math.max(
      45,
      Math.round((subjWeeklyMin * 1.1) / 15) * 15,
    );
    const recId = `rec-subj-weekly-${subj.id}-${suggestedSubjWeekly}`;

    if (!existingSubjGoal && !dismissedSet.has(recId)) {
      recommendations.push({
        id: recId,
        type: 'subject_study_time',
        frequency: 'weekly',
        suggestedValue: suggestedSubjWeekly,
        subjectId: subj.id,
        subjectName: subj.name,
        subjectColorKey: subj.colorKey,
        titleKey: 'consistency.goals.recommendations.subjectTitle',
        reasonKey: 'consistency.goals.recommendations.subjectReason',
        basisKey: 'consistency.goals.recommendations.subjectBasis',
        params: {
          subject: subj.name,
          recentMinutes: subjWeeklyMin,
          suggestedMinutes: suggestedSubjWeekly,
        },
      });
      break;
    }
  }

  // 3. Focus Sessions Goal Recommendation
  const existingSessionGoal = goals.find(
    (g) => g.type === 'study_sessions' && g.status === 'active',
  );
  if (
    !existingSessionGoal &&
    last7Totals.completedSessionsCount >= 2 &&
    !dismissedSet.has('rec-sessions-daily-2')
  ) {
    const avgSessions = Math.max(
      1,
      Math.min(
        5,
        Math.round(
          last7Totals.completedSessionsCount /
            Math.max(1, activeDatesLast7.size),
        ),
      ),
    );
    const suggestedSessions = Math.max(2, avgSessions);
    recommendations.push({
      id: 'rec-sessions-daily-2',
      type: 'study_sessions',
      frequency: 'daily',
      suggestedValue: suggestedSessions,
      titleKey: 'consistency.goals.recommendations.sessionsTitle',
      reasonKey: 'consistency.goals.recommendations.sessionsReason',
      basisKey: 'consistency.goals.recommendations.sessionsBasis',
      params: {
        recentSessions: last7Totals.completedSessionsCount,
        suggestedSessions,
      },
    });
  }

  return recommendations.slice(0, 3);
}
