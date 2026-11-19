import { z } from 'zod';

export const tourStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'completed',
  'skipped',
]);

export const tourKeySchema = z.enum([
  'platform_overview',
  'dashboard_intro',
  'first_study_schedule',
  'subjects',
  'subject_workspace',
  'planner',
  'timetable',
  'focus',
  'practice_league',
  'quiz_session',
  'iq_arena',
  'revision_centre',
  'revision_calendar_detail',
  'missions',
  'gamification_hub',
  'achievements_badges',
  'rewards_vault',
  'avatar_studio',
  'community_rooms',
  'profile',
  'settings',
  'notifications',
  'help_tour',
  'admin_overview',
  'admin_users',
  'admin_league',
  'admin_question_bank',
]);

export const tourProgressRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  tourKey: tourKeySchema,
  tourVersion: z.number().int().min(1),
  status: tourStatusSchema,
  currentStepId: z.string().nullable(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  skippedAt: z.string().nullable(),
  updatedAt: z.string().min(1),
});

export const tourProgressRecordListSchema = z.array(tourProgressRecordSchema);

export const tourAnalyticsEventTypeSchema = z.enum([
  'tour_started',
  'tour_step_completed',
  'tour_skipped',
  'tour_completed',
  'tour_replayed',
  'first_study_plan_started',
  'first_study_plan_generated',
  'first_study_plan_saved',
  'first_focus_session_started',
]);

export const tourAnalyticsEventRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  eventType: tourAnalyticsEventTypeSchema,
  tourKey: tourKeySchema,
  stepId: z.string().optional(),
  timestamp: z.string().min(1),
});

export const tourAnalyticsEventRecordListSchema = z.array(
  tourAnalyticsEventRecordSchema,
);
