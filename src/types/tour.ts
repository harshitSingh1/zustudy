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
  | 'settings'
  | string;

export type TourKey =
  | 'platform_overview'
  | 'dashboard_intro'
  | 'first_study_schedule'
  | 'subjects'
  | 'subject_workspace'
  | 'planner'
  | 'timetable'
  | 'focus'
  | 'practice_league'
  | 'quiz_session'
  | 'iq_arena'
  | 'revision_centre'
  | 'revision_calendar_detail'
  | 'missions'
  | 'gamification_hub'
  | 'achievements_badges'
  | 'rewards_vault'
  | 'avatar_studio'
  | 'community_rooms'
  | 'profile'
  | 'settings'
  | 'notifications'
  | 'help_tour'
  | 'admin_overview'
  | 'admin_users'
  | 'admin_league'
  | 'admin_question_bank';

export type TourCategory =
  | 'getting_started'
  | 'study_tools'
  | 'practice_revision'
  | 'gamification'
  | 'community'
  | 'account'
  | 'admin';

export type TourStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';

export type TourAnalyticsEventType =
  | 'tour_started'
  | 'tour_step_completed'
  | 'tour_skipped'
  | 'tour_completed'
  | 'tour_replayed'
  | 'first_study_plan_started'
  | 'first_study_plan_generated'
  | 'first_study_plan_saved'
  | 'first_focus_session_started';

export interface TourAnalyticsEventRecord {
  id: string;
  userId: string;
  eventType: TourAnalyticsEventType;
  tourKey: TourKey;
  stepId?: string;
  timestamp: string;
}

export interface TourProgressRecord {
  id: string;
  userId: string;
  tourKey: TourKey;
  tourVersion: number;
  status: TourStatus;
  currentStepId: string | null;
  startedAt: string | null;
  completedAt: string | null;
  skippedAt: string | null;
  updatedAt: string;
}

export type TourPlacement =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end'
  | 'center';

export interface TourStepDefinition {
  id: TourStepId;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  targetSelector?: string;
  fallbackSelector?: string;
  route: string;
  placement: TourPlacement;
  actionLabelKey?: TranslationKey;
  iconName: string;
  interactiveHintKey?: TranslationKey;
  allowTargetInteraction?: boolean;
  workflowAction?:
    | 'open_schedule_builder'
    | 'generate_preview_plan'
    | 'save_proposed_plan'
    | 'open_timetable'
    | 'open_focus_mode'
    | 'celebrate_schedule';
}

export interface TourModuleDefinition {
  tourKey: TourKey;
  tourVersion: number;
  category: TourCategory;
  titleKey: TranslationKey;
  subtitleKey: TranslationKey;
  estimatedMinutes: number;
  primaryRoute: string;
  routePatterns: string[];
  adminOnly?: boolean;
  autoTriggerOnFirstVisit: boolean;
  iconName: string;
  steps: TourStepDefinition[];
}

export interface GuidedScheduleWorkflowState {
  active: boolean;
  startedAt: string | null;
  previewGenerated: boolean;
  scheduleSavedToTimetable: boolean;
  savedBlockCount: number;
  celebrationDismissed: boolean;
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
