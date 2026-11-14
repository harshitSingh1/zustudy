import type { TranslationKey } from '@/i18n';

export type TourStepId =
  | 'welcome'
  | 'dashboard_overview'
  | 'profile'
  | 'timetable'
  | 'planner'
  | 'focus'
  | 'practice'
  | 'revision'
  | 'progress'
  | 'goals'
  | 'gamification'
  | 'notifications'
  | 'settings';

export interface TourStepDefinition {
  id: TourStepId;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  targetSelector?: string;
  route: string;
  placement: 'top' | 'bottom' | 'left' | 'right' | 'center';
  actionLabelKey?: TranslationKey;
  iconName: string;
}

export interface TourStateRecord {
  tourStarted: boolean;
  currentStepIndex: number;
  tourCompleted: boolean;
  tourSkipped: boolean;
  firstRunPromptDismissed: boolean;
  completedStepIds: TourStepId[];
  lastInteractionDate: string; // ISO date
}
