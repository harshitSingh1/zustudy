import { z } from 'zod';
import type {
  DailyStudyDigestRecord,
  NotificationItem,
  NotificationPreferences,
  StudyReminderItem,
  WeeklyStudyDigestRecord,
} from '@/types/notification';

export const notificationItemSchema: z.ZodType<NotificationItem> = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  category: z.enum([
    'study_reminders',
    'timetable_updates',
    'focus_sessions',
    'practice_quizzes',
    'revision_reminders',
    'goals_missions',
    'streaks_consistency',
    'xp_levels',
    'achievements_rewards',
    'community',
    'system_account',
    'daily_digest',
    'admin_broadcast',
    'announcement',
  ]),
  titleKey: z.string().optional(),
  descriptionKey: z.string().optional(),
  title: z.string().optional(),
  message: z.string().optional(),
  senderAdminEmail: z.string().optional(),
  params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
  isRead: z.boolean(),
  priority: z.enum(['info', 'normal', 'important']),
  actionLabelKey: z.string().optional(),
  actionUrl: z.string().optional(),
  sourceEntityId: z.string().optional(),
  deduplicationKey: z.string(),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  expiresAt: z.string().optional(),
});

export const notificationItemListSchema: z.ZodType<NotificationItem[]> =
  z.array(notificationItemSchema);


export const studyReminderItemSchema: z.ZodType<StudyReminderItem> = z.object({
  id: z.string().min(1),
  type: z.enum([
    'study_session',
    'daily_goal',
    'revision_due',
    'revision_overdue',
    'weekly_planning',
    'daily_digest',
    'inactivity_comeback',
  ]),
  titleKey: z.string(),
  messageKey: z.string(),
  params: z.record(z.string(), z.union([z.string(), z.number()])),
  scheduledFor: z.string(),
  status: z.enum(['scheduled', 'delivered', 'dismissed', 'snoozed', 'cancelled']),
  sourceEntityId: z.string().optional(),
  deduplicationKey: z.string(),
  createdAt: z.string(),
  deliveredAt: z.string().nullable(),
  dismissedAt: z.string().nullable(),
  snoozedUntil: z.string().nullable(),
  actionUrl: z.string().optional(),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export const studyReminderItemListSchema: z.ZodType<StudyReminderItem[]> =
  z.array(studyReminderItemSchema);

export const dailyStudyDigestRecordSchema: z.ZodType<DailyStudyDigestRecord> =
  z.object({
    id: z.string().min(1),
    dateKey: z.string(),
    focusMinutesTimer: z.number(),
    focusMinutesManual: z.number(),
    focusSessionsCount: z.number(),
    plannedMinutes: z.number(),
    actualMinutes: z.number(),
    adherencePercentage: z.number(),
    subjectBreakdown: z.array(
      z.object({
        subjectId: z.string(),
        subjectName: z.string(),
        minutes: z.number(),
      }),
    ),
    quizzesCompletedCount: z.number(),
    uniqueQuestionsAttempted: z.number(),
    quizAccuracyPercentage: z.number(),
    questionsRevisedCount: z.number(),
    questionsMasteredCount: z.number(),
    dueRevisionCount: z.number(),
    overdueRevisionCount: z.number(),
    dailyGoalCompleted: z.boolean(),
    missionsCompletedCount: z.number(),
    currentStreakDays: z.number(),
    xpEarned: z.number(),
    unlockedAchievementsCount: z.number(),
    nextScheduledSessionTitle: z.string().optional(),
    nextScheduledSessionTime: z.string().optional(),
    motivationalMessageKey: z.string(),
    createdAt: z.string(),
  });

export const dailyStudyDigestRecordListSchema: z.ZodType<
  DailyStudyDigestRecord[]
> = z.array(dailyStudyDigestRecordSchema);

export const weeklyStudyDigestRecordSchema: z.ZodType<WeeklyStudyDigestRecord> =
  z.object({
    id: z.string().min(1),
    weekKey: z.string(),
    startDateKey: z.string(),
    endDateKey: z.string(),
    totalFocusMinutes: z.number(),
    dailyAverageMinutes: z.number(),
    plannedMinutes: z.number(),
    actualMinutes: z.number(),
    adherencePercentage: z.number(),
    quizzesCompletedCount: z.number(),
    questionsRevisedCount: z.number(),
    goalsAchievedCount: z.number(),
    totalXpEarned: z.number(),
    newAchievementsCount: z.number(),
    topSubjectNames: z.array(z.string()),
    streakDays: z.number(),
    summaryMessageKey: z.string(),
    createdAt: z.string(),
  });

export const weeklyStudyDigestRecordListSchema: z.ZodType<
  WeeklyStudyDigestRecord[]
> = z.array(weeklyStudyDigestRecordSchema);

export const notificationPreferencesSchema: z.ZodType<NotificationPreferences> =
  z.object({
    inAppNotificationsEnabled: z.boolean(),
    browserNotificationsEnabled: z.boolean(),
    dailyNotificationLimit: z.number().min(1).max(50),
    quietHoursEnabled: z.boolean(),
    quietHoursStart: z.string(),
    quietHoursEnd: z.string(),
    soundEffectsEnabled: z.boolean(),
    studyRemindersEnabled: z.boolean(),
    timetableRemindersEnabled: z.boolean(),
    goalRemindersEnabled: z.boolean(),
    revisionRemindersEnabled: z.boolean(),
    gamificationRemindersEnabled: z.boolean(),
    dailyDigestEnabled: z.boolean(),
    weeklyDigestEnabled: z.boolean(),
    preferredDigestTime: z.string(),
    preferredStudyDays: z.array(z.number()),
    updatedAt: z.string(),
  });
