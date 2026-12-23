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
import { DEFAULT_XP_RULES } from '@/services/gamification/xpEngine';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  GoalRecord,
  MissionInstance,
  MissionLifecycleStatus,
  MissionRarity,
  MissionUnit,
  NormalizedStudySlice,
  QuizAttemptRecord,
  RevisionScheduleEntry,
  StudentOnboardingProfile,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';

export interface MissionProgressFormatLabels {
  unitLabels: Record<MissionUnit, string>;
  completedLabel: string;
}

export interface FormattedMissionProgress {
  actualValue: number;
  targetValue: number;
  unitLabel: string;
  percentage: number;
  isCompleted: boolean;
  progressText: string;
  statusOrPctText: string;
  displayString: string;
}

/**
 * Returns the authoritative XP reward for a mission based on `DEFAULT_XP_RULES`.
 */
export function getMissionXpReward(
  mission: Pick<MissionInstance, 'horizon'>,
): number {
  return mission.horizon === 'weekly'
    ? DEFAULT_XP_RULES.weeklyChallengeCompletedXp
    : DEFAULT_XP_RULES.dailyMissionCompletedXp;
}

/**
 * Classifies a mission into an RPG visual rarity tier.
 */
export function getMissionRarity(
  mission: Pick<MissionInstance, 'horizon' | 'category' | 'rarity'>,
): MissionRarity {
  if (mission.rarity) {
    return mission.rarity;
  }
  if (mission.horizon === 'weekly') {
    return 'epic';
  }
  switch (mission.category) {
    case 'subject_study':
    case 'topic_progress':
    case 'timetable_session':
      return 'rare';
    case 'practice_questions':
    case 'revision_items':
    case 'consistency_target':
      return 'special';
    default:
      return 'common';
  }
}

/**
 * Reusable, tested progress calculation and formatting utility.
 * Prevents malformed concatenations like `0 / 20%` or `6 / 786%`, clamps percentage to `[0, 100]`,
 * and handles zero targets safely without NaN or Infinity.
 */
export function formatMissionProgressDisplay(
  mission: Pick<
    MissionInstance,
    'currentValue' | 'targetValue' | 'unit' | 'status'
  >,
  labels: MissionProgressFormatLabels,
): FormattedMissionProgress {
  const safeActual = Number.isFinite(mission.currentValue)
    ? Math.max(0, Math.round(mission.currentValue))
    : 0;
  const safeTarget =
    Number.isFinite(mission.targetValue) && mission.targetValue > 0
      ? Math.max(1, Math.round(mission.targetValue))
      : 1;

  const rawRatio = safeActual / safeTarget;
  const percentage = Number.isFinite(rawRatio)
    ? Math.min(100, Math.max(0, Math.round(rawRatio * 100)))
    : 0;

  const isCompleted =
    mission.status === 'completed' || safeActual >= safeTarget;
  const unitLabel = labels.unitLabels[mission.unit] || mission.unit;
  const progressText = `${safeActual.toLocaleString()} / ${safeTarget.toLocaleString()} ${unitLabel}`;
  const statusOrPctText = isCompleted
    ? labels.completedLabel
    : `${percentage}%`;

  return {
    actualValue: safeActual,
    targetValue: safeTarget,
    unitLabel,
    percentage,
    isCompleted,
    progressText,
    statusOrPctText,
    displayString: `${progressText} · ${statusOrPctText}`,
  };
}

/**
 * Resolves a realistic weekly study-time challenge target in minutes based on the student's
 * daily target, preferred study days, and saved weekly goal.
 * Eliminates the unconfigured 1,440-minute (24-hour) weekly target anomaly when the student's
 * daily target is much lower (e.g. 60m/day -> 300m/week, 120m/day -> 600m/week).
 */
export function resolveRealisticWeeklyChallengeMinutes(params: {
  goals: GoalRecord[];
  profile: StudentOnboardingProfile | null;
  preferences: ConsistencyPreferences | null;
}): number {
  const { goals, profile, preferences } = params;

  const activeDailyGoal = goals.find(
    (g) => g.type === 'daily_study_time' && g.status === 'active',
  );
  const activeWeeklyGoal = goals.find(
    (g) => g.type === 'weekly_study_time' && g.status === 'active',
  );

  // Determine the realistic daily study minutes for this student
  let effectiveDailyMinutes = 60;
  if (activeDailyGoal && activeDailyGoal.targetValue > 0) {
    effectiveDailyMinutes = activeDailyGoal.targetValue;
  } else if (
    profile?.onboardingCompleted &&
    (profile.goals?.dailyStudyMinutes ?? 0) > 0
  ) {
    effectiveDailyMinutes = profile.goals.dailyStudyMinutes;
  } else if (
    (profile?.goals?.dailyStudyMinutes ?? 0) > 0 &&
    profile?.goals?.dailyStudyMinutes !== 240 &&
    profile?.goals?.dailyStudyMinutes !== 210
  ) {
    effectiveDailyMinutes = profile!.goals.dailyStudyMinutes;
  }

  const availableDaysCount = Math.max(
    3,
    Math.min(
      7,
      preferences?.preferredStudyDays?.length ||
        profile?.availability?.availableDays?.length ||
        5,
    ),
  );

  // Weekly challenge multiplier: 4 to 5 study days of the student's daily target
  const challengeDaysMultiplier = Math.max(4, Math.min(5, availableDaysCount));
  const derivedFromDaily =
    Math.round((effectiveDailyMinutes * challengeDaysMultiplier) / 15) * 15;

  // Check if an explicit weekly goal exists and is realistic relative to daily target
  const rawWeeklyCandidate =
    activeWeeklyGoal?.targetValue || profile?.goals?.weeklyStudyMinutes || 0;
  const maxRealisticForDaily = effectiveDailyMinutes * 6;

  if (
    rawWeeklyCandidate >= 60 &&
    rawWeeklyCandidate <= maxRealisticForDaily &&
    !((rawWeeklyCandidate === 1440 || rawWeeklyCandidate === 1470) && effectiveDailyMinutes < 210)
  ) {
    return Math.max(120, Math.round(rawWeeklyCandidate / 15) * 15);
  }

  return Math.max(120, Math.min(maxRealisticForDaily, derivedFromDaily));
}

function computeDateSeed(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Deterministically generates 4 Daily Quests for `referenceDateKey` based on the student's
 * real profile, subjects, goals, timetable occurrences, topics, and due revision items.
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
  revisionSchedules?: RevisionScheduleEntry[];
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
    revisionSchedules = [],
  } = params;

  const now = new Date().toISOString();
  const missions: MissionInstance[] = [];
  const dateSeed = computeDateSeed(referenceDateKey);

  const normalDailyGoal = resolveNormalDailyTargetMinutes(goals, profile);
  const isComebackActive =
    comebackState?.status === 'active' &&
    comebackState.eligibleDatesInWindow.includes(referenceDateKey);

  // 1. Focus Quest - Study-Time Mission (achievable target scaled to Comeback Mode or Daily Goal)
  const effectiveDailyRef =
    normalDailyGoal > 0 &&
    !((normalDailyGoal === 240 || normalDailyGoal === 210) && !profile?.onboardingCompleted)
      ? normalDailyGoal
      : 60;
  const studyTimeTarget =
    isComebackActive && comebackState
      ? comebackState.comebackDailyTargetMinutes
      : Math.max(
          25,
          Math.min(90, Math.round((effectiveDailyRef * 0.5) / 5) * 5),
        );

  missions.push({
    id: `mission-daily-study-time-${referenceDateKey}`,
    userId,
    horizon: 'daily',
    category: 'study_time',
    rarity: 'common',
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

  // 2. Session Quest - Focus Session Mission
  const sessionTarget = isComebackActive ? 1 : subjects.length > 0 ? 2 : 1;
  missions.push({
    id: `mission-daily-focus-sessions-${referenceDateKey}`,
    userId,
    horizon: 'daily',
    category: 'focus_sessions',
    rarity: 'common',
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

  // 3. Timetable Quest (if the student has an eligible scheduled timetable occurrence today)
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
      rarity: 'rare',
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

  // 4. Subject Quest and/or Topic Quest from real active subjects & syllabus topics
  const activeSubjects = subjects.filter((s) => s.isActive);
  const pendingTopics = topics.filter(
    (t) =>
      t.status !== 'completed' &&
      activeSubjects.some((s) => s.id === t.subjectId),
  );

  if (pendingTopics.length > 0 && missions.length < 4) {
    const chosenTopic = pendingTopics[dateSeed % pendingTopics.length];
    const topicSubj = activeSubjects.find(
      (s) => s.id === chosenTopic.subjectId,
    );
    const completedTopicsCountNow = topics.filter(
      (t) => t.subjectId === chosenTopic.subjectId && t.status === 'completed',
    ).length;

    missions.push({
      id: `mission-daily-topic-${referenceDateKey}-${chosenTopic.id}`,
      userId,
      horizon: 'daily',
      category: 'topic_progress',
      rarity: 'rare',
      periodKey: referenceDateKey,
      startDate: referenceDateKey,
      endDate: referenceDateKey,
      titleKey: 'consistency.missions.daily.topic.title',
      descriptionKey: 'consistency.missions.daily.topic.description',
      params: {
        topic: chosenTopic.name,
        subject: topicSubj?.name ?? 'Subject',
      },
      targetValue: 1,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'topics',
      status: 'available',
      subjectId: chosenTopic.subjectId,
      subjectName: topicSubj?.name,
      subjectColorKey: topicSubj?.colorKey,
      topicId: chosenTopic.id,
      topicTitle: chosenTopic.name,
      baselineTopicCompletedCount: completedTopicsCountNow,
      actionRoute: `${ROUTES.subjects}/${encodeURIComponent(
        chosenTopic.subjectId,
      )}`,
      actionLabelKey: 'consistency.missions.action.openSubject',
      secondaryRoute: `${ROUTES.focus}?subjectId=${encodeURIComponent(
        chosenTopic.subjectId,
      )}&topicId=${encodeURIComponent(chosenTopic.id)}`,
      secondaryLabelKey: 'consistency.missions.action.startFocus',
      createdAt: now,
      updatedAt: now,
    });
  }

  if (activeSubjects.length > 0 && missions.length < 4) {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const sortedSubjects = [...activeSubjects].sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
    );
    const chosenSubject =
      sortedSubjects[dateSeed % Math.min(sortedSubjects.length, 3)] ??
      sortedSubjects[0];
    const subjMinutes = Math.max(
      20,
      Math.min(45, chosenSubject.dailyTargetMinutes || 30),
    );

    missions.push({
      id: `mission-daily-subject-${referenceDateKey}-${chosenSubject.id}`,
      userId,
      horizon: 'daily',
      category: 'subject_study',
      rarity: 'rare',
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
  }

  // 5. Revision Quest (if the student has due revision items today and < 4 missions)
  const dueRevisionCount = revisionSchedules.filter(
    (s) => s.status !== 'mastered' && (s.nextReviewDate ?? s.dueDate) <= referenceDateKey,
  ).length;

  if (dueRevisionCount > 0 && missions.length < 4) {
    const revTarget = Math.min(3, dueRevisionCount);
    missions.push({
      id: `mission-daily-revision-${referenceDateKey}`,
      userId,
      horizon: 'daily',
      category: 'revision_items',
      rarity: 'special',
      periodKey: referenceDateKey,
      startDate: referenceDateKey,
      endDate: referenceDateKey,
      titleKey: 'consistency.missions.daily.revision.title',
      descriptionKey: 'consistency.missions.daily.revision.description',
      params: { count: revTarget },
      targetValue: revTarget,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'reviews',
      status: 'available',
      actionRoute: ROUTES.revision,
      actionLabelKey: 'consistency.missions.action.startRevision',
      createdAt: now,
      updatedAt: now,
    });
  }

  // 6. Practice Quest (ensures variety and fills up to 4 quests when needed)
  if (missions.length < 4) {
    const practiceTarget = 5;
    missions.push({
      id: `mission-daily-practice-${referenceDateKey}`,
      userId,
      horizon: 'daily',
      category: 'practice_questions',
      rarity: 'special',
      periodKey: referenceDateKey,
      startDate: referenceDateKey,
      endDate: referenceDateKey,
      titleKey: 'consistency.missions.daily.practice.title',
      descriptionKey: 'consistency.missions.daily.practice.description',
      params: { count: practiceTarget },
      targetValue: practiceTarget,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'questions',
      status: 'available',
      actionRoute: ROUTES.practice,
      actionLabelKey: 'consistency.missions.action.startPractice',
      createdAt: now,
      updatedAt: now,
    });
  }

  // 7. Consistency Quest (ensures we always reach 4 daily quests)
  if (missions.length < 4) {
    const targetMin =
      preferences && preferences.thresholdMode === 'custom_minutes'
        ? Math.max(15, preferences.customThresholdMinutes || 25)
        : Math.max(25, Math.min(60, effectiveDailyRef));

    missions.push({
      id: `mission-daily-consistency-${referenceDateKey}`,
      userId,
      horizon: 'daily',
      category: 'consistency_target',
      rarity: 'special',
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
      secondaryRoute: ROUTES.progress,
      secondaryLabelKey: 'nav.timetable',
      createdAt: now,
      updatedAt: now,
    });
  }

  return missions.slice(0, 4);
}

/**
 * Deterministically generates 4 Weekly Challenges for the ISO week containing `referenceDateKey`.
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

  const availableDaysCount =
    preferences?.preferredStudyDays?.length ||
    profile?.availability?.availableDays?.length ||
    5;

  const weeklyTargetMinutes = resolveRealisticWeeklyChallengeMinutes({
    goals,
    profile,
    preferences,
  });

  // 1. Weekly Focus Journey - Realistic Study Time Challenge
  missions.push({
    id: `mission-weekly-time-${weekStartDate}`,
    userId,
    horizon: 'weekly',
    category: 'weekly_study_time',
    rarity: 'epic',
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
    secondaryRoute: ROUTES.progress,
    secondaryLabelKey: 'nav.timetable',
    createdAt: now,
    updatedAt: now,
  });

  // 2. Session Explorer - Weekly Focus Sessions Challenge
  const weeklySessionTarget = Math.max(3, Math.min(10, availableDaysCount));
  missions.push({
    id: `mission-weekly-sessions-${weekStartDate}`,
    userId,
    horizon: 'weekly',
    category: 'weekly_focus_sessions',
    rarity: 'epic',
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

  // 3. Consistency Quest - Weekly Qualifying Study Days Challenge
  const targetQualifyingDays = Math.max(
    2,
    Math.min(5, Math.max(2, availableDaysCount - 1)),
  );
  missions.push({
    id: `mission-weekly-qualifying-days-${weekStartDate}`,
    userId,
    horizon: 'weekly',
    category: 'weekly_qualifying_days',
    rarity: 'epic',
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
    actionRoute: ROUTES.progress,
    actionLabelKey: 'nav.timetable',
    createdAt: now,
    updatedAt: now,
  });

  // 4. Subject Explorer OR Weekly Practice Challenge
  const activeSubjects = subjects.filter((s) => s.isActive);
  if (activeSubjects.length >= 2) {
    const multiTarget = Math.min(3, activeSubjects.length);
    missions.push({
      id: `mission-weekly-multi-subject-${weekStartDate}`,
      userId,
      horizon: 'weekly',
      category: 'weekly_multi_subject',
      rarity: 'epic',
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
    const subjWeeklyTarget = Math.max(
      60,
      Math.min(300, (subj.dailyTargetMinutes || 30) * 3),
    );
    missions.push({
      id: `mission-weekly-subject-${weekStartDate}-${subj.id}`,
      userId,
      horizon: 'weekly',
      category: 'weekly_subject_target',
      rarity: 'epic',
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
  } else {
    missions.push({
      id: `mission-weekly-practice-${weekStartDate}`,
      userId,
      horizon: 'weekly',
      category: 'practice_questions',
      rarity: 'epic',
      periodKey: weekStartDate,
      startDate: weekStartDate,
      endDate: weekEndDate,
      titleKey: 'consistency.missions.weekly.practice.title',
      descriptionKey: 'consistency.missions.weekly.practice.description',
      params: { count: 15 },
      targetValue: 15,
      currentValue: 0,
      progressPercentage: 0,
      unit: 'questions',
      status: 'available',
      actionRoute: ROUTES.practice,
      actionLabelKey: 'consistency.missions.action.startPractice',
      createdAt: now,
      updatedAt: now,
    });
  }

  return missions;
}

/**
 * Recomputes mission progress and lifecycle status strictly from real recorded study slices,
 * topic completion records, practice quiz attempts, and revision reviews.
 * - Enforces the non-deletion rule: system-generated missions are never hidden as `'dismissed'`.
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
  quizAttempts?: QuizAttemptRecord[];
  revisionSchedules?: RevisionScheduleEntry[];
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
    quizAttempts = [],
    revisionSchedules = [],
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

      case 'practice_questions': {
        let answeredCount = 0;
        for (const attempt of quizAttempts) {
          if (
            attempt.status !== 'completed' &&
            attempt.status !== 'expired'
          ) {
            continue;
          }
          const attemptDate = (
            attempt.submittedAt ||
            attempt.updatedAt ||
            attempt.startedAt
          ).slice(0, 10);
          if (
            attemptDate < mission.startDate ||
            attemptDate > mission.endDate
          ) {
            continue;
          }
          if (
            mission.subjectId &&
            attempt.config.subjectIds.length > 0 &&
            !attempt.config.subjectIds.includes(mission.subjectId)
          ) {
            continue;
          }
          answeredCount += Math.max(0, attempt.scoreSummary?.attemptedCount ?? 0);
        }
        currentValue = answeredCount;
        break;
      }

      case 'revision_items': {
        let completedReviews = 0;
        for (const schedule of revisionSchedules) {
          for (const ev of schedule.reviewHistory ?? []) {
            const evDate = ev.reviewedAt.slice(0, 10);
            if (evDate >= mission.startDate && evDate <= mission.endDate) {
              completedReviews += 1;
            }
          }
        }
        currentValue = completedReviews;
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

    const targetValue = Math.max(1, Math.round(mission.targetValue || 1));
    const safeCurrent = Math.max(0, Math.round(currentValue || 0));
    const progressPercentage = Math.min(
      100,
      Math.max(0, Math.round((safeCurrent / targetValue) * 100)),
    );

    let nextStatus: MissionLifecycleStatus = 'available';
    let completedAt = mission.completedAt;

    if (safeCurrent >= targetValue) {
      nextStatus = 'completed';
      if (!completedAt) {
        completedAt = now;
      }
    } else if (mission.endDate < referenceDateKey) {
      nextStatus = 'expired';
      completedAt = undefined;
    } else if (safeCurrent > 0) {
      nextStatus = 'in_progress';
      completedAt = undefined;
    } else {
      nextStatus = 'available';
      completedAt = undefined;
    }

    return {
      ...mission,
      rarity: getMissionRarity(mission),
      targetValue,
      currentValue: safeCurrent,
      progressPercentage,
      status: nextStatus,
      completedAt,
      updatedAt: now,
    };
  });
}
