import { DEMO_USER_ID } from '@/lib/constants/app';
import type { TranslationKey } from '@/i18n/types';
import type {
  CommitmentCategory,
  EducationStageKey,
  EducationType,
  ExamCategoryKey,
  ExamPreparationStage,
  ExamSelection,
  LearningStyleKey,
  OnboardingLanguagePreference,
  OnboardingStepId,
  PrimaryGoalKey,
  StudentOnboardingProfile,
  StudentSubject,
  StudyChallengeKey,
  StudyEnvironmentKey,
  StudyPeriodKey,
  SubjectColorKey,
  SubjectDifficulty,
  SubjectPriority,
} from '@/types/onboarding';

export const ONBOARDING_STEPS: readonly OnboardingStepId[] = [
  'education',
  'examinations',
  'availability',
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
    id: 'education',
    stepNumber: 1,
    titleKey: 'onboarding.step3.navTitle',
    shortTitleKey: 'onboarding.step3.shortTitle',
    isOptional: false,
  },
  {
    id: 'examinations',
    stepNumber: 2,
    titleKey: 'onboarding.step2.navTitle',
    shortTitleKey: 'onboarding.step2.shortTitle',
    isOptional: false,
  },
  {
    id: 'availability',
    stepNumber: 3,
    titleKey: 'onboarding.step5.navTitle',
    shortTitleKey: 'onboarding.step5.shortTitle',
    isOptional: false,
  },
  {
    id: 'review',
    stepNumber: 4,
    titleKey: 'onboarding.step8.navTitle',
    shortTitleKey: 'onboarding.step8.shortTitle',
    isOptional: false,
  },
] as const;

const LEGACY_STEP_ID_TO_INDEX: Record<OnboardingStepId, number> = {
  welcome: 0,
  education: 0,
  examinations: 1,
  subjects: 1,
  goals: 1,
  availability: 2,
  preferences: 2,
  review: 3,
};

export function resolveOnboardingStepIndex(
  stepParamOrIndex: string | number | null | undefined,
): number {
  if (typeof stepParamOrIndex === 'number' && Number.isFinite(stepParamOrIndex)) {
    return Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, Math.trunc(stepParamOrIndex)));
  }
  if (typeof stepParamOrIndex === 'string') {
    const trimmed = stepParamOrIndex.trim().toLowerCase();
    if (trimmed in LEGACY_STEP_ID_TO_INDEX) {
      return LEGACY_STEP_ID_TO_INDEX[trimmed as OnboardingStepId];
    }
    const asNumber = Number(trimmed);
    if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= ONBOARDING_STEPS.length) {
      return asNumber - 1;
    }
  }
  return 0;
}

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
  { key: 'upsc_psc', labelKey: 'onboarding.examCategory.upscPsc' },
  { key: 'defence_police', labelKey: 'onboarding.examCategory.defencePolice' },
  { key: 'teaching', labelKey: 'onboarding.examCategory.teaching' },
  { key: 'cuet', labelKey: 'onboarding.examCategory.cuet' },
  { key: 'other', labelKey: 'onboarding.examCategory.other' },
] as const;

export const EXAM_CATALOG: readonly ExamCatalogItem[] = [
  // 1. SSC Examinations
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
  {
    examKey: 'ssc_steno',
    nameKey: 'onboarding.exam.sscSteno',
    defaultName: 'SSC Stenographer',
    category: 'ssc',
    descriptionKey: 'onboarding.exam.sscStenoDesc',
  },
  {
    examKey: 'ssc_other',
    nameKey: 'onboarding.exam.sscOther',
    defaultName: 'Other SSC examinations',
    category: 'ssc',
    descriptionKey: 'onboarding.exam.sscOtherDesc',
  },

  // 2. Banking Examinations
  {
    examKey: 'ibps_po',
    nameKey: 'onboarding.exam.ibpsPo',
    defaultName: 'IBPS PO',
    category: 'banking',
    descriptionKey: 'onboarding.exam.ibpsPoDesc',
  },
  {
    examKey: 'ibps_so',
    nameKey: 'onboarding.exam.ibpsSo',
    defaultName: 'IBPS SO',
    category: 'banking',
    descriptionKey: 'onboarding.exam.ibpsSoDesc',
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
    examKey: 'rbi_grade_b',
    nameKey: 'onboarding.exam.rbiGradeB',
    defaultName: 'RBI Grade B',
    category: 'banking',
    descriptionKey: 'onboarding.exam.rbiGradeBDesc',
  },
  {
    examKey: 'rbi_assistant',
    nameKey: 'onboarding.exam.rbiAssistant',
    defaultName: 'RBI Assistant',
    category: 'banking',
    descriptionKey: 'onboarding.exam.rbiAssistantDesc',
  },
  {
    examKey: 'banking_other',
    nameKey: 'onboarding.exam.bankingOther',
    defaultName: 'Other Banking examinations',
    category: 'banking',
    descriptionKey: 'onboarding.exam.bankingOtherDesc',
  },

  // 3. Railway Examinations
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
  {
    examKey: 'rrb_je',
    nameKey: 'onboarding.exam.rrbJe',
    defaultName: 'RRB JE',
    category: 'railway',
    descriptionKey: 'onboarding.exam.rrbJeDesc',
  },
  {
    examKey: 'railway_other',
    nameKey: 'onboarding.exam.railwayOther',
    defaultName: 'Other Railway examinations',
    category: 'railway',
    descriptionKey: 'onboarding.exam.railwayOtherDesc',
  },

  // 4. UPSC & State PSC Examinations
  {
    examKey: 'upsc',
    nameKey: 'onboarding.exam.upsc',
    defaultName: 'UPSC Civil Services',
    category: 'upsc_psc',
    descriptionKey: 'onboarding.exam.upscDesc',
  },
  {
    examKey: 'state_pcs',
    nameKey: 'onboarding.exam.statePcs',
    defaultName: 'State PCS',
    category: 'upsc_psc',
    descriptionKey: 'onboarding.exam.statePcsDesc',
  },
  {
    examKey: 'state_psc',
    nameKey: 'onboarding.exam.statePsc',
    defaultName: 'State PSC examinations',
    category: 'upsc_psc',
    descriptionKey: 'onboarding.exam.statePscDesc',
  },
  {
    examKey: 'civil_other',
    nameKey: 'onboarding.exam.civilOther',
    defaultName: 'Other supported public-service examinations',
    category: 'upsc_psc',
    descriptionKey: 'onboarding.exam.civilOtherDesc',
  },

  // 5. Defence & Police Examinations
  {
    examKey: 'cds',
    nameKey: 'onboarding.exam.cds',
    defaultName: 'CDS',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.cdsDesc',
  },
  {
    examKey: 'nda',
    nameKey: 'onboarding.exam.nda',
    defaultName: 'NDA',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.ndaDesc',
  },
  {
    examKey: 'capf',
    nameKey: 'onboarding.exam.capf',
    defaultName: 'CAPF',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.capfDesc',
  },
  {
    examKey: 'afcat',
    nameKey: 'onboarding.exam.afcat',
    defaultName: 'AFCAT',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.afcatDesc',
  },
  {
    examKey: 'agniveer',
    nameKey: 'onboarding.exam.agniveer',
    defaultName: 'Agniveer examinations',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.agniveerDesc',
  },
  {
    examKey: 'state_police_si',
    nameKey: 'onboarding.exam.statePoliceSi',
    defaultName: 'State Police SI',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.statePoliceSiDesc',
  },
  {
    examKey: 'state_police_constable',
    nameKey: 'onboarding.exam.statePoliceConstable',
    defaultName: 'State Police Constable',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.statePoliceConstableDesc',
  },
  {
    examKey: 'defence_other',
    nameKey: 'onboarding.exam.defenceOther',
    defaultName: 'Other supported Defence and Police examinations',
    category: 'defence_police',
    descriptionKey: 'onboarding.exam.defenceOtherDesc',
  },

  // 6. Teaching Examinations
  {
    examKey: 'ctet',
    nameKey: 'onboarding.exam.ctet',
    defaultName: 'CTET',
    category: 'teaching',
    descriptionKey: 'onboarding.exam.ctetDesc',
  },
  {
    examKey: 'state_tet',
    nameKey: 'onboarding.exam.stateTet',
    defaultName: 'State TET examinations',
    category: 'teaching',
    descriptionKey: 'onboarding.exam.stateTetDesc',
  },
  {
    examKey: 'ugc_net',
    nameKey: 'onboarding.exam.ugcNet',
    defaultName: 'UGC NET',
    category: 'teaching',
    descriptionKey: 'onboarding.exam.ugcNetDesc',
  },
  {
    examKey: 'teaching_other',
    nameKey: 'onboarding.exam.teachingOther',
    defaultName: 'Other supported teaching examinations',
    category: 'teaching',
    descriptionKey: 'onboarding.exam.teachingOtherDesc',
  },

  // 7. CUET Examinations
  {
    examKey: 'cuet_ug',
    nameKey: 'onboarding.exam.cuetUg',
    defaultName: 'CUET UG',
    category: 'cuet',
    descriptionKey: 'onboarding.exam.cuetUgDesc',
  },
  {
    examKey: 'cuet_pg',
    nameKey: 'onboarding.exam.cuetPg',
    defaultName: 'CUET PG',
    category: 'cuet',
    descriptionKey: 'onboarding.exam.cuetPgDesc',
  },
  {
    examKey: 'cuet_other',
    nameKey: 'onboarding.exam.cuetOther',
    defaultName: 'Other CUET-supported preparation categories',
    category: 'cuet',
    descriptionKey: 'onboarding.exam.cuetOtherDesc',
  },

  // 8. Other Entrance Examinations
  {
    examKey: 'university_entrance',
    nameKey: 'onboarding.exam.universityEntrance',
    defaultName: 'University entrance examinations',
    category: 'other',
    descriptionKey: 'onboarding.exam.universityEntranceDesc',
  },
  {
    examKey: 'pg_entrance',
    nameKey: 'onboarding.exam.pgEntrance',
    defaultName: 'Postgraduate entrance examinations',
    category: 'other',
    descriptionKey: 'onboarding.exam.pgEntranceDesc',
  },
  {
    examKey: 'national_entrance',
    nameKey: 'onboarding.exam.nationalEntrance',
    defaultName: 'National-level entrance examinations',
    category: 'other',
    descriptionKey: 'onboarding.exam.nationalEntranceDesc',
  },
  {
    examKey: 'entrance_other',
    nameKey: 'onboarding.exam.entranceOther',
    defaultName: 'Other supported entrance examination categories',
    category: 'other',
    descriptionKey: 'onboarding.exam.entranceOtherDesc',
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

export interface EducationStageOption {
  stage: EducationStageKey;
  mappedType: EducationType;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  iconKey: string;
}

export const EDUCATION_STAGE_OPTIONS: readonly EducationStageOption[] = [
  {
    stage: 'school',
    mappedType: 'school',
    titleKey: 'onboarding.step3.option.school.title',
    descriptionKey: 'onboarding.step3.option.school.desc',
    iconKey: 'school',
  },
  {
    stage: 'college',
    mappedType: 'college',
    titleKey: 'onboarding.step3.option.college.title',
    descriptionKey: 'onboarding.step3.option.college.desc',
    iconKey: 'graduation-cap',
  },
  {
    stage: 'graduate',
    mappedType: 'aspirant',
    titleKey: 'onboarding.step3.option.graduate.title',
    descriptionKey: 'onboarding.step3.option.graduate.desc',
    iconKey: 'target',
  },
  {
    stage: 'working_professional',
    mappedType: 'aspirant',
    titleKey: 'onboarding.step3.option.working.title',
    descriptionKey: 'onboarding.step3.option.working.desc',
    iconKey: 'briefcase',
  },
  {
    stage: 'other',
    mappedType: 'independent',
    titleKey: 'onboarding.step3.option.other.title',
    descriptionKey: 'onboarding.step3.option.other.desc',
    iconKey: 'compass',
  },
] as const;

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

export const COLLEGE_YEAR_PRESETS: readonly string[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  'Final Year',
  'Postgraduate / Masters',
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

/**
 * Standardized 7 Core Built-In Subjects for ZUSTUDY / EligibleIQ:
 * 1. Quantitative Aptitude
 * 2. Verbal Reasoning
 * 3. Speed Maths
 * 4. General Awareness
 * 5. Computer Knowledge
 * 6. Professional Knowledge
 * 7. English
 */
export const COMPETITIVE_SUBJECT_CATALOG: readonly SubjectCatalogItem[] = [
  {
    subjectKey: 'quantitative_aptitude',
    defaultName: 'Quantitative Aptitude',
    nameKey: 'onboarding.subject.quant',
    descriptionKey: 'onboarding.subject.quantDesc',
    iconKey: 'calculator',
    colorKey: 'sky',
    defaultPriority: 'high',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'verbal_reasoning',
    defaultName: 'Verbal Reasoning',
    nameKey: 'onboarding.subject.reasoning',
    descriptionKey: 'onboarding.subject.reasoningDesc',
    iconKey: 'brain',
    colorKey: 'violet',
    defaultPriority: 'high',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 45,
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
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'general_awareness',
    defaultName: 'General Awareness',
    nameKey: 'onboarding.subject.gk',
    descriptionKey: 'onboarding.subject.gkDesc',
    iconKey: 'globe',
    colorKey: 'mint',
    defaultPriority: 'medium',
    defaultDifficulty: 'easy',
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'computer_knowledge',
    defaultName: 'Computer Knowledge',
    nameKey: 'onboarding.subject.computer',
    descriptionKey: 'onboarding.subject.computerDesc',
    iconKey: 'laptop',
    colorKey: 'sky',
    defaultPriority: 'low',
    defaultDifficulty: 'easy',
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'professional_knowledge',
    defaultName: 'Professional Knowledge',
    nameKey: 'onboarding.subject.gs',
    descriptionKey: 'onboarding.subject.gsDesc',
    iconKey: 'briefcase',
    colorKey: 'pink',
    defaultPriority: 'medium',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 45,
  },
  {
    subjectKey: 'english',
    defaultName: 'English',
    nameKey: 'onboarding.subject.english',
    descriptionKey: 'onboarding.subject.englishDesc',
    iconKey: 'book-open',
    colorKey: 'rose',
    defaultPriority: 'medium',
    defaultDifficulty: 'medium',
    defaultDailyMinutes: 45,
  },
] as const;

export const SUBJECT_COLORS: readonly {
  key: SubjectColorKey;
  labelKey: TranslationKey;
  swatchClass: string;
  badgeClass: string;
  hex: string;
}[] = [
  {
    key: 'sky',
    labelKey: 'onboarding.color.sky',
    swatchClass: 'bg-primary',
    badgeClass: 'bg-primary/15 text-primary border-primary/30',
    hex: '#0ea5e9',
  },
  {
    key: 'mint',
    labelKey: 'onboarding.color.mint',
    swatchClass: 'bg-success',
    badgeClass: 'bg-success/15 text-success border-success/30',
    hex: '#10b981',
  },
  {
    key: 'amber',
    labelKey: 'onboarding.color.amber',
    swatchClass: 'bg-warning',
    badgeClass: 'bg-warning/15 text-warning border-warning/30',
    hex: '#f59e0b',
  },
  {
    key: 'pink',
    labelKey: 'onboarding.color.pink',
    swatchClass: 'bg-accent-pink',
    badgeClass: 'bg-accent-pink/15 text-accent-pink border-accent-pink/30',
    hex: '#ec4899',
  },
  {
    key: 'violet',
    labelKey: 'onboarding.color.violet',
    swatchClass: 'bg-secondary',
    badgeClass: 'bg-secondary/15 text-secondary border-secondary/30',
    hex: '#8b5cf6',
  },
  {
    key: 'rose',
    labelKey: 'onboarding.color.rose',
    swatchClass: 'bg-danger',
    badgeClass: 'bg-danger/15 text-danger border-danger/30',
    hex: '#f43f5e',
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
  minMinutes: number;
  maxMinutes: number;
  minutes: number;
  targetHoursLabel: string;
  labelKey: TranslationKey;
  descKey: TranslationKey;
}[] = [
  {
    id: '1_to_2',
    minMinutes: 60,
    maxMinutes: 120,
    minutes: 90,
    targetHoursLabel: '1.5h / day',
    labelKey: 'onboarding.duration.1to2h',
    descKey: 'onboarding.duration.1to2hDesc',
  },
  {
    id: '3_to_4',
    minMinutes: 180,
    maxMinutes: 240,
    minutes: 210,
    targetHoursLabel: '3.5h / day',
    labelKey: 'onboarding.duration.3to4h',
    descKey: 'onboarding.duration.3to4hDesc',
  },
  {
    id: '5_to_6',
    minMinutes: 300,
    maxMinutes: 360,
    minutes: 330,
    targetHoursLabel: '5.5h / day',
    labelKey: 'onboarding.duration.5to6h',
    descKey: 'onboarding.duration.5to6hDesc',
  },
  {
    id: '7_to_8',
    minMinutes: 420,
    maxMinutes: 480,
    minutes: 450,
    targetHoursLabel: '7.5h / day',
    labelKey: 'onboarding.duration.7to8h',
    descKey: 'onboarding.duration.7to8hDesc',
  },
  {
    id: 'over_8',
    minMinutes: 480,
    maxMinutes: 540,
    minutes: 510,
    targetHoursLabel: '8.5h / day',
    labelKey: 'onboarding.duration.8plus',
    descKey: 'onboarding.duration.8plusDesc',
  },
] as const;

export interface ExamSuggestedSubjectTemplate {
  id: string;
  subjectKey: string;
  name: string;
  description: string;
  iconKey: string;
  colorKey: SubjectColorKey;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  dailyTargetMinutes: number;
}

/**
 * Canonical 7 Core Built-in Subject Templates.
 * Every new user receives exactly these 7 core subjects by default, avoiding
 * exam-category duplicate variations.
 */
export const CORE_SUBJECT_TEMPLATES: readonly ExamSuggestedSubjectTemplate[] = [
  {
    id: 'sub_quant',
    subjectKey: 'quantitative_aptitude',
    name: 'Quantitative Aptitude',
    description: 'Arithmetic, Algebra, Geometry, Trigonometry & Data Interpretation',
    iconKey: 'calculator',
    colorKey: 'sky',
    priority: 'high',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
  },
  {
    id: 'sub_verbal_reasoning',
    subjectKey: 'verbal_reasoning',
    name: 'Verbal Reasoning',
    description: 'Puzzles, Seating Arrangement, Syllogism, Coding-Decoding & Logic',
    iconKey: 'brain',
    colorKey: 'violet',
    priority: 'high',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
  },
  {
    id: 'sub_speed_maths',
    subjectKey: 'speed_maths',
    name: 'Speed Maths',
    description: 'Simplification, Approximation, Number Series & Quadratic Equations',
    iconKey: 'zap',
    colorKey: 'amber',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
  },
  {
    id: 'sub_general_awareness',
    subjectKey: 'general_awareness',
    name: 'General Awareness',
    description: 'Current Affairs, Static GK, Banking & Financial Awareness, Polity & History',
    iconKey: 'globe',
    colorKey: 'mint',
    priority: 'medium',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
  },
  {
    id: 'sub_computer_knowledge',
    subjectKey: 'computer_knowledge',
    name: 'Computer Knowledge',
    description: 'Hardware, Software, Networking, DBMS & Office Shortcuts',
    iconKey: 'laptop',
    colorKey: 'sky',
    priority: 'low',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
  },
  {
    id: 'sub_professional_knowledge',
    subjectKey: 'professional_knowledge',
    name: 'Professional Knowledge',
    description: 'Domain-Specific & Specialist Officer Technical Subjects',
    iconKey: 'briefcase',
    colorKey: 'pink',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
  },
  {
    id: 'sub_english',
    subjectKey: 'english',
    name: 'English',
    description: 'Reading Comprehension, Grammar, Vocabulary, Cloze Test & Para Jumbles',
    iconKey: 'book-open',
    colorKey: 'rose',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
  },
] as const;

export interface CuratedSubjectOption {
  readonly id: string;
  readonly subjectKey: string;
  readonly name: string;
  readonly nameHi?: string;
  readonly categoryGroup: string;
  readonly description: string;
  readonly iconKey: string;
  readonly colorKey: SubjectColorKey;
  readonly priority: SubjectPriority;
  readonly difficulty: SubjectDifficulty;
  readonly dailyTargetMinutes: number;
  readonly aliases: readonly string[];
}

export const CURATED_ADDITIONAL_SUBJECTS: readonly CuratedSubjectOption[] = [
  // General Science
  {
    id: 'sub_physics',
    subjectKey: 'physics',
    name: 'Physics',
    categoryGroup: 'General Science',
    description: 'Mechanics, Optics, Electricity, Magnetism & Modern Physics',
    iconKey: 'atom',
    colorKey: 'violet',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['physics', 'phys', 'भौतिकी', 'mechanics', 'science'],
  },
  {
    id: 'sub_chemistry',
    subjectKey: 'chemistry',
    name: 'Chemistry',
    categoryGroup: 'General Science',
    description: 'Atomic Structure, Periodic Table, Acids & Bases, Organic Basics',
    iconKey: 'atom',
    colorKey: 'mint',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['chemistry', 'chem', 'रसायन विज्ञान', 'organic', 'science'],
  },
  {
    id: 'sub_biology',
    subjectKey: 'biology',
    name: 'Biology',
    categoryGroup: 'General Science',
    description: 'Human Physiology, Cell Biology, Genetics, Botany & Ecology',
    iconKey: 'atom',
    colorKey: 'mint',
    priority: 'medium',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['biology', 'bio', 'जीव विज्ञान', 'botany', 'zoology', 'science'],
  },
  {
    id: 'sub_everyday_science',
    subjectKey: 'everyday_science',
    name: 'Everyday Science',
    categoryGroup: 'General Science',
    description: 'Scientific Phenomena in Daily Life, Discoveries & Applied Tech',
    iconKey: 'atom',
    colorKey: 'sky',
    priority: 'low',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['everyday science', 'general science', 'applied science', 'science'],
  },

  // Indian General Studies
  {
    id: 'sub_history',
    subjectKey: 'history',
    name: 'History',
    categoryGroup: 'Indian General Studies',
    description: 'Ancient, Medieval & Modern Indian History & National Movement',
    iconKey: 'book-open',
    colorKey: 'amber',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['history', 'इतिहास', 'modern history', 'freedom struggle', 'gk'],
  },
  {
    id: 'sub_geography',
    subjectKey: 'geography',
    name: 'Geography',
    categoryGroup: 'Indian General Studies',
    description: 'Physical Geography, Indian Rivers, Climate, Agriculture & Resources',
    iconKey: 'globe',
    colorKey: 'mint',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['geography', 'भूगोल', 'indian geography', 'maps', 'gk'],
  },
  {
    id: 'sub_polity',
    subjectKey: 'polity',
    name: 'Polity',
    categoryGroup: 'Indian General Studies',
    description: 'Indian Constitution, Fundamental Rights, Parliament & Judiciary',
    iconKey: 'briefcase',
    colorKey: 'sky',
    priority: 'high',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['polity', 'constitution', 'राजव्यवस्था', 'indian polity', 'civics'],
  },
  {
    id: 'sub_economy',
    subjectKey: 'economy',
    name: 'Economy',
    categoryGroup: 'Indian General Studies',
    description: 'Macroeconomics, Budget, Monetary Policy, Inflation & Sectors',
    iconKey: 'calculator',
    colorKey: 'amber',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['economy', 'economics', 'अर्थव्यवस्था', 'indian economy'],
  },
  {
    id: 'sub_environment_ecology',
    subjectKey: 'environment_ecology',
    name: 'Environment & Ecology',
    categoryGroup: 'Indian General Studies',
    description: 'Biodiversity, Climate Change, Conservation & Wildlife Sanctuaries',
    iconKey: 'globe',
    colorKey: 'mint',
    priority: 'medium',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['environment', 'ecology', 'पर्यावरण', 'climate change'],
  },
  {
    id: 'sub_art_culture',
    subjectKey: 'art_culture',
    name: 'Art & Culture',
    categoryGroup: 'Indian General Studies',
    description: 'Classical Dances, Music, Monuments, Literature & Indian Heritage',
    iconKey: 'book-open',
    colorKey: 'pink',
    priority: 'low',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['art and culture', 'art & culture', 'कला एवं संस्कृति', 'heritage'],
  },
  {
    id: 'sub_static_gk',
    subjectKey: 'static_gk',
    name: 'Static GK',
    categoryGroup: 'Indian General Studies',
    description: 'First in India/World, National Parks, Capitals, Currencies & Awards',
    iconKey: 'globe',
    colorKey: 'amber',
    priority: 'medium',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['static gk', 'gk', 'सामान्य ज्ञान', 'general knowledge'],
  },
  {
    id: 'sub_current_affairs',
    subjectKey: 'current_affairs',
    name: 'Current Affairs',
    categoryGroup: 'Indian General Studies',
    description: 'Monthly Roundups, Summits, Government Schemes & Sports Events',
    iconKey: 'globe',
    colorKey: 'rose',
    priority: 'high',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['current affairs', 'करेंट अफेयर्स', 'daily news', 'ca'],
  },

  // Banking & Finance
  {
    id: 'sub_banking_awareness',
    subjectKey: 'banking_awareness',
    name: 'Banking Awareness',
    categoryGroup: 'Banking & Finance',
    description: 'RBI Functions, Monetary Policy, Banking Terms, NPA & Basel Norms',
    iconKey: 'briefcase',
    colorKey: 'sky',
    priority: 'high',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['banking awareness', 'बैंकिंग', 'rbi policy', 'banking'],
  },
  {
    id: 'sub_financial_awareness',
    subjectKey: 'financial_awareness',
    name: 'Financial Awareness',
    categoryGroup: 'Banking & Finance',
    description: 'Capital Markets, SEBI, Mutual Funds, Insurance & Financial Inclusion',
    iconKey: 'calculator',
    colorKey: 'mint',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['financial awareness', 'वित्त', 'finance', 'stock market'],
  },

  // Teaching
  {
    id: 'sub_child_development_pedagogy',
    subjectKey: 'child_development_pedagogy',
    name: 'Child Development & Pedagogy',
    categoryGroup: 'Teaching & Pedagogy',
    description: 'Educational Psychology, Learning Theories, Piaget & Vygotsky',
    iconKey: 'brain',
    colorKey: 'violet',
    priority: 'high',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    aliases: ['cdp', 'child development', 'pedagogy', 'बाल विकास', 'tet cdp'],
  },
  {
    id: 'sub_teaching_aptitude',
    subjectKey: 'teaching_aptitude',
    name: 'Teaching Aptitude',
    categoryGroup: 'Teaching & Pedagogy',
    description: 'Classroom Management, Evaluation Systems, Teaching Methods & Ethics',
    iconKey: 'book-open',
    colorKey: 'pink',
    priority: 'medium',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['teaching aptitude', 'शिक्षण अभिक्षमता', 'ugc net teaching'],
  },

  // Languages
  {
    id: 'sub_hindi_language',
    subjectKey: 'hindi_language',
    name: 'Hindi Language',
    categoryGroup: 'Languages',
    description: 'Hindi Grammar, Sandhi, Samas, Muhavare, Vyakaran & Comprehension',
    iconKey: 'languages',
    colorKey: 'amber',
    priority: 'medium',
    difficulty: 'easy',
    dailyTargetMinutes: 45,
    aliases: ['hindi', 'हिंदी', 'hindi language', 'सामान्य हिंदी', 'vyakaran'],
  },
] as const;

export const CURATED_ALL_SUBJECT_OPTIONS: readonly CuratedSubjectOption[] = [
  ...CORE_SUBJECT_TEMPLATES.map((tpl) => ({
    id: tpl.id,
    subjectKey: tpl.subjectKey,
    name: tpl.name,
    categoryGroup: 'Core Platform Families',
    description: tpl.description,
    iconKey: tpl.iconKey,
    colorKey: tpl.colorKey,
    priority: tpl.priority,
    difficulty: tpl.difficulty,
    dailyTargetMinutes: tpl.dailyTargetMinutes,
    aliases: [tpl.name.toLowerCase(), tpl.subjectKey],
  })),
  ...CURATED_ADDITIONAL_SUBJECTS,
];

/**
 * Legacy built-in subject aliases that map deterministically to the 7 canonical core subjects.
 * Note: Ambiguous or unrelated custom subjects are never mapped to Professional Knowledge.
 */
const LEGACY_SUBJECT_ALIAS_TO_CORE_KEY: Readonly<Record<string, string>> = {
  // Quantitative Aptitude
  'quantitative aptitude': 'quantitative_aptitude',
  'mathematics & quantitative aptitude': 'quantitative_aptitude',
  quant: 'quantitative_aptitude',
  sub_quant: 'quantitative_aptitude',
  'sub-quant': 'quantitative_aptitude',
  subj_quant: 'quantitative_aptitude',
  'subj-quant': 'quantitative_aptitude',
  'subj-quantitative-aptitude': 'quantitative_aptitude',
  tax_subj_mathematics: 'quantitative_aptitude',

  // Verbal Reasoning
  'verbal reasoning': 'verbal_reasoning',
  'logical reasoning': 'verbal_reasoning',
  'logical & analytical reasoning': 'verbal_reasoning',
  'reasoning ability': 'verbal_reasoning',
  'general intelligence and reasoning': 'verbal_reasoning',
  'reasoning & military aptitude': 'verbal_reasoning',
  reasoning: 'verbal_reasoning',
  reasoning_ability: 'verbal_reasoning',
  sub_reasoning: 'verbal_reasoning',
  'sub-reasoning': 'verbal_reasoning',
  sub_verbal: 'verbal_reasoning',
  'sub-verbal': 'verbal_reasoning',
  sub_reasoning_ability: 'verbal_reasoning',
  sub_verbal_reasoning: 'verbal_reasoning',
  'sub-verbal-reasoning': 'verbal_reasoning',
  'subj-verbal-reasoning': 'verbal_reasoning',
  'subj-reasoning': 'verbal_reasoning',
  tax_subj_reasoning: 'verbal_reasoning',

  // Speed Maths
  'speed maths': 'speed_maths',
  speed_maths: 'speed_maths',
  sub_speed: 'speed_maths',
  'sub-speed': 'speed_maths',
  sub_speed_maths: 'speed_maths',
  'sub-speed-maths': 'speed_maths',
  'subj-speed-maths': 'speed_maths',
  tax_subj_speed_maths: 'speed_maths',

  // General Awareness
  'general awareness': 'general_awareness',
  'general awareness & gk': 'general_awareness',
  'general intelligence': 'general_awareness',
  'general awareness / banking awareness': 'general_awareness',
  'general knowledge': 'general_awareness',
  'general ability & gk': 'general_awareness',
  'general awareness & social studies': 'general_awareness',
  general_awareness: 'general_awareness',
  gk: 'general_awareness',
  sub_ga: 'general_awareness',
  'sub-ga': 'general_awareness',
  sub_general_awareness: 'general_awareness',
  'sub-general-awareness': 'general_awareness',
  'subj-general-awareness': 'general_awareness',
  sub_gk: 'general_awareness',
  tax_subj_general_awareness: 'general_awareness',

  // Computer Knowledge
  'computer knowledge': 'computer_knowledge',
  'computer awareness': 'computer_knowledge',
  computer: 'computer_knowledge',
  computer_knowledge: 'computer_knowledge',
  sub_computer: 'computer_knowledge',
  'sub-computer': 'computer_knowledge',
  sub_computer_knowledge: 'computer_knowledge',
  'sub-computer-knowledge': 'computer_knowledge',
  'subj-computer-knowledge': 'computer_knowledge',
  tax_subj_computer: 'computer_knowledge',

  // Professional Knowledge
  'professional knowledge': 'professional_knowledge',
  professional_knowledge: 'professional_knowledge',
  sub_pk: 'professional_knowledge',
  'sub-pk': 'professional_knowledge',
  sub_professional_knowledge: 'professional_knowledge',
  'sub-professional-knowledge': 'professional_knowledge',
  'subj-professional-knowledge': 'professional_knowledge',
  tax_subj_professional_knowledge: 'professional_knowledge',

  // English
  english: 'english',
  'english language': 'english',
  'english language & comprehension': 'english',
  'english comprehension': 'english',
  'language i & ii (english / hindi)': 'english',
  sub_english: 'english',
  'sub-english': 'english',
  'subj-english': 'english',
  tax_subj_english: 'english',
};

const DEPRECATED_LEGACY_SUBJECT_NAMES: ReadonlySet<string> = new Set([
  'general intelligence',
  'general intelligence and reasoning',
  'general awareness / banking awareness',
  'logical reasoning',
  'reasoning ability',
  'reasoning & military aptitude',
  'english language',
  'english comprehension',
  'language i & ii (english / hindi)',
  'computer',
  'computer awareness',
  'general knowledge',
  'general ability & gk',
  'general awareness & social studies',
]);

export function stripUserPrefixedSubjectId(rawId: string): string {
  const trimmed = rawId.trim();
  const colonIdx = trimmed.lastIndexOf(':');
  if (colonIdx > 0 && colonIdx < trimmed.length - 1) {
    const suffix = trimmed.slice(colonIdx + 1).trim();
    if (suffix.startsWith('sub_') || suffix.startsWith('sub-') || suffix.startsWith('subj')) {
      return suffix;
    }
  }
  return trimmed;
}

export function resolveCanonicalBuiltInSubject(
  nameOrKey: string | null | undefined,
  fallbackKey?: string | null | undefined,
): ExamSuggestedSubjectTemplate | null {
  const candidates = [nameOrKey, fallbackKey]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .flatMap((v) => {
      const stripped = stripUserPrefixedSubjectId(v);
      return stripped !== v.trim() ? [v, stripped] : [v];
    });
  for (const candidate of candidates) {
    const normalized = candidate.trim().toLowerCase();
    const underscoreNormalized = normalized.replace(/-/g, '_');
    const targetCoreKey =
      LEGACY_SUBJECT_ALIAS_TO_CORE_KEY[normalized] ??
      LEGACY_SUBJECT_ALIAS_TO_CORE_KEY[underscoreNormalized];
    if (targetCoreKey) {
      const match = CORE_SUBJECT_TEMPLATES.find((tpl) => tpl.subjectKey === targetCoreKey);
      if (match) return match;
    }
    const direct = CORE_SUBJECT_TEMPLATES.find(
      (tpl) =>
        tpl.subjectKey.toLowerCase() === normalized ||
        tpl.subjectKey.toLowerCase() === underscoreNormalized ||
        tpl.id.toLowerCase() === normalized ||
        tpl.id.toLowerCase() === underscoreNormalized ||
        tpl.name.toLowerCase() === normalized,
    );
    if (direct) return direct;
  }
  return null;
}

export function resolveCuratedAdditionalSubject(
  nameOrKey: string | null | undefined,
  fallbackKey?: string | null | undefined,
): CuratedSubjectOption | null {
  const candidates = [nameOrKey, fallbackKey]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .flatMap((v) => {
      const stripped = stripUserPrefixedSubjectId(v);
      return stripped !== v.trim() ? [v, stripped] : [v];
    });
  for (const candidate of candidates) {
    const normalized = candidate.trim().toLowerCase();
    const underscoreNormalized = normalized.replace(/-/g, '_');
    const match = CURATED_ADDITIONAL_SUBJECTS.find(
      (opt) =>
        opt.id.toLowerCase() === normalized ||
        opt.id.toLowerCase() === underscoreNormalized ||
        opt.subjectKey.toLowerCase() === normalized ||
        opt.subjectKey.toLowerCase() === underscoreNormalized ||
        opt.name.trim().toLowerCase() === normalized,
    );
    if (match) return match;
  }
  return null;
}

export interface CanonicalSubjectIdentityResult {
  identityKey: string;
  kind: 'core' | 'curated' | 'custom';
  coreTemplate: ExamSuggestedSubjectTemplate | null;
  curatedOption: CuratedSubjectOption | null;
}

export function resolveCanonicalSubjectIdentity(subject: {
  id?: string | null;
  subjectKey?: string | null;
  name?: string | null;
  isCustom?: boolean;
}): CanonicalSubjectIdentityResult {
  const core = !subject.isCustom
    ? resolveCanonicalBuiltInSubject(subject.name, subject.subjectKey) ??
      resolveCanonicalBuiltInSubject(subject.id)
    : null;
  if (core) {
    return {
      identityKey: `core:${core.subjectKey}`,
      kind: 'core',
      coreTemplate: core,
      curatedOption: null,
    };
  }

  const curated = !subject.isCustom
    ? resolveCuratedAdditionalSubject(subject.id, subject.subjectKey) ??
      resolveCuratedAdditionalSubject(subject.name)
    : null;
  if (curated) {
    return {
      identityKey: `curated:${curated.subjectKey}`,
      kind: 'curated',
      coreTemplate: null,
      curatedOption: curated,
    };
  }

  // Fallback: even if flagged isCustom, check if its name/key matches a canonical core subject name exactly
  const exactCoreByName = resolveCanonicalBuiltInSubject(subject.name);
  if (exactCoreByName && subject.name?.trim().toLowerCase() === exactCoreByName.name.toLowerCase()) {
    return {
      identityKey: `core:${exactCoreByName.subjectKey}`,
      kind: 'core',
      coreTemplate: exactCoreByName,
      curatedOption: null,
    };
  }

  const normName = (subject.name ?? subject.subjectKey ?? subject.id ?? '')
    .trim()
    .toLowerCase();
  return {
    identityKey: `custom:${normName}`,
    kind: 'custom',
    coreTemplate: null,
    curatedOption: null,
  };
}

export function resolveFavoriteSubjectOptionMatch<
  T extends { id: string; subjectKey?: string; name: string },
>(rawFavoriteIdOrName: string, options: readonly T[]): T | null {
  const clean = (rawFavoriteIdOrName ?? '').trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();
  const under = lower.replace(/-/g, '_');

  const direct = options.find(
    (o) =>
      o.id.toLowerCase() === lower ||
      o.id.toLowerCase().replace(/-/g, '_') === under ||
      (o.subjectKey ?? '').toLowerCase() === lower ||
      (o.subjectKey ?? '').toLowerCase().replace(/-/g, '_') === under ||
      o.name.trim().toLowerCase() === lower,
  );
  if (direct) return direct;

  const canonical = resolveCanonicalBuiltInSubject(clean);
  if (canonical) {
    const byCanonical = options.find((o) => {
      const optCanonical = resolveCanonicalBuiltInSubject(o.name, o.subjectKey ?? o.id);
      return optCanonical?.subjectKey === canonical.subjectKey;
    });
    if (byCanonical) return byCanonical;
  }

  return null;
}

export function normalizeFavoriteSubjectIdsToAvailableOptions<
  T extends { id: string; subjectKey?: string; name: string },
>(
  rawFavoriteIds: readonly string[] | null | undefined,
  options: readonly T[],
  maxSelections = 5,
): string[] {
  if (!Array.isArray(rawFavoriteIds) || rawFavoriteIds.length === 0) {
    return [];
  }
  const resolvedIds: string[] = [];
  const seen = new Set<string>();

  for (const rawId of rawFavoriteIds) {
    const matched = resolveFavoriteSubjectOptionMatch(rawId, options);
    const effectiveId = matched ? matched.id : rawId.trim();
    if (!effectiveId || seen.has(effectiveId)) continue;
    seen.add(effectiveId);
    resolvedIds.push(effectiveId);
    if (resolvedIds.length >= maxSelections) break;
  }

  return resolvedIds;
}

export function isDeprecatedLegacySubjectName(
  name: string | null | undefined,
): boolean {
  if (!name) return false;
  return DEPRECATED_LEGACY_SUBJECT_NAMES.has(name.trim().toLowerCase());
}

export function getDefaultCoreSubjects(examId?: string): StudentSubject[] {
  return CORE_SUBJECT_TEMPLATES.map((tpl) => ({
    id: tpl.id,
    subjectKey: tpl.subjectKey,
    name: tpl.name,
    description: tpl.description,
    category: 'competitive',
    iconKey: tpl.iconKey,
    colorKey: tpl.colorKey,
    priority: tpl.priority,
    difficulty: tpl.difficulty,
    dailyTargetMinutes: tpl.dailyTargetMinutes,
    isActive: true,
    examIds: examId ? [examId] : [],
    isCustom: false,
  }));
}

export const CATEGORY_TO_SUBJECT_KEYS_MAP: Readonly<
  Record<ExamCategoryKey, readonly string[]>
> = {
  ssc: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  banking: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  railway: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'general_awareness',
    'computer_knowledge',
  ],
  upsc_psc: [
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
  ],
  defence_police: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],
  teaching: [
    'verbal_reasoning',
    'english',
    'general_awareness',
    'professional_knowledge',
    'computer_knowledge',
  ],
  cuet: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  state_govt: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  other: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
};

export const EXAM_TO_SUBJECT_KEYS_MAP: Readonly<
  Record<string, readonly string[]>
> = {
  // SSC
  ssc_cgl: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  ssc_chsl: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  ssc_mts: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],
  ssc_cpo: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],
  ssc_gd: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],
  ssc_steno: [
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  ssc_other: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],

  // Banking
  ibps_po: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  ibps_so: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'professional_knowledge',
    'computer_knowledge',
  ],
  ibps_clerk: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  sbi_po: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  sbi_clerk: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  rbi_grade_b: [
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'professional_knowledge',
  ],
  rbi_assistant: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  banking_other: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],

  // Railway
  rrb_ntpc: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'general_awareness',
    'computer_knowledge',
  ],
  rrb_group_d: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'speed_maths',
    'general_awareness',
  ],
  rrb_alp: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'general_awareness',
    'professional_knowledge',
  ],
  rrb_je: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'general_awareness',
    'professional_knowledge',
    'computer_knowledge',
  ],
  railway_other: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'general_awareness',
    'speed_maths',
  ],

  // UPSC & State PSC
  upsc: [
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
  ],
  state_pcs: [
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
  ],
  state_psc: [
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
  ],
  civil_other: [
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
  ],

  // Defence & Police
  cds: [
    'english',
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
  ],
  nda: [
    'quantitative_aptitude',
    'english',
    'general_awareness',
    'verbal_reasoning',
  ],
  capf: [
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
  ],
  afcat: [
    'verbal_reasoning',
    'quantitative_aptitude',
    'english',
    'general_awareness',
  ],
  agniveer: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],
  state_police_si: [
    'general_awareness',
    'verbal_reasoning',
    'quantitative_aptitude',
    'english',
  ],
  state_police_constable: [
    'general_awareness',
    'verbal_reasoning',
    'quantitative_aptitude',
  ],
  defence_other: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],

  // Teaching
  ctet: [
    'professional_knowledge',
    'english',
    'quantitative_aptitude',
    'general_awareness',
    'verbal_reasoning',
  ],
  state_tet: [
    'professional_knowledge',
    'english',
    'quantitative_aptitude',
    'general_awareness',
    'verbal_reasoning',
  ],
  ugc_net: [
    'verbal_reasoning',
    'professional_knowledge',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  teaching_other: [
    'professional_knowledge',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],

  // CUET
  cuet_ug: [
    'english',
    'general_awareness',
    'quantitative_aptitude',
    'verbal_reasoning',
    'professional_knowledge',
  ],
  cuet_pg: [
    'professional_knowledge',
    'verbal_reasoning',
    'quantitative_aptitude',
    'english',
    'general_awareness',
  ],
  cuet_other: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],

  // Other Entrance
  university_entrance: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],
  pg_entrance: [
    'professional_knowledge',
    'verbal_reasoning',
    'quantitative_aptitude',
    'english',
  ],
  national_entrance: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
    'computer_knowledge',
  ],
  entrance_other: [
    'quantitative_aptitude',
    'verbal_reasoning',
    'english',
    'general_awareness',
  ],
};

export function getSuggestedSubjectTemplatesForExam(
  examKey?: string,
  category?: ExamCategoryKey,
): readonly ExamSuggestedSubjectTemplate[] {
  if (!examKey && !category) {
    return CORE_SUBJECT_TEMPLATES;
  }
  const normalizedExamKey = examKey?.trim().toLowerCase() ?? '';
  const mappedSubjectKeys =
    (normalizedExamKey && EXAM_TO_SUBJECT_KEYS_MAP[normalizedExamKey]) ||
    (category && CATEGORY_TO_SUBJECT_KEYS_MAP[category]) ||
    null;

  if (!mappedSubjectKeys || mappedSubjectKeys.length === 0) {
    return CORE_SUBJECT_TEMPLATES;
  }

  const keySet = new Set(mappedSubjectKeys);
  const matched = CORE_SUBJECT_TEMPLATES.filter((tpl) =>
    keySet.has(tpl.subjectKey),
  );
  return matched.length > 0 ? matched : CORE_SUBJECT_TEMPLATES;
}

export function getSuggestedSubjectsForExam(
  examKey?: string,
  category?: ExamCategoryKey,
  examId?: string,
): StudentSubject[] {
  const templates = getSuggestedSubjectTemplatesForExam(examKey, category);
  return templates.map((tpl) => ({
    id: tpl.id,
    subjectKey: tpl.subjectKey,
    name: tpl.name,
    description: tpl.description,
    category: 'competitive',
    iconKey: tpl.iconKey,
    colorKey: tpl.colorKey,
    priority: tpl.priority,
    difficulty: tpl.difficulty,
    dailyTargetMinutes: tpl.dailyTargetMinutes,
    isActive: true,
    examIds: examId ? [examId] : [],
    isCustom: false,
  }));
}

export function mergeSuggestedSubjectsForExams(
  existingSubjects: StudentSubject[],
  exams: readonly Pick<ExamSelection, 'id' | 'examKey' | 'category'>[],
): StudentSubject[] {
  const byNormalizedName = new Map<string, StudentSubject>();
  const allExamIds = exams.map((e) => e.id).filter(Boolean);

  // Determine relevant canonical subjects for the selected exams (or all 7 when no exam is selected)
  if (exams.length === 0) {
    for (const coreSub of getDefaultCoreSubjects()) {
      byNormalizedName.set(coreSub.name.trim().toLowerCase(), {
        ...coreSub,
        examIds: [],
      });
    }
  } else {
    const examIdsBySubjectKey = new Map<string, Set<string>>();
    for (const exam of exams) {
      const templates = getSuggestedSubjectTemplatesForExam(
        exam.examKey,
        exam.category,
      );
      for (const tpl of templates) {
        const set = examIdsBySubjectKey.get(tpl.subjectKey) ?? new Set<string>();
        if (exam.id) set.add(exam.id);
        examIdsBySubjectKey.set(tpl.subjectKey, set);
      }
    }

    for (const tpl of CORE_SUBJECT_TEMPLATES) {
      const mappedExams = examIdsBySubjectKey.get(tpl.subjectKey);
      if (!mappedExams) continue;
      byNormalizedName.set(tpl.name.trim().toLowerCase(), {
        id: tpl.id,
        subjectKey: tpl.subjectKey,
        name: tpl.name,
        description: tpl.description,
        category: 'competitive',
        iconKey: tpl.iconKey,
        colorKey: tpl.colorKey,
        priority: tpl.priority,
        difficulty: tpl.difficulty,
        dailyTargetMinutes: tpl.dailyTargetMinutes,
        isActive: true,
        examIds: Array.from(mappedExams),
        isCustom: false,
      });
    }
  }

  // Merge existing canonical subject preferences (priority, dailyTargetMinutes) without creating duplicate or custom student subjects
  for (const sub of existingSubjects) {
    const curated = resolveCuratedAdditionalSubject(sub.id, sub.subjectKey) ??
      resolveCuratedAdditionalSubject(sub.name);
    if (curated) {
      const key = curated.name.toLowerCase();
      if (!byNormalizedName.has(key)) {
        byNormalizedName.set(key, {
          ...sub,
          id: sub.id || curated.id,
          subjectKey: curated.subjectKey,
          name: curated.name,
          examIds: sub.examIds ?? [],
          isCustom: false,
        });
      }
      continue;
    }

    const canonical =
      resolveCanonicalBuiltInSubject(sub.name) ??
      resolveCanonicalBuiltInSubject(sub.subjectKey);

    if (canonical) {
      const key = canonical.name.toLowerCase();
      const current = byNormalizedName.get(key);
      if (current) {
        const mergedExams = Array.from(
          new Set([
            ...current.examIds,
            ...(sub.examIds ?? []).filter((id) => allExamIds.includes(id)),
          ]),
        );
        byNormalizedName.set(key, {
          ...current,
          priority: sub.priority ?? current.priority,
          dailyTargetMinutes: sub.dailyTargetMinutes ?? current.dailyTargetMinutes ?? 45,
          examIds: mergedExams.length > 0 ? mergedExams : current.examIds,
        });
      }
    }
  }

  return Array.from(byNormalizedName.values());
}

export function getDefaultGoalNoteForExam(examName: string): string {
  const clean = examName.trim();
  if (!clean) {
    return 'Build consistent daily study habits';
  }
  if (clean.toUpperCase().startsWith('RRB ')) {
    return `Crack ${clean}`;
  }
  return `Prepare for ${clean}`;
}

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
      dailyAvailableMinMinutes: 180,
      dailyAvailableMaxMinutes: 240,
      dailyAvailableMinutes: 210,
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
      dailyStudyMinutes: 210,
      weeklyStudyMinutes: 1470,
      primaryGoal: 'crack_exam',
      customGoalNote: '',
      challenges: [],
    },
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };
}
