import { ROUTES } from '@/lib/constants/routes';
import type { TranslationKey } from '@/i18n';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';
import type {
  OnboardingStepId,
  StudentOnboardingProfile,
  StudentSubject,
} from '@/types/onboarding';
import type { SubjectRecord } from '@/types/domain';

const GENERIC_PLACEHOLDER_NAMES = new Set([
  'zustudy student',
  'student',
  'demo student',
  'zustudy',
  'छात्र',
]);

const CELEBRATION_STORAGE_PREFIX = 'zustudy.profile.completion_celebrated.v1.';

/**
 * Returns true when `name` is a real student-provided name rather than a generic placeholder.
 */
export function isValidRealName(
  name: string | null | undefined,
): name is string {
  if (!name || typeof name !== 'string') {
    return false;
  }
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return false;
  }
  return !GENERIC_PLACEHOLDER_NAMES.has(trimmed.toLowerCase());
}

export interface ResolveDisplayNameParams {
  onboardingDisplayName?: string | null;
  onboardingFullName?: string | null;
  personalizationDisplayName?: string | null;
  authFullName?: string | null;
  authEmail?: string | null;
  fallback?: string;
}

/**
 * Central display-name resolver across ZUSTUDY.
 * Prioritizes saved profile display name / full name, then customization display name,
 * then authenticated user metadata name, and only falls back to a generic student label
 * when no real name exists anywhere in the user's profile or auth session.
 */
export function resolveStudentDisplayName(
  params: ResolveDisplayNameParams,
): string {
  const candidates = [
    params.onboardingDisplayName,
    params.personalizationDisplayName,
    params.onboardingFullName,
    params.authFullName,
  ];

  for (const candidate of candidates) {
    if (isValidRealName(candidate)) {
      return candidate.trim();
    }
  }

  if (params.authEmail && typeof params.authEmail === 'string') {
    const emailTrimmed = params.authEmail.trim();
    if (
      emailTrimmed.includes('@') &&
      emailTrimmed.toLowerCase() !== 'demo@zustudy.app'
    ) {
      const localPart = emailTrimmed.split('@')[0]?.trim() ?? '';
      if (localPart.length >= 2) {
        return localPart;
      }
    }
  }

  return params.fallback?.trim() || 'Student';
}

export type ProfileCompletionCategoryId =
  | 'identity'
  | 'examinations'
  | 'education'
  | 'subjects'
  | 'availability'
  | 'preferences';

export type ProfileCompletionMotivationalBand =
  | '0_24'
  | '25_49'
  | '50_74'
  | '75_99'
  | '100';

export interface ProfileCompletionCategoryStatus {
  id: ProfileCompletionCategoryId;
  earnedPoints: number;
  maxPoints: number;
  completed: boolean;
  stepId: OnboardingStepId;
  actionLabelKey: TranslationKey;
  route: string;
}

export interface NextIncompleteProfileAction {
  categoryId: ProfileCompletionCategoryId;
  stepId: OnboardingStepId;
  stepIndex: number;
  labelKey: TranslationKey;
  route: string;
}

export interface AcademicProfileCompletionResult {
  percent: number;
  percentage: number;
  isComplete: boolean;
  motivationalBand: ProfileCompletionMotivationalBand;
  motivationalMessageKey: TranslationKey;
  categories: ProfileCompletionCategoryStatus[];
  nextAction: NextIncompleteProfileAction | null;
  nextIncompleteStepId: OnboardingStepId | null;
  nextIncompleteLabelKey: TranslationKey | null;
}

export interface CalculateProfileCompletionInput {
  profile?: StudentOnboardingProfile | null;
  completedSteps?: readonly OnboardingStepId[];
  subjects?: readonly (StudentSubject | SubjectRecord)[];
  authUser?: AuthenticatedUserSummary | null;
  isUnsavedDraft?: boolean;
}

function isCalculateInputObject(
  value: unknown,
): value is CalculateProfileCompletionInput {
  if (!value || typeof value !== 'object') {
    return false;
  }
  if ('onboardingCompleted' in value) {
    return false;
  }
  return (
    'profile' in value ||
    'completedSteps' in value ||
    'subjects' in value ||
    'authUser' in value ||
    'isUnsavedDraft' in value
  );
}

function hasCustomEducationDetails(profile: StudentOnboardingProfile): boolean {
  const edu = profile.education as StudentOnboardingProfile['education'] & {
    collegeName?: string;
    degree?: string;
  };
  if (
    edu.educationStage === 'graduate' ||
    edu.educationStage === 'working_professional'
  ) {
    return true;
  }
  if (edu.type === 'college') {
    const course = (edu.course || edu.degree || edu.branch || edu.semester || '').trim();
    return course.length >= 1;
  }
  if (edu.type === 'school') {
    const hasBoard = Boolean(
      (edu.board && edu.board.trim().length >= 2 && edu.board !== 'Custom') ||
        (edu.customBoard && edu.customBoard.trim().length >= 2),
    );
    const hasClass = Boolean(edu.className && edu.className.trim().length >= 1);
    return hasBoard && hasClass;
  }
  if (edu.type === 'independent') {
    return true;
  }
  // 'aspirant'
  if (edu.attendsCoaching && edu.coachingSchedule.length > 0) {
    return true;
  }
  return false;
}

function hasSavedAvailability(
  profile: StudentOnboardingProfile,
  completedSteps: ReadonlySet<OnboardingStepId>,
): boolean {
  const avail = profile.availability;
  if (
    !avail ||
    !Array.isArray(avail.availableDays) ||
    avail.availableDays.length === 0 ||
    avail.dailyAvailableMinutes < 30
  ) {
    return false;
  }

  if (profile.onboardingCompleted || completedSteps.has('availability')) {
    return true;
  }

  // Also count if the user customized availability away from the untouched factory default
  const isDefaultAvailability =
    (avail.dailyAvailableMinutes === 210 || avail.dailyAvailableMinutes === 240) &&
    avail.availableDays.length === 7 &&
    avail.wakeUpTime === '06:30' &&
    avail.sleepTime === '23:00' &&
    avail.fixedCommitments.length === 0 &&
    avail.preferredPeriods.length === 2 &&
    avail.preferredPeriods.includes('morning') &&
    avail.preferredPeriods.includes('evening');

  return !isDefaultAvailability;
}

function hasSavedPreferencesAndGoals(
  profile: StudentOnboardingProfile,
  completedSteps: ReadonlySet<OnboardingStepId>,
): boolean {
  const prefs = profile.preferences;
  const goals = profile.goals;
  if (
    !prefs ||
    !goals ||
    prefs.sessionDurationMinutes < 15 ||
    !Array.isArray(prefs.learningStyles) ||
    prefs.learningStyles.length === 0 ||
    goals.dailyStudyMinutes < 15
  ) {
    return false;
  }

  if (
    profile.onboardingCompleted ||
    (completedSteps.has('preferences') && completedSteps.has('goals')) ||
    completedSteps.has('preferences')
  ) {
    return true;
  }

  const isDefaultPrefsAndGoals =
    prefs.sessionDurationMinutes === 45 &&
    prefs.breakDurationMinutes === 10 &&
    prefs.studyEnvironment === 'quiet' &&
    prefs.learningStyles.length === 2 &&
    prefs.learningStyles.includes('practice_questions') &&
    prefs.learningStyles.includes('books_notes') &&
    (goals.dailyStudyMinutes === 210 || goals.dailyStudyMinutes === 240) &&
    (goals.weeklyStudyMinutes === 1470 || goals.weeklyStudyMinutes === 1440) &&
    goals.primaryGoal === 'crack_exam' &&
    !goals.customGoalNote?.trim() &&
    goals.challenges.length === 0;

  return !isDefaultPrefsAndGoals;
}

const STEP_INDEX_BY_ID: Record<OnboardingStepId, number> = {
  welcome: 0,
  examinations: 1,
  education: 2,
  subjects: 3,
  availability: 4,
  preferences: 5,
  goals: 6,
  review: 7,
};

export function getMotivationalBand(
  percentage: number,
): {
  band: ProfileCompletionMotivationalBand;
  messageKey: TranslationKey;
} {
  if (percentage >= 100) {
    return {
      band: '100',
      messageKey: 'dashboard.profileCompletion.band100',
    };
  }
  if (percentage >= 75) {
    return {
      band: '75_99',
      messageKey: 'dashboard.profileCompletion.band75_99',
    };
  }
  if (percentage >= 50) {
    return {
      band: '50_74',
      messageKey: 'dashboard.profileCompletion.band50_74',
    };
  }
  if (percentage >= 25) {
    return {
      band: '25_49',
      messageKey: 'dashboard.profileCompletion.band25_49',
    };
  }
  return {
    band: '0_24',
    messageKey: 'dashboard.profileCompletion.band0_24',
  };
}

/**
 * Centralized, deterministic academic profile completion calculator (0-100%).
 *
 * Scoring breakdown (100 points total):
 * 1. Basic Identity (15 pts): Valid non-placeholder name + timezone/profile identity
 * 2. Target Examinations (20 pts): Selected target exam(s), exploring option, or independent learner path
 * 3. Education Details (15 pts): Conditional on education type (college institution+course, school board+class, aspirant, or independent)
 * 4. Academic Subjects (20 pts): At least one valid active subject
 * 5. Study Availability (15 pts): Preferred study days + daily study duration (>=30 min)
 * 6. Study Preferences & Goals (15 pts): Focus session rhythm, learning styles, and daily goal target
 */
export function calculateAcademicProfileCompletion(
  profileOrInput:
    | StudentOnboardingProfile
    | CalculateProfileCompletionInput
    | null
    | undefined,
  completedStepsArg?: readonly OnboardingStepId[],
): AcademicProfileCompletionResult {
  const input: CalculateProfileCompletionInput = isCalculateInputObject(
    profileOrInput,
  )
    ? profileOrInput
    : {
        profile: profileOrInput ?? null,
        completedSteps: completedStepsArg,
      };

  const profile = input.profile ?? null;
  const isUnsavedDraft = Boolean(input.isUnsavedDraft);
  const completedStepsSet = new Set<OnboardingStepId>(
    isUnsavedDraft ? [] : (input.completedSteps ?? []),
  );
  const authUser = input.authUser ?? null;

  // 1. Basic Identity (15 pts)
  const hasRealProfileName =
    !isUnsavedDraft &&
    Boolean(
      profile &&
        (isValidRealName(profile.displayName) ||
          isValidRealName(profile.fullName)),
    );
  const hasRealAuthName = Boolean(authUser && isValidRealName(authUser.fullName));
  const identityComplete = hasRealProfileName || hasRealAuthName;
  const identityPoints = identityComplete ? 15 : 0;

  // 2. Exam Preparation (20 pts)
  const eduType = profile?.education?.type ?? 'aspirant';
  const hasExams =
    !isUnsavedDraft &&
    Boolean(
      profile &&
        (profile.examinations.length > 0 ||
          profile.exploringExaminations ||
          (eduType === 'independent' &&
            (profile.onboardingCompleted ||
              completedStepsSet.has('examinations') ||
              completedStepsSet.has('education')))),
    );
  const examPoints = hasExams ? 20 : 0;

  // 3. Education Details (15 pts) - conditional on education.type
  let educationComplete = false;
  if (!isUnsavedDraft && profile) {
    if (eduType === 'college' || eduType === 'school') {
      educationComplete = hasCustomEducationDetails(profile);
    } else if (eduType === 'independent') {
      educationComplete =
        profile.onboardingCompleted || completedStepsSet.has('education');
    } else {
      // 'aspirant'
      educationComplete =
        profile.onboardingCompleted ||
        completedStepsSet.has('education') ||
        hasCustomEducationDetails(profile);
    }
  }
  const educationPoints = educationComplete ? 15 : 0;

  // 4. Academic Subjects (20 pts)
  const rawSubjects =
    input.subjects !== undefined
      ? input.subjects
      : !isUnsavedDraft && profile
        ? profile.subjects
        : [];
  const validSubjectsCount = rawSubjects.filter((s) => {
    if (!s || typeof s.name !== 'string' || s.name.trim().length === 0) {
      return false;
    }
    if ('isActive' in s && s.isActive === false) {
      return false;
    }
    return true;
  }).length;
  const subjectsComplete = validSubjectsCount > 0;
  const subjectsPoints = subjectsComplete ? 20 : 0;

  // 5. Study Availability (15 pts)
  const availabilityComplete =
    !isUnsavedDraft &&
    Boolean(profile && hasSavedAvailability(profile, completedStepsSet));
  const availabilityPoints = availabilityComplete ? 15 : 0;

  // 6. Study Preferences & Goals (15 pts)
  const preferencesComplete =
    !isUnsavedDraft &&
    Boolean(profile && hasSavedPreferencesAndGoals(profile, completedStepsSet));
  const preferencesPoints = preferencesComplete ? 15 : 0;

  const categories: ProfileCompletionCategoryStatus[] = [
    {
      id: 'identity',
      earnedPoints: identityPoints,
      maxPoints: 15,
      completed: identityComplete,
      stepId: 'welcome',
      actionLabelKey: 'dashboard.profileCompletion.next.identity',
      route: `${ROUTES.onboarding}?step=welcome`,
    },
    {
      id: 'examinations',
      earnedPoints: examPoints,
      maxPoints: 20,
      completed: hasExams,
      stepId: 'examinations',
      actionLabelKey: 'dashboard.profileCompletion.next.examinations',
      route: `${ROUTES.onboarding}?step=examinations`,
    },
    {
      id: 'education',
      earnedPoints: educationPoints,
      maxPoints: 15,
      completed: educationComplete,
      stepId: 'education',
      actionLabelKey: 'dashboard.profileCompletion.next.education',
      route: `${ROUTES.onboarding}?step=education`,
    },
    {
      id: 'subjects',
      earnedPoints: subjectsPoints,
      maxPoints: 20,
      completed: subjectsComplete,
      stepId: 'subjects',
      actionLabelKey: 'dashboard.profileCompletion.next.subjects',
      route: `${ROUTES.onboarding}?step=subjects`,
    },
    {
      id: 'availability',
      earnedPoints: availabilityPoints,
      maxPoints: 15,
      completed: availabilityComplete,
      stepId: 'availability',
      actionLabelKey: 'dashboard.profileCompletion.next.availability',
      route: `${ROUTES.onboarding}?step=availability`,
    },
    {
      id: 'preferences',
      earnedPoints: preferencesPoints,
      maxPoints: 15,
      completed: preferencesComplete,
      stepId: 'preferences',
      actionLabelKey: 'dashboard.profileCompletion.next.preferences',
      route: `${ROUTES.onboarding}?step=preferences`,
    },
  ];

  const totalEarned = categories.reduce((sum, c) => sum + c.earnedPoints, 0);
  const totalMax = categories.reduce((sum, c) => sum + c.maxPoints, 0);
  const percentage = Math.max(
    0,
    Math.min(100, Math.round((totalEarned / Math.max(1, totalMax)) * 100)),
  );

  const firstIncomplete = categories.find((c) => !c.completed) ?? null;
  const nextAction: NextIncompleteProfileAction | null = firstIncomplete
    ? {
        categoryId: firstIncomplete.id,
        stepId: firstIncomplete.stepId,
        stepIndex: STEP_INDEX_BY_ID[firstIncomplete.stepId] ?? 0,
        labelKey: firstIncomplete.actionLabelKey,
        route: firstIncomplete.route,
      }
    : null;

  const { band, messageKey } = getMotivationalBand(percentage);

  return {
    percent: percentage,
    percentage,
    isComplete: percentage === 100,
    motivationalBand: band,
    motivationalMessageKey: messageKey,
    categories,
    nextAction,
    nextIncompleteStepId: nextAction?.stepId ?? null,
    nextIncompleteLabelKey: nextAction?.labelKey ?? null,
  };
}

export function hasCelebratedProfileCompletion(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.localStorage.getItem(`${CELEBRATION_STORAGE_PREFIX}${userId}`) ===
      'true'
    );
  } catch {
    return false;
  }
}

export function markProfileCompletionCelebrated(userId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${CELEBRATION_STORAGE_PREFIX}${userId}`,
      'true',
    );
  } catch {
    // Ignore storage errors
  }
}

export function resetProfileCompletionCelebrationForTesting(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(CELEBRATION_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}
