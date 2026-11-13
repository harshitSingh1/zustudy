import type { Id, IsoDateTime, LocalDate } from '@/types/common';

export type NotificationCategory =
  | 'study_reminders'
  | 'timetable_updates'
  | 'focus_sessions'
  | 'practice_quizzes'
  | 'revision_reminders'
  | 'goals_missions'
  | 'streaks_consistency'
  | 'xp_levels'
  | 'achievements_rewards'
  | 'community'
  | 'system_account'
  | 'daily_digest'
  | 'admin_broadcast'
  | 'announcement';

export type NotificationPriority = 'info' | 'normal' | 'important';

export const MAX_NOTIFICATION_INBOX_LIMIT = 20;

export interface NotificationItem {
  id: Id;
  type: string;
  category: NotificationCategory;
  titleKey?: string;
  descriptionKey?: string;
  title?: string;
  message?: string;
  senderAdminEmail?: string;
  params?: Record<string, string | number>;
  createdAt: IsoDateTime;
  readAt: IsoDateTime | null;
  isRead: boolean;
  priority: NotificationPriority;
  actionLabelKey?: string;
  actionUrl?: string; // validated internal route like /app/revision/due
  sourceEntityId?: string;
  deduplicationKey: string;
  metadata?: Record<string, string | number | boolean>;
  expiresAt?: IsoDateTime;
}

export type NotificationTargetMode = 'single' | 'multiple' | 'all';

export interface AdminNotificationCampaign {
  id: string;
  title: string;
  message: string;
  targetMode: NotificationTargetMode;
  targetUserIds?: string[];
  targetUserEmails?: string[];
  actionUrl?: string;
  priority: NotificationPriority;
  createdByAdminEmail: string;
  createdAt: IsoDateTime;
  intendedCount: number;
  deliveredCount: number;
  failedCount: number;
  status: 'sent' | 'failed' | 'partial';
}


export type StudyReminderType =
  | 'study_session'
  | 'daily_goal'
  | 'revision_due'
  | 'revision_overdue'
  | 'weekly_planning'
  | 'daily_digest'
  | 'inactivity_comeback';

export type StudyReminderStatus =
  | 'scheduled'
  | 'delivered'
  | 'dismissed'
  | 'snoozed'
  | 'cancelled';

export interface StudyReminderItem {
  id: Id;
  type: StudyReminderType;
  titleKey: string;
  messageKey: string;
  params: Record<string, string | number>;
  scheduledFor: IsoDateTime;
  status: StudyReminderStatus;
  sourceEntityId?: string;
  deduplicationKey: string;
  createdAt: IsoDateTime;
  deliveredAt: IsoDateTime | null;
  dismissedAt: IsoDateTime | null;
  snoozedUntil: IsoDateTime | null;
  actionUrl?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface SubjectStudyBreakdownItem {
  subjectId: string;
  subjectName: string;
  minutes: number;
}

export interface DailyStudyDigestRecord {
  id: Id;
  dateKey: LocalDate; // YYYY-MM-DD
  focusMinutesTimer: number;
  focusMinutesManual: number;
  focusSessionsCount: number;
  plannedMinutes: number;
  actualMinutes: number;
  adherencePercentage: number;
  subjectBreakdown: SubjectStudyBreakdownItem[];
  quizzesCompletedCount: number;
  uniqueQuestionsAttempted: number;
  quizAccuracyPercentage: number;
  questionsRevisedCount: number;
  questionsMasteredCount: number;
  dueRevisionCount: number;
  overdueRevisionCount: number;
  dailyGoalCompleted: boolean;
  missionsCompletedCount: number;
  currentStreakDays: number;
  xpEarned: number;
  unlockedAchievementsCount: number;
  nextScheduledSessionTitle?: string;
  nextScheduledSessionTime?: string;
  motivationalMessageKey: string;
  createdAt: IsoDateTime;
}

export interface WeeklyStudyDigestRecord {
  id: Id;
  weekKey: string; // e.g. 2026-W45
  startDateKey: LocalDate;
  endDateKey: LocalDate;
  totalFocusMinutes: number;
  dailyAverageMinutes: number;
  plannedMinutes: number;
  actualMinutes: number;
  adherencePercentage: number;
  quizzesCompletedCount: number;
  questionsRevisedCount: number;
  goalsAchievedCount: number;
  totalXpEarned: number;
  newAchievementsCount: number;
  topSubjectNames: string[];
  streakDays: number;
  summaryMessageKey: string;
  createdAt: IsoDateTime;
}

export interface NotificationPreferences {
  inAppNotificationsEnabled: boolean;
  browserNotificationsEnabled: boolean;
  dailyNotificationLimit: number;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // e.g. "22:00"
  quietHoursEnd: string; // e.g. "07:00"
  soundEffectsEnabled: boolean;
  studyRemindersEnabled: boolean;
  timetableRemindersEnabled: boolean;
  goalRemindersEnabled: boolean;
  revisionRemindersEnabled: boolean;
  gamificationRemindersEnabled: boolean;
  dailyDigestEnabled: boolean;
  weeklyDigestEnabled: boolean;
  preferredDigestTime: string; // e.g. "20:00"
  preferredStudyDays: number[]; // 1=Mon..7=Sun
  updatedAt: IsoDateTime;
}
