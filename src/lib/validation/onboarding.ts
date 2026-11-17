import { z } from 'zod';
import type {
  OnboardingDraftRecord,
  StudentOnboardingProfile,
  StudentSubject,
} from '@/types/onboarding';

export const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTimeFormat(value: string): boolean {
  return TIME_24H_REGEX.test(value);
}

export function parseTimeToMinutes(value: string): number | null {
  if (!isValidTimeFormat(value)) {
    return null;
  }
  const [hoursStr, minutesStr] = value.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  return hours * 60 + minutes;
}

export function evaluateTimeRange(
  startTime: string,
  endTime: string,
): {
  valid: boolean;
  crossesMidnight: boolean;
  durationMinutes: number;
  errorKey?: string;
} {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start === null || end === null) {
    return {
      valid: false,
      crossesMidnight: false,
      durationMinutes: 0,
      errorKey: 'onboarding.validation.timeFormatInvalid',
    };
  }
  if (start === end) {
    return {
      valid: false,
      crossesMidnight: false,
      durationMinutes: 0,
      errorKey: 'onboarding.validation.timeRangeIdentical',
    };
  }
  const crossesMidnight = end < start;
  const durationMinutes = crossesMidnight ? 1440 - start + end : end - start;
  if (durationMinutes < 15) {
    return {
      valid: false,
      crossesMidnight,
      durationMinutes,
      errorKey: 'onboarding.validation.timeRangeTooShort',
    };
  }
  if (durationMinutes > 960) {
    return {
      valid: false,
      crossesMidnight,
      durationMinutes,
      errorKey: 'onboarding.validation.timeRangeTooLong',
    };
  }
  return {
    valid: true,
    crossesMidnight,
    durationMinutes,
  };
}

export function hasDuplicateSubjectName(
  subjects: Pick<StudentSubject, 'id' | 'name'>[],
  candidateName: string,
  ignoreId?: string,
): boolean {
  const normalized = candidateName.trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  return subjects.some(
    (subject) =>
      subject.id !== ignoreId && subject.name.trim().toLowerCase() === normalized,
  );
}

export const onboardingLanguageSchema = z.enum(['en', 'hi', 'hinglish']);

export const onboardingStepIdSchema = z.enum([
  'welcome',
  'examinations',
  'education',
  'subjects',
  'availability',
  'preferences',
  'goals',
  'review',
]);

export const examCategorySchema = z.enum([
  'ssc',
  'banking',
  'railway',
  'upsc_psc',
  'defence_police',
  'teaching',
  'state_govt',
  'other',
]);

export const examPreparationStageSchema = z.enum([
  'beginner',
  'foundation',
  'revision',
  'mock_ready',
]);

export const examSelectionSchema = z.object({
  id: z.string().min(1),
  examKey: z.string().min(1),
  name: z.string().trim().min(1, 'onboarding.validation.examNameRequired').max(80),
  category: examCategorySchema,
  isCustom: z.boolean().optional(),
  targetYear: z.number().int().min(2025).max(2035).optional(),
  expectedMonth: z.number().int().min(1).max(12).optional(),
  preparationStage: examPreparationStageSchema.optional(),
});

export const commitmentCategorySchema = z.enum([
  'college_hours',
  'coaching',
  'work',
  'travel',
  'household',
  'other',
]);

export const commitmentSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1, 'onboarding.validation.commitmentTitleRequired').max(80),
    category: commitmentCategorySchema,
    startTime: z.string().regex(TIME_24H_REGEX, 'onboarding.validation.timeFormatInvalid'),
    endTime: z.string().regex(TIME_24H_REGEX, 'onboarding.validation.timeFormatInvalid'),
    days: z.array(z.number().int().min(1).max(7)).min(1, 'onboarding.validation.daysRequired'),
    crossesMidnight: z.boolean(),
  })
  .superRefine((item, ctx) => {
    const check = evaluateTimeRange(item.startTime, item.endTime);
    if (!check.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: check.errorKey ?? 'onboarding.validation.timeRangeInvalid',
      });
    }
  });

export const educationTypeSchema = z.enum([
  'college',
  'school',
  'aspirant',
  'independent',
]);

export const educationStageSchema = z.enum([
  'school',
  'college',
  'graduate',
  'working_professional',
  'other',
]);

export const studentEducationSchema = z.object({
  type: educationTypeSchema,
  educationStage: educationStageSchema.optional(),
  institutionName: z.string().max(120).optional(),
  course: z.string().max(80).optional(),
  branch: z.string().max(80).optional(),
  semester: z.string().max(40).optional(),
  academicSubjects: z.array(z.string().trim().min(1).max(60)),
  className: z.string().max(40).optional(),
  board: z.string().max(60).optional(),
  customBoard: z.string().max(60).optional(),
  stream: z.string().max(60).optional(),
  attendsCoaching: z.boolean().optional(),
  coachingSchedule: z.array(commitmentSchema),
});

export const subjectCategorySchema = z.enum([
  'competitive',
  'college',
  'school',
  'personal',
  'custom',
]);
export const subjectPrioritySchema = z.enum(['high', 'medium', 'low']);
export const subjectDifficultySchema = z.enum(['easy', 'medium', 'hard']);
export const subjectColorSchema = z.enum(['sky', 'mint', 'amber', 'pink', 'violet', 'rose']);

export const studentSubjectSchema = z.object({
  id: z.string().min(1),
  subjectKey: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1, 'onboarding.validation.subjectNameRequired')
    .max(80, 'onboarding.validation.subjectNameMax'),
  description: z.string().max(240).optional(),
  category: subjectCategorySchema,
  iconKey: z.string().min(1),
  colorKey: subjectColorSchema,
  priority: subjectPrioritySchema,
  difficulty: subjectDifficultySchema,
  dailyTargetMinutes: z.number().int().min(5).max(720).optional(),
  targetCompletionDate: z.string().optional(),
  isActive: z.boolean().optional(),
  examIds: z.array(z.string()),
  isCustom: z.boolean(),
});

export const studyPeriodSchema = z.enum([
  'early_morning',
  'morning',
  'afternoon',
  'evening',
  'night',
]);

export const studentAvailabilitySchema = z
  .object({
    wakeUpTime: z
      .string()
      .optional()
      .refine((v) => !v || isValidTimeFormat(v), 'onboarding.validation.timeFormatInvalid'),
    sleepTime: z
      .string()
      .optional()
      .refine((v) => !v || isValidTimeFormat(v), 'onboarding.validation.timeFormatInvalid'),
    preferredPeriods: z.array(studyPeriodSchema),
    dailyAvailableMinutes: z
      .number()
      .int()
      .min(30, 'onboarding.validation.dailyMinutesMin')
      .max(960, 'onboarding.validation.dailyMinutesMax'),
    dailyAvailableMinMinutes: z.number().int().min(15).max(960).optional(),
    dailyAvailableMaxMinutes: z.number().int().min(15).max(960).optional(),
    availableDays: z
      .array(z.number().int().min(1).max(7))
      .min(1, 'onboarding.validation.daysRequired'),
    fixedCommitments: z.array(commitmentSchema),
  })
  .superRefine((data, ctx) => {
    if (data.wakeUpTime && data.sleepTime && data.wakeUpTime === data.sleepTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sleepTime'],
        message: 'onboarding.validation.wakeSleepIdentical',
      });
    }
  });

export const learningStyleSchema = z.enum([
  'video_lectures',
  'books_notes',
  'practice_questions',
  'revision_flashcards',
  'mock_tests',
  'combination',
]);

export const studyEnvironmentSchema = z.enum([
  'quiet',
  'music',
  'group',
  'no_preference',
]);

export const studentPreferencesSchema = z.object({
  sessionDurationMinutes: z
    .number()
    .int()
    .min(10, 'onboarding.validation.sessionDurationRange')
    .max(180, 'onboarding.validation.sessionDurationRange'),
  breakDurationMinutes: z
    .number()
    .int()
    .min(1, 'onboarding.validation.breakDurationRange')
    .max(60, 'onboarding.validation.breakDurationRange'),
  learningStyles: z.array(learningStyleSchema),
  studyEnvironment: studyEnvironmentSchema.optional(),
});

export const primaryGoalSchema = z.enum([
  'crack_exam',
  'improve_academics',
  'balance_both',
  'build_habits',
  'speed_accuracy',
  'other',
]);

export const studyChallengeSchema = z.enum([
  'consistency',
  'time_management',
  'understanding',
  'procrastination',
  'forgetting',
  'motivation',
  'too_many_subjects',
  'balancing',
]);

export const studentGoalsSchema = z.object({
  dailyStudyMinutes: z
    .number()
    .int()
    .min(15, 'onboarding.validation.dailyGoalRange')
    .max(960, 'onboarding.validation.dailyGoalRange'),
  weeklyStudyMinutes: z
    .number()
    .int()
    .min(15, 'onboarding.validation.weeklyGoalRange')
    .max(6720, 'onboarding.validation.weeklyGoalRange'),
  primaryGoal: primaryGoalSchema,
  customGoalNote: z.string().max(120).optional(),
  challenges: z.array(studyChallengeSchema),
});

export const step1WelcomeSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'onboarding.validation.fullNameRequired')
    .min(2, 'onboarding.validation.fullNameMin')
    .max(80, 'onboarding.validation.fullNameMax'),
  displayName: z
    .string()
    .trim()
    .min(1, 'onboarding.validation.displayNameRequired')
    .min(2, 'onboarding.validation.displayNameMin')
    .max(40, 'onboarding.validation.displayNameMax'),
  avatarKey: z.string().min(1),
  preferredLanguage: onboardingLanguageSchema,
  timezone: z.string().min(1),
});

export type Step1WelcomeValues = z.infer<typeof step1WelcomeSchema>;

export const studentOnboardingProfileSchema: z.ZodType<StudentOnboardingProfile> = z
  .object({
    id: z.string().min(1),
    userId: z.string().min(1),
    source: z.enum(['demo', 'user']),
    fullName: z.string().trim().min(2, 'onboarding.validation.fullNameMin').max(80),
    displayName: z.string().trim().min(2, 'onboarding.validation.displayNameMin').max(40),
    avatarKey: z.string().min(1),
    preferredLanguage: onboardingLanguageSchema,
    timezone: z.string().min(1),
    exploringExaminations: z.boolean(),
    examinations: z.array(examSelectionSchema),
    education: studentEducationSchema,
    subjects: z.array(studentSubjectSchema),
    availability: studentAvailabilitySchema,
    preferences: studentPreferencesSchema,
    goals: studentGoalsSchema,
    onboardingCompleted: z.boolean(),
    onboardingCompletedAt: z.string().optional(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .superRefine((profile, ctx) => {
    const seen = new Set<string>();
    for (let i = 0; i < profile.subjects.length; i += 1) {
      const normalized = profile.subjects[i].name.trim().toLowerCase();
      if (seen.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['subjects', i, 'name'],
          message: 'onboarding.validation.subjectDuplicate',
        });
      }
      seen.add(normalized);
    }
  });

export const onboardingDraftProfileSchema: z.ZodType<StudentOnboardingProfile> = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  source: z.enum(['demo', 'user']),
  fullName: z.string(),
  displayName: z.string(),
  avatarKey: z.string().min(1),
  preferredLanguage: onboardingLanguageSchema,
  timezone: z.string().min(1),
  exploringExaminations: z.boolean(),
  examinations: z.array(examSelectionSchema),
  education: studentEducationSchema,
  subjects: z.array(studentSubjectSchema),
  availability: studentAvailabilitySchema,
  preferences: studentPreferencesSchema,
  goals: studentGoalsSchema,
  onboardingCompleted: z.boolean(),
  onboardingCompletedAt: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const onboardingDraftRecordSchema: z.ZodType<OnboardingDraftRecord> = z.object({
  userId: z.string().min(1),
  currentStepIndex: z.number().int().min(0).max(7),
  completedSteps: z.array(onboardingStepIdSchema),
  profile: onboardingDraftProfileSchema,
  updatedAt: z.string().min(1),
});
