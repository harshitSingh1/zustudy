import type { DataSource, Id, IsoDateTime } from '@/types/common';

export type OnboardingLanguagePreference = 'en' | 'hi' | 'hinglish';

export type OnboardingStepId =
  | 'welcome'
  | 'examinations'
  | 'education'
  | 'subjects'
  | 'availability'
  | 'preferences'
  | 'goals'
  | 'review';

export type EducationType = 'college' | 'school' | 'aspirant' | 'independent';

export type EducationStageKey =
  | 'school'
  | 'college'
  | 'graduate'
  | 'working_professional'
  | 'other';

export type ExamCategoryKey =
  | 'ssc'
  | 'banking'
  | 'railway'
  | 'upsc_psc'
  | 'defence_police'
  | 'teaching'
  | 'cuet'
  | 'state_govt'
  | 'other';

export type ExamPreparationStage = 'beginner' | 'foundation' | 'revision' | 'mock_ready';

export interface ExamSelection {
  id: Id;
  examKey: string;
  name: string;
  category: ExamCategoryKey;
  isCustom?: boolean;
  targetYear?: number;
  expectedMonth?: number;
  preparationStage?: ExamPreparationStage;
  isPrimary?: boolean;
}

export type SubjectCategoryKey =
  | 'competitive'
  | 'college'
  | 'school'
  | 'personal'
  | 'custom';

export type SubjectPriority = 'high' | 'medium' | 'low';

export type SubjectDifficulty = 'easy' | 'medium' | 'hard';

export type SubjectColorKey = 'sky' | 'mint' | 'amber' | 'pink' | 'violet' | 'rose';

export interface StudentSubject {
  id: Id;
  subjectKey: string;
  name: string;
  description?: string;
  category: SubjectCategoryKey;
  iconKey: string;
  colorKey: SubjectColorKey;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  dailyTargetMinutes?: number;
  targetCompletionDate?: string;
  isActive?: boolean;
  examIds: Id[];
  isCustom: boolean;
}

export type CommitmentCategory =
  | 'college_hours'
  | 'coaching'
  | 'work'
  | 'travel'
  | 'household'
  | 'other';

export interface Commitment {
  id: Id;
  title: string;
  category: CommitmentCategory;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  days: number[]; // 1 = Monday .. 7 = Sunday
  crossesMidnight: boolean;
}

export type StudyPeriodKey =
  | 'early_morning'
  | 'morning'
  | 'afternoon'
  | 'evening'
  | 'night';

export type LearningStyleKey =
  | 'video_lectures'
  | 'books_notes'
  | 'practice_questions'
  | 'revision_flashcards'
  | 'mock_tests'
  | 'combination';

export type StudyEnvironmentKey = 'quiet' | 'music' | 'group' | 'no_preference';

export type PrimaryGoalKey =
  | 'crack_exam'
  | 'improve_academics'
  | 'balance_both'
  | 'build_habits'
  | 'speed_accuracy'
  | 'other';

export type StudyChallengeKey =
  | 'consistency'
  | 'time_management'
  | 'understanding'
  | 'procrastination'
  | 'forgetting'
  | 'motivation'
  | 'too_many_subjects'
  | 'balancing';

export interface StudentEducationDetails {
  type: EducationType;
  educationStage?: EducationStageKey;
  institutionName?: string;
  collegeName?: string;
  course?: string;
  degree?: string;
  branch?: string;
  semester?: string;
  graduationYear?: number;
  academicSubjects: string[];
  className?: string;
  board?: string;
  customBoard?: string;
  stream?: string;
  attendsCoaching?: boolean;
  coachingSchedule: Commitment[];
}

export interface StudentAvailabilityDetails {
  wakeUpTime?: string; // HH:mm
  sleepTime?: string; // HH:mm
  preferredPeriods: StudyPeriodKey[];
  dailyAvailableMinutes: number;
  dailyAvailableMinMinutes?: number;
  dailyAvailableMaxMinutes?: number;
  availableDays: number[]; // 1..7
  fixedCommitments: Commitment[];
}

export interface StudentPreferencesDetails {
  sessionDurationMinutes: number;
  breakDurationMinutes: number;
  learningStyles: LearningStyleKey[];
  studyEnvironment?: StudyEnvironmentKey;
}

export interface StudentGoalsDetails {
  dailyStudyMinutes: number;
  weeklyStudyMinutes: number;
  primaryGoal: PrimaryGoalKey;
  customGoalNote?: string;
  personalMotivation?: string;
  challenges: StudyChallengeKey[];
}

export interface StudentOnboardingProfile {
  id: Id;
  userId: Id;
  source: DataSource;
  fullName: string;
  displayName: string;
  avatarKey: string;
  preferredLanguage: OnboardingLanguagePreference;
  timezone: string;
  exploringExaminations: boolean;
  examinations: ExamSelection[];
  catalogRequestNote?: string;
  education: StudentEducationDetails;
  subjects: StudentSubject[];
  availability: StudentAvailabilityDetails;
  preferences: StudentPreferencesDetails;
  goals: StudentGoalsDetails;
  onboardingCompleted: boolean;
  onboardingCompletedAt?: IsoDateTime;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface OnboardingDraftRecord {
  userId: Id;
  currentStepIndex: number;
  completedSteps: OnboardingStepId[];
  profile: StudentOnboardingProfile;
  updatedAt: IsoDateTime;
}
