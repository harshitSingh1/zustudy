import { z } from 'zod';
import { subjectColorSchema } from '@/lib/validation/onboarding';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  GoalRecord,
  MissionInstance,
  MotivationalNotificationItem,
} from '@/types/domain';

const idSchema = z.string().min(1);
const isoDateTimeSchema = z.string().min(1);
const dataSourceSchema = z.enum(['demo', 'user']);

export const goalTypeSchema = z.enum([
  'daily_study_time',
  'weekly_study_time',
  'subject_study_time',
  'study_sessions',
  'topic_completion',
]);

export const goalFrequencySchema = z.enum(['daily', 'weekly', 'total']);

export const goalStatusSchema = z.enum([
  'active',
  'paused',
  'archived',
  'completed',
]);

export const goalHistoryActionSchema = z.enum([
  'created',
  'updated',
  'paused',
  'resumed',
  'archived',
  'completed',
]);

export const goalHistoryEntrySchema = z.object({
  id: idSchema,
  timestamp: isoDateTimeSchema,
  action: goalHistoryActionSchema,
  previousTargetValue: z.number().optional(),
  newTargetValue: z.number(),
  note: z.string().optional(),
});

export const goalRecordSchema: z.ZodType<GoalRecord> = z.object({
  id: idSchema,
  userId: idSchema,
  type: goalTypeSchema,
  title: z.string().min(1),
  description: z.string().optional(),
  frequency: goalFrequencySchema,
  targetValue: z.number().min(1),
  subjectId: idSchema.optional(),
  subjectName: z.string().optional(),
  subjectColorKey: subjectColorSchema.optional(),
  timerOnly: z.boolean().optional(),
  status: goalStatusSchema,
  startDate: z.string().min(10),
  endDate: z.string().optional(),
  isPrimaryOnboardingGoal: z.boolean().optional(),
  history: z.array(goalHistoryEntrySchema),
  source: dataSourceSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

export const goalRecordListSchema: z.ZodType<GoalRecord[]> =
  z.array(goalRecordSchema);

export const missionHorizonSchema = z.enum(['daily', 'weekly']);

export const missionCategorySchema = z.enum([
  'study_time',
  'focus_sessions',
  'subject_study',
  'timetable_session',
  'topic_progress',
  'consistency_target',
  'weekly_study_time',
  'weekly_focus_sessions',
  'weekly_multi_subject',
  'weekly_subject_target',
  'weekly_qualifying_days',
]);

export const missionLifecycleStatusSchema = z.enum([
  'available',
  'in_progress',
  'completed',
  'expired',
  'dismissed',
]);

export const missionUnitSchema = z.enum([
  'minutes',
  'sessions',
  'subjects',
  'topics',
  'days',
]);

export const missionInstanceSchema: z.ZodType<MissionInstance> = z.object({
  id: idSchema,
  userId: idSchema,
  horizon: missionHorizonSchema,
  category: missionCategorySchema,
  periodKey: z.string().min(1),
  startDate: z.string().min(10),
  endDate: z.string().min(10),
  titleKey: z.string().min(1),
  descriptionKey: z.string().min(1),
  params: z.record(z.string(), z.union([z.string(), z.number()])),
  targetValue: z.number().min(1),
  currentValue: z.number().min(0),
  progressPercentage: z.number().min(0).max(100),
  unit: missionUnitSchema,
  status: missionLifecycleStatusSchema,
  subjectId: idSchema.optional(),
  subjectName: z.string().optional(),
  subjectColorKey: subjectColorSchema.optional(),
  topicId: idSchema.optional(),
  topicTitle: z.string().optional(),
  timetableOccurrenceId: idSchema.optional(),
  baselineTopicCompletedCount: z.number().optional(),
  actionRoute: z.string().min(1),
  actionLabelKey: z.string().min(1),
  secondaryRoute: z.string().optional(),
  secondaryLabelKey: z.string().optional(),
  createdAt: isoDateTimeSchema,
  completedAt: isoDateTimeSchema.optional(),
  updatedAt: isoDateTimeSchema,
});

export const missionInstanceListSchema: z.ZodType<MissionInstance[]> = z.array(
  missionInstanceSchema,
);

export const thresholdQualificationModeSchema = z.enum([
  'unconfigured',
  'custom_minutes',
  'daily_goal',
]);

export const consistencyPreferencesSchema: z.ZodType<ConsistencyPreferences> =
  z.object({
    userId: idSchema,
    thresholdMode: thresholdQualificationModeSchema,
    customThresholdMinutes: z.number().min(1).max(720),
    preferredStudyDays: z.array(z.number().int().min(1).max(7)),
    restDays: z.array(z.number().int().min(1).max(7)),
    comebackTriggerMissedDays: z.number().int().min(1).max(14),
    dismissedRecommendationIds: z.array(z.string()),
    notifiedEventKeys: z.array(z.string()),
    updatedAt: isoDateTimeSchema,
  });

export const comebackStatusSchema = z.enum([
  'inactive',
  'active',
  'completed',
  'dismissed',
]);

export const comebackModeStateSchema: z.ZodType<ComebackModeState> = z.object({
  userId: idSchema,
  status: comebackStatusSchema,
  activatedAtDate: z.string().nullable(),
  dismissedForDate: z.string().nullable(),
  durationEligibleDays: z.number().int().min(1).max(7),
  targetReductionRatio: z.number().min(0.25).max(0.9),
  comebackDailyTargetMinutes: z.number().min(10).max(600),
  normalDailyTargetSnapshotMinutes: z.number().min(0).max(960),
  eligibleDatesInWindow: z.array(z.string()),
  updatedAt: isoDateTimeSchema,
});

export const motivationalNotificationItemSchema: z.ZodType<MotivationalNotificationItem> =
  z.object({
    id: z.string().min(1),
    eventKey: z.string().min(1),
    titleKey: z.string().min(1),
    descriptionKey: z.string().min(1),
    params: z.record(z.string(), z.union([z.string(), z.number()])),
    timestamp: isoDateTimeSchema,
    read: z.boolean(),
    route: z.string().optional(),
  });

export const motivationalNotificationListSchema: z.ZodType<
  MotivationalNotificationItem[]
> = z.array(motivationalNotificationItemSchema);
