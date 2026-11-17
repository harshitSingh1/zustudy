import type {
  Id,
  IsoDateTime,
  Language,
  ReducedMotionPreference,
  ThemeMode,
} from '@/types/common';

export interface UserPreference {
  userId: Id;
  interfaceLanguage: Language;
  practiceLanguage: Language;
  theme: ThemeMode;
  reducedMotion: ReducedMotionPreference;
  sidebarCollapsed: boolean;
  dataSaver?: boolean;
  updatedAt: IsoDateTime;
}

export type * from '@/types/common';
export type * from '@/types/onboarding';
export type * from '@/types/dashboard';
export type * from '@/types/subjects';
export type * from '@/types/timetable';
export type * from '@/types/planner';
export type * from '@/types/focus';
export type * from '@/types/progress';
export type * from '@/types/consistency';
export type * from '@/types/questionTaxonomy';
export type * from '@/types/question';
export type * from '@/types/questionImport';
export type * from '@/types/practice';
export type * from '@/types/revision';
export type * from '@/types/gamification';
export type * from '@/types/dailyStory';
export type * from '@/types/studyTracking';







