import { DEMO_USER_ID } from '@/lib/constants/app';
import type { TranslationKey } from '@/i18n/types';
import type {
  CommitmentCategory,
  EducationType,
  ExamCategoryKey,
  ExamPreparationStage,
  LearningStyleKey,
  OnboardingLanguagePreference,
  OnboardingStepId,
  PrimaryGoalKey,
  StudentOnboardingProfile,
  StudyChallengeKey,
  StudyEnvironmentKey,
  StudyPeriodKey,
  SubjectColorKey,
  SubjectDifficulty,
  SubjectPriority,
} from '@/types/onboarding';

export const ONBOARDING_STEPS: readonly OnboardingStepId[] = [
  'welcome',
  'examinations',
  'education',
  'subjects',
  'availability',
  'preferences',
  'goals',
  'review',
] as const;

export interface OnboardingStepMeta {
  id: OnboardingStepId;
  stepNumber: number;
  titleKey: TranslationKey;
  shortTitleKey: TranslationKey;
  isOptional: boolean;
}

export const ONBOARDING_STEP_META: readonly OnboardingStepMeta[] = [
  {
    id: 'welcome',
    stepNumber: 1,
    titleKey: 'onboarding.step1.navTitle',
    shortTitleKey: 'onboarding.step1.shortTitle',
    isOptional: false,
  },
  {
    id: 'examinations',
    stepNumber: 2,
    titleKey: 'onboarding.step2.navTitle',
    shortTitleKey: 'onboarding.step2.shortTitle',
    isOptional: true,
  },
  {
    id: 'education',
    stepNumber: 3,
    titleKey: 'onboarding.step3.navTitle',
    shortTitleKey: 'onboarding.step3.shortTitle',
    isOptional: true,
  },
  {
    id: 'subjects',
    stepNumber: 4,
    titleKey: 'onboarding.step4.navTitle',
    shortTitleKey: 'onboarding.step4.shortTitle',
    isOptional: false,
  },
  {
    id: 'availability',
    stepNumber: 5,
    titleKey: 'onboarding.step5.navTitle',
    shortTitleKey: 'onboarding.step5.shortTitle',
    isOptional: false,
  },
  {
    id: 'preferences',
    stepNumber: 6,
    titleKey: 'onboarding.step6.navTitle',
    shortTitleKey: 'onboarding.step6.shortTitle',
    isOptional: true,
  },
  {
    id: 'goals',
    stepNumber: 7,
    titleKey: 'onboarding.step7.navTitle',
    shortTitleKey: 'onboarding.step7.shortTitle',
    isOptional: false,
  },
  {
    id: 'review',
    stepNumber: 8,
    titleKey: 'onboarding.step8.navTitle',
    shortTitleKey: 'onboarding.step8.shortTitle',
    isOptional: false,
  },
] as const;

export interface AvatarOption {
  key: string;
  labelKey: TranslationKey;
  accentClass: string;
}

export const AVATAR_OPTIONS: readonly AvatarOption[] = [
  {
    key: 'initials',
    labelKey: 'onboarding.avatar.initials',
    accentClass: 'bg-primary/20 text-primary border-primary/40',
  },
  {
    key: 'scholar',
    labelKey: 'onboarding.avatar.scholar',
    accentClass: 'bg-secondary/20 text-secondary border-secondary/40',
  },
  {
    key: 'rocket',
    labelKey: 'onboarding.avatar.rocket',
    accentClass: 'bg-success/20 text-success border-success/40',
  },
  {
    key: 'target',
    labelKey: 'onboarding.avatar.target',
    accentClass: 'bg-warning/20 text-warning border-warning/40',
  },
  {
    key: 'trophy',
    labelKey: 'onboarding.avatar.trophy',
    accentClass: 'bg-achievement/20 text-achievement border-achievement/40',
  },
  {
    key: 'spark',
    labelKey: 'onboarding.avatar.spark',
    accentClass: 'bg-accent-pink/20 text-accent-pink border-accent-pink/40',
  },
] as const;

export const COMMON_TIMEZONES: readonly string[] = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'America/New_York',
  'UTC',
] as const;

export function detectBrowserTimezone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved && typeof resolved === 'string' && resolved.trim().length > 0) {
      return resolved;
    }
  } catch {
    // Fallback below
  }
  return 'Asia/Kolkata';
}

export interface ExamCatalogItem {
  examKey: string;
  nameKey: TranslationKey;
  defaultName: string;
  category: ExamCategoryKey;
  descriptionKey: TranslationKey;
}

export const EXAM_CATEGORIES: readonly {
  key: ExamCategoryKey;
  labelKey: TranslationKey;
}[] = [
  { key: 'ssc', labelKey: 'onboarding.examCategory.ssc' },
  { key: 'banking', labelKey: 'onboarding.examCategory.banking' },
  { key: 'railway', labelKey: 'onboarding.examCategory.railway' },
  { key: 'state_govt', labelKey: 'onboarding.examCategory.stateGovt' },
  { key: 'other', labelKey: 'onboarding.examCategory.other' },
] as const;

export const EXAM_CATALOG: readonly ExamCatalogItem[] = [
  // SSC
  {
    examKey: 'ssc_cgl',
    nameKey: 'onboarding.exam.sscCgl',
    defaultName: 'SSC CGL',
    category: 'ssc',
    descriptionKey: 'onboarding.exam.sscCglDesc',
  },
  {
    examKey: 'ssc_chsl',
    nameKey: 'onboarding.exam.sscChsl',
    defaultName: 'SSC CHSL',
    category: 'ssc',
    descriptionKey: 'onboarding.exam.sscChslDesc',
  },
  {
    examKey: 'ssc_mts',
    nameKey: 'onboarding.exam.sscMts',
    defaultName: 'SSC MTS',
    category: 'ssc',
    descriptionKey: 'onboarding.exam.sscMtsDesc',
  },
  {
    examKey: 'ssc_cpo',
    nameKey: 'onboarding.exam.sscCpo',
    defaultName: 'SSC CPO',
    category: 'ssc',
    descriptionKey: 'onboarding.exam.sscCpoDesc',
  },
  {
    examKey: 'ssc_gd',
    nameKey: 'onboarding.exam.sscGd',
    defaultName: 'SSC GD',
    category: 'ssc',
    descriptionKey: 'onboarding.exam.sscGdDesc',
  },
  // Banking
  {
    examKey: 'ibps_po',
    nameKey: 'onboarding.exam.ibpsPo',
    defaultName: 'IBPS PO',
    category: 'banking',
    descriptionKey: 'onboarding.exam.ibpsPoDesc',
  },
  {
    examKey: 'ibps_clerk',
    nameKey: 'onboarding.exam.ibpsClerk',
    defaultName: 'IBPS Clerk',
    category: 'banking',
    descriptionKey: 'onboarding.exam.ibpsClerkDesc',
  },
  {
    examKey: 'sbi_po',
    nameKey: 'onboarding.exam.sbiPo',
    defaultName: 'SBI PO',
    category: 'banking',
    descriptionKey: 'onboarding.exam.sbiPoDesc',
  },
  {
    examKey: 'sbi_clerk',
    nameKey: 'onboarding.exam.sbiClerk',
    defaultName: 'SBI Clerk',
    category: 'banking',
    descriptionKey: 'onboarding.exam.sbiClerkDesc',
  },
  {
    examKey: 'rbi_exams',
    nameKey: 'onboarding.exam.rbiExams',
    defaultName: 'RBI examinations',
    category: 'banking',
    descriptionKey: 'onboarding.exam.rbiExamsDesc',
  },
  // Railway
  {
    examKey: 'rrb_ntpc',
    nameKey: 'onboarding.exam.rrbNtpc',
    defaultName: 'RRB NTPC',
    category: 'railway',
    descriptionKey: 'onboarding.exam.rrbNtpcDesc',
  },
  {
    examKey: 'rrb_group_d',
    nameKey: 'onboarding.exam.rrbGroupD',
    defaultName: 'RRB Group D',
    category: 'railway',
    descriptionKey: 'onboarding.exam.rrbGroupDDesc',
  },
  {
    examKey: 'rrb_alp',
    nameKey: 'onboarding.exam.rrbAlp',
    defaultName: 'RRB ALP',
    category: 'railway',
    descriptionKey: 'onboarding.exam.rrbAlpDesc',
  },
  // State Government
  {
    examKey: 'state_psc',
    nameKey: 'onboarding.exam.statePsc',
    defaultName: 'State PSC',
    category: 'state_govt',
    descriptionKey: 'onboarding.exam.statePscDesc',
  },
  {
    examKey: 'state_police',
    nameKey: 'onboarding.exam.statePolice',
    defaultName: 'State Police',
    category: 'state_govt',
    descriptionKey: 'onboarding.exam.statePoliceDesc',
  },
  {
    examKey: 'state_clerical',
    nameKey: 'onboarding.exam.stateClerical',
    defaultName: 'State-level clerical examinations',
    category: 'state_govt',
    descriptionKey: 'onboarding.exam.stateClericalDesc',
  },
  {
    examKey: 'state_teaching',
    nameKey: 'onboarding.exam.stateTeaching',
    defaultName: 'State-level teaching examinations',
    category: 'state_govt',
    descriptionKey: 'onboarding.exam.stateTeachingDesc',
  },
  // Other
  {
    examKey: 'upsc',
    nameKey: 'onboarding.exam.upsc',
    defaultName: 'UPSC',
    category: 'other',
    descriptionKey: 'onboarding.exam.upscDesc',
  },
  {
    examKey: 'defence',
    nameKey: 'onboarding.exam.defence',
    defaultName: 'Defence',
    category: 'other',
    descriptionKey: 'onboarding.exam.defenceDesc',
  },
  {
    examKey: 'cuet',
    nameKey: 'onboarding.exam.cuet',
    defaultName: 'CUET',
    category: 'other',
    descriptionKey: 'onboarding.exam.cuetDesc',
  },
  {
    examKey: 'teaching_exams',
    nameKey: 'onboarding.exam.teachingExams',
    defaultName: 'Teaching examinations',
    category: 'other',
    descriptionKey: 'onboarding.exam.teachingExamsDesc',
  },
  {
    examKey: 'other_govt',
    nameKey: 'onboarding.exam.otherGovt',
    defaultName: 'Other government examinations',
    category: 'other',
    descriptionKey: 'onboarding.exam.otherGovtDesc',
  },
] as const;

export const PREPARATION_STAGE_OPTIONS: readonly {
  value: ExamPreparationStage;
  labelKey: TranslationKey;
}[] = [
  { value: 'beginner', labelKey: 'onboarding.examStage.beginner' },
  { value: 'foundation', labelKey: 'onboarding.examStage.foundation' },
  { value: 'revision', labelKey: 'onboarding.examStage.revision' },
  { value: 'mock_ready', labelKey: 'onboarding.examStage.mockReady' },
] as const;

export const TARGET_YEAR_OPTIONS: readonly number[] = [2026, 2027, 2028, 2029] as const;

export const EDUCATION_OPTIONS: readonly {
  type: EducationType;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  iconKey: string;
}[] = [
  {
    type: 'college',
    titleKey: 'onboarding.step3.option.college.title',
    descriptionKey: 'onboarding.step3.option.college.desc',
    iconKey: 'graduation-cap',
  },
  {
    type: 'school',
    titleKey: 'onboarding.step3.option.school.title',
    descriptionKey: 'onboarding.step3.option.school.desc',
    iconKey: 'school',
  },
  {
    type: 'aspirant',
    titleKey: 'onboarding.step3.option.aspirant.title',
    descriptionKey: 'onboarding.step3.option.aspirant.desc',
    iconKey: 'target',
  },
  {
    type: 'independent',
    titleKey: 'onboarding.step3.option.independent.title',
    descriptionKey: 'onboarding.step3.option.independent.desc',
    iconKey: 'compass',
  },
] as const;

export const SCHOOL_BOARDS: readonly string[] = [
  'CBSE',
  'ICSE',
  'State Board',
  'Custom',
] as const;

export const SCHOOL_CLASSES: readonly string[] = [
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Other',
] as const;

export const SCHOOL_STREAMS: readonly string[] = [
  'Science (PCM)',
  'Science (PCB)',
  'Commerce',
  'Humanities / Arts',
  'General',
] as const;

export interface SubjectCatalogItem {
  subjectKey: string;
  defaultName: string;
  nameKey: TranslationKey;
  descriptionKey: TranslationKey;
  iconKey: string;
  colorKey: SubjectColorKey;
  defaultPriority: SubjectPriority;
  defaultDifficulty: SubjectDifficulty;
  defaultDailyMinutes: number;
}

export const COMPETITIVE_SUBJECT_CATALOG: readonly SubjectCatalogItem[] = [
  {
    subjectKey: 'quant',
    defaultName: 'Quantitative Aptitude',
    nameKey: 'onboarding.subject.quant',
    descriptionKey: 'onboarding.subject.quantDesc',
    iconKey: 'calculator',
    colorKey: 'sky',
    defaultPriority: 'high',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 60,
  },
  {
    subjectKey: 'reasoning',
    defaultName: 'Logical Reasoning',
    nameKey: 'onboarding.subject.reasoning',
    descriptionKey: 'onboarding.subject.reasoningDesc',
    iconKey: 'brain',
    colorKey: 'violet',
    defaultPriority: 'high',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'english',
    defaultName: 'English Language',
    nameKey: 'onboarding.subject.english',
    descriptionKey: 'onboarding.subject.englishDesc',
    iconKey: 'book-open',
    colorKey: 'mint',
    defaultPriority: 'medium',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'gk',
    defaultName: 'General Knowledge',
    nameKey: 'onboarding.subject.gk',
    descriptionKey: 'onboarding.subject.gkDesc',
    iconKey: 'globe',
    colorKey: 'amber',
    defaultPriority: 'medium',
    defaultDifficulty: 'easy',
    defaultDailyMinutes: 30,
  },
  {
    subjectKey: 'gs',
    defaultName: 'General Studies',
    nameKey: 'onboarding.subject.gs',
    descriptionKey: 'onboarding.subject.gsDesc',
    iconKey: 'landmark',
    colorKey: 'pink',
    defaultPriority: 'high',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'current_affairs',
    defaultName: 'Current Affairs',
    nameKey: 'onboarding.subject.currentAffairs',
    descriptionKey: 'onboarding.subject.currentAffairsDesc',
    iconKey: 'newspaper',
    colorKey: 'rose',
    defaultPriority: 'medium',
    defaultDifficulty: 'easy',
    defaultDailyMinutes: 30,
  },
  {
    subjectKey: 'computer',
    defaultName: 'Computer Awareness',
    nameKey: 'onboarding.subject.computer',
    descriptionKey: 'onboarding.subject.computerDesc',
    iconKey: 'laptop',
    colorKey: 'sky',
    defaultPriority: 'low',
    defaultDifficulty: 'easy',
    defaultDailyMinutes: 30,
  },
  {
    subjectKey: 'speed_maths',
    defaultName: 'Speed Maths',
    nameKey: 'onboarding.subject.speedMaths',
    descriptionKey: 'onboarding.subject.speedMathsDesc',
    iconKey: 'zap',
    colorKey: 'amber',
    defaultPriority: 'medium',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 25,
  },
] as const;

export const SUBJECT_COLORS: readonly {
  key: SubjectColorKey;
  labelKey: TranslationKey;
  swatchClass: string;
  badgeClass: string;
}[] = [
  {
    key: 'sky',
    labelKey: 'onboarding.color.sky',
    swatchClass: 'bg-primary',
    badgeClass: 'bg-primary/15 text-primary border-primary/30',
  },
  {
    key: 'mint',
    labelKey: 'onboarding.color.mint',
    swatchClass: 'bg-success',
    badgeClass: 'bg-success/15 text-success border-success/30',
  },
  {
    key: 'amber',
    labelKey: 'onboarding.color.amber',
    swatchClass: 'bg-warning',
    badgeClass: 'bg-warning/15 text-warning border-warning/30',
  },
  {
    key: 'pink',
    labelKey: 'onboarding.color.pink',
    swatchClass: 'bg-accent-pink',
    badgeClass: 'bg-accent-pink/15 text-accent-pink border-accent-pink/30',
  },
  {
    key: 'violet',
    labelKey: 'onboarding.color.violet',
    swatchClass: 'bg-secondary',
    badgeClass: 'bg-secondary/15 text-secondary border-secondary/30',
  },
  {
    key: 'rose',
    labelKey: 'onboarding.color.rose',
    swatchClass: 'bg-danger',
    badgeClass: 'bg-danger/15 text-danger border-danger/30',
  },
] as const;

export const STUDY_PERIOD_OPTIONS: readonly {
  key: StudyPeriodKey;
  labelKey: TranslationKey;
  timeHintKey: TranslationKey;
}[] = [
  {
    key: 'early_morning',
    labelKey: 'onboarding.period.earlyMorning',
    timeHintKey: 'onboarding.period.earlyMorningHint',
  },
  {
    key: 'morning',
    labelKey: 'onboarding.period.morning',
    timeHintKey: 'onboarding.period.morningHint',
  },
  {
    key: 'afternoon',
    labelKey: 'onboarding.period.afternoon',
    timeHintKey: 'onboarding.period.afternoonHint',
  },
  {
    key: 'evening',
    labelKey: 'onboarding.period.evening',
    timeHintKey: 'onboarding.period.eveningHint',
  },
  {
    key: 'night',
    labelKey: 'onboarding.period.night',
    timeHintKey: 'onboarding.period.nightHint',
  },
] as const;

export const DAILY_DURATION_PRESETS: readonly {
  id: string;
  minutes: number;
  labelKey: TranslationKey;
}[] = [
  { id: 'under_2', minutes: 90, labelKey: 'onboarding.duration.under2h' },
  { id: '2_to_4', minutes: 180, labelKey: 'onboarding.duration.2to4h' },
  { id: '4_to_6', minutes: 300, labelKey: 'onboarding.duration.4to6h' },
  { id: '6_to_8', minutes: 420, labelKey: 'onboarding.duration.6to8h' },
  { id: 'over_8', minutes: 540, labelKey: 'onboarding.duration.over8h' },
] as const;

export const WEEKDAYS: readonly {
  day: number;
  shortKey: TranslationKey;
  fullKey: TranslationKey;
}[] = [
  { day: 1, shortKey: 'onboarding.day.monShort', fullKey: 'onboarding.day.monday' },
  { day: 2, shortKey: 'onboarding.day.tueShort', fullKey: 'onboarding.day.tuesday' },
  { day: 3, shortKey: 'onboarding.day.wedShort', fullKey: 'onboarding.day.wednesday' },
  { day: 4, shortKey: 'onboarding.day.thuShort', fullKey: 'onboarding.day.thursday' },
  { day: 5, shortKey: 'onboarding.day.friShort', fullKey: 'onboarding.day.friday' },
  { day: 6, shortKey: 'onboarding.day.satShort', fullKey: 'onboarding.day.saturday' },
  { day: 7, shortKey: 'onboarding.day.sunShort', fullKey: 'onboarding.day.sunday' },
] as const;

export const COMMITMENT_CATEGORY_OPTIONS: readonly {
  value: CommitmentCategory;
  labelKey: TranslationKey;
}[] = [
  { value: 'college_hours', labelKey: 'onboarding.commitment.collegeHours' },
  { value: 'coaching', labelKey: 'onboarding.commitment.coaching' },
  { value: 'work', labelKey: 'onboarding.commitment.work' },
  { value: 'travel', labelKey: 'onboarding.commitment.travel' },
  { value: 'household', labelKey: 'onboarding.commitment.household' },
  { value: 'other', labelKey: 'onboarding.commitment.other' },
] as const;

export const SESSION_DURATION_PRESETS: readonly number[] = [25, 30, 45, 50, 60] as const;

export const BREAK_DURATION_PRESETS: readonly number[] = [5, 10, 15] as const;

export const LEARNING_STYLE_OPTIONS: readonly {
  key: LearningStyleKey;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
}[] = [
  {
    key: 'video_lectures',
    labelKey: 'onboarding.learningStyle.video',
    descriptionKey: 'onboarding.learningStyle.videoDesc',
  },
  {
    key: 'books_notes',
    labelKey: 'onboarding.learningStyle.books',
    descriptionKey: 'onboarding.learningStyle.booksDesc',
  },
  {
    key: 'practice_questions',
    labelKey: 'onboarding.learningStyle.practice',
    descriptionKey: 'onboarding.learningStyle.practiceDesc',
  },
  {
    key: 'revision_flashcards',
    labelKey: 'onboarding.learningStyle.revision',
    descriptionKey: 'onboarding.learningStyle.revisionDesc',
  },
  {
    key: 'mock_tests',
    labelKey: 'onboarding.learningStyle.mockTests',
    descriptionKey: 'onboarding.learningStyle.mockTestsDesc',
  },
  {
    key: 'combination',
    labelKey: 'onboarding.learningStyle.combination',
    descriptionKey: 'onboarding.learningStyle.combinationDesc',
  },
] as const;

export const STUDY_ENVIRONMENT_OPTIONS: readonly {
  key: StudyEnvironmentKey;
  labelKey: TranslationKey;
}[] = [
  { key: 'quiet', labelKey: 'onboarding.environment.quiet' },
  { key: 'music', labelKey: 'onboarding.environment.music' },
  { key: 'group', labelKey: 'onboarding.environment.group' },
  { key: 'no_preference', labelKey: 'onboarding.environment.noPreference' },
] as const;

export const LANGUAGE_PREFERENCE_OPTIONS: readonly {
  key: OnboardingLanguagePreference;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
}[] = [
  {
    key: 'en',
    labelKey: 'onboarding.lang.english',
    descriptionKey: 'onboarding.lang.englishDesc',
  },
  {
    key: 'hi',
    labelKey: 'onboarding.lang.hindi',
    descriptionKey: 'onboarding.lang.hindiDesc',
  },
  {
    key: 'hinglish',
    labelKey: 'onboarding.lang.hinglish',
    descriptionKey: 'onboarding.lang.hinglishDesc',
  },
] as const;

export const PRIMARY_GOAL_OPTIONS: readonly {
  key: PrimaryGoalKey;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
}[] = [
  {
    key: 'crack_exam',
    labelKey: 'onboarding.goal.crackExam',
    descriptionKey: 'onboarding.goal.crackExamDesc',
  },
  {
    key: 'improve_academics',
    labelKey: 'onboarding.goal.improveAcademics',
    descriptionKey: 'onboarding.goal.improveAcademicsDesc',
  },
  {
    key: 'balance_both',
    labelKey: 'onboarding.goal.balanceBoth',
    descriptionKey: 'onboarding.goal.balanceBothDesc',
  },
  {
    key: 'build_habits',
    labelKey: 'onboarding.goal.buildHabits',
    descriptionKey: 'onboarding.goal.buildHabitsDesc',
  },
  {
    key: 'speed_accuracy',
    labelKey: 'onboarding.goal.speedAccuracy',
    descriptionKey: 'onboarding.goal.speedAccuracyDesc',
  },
  {
    key: 'other',
    labelKey: 'onboarding.goal.other',
    descriptionKey: 'onboarding.goal.otherDesc',
  },
] as const;

export const STUDY_CHALLENGE_OPTIONS: readonly {
  key: StudyChallengeKey;
  labelKey: TranslationKey;
}[] = [
  { key: 'consistency', labelKey: 'onboarding.challenge.consistency' },
  { key: 'time_management', labelKey: 'onboarding.challenge.timeManagement' },
  { key: 'understanding', labelKey: 'onboarding.challenge.understanding' },
  { key: 'procrastination', labelKey: 'onboarding.challenge.procrastination' },
  { key: 'forgetting', labelKey: 'onboarding.challenge.forgetting' },
  { key: 'motivation', labelKey: 'onboarding.challenge.motivation' },
  { key: 'too_many_subjects', labelKey: 'onboarding.challenge.tooManySubjects' },
  { key: 'balancing', labelKey: 'onboarding.challenge.balancing' },
] as const;

export function createDefaultOnboardingProfile(
  userId: string = DEMO_USER_ID,
): StudentOnboardingProfile {
  const now = new Date().toISOString();
  return {
    id: userId,
    userId,
    source: 'user',
    fullName: '',
    displayName: '',
    avatarKey: 'initials',
    preferredLanguage: 'en',
    timezone: detectBrowserTimezone(),
    exploringExaminations: false,
    examinations: [],
    education: {
      type: 'aspirant',
      institutionName: '',
      course: '',
      branch: '',
      semester: '',
      academicSubjects: [],
      className: '',
      board: '',
      customBoard: '',
      stream: '',
      attendsCoaching: false,
      coachingSchedule: [],
    },
    subjects: [],
    availability: {
      wakeUpTime: '06:30',
      sleepTime: '23:00',
      preferredPeriods: ['morning', 'evening'],
      dailyAvailableMinutes: 240,
      availableDays: [1, 2, 3, 4, 5, 6, 7],
      fixedCommitments: [],
    },
    preferences: {
      sessionDurationMinutes: 45,
      breakDurationMinutes: 10,
      learningStyles: ['practice_questions', 'books_notes'],
      studyEnvironment: 'quiet',
    },
    goals: {
      dailyStudyMinutes: 240,
      weeklyStudyMinutes: 1440,
      primaryGoal: 'crack_exam',
      customGoalNote: '',
      challenges: [],
    },
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };
}
