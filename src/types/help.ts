import type { TranslationKey } from '@/i18n';
import type { TourStepId } from '@/types/tour';

export type HelpCategoryId =
  | 'getting_started'
  | 'study_planning'
  | 'timetable_scheduling'
  | 'focus_productivity'
  | 'practice_quizzes'
  | 'revision_mistakes'
  | 'goals_consistency'
  | 'xp_gamification'
  | 'profile_personalization'
  | 'notifications_reminders'
  | 'language_accessibility'
  | 'troubleshooting';

export interface HelpCategoryDefinition {
  id: HelpCategoryId;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  iconName: string;
}

export interface HelpArticleDefinition {
  id: string;
  categoryId: HelpCategoryId;
  titleKey: TranslationKey;
  summaryKey: TranslationKey;
  contentKey: TranslationKey;
  relatedRoute?: string;
  relatedTourStepId?: TourStepId;
  keywords: string[];
}
