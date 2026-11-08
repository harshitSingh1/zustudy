import { ROUTES } from '@/lib/constants/routes';
import { getIsoWeekBounds } from '@/services/analytics/dateRangeUtils';
import {
  filterSlicesForDateRange,
  sumSlicesMinutes,
} from '@/services/analytics/studyTimeAggregator';
import {
  aggregateDailyStudyStatsByDate,
  resolveNormalDailyTargetMinutes,
  resolveRequiredThresholdForDate,
} from '@/services/consistency/streakEngine';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  GoalRecord,
  MissionInstance,
  MissionLifecycleStatus,
  NormalizedStudySlice,
  StudentOnboardingProfile,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';

/**
 * Deterministically generates 2–4 Daily Missions for `referenceDateKey` based on the student's
 * real profile, subjects, goals, timetable occurrences, and topics.
 * Never fabricates subjects or topics, and never generates excessive study durations.
 */
export function generateDailyMissionsForDate(params: {
  userId: string;
  referenceDateKey: string;
  profile: StudentOnboardingProfile | null;
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  masterBlocks: TimetableSessionBlock[];
  goals: GoalRecord[];
  preferences: ConsistencyPreferences | null;
  comebackState: ComebackModeState | null;
}): MissionInstance[] {
  const {
    userId,
    referenceDateKey,
    profile,
    subjects,
    topics,
    masterBlocks,
    goals,
    preferences,
    comebackState,
  } = params;

  const now = new Date().toISOString();
  const missions: MissionInstance[] = [];

  const normalDailyGoal = resolveNormalDailyTargetMinutes(goals, profile);
  const isComebackActive =
    comebackState?.status === 'active' &&
    comebackState.eligibleDatesInWindow.includes(referenceDateKey);

  // 1. Study-Time Mission (achievable target scaled to Comeback Mode or Daily Goal)
  const studyTimeTarget = isComebackActive && comebackState
    ? comebackState.comebackDailyTargetMinutes
    : normalDailyGoal > 0
      ? Math.max(25, Math.min(90, Math.round((normalDailyGoal * 0.5) / 5) * 5))
      : 30;

  missions.push({
    id: `mission-daily-study-time-${referenceDateKey}`,
    userId,
    horizon: 'daily',
    category: 'study_time',
    periodKey: referenceDateKey,
    startDate: referenceDateKey,
    endDate: referenceDateKey,
    titleKey: 'consistency.missions.daily.studyTime.title',
    descriptionKey: 'consistency.missions.daily.studyTime.description',
    params: { minutes: studyTimeTarget },
    targetValue: studyTimeTarget,
    currentValue: 0,
    progressPercentage: 0,
    unit: 'minutes',
    status: 'available',
    actionRoute: ROUTES.focus,
    actionLabelKey: 'consistency.missions.action.startFocus',
    createdAt: now,
    updatedAt: now,
  });

  // 2. Focus Session Mission (1 session during Comeback Mode or when no subjects, 2 sessions otherwise)
  const sessionTarget = isComebackActive ? 1 : subjects.length > 0 ? 2 : 1;
  missions.push({
    id: `mission-daily-focus-sessions-${referenceDateKey}`,
    userId,
    horizon: 'daily',
    category: 'focus_sessions',
    periodKey: referenceDateKey,
    startDate: referenceDateKey,
    endDate: referenceDateKey,
    titleKey: 'consistency.missions.daily.focusSessions.title',
    descriptionKey: 'consistency.missions.daily.focusSessions.description',
    params: { count: sessionTarget },
    targetValue: sessionTarget,
    currentValue: 0,
    progressPercentage: 0,
    unit: 'sessions',
    status: 'available',
    actionRoute: ROUTES.focus,
    actionLabelKey: 'consistency.missions.action.startFocus',
    createdAt: now,
    updatedAt: now,
  });

  // 3. Timetable Mission (if the student has an eligible scheduled timetable occurrence today)
  const todayOccurrences = expandBlocksForDateRange(
    masterBlocks,
    referenceDateKey,
    referenceDateKey,
  ).filter((b) => b.status !== 'skipped');

  if (todayOccurrences.length > 0) {
    const firstOcc = todayOccurrences[0];
    missions.push({
      id: `mission-daily-timetable-${referenceDateKey}-${firstOcc.id}`,
      userId,
      horizon: 'daily',
      category: 'timetable_session',
      periodKey: referenceDateKey,
      startDate: referenceDateKey,
      endDate: referenceDateKey,
      titleKey: 'consistency.missions.daily.timetable.title',
      descriptionKey: 'consistency.missions.daily.timetable.description',
      params: {
        subject: firstOcc.subjectName,
        title: firstOcc.title || firstOcc.subjectName,
      },
      targetValue: 1,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'sessions',
      status: 'available',
      subjectId: firstOcc.subjectId,
      subjectName: firstOcc.subjectName,
      subjectColorKey: firstOcc.colorKey,
      timetableOccurrenceId: firstOcc.id,
      actionRoute: `${ROUTES.focus}?subjectId=${encodeURIComponent(
        firstOcc.subjectId,
      )}&timetableSessionId=${encodeURIComponent(firstOcc.id)}`,
      actionLabelKey: 'consistency.missions.action.startPlannedSession',
      secondaryRoute: ROUTES.timetable,
      secondaryLabelKey: 'consistency.missions.action.openTimetable',
      createdAt: now,
      updatedAt: now,
    });
  }

  // 4. Subject Mission OR Topic Mission (from real active subjects / topics)
  const activeSubjects = subjects.filter((s) => s.isActive);
  const pendingTopics = topics.filter(
    (t) =>
      t.status !== 'completed' &&
      activeSubjects.some((s) => s.id === t.subjectId),
  );

  if (pendingTopics.length > 0 && missions.length < 4) {
    const nextTopic = pendingTopics[0];
    const topicSubj = activeSubjects.find((s) => s.id === nextTopic.subjectId);
    const completedTopicsCountNow = topics.filter(
      (t) => t.subjectId === nextTopic.subjectId && t.status === 'completed',
    ).length;

    missions.push({
      id: `mission-daily-topic-${referenceDateKey}-${nextTopic.id}`,
      userId,
      horizon: 'daily',
      category: 'topic_progress',
      periodKey: referenceDateKey,
      startDate: referenceDateKey,
      endDate: referenceDateKey,
      titleKey: 'consistency.missions.daily.topic.title',
      descriptionKey: 'consistency.missions.daily.topic.description',
      params: {
        topic: nextTopic.name,
        subject: topicSubj?.name ?? 'Subject',
      },
      targetValue: 1,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'topics',
      status: 'available',
      subjectId: nextTopic.subjectId,
      subjectName: topicSubj?.name,
      subjectColorKey: topicSubj?.colorKey,
      topicId: nextTopic.id,
      topicTitle: nextTopic.name,
      baselineTopicCompletedCount: completedTopicsCountNow,
      actionRoute: `${ROUTES.subjects}/${encodeURIComponent(
        nextTopic.subjectId,
      )}`,
      actionLabelKey: 'consistency.missions.action.openSubject',
      secondaryRoute: `${ROUTES.focus}?subjectId=${encodeURIComponent(
        nextTopic.subjectId,
      )}&topicId=${encodeURIComponent(nextTopic.id)}`,
      secondaryLabelKey: 'consistency.missions.action.startFocus',
      createdAt: now,
      updatedAt: now,
    });
  } else if (activeSubjects.length > 0 && missions.length < 4) {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const chosenSubject = [...activeSubjects].sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
    )[0];
    const subjMinutes = Math.max(
      20,
      Math.min(45, chosenSubject.dailyTargetMinutes || 30),
    );

    missions.push({
      id: `mission-daily-subject-${referenceDateKey}-${chosenSubject.id}`,
      userId,
      horizon: 'daily',
      category: 'subject_study',
      periodKey: referenceDateKey,
      startDate: referenceDateKey,
      endDate: referenceDateKey,
      titleKey: 'consistency.missions.daily.subject.title',
      descriptionKey: 'consistency.missions.daily.subject.description',
      params: {
        subject: chosenSubject.name,
        minutes: subjMinutes,
      },
      targetValue: subjMinutes,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'minutes',
      status: 'available',
      subjectId: chosenSubject.id,
      subjectName: chosenSubject.name,
      subjectColorKey: chosenSubject.colorKey,
      actionRoute: `${ROUTES.focus}?subjectId=${encodeURIComponent(
        chosenSubject.id,
      )}`,
      actionLabelKey: 'consistency.missions.action.studySubject',
      secondaryRoute: `${ROUTES.subjects}/${encodeURIComponent(
        chosenSubject.id,
      )}`,
      secondaryLabelKey: 'consistency.missions.action.openSubject',
      createdAt: now,
      updatedAt: now,
    });
  } else if (
    (normalDailyGoal > 0 ||
      (preferences && preferences.thresholdMode !== 'unconfigured')) &&
    missions.length < 4
  ) {
    const targetMin =
      normalDailyGoal > 0
        ? normalDailyGoal
        : preferences?.customThresholdMinutes || 25;
    missions.push({
      id: `mission-daily-consistency-${referenceDateKey}`,
      userId,
      horizon: 'daily',
      category: 'consistency_target',
      periodKey: referenceDateKey,
      startDate: referenceDateKey,
      endDate: referenceDateKey,
      titleKey: 'consistency.missions.daily.consistency.title',
      descriptionKey: 'consistency.missions.daily.consistency.description',
      params: { minutes: targetMin },
      targetValue: targetMin,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'minutes',
      status: 'available',
      actionRoute: ROUTES.focus,
      actionLabelKey: 'consistency.missions.action.startFocus',
      secondaryRoute: ROUTES.goals,
      secondaryLabelKey: 'consistency.missions.action.viewGoals',
      createdAt: now,
      updatedAt: now,
    });
  }

  return missions.slice(0, 4);
}

/**
 * Deterministically generates 3–4 Weekly Challenges for the ISO week containing `referenceDateKey`.
 */
export function generateWeeklyMissionsForWeek(params: {
  userId: string;
  referenceDateKey: string;
  profile: StudentOnboardingProfile | null;
  subjects: SubjectRecord[];
  goals: GoalRecord[];
  preferences: ConsistencyPreferences | null;
}): MissionInstance[] {
  const { userId, referenceDateKey, profile, subjects, goals, preferences } =
    params;

  const { weekStartDate, weekEndDate } = getIsoWeekBounds(referenceDateKey);
  const now = new Date().toISOString();
  const missions: MissionInstance[] = [];

  const activeWeeklyGoal = goals.find(
    (g) => g.type === 'weekly_study_time' && g.status === 'active',
  );
  const normalDailyGoal = resolveNormalDailyTargetMinutes(goals, profile);
  const availableDaysCount =
    preferences?.preferredStudyDays?.length ||
    profile?.availability?.availableDays?.length ||
    5;

  const weeklyTargetMinutes =
    activeWeeklyGoal?.targetValue ||
    profile?.goals?.weeklyStudyMinutes ||
    (normalDailyGoal > 0
      ? Math.min(1200, normalDailyGoal * Math.min(5, availableDaysCount))
      : 180);

  // 1. Weekly Study Time Challenge
  missions.push({
    id: `mission-weekly-time-${weekStartDate}`,
    userId,
    horizon: 'weekly',
    category: 'weekly_study_time',
    periodKey: weekStartDate,
    startDate: weekStartDate,
    endDate: weekEndDate,
    titleKey: 'consistency.missions.weekly.studyTime.title',
    descriptionKey: 'consistency.missions.weekly.studyTime.description',
    params: {
      minutes: weeklyTargetMinutes,
      hours: Math.max(1, Math.round((weeklyTargetMinutes / 60) * 10) / 10),
    },
    targetValue: weeklyTargetMinutes,
    currentValue: 0,
    progressPercentage: 0,
    unit: 'minutes',
    status: 'available',
    actionRoute: ROUTES.focus,
    actionLabelKey: 'consistency.missions.action.startFocus',
    secondaryRoute: ROUTES.goals,
    secondaryLabelKey: 'consistency.missions.action.viewGoals',
    createdAt: now,
    updatedAt: now,
  });

  // 2. Weekly Focus Sessions Challenge
  const weeklySessionTarget = Math.max(3, Math.min(10, availableDaysCount));
  missions.push({
    id: `mission-weekly-sessions-${weekStartDate}`,
    userId,
    horizon: 'weekly',
    category: 'weekly_focus_sessions',
    periodKey: weekStartDate,
    startDate: weekStartDate,
    endDate: weekEndDate,
    titleKey: 'consistency.missions.weekly.focusSessions.title',
    descriptionKey: 'consistency.missions.weekly.focusSessions.description',
    params: { count: weeklySessionTarget },
    targetValue: weeklySessionTarget,
    currentValue: 0,
    progressPercentage: 0,
    unit: 'sessions',
    status: 'available',
    actionRoute: ROUTES.focus,
    actionLabelKey: 'consistency.missions.action.startFocus',
    createdAt: now,
    updatedAt: now,
  });

  // 3. Weekly Qualifying Consistency Days Challenge
  const targetQualifyingDays = Math.max(
    2,
    Math.min(5, Math.max(2, availableDaysCount - 1)),
  );
  missions.push({
    id: `mission-weekly-qualifying-days-${weekStartDate}`,
    userId,
    horizon: 'weekly',
    category: 'weekly_qualifying_days',
    periodKey: weekStartDate,
    startDate: weekStartDate,
    endDate: weekEndDate,
    titleKey: 'consistency.missions.weekly.qualifyingDays.title',
    descriptionKey: 'consistency.missions.weekly.qualifyingDays.description',
    params: { days: targetQualifyingDays },
    targetValue: targetQualifyingDays,
    currentValue: 0,
    progressPercentage: 0,
    unit: 'days',
    status: 'available',
    actionRoute: ROUTES.consistency,
    actionLabelKey: 'consistency.missions.action.openConsistency',
    createdAt: now,
    updatedAt: now,
  });

  // 4. Multi-Subject or Subject-Specific Weekly Challenge
  const activeSubjects = subjects.filter((s) => s.isActive);
  if (activeSubjects.length >= 2) {
    const multiTarget = Math.min(3, activeSubjects.length);
    missions.push({
      id: `mission-weekly-multi-subject-${weekStartDate}`,
      userId,
      horizon: 'weekly',
      category: 'weekly_multi_subject',
      periodKey: weekStartDate,
      startDate: weekStartDate,
      endDate: weekEndDate,
      titleKey: 'consistency.missions.weekly.multiSubject.title',
      descriptionKey: 'consistency.missions.weekly.multiSubject.description',
      params: { count: multiTarget },
      targetValue: multiTarget,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'subjects',
      status: 'available',
      actionRoute: ROUTES.subjects,
      actionLabelKey: 'consistency.missions.action.openSubjects',
      createdAt: now,
      updatedAt: now,
    });
  } else if (activeSubjects.length === 1) {
    const subj = activeSubjects[0];
    const subjWeeklyTarget = Math.max(60, (subj.dailyTargetMinutes || 30) * 3);
    missions.push({
      id: `mission-weekly-subject-${weekStartDate}-${subj.id}`,
      userId,
      horizon: 'weekly',
      category: 'weekly_subject_target',
      periodKey: weekStartDate,
      startDate: weekStartDate,
      endDate: weekEndDate,
      titleKey: 'consistency.missions.weekly.subjectTarget.title',
      descriptionKey: 'consistency.missions.weekly.subjectTarget.description',
      params: {
        subject: subj.name,
        minutes: subjWeeklyTarget,
      },
      targetValue: subjWeeklyTarget,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'minutes',
      status: 'available',
      subjectId: subj.id,
      subjectName: subj.name,
      subjectColorKey: subj.colorKey,
      actionRoute: `${ROUTES.focus}?subjectId=${encodeURIComponent(subj.id)}`,
      actionLabelKey: 'consistency.missions.action.studySubject',
      createdAt: now,
      updatedAt: now,
    });
  }

  return missions;
}

/**
 * Recomputes mission progress and lifecycle status strictly from real recorded study slices
 * and topic completion records.
 * - Preserves `'dismissed'` status.
 * - Never marks a timetable mission complete unless actual study time was recorded.
 * - Recalculates accurately when sessions are edited or deleted.
 */
export function recomputeMissionsProgress(params: {
  missions: MissionInstance[];
  allValidSlices: NormalizedStudySlice[];
  topics: TopicRecord[];
  goals: GoalRecord[];
  profile: StudentOnboardingProfile | null;
  preferences: ConsistencyPreferences | null;
  comebackState: ComebackModeState | null;
  referenceDateKey: string;
}): MissionInstance[] {
  const {
    missions,
    allValidSlices,
    topics,
    goals,
    profile,
    preferences,
    comebackState,
    referenceDateKey,
  } = params;

  const now = new Date().toISOString();
  const dailyStatsMap = aggregateDailyStudyStatsByDate(
    allValidSlices,
    referenceDateKey,
  );
  const normalDailyTargetMinutes = resolveNormalDailyTargetMinutes(
    goals,
    profile,
  );

  return missions.map((mission) => {
    const rangeSlices = filterSlicesForDateRange(
      allValidSlices,
      mission.startDate,
      mission.endDate,
    );
    const rangeTotals = sumSlicesMinutes(rangeSlices);

    let currentValue = 0;

    switch (mission.category) {
      case 'study_time':
      case 'consistency_target':
      case 'weekly_study_time': {
        currentValue = rangeTotals.totalActualMinutes;
        break;
      }

      case 'focus_sessions':
      case 'weekly_focus_sessions': {
        currentValue = rangeTotals.completedSessionsCount;
        break;
      }

      case 'subject_study':
      case 'weekly_subject_target': {
        const subjSlices = mission.subjectId
          ? rangeSlices.filter((s) => s.subjectId === mission.subjectId)
          : rangeSlices;
        currentValue = sumSlicesMinutes(subjSlices).totalActualMinutes;
        break;
      }

      case 'timetable_session': {
        // Requires actual recorded study evidence linked to the occurrence OR recorded for that subject on that date
        const matchingSlices = rangeSlices.filter((s) => {
          if (
            mission.timetableOccurrenceId &&
            s.timetableBlockId === mission.timetableOccurrenceId
          ) {
            return s.activeMs > 0;
          }
          if (mission.subjectId && s.subjectId === mission.subjectId) {
            return s.activeMs > 0;
          }
          return false;
        });
        currentValue = matchingSlices.length > 0 ? 1 : 0;
        break;
      }

      case 'topic_progress': {
        if (mission.topicId) {
          const targetTopic = topics.find((t) => t.id === mission.topicId);
          const topicCompletedOrAdvanced =
            targetTopic &&
            (targetTopic.status === 'completed' ||
              targetTopic.status === 'in_progress');
          const studiedTopic = rangeSlices.some(
            (s) =>
              s.topicId === mission.topicId ||
              (mission.subjectId && s.subjectId === mission.subjectId),
          );
          currentValue =
            targetTopic?.status === 'completed' ||
            (topicCompletedOrAdvanced && studiedTopic)
              ? 1
              : 0;
        } else if (mission.subjectId) {
          const currentCompleted = topics.filter(
            (t) =>
              t.subjectId === mission.subjectId && t.status === 'completed',
          ).length;
          const base = mission.baselineTopicCompletedCount ?? 0;
          currentValue = Math.max(0, currentCompleted - base);
        }
        break;
      }

      case 'weekly_multi_subject': {
        const uniqueSubjectsStudied = new Set(
          rangeSlices.filter((s) => s.activeMs > 0).map((s) => s.subjectId),
        );
        currentValue = uniqueSubjectsStudied.size;
        break;
      }

      case 'weekly_qualifying_days': {
        let qualifyingCount = 0;
        for (const [dKey, stats] of dailyStatsMap.entries()) {
          if (dKey < mission.startDate || dKey > mission.endDate) continue;
          const req = resolveRequiredThresholdForDate({
            dateKey: dKey,
            preferences,
            normalDailyTargetMinutes,
            comebackState,
          });
          if (stats.actualMinutes >= req) {
            qualifyingCount += 1;
          }
        }
        currentValue = qualifyingCount;
        break;
      }
    }

    const targetValue = Math.max(1, mission.targetValue);
    const progressPercentage = Math.min(
      100,
      Math.round((currentValue / targetValue) * 100),
    );

    if (mission.status === 'dismissed') {
      return {
        ...mission,
        currentValue,
        progressPercentage,
      };
    }

    let nextStatus: MissionLifecycleStatus = 'available';
    let completedAt = mission.completedAt;

    if (currentValue >= targetValue) {
      nextStatus = 'completed';
      if (!completedAt) {
        completedAt = now;
      }
    } else if (mission.endDate < referenceDateKey) {
      nextStatus = 'expired';
      completedAt = undefined;
    } else if (currentValue > 0) {
      nextStatus = 'in_progress';
      completedAt = undefined;
    } else {
      nextStatus = 'available';
      completedAt = undefined;
    }

    return {
      ...mission,
      currentValue,
      progressPercentage,
      status: nextStatus,
      completedAt,
      updatedAt: now,
    };
  });
}
