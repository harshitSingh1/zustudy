import { DEMO_USER_ID } from '@/lib/constants/app';
import type { NotificationRepository } from '@/services/repositories/interfaces/NotificationRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type {
  DailyStudyDigestRecord,
  NotificationItem,
  NotificationPreferences,
  StudyReminderItem,
  WeeklyStudyDigestRecord,
} from '@/types/notification';

export function createDefaultNotificationPreferences(): NotificationPreferences {
  return {
    inAppNotificationsEnabled: true,
    browserNotificationsEnabled: false,
    dailyNotificationLimit: 8,
    quietHoursEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
    soundEffectsEnabled: false,
    studyRemindersEnabled: true,
    timetableRemindersEnabled: true,
    goalRemindersEnabled: true,
    revisionRemindersEnabled: true,
    gamificationRemindersEnabled: true,
    dailyDigestEnabled: true,
    weeklyDigestEnabled: true,
    preferredDigestTime: '20:30',
    preferredStudyDays: [1, 2, 3, 4, 5, 6, 7],
    updatedAt: new Date(0).toISOString(),
  };
}

export interface LocalNotificationRepositoryDeps {
  notificationsStore: VersionedStore<NotificationItem[]>;
  remindersStore: VersionedStore<StudyReminderItem[]>;
  dailyDigestsStore: VersionedStore<DailyStudyDigestRecord[]>;
  weeklyDigestsStore: VersionedStore<WeeklyStudyDigestRecord[]>;
  preferencesStore: VersionedStore<NotificationPreferences>;
}

export function createLocalNotificationRepository(
  deps: LocalNotificationRepositoryDeps,
): NotificationRepository {
  const MAX_INBOX_LIMIT = 20;

  return {
    async getNotifications(userId = DEMO_USER_ID): Promise<NotificationItem[]> {
      void userId;
      const stored = deps.notificationsStore.read();
      if (!stored) return [];
      const seen = new Set<string>();
      const deduplicated: NotificationItem[] = [];
      for (const item of stored) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      return deduplicated
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, MAX_INBOX_LIMIT);
    },

    async saveNotifications(
      items: NotificationItem[],
      userId = DEMO_USER_ID,
    ): Promise<NotificationItem[]> {
      void userId;
      const seen = new Set<string>();
      const deduplicated: NotificationItem[] = [];
      for (const item of items) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      const sorted = deduplicated.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      const trimmed = sorted.slice(0, MAX_INBOX_LIMIT);
      deps.notificationsStore.write(trimmed);
      return trimmed;
    },


    async getReminders(userId = DEMO_USER_ID): Promise<StudyReminderItem[]> {
      void userId;
      const stored = deps.remindersStore.read();
      if (!stored) return [];
      const seen = new Set<string>();
      const deduplicated: StudyReminderItem[] = [];
      for (const item of stored) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      return deduplicated;
    },

    async saveReminders(
      items: StudyReminderItem[],
      userId = DEMO_USER_ID,
    ): Promise<StudyReminderItem[]> {
      void userId;
      const seen = new Set<string>();
      const deduplicated: StudyReminderItem[] = [];
      for (const item of items) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      const trimmed = deduplicated.slice(0, 50);
      deps.remindersStore.write(trimmed);
      return trimmed;
    },

    async getDailyDigests(
      userId = DEMO_USER_ID,
    ): Promise<DailyStudyDigestRecord[]> {
      void userId;
      const stored = deps.dailyDigestsStore.read();
      if (!stored) return [];
      const seen = new Set<string>();
      const deduplicated: DailyStudyDigestRecord[] = [];
      for (const item of stored) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      return deduplicated.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    },

    async saveDailyDigests(
      digests: DailyStudyDigestRecord[],
      userId = DEMO_USER_ID,
    ): Promise<DailyStudyDigestRecord[]> {
      void userId;
      const seen = new Set<string>();
      const deduplicated: DailyStudyDigestRecord[] = [];
      for (const item of digests) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      const trimmed = deduplicated.slice(0, 30);
      deps.dailyDigestsStore.write(trimmed);
      return trimmed;
    },

    async getWeeklyDigests(
      userId = DEMO_USER_ID,
    ): Promise<WeeklyStudyDigestRecord[]> {
      void userId;
      const stored = deps.weeklyDigestsStore.read();
      if (!stored) return [];
      const seen = new Set<string>();
      const deduplicated: WeeklyStudyDigestRecord[] = [];
      for (const item of stored) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      return deduplicated.sort((a, b) => b.weekKey.localeCompare(a.weekKey));
    },

    async saveWeeklyDigests(
      digests: WeeklyStudyDigestRecord[],
      userId = DEMO_USER_ID,
    ): Promise<WeeklyStudyDigestRecord[]> {
      void userId;
      const seen = new Set<string>();
      const deduplicated: WeeklyStudyDigestRecord[] = [];
      for (const item of digests) {
        if (!item || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        deduplicated.push(item);
      }
      const trimmed = deduplicated.slice(0, 12);
      deps.weeklyDigestsStore.write(trimmed);
      return trimmed;
    },

    async getPreferences(
      userId = DEMO_USER_ID,
    ): Promise<NotificationPreferences> {
      void userId;
      const stored = deps.preferencesStore.read();
      if (!stored) {
        const defaults = createDefaultNotificationPreferences();
        deps.preferencesStore.write(defaults);
        return defaults;
      }
      return {
        ...createDefaultNotificationPreferences(),
        ...stored,
      };
    },

    async savePreferences(
      prefs: NotificationPreferences,
      userId = DEMO_USER_ID,
    ): Promise<NotificationPreferences> {
      void userId;
      const next: NotificationPreferences = {
        ...prefs,
        updatedAt: new Date().toISOString(),
      };
      deps.preferencesStore.write(next);
      return next;
    },

    async clearAll(userId = DEMO_USER_ID): Promise<void> {
      void userId;
      deps.notificationsStore.clear();
      deps.remindersStore.clear();
      deps.dailyDigestsStore.clear();
      deps.weeklyDigestsStore.clear();
      deps.preferencesStore.clear();
    },
  };
}
