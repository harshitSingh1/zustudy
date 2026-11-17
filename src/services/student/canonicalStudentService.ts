import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  formatLocalDateKey,
  getIsoWeekBounds,
  getMonthBounds,
} from '@/services/analytics/dateRangeUtils';
import {
  buildTwelveMonthActivitySummary,
  filterSlicesForDateRange,
  normalizeAndSplitSessions,
  sumSlicesMinutes,
  type TwelveMonthActivitySummary,
} from '@/services/analytics/studyTimeAggregator';
import { computeAuthoritativeStreakAndConsistency } from '@/services/consistency/streakEngine';
import { ACHIEVEMENT_CATALOGUE } from '@/services/gamification/achievementEngine';
import { computeLevelProgressionSnapshot } from '@/services/gamification/levelEngine';
import { isRewardRuleSatisfied, REWARD_CATALOGUE } from '@/services/gamification/rewardEngine';
import {
  calculateAcademicProfileCompletion,
  resolveStudentDisplayName,
  type AcademicProfileCompletionResult,
} from '@/services/profile/profileCompletion';
import { resolveCanonicalDailyGoalFromProfile } from '@/services/student/availabilityGoalCalculator';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type {
  AchievementRarity,
  ComebackModeState,
  ConsistencyPreferences,
  EducationStageKey,
  GoalRecord,
  PlannerPreferences,
  RecordedStudySession,
  StreakAndConsistencySummary,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  SubjectRecord,
  TimetableSessionBlock,
  TopicRecord,
} from '@/types/domain';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';

const SYNTHETIC_COLLEGE_PLACEHOLDERS = new Set([
  'college / university',
  'college/university',
  'n/a',
  'na',
  'none',
  'not provided',
  '-',
]);

const GENERIC_ACADEMIC_FOCUS_LABELS = new Set([
  'competitive & academic preparation',
  'general mastery',
  'general studies',
]);

export interface CanonicalTargetExamSummary {
  primaryExamId: string | null;
  primaryExamName: string | null;
  targetYear: number | null;
  primaryExamLabel: string;
  allExamsLabel: string;
  hasSelectedExam: boolean;
  isExploring: boolean;
}

export interface CanonicalEducationSummary {
  stageKey: EducationStageKey;
  stageLabel: string;
  prepStatusLabel: string;
  collegeName: string | null;
  streamOrCourse: string | null;
  className: string | null;
  board: string | null;
  summaryLine: string;
}

export interface CanonicalStudyTargets {
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  activeAvailableDays: number[];
  source: 'goal' | 'profile_goal' | 'planner' | 'availability' | 'default';
}

export interface CanonicalStudyMetrics {
  referenceDateKey: string;
  targets: CanonicalStudyTargets;
  todayStudyMinutes: number;
  todayTimerMinutes: number;
  todayManualMinutes: number;
  thisWeekStudyMinutes: number;
  thisMonthStudyMinutes: number;
  past12MonthsMinutes: number;
  lifetimeStudyMinutes: number;
  completedSessionsCount: number;
  activeDaysCount: number;
  streakSummary: StreakAndConsistencySummary;
  twelveMonthSummary: TwelveMonthActivitySummary;
}

export function resolveCanonicalUserId(
  authUser?: AuthenticatedUserSummary | null,
): string {
  return authUser?.id?.trim() || DEMO_USER_ID;
}

/**
 * Checks whether a study session belongs to `targetUserId`.
 * Safely maps legacy `'local-student'` and active authenticated/onboarding user IDs
 * to the current local student, while strictly isolating synthetic (`usr-student-*`)
 * or foreign multi-user records.
 */
export function sessionBelongsToStudent(
  session: Pick<RecordedStudySession, 'userId' | 'source'>,
  targetUserId: string,
  onboardingProfileUserId?: string | null,
): boolean {
  if (session.source !== 'user') {
    return false;
  }
  return recordBelongsToLocalUser(
    session.userId,
    targetUserId,
    onboardingProfileUserId,
  );
}

export function sanitizeOptionalCollegeName(
  rawCollegeName?: string | null,
): string | null {
  if (!rawCollegeName || typeof rawCollegeName !== 'string') {
    return null;
  }
  const trimmed = rawCollegeName.trim();
  if (trimmed.length < 2) {
    return null;
  }
  if (SYNTHETIC_COLLEGE_PLACEHOLDERS.has(trimmed.toLowerCase())) {
    return null;
  }
  return trimmed;
}

export function resolveTargetExamSummary(
  profile?: StudentOnboardingProfile | null,
  fallbackAcademicFocus?: string | null,
  notConfiguredLabel = 'Not selected yet',
): CanonicalTargetExamSummary {
  const exams = Array.isArray(profile?.examinations) ? profile.examinations : [];

  if (exams.length > 0) {
    const primary = exams[0];
    const primaryName = primary.name.trim();
    const targetYear =
      typeof primary.targetYear === 'number' && primary.targetYear > 2000
        ? primary.targetYear
        : null;
    const primaryLabel = targetYear
      ? `${primaryName} · ${targetYear}`
      : primaryName;
    const allLabels = exams
      .map((exam) => {
        const name = exam.name.trim();
        return exam.targetYear ? `${name} · ${exam.targetYear}` : name;
      })
      .join(', ');

    return {
      primaryExamId: primary.id,
      primaryExamName: primaryName,
      targetYear,
      primaryExamLabel: primaryLabel,
      allExamsLabel: allLabels,
      hasSelectedExam: true,
      isExploring: false,
    };
  }

  if (profile?.exploringExaminations) {
    return {
      primaryExamId: null,
      primaryExamName: null,
      targetYear: null,
      primaryExamLabel: 'Exploring Examinations',
      allExamsLabel: 'Exploring Examinations',
      hasSelectedExam: false,
      isExploring: true,
    };
  }

  const legacyProfile = profile as (StudentOnboardingProfile & {
    examOrCourseName?: string;
  }) | null;

  const candidates = [
    legacyProfile?.examOrCourseName,
    fallbackAcademicFocus,
  ];
  for (const cand of candidates) {
    if (
      cand &&
      typeof cand === 'string' &&
      cand.trim().length >= 2 &&
      !GENERIC_ACADEMIC_FOCUS_LABELS.has(cand.trim().toLowerCase())
    ) {
      return {
        primaryExamId: null,
        primaryExamName: cand.trim(),
        targetYear: null,
        primaryExamLabel: cand.trim(),
        allExamsLabel: cand.trim(),
        hasSelectedExam: true,
        isExploring: false,
      };
    }
  }

  return {
    primaryExamId: null,
    primaryExamName: null,
    targetYear: null,
    primaryExamLabel: notConfiguredLabel,
    allExamsLabel: notConfiguredLabel,
    hasSelectedExam: false,
    isExploring: false,
  };
}

export function resolveEducationSummary(
  profile?: StudentOnboardingProfile | null,
): CanonicalEducationSummary {
  const edu = (profile?.education ?? {
    type: 'aspirant',
    educationStage: 'graduate',
    attendsCoaching: false,
    coachingSchedule: [],
  }) as StudentOnboardingProfile['education'] & {
    collegeName?: string;
    degree?: string;
    educationLevel?: string;
  };

  let stageKey: EducationStageKey = 'graduate';
  if (edu.educationStage) {
    stageKey = edu.educationStage;
  } else if (edu.type === 'school') {
    stageKey = 'school';
  } else if (edu.type === 'college') {
    stageKey = 'college';
  } else if (edu.type === 'independent') {
    stageKey = 'other';
  } else if (edu.course === 'Working Professional') {
    stageKey = 'working_professional';
  } else if (
    edu.educationLevel &&
    edu.educationLevel.toLowerCase().includes('college')
  ) {
    stageKey = 'college';
  } else if (
    edu.educationLevel &&
    edu.educationLevel.toLowerCase().includes('school')
  ) {
    stageKey = 'school';
  } else {
    stageKey = 'graduate';
  }

  const stageLabelMap: Record<EducationStageKey, string> = {
    graduate: 'Graduate',
    college: 'College Student',
    school: 'School Student',
    working_professional: 'Working Professional',
    other: 'Independent Learner',
  };

  const prepStatusLabel =
    edu.type === 'aspirant'
      ? 'Full-time Exam Aspirant'
      : edu.type === 'college'
        ? 'College + Exam Prep'
        : edu.type === 'school'
          ? 'School + Exam Prep'
          : 'Independent Learner';

  const collegeName = sanitizeOptionalCollegeName(
    edu.institutionName || edu.collegeName,
  );

  const rawCourse = (edu.course || edu.degree || edu.branch || '').trim();
  const streamOrCourse =
    rawCourse &&
    !['graduate', 'working professional', 'other'].includes(
      rawCourse.toLowerCase(),
    )
      ? rawCourse
      : edu.stream?.trim() || null;

  const className = edu.className?.trim() || null;
  const board = edu.customBoard?.trim() || edu.board?.trim() || null;

  const parts = [stageLabelMap[stageKey]];
  if (stageKey === 'school' && className) {
    parts.push(className);
  } else if (streamOrCourse) {
    parts.push(streamOrCourse);
  }
  if (collegeName) {
    parts.push(collegeName);
  }

  return {
    stageKey,
    stageLabel: stageLabelMap[stageKey],
    prepStatusLabel,
    collegeName,
    streamOrCourse,
    className,
    board,
    summaryLine: parts.join(' · '),
  };
}

export function resolveAuthoritativeStudyTargets(params: {
  profile?: StudentOnboardingProfile | null;
  goals?: readonly GoalRecord[];
  plannerPreferences?: PlannerPreferences | null;
  explicitDailyOverride?: number;
}): CanonicalStudyTargets {
  const { profile, goals = [], plannerPreferences, explicitDailyOverride } = params;

  const availableDays =
    profile?.availability?.availableDays &&
    profile.availability.availableDays.length > 0
      ? [...profile.availability.availableDays]
      : [1, 2, 3, 4, 5, 6, 7];

  const activeDailyGoal = goals.find(
    (g) => g.type === 'daily_study_time' && g.status === 'active' && g.targetValue > 0,
  );
  const activeWeeklyGoal = goals.find(
    (g) =>
      g.type === 'weekly_study_time' && g.status === 'active' && g.targetValue > 0,
  );

  const profileGoalResolved = resolveCanonicalDailyGoalFromProfile(profile);
  const profileDailyGoal =
    profile?.goals?.dailyStudyMinutes && profile.goals.dailyStudyMinutes > 0
      ? profile.goals.dailyStudyMinutes
      : null;
  const legacyDailyTarget = (
    profile as (StudentOnboardingProfile & { dailyStudyTargetMinutes?: number }) | null
  )?.dailyStudyTargetMinutes;
  const plannerDailyTarget =
    plannerPreferences?.defaultDailyTargetMinutes &&
    plannerPreferences.defaultDailyTargetMinutes > 0
      ? plannerPreferences.defaultDailyTargetMinutes
      : null;
  const availabilityDaily =
    profile?.availability?.dailyAvailableMinutes &&
    profile.availability.dailyAvailableMinutes > 0
      ? profileGoalResolved.canonicalDailyGoalMinutes
      : null;

  let dailyTargetMinutes = 210;
  let source: CanonicalStudyTargets['source'] = 'default';

  if (explicitDailyOverride && explicitDailyOverride > 0) {
    dailyTargetMinutes = Math.round(explicitDailyOverride);
    source = 'planner';
  } else if (activeDailyGoal) {
    dailyTargetMinutes = Math.round(activeDailyGoal.targetValue);
    source = 'goal';
  } else if (profileDailyGoal) {
    dailyTargetMinutes = Math.round(profileDailyGoal);
    source = 'profile_goal';
  } else if (legacyDailyTarget && legacyDailyTarget > 0) {
    dailyTargetMinutes = Math.round(legacyDailyTarget);
    source = 'profile_goal';
  } else if (plannerDailyTarget) {
    dailyTargetMinutes = Math.round(plannerDailyTarget);
    source = 'planner';
  } else if (availabilityDaily) {
    dailyTargetMinutes = Math.round(availabilityDaily);
    source = 'availability';
  }

  const profileWeeklyGoal =
    profile?.goals?.weeklyStudyMinutes && profile.goals.weeklyStudyMinutes > 0
      ? profile.goals.weeklyStudyMinutes
      : null;

  const weeklyTargetMinutes = activeWeeklyGoal
    ? Math.round(activeWeeklyGoal.targetValue)
    : profileWeeklyGoal
      ? Math.round(profileWeeklyGoal)
      : dailyTargetMinutes * Math.max(1, availableDays.length);

  return {
    dailyTargetMinutes,
    weeklyTargetMinutes,
    activeAvailableDays: availableDays,
    source,
  };
}

export function computeCanonicalStudyMetrics(params: {
  sessions: RecordedStudySession[];
  subjects?: SubjectRecord[];
  topics?: TopicRecord[];
  timetableBlocks?: TimetableSessionBlock[];
  goals?: GoalRecord[];
  consistencyPreferences?: ConsistencyPreferences | null;
  comebackState?: ComebackModeState | null;
  profile?: StudentOnboardingProfile | null;
  plannerPreferences?: PlannerPreferences | null;
  referenceDateKey?: string;
  userId?: string;
}): CanonicalStudyMetrics {
  const referenceDateKey =
    params.referenceDateKey || formatLocalDateKey(new Date());
  const userSessions = params.userId
    ? params.sessions.filter((s) => sessionBelongsToStudent(s, params.userId!))
    : params.sessions.filter((s) => s.source === 'user');

  const targets = resolveAuthoritativeStudyTargets({
    profile: params.profile,
    goals: params.goals,
    plannerPreferences: params.plannerPreferences,
  });

  const allValidSlices = normalizeAndSplitSessions(userSessions, referenceDateKey);
  const todaySlices = filterSlicesForDateRange(
    allValidSlices,
    referenceDateKey,
    referenceDateKey,
  );
  const todayAgg = sumSlicesMinutes(todaySlices);
  const todayStudyMinutes = todayAgg.totalActualMinutes;
  const todayTimerMinutes = todayAgg.timerMinutes;
  const todayManualMinutes = todayAgg.manualMinutes;

  const { weekStartDate, weekEndDate } = getIsoWeekBounds(referenceDateKey);
  const thisWeekStudyMinutes = sumSlicesMinutes(
    filterSlicesForDateRange(allValidSlices, weekStartDate, weekEndDate),
  ).totalActualMinutes;

  const monthBounds = getMonthBounds(referenceDateKey);
  const thisMonthStudyMinutes = sumSlicesMinutes(
    filterSlicesForDateRange(
      allValidSlices,
      monthBounds.startDate,
      monthBounds.endDate,
    ),
  ).totalActualMinutes;

  const twelveMonthSummary = buildTwelveMonthActivitySummary({
    allValidSlices,
    referenceDateKey,
    dailyTargetMinutes: targets.dailyTargetMinutes,
    preferences: params.consistencyPreferences,
    comebackState: params.comebackState,
    goals: params.goals,
    profile: params.profile,
  });

  const lifetimeStudyMinutes = sumSlicesMinutes(allValidSlices).totalActualMinutes;
  const activeDatesSet = new Set(allValidSlices.map((s) => s.localDate));

  const completedSessionsCount = userSessions.filter(
    (s) => s.status === 'completed' && s.activeMs >= 60_000,
  ).length;

  const streakSummary = computeAuthoritativeStreakAndConsistency({
    allValidSlices,
    referenceDateKey,
    preferences: params.consistencyPreferences,
    comebackState: params.comebackState,
    goals: params.goals,
    profile: params.profile,
  });

  return {
    referenceDateKey,
    targets,
    todayStudyMinutes,
    todayTimerMinutes,
    todayManualMinutes,
    thisWeekStudyMinutes,
    thisMonthStudyMinutes,
    past12MonthsMinutes: twelveMonthSummary.totalStudyMinutes,
    lifetimeStudyMinutes,
    completedSessionsCount,
    activeDaysCount: activeDatesSet.size,
    streakSummary,
    twelveMonthSummary,
  };
}

export interface SynchronizeStudyTargetsParams {
  userId?: string;
  dailyStudyMinutes?: number;
  weeklyStudyMinutes?: number;
  onboardingProfileStore: VersionedStore<StudentOnboardingProfile>;
  goalsStore: VersionedStore<GoalRecord[]>;
  plannerPreferencesStore: VersionedStore<PlannerPreferences>;
  referenceDateKey?: string;
}

/**
 * Synchronizes daily and weekly study targets atomically across Onboarding Profile,
 * Active Study Goals, and Planner Preferences stores so all 7 workspaces remain aligned.
 */
export function synchronizeStudyTargetsInStores(
  params: SynchronizeStudyTargetsParams,
): {
  updatedProfile: StudentOnboardingProfile | null;
  updatedGoals: GoalRecord[];
  updatedPlannerPreferences: PlannerPreferences | null;
} {
  const userId = params.userId ?? DEMO_USER_ID;
  const nowIso = new Date().toISOString();
  const refDateKey = params.referenceDateKey || formatLocalDateKey(new Date());

  const existingProfile = params.onboardingProfileStore.read();
  const existingGoals = params.goalsStore.read() ?? [];
  const existingPlanner = params.plannerPreferencesStore.read();

  const availableDaysCount = Math.max(
    1,
    existingProfile?.availability?.availableDays?.length ?? 7,
  );

  const activeOwnerIds = new Set<string>([userId, DEMO_USER_ID]);
  if (existingProfile?.userId && !existingProfile.userId.startsWith('usr-student-')) {
    activeOwnerIds.add(existingProfile.userId);
  }
  const isOwnerRecord = (recordUserId?: string) =>
    Boolean(
      recordUserId &&
        (activeOwnerIds.has(recordUserId) ||
          (userId === DEMO_USER_ID && !recordUserId.startsWith('usr-student-'))),
    );

  const currentTargets = resolveAuthoritativeStudyTargets({
    profile: existingProfile,
    goals: existingGoals.filter((g) => isOwnerRecord(g.userId)),
    plannerPreferences:
      existingPlanner && isOwnerRecord(existingPlanner.userId)
        ? existingPlanner
        : null,
  });

  const nextDaily =
    params.dailyStudyMinutes !== undefined && params.dailyStudyMinutes > 0
      ? Math.max(15, Math.min(960, Math.round(params.dailyStudyMinutes)))
      : currentTargets.dailyTargetMinutes;

  const nextWeekly =
    params.weeklyStudyMinutes !== undefined && params.weeklyStudyMinutes > 0
      ? Math.max(30, Math.min(6720, Math.round(params.weeklyStudyMinutes)))
      : params.dailyStudyMinutes !== undefined
        ? nextDaily * availableDaysCount
        : currentTargets.weeklyTargetMinutes;

  let updatedProfile: StudentOnboardingProfile | null = existingProfile;
  if (existingProfile && isOwnerRecord(existingProfile.userId)) {
    updatedProfile = {
      ...existingProfile,
      goals: {
        ...existingProfile.goals,
        dailyStudyMinutes: nextDaily,
        weeklyStudyMinutes: nextWeekly,
      },
      updatedAt: nowIso,
    };
    params.onboardingProfileStore.write(updatedProfile);
  }

  let updatedDailyGoal = false;
  let updatedWeeklyGoal = false;
  const nextGoals = existingGoals.map((g) => {
    if (!isOwnerRecord(g.userId) || g.status !== 'active') {
      return g;
    }
    if (g.type === 'daily_study_time') {
      updatedDailyGoal = true;
      return {
        ...g,
        targetValue: nextDaily,
        updatedAt: nowIso,
      };
    }
    if (g.type === 'weekly_study_time') {
      updatedWeeklyGoal = true;
      return {
        ...g,
        targetValue: nextWeekly,
        updatedAt: nowIso,
      };
    }
    return g;
  });

  const goalOwnerId = existingProfile?.userId || userId;

  if (!updatedDailyGoal && params.dailyStudyMinutes !== undefined) {
    nextGoals.push({
      id: `goal-daily-${goalOwnerId}`,
      userId: goalOwnerId,
      type: 'daily_study_time',
      title: 'Daily Study Time Goal',
      frequency: 'daily',
      targetValue: nextDaily,
      unit: 'minutes',
      startDate: refDateKey,
      status: 'active',
      history: [],
      source: 'user',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  if (
    !updatedWeeklyGoal &&
    (params.weeklyStudyMinutes !== undefined || params.dailyStudyMinutes !== undefined)
  ) {
    nextGoals.push({
      id: `goal-weekly-${goalOwnerId}`,
      userId: goalOwnerId,
      type: 'weekly_study_time',
      title: 'Weekly Study Time Goal',
      frequency: 'weekly',
      targetValue: nextWeekly,
      unit: 'minutes',
      startDate: refDateKey,
      status: 'active',
      history: [],
      source: 'user',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  params.goalsStore.write(nextGoals);

  let updatedPlannerPreferences: PlannerPreferences | null = existingPlanner;
  if (existingPlanner && isOwnerRecord(existingPlanner.userId)) {
    updatedPlannerPreferences = {
      ...existingPlanner,
      defaultDailyTargetMinutes: Math.max(30, Math.min(960, nextDaily)),
      updatedAt: nowIso,
    };
    params.plannerPreferencesStore.write(updatedPlannerPreferences);
  }

  return {
    updatedProfile,
    updatedGoals: nextGoals.filter((g) => isOwnerRecord(g.userId)),
    updatedPlannerPreferences,
  };
}

export function buildCanonicalProfileCompletionSummary(params: {
  profile?: StudentOnboardingProfile | null;
  subjects?: readonly SubjectRecord[];
  authUser?: AuthenticatedUserSummary | null;
}): AcademicProfileCompletionResult {
  const completedSteps = params.profile?.onboardingCompleted
    ? ([
        'welcome',
        'examinations',
        'education',
        'subjects',
        'availability',
        'preferences',
        'goals',
        'review',
      ] as const)
    : [];

  return calculateAcademicProfileCompletion({
    profile: params.profile ?? null,
    completedSteps,
    subjects: params.subjects,
    authUser: params.authUser ?? null,
  });
}

export interface CanonicalPinnedShowcaseBadge {
  id: string;
  name: string;
  nameHi: string;
  rarity: AchievementRarity;
  badgeTitle: string;
  iconKey: string;
}

export interface CanonicalGamificationSummary {
  xpTotal: number;
  currentLevel: number;
  rankName: string;
  rankNameHi: string;
  currentLevelStartXp: number;
  nextLevelRequiredXp: number;
  xpIntoCurrentLevel: number;
  nextLevelSpan: number;
  progressPercentage: number;
  xpNeededForNextLevel: number;
  equippedTitleId: string;
  equippedTitleName: string;
  equippedTitleNameHi: string;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  maxShowcaseSlots: number;
  pinnedShowcaseBadgeCount: number;
  pinnedShowcaseBadges: CanonicalPinnedShowcaseBadge[];
  favoriteSubjectNames: string[];
  studyMotto: string | null;
}

const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENT_CATALOGUE.map((a) => [a.id, a]));
const REWARD_BY_ID = new Map(REWARD_CATALOGUE.map((r) => [r.id, r]));

export function resolveCanonicalGamificationSummary(params: {
  xpTotal: number;
  unlockedAchievementIds: Iterable<string>;
  unlockedRewardIds?: Iterable<string>;
  personalization?: Partial<StudentPersonalizationProfile> | null;
  subjectNameLookup?: Map<string, string>;
  resolveSubjectName?: (subjectId: string) => string | null;
  fallbackSubjectNames?: readonly string[];
}): CanonicalGamificationSummary {
  const safeXp = Math.max(0, Math.round(params.xpTotal || 0));
  const levelSnapshot = computeLevelProgressionSnapshot(safeXp);
  const nextLevelSpan = Math.max(
    1,
    levelSnapshot.nextLevelRequiredXp - levelSnapshot.currentLevelStartXp,
  );

  const unlockedAchSet = new Set<string>();
  for (const id of params.unlockedAchievementIds) {
    if (typeof id === 'string' && id.trim()) {
      unlockedAchSet.add(id.trim());
    }
  }

  const unlockedRewSet = new Set<string>();
  for (const id of params.unlockedRewardIds ?? []) {
    if (typeof id === 'string' && id.trim()) {
      unlockedRewSet.add(id.trim());
    }
  }

  const showcaseRewardDef = REWARD_BY_ID.get('reward_showcase_slot_6');
  const expandedByRule = showcaseRewardDef
    ? isRewardRuleSatisfied(showcaseRewardDef.unlockRule, {
        totalXp: levelSnapshot.totalXp,
        currentLevel: levelSnapshot.currentLevel,
        unlockedAchievementIds: unlockedAchSet,
      }).satisfied
    : false;
  const maxShowcaseSlots =
    unlockedRewSet.has('reward_showcase_slot_6') || expandedByRule ? 6 : 3;

  const rawShowcaseIds = Array.isArray(params.personalization?.showcaseAchievementIds)
    ? params.personalization.showcaseAchievementIds
    : [];
  const pinnedIds: string[] = [];
  const seenPinned = new Set<string>();
  for (const id of rawShowcaseIds) {
    if (pinnedIds.length >= maxShowcaseSlots) break;
    const cleanId = typeof id === 'string' ? id.trim() : '';
    if (!cleanId || seenPinned.has(cleanId) || !unlockedAchSet.has(cleanId)) {
      continue;
    }
    seenPinned.add(cleanId);
    pinnedIds.push(cleanId);
  }

  const pinnedShowcaseBadges: CanonicalPinnedShowcaseBadge[] = pinnedIds.map((id) => {
    const def = ACHIEVEMENT_BY_ID.get(id);
    if (def) {
      return {
        id: def.id,
        name: def.name,
        nameHi: def.nameHi,
        rarity: def.rarity,
        badgeTitle: def.badgeTitle,
        iconKey: def.iconKey,
      };
    }
    return {
      id,
      name: id,
      nameHi: id,
      rarity: 'bronze',
      badgeTitle: id,
      iconKey: 'Award',
    };
  });

  const requestedTitleId =
    typeof params.personalization?.equippedTitleId === 'string' &&
    params.personalization.equippedTitleId.trim()
      ? params.personalization.equippedTitleId.trim()
      : 'reward_title_dedicated_aspirant';
  const titleReward =
    REWARD_BY_ID.get(requestedTitleId) ??
    REWARD_BY_ID.get('reward_title_dedicated_aspirant');
  const equippedTitleId = titleReward?.id ?? 'reward_title_dedicated_aspirant';
  const equippedTitleName = titleReward?.name ?? 'Dedicated Aspirant Title';
  const equippedTitleNameHi = titleReward?.nameHi ?? 'समर्पित अभ्यर्थी उपाधि';

  const favoriteSubjectNames: string[] = [];
  const seenFavs = new Set<string>();
  const rawFavIds = Array.isArray(params.personalization?.favoriteSubjectIds)
    ? params.personalization.favoriteSubjectIds
    : [];
  for (const rawId of rawFavIds) {
    const cleanId = typeof rawId === 'string' ? rawId.trim() : '';
    if (!cleanId) continue;
    let resolved: string | null = null;
    if (params.resolveSubjectName) {
      resolved = params.resolveSubjectName(cleanId);
    } else if (params.subjectNameLookup) {
      resolved =
        params.subjectNameLookup.get(cleanId) ||
        params.subjectNameLookup.get(cleanId.toLowerCase()) ||
        params.subjectNameLookup.get(cleanId.replace(/-/g, '_').toLowerCase()) ||
        params.subjectNameLookup.get(cleanId.replace(/_/g, '-').toLowerCase()) ||
        null;
    }
    if (resolved && resolved !== 'Unassigned' && !seenFavs.has(resolved)) {
      seenFavs.add(resolved);
      favoriteSubjectNames.push(resolved);
    }
  }
  if (favoriteSubjectNames.length === 0 && Array.isArray(params.fallbackSubjectNames)) {
    for (const name of params.fallbackSubjectNames.slice(0, 4)) {
      if (name && !seenFavs.has(name)) {
        seenFavs.add(name);
        favoriteSubjectNames.push(name);
      }
    }
  }

  return {
    xpTotal: levelSnapshot.totalXp,
    currentLevel: levelSnapshot.currentLevel,
    rankName: levelSnapshot.rank.name,
    rankNameHi: levelSnapshot.rank.nameHi,
    currentLevelStartXp: levelSnapshot.currentLevelStartXp,
    nextLevelRequiredXp: levelSnapshot.nextLevelRequiredXp,
    xpIntoCurrentLevel: levelSnapshot.xpIntoCurrentLevel,
    nextLevelSpan,
    progressPercentage: levelSnapshot.progressPercentage,
    xpNeededForNextLevel: levelSnapshot.xpNeededForNextLevel,
    equippedTitleId,
    equippedTitleName,
    equippedTitleNameHi: equippedTitleNameHi,
    unlockedAchievementsCount: unlockedAchSet.size,
    totalAchievementsCount: ACHIEVEMENT_CATALOGUE.length,
    maxShowcaseSlots,
    pinnedShowcaseBadgeCount: pinnedShowcaseBadges.length,
    pinnedShowcaseBadges,
    favoriteSubjectNames,
    studyMotto: params.personalization?.bioStatus?.trim() || null,
  };
}

export { resolveStudentDisplayName };
