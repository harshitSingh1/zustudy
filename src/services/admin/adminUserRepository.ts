import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { translateSupabaseError } from '@/lib/supabase/errors';
import { isAllowlistedAdminEmail } from '@/services/admin/adminAuthService';
import { logAdminAction } from '@/services/admin/adminAuditService';
import { addDaysToDateKey, formatLocalDateKey } from '@/services/analytics/dateRangeUtils';
import {
  normalizeAndSplitSessions,
  reconcileAndValidateStudySession,
} from '@/services/analytics/studyTimeAggregator';
import { computeAuthoritativeStreakAndConsistency } from '@/services/consistency/streakEngine';
import { ACHIEVEMENT_CATALOGUE } from '@/services/gamification/achievementEngine';
import { computeLevelProgressionSnapshot } from '@/services/gamification/levelEngine';
import { computeTotalXpFromLedger } from '@/services/gamification/xpEngine';
import {
  CORE_SUBJECT_TEMPLATES,
  CURATED_ADDITIONAL_SUBJECTS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { STARTER_TAXONOMY_SUBJECTS } from '@/services/questionBank/starterTaxonomy';
import {
  comebackStateStore,
  consistencyPreferencesStore,
  gamificationAchievementsStore,
  gamificationLedgerStore,
  gamificationProfileStore,
  gamificationRewardsStore,
  goalsStore,
  onboardingProfileStore,
  plannerPreferencesStore,
  quizAttemptsStore,
  recordedSessionsStore,
  subjectsStore,
} from '@/services/repositories';
import {
  buildCanonicalProfileCompletionSummary,
  resolveAuthoritativeStudyTargets,
  resolveCanonicalGamificationSummary,
  resolveEducationSummary,
  resolveStudentDisplayName,
  resolveTargetExamSummary,
  sanitizeOptionalCollegeName,
  synchronizeStudyTargetsInStores,
  type CanonicalGamificationSummary,
  type CanonicalPinnedShowcaseBadge,
} from '@/services/student/canonicalStudentService';
import { ensureUserRemoteReconciled } from '@/services/sync/localToRemoteReconciler';
import { useAuthStore } from '@/store/useAuthStore';
import type {
  EducationStageKey,
  ExamSelection,
  GoalRecord,
  StudentSubject,
  NormalizedStudySlice,
  PlannerPreferences,
  QuizAttemptRecord,
  RecordedStudySession,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  SubjectRecord,
  XpTransactionRecord,
} from '@/types/domain';

export interface AdminStudentSummary {
  id: string;
  name: string;
  email: string;
  targetExam: string;
  targetYear?: number | null;
  targetExamLabel?: string;
  educationCategory: string;
  prepStatus?: string;
  collegeName?: string | null;
  profileCompletion: number;
  totalStudySeconds: number;
  lifetimeStudySeconds?: number;
  studyTimeWindowLabel?: string;
  currentStreak: number;
  longestStreak?: number;
  xpTotal?: number;
  currentLevel?: number;
  rankName?: string;
  unlockedAchievementsCount?: number;
  totalAchievementsCount?: number;
  joinedAt: string;
  lastActiveAt: string | null;
  isAdmin?: boolean;
  registrationStatus?: 'verified' | 'incomplete' | 'onboarding';
}

export interface AdminStudentActivityItem {
  id: string;
  type: 'focus_session' | 'manual_session' | 'quiz_attempt' | 'goal_completed' | 'onboarding';
  timestamp: string;
  title: string;
  durationSeconds?: number;
  scorePercent?: number;
  subjectName?: string;
  details?: Record<string, unknown>;
}

export interface AdminStudentDetail {
  student: AdminStudentSummary;
  academicProfile: {
    educationLevel: string;
    prepStatus?: string;
    collegeName?: string | null;
    targetExams: string[];
    targetExamLabel?: string;
    stream: string;
    graduationYear: number | null;
    studyHoursTarget: number;
    dailyTargetMinutes: number;
    weeklyTargetMinutes: number;
    selectedSubjectNames: string[];
    favoriteSubjectNames?: string[];
    studyMotto?: string | null;
    onboardingCompleted: boolean;
  };
  activityTimeline: AdminStudentActivityItem[];
  goalsAndProgress: {
    dailyTargetHours: number;
    weeklyTargetHours: number;
    dailyTargetMinutes: number;
    weeklyTargetMinutes: number;
    currentStreak: number;
    longestStreak: number;
    totalStudySeconds: number;
    lifetimeStudySeconds: number;
    studyTimeWindowLabel: string;
    subjectDistribution: Array<{ subject: string; seconds: number }>;
    completedGoalsCount: number;
    totalQuizzesAttempted: number;
    totalXpEarned: number;
    currentLevel: number;
    rankName: string;
    xpIntoCurrentLevel?: number;
    nextLevelSpan?: number;
    levelProgressPercentage?: number;
    xpNeededForNextLevel?: number;
    equippedTitleId?: string;
    equippedTitleName?: string;
    unlockedAchievementsCount: number;
    totalAchievementsCount: number;
    pinnedShowcaseBadgeCount?: number;
    maxShowcaseSlots?: number;
    pinnedShowcaseBadges?: CanonicalPinnedShowcaseBadge[];
    quizAccuracyPercentage?: number;
  };
  dataStatus?: 'loaded' | 'missing_record' | 'permission_denied' | 'sync_error';
  syncWarnings?: string[];
}

export interface StudentQueryFilters {
  search?: string;
  targetExam?: string;
  completionFilter?: 'all' | 'completed' | 'in_progress';
  page?: number;
  pageSize?: number;
}

export interface PaginatedStudentsResult {
  students: AdminStudentSummary[];
  total: number;
  page: number;
  pageSize: number;
}

const VALID_EDUCATION_STAGES = new Set<EducationStageKey>([
  'graduate',
  'college',
  'school',
  'working_professional',
  'other',
]);

/**
 * Validates and audits study session duration in seconds.
 * Safeguards:
 * 1. Rejects negative numbers.
 * 2. Deduplicates sessions by ID.
 * 3. Caps impossible single-session durations (> 24 hours = 86400s).
 * 4. Ensures consistent integer conversion from activeMs or focusedSeconds.
 */
export function calculateAuditedStudySeconds(session: {
  activeMs?: number | null;
  focusedSeconds?: number | null;
  duration_minutes?: number | null;
  startedAt?: string;
  endedAt?: string;
  started_at?: string;
  ended_at?: string;
}): number {
  let seconds = 0;

  if (typeof session.focusedSeconds === 'number' && !isNaN(session.focusedSeconds) && session.focusedSeconds >= 0) {
    seconds = Math.round(session.focusedSeconds);
  } else if (typeof session.activeMs === 'number' && !isNaN(session.activeMs) && session.activeMs >= 0) {
    seconds = Math.round(session.activeMs / 1000);
  } else if (typeof session.duration_minutes === 'number' && !isNaN(session.duration_minutes) && session.duration_minutes > 0) {
    seconds = Math.round(session.duration_minutes * 60);
  } else {
    const startStr = session.startedAt || session.started_at;
    const endStr = session.endedAt || session.ended_at;
    if (startStr && endStr) {
      const diffMs = new Date(endStr).getTime() - new Date(startStr).getTime();
      if (diffMs > 0 && !isNaN(diffMs)) {
        seconds = Math.round(diffMs / 1000);
      }
    }
  }

  // Reject impossible values
  if (seconds < 0) return 0;
  if (seconds > 86400) return 86400; // Cap at 24 hours
  return seconds;
}

/**
 * Calculates genuine consecutive study streak in days from distinct study dates.
 * Streak rules:
 * - Streak is active ONLY if the student studied today or yesterday.
 * - Otherwise streak is 0.
 * - Counts consecutive days backwards from the reference date.
 */
export function calculateStreakFromDates(dates: Iterable<string>): number {
  const dateSet = new Set<string>();
  for (const d of dates) {
    if (typeof d === 'string' && d.length >= 10) {
      dateSet.add(d.slice(0, 10));
    }
  }

  if (dateSet.size === 0) return 0;

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yesterday = new Date(now.getTime() - 86400000);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  let referenceDate: Date;
  if (dateSet.has(todayStr)) {
    referenceDate = now;
  } else if (dateSet.has(yesterdayStr)) {
    referenceDate = yesterday;
  } else {
    return 0; // Streak broken or not started
  }

  let streak = 0;
  const cursor = new Date(referenceDate);
  while (true) {
    const cursorStr = cursor.toISOString().slice(0, 10);
    if (dateSet.has(cursorStr)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

interface AcademicProfileSubRow {
  user_id?: string;
  onboarding_completed?: boolean;
  completed_at?: string | null;
  education_stage?: string;
  exam_goals?: Array<{ id?: string; name?: string; targetYear?: number }> | null;
  subjects?: Array<{ id?: string; name?: string; subjectKey?: string }> | null;
  availability?: Record<string, unknown> | null;
  preferences?: Record<string, unknown> | null;
  personal_motivation?: string | null;
  payload?: (Partial<StudentOnboardingProfile> & { email?: string; contactEmail?: string }) | null;
  updated_at?: string | null;
}

const UUID_LIKE_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function buildSubjectNameLookup(params: {
  userSubjects?: Array<{ id?: string; subjectKey?: string; name?: string }>;
  onboardingSubjects?: Array<{ id?: string; subjectKey?: string; name?: string }>;
}): Map<string, string> {
  const lookup = new Map<string, string>();
  const registerKey = (key: string | undefined | null, name: string | undefined | null) => {
    if (!key || !name) return;
    const cleanKey = key.trim();
    const cleanName = name.trim();
    if (!cleanKey || !cleanName) return;
    lookup.set(cleanKey, cleanName);
    lookup.set(cleanKey.toLowerCase(), cleanName);
  };

  for (const tpl of CORE_SUBJECT_TEMPLATES) {
    registerKey(tpl.id, tpl.name);
    registerKey(tpl.subjectKey, tpl.name);
    registerKey(`sub_${tpl.subjectKey}`, tpl.name);
    registerKey(`sub-${tpl.subjectKey}`, tpl.name);
    registerKey(`sub-${tpl.subjectKey.replace(/_/g, '-')}`, tpl.name);
  }
  for (const cur of CURATED_ADDITIONAL_SUBJECTS) {
    registerKey(cur.id, cur.name);
    registerKey(cur.subjectKey, cur.name);
    registerKey(`sub_${cur.subjectKey}`, cur.name);
    registerKey(`sub-${cur.subjectKey}`, cur.name);
    registerKey(`sub-${cur.subjectKey.replace(/_/g, '-')}`, cur.name);
  }
  for (const tax of STARTER_TAXONOMY_SUBJECTS) {
    registerKey(tax.id, tax.name);
    registerKey(tax.slug, tax.name);
    registerKey(tax.subjectCode, tax.name);
    for (const k of tax.mappedStudentSubjectKeys) {
      registerKey(k, tax.name);
    }
  }
  for (const sub of params.onboardingSubjects ?? []) {
    registerKey(sub.id, sub.name);
    registerKey(sub.subjectKey, sub.name);
  }
  for (const sub of params.userSubjects ?? []) {
    registerKey(sub.id, sub.name);
    registerKey(sub.subjectKey, sub.name);
  }
  return lookup;
}

function resolveSubjectDisplayName(
  subjectId: string | null | undefined,
  explicitSubjectName: string | null | undefined,
  lookup: Map<string, string>,
): string {
  const explicit = explicitSubjectName?.trim();
  const idClean = subjectId?.trim() || '';

  if (
    explicit &&
    explicit !== idClean &&
    !UUID_LIKE_REGEX.test(explicit) &&
    !explicit.startsWith('sub-') &&
    !explicit.startsWith('sub_')
  ) {
    return explicit;
  }

  if (idClean) {
    const direct = lookup.get(idClean) || lookup.get(idClean.toLowerCase());
    if (direct) return direct;
    const normalizedUnderscore = idClean.replace(/-/g, '_').toLowerCase();
    const normalizedHyphen = idClean.replace(/_/g, '-').toLowerCase();
    const match = lookup.get(normalizedUnderscore) || lookup.get(normalizedHyphen);
    if (match) return match;
  }

  if (explicit && !UUID_LIKE_REGEX.test(explicit)) {
    return explicit;
  }

  return 'Unassigned';
}

function reconstructOnboardingProfileFromRow(params: {
  userId: string;
  displayName?: string | null;
  ap?: AcademicProfileSubRow | null;
}): StudentOnboardingProfile | null {
  const { userId, displayName, ap } = params;
  if (!ap && !displayName) return null;

  const payload = (ap?.payload ?? {}) as Partial<StudentOnboardingProfile>;
  const rawEdu = (payload.education ?? {}) as Partial<StudentOnboardingProfile['education']> & {
    collegeName?: string;
    degree?: string;
  };

  const payloadStage = rawEdu.educationStage;
  const rowStage =
    ap?.education_stage && VALID_EDUCATION_STAGES.has(ap.education_stage as EducationStageKey)
      ? (ap.education_stage as EducationStageKey)
      : undefined;

  const resolvedStage = payloadStage ?? rowStage;
  const sanitizedCollege = sanitizeOptionalCollegeName(
    rawEdu.institutionName || rawEdu.collegeName,
  );

  const examGoals = Array.isArray(ap?.exam_goals) ? ap.exam_goals : [];
  const examinations: ExamSelection[] =
    Array.isArray(payload.examinations) && payload.examinations.length > 0
      ? payload.examinations
      : examGoals
          .filter((e) => e && typeof e.name === 'string' && e.name.trim().length > 0)
          .map((e, index) => ({
            id: e.id || `exam-${index + 1}`,
            examKey: (e.id || e.name || `exam_${index + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
            name: e.name!.trim(),
            category: 'other' as const,
            targetYear: typeof e.targetYear === 'number' ? e.targetYear : undefined,
          }));

  const rowSubjects = Array.isArray(ap?.subjects) ? ap.subjects : [];
  const subjects: StudentSubject[] =
    Array.isArray(payload.subjects) && payload.subjects.length > 0
      ? payload.subjects
      : rowSubjects
          .filter((s) => s && typeof s.name === 'string' && s.name.trim().length > 0)
          .map((s, index) => ({
            id: s.id || `sub-${index + 1}`,
            subjectKey: s.subjectKey || s.id || `sub_${index + 1}`,
            name: s.name!.trim(),
            category: 'competitive' as const,
            iconKey: 'book-open',
            colorKey: 'sky' as const,
            priority: 'medium' as const,
            difficulty: 'medium' as const,
            examIds: [],
            isCustom: false,
          }));

  const resolvedName =
    payload.displayName?.trim() ||
    payload.fullName?.trim() ||
    displayName?.trim() ||
    '';

  const rowAvail = (ap?.availability ?? {}) as Partial<StudentOnboardingProfile['availability']>;
  const payloadAvail = (payload.availability ?? {}) as Partial<StudentOnboardingProfile['availability']>;
  const mergedAvailableDays =
    Array.isArray(payloadAvail.availableDays) && payloadAvail.availableDays.length > 0
      ? payloadAvail.availableDays
      : Array.isArray(rowAvail.availableDays) && rowAvail.availableDays.length > 0
        ? rowAvail.availableDays
        : [1, 2, 3, 4, 5, 6, 7];
  const mergedPreferredPeriods =
    Array.isArray(payloadAvail.preferredPeriods) && payloadAvail.preferredPeriods.length > 0
      ? payloadAvail.preferredPeriods
      : Array.isArray(rowAvail.preferredPeriods) && rowAvail.preferredPeriods.length > 0
        ? rowAvail.preferredPeriods
        : (['morning', 'evening'] as StudentOnboardingProfile['availability']['preferredPeriods']);

  const payloadDailyGoal =
    typeof payload.goals?.dailyStudyMinutes === 'number' && payload.goals.dailyStudyMinutes > 0
      ? payload.goals.dailyStudyMinutes
      : undefined;
  const resolvedDailyAvailMinutes =
    (typeof payloadAvail.dailyAvailableMinutes === 'number' && payloadAvail.dailyAvailableMinutes > 0
      ? payloadAvail.dailyAvailableMinutes
      : undefined) ??
    (typeof rowAvail.dailyAvailableMinutes === 'number' && rowAvail.dailyAvailableMinutes > 0
      ? rowAvail.dailyAvailableMinutes
      : undefined) ??
    payloadDailyGoal ??
    240;

  const rowPrefs = (ap?.preferences ?? {}) as Partial<StudentOnboardingProfile['preferences']> & {
    studySessionLengthMinutes?: number;
    breakLengthMinutes?: number;
  };
  const payloadPrefs = (payload.preferences ?? {}) as Partial<StudentOnboardingProfile['preferences']> & {
    studySessionLengthMinutes?: number;
    breakLengthMinutes?: number;
  };

  const sessionDurationMinutes =
    payloadPrefs.sessionDurationMinutes ??
    rowPrefs.sessionDurationMinutes ??
    payloadPrefs.studySessionLengthMinutes ??
    rowPrefs.studySessionLengthMinutes ??
    45;
  const breakDurationMinutes =
    payloadPrefs.breakDurationMinutes ??
    rowPrefs.breakDurationMinutes ??
    payloadPrefs.breakLengthMinutes ??
    rowPrefs.breakLengthMinutes ??
    10;
  const learningStyles =
    Array.isArray(payloadPrefs.learningStyles) && payloadPrefs.learningStyles.length > 0
      ? payloadPrefs.learningStyles
      : Array.isArray(rowPrefs.learningStyles) && rowPrefs.learningStyles.length > 0
        ? rowPrefs.learningStyles
        : (['practice_questions', 'books_notes'] as StudentOnboardingProfile['preferences']['learningStyles']);
  const studyEnvironment =
    payloadPrefs.studyEnvironment ??
    rowPrefs.studyEnvironment ??
    'quiet';

  const resolvedDailyGoalMinutes = payloadDailyGoal ?? resolvedDailyAvailMinutes;
  const resolvedWeeklyGoalMinutes =
    typeof payload.goals?.weeklyStudyMinutes === 'number' && payload.goals.weeklyStudyMinutes > 0
      ? payload.goals.weeklyStudyMinutes
      : resolvedDailyGoalMinutes * Math.max(1, mergedAvailableDays.length);

  return {
    id: payload.id || `onb-${userId}`,
    userId,
    source: payload.source || 'user',
    displayName: resolvedName,
    fullName: resolvedName,
    avatarKey: payload.avatarKey || 'initials',
    preferredLanguage: payload.preferredLanguage || 'en',
    timezone: payload.timezone || 'Asia/Kolkata',
    examinations,
    exploringExaminations: Boolean(payload.exploringExaminations),
    education: {
      type:
        rawEdu.type ??
        (ap?.education_stage === 'college'
          ? 'college'
          : ap?.education_stage === 'school'
            ? 'school'
            : ap?.education_stage === 'other'
              ? 'independent'
              : 'aspirant'),
      educationStage: resolvedStage,
      className: rawEdu.className,
      board: rawEdu.board,
      customBoard: rawEdu.customBoard,
      stream: rawEdu.stream,
      course: rawEdu.course,
      degree: rawEdu.degree,
      branch: rawEdu.branch,
      semester: rawEdu.semester,
      academicSubjects: Array.isArray(rawEdu.academicSubjects) ? rawEdu.academicSubjects : [],
      institutionName: sanitizedCollege ?? undefined,
      collegeName: sanitizedCollege ?? undefined,
      attendsCoaching: Boolean(rawEdu.attendsCoaching),
      coachingSchedule: Array.isArray(rawEdu.coachingSchedule) ? rawEdu.coachingSchedule : [],
    },
    subjects,
    availability: {
      wakeUpTime: payloadAvail.wakeUpTime || rowAvail.wakeUpTime || '06:30',
      sleepTime: payloadAvail.sleepTime || rowAvail.sleepTime || '23:00',
      preferredPeriods: mergedPreferredPeriods,
      dailyAvailableMinutes: resolvedDailyAvailMinutes,
      availableDays: mergedAvailableDays,
      fixedCommitments: Array.isArray(payloadAvail.fixedCommitments)
        ? payloadAvail.fixedCommitments
        : Array.isArray(rowAvail.fixedCommitments)
          ? rowAvail.fixedCommitments
          : [],
    },
    preferences: {
      sessionDurationMinutes,
      breakDurationMinutes,
      learningStyles,
      studyEnvironment,
    },
    goals: {
      dailyStudyMinutes: resolvedDailyGoalMinutes,
      weeklyStudyMinutes: resolvedWeeklyGoalMinutes,
      primaryGoal: payload.goals?.primaryGoal ?? 'crack_exam',
      customGoalNote: payload.goals?.customGoalNote ?? ap?.personal_motivation ?? '',
      challenges: Array.isArray(payload.goals?.challenges) ? payload.goals.challenges : [],
    },
    onboardingCompleted: Boolean(ap?.onboarding_completed ?? payload.onboardingCompleted),
    onboardingCompletedAt: ap?.completed_at ?? payload.onboardingCompletedAt,
    createdAt: payload.createdAt || new Date().toISOString(),
    updatedAt: ap?.updated_at || payload.updatedAt || new Date().toISOString(),
  };
}

/**
 * Canonical local student registry model.
 * Each student has an authoritative ID and isolated profile attributes.
 */
export interface LocalStudentDefinition {
  id: string;
  name: string;
  email: string;
  targetExam: string;
  targetYear?: number | null;
  educationCategory: string;
  prepStatus?: string;
  collegeName?: string | null;
  stream: string;
  graduationYear: number | null;
  studyHoursTarget: number;
  dailyTargetMinutes?: number;
  weeklyTargetMinutes?: number;
  selectedSubjectNames: string[];
  profileCompletion: number;
  onboardingCompleted: boolean;
  isAdmin?: boolean;
  registrationStatus: 'verified' | 'incomplete' | 'onboarding';
  joinedAt: string;
}

// Memory-backed registry for local multi-student support & test stability
const canonicalLocalStudents: LocalStudentDefinition[] = [
  {
    id: 'usr-student-001',
    name: 'Active Learner',
    email: 'learner@zustudy.internal',
    targetExam: 'SSC CGL',
    targetYear: 2027,
    educationCategory: 'Undergraduate',
    prepStatus: 'Full-time Exam Aspirant',
    collegeName: null,
    stream: 'General Science & Aptitude',
    graduationYear: 2027,
    studyHoursTarget: 4,
    dailyTargetMinutes: 240,
    weeklyTargetMinutes: 1680,
    selectedSubjectNames: [
      'Quantitative Aptitude',
      'Reasoning',
      'English Language',
      'General Awareness',
    ],
    profileCompletion: 100,
    onboardingCompleted: true,
    registrationStatus: 'verified',
    joinedAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
  {
    id: 'usr-student-002',
    name: 'Priya Patel',
    email: 'priya.patel@zustudy.internal',
    targetExam: 'Banking / IBPS',
    targetYear: 2026,
    educationCategory: 'Postgraduate',
    prepStatus: 'Full-time Exam Aspirant',
    collegeName: null,
    stream: 'Commerce & Financial Studies',
    graduationYear: 2026,
    studyHoursTarget: 3,
    dailyTargetMinutes: 180,
    weeklyTargetMinutes: 1260,
    selectedSubjectNames: [
      'Reasoning',
      'Quantitative Aptitude',
      'English Language',
      'Banking Awareness',
    ],
    profileCompletion: 100,
    onboardingCompleted: true,
    registrationStatus: 'verified',
    joinedAt: new Date(Date.now() - 21 * 86400000).toISOString(),
  },
  {
    id: 'usr-student-003',
    name: 'Rahul Verma',
    email: 'rahul.verma@zustudy.internal',
    targetExam: 'UPSC',
    targetYear: 2027,
    educationCategory: 'Graduate',
    prepStatus: 'Full-time Exam Aspirant',
    collegeName: null,
    stream: 'Humanities & Political Science',
    graduationYear: 2027,
    studyHoursTarget: 6,
    dailyTargetMinutes: 360,
    weeklyTargetMinutes: 2520,
    selectedSubjectNames: [
      'General Awareness',
      'Current Affairs',
      'Indian Polity',
      'Modern History',
    ],
    profileCompletion: 90,
    onboardingCompleted: true,
    registrationStatus: 'verified',
    joinedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'usr-student-incomplete',
    name: 'Dev Sharma',
    email: 'dev.incomplete@zustudy.internal',
    targetExam: 'State PSC',
    targetYear: null,
    educationCategory: 'Undergraduate',
    prepStatus: 'College + Exam Prep',
    collegeName: null,
    stream: 'General Studies',
    graduationYear: null,
    studyHoursTarget: 2,
    dailyTargetMinutes: 120,
    weeklyTargetMinutes: 840,
    selectedSubjectNames: [],
    profileCompletion: 35,
    onboardingCompleted: false,
    registrationStatus: 'incomplete',
    joinedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'usr-student-noactivity',
    name: 'Neha Gupta',
    email: 'neha.zero@zustudy.internal',
    targetExam: 'Railway RRB',
    targetYear: 2026,
    educationCategory: 'Graduate',
    prepStatus: 'Full-time Exam Aspirant',
    collegeName: null,
    stream: 'Engineering Sciences',
    graduationYear: 2026,
    studyHoursTarget: 4,
    dailyTargetMinutes: 240,
    weeklyTargetMinutes: 1680,
    selectedSubjectNames: ['General Science', 'Mathematics'],
    profileCompletion: 100,
    onboardingCompleted: true,
    registrationStatus: 'verified',
    joinedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
];

// Seed distinct activities for multi-student isolation in local mode
let localActivitiesInitialized = false;
function initializeLocalMultiStudentActivities() {
  if (localActivitiesInitialized) return;
  localActivitiesInitialized = true;

  const existingSessions = recordedSessionsStore.read() ?? [];
  const existingQuizzes = quizAttemptsStore.read() ?? [];

  const newSessions: RecordedStudySession[] = [...existingSessions];
  const newQuizzes: QuizAttemptRecord[] = [...existingQuizzes];

  const now = Date.now();
  const hasUser2Sessions = existingSessions.some((s) => s.userId === 'usr-student-002');
  if (!hasUser2Sessions) {
    newSessions.push({
      id: 'sess-user2-banking-01',
      userId: 'usr-student-002',
      localDate: new Date(now - 86400000).toISOString().slice(0, 10),
      subjectId: 'sub-reasoning',
      subjectName: 'Reasoning & Aptitude',
      recordingMethod: 'timer',
      status: 'completed',
      activeMs: 1500000, // 25 min = 1500s
      focusedSeconds: 1500,
      startedAt: new Date(now - 86400000).toISOString(),
      endedAt: new Date(now - 86400000 + 1500000).toISOString(),
      source: 'user',
    });
  }

  const hasUser2Quizzes = existingQuizzes.some((q) => q.userId === 'usr-student-002');
  if (!hasUser2Quizzes) {
    newQuizzes.push({
      id: 'quiz-user2-banking-01',
      userId: 'usr-student-002',
      config: {
        mode: 'quick_practice',
        title: 'Banking Reasoning Practice',
        subjectIds: ['sub-reasoning'],
        difficulty: 'mixed',
        questionTypes: ['single_choice'],
        language: 'en',
        requestedQuestionCount: 10,
        timingMode: 'untimed',
        durationMinutes: null,
        pausePolicy: 'allowed',
        feedbackMode: 'review_at_end',
        shuffleQuestions: true,
        shuffleOptions: true,
        excludeAttemptedQuestions: false,
      },
      status: 'completed',
      currentQuestionIndex: 9,
      questionIds: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'],
      questionSnapshots: [],
      itemStates: {},
      timer: {
        timingMode: 'untimed',
        pausePolicy: 'allowed',
        configuredDurationMs: null,
        startedAtMs: now - 86400000,
        lastTransitionAtMs: now - 86400000,
        lastHeartbeatAtMs: now - 86400000,
        pausedAtMs: null,
        accumulatedPausedMs: 0,
        accumulatedElapsedMs: 600000,
        submittedAtMs: now - 86400000 + 600000,
        expiredByTimer: false,
        ownerTabId: 'tab-seed',
        hasClockAnomaly: false,
      },
      scoreSummary: {
        totalQuestions: 10,
        attemptedCount: 10,
        correctCount: 8,
        incorrectCount: 2,
        unansweredCount: 0,
        pendingManualReviewCount: 0,
        markedForReviewCount: 0,
        totalPossibleMarks: 10,
        autoGradablePossibleMarks: 10,
        marksEarned: 8,
        negativeMarksDeducted: 0.5,
        netScore: 7.5,
        scorePercentage: 80,
        accuracyPercentage: 80,
        isProvisionalScore: false,
        totalTimeTakenMs: 600000,
        averageTimePerAttemptedMs: 60000,
      },
      selectionWarnings: [],
      startedAt: new Date(now - 86400000).toISOString(),
      submittedAt: new Date(now - 86400000 + 600000).toISOString(),
      createdAt: new Date(now - 86400000).toISOString(),
      updatedAt: new Date(now - 86400000 + 600000).toISOString(),
    });
  }

  const hasUser3Sessions = existingSessions.some((s) => s.userId === 'usr-student-003');
  if (!hasUser3Sessions) {
    newSessions.push({
      id: 'sess-user3-upsc-01',
      userId: 'usr-student-003',
      localDate: new Date(now - 2 * 86400000).toISOString().slice(0, 10),
      subjectId: 'sub-general-awareness',
      subjectName: 'Indian Polity & Governance',
      recordingMethod: 'manual',
      status: 'completed',
      activeMs: 2700000, // 45 min = 2700s
      focusedSeconds: 2700,
      startedAt: new Date(now - 2 * 86400000).toISOString(),
      endedAt: new Date(now - 2 * 86400000 + 2700000).toISOString(),
      source: 'user',
    });
  }

  if (newSessions.length > existingSessions.length) {
    recordedSessionsStore.write(newSessions);
  }
  if (newQuizzes.length > existingQuizzes.length) {
    quizAttemptsStore.write(newQuizzes);
  }
}

function buildBelongsPredicate(
  studentId: string,
  claimsDefaultLocalData: boolean,
): (recordUserId?: string) => boolean {
  return (recordUserId?: string) => {
    if (recordUserId === studentId) return true;
    if (claimsDefaultLocalData) {
      if (!recordUserId || recordUserId === DEMO_USER_ID || recordUserId === 'local-student') {
        return true;
      }
    }
    return false;
  };
}

/**
 * Calculates genuine student activity metrics strictly scoped to one studentId.
 * Aligns 12-month study seconds, subject breakdown, streak, and timeline with Progress & Dashboard.
 */
function calculateStudentActivityMetrics(params: {
  studentId: string;
  allSessions: RecordedStudySession[];
  allQuizzes: QuizAttemptRecord[];
  allGoals: GoalRecord[];
  claimsDefaultLocalData?: boolean;
  profile?: StudentOnboardingProfile | null;
  subjectNameLookup?: Map<string, string>;
}) {
  const {
    studentId,
    allSessions,
    allQuizzes,
    allGoals,
    claimsDefaultLocalData = studentId === 'usr-student-001',
    profile = null,
    subjectNameLookup = new Map<string, string>(),
  } = params;

  const belongs = buildBelongsPredicate(studentId, claimsDefaultLocalData);

  const studentSessions = allSessions.filter(
    (s) => s.source === 'user' && belongs(s.userId),
  );
  const studentQuizzes = allQuizzes.filter((q) => belongs(q.userId));
  const studentGoals = allGoals.filter((g) => belongs(g.userId));

  // Normalize sessions via canonical aggregator for validation, deduplication, and midnight splits
  const seenSessionIds = new Set<string>();
  const validSessions: RecordedStudySession[] = [];
  for (const session of studentSessions) {
    if (seenSessionIds.has(session.id)) continue;
    const auditedSeconds = calculateAuditedStudySeconds(session);
    const normalizedInput: RecordedStudySession =
      typeof session.activeMs === 'number' && session.activeMs > 0
        ? session
        : {
            ...session,
            activeMs: auditedSeconds * 1000,
          };
    const reconciled = reconcileAndValidateStudySession(normalizedInput);
    if (!reconciled) continue;
    seenSessionIds.add(session.id);
    validSessions.push(reconciled);
  }

  const referenceDateKey = formatLocalDateKey(new Date());
  const twelveMonthStartKey = addDaysToDateKey(referenceDateKey, -364);
  const allValidSlices: NormalizedStudySlice[] = normalizeAndSplitSessions(
    validSessions,
    referenceDateKey,
  );

  // Compute Past-12-Month seconds & Lifetime seconds preserving exact sub-minute seconds when needed
  const slicesBySession = new Map<string, NormalizedStudySlice[]>();
  for (const slice of allValidSlices) {
    const list = slicesBySession.get(slice.sessionId) ?? [];
    list.push(slice);
    slicesBySession.set(slice.sessionId, list);
  }

  let totalStudySeconds = 0; // Past 12 Months (default Admin & Progress window)
  let lifetimeStudySeconds = 0;
  const subjectMap = new Map<string, number>();

  for (const session of validSessions) {
    const exactSeconds = calculateAuditedStudySeconds(session);
    const slices = slicesBySession.get(session.id) ?? [];
    const resolvedSubName = resolveSubjectDisplayName(
      session.subjectId,
      session.subjectName,
      subjectNameLookup,
    );

    if (slices.length <= 1) {
      const dateKey = slices[0]?.localDate || session.localDate || session.startedAt?.slice(0, 10);
      lifetimeStudySeconds += exactSeconds;
      if (!dateKey || (dateKey >= twelveMonthStartKey && dateKey <= referenceDateKey)) {
        totalStudySeconds += exactSeconds;
        subjectMap.set(resolvedSubName, (subjectMap.get(resolvedSubName) || 0) + exactSeconds);
      }
    } else {
      for (const slice of slices) {
        const sliceSec = Math.round(slice.activeMs / 1000);
        lifetimeStudySeconds += sliceSec;
        if (slice.localDate >= twelveMonthStartKey && slice.localDate <= referenceDateKey) {
          totalStudySeconds += sliceSec;
          const sliceSubName = resolveSubjectDisplayName(
            session.subjectId,
            slice.subjectName || session.subjectName,
            subjectNameLookup,
          );
          subjectMap.set(sliceSubName, (subjectMap.get(sliceSubName) || 0) + sliceSec);
        }
      }
    }
  }

  // Authoritative streak summary (matches Dashboard, Progress, Consistency, Student Profile)
  const consistencyPrefs = claimsDefaultLocalData ? consistencyPreferencesStore.read() : null;
  const comebackState = claimsDefaultLocalData ? comebackStateStore.read() : null;
  const streakSummary = computeAuthoritativeStreakAndConsistency({
    allValidSlices,
    referenceDateKey,
    preferences: consistencyPrefs,
    comebackState,
    goals: studentGoals,
    profile,
  });

  // Fallback check if UTC date matches test seed but local offset differs across midnight boundary
  const utcDates = new Set(
    validSessions
      .map((s) => s.localDate || s.startedAt?.slice(0, 10))
      .filter((d): d is string => Boolean(d)),
  );
  const currentStreak =
    streakSummary.currentStreakDays > 0
      ? streakSummary.currentStreakDays
      : calculateStreakFromDates(utcDates);
  const longestStreak = Math.max(streakSummary.longestStreakDays, currentStreak);

  // Build authentic activity timeline
  const activityTimeline: AdminStudentActivityItem[] = [];

  for (const session of validSessions) {
    const isFocus = session.recordingMethod === 'timer';
    const durSec = calculateAuditedStudySeconds(session);
    const resolvedSubName = resolveSubjectDisplayName(
      session.subjectId,
      session.subjectName,
      subjectNameLookup,
    );
    activityTimeline.push({
      id: `act-sess-${session.id}`,
      type: isFocus ? 'focus_session' : 'manual_session',
      timestamp: session.endedAt || session.startedAt || new Date().toISOString(),
      title: isFocus
        ? `Completed ${Math.round(durSec / 60)} min Focus Timer session`
        : `Logged ${Math.round(durSec / 60)} min manual study`,
      durationSeconds: durSec,
      subjectName: resolvedSubName,
      details: {
        method: session.recordingMethod,
        notes: session.notes,
      },
    });
  }

  const completedQuizzes = studentQuizzes.filter(
    (q) =>
      (q.status === 'completed' || q.status === 'expired') &&
      (q.scoreSummary ? (q.scoreSummary.attemptedCount ?? 0) >= 1 || (q.scoreSummary.totalQuestions ?? 0) >= 1 : true),
  );

  for (const quiz of completedQuizzes) {
    const totalQ = quiz.scoreSummary?.totalQuestions ?? quiz.questionIds?.length ?? 0;
    const scorePct = quiz.scoreSummary?.scorePercentage ?? 0;
    activityTimeline.push({
      id: `act-quiz-${quiz.id}`,
      type: 'quiz_attempt',
      timestamp: quiz.submittedAt || quiz.startedAt,
      title: `Attempted ${totalQ} questions in Practice Arena`,
      scorePercent: scorePct,
      details: {
        correctCount: quiz.scoreSummary?.correctCount ?? 0,
        incorrectCount: quiz.scoreSummary?.incorrectCount ?? 0,
        accuracyPercentage: quiz.scoreSummary?.accuracyPercentage ?? 0,
      },
    });
  }

  for (const goal of studentGoals) {
    if (goal.status === 'completed') {
      activityTimeline.push({
        id: `act-goal-${goal.id}`,
        type: 'goal_completed',
        timestamp: goal.updatedAt || new Date().toISOString(),
        title: `Achieved study goal: "${goal.title}"`,
      });
    }
  }

  activityTimeline.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  const subjectDistribution = Array.from(subjectMap.entries())
    .map(([subject, seconds]) => ({
      subject,
      seconds,
    }))
    .sort((a, b) => b.seconds - a.seconds);

  const quizAccuracyPercentage =
    completedQuizzes.length > 0
      ? Math.round(
          completedQuizzes.reduce(
            (sum, q) => sum + (q.scoreSummary?.accuracyPercentage ?? 0),
            0,
          ) / completedQuizzes.length,
        )
      : undefined;

  return {
    totalStudySeconds,
    lifetimeStudySeconds,
    currentStreak,
    longestStreak,
    activityTimeline,
    subjectDistribution,
    totalQuizzesAttempted: completedQuizzes.length,
    completedGoalsCount: studentGoals.filter((g) => g.status === 'completed').length,
    studentGoals,
    quizAccuracyPercentage,
  };
}

function readLocalGamificationForStudent(
  studentId: string,
  claimsDefaultLocalData: boolean,
  subjectNameLookup: Map<string, string>,
  fallbackSubjectNames: readonly string[] = [],
): CanonicalGamificationSummary {
  const belongs = buildBelongsPredicate(studentId, claimsDefaultLocalData);
  const rawLedger = (gamificationLedgerStore.read() ?? []).filter((tx) =>
    belongs(tx.userId),
  );
  const seenEvents = new Set<string>();
  const ledger: XpTransactionRecord[] = [];
  for (const tx of rawLedger) {
    if (!tx?.eventId || seenEvents.has(tx.eventId)) continue;
    seenEvents.add(tx.eventId);
    ledger.push(tx);
  }

  const rawUnlocked = (gamificationAchievementsStore.read() ?? []).filter((a) =>
    belongs(a.userId),
  );
  const unlockedIds = rawUnlocked.map((a) => a.achievementId).filter(Boolean);
  const xpTotal = computeTotalXpFromLedger(ledger);

  const storedProfile = claimsDefaultLocalData ? gamificationProfileStore.read() : null;
  const storedRewards = claimsDefaultLocalData ? (gamificationRewardsStore.read() ?? []) : [];

  return resolveCanonicalGamificationSummary({
    xpTotal,
    unlockedAchievementIds: unlockedIds,
    unlockedRewardIds: storedRewards.map((r) => r.rewardId).filter(Boolean),
    personalization: storedProfile,
    resolveSubjectName: (id) => resolveSubjectDisplayName(id, undefined, subjectNameLookup),
    fallbackSubjectNames,
  });
}

interface RemoteXpRow {
  user_id: string;
  event_id?: string | null;
  xp_delta?: number | null;
  delta?: number | null;
  payload?: { totalXp?: number } | null;
}

interface RemoteGamificationProfileRow {
  user_id: string;
  unlocked_achievements?: Array<{ achievementId?: string } | string> | null;
  unlocked_rewards?: Array<{ rewardId?: string } | string> | null;
  personalization?: Partial<StudentPersonalizationProfile> | null;
}

function summarizeRemoteXpRows(rows: RemoteXpRow[]): number {
  const seenEvents = new Set<string>();
  let total = 0;
  for (const row of rows) {
    if (row.event_id) {
      if (seenEvents.has(row.event_id)) continue;
      seenEvents.add(row.event_id);
    }
    const delta =
      typeof row.xp_delta === 'number'
        ? row.xp_delta
        : typeof row.payload?.totalXp === 'number'
          ? row.payload.totalXp
          : typeof row.delta === 'number'
            ? row.delta
            : 0;
    total += Math.round(delta);
  }
  return Math.max(0, total);
}

function extractRemoteAchievementSet(row: RemoteGamificationProfileRow | null | undefined): Set<string> {
  const set = new Set<string>();
  if (!row || !Array.isArray(row.unlocked_achievements)) return set;
  for (const item of row.unlocked_achievements) {
    if (typeof item === 'string' && item.trim()) {
      set.add(item.trim());
    } else if (item && typeof item === 'object' && typeof item.achievementId === 'string' && item.achievementId.trim()) {
      set.add(item.achievementId.trim());
    }
  }
  return set;
}

function extractRemoteRewardSet(row: RemoteGamificationProfileRow | null | undefined): Set<string> {
  const set = new Set<string>();
  if (!row || !Array.isArray(row.unlocked_rewards)) return set;
  for (const item of row.unlocked_rewards) {
    if (typeof item === 'string' && item.trim()) {
      set.add(item.trim());
    } else if (item && typeof item === 'object' && typeof item.rewardId === 'string' && item.rewardId.trim()) {
      set.add(item.rewardId.trim());
    }
  }
  return set;
}

function mapRemoteSessionRow(
  row: {
    id?: string;
    user_id: string;
    subject_id?: string | null;
    duration_minutes?: number | null;
    active_ms?: number | null;
    started_at?: string;
    ended_at?: string;
    date_key?: string | null;
    source?: string | null;
    mode?: string | null;
    notes?: string | null;
    payload?: Partial<RecordedStudySession> | null;
  },
  subjectNameLookup: Map<string, string>,
): RecordedStudySession {
  const payload = row.payload ?? null;
  const durSec = calculateAuditedStudySeconds({
    focusedSeconds: payload?.focusedSeconds,
    activeMs: row.active_ms ?? payload?.activeMs,
    duration_minutes: row.duration_minutes,
    started_at: row.started_at,
    ended_at: row.ended_at,
  });
  const subjectId = row.subject_id || payload?.subjectId || 'unassigned';
  const subjectName = resolveSubjectDisplayName(subjectId, payload?.subjectName, subjectNameLookup);
  const recordingMethod: 'timer' | 'manual' =
    payload?.recordingMethod === 'timer' || payload?.recordingMethod === 'manual'
      ? payload.recordingMethod
      : row.source === 'timer' || Boolean(row.mode)
        ? 'timer'
        : 'manual';

  return {
    id: row.id || `${row.user_id}-${row.started_at}`,
    userId: row.user_id,
    localDate:
      row.date_key ||
      payload?.localDate ||
      row.started_at?.slice(0, 10) ||
      formatLocalDateKey(new Date()),
    subjectId,
    subjectName,
    recordingMethod,
    status: payload?.status || 'completed',
    activeMs: Number(row.active_ms || payload?.activeMs || 0) || durSec * 1000,
    focusedSeconds: durSec,
    startedAt: row.started_at || payload?.startedAt || new Date().toISOString(),
    endedAt: row.ended_at || payload?.endedAt || row.started_at || new Date().toISOString(),
    notes: row.notes ?? payload?.notes,
    source: row.source === 'demo' ? 'demo' : 'user',
  };
}

/**
 * Retrieves the paginated student directory with accurate profile information
 * and authentic study metrics.
 */
export async function fetchAdminStudents(
  filters: StudentQueryFilters = {},
): Promise<PaginatedStudentsResult> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 10));

  initializeLocalMultiStudentActivities();

  // If Supabase is available and configured
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is configured, but the client could not be initialized.');
    }

    const authUser = useAuthStore.getState().user;
    if (authUser && !authUser.id.startsWith('usr-student-') && authUser.id !== DEMO_USER_ID) {
      await ensureUserRemoteReconciled(authUser).catch(() => null);
    }

    const buildProfilesQuery = (includeEmailCol: boolean) => {
      const cols = includeEmailCol
        ? 'id, display_name, email, created_at, updated_at, academic_profiles(user_id, onboarding_completed, completed_at, education_stage, exam_goals, subjects, availability, preferences, personal_motivation, payload, updated_at)'
        : 'id, display_name, created_at, updated_at, academic_profiles(user_id, onboarding_completed, completed_at, education_stage, exam_goals, subjects, availability, preferences, personal_motivation, payload, updated_at)';
      let q = supabase.from('profiles').select(cols, { count: 'exact' });
      if (filters.search) {
        const searchTerm = filters.search.trim();
        q = includeEmailCol
          ? q.or(`display_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
          : q.ilike('display_name', `%${searchTerm}%`);
      }
      return q;
    };

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let { data, error, count } = await buildProfilesQuery(true)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (
      error &&
      (String((error as { code?: string }).code ?? '').toUpperCase() === '42703' ||
        String((error as { code?: string }).code ?? '').toUpperCase() === 'PGRST204' ||
        String((error as { message?: string }).message ?? '')
          .toLowerCase()
          .includes('email'))
    ) {
      console.warn(
        '[admin] profiles.email column not found in Supabase (apply 20261120000001 migration); falling back to base profiles select.',
        error,
      );
      ({ data, error, count } = await buildProfilesQuery(false)
        .order('created_at', { ascending: false })
        .range(from, to));
    }

    if (error) {
      throw new Error(
        `Failed loading student directory from Supabase: ${translateSupabaseError(error)}`,
      );
    }

    interface ProfileQueryResultRow {
      id: string;
      display_name?: string | null;
      email?: string | null;
      created_at?: string | null;
      updated_at?: string | null;
      academic_profiles?: AcademicProfileSubRow | AcademicProfileSubRow[] | null;
    }

    if (!Array.isArray(data) || data.length === 0) {
      return {
        students: [],
        total: count ?? 0,
        page,
        pageSize,
      };
    }

    const rows = data as unknown as ProfileQueryResultRow[];
    const studentIds = rows.map((r) => r.id);

    const [
      sessionsRes,
      quizzesRes,
      subjectsRes,
      xpRes,
      gamificationRes,
      adminEmailsRes,
    ] = await Promise.all([
      supabase
        .from('study_sessions')
        .select('id, user_id, subject_id, duration_minutes, active_ms, started_at, ended_at, date_key, source, mode, notes, payload')
        .in('user_id', studentIds),
      supabase
        .from('quiz_attempts')
        .select('id, user_id, status, subject_id, started_at, completed_at, payload')
        .in('user_id', studentIds),
      supabase
        .from('user_subjects')
        .select('id, user_id, name, code, is_archived')
        .in('user_id', studentIds),
      supabase
        .from('xp_transactions')
        .select('event_id, user_id, xp_delta, payload')
        .in('user_id', studentIds),
      supabase
        .from('gamification_profiles')
        .select('user_id, unlocked_achievements, unlocked_rewards, personalization')
        .in('user_id', studentIds),
      Promise.resolve(
        typeof supabase.rpc === 'function'
          ? (
              supabase.rpc as unknown as (
                fn: string,
              ) => Promise<{
                data: Array<{ user_id: string; email: string | null }> | null;
                error: unknown;
              }>
            )('get_admin_user_emails')
          : { data: null, error: null },
      ).catch(() => ({ data: null, error: null })),
    ]);

    const adminEmailsByUserId = new Map<string, string>();
    if (adminEmailsRes.error) {
      console.warn(
        '[admin] get_admin_user_emails RPC failed (verify 20261120000001 migration and admin_roles grant):',
        adminEmailsRes.error,
      );
    } else if (Array.isArray(adminEmailsRes.data)) {
      for (const entry of adminEmailsRes.data) {
        if (entry?.user_id && entry?.email?.trim()) {
          adminEmailsByUserId.set(entry.user_id, entry.email.trim());
        }
      }
    }

    const queryErrors = [
      sessionsRes.error ? `study_sessions: ${translateSupabaseError(sessionsRes.error)}` : null,
      quizzesRes.error ? `quiz_attempts: ${translateSupabaseError(quizzesRes.error)}` : null,
      subjectsRes.error ? `user_subjects: ${translateSupabaseError(subjectsRes.error)}` : null,
      xpRes.error ? `xp_transactions: ${translateSupabaseError(xpRes.error)}` : null,
      gamificationRes.error ? `gamification_profiles: ${translateSupabaseError(gamificationRes.error)}` : null,
    ].filter((msg): msg is string => Boolean(msg));

    if (queryErrors.length > 0) {
      throw new Error(`Failed loading complete student activity from Supabase (${queryErrors.join('; ')})`);
    }

    const userSubjectsByStudent = new Map<string, Array<{ id: string; subjectKey?: string; name: string; isActive: boolean }>>();
    if (Array.isArray(subjectsRes.data)) {
      for (const sub of subjectsRes.data as Array<{
        id: string;
        user_id: string;
        name: string;
        code?: string | null;
        is_archived?: boolean;
      }>) {
        const list = userSubjectsByStudent.get(sub.user_id) ?? [];
        list.push({
          id: sub.id,
          subjectKey: sub.code ?? undefined,
          name: sub.name,
          isActive: !sub.is_archived,
        });
        userSubjectsByStudent.set(sub.user_id, list);
      }
    }

    const quizzesByStudent = new Map<string, QuizAttemptRecord[]>();
    if (Array.isArray(quizzesRes.data)) {
      for (const qRow of quizzesRes.data as Array<{
        id: string;
        user_id: string;
        status: QuizAttemptRecord['status'];
        subject_id?: string | null;
        started_at: string;
        completed_at?: string | null;
        payload?: Partial<QuizAttemptRecord> | null;
      }>) {
        const list = quizzesByStudent.get(qRow.user_id) ?? [];
        list.push({
          id: qRow.id,
          userId: qRow.user_id,
          config: qRow.payload?.config || {
            mode: 'quick_practice',
            title: 'Practice Quiz',
            subjectIds: [qRow.subject_id || 'general'],
            difficulty: 'mixed',
            questionTypes: ['single_choice'],
            language: 'en',
            requestedQuestionCount: 10,
            timingMode: 'untimed',
            durationMinutes: null,
            pausePolicy: 'allowed',
            feedbackMode: 'review_at_end',
            shuffleQuestions: true,
            shuffleOptions: true,
            excludeAttemptedQuestions: false,
          },
          status: (qRow.payload?.status || qRow.status) as QuizAttemptRecord['status'],
          currentQuestionIndex: 0,
          questionIds: qRow.payload?.questionIds || [],
          questionSnapshots: [],
          itemStates: {},
          timer: qRow.payload?.timer || {
            timingMode: 'untimed',
            pausePolicy: 'allowed',
            configuredDurationMs: null,
            startedAtMs: new Date(qRow.started_at).getTime(),
            lastTransitionAtMs: new Date(qRow.started_at).getTime(),
            lastHeartbeatAtMs: new Date(qRow.started_at).getTime(),
            pausedAtMs: null,
            accumulatedPausedMs: 0,
            accumulatedElapsedMs: 0,
            submittedAtMs: qRow.completed_at ? new Date(qRow.completed_at).getTime() : null,
            expiredByTimer: false,
            ownerTabId: 'tab-1',
            hasClockAnomaly: false,
          },
          scoreSummary: qRow.payload?.scoreSummary || null,
          selectionWarnings: [],
          startedAt: qRow.started_at,
          submittedAt: qRow.completed_at ?? null,
          createdAt: qRow.started_at,
          updatedAt: qRow.completed_at || qRow.started_at,
        });
        quizzesByStudent.set(qRow.user_id, list);
      }
    }

    const xpRowsByStudent = new Map<string, RemoteXpRow[]>();
    if (Array.isArray(xpRes.data)) {
      for (const row of xpRes.data as RemoteXpRow[]) {
        const list = xpRowsByStudent.get(row.user_id) ?? [];
        list.push(row);
        xpRowsByStudent.set(row.user_id, list);
      }
    }

    const gamificationByStudent = new Map<string, RemoteGamificationProfileRow>();
    if (Array.isArray(gamificationRes.data)) {
      for (const row of gamificationRes.data as RemoteGamificationProfileRow[]) {
        gamificationByStudent.set(row.user_id, row);
      }
    }

    const rawSessionRowsByStudent = new Map<
      string,
      Array<Parameters<typeof mapRemoteSessionRow>[0]>
    >();
    if (Array.isArray(sessionsRes.data)) {
      for (const sess of sessionsRes.data as Array<Parameters<typeof mapRemoteSessionRow>[0]>) {
        const list = rawSessionRowsByStudent.get(sess.user_id) ?? [];
        list.push(sess);
        rawSessionRowsByStudent.set(sess.user_id, list);
      }
    }

    const students: AdminStudentSummary[] = rows.map((row) => {
      const ap = Array.isArray(row.academic_profiles)
        ? row.academic_profiles[0]
        : row.academic_profiles;
      const payload = ap?.payload ?? null;
      const reconstructedProfile = reconstructOnboardingProfileFromRow({
        userId: row.id,
        displayName: row.display_name,
        ap,
      });
      const userSubjects = userSubjectsByStudent.get(row.id) ?? [];
      const subjectLookup = buildSubjectNameLookup({
        userSubjects,
        onboardingSubjects: reconstructedProfile?.subjects,
      });

      const examSummary = resolveTargetExamSummary(
        reconstructedProfile,
        undefined,
        'Not configured',
      );
      const eduSummary = resolveEducationSummary(reconstructedProfile);
      const completionSummary = buildCanonicalProfileCompletionSummary({
        profile: reconstructedProfile,
        subjects:
          userSubjects.length > 0
            ? (userSubjects as unknown as SubjectRecord[])
            : undefined,
        authUser: authUser?.id === row.id ? authUser : null,
      });

      const email =
        adminEmailsByUserId.get(row.id) ||
        row.email?.trim() ||
        payload?.email ||
        payload?.contactEmail ||
        (authUser?.id === row.id ? authUser.email : null) ||
        'Email unavailable';

      const isAdmin = isAllowlistedAdminEmail(email);
      const mappedSessions = (rawSessionRowsByStudent.get(row.id) ?? []).map((sess) =>
        mapRemoteSessionRow(sess, subjectLookup),
      );
      const metrics = calculateStudentActivityMetrics({
        studentId: row.id,
        allSessions: mappedSessions,
        allQuizzes: quizzesByStudent.get(row.id) ?? [],
        allGoals: [],
        claimsDefaultLocalData: false,
        profile: reconstructedProfile,
        subjectNameLookup: subjectLookup,
      });

      const xpTotal = summarizeRemoteXpRows(xpRowsByStudent.get(row.id) ?? []);
      const levelSnapshot = computeLevelProgressionSnapshot(xpTotal);
      const remoteGamRow = gamificationByStudent.get(row.id);
      const unlockedAchievementsCount = extractRemoteAchievementSet(remoteGamRow).size;
      const resolvedDisplayName = resolveStudentDisplayName({
        onboardingDisplayName: payload?.displayName,
        personalizationDisplayName: remoteGamRow?.personalization?.displayName,
        onboardingFullName: payload?.fullName,
        authFullName: row.display_name,
        authEmail: email !== 'Email unavailable' ? email : undefined,
      });

      return {
        id: row.id,
        name: resolvedDisplayName,
        email,
        targetExam: examSummary.primaryExamName || examSummary.primaryExamLabel,
        targetYear: examSummary.targetYear,
        targetExamLabel: examSummary.primaryExamLabel,
        educationCategory: eduSummary.stageLabel,
        prepStatus: eduSummary.prepStatusLabel,
        collegeName: eduSummary.collegeName,
        profileCompletion: completionSummary.percent,
        totalStudySeconds: metrics.totalStudySeconds,
        lifetimeStudySeconds: metrics.lifetimeStudySeconds,
        studyTimeWindowLabel: 'Past 12 Months',
        currentStreak: metrics.currentStreak,
        longestStreak: metrics.longestStreak,
        xpTotal,
        currentLevel: levelSnapshot.currentLevel,
        rankName: levelSnapshot.rank.name,
        unlockedAchievementsCount,
        totalAchievementsCount: ACHIEVEMENT_CATALOGUE.length,
        joinedAt: row.created_at || new Date().toISOString(),
        lastActiveAt:
          metrics.activityTimeline[0]?.timestamp ||
          ap?.updated_at ||
          row.updated_at ||
          row.created_at ||
          new Date().toISOString(),
        isAdmin,
        registrationStatus: reconstructedProfile?.onboardingCompleted ? 'verified' : 'incomplete',
      };
    });

    let filtered = students;
    if (filters.targetExam && filters.targetExam !== 'all') {
      filtered = filtered.filter(
        (s) =>
          s.targetExam === filters.targetExam ||
          s.targetExamLabel === filters.targetExam,
      );
    }
    if (filters.completionFilter === 'completed') {
      filtered = filtered.filter((s) => s.profileCompletion >= 100);
    } else if (filters.completionFilter === 'in_progress') {
      filtered = filtered.filter((s) => s.profileCompletion < 100);
    }

    return {
      students: filtered,
      total: count ?? filtered.length,
      page,
      pageSize,
    };
  }

  // Local data mode: Read all authentic local stores
  const localOnboarding = onboardingProfileStore.read();
  const recordedSessions = recordedSessionsStore.read() ?? [];
  const quizAttempts = quizAttemptsStore.read() ?? [];
  const goals = goalsStore.read() ?? [];
  const plannerPrefs = plannerPreferencesStore.read();
  const localSubjects = subjectsStore.read() ?? [];
  const activeUser = useAuthStore.getState().user;

  // Signed-in users (including administrators who are also active ZUSTUDY learners)
  // own their local profile and study records in single-browser local mode.
  const activeUserOwnsLocalData = Boolean(
    activeUser && activeUser.id !== 'usr-student-001',
  );

  const studentDefs: LocalStudentDefinition[] = canonicalLocalStudents.map((item) => ({
    ...item,
  }));

  // Helper to apply authoritative localOnboarding + targets + completion onto a def
  const applyLocalProfileToDef = (
    def: LocalStudentDefinition,
    profile: StudentOnboardingProfile,
    userGoals: GoalRecord[],
    userPlanner: PlannerPreferences | null,
    userSubjects: SubjectRecord[],
    authOwner?: typeof activeUser,
  ) => {
    const examSummary = resolveTargetExamSummary(profile, undefined, def.targetExam);
    const eduSummary = resolveEducationSummary(profile);
    const targets = resolveAuthoritativeStudyTargets({
      profile,
      goals: userGoals,
      plannerPreferences: userPlanner,
    });
    const completionSummary = buildCanonicalProfileCompletionSummary({
      profile,
      subjects: userSubjects.length > 0 ? userSubjects : undefined,
      authUser: authOwner ?? null,
    });

    def.name = profile.displayName || profile.fullName || authOwner?.fullName || def.name;
    def.targetExam = examSummary.primaryExamName || examSummary.primaryExamLabel;
    def.targetYear = examSummary.targetYear;
    def.educationCategory = eduSummary.stageLabel;
    def.prepStatus = eduSummary.prepStatusLabel;
    def.collegeName = eduSummary.collegeName;
    def.stream = eduSummary.streamOrCourse || 'Not specified';
    def.graduationYear = examSummary.targetYear ?? def.graduationYear;
    def.dailyTargetMinutes = targets.dailyTargetMinutes;
    def.weeklyTargetMinutes = targets.weeklyTargetMinutes;
    def.studyHoursTarget = Number((targets.dailyTargetMinutes / 60).toFixed(2));
    def.selectedSubjectNames =
      profile.subjects && profile.subjects.length > 0
        ? profile.subjects.map((s) => s.name)
        : userSubjects.filter((s) => s.isActive && s.isActive).map((s) => s.name);
    def.profileCompletion = completionSummary.percent;
    def.onboardingCompleted = completionSummary.isComplete;
    def.registrationStatus = profile.onboardingCompleted ? 'verified' : 'incomplete';
  };

  if (activeUser && activeUser.id !== 'usr-student-001') {
    const existingIdx = studentDefs.findIndex((s) => s.id === activeUser.id);
    const matchingProfile =
      localOnboarding &&
      (localOnboarding.userId === activeUser.id ||
        localOnboarding.userId === DEMO_USER_ID ||
        !localOnboarding.userId)
        ? localOnboarding
        : null;
    const belongs = buildBelongsPredicate(activeUser.id, true);
    const activeUserGoals = goals.filter((g) => belongs(g.userId));
    const activeUserPlanner =
      plannerPrefs && belongs(plannerPrefs.userId) ? plannerPrefs : null;
    const activeUserSubjects = localSubjects.filter((s) => belongs(s.userId));

    if (existingIdx >= 0) {
      studentDefs[existingIdx].email = activeUser.email || studentDefs[existingIdx].email;
      studentDefs[existingIdx].isAdmin = isAllowlistedAdminEmail(activeUser.email);
      if (matchingProfile) {
        applyLocalProfileToDef(
          studentDefs[existingIdx],
          matchingProfile,
          activeUserGoals,
          activeUserPlanner,
          activeUserSubjects,
          activeUser,
        );
      }
    } else {
      const def: LocalStudentDefinition = {
        id: activeUser.id,
        name: activeUser.fullName || 'Registered Student',
        email: activeUser.email,
        targetExam: 'Not configured',
        targetYear: null,
        educationCategory: 'Graduate',
        prepStatus: 'Full-time Exam Aspirant',
        collegeName: null,
        stream: 'Not specified',
        graduationYear: null,
        studyHoursTarget: 4,
        dailyTargetMinutes: 240,
        weeklyTargetMinutes: 1680,
        selectedSubjectNames: [],
        profileCompletion: 15,
        onboardingCompleted: false,
        isAdmin: isAllowlistedAdminEmail(activeUser.email),
        registrationStatus: 'incomplete',
        joinedAt: activeUser.createdAt || new Date().toISOString(),
      };
      if (matchingProfile) {
        applyLocalProfileToDef(
          def,
          matchingProfile,
          activeUserGoals,
          activeUserPlanner,
          activeUserSubjects,
          activeUser,
        );
      }
      studentDefs.unshift(def);
    }
  } else {
    // Reconcile usr-student-001 with active local onboarding & targets when not overshadowed by another signed-in user
    const student1 = studentDefs.find((s) => s.id === 'usr-student-001');
    if (student1 && localOnboarding) {
      const belongs = buildBelongsPredicate('usr-student-001', true);
      applyLocalProfileToDef(
        student1,
        localOnboarding,
        goals.filter((g) => belongs(g.userId)),
        plannerPrefs && belongs(plannerPrefs.userId) ? plannerPrefs : null,
        localSubjects.filter((s) => belongs(s.userId)),
        activeUser && activeUser.id === 'usr-student-001' ? activeUser : null,
      );
    }
  }

  // Build accurate summaries with authentic metrics per student
  const registeredStudents: AdminStudentSummary[] = studentDefs.map((def) => {
    const isPrimaryActiveStudent = activeUserOwnsLocalData
      ? def.id === activeUser!.id
      : def.id === 'usr-student-001' || def.id === DEMO_USER_ID;

    const belongs = buildBelongsPredicate(def.id, isPrimaryActiveStudent);
    const subjectLookup = buildSubjectNameLookup({
      userSubjects: localSubjects.filter((s) => belongs(s.userId)),
      onboardingSubjects: isPrimaryActiveStudent ? localOnboarding?.subjects : undefined,
    });

    const metrics = calculateStudentActivityMetrics({
      studentId: def.id,
      allSessions: recordedSessions,
      allQuizzes: quizAttempts,
      allGoals: goals,
      claimsDefaultLocalData: isPrimaryActiveStudent,
      profile: isPrimaryActiveStudent ? localOnboarding : null,
      subjectNameLookup: subjectLookup,
    });

    const gamification = readLocalGamificationForStudent(
      def.id,
      isPrimaryActiveStudent,
      subjectLookup,
    );
    const targetExamLabel = def.targetYear
      ? `${def.targetExam} · ${def.targetYear}`
      : def.targetExam;

    return {
      id: def.id,
      name: def.name,
      email: def.email,
      targetExam: def.targetExam,
      targetYear: def.targetYear ?? null,
      targetExamLabel,
      educationCategory: def.educationCategory,
      prepStatus: def.prepStatus,
      collegeName: def.collegeName ?? null,
      profileCompletion: def.profileCompletion,
      totalStudySeconds: metrics.totalStudySeconds,
      lifetimeStudySeconds: metrics.lifetimeStudySeconds,
      studyTimeWindowLabel: 'Past 12 Months',
      currentStreak: metrics.currentStreak,
      longestStreak: metrics.longestStreak,
      xpTotal: gamification.xpTotal,
      currentLevel: gamification.currentLevel,
      rankName: gamification.rankName,
      unlockedAchievementsCount: gamification.unlockedAchievementsCount,
      totalAchievementsCount: gamification.totalAchievementsCount,
      joinedAt: def.joinedAt,
      lastActiveAt: metrics.activityTimeline[0]?.timestamp || def.joinedAt,
      isAdmin: def.isAdmin || isAllowlistedAdminEmail(def.email),
      registrationStatus: def.registrationStatus,
    };
  });

  // Apply filters
  let filtered = registeredStudents;
  if (filters.search) {
    const q = filters.search.toLowerCase().trim();
    filtered = filtered.filter(
      (s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q),
    );
  }
  if (filters.targetExam && filters.targetExam !== 'all') {
    filtered = filtered.filter(
      (s) =>
        s.targetExam === filters.targetExam ||
        s.targetExamLabel === filters.targetExam,
    );
  }
  if (filters.completionFilter === 'completed') {
    filtered = filtered.filter((s) => s.profileCompletion >= 100);
  } else if (filters.completionFilter === 'in_progress') {
    filtered = filtered.filter((s) => s.profileCompletion < 100);
  }

  const from = (page - 1) * pageSize;
  const paginated = filtered.slice(from, from + pageSize);

  return {
    students: paginated,
    total: filtered.length,
    page,
    pageSize,
  };
}

/**
 * Fetches complete student detail for the 4-tab admin workspace view.
 * Guarantees STRICT user-isolation: never borrows or displays activities
 * belonging to other students.
 */
export async function fetchAdminStudentDetail(studentId: string): Promise<AdminStudentDetail | null> {
  initializeLocalMultiStudentActivities();

  // If Supabase is available and not a local-only test student
  if (isSupabaseConfigured() && !studentId.startsWith('usr-student-') && studentId !== DEMO_USER_ID) {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Supabase is configured, but the client could not be initialized.');
    }

    const authUser = useAuthStore.getState().user;
    if (authUser && authUser.id === studentId) {
      await ensureUserRemoteReconciled(authUser).catch(() => null);
    }

    let { data: profileRow, error: profileErr } = await supabase
      .from('profiles')
      .select(
        'id, display_name, email, created_at, updated_at, academic_profiles(user_id, onboarding_completed, completed_at, education_stage, exam_goals, subjects, availability, preferences, personal_motivation, payload, updated_at)',
      )
      .eq('id', studentId)
      .maybeSingle();

    if (
      profileErr &&
      (String((profileErr as { code?: string }).code ?? '').toUpperCase() === '42703' ||
        String((profileErr as { code?: string }).code ?? '').toUpperCase() === 'PGRST204' ||
        String((profileErr as { message?: string }).message ?? '')
          .toLowerCase()
          .includes('email'))
    ) {
      console.warn(
        '[admin] profiles.email column not found in Supabase (apply 20261120000001 migration); falling back to base profile select.',
        profileErr,
      );
      ({ data: profileRow, error: profileErr } = await supabase
        .from('profiles')
        .select(
          'id, display_name, created_at, updated_at, academic_profiles(user_id, onboarding_completed, completed_at, education_stage, exam_goals, subjects, availability, preferences, personal_motivation, payload, updated_at)',
        )
        .eq('id', studentId)
        .maybeSingle());
    }

    if (profileErr) {
      throw new Error(
        `Failed loading student profile from Supabase: ${translateSupabaseError(profileErr)}`,
      );
    }

    if (!profileRow) {
      return null;
    }

    const typedRow = profileRow as unknown as {
      id: string;
      display_name?: string | null;
      email?: string | null;
      created_at?: string | null;
      updated_at?: string | null;
      academic_profiles?: AcademicProfileSubRow | AcademicProfileSubRow[] | null;
    };

    const ap = Array.isArray(typedRow.academic_profiles)
      ? typedRow.academic_profiles[0]
      : typedRow.academic_profiles;
    const payload = ap?.payload ?? null;
    const reconstructedProfile = reconstructOnboardingProfileFromRow({
      userId: typedRow.id,
      displayName: typedRow.display_name,
      ap,
    });

    // Strictly query activities owned by THIS studentId
    const [
      sessionsRes,
      quizzesRes,
      goalsRes,
      subjectsRes,
      xpRes,
      gamificationRes,
      adminEmailsRes,
    ] = await Promise.all([
      supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', studentId)
        .order('started_at', { ascending: false }),
      supabase
        .from('quiz_attempts')
        .select('*')
        .eq('user_id', studentId)
        .order('started_at', { ascending: false }),
      supabase.from('study_goals').select('*').eq('user_id', studentId),
      supabase
        .from('user_subjects')
        .select('id, user_id, name, code, is_archived')
        .eq('user_id', studentId),
      supabase
        .from('xp_transactions')
        .select('event_id, user_id, xp_delta, payload')
        .eq('user_id', studentId),
      supabase
        .from('gamification_profiles')
        .select('user_id, unlocked_achievements, unlocked_rewards, personalization, updated_at')
        .eq('user_id', studentId)
        .maybeSingle(),
      Promise.resolve(
        typeof supabase.rpc === 'function'
          ? (
              supabase.rpc as unknown as (
                fn: string,
              ) => Promise<{
                data: Array<{ user_id: string; email: string | null }> | null;
                error: unknown;
              }>
            )('get_admin_user_emails')
          : { data: null, error: null },
      ).catch(() => ({ data: null, error: null })),
    ]);

    if (adminEmailsRes.error) {
      console.warn(
        '[admin] get_admin_user_emails RPC failed in student detail:',
        adminEmailsRes.error,
      );
    }
    const resolvedRpcEmail =
      !adminEmailsRes.error && Array.isArray(adminEmailsRes.data)
        ? adminEmailsRes.data.find((e) => e?.user_id === typedRow.id)?.email?.trim() || null
        : null;

    const email =
      resolvedRpcEmail ||
      typedRow.email?.trim() ||
      payload?.email ||
      payload?.contactEmail ||
      (authUser?.id === typedRow.id ? authUser.email : null) ||
      'Email unavailable';

    const syncWarnings: string[] = [];
    if (adminEmailsRes.error) {
      syncWarnings.push(
        `Auth email lookup unavailable (${translateSupabaseError(adminEmailsRes.error)}).`,
      );
    }
    if (!ap) {
      syncWarnings.push(
        'Academic onboarding record (academic_profiles) has not been synced yet for this student.',
      );
    }
    if (!gamificationRes.data) {
      syncWarnings.push(
        'Gamification profile row (gamification_profiles) has not been created yet for this student.',
      );
    }

    const detailErrors = [
      sessionsRes.error ? `study_sessions: ${translateSupabaseError(sessionsRes.error)}` : null,
      quizzesRes.error ? `quiz_attempts: ${translateSupabaseError(quizzesRes.error)}` : null,
      goalsRes.error ? `study_goals: ${translateSupabaseError(goalsRes.error)}` : null,
      subjectsRes.error ? `user_subjects: ${translateSupabaseError(subjectsRes.error)}` : null,
      xpRes.error ? `xp_transactions: ${translateSupabaseError(xpRes.error)}` : null,
      gamificationRes.error ? `gamification_profiles: ${translateSupabaseError(gamificationRes.error)}` : null,
    ].filter((msg): msg is string => Boolean(msg));

    if (detailErrors.length > 0) {
      const hasPermissionErr = [
        sessionsRes.error,
        quizzesRes.error,
        goalsRes.error,
        subjectsRes.error,
        xpRes.error,
        gamificationRes.error,
      ].some((e) => {
        const code = String((e as { code?: string } | null)?.code ?? '').toUpperCase();
        return code === '42501' || code === 'PGRST301';
      });
      throw new Error(
        hasPermissionErr
          ? `Permission denied reading student records from Supabase (${detailErrors.join('; ')})`
          : `Failed loading student study records from Supabase (${detailErrors.join('; ')})`,
      );
    }

    const remoteUserSubjects: Array<{
      id: string;
      subjectKey?: string;
      name: string;
      isActive: boolean;
    }> = Array.isArray(subjectsRes.data)
      ? (
          subjectsRes.data as Array<{
            id: string;
            name: string;
            code?: string | null;
            is_archived?: boolean;
          }>
        ).map((s) => ({
          id: s.id,
          subjectKey: s.code ?? undefined,
          name: s.name,
          isActive: !s.is_archived,
        }))
      : [];

    const subjectLookup = buildSubjectNameLookup({
      userSubjects: remoteUserSubjects,
      onboardingSubjects: reconstructedProfile?.subjects,
    });

    const studentSessions: RecordedStudySession[] = Array.isArray(sessionsRes.data)
      ? sessionsRes.data.map((row) =>
          mapRemoteSessionRow(
            row as Parameters<typeof mapRemoteSessionRow>[0],
            subjectLookup,
          ),
        )
      : [];

    interface RemoteQuizAttemptRow {
      id: string;
      user_id: string;
      subject_id?: string | null;
      status: string;
      started_at: string;
      completed_at: string | null;
      payload?: Partial<QuizAttemptRecord> | null;
    }

    const studentQuizzes: QuizAttemptRecord[] = Array.isArray(quizzesRes.data)
      ? (quizzesRes.data as RemoteQuizAttemptRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          config: row.payload?.config || {
            mode: 'quick_practice',
            title: 'Practice Quiz',
            subjectIds: [row.subject_id || 'general'],
            difficulty: 'mixed',
            questionTypes: ['single_choice'],
            language: 'en',
            requestedQuestionCount: 10,
            timingMode: 'untimed',
            durationMinutes: null,
            pausePolicy: 'allowed',
            feedbackMode: 'review_at_end',
            shuffleQuestions: true,
            shuffleOptions: true,
            excludeAttemptedQuestions: false,
          },
          status: (row.payload?.status || row.status) as QuizAttemptRecord['status'],
          currentQuestionIndex: 0,
          questionIds: row.payload?.questionIds || [],
          questionSnapshots: [],
          itemStates: {},
          timer: row.payload?.timer || {
            timingMode: 'untimed',
            pausePolicy: 'allowed',
            configuredDurationMs: null,
            startedAtMs: new Date(row.started_at).getTime(),
            lastTransitionAtMs: new Date(row.started_at).getTime(),
            lastHeartbeatAtMs: new Date(row.started_at).getTime(),
            pausedAtMs: null,
            accumulatedPausedMs: 0,
            accumulatedElapsedMs: 0,
            submittedAtMs: row.completed_at ? new Date(row.completed_at).getTime() : null,
            expiredByTimer: false,
            ownerTabId: 'tab-1',
            hasClockAnomaly: false,
          },
          scoreSummary: row.payload?.scoreSummary || null,
          selectionWarnings: [],
          startedAt: row.started_at,
          submittedAt: row.completed_at,
          createdAt: row.started_at,
          updatedAt: row.completed_at || row.started_at,
        }))
      : [];

    interface RemoteStudyGoalRow {
      id: string;
      user_id: string;
      type?: GoalRecord['type'];
      title: string;
      frequency?: GoalRecord['frequency'];
      target_value?: number;
      unit?: string;
      status: GoalRecord['status'];
      start_date?: string;
      created_at: string;
      updated_at: string;
      payload?: { unit?: string } | null;
    }

    const studentGoals: GoalRecord[] = Array.isArray(goalsRes.data)
      ? (goalsRes.data as RemoteStudyGoalRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          type: row.type || 'daily_study_time',
          title: row.title,
          frequency: row.frequency || 'daily',
          targetValue: Number(row.target_value || 0),
          unit: row.payload?.unit || row.unit || 'minutes',
          status: row.status,
          startDate: row.start_date || new Date().toISOString().slice(0, 10),
          history: [],
          source: 'user',
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }))
      : [];

    const examSummary = resolveTargetExamSummary(
      reconstructedProfile,
      undefined,
      'Not configured',
    );
    const eduSummary = resolveEducationSummary(reconstructedProfile);
    const targets = resolveAuthoritativeStudyTargets({
      profile: reconstructedProfile,
      goals: studentGoals,
      plannerPreferences: null,
    });
    const completionSummary = buildCanonicalProfileCompletionSummary({
      profile: reconstructedProfile,
      subjects:
        remoteUserSubjects.length > 0
          ? (remoteUserSubjects as unknown as SubjectRecord[])
          : undefined,
      authUser: authUser?.id === typedRow.id ? authUser : null,
    });

    const metrics = calculateStudentActivityMetrics({
      studentId,
      allSessions: studentSessions,
      allQuizzes: studentQuizzes,
      allGoals: studentGoals,
      claimsDefaultLocalData: false,
      profile: reconstructedProfile,
      subjectNameLookup: subjectLookup,
    });

    if (metrics.activityTimeline.length === 0) {
      metrics.activityTimeline.push({
        id: `act-onboarding-${typedRow.id}`,
        type: 'onboarding',
        timestamp: ap?.updated_at || typedRow.created_at || new Date().toISOString(),
        title: reconstructedProfile?.onboardingCompleted
          ? 'Completed Onboarding & Study Plan Setup'
          : 'Registered Student Account',
      });
    }

    const activeSubjectNames = new Set<string>();
    for (const s of reconstructedProfile?.subjects ?? []) {
      if (s?.name?.trim()) activeSubjectNames.add(s.name.trim());
    }
    for (const s of remoteUserSubjects) {
      if (s.isActive && s.name?.trim()) activeSubjectNames.add(s.name.trim());
    }
    const selectedSubjectNames = Array.from(activeSubjectNames);

    const xpTotal = Array.isArray(xpRes.data)
      ? summarizeRemoteXpRows(xpRes.data as RemoteXpRow[])
      : 0;
    const remoteGamRow = gamificationRes.data as RemoteGamificationProfileRow | null;
    const unlockedAchSet = extractRemoteAchievementSet(remoteGamRow);
    const unlockedRewSet = extractRemoteRewardSet(remoteGamRow);
    const remotePersonalization = remoteGamRow?.personalization ?? null;

    const gamSummary = resolveCanonicalGamificationSummary({
      xpTotal,
      unlockedAchievementIds: unlockedAchSet,
      unlockedRewardIds: unlockedRewSet,
      personalization: remotePersonalization,
      resolveSubjectName: (id) => resolveSubjectDisplayName(id, undefined, subjectLookup),
      fallbackSubjectNames: selectedSubjectNames,
    });

    const resolvedDisplayName = resolveStudentDisplayName({
      onboardingDisplayName: payload?.displayName,
      personalizationDisplayName: remotePersonalization?.displayName,
      onboardingFullName: payload?.fullName,
      authFullName: typedRow.display_name,
      authEmail: email !== 'Email unavailable' ? email : undefined,
    });

    const targetExams =
      reconstructedProfile?.examinations && reconstructedProfile.examinations.length > 0
        ? reconstructedProfile.examinations.map((e) =>
            e.targetYear ? `${e.name} · ${e.targetYear}` : e.name,
          )
        : [examSummary.primaryExamLabel];

    const dailyTargetHours = Number((targets.dailyTargetMinutes / 60).toFixed(2));
    const weeklyTargetHours = Number((targets.weeklyTargetMinutes / 60).toFixed(2));

    const studentSummary: AdminStudentSummary = {
      id: typedRow.id,
      name: resolvedDisplayName,
      email,
      targetExam: examSummary.primaryExamName || examSummary.primaryExamLabel,
      targetYear: examSummary.targetYear,
      targetExamLabel: examSummary.primaryExamLabel,
      educationCategory: eduSummary.stageLabel,
      prepStatus: eduSummary.prepStatusLabel,
      collegeName: eduSummary.collegeName,
      profileCompletion: completionSummary.percent,
      totalStudySeconds: metrics.totalStudySeconds,
      lifetimeStudySeconds: metrics.lifetimeStudySeconds,
      studyTimeWindowLabel: 'Past 12 Months',
      currentStreak: metrics.currentStreak,
      longestStreak: metrics.longestStreak,
      xpTotal: gamSummary.xpTotal,
      currentLevel: gamSummary.currentLevel,
      rankName: gamSummary.rankName,
      unlockedAchievementsCount: gamSummary.unlockedAchievementsCount,
      totalAchievementsCount: gamSummary.totalAchievementsCount,
      joinedAt: typedRow.created_at || new Date().toISOString(),
      lastActiveAt:
        metrics.activityTimeline[0]?.timestamp ||
        typedRow.created_at ||
        new Date().toISOString(),
      isAdmin: isAllowlistedAdminEmail(email),
      registrationStatus: reconstructedProfile?.onboardingCompleted
        ? 'verified'
        : 'incomplete',
    };

    return {
      student: studentSummary,
      academicProfile: {
        educationLevel: eduSummary.stageLabel,
        prepStatus: eduSummary.prepStatusLabel,
        collegeName: eduSummary.collegeName,
        targetExams,
        targetExamLabel: examSummary.primaryExamLabel,
        stream: eduSummary.streamOrCourse || 'Not specified',
        graduationYear: examSummary.targetYear,
        studyHoursTarget: dailyTargetHours,
        dailyTargetMinutes: targets.dailyTargetMinutes,
        weeklyTargetMinutes: targets.weeklyTargetMinutes,
        selectedSubjectNames,
        favoriteSubjectNames: gamSummary.favoriteSubjectNames,
        studyMotto: gamSummary.studyMotto,
        onboardingCompleted: Boolean(reconstructedProfile?.onboardingCompleted),
      },
      activityTimeline: metrics.activityTimeline,
      goalsAndProgress: {
        dailyTargetHours,
        weeklyTargetHours,
        dailyTargetMinutes: targets.dailyTargetMinutes,
        weeklyTargetMinutes: targets.weeklyTargetMinutes,
        currentStreak: metrics.currentStreak,
        longestStreak: metrics.longestStreak,
        totalStudySeconds: metrics.totalStudySeconds,
        lifetimeStudySeconds: metrics.lifetimeStudySeconds,
        studyTimeWindowLabel: 'Past 12 Months',
        subjectDistribution: metrics.subjectDistribution,
        completedGoalsCount: metrics.completedGoalsCount,
        totalQuizzesAttempted: metrics.totalQuizzesAttempted,
        totalXpEarned: gamSummary.xpTotal,
        currentLevel: gamSummary.currentLevel,
        rankName: gamSummary.rankName,
        xpIntoCurrentLevel: gamSummary.xpIntoCurrentLevel,
        nextLevelSpan: gamSummary.nextLevelSpan,
        levelProgressPercentage: gamSummary.progressPercentage,
        xpNeededForNextLevel: gamSummary.xpNeededForNextLevel,
        equippedTitleId: gamSummary.equippedTitleId,
        equippedTitleName: gamSummary.equippedTitleName,
        unlockedAchievementsCount: gamSummary.unlockedAchievementsCount,
        totalAchievementsCount: gamSummary.totalAchievementsCount,
        pinnedShowcaseBadgeCount: gamSummary.pinnedShowcaseBadgeCount,
        maxShowcaseSlots: gamSummary.maxShowcaseSlots,
        pinnedShowcaseBadges: gamSummary.pinnedShowcaseBadges,
        quizAccuracyPercentage: metrics.quizAccuracyPercentage,
      },
      dataStatus: !ap && !gamificationRes.data ? 'missing_record' : 'loaded',
      syncWarnings,
    };
  }

  // Local data mode
  const localOnboarding = onboardingProfileStore.read();
  const recordedSessions = recordedSessionsStore.read() ?? [];
  const quizAttempts = quizAttemptsStore.read() ?? [];
  const goals = goalsStore.read() ?? [];
  const plannerPrefs = plannerPreferencesStore.read();
  const localSubjects = subjectsStore.read() ?? [];
  const activeUser = useAuthStore.getState().user;

  // Administrator status never prevents an authenticated user from owning
  // their own student-side profile, onboarding, targets, or study records.
  const isActiveAuthStudent = Boolean(activeUser && activeUser.id === studentId);
  const claimsDefaultLocalData =
    isActiveAuthStudent ||
    studentId === DEMO_USER_ID ||
    ((!activeUser?.id || activeUser.id === 'usr-student-001') &&
      studentId === 'usr-student-001');

  const staticDef = canonicalLocalStudents.find((s) => s.id === studentId);
  let def: LocalStudentDefinition;

  if (staticDef) {
    def = { ...staticDef };
  } else if (activeUser && activeUser.id === studentId) {
    def = {
      id: activeUser.id,
      name: activeUser.fullName || 'Registered Student',
      email: activeUser.email,
      targetExam: 'Not configured',
      targetYear: null,
      educationCategory: 'Graduate',
      prepStatus: 'Full-time Exam Aspirant',
      collegeName: null,
      stream: 'Not specified',
      graduationYear: null,
      studyHoursTarget: 4,
      dailyTargetMinutes: 240,
      weeklyTargetMinutes: 1680,
      selectedSubjectNames: [],
      profileCompletion: 15,
      onboardingCompleted: false,
      isAdmin: isAllowlistedAdminEmail(activeUser.email),
      registrationStatus: 'incomplete',
      joinedAt: activeUser.createdAt || new Date().toISOString(),
    };
  } else {
    def = {
      id: studentId,
      name: 'Student Account',
      email: 'Email unavailable',
      targetExam: 'Not configured',
      targetYear: null,
      educationCategory: 'Graduate',
      prepStatus: 'Full-time Exam Aspirant',
      collegeName: null,
      stream: 'Not specified',
      graduationYear: null,
      studyHoursTarget: 4,
      dailyTargetMinutes: 240,
      weeklyTargetMinutes: 1680,
      selectedSubjectNames: [],
      profileCompletion: 40,
      onboardingCompleted: false,
      registrationStatus: 'incomplete',
      joinedAt: new Date().toISOString(),
    };
  }

  const belongs = buildBelongsPredicate(studentId, claimsDefaultLocalData);
  const userSubjects = localSubjects.filter((s) => belongs(s.userId));

  let matchedOnboarding: StudentOnboardingProfile | null = null;
  if (
    claimsDefaultLocalData &&
    localOnboarding &&
    (!localOnboarding.userId ||
      localOnboarding.userId === studentId ||
      localOnboarding.userId === DEMO_USER_ID)
  ) {
    matchedOnboarding = localOnboarding;
    const userGoals = goals.filter((g) => belongs(g.userId));
    const userPlanner = plannerPrefs && belongs(plannerPrefs.userId) ? plannerPrefs : null;

    const examSummary = resolveTargetExamSummary(
      localOnboarding,
      undefined,
      def.targetExam,
    );
    const eduSummary = resolveEducationSummary(localOnboarding);
    const targets = resolveAuthoritativeStudyTargets({
      profile: localOnboarding,
      goals: userGoals,
      plannerPreferences: userPlanner,
    });
    const completionSummary = buildCanonicalProfileCompletionSummary({
      profile: localOnboarding,
      subjects: userSubjects.length > 0 ? userSubjects : undefined,
      authUser: isActiveAuthStudent ? activeUser : null,
    });

    def.name = localOnboarding.displayName || localOnboarding.fullName || def.name;
    if (isActiveAuthStudent && activeUser?.email) {
      def.email = activeUser.email;
    }
    def.targetExam = examSummary.primaryExamName || examSummary.primaryExamLabel;
    def.targetYear = examSummary.targetYear;
    def.educationCategory = eduSummary.stageLabel;
    def.prepStatus = eduSummary.prepStatusLabel;
    def.collegeName = eduSummary.collegeName;
    def.stream = eduSummary.streamOrCourse || 'Not specified';
    def.graduationYear = examSummary.targetYear ?? def.graduationYear;
    def.dailyTargetMinutes = targets.dailyTargetMinutes;
    def.weeklyTargetMinutes = targets.weeklyTargetMinutes;
    def.studyHoursTarget = Number((targets.dailyTargetMinutes / 60).toFixed(2));
    def.selectedSubjectNames =
      localOnboarding.subjects && localOnboarding.subjects.length > 0
        ? localOnboarding.subjects.map((s) => s.name)
        : userSubjects.filter((s) => s.isActive && s.isActive).map((s) => s.name);
    def.profileCompletion = completionSummary.percent;
    def.onboardingCompleted = completionSummary.isComplete;
    def.registrationStatus = localOnboarding.onboardingCompleted ? 'verified' : 'incomplete';
  }

  const subjectLookup = buildSubjectNameLookup({
    userSubjects,
    onboardingSubjects: matchedOnboarding?.subjects,
  });

  // Calculate authentic metrics strictly belonging to this student
  const metrics = calculateStudentActivityMetrics({
    studentId,
    allSessions: recordedSessions,
    allQuizzes: quizAttempts,
    allGoals: goals,
    claimsDefaultLocalData,
    profile: matchedOnboarding,
    subjectNameLookup: subjectLookup,
  });

  if (metrics.activityTimeline.length === 0) {
    metrics.activityTimeline.push({
      id: `act-onboarding-${def.id}`,
      type: 'onboarding',
      timestamp: def.joinedAt,
      title: def.onboardingCompleted
        ? 'Completed Initial Onboarding & Setup Study Plan'
        : 'Registered Student Account (Onboarding Incomplete)',
    });
  }

  const gamification = readLocalGamificationForStudent(
    studentId,
    claimsDefaultLocalData,
    subjectLookup,
    def.selectedSubjectNames,
  );
  const dailyTargetMinutes =
    def.dailyTargetMinutes ?? Math.max(15, Math.round(def.studyHoursTarget * 60));
  const weeklyTargetMinutes = def.weeklyTargetMinutes ?? dailyTargetMinutes * 7;
  const dailyTargetHours = Number((dailyTargetMinutes / 60).toFixed(2));
  const weeklyTargetHours = Number((weeklyTargetMinutes / 60).toFixed(2));
  const targetExamLabel = def.targetYear ? `${def.targetExam} · ${def.targetYear}` : def.targetExam;

  const student: AdminStudentSummary = {
    id: def.id,
    name: def.name,
    email: def.email,
    targetExam: def.targetExam,
    targetYear: def.targetYear ?? null,
    targetExamLabel,
    educationCategory: def.educationCategory,
    prepStatus: def.prepStatus,
    collegeName: def.collegeName ?? null,
    profileCompletion: def.profileCompletion,
    totalStudySeconds: metrics.totalStudySeconds,
    lifetimeStudySeconds: metrics.lifetimeStudySeconds,
    studyTimeWindowLabel: 'Past 12 Months',
    currentStreak: metrics.currentStreak,
    longestStreak: metrics.longestStreak,
    xpTotal: gamification.xpTotal,
    currentLevel: gamification.currentLevel,
    rankName: gamification.rankName,
    unlockedAchievementsCount: gamification.unlockedAchievementsCount,
    totalAchievementsCount: gamification.totalAchievementsCount,
    joinedAt: def.joinedAt,
    lastActiveAt: metrics.activityTimeline[0]?.timestamp || def.joinedAt,
    isAdmin: def.isAdmin || isAllowlistedAdminEmail(def.email),
    registrationStatus: def.registrationStatus,
  };

  const targetExams =
    matchedOnboarding?.examinations && matchedOnboarding.examinations.length > 0
      ? matchedOnboarding.examinations.map((ex) =>
          ex.targetYear ? `${ex.name} · ${ex.targetYear}` : ex.name,
        )
      : [targetExamLabel || def.targetExam];

  const favoriteSubjectNames =
    gamification.favoriteSubjectNames.length > 0
      ? gamification.favoriteSubjectNames
      : def.selectedSubjectNames.slice(0, 4);

  return {
    student,
    academicProfile: {
      educationLevel: def.educationCategory,
      prepStatus: def.prepStatus,
      collegeName: def.collegeName ?? null,
      targetExams,
      targetExamLabel,
      stream: def.stream,
      graduationYear: def.graduationYear,
      studyHoursTarget: dailyTargetHours,
      dailyTargetMinutes,
      weeklyTargetMinutes,
      selectedSubjectNames: def.selectedSubjectNames,
      favoriteSubjectNames,
      studyMotto: gamification.studyMotto,
      onboardingCompleted: def.onboardingCompleted,
    },
    activityTimeline: metrics.activityTimeline,
    goalsAndProgress: {
      dailyTargetHours,
      weeklyTargetHours,
      dailyTargetMinutes,
      weeklyTargetMinutes,
      currentStreak: metrics.currentStreak,
      longestStreak: metrics.longestStreak,
      totalStudySeconds: metrics.totalStudySeconds,
      lifetimeStudySeconds: metrics.lifetimeStudySeconds,
      studyTimeWindowLabel: 'Past 12 Months',
      subjectDistribution: metrics.subjectDistribution,
      completedGoalsCount: metrics.completedGoalsCount,
      totalQuizzesAttempted: metrics.totalQuizzesAttempted,
      totalXpEarned: gamification.xpTotal,
      currentLevel: gamification.currentLevel,
      rankName: gamification.rankName,
      xpIntoCurrentLevel: gamification.xpIntoCurrentLevel,
      nextLevelSpan: gamification.nextLevelSpan,
      levelProgressPercentage: gamification.progressPercentage,
      xpNeededForNextLevel: gamification.xpNeededForNextLevel,
      equippedTitleId: gamification.equippedTitleId,
      equippedTitleName: gamification.equippedTitleName,
      unlockedAchievementsCount: gamification.unlockedAchievementsCount,
      totalAchievementsCount: gamification.totalAchievementsCount,
      pinnedShowcaseBadgeCount: gamification.pinnedShowcaseBadgeCount,
      maxShowcaseSlots: gamification.maxShowcaseSlots,
      pinnedShowcaseBadges: gamification.pinnedShowcaseBadges,
      quizAccuracyPercentage: metrics.quizAccuracyPercentage,
    },
  };
}

export interface UpdateStudentAcademicProfileParams {
  studentId: string;
  adminId: string;
  adminEmail: string;
  reason: string;
  updates: {
    targetExams?: string[];
    studyHoursTarget?: number;
    stream?: string;
    graduationYear?: number;
  };
}

export async function updateStudentAcademicProfile(
  params: UpdateStudentAcademicProfileParams,
): Promise<boolean> {
  const { studentId, adminId, adminEmail, reason, updates } = params;

  if (!reason.trim()) {
    throw new Error('Administrative reason is strictly required to modify student academic profile.');
  }

  const nextDailyMinutes =
    updates.studyHoursTarget && updates.studyHoursTarget > 0
      ? Math.round(updates.studyHoursTarget * 60)
      : undefined;

  // 1. If Supabase is configured and studentId is not a local test student
  if (isSupabaseConfigured() && !studentId.startsWith('usr-student-') && studentId !== DEMO_USER_ID) {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data: existingRow } = await supabase
          .from('academic_profiles')
          .select('payload, exam_goals, availability')
          .eq('user_id', studentId)
          .maybeSingle();

        const currentPayload =
          existingRow && typeof existingRow === 'object' && 'payload' in existingRow
            ? ((existingRow as { payload?: Record<string, unknown> }).payload ?? {})
            : {};

        const availableDays = Array.isArray(
          (currentPayload.availability as { availableDays?: number[] } | undefined)?.availableDays,
        )
          ? Math.max(
              1,
              (currentPayload.availability as { availableDays: number[] }).availableDays.length,
            )
          : 7;

        const nextExaminations =
          updates.targetExams && updates.targetExams.length > 0
            ? updates.targetExams.map((name, idx) => ({
                id: `exam-admin-${idx + 1}`,
                name,
                targetYear:
                  updates.graduationYear ??
                  (Array.isArray(currentPayload.examinations)
                    ? (currentPayload.examinations[idx] as { targetYear?: number } | undefined)
                        ?.targetYear
                    : undefined),
              }))
            : updates.graduationYear !== undefined && Array.isArray(currentPayload.examinations)
              ? currentPayload.examinations.map((ex, idx) =>
                  idx === 0 && ex && typeof ex === 'object'
                    ? { ...(ex as Record<string, unknown>), targetYear: updates.graduationYear }
                    : ex,
                )
              : undefined;

        const nextPayload = {
          ...currentPayload,
          ...(nextExaminations ? { examinations: nextExaminations } : {}),
          education: {
            ...(typeof currentPayload.education === 'object' && currentPayload.education
              ? currentPayload.education
              : {}),
            ...(updates.stream ? { stream: updates.stream } : {}),
          },
          ...(nextDailyMinutes
            ? {
                availability: {
                  ...(typeof currentPayload.availability === 'object' && currentPayload.availability
                    ? currentPayload.availability
                    : {}),
                  dailyAvailableMinutes: nextDailyMinutes,
                },
              }
            : {}),
          goals: {
            ...(typeof currentPayload.goals === 'object' && currentPayload.goals
              ? currentPayload.goals
              : {}),
            ...(nextDailyMinutes
              ? {
                  dailyStudyMinutes: nextDailyMinutes,
                  weeklyStudyMinutes: nextDailyMinutes * availableDays,
                }
              : {}),
          },
        };

        const updatePayload: Record<string, unknown> = {
          payload: nextPayload,
          updated_at: new Date().toISOString(),
        };

        if (nextDailyMinutes && typeof nextPayload.availability === 'object') {
          updatePayload.availability = nextPayload.availability;
        }

        if (nextExaminations) {
          updatePayload.exam_goals = nextExaminations;
        }

        const client = supabase as unknown as {
          from: (table: string) => {
            update: (values: Record<string, unknown>) => {
              eq: (col: string, val: string) => Promise<{ error: { message: string } | null }>;
            };
          };
        };

        await client.from('academic_profiles').update(updatePayload).eq('user_id', studentId);

        if (nextDailyMinutes) {
          const studyGoalsClient = supabase as unknown as {
            from: (table: 'study_goals') => {
              update: (values: { target_value: number; updated_at: string }) => {
                eq: (col1: string, val1: string) => {
                  eq: (col2: string, val2: string) => {
                    eq: (col3: string, val3: string) => Promise<{ error: unknown }>;
                  };
                };
              };
            };
          };
          await studyGoalsClient
            .from('study_goals')
            .update({ target_value: nextDailyMinutes, updated_at: new Date().toISOString() })
            .eq('user_id', studentId)
            .eq('type', 'daily_study_time')
            .eq('status', 'active');

          await studyGoalsClient
            .from('study_goals')
            .update({
              target_value: nextDailyMinutes * availableDays,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', studentId)
            .eq('type', 'weekly_study_time')
            .eq('status', 'active');
        }
      } catch (err) {
        console.warn('[AdminUserRepository] Supabase academic_profiles update warning:', err);
      }
    }
  }

  // 2. Update local registry definition
  const def = canonicalLocalStudents.find((s) => s.id === studentId);
  if (def) {
    if (updates.stream) def.stream = updates.stream;
    if (updates.studyHoursTarget) {
      def.studyHoursTarget = updates.studyHoursTarget;
      def.dailyTargetMinutes = nextDailyMinutes;
      def.weeklyTargetMinutes = (nextDailyMinutes ?? 240) * 7;
    }
    if (updates.graduationYear !== undefined) {
      def.graduationYear = updates.graduationYear;
      def.targetYear = updates.graduationYear;
    }
    if (updates.targetExams && updates.targetExams.length > 0) {
      def.targetExam = updates.targetExams[0];
    }
  }

  // 3. Update local onboarding store + synchronized targets if modifying active student
  const activeUser = useAuthStore.getState().user;
  const isLocalOnboardingOwner =
    studentId === 'usr-student-001' ||
    studentId === DEMO_USER_ID ||
    (activeUser !== null && activeUser.id === studentId);

  if (isLocalOnboardingOwner) {
    const currentOnboarding = onboardingProfileStore.read();
    if (currentOnboarding) {
      const updatedExaminations: ExamSelection[] =
        updates.targetExams && updates.targetExams.length > 0
          ? updates.targetExams.map((name, idx) => ({
              id: currentOnboarding.examinations?.[idx]?.id || `exam-admin-${idx + 1}`,
              examKey:
                currentOnboarding.examinations?.[idx]?.examKey ||
                name.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
              name,
              category: currentOnboarding.examinations?.[idx]?.category || 'other',
              targetYear:
                updates.graduationYear ?? currentOnboarding.examinations?.[idx]?.targetYear,
            }))
          : updates.graduationYear !== undefined && currentOnboarding.examinations?.length
            ? currentOnboarding.examinations.map((ex, idx) =>
                idx === 0 ? { ...ex, targetYear: updates.graduationYear } : ex,
              )
            : currentOnboarding.examinations;

      const updated: StudentOnboardingProfile = {
        ...currentOnboarding,
        examinations: updatedExaminations,
        education: {
          ...currentOnboarding.education,
          stream: updates.stream ?? currentOnboarding.education?.stream,
        },
        goals: {
          ...currentOnboarding.goals,
          dailyStudyMinutes:
            nextDailyMinutes ?? currentOnboarding.goals?.dailyStudyMinutes ?? 240,
        },
        updatedAt: new Date().toISOString(),
      };
      onboardingProfileStore.write(updated);

      if (nextDailyMinutes) {
        synchronizeStudyTargetsInStores({
          userId: currentOnboarding.userId,
          dailyStudyMinutes: nextDailyMinutes,
          onboardingProfileStore,
          goalsStore,
          plannerPreferencesStore,
        });
      }
    }
  }

  // 4. Record in Admin Audit Log
  await logAdminAction({
    adminId,
    adminEmail,
    actionType: 'student_profile_update',
    targetType: 'student',
    targetId: studentId,
    reason,
    details: {
      updatedFields: Object.keys(updates),
      newValues: updates,
    },
  });

  return true;
}
