import type { Id } from '@/types/common';
import type {
  DailyStudyDigestRecord,
  NotificationItem,
  NotificationPreferences,
  StudyReminderItem,
  WeeklyStudyDigestRecord,
} from '@/types/notification';

export interface NotificationRepository {
  getNotifications(userId?: Id): Promise<NotificationItem[]>;
  saveNotifications(
    items: NotificationItem[],
    userId?: Id,
  ): Promise<NotificationItem[]>;
  getReminders(userId?: Id): Promise<StudyReminderItem[]>;
  saveReminders(
    items: StudyReminderItem[],
    userId?: Id,
  ): Promise<StudyReminderItem[]>;
  getDailyDigests(userId?: Id): Promise<DailyStudyDigestRecord[]>;
  saveDailyDigests(
    digests: DailyStudyDigestRecord[],
    userId?: Id,
  ): Promise<DailyStudyDigestRecord[]>;
  getWeeklyDigests(userId?: Id): Promise<WeeklyStudyDigestRecord[]>;
  saveWeeklyDigests(
    digests: WeeklyStudyDigestRecord[],
    userId?: Id,
  ): Promise<WeeklyStudyDigestRecord[]>;
  getPreferences(userId?: Id): Promise<NotificationPreferences>;
  savePreferences(
    prefs: NotificationPreferences,
    userId?: Id,
  ): Promise<NotificationPreferences>;
  clearAll(userId?: Id): Promise<void>;
}
