import { ROUTES } from '@/lib/constants/routes';
import { create } from 'zustand';
import type {
  DailyStudyDigestRecord,
  NotificationItem,
  NotificationPreferences,
  StudyReminderItem,
  WeeklyStudyDigestRecord,
} from '@/types/notification';
import {
  createDefaultNotificationPreferences,
  notificationRepository,
} from '@/services/repositories';
import {
  focusSessionRepository,
  gamificationRepository,
  goalRepository,
  missionRepository,
  quizAttemptRepository,
  revisionRepository,
  timetableRepository,
} from '@/services/repositories';
import { isQuietHoursActive, synthesizeDailyDigest } from '@/services/notifications/digestEngine';
import { resolveEffectiveStudentUserId } from '@/services/student/localUserOwnership';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { getActiveStorageUserNamespace } from '@/services/storage/versionedStore';
import {
  fetchSocialInboxForUser,
  markSocialNotificationRead,
  markAllSocialNotificationsRead,
  deleteSocialNotification,
  clearSocialNotifications,
} from '@/services/notifications/socialInboxService';

interface NotificationStoreState {
  notifications: NotificationItem[];
  reminders: StudyReminderItem[];
  dailyDigests: DailyStudyDigestRecord[];
  weeklyDigests: WeeklyStudyDigestRecord[];
  preferences: NotificationPreferences;
  activeDailyDigest: DailyStudyDigestRecord | null;
  isDailyDigestModalOpen: boolean;
  isLoading: boolean;

  // Lifecycle
  loadAll: () => Promise<void>;
  syncNotificationsFromModules: () => Promise<void>;
  syncSocialInbox: (userId?: string) => Promise<void>;

  // Notification actions
  addNotification: (item: NotificationItem) => Promise<void>;
  addAchievementUnlocks: (userId: string, items: { id: string; name: string; xp: number }[]) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;


  // Reminder actions
  dismissReminder: (reminderId: string) => Promise<void>;
  snoozeReminder: (reminderId: string, minutes: number) => Promise<void>;

  // Digest actions
  openDailyDigestModal: (digest?: DailyStudyDigestRecord) => void;
  closeDailyDigestModal: () => void;
  generateTodayDigest: () => Promise<DailyStudyDigestRecord>;

  // Preferences
  updatePreferences: (patch: Partial<NotificationPreferences>) => Promise<void>;
}

export const useNotificationStore = create<NotificationStoreState>((set, get) => ({
  notifications: [],
  reminders: [],
  dailyDigests: [],
  weeklyDigests: [],
  preferences: createDefaultNotificationPreferences(),
  activeDailyDigest: null,
  isDailyDigestModalOpen: false,
  isLoading: false,

  loadAll: async () => {
    set({ isLoading: true });
    try {
      const [notifs, rems, daily, weekly, prefs] = await Promise.all([
        notificationRepository.getNotifications(),
        notificationRepository.getReminders(),
        notificationRepository.getDailyDigests(),
        notificationRepository.getWeeklyDigests(),
        notificationRepository.getPreferences(),
      ]);

      set({
        notifications: notifs,
        reminders: rems,
        dailyDigests: daily,
        weeklyDigests: weekly,
        preferences: prefs,
        isLoading: false,
      });

      // Synchronize events into notifications deterministically
      await get().syncNotificationsFromModules();
      await get().syncSocialInbox();
    } catch {
      set({ isLoading: false });
    }
  },

  syncNotificationsFromModules: async () => {
    try {
      const prefs = get().preferences;
      if (!prefs.inAppNotificationsEnabled) return;

      const now = new Date();
      const todayKey = now.toISOString().slice(0, 10);
      const existing = await notificationRepository.getNotifications();
      const existingKeys = new Set(existing.map((n) => n.deduplicationKey));
      const newItems: NotificationItem[] = [];

      // 1. Revision Schedules check
      if (prefs.revisionRemindersEnabled) {
        const schedules = await revisionRepository.getSchedules();
        const dueCount = schedules.filter(
          (s) => s.status === 'due' || (s.dueDate <= todayKey && s.status !== 'mastered'),
        ).length;
        const overdueCount = schedules.filter(
          (s) => s.dueDate < todayKey && s.status !== 'mastered',
        ).length;

        if (dueCount > 0) {
          const dedupKey = `notif_due_revision_${todayKey}`;
          if (!existingKeys.has(dedupKey)) {
            newItems.push({
              id: dedupKey,
              type: 'revision_due',
              category: 'revision_reminders',
              titleKey: 'notif.revision_due.title',
              descriptionKey: 'notif.revision_due.desc',
              params: { count: dueCount },
              createdAt: now.toISOString(),
              readAt: null,
              isRead: false,
              priority: 'important',
              actionLabelKey: 'reminders.action.open',
              actionUrl: '/app/revision/due',
              deduplicationKey: dedupKey,
            });
            existingKeys.add(dedupKey);
          }
        }

        if (overdueCount > 0) {
          const dedupKey = `notif_overdue_revision_${todayKey}`;
          if (!existingKeys.has(dedupKey)) {
            newItems.push({
              id: dedupKey,
              type: 'revision_overdue',
              category: 'revision_reminders',
              titleKey: 'notif.revision_overdue.title',
              descriptionKey: 'notif.revision_overdue.desc',
              params: { count: overdueCount },
              createdAt: now.toISOString(),
              readAt: null,
              isRead: false,
              priority: 'important',
              actionLabelKey: 'reminders.action.open',
              actionUrl: '/app/revision/due',
              deduplicationKey: dedupKey,
            });
            existingKeys.add(dedupKey);
          }
        }
      }

      // 2. Timetable upcoming session blocks
      if (prefs.timetableRemindersEnabled && !isQuietHoursActive(prefs, now)) {
        const blocks = await timetableRepository.getMasterBlocks(DEMO_USER_ID);
        const todayBlocks = blocks.filter((b) => b.date === todayKey && b.status !== 'skipped');

        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        for (const block of todayBlocks) {
          const [sH, sM] = block.startTime.split(':').map(Number);
          const startMinutes = (sH ?? 0) * 60 + (sM ?? 0);
          const diff = startMinutes - currentMinutes;

          // If session starts in the next 30 minutes
          if (diff >= 0 && diff <= 30) {
            const dedupKey = `notif_session_${block.id}_${todayKey}`;
            if (!existingKeys.has(dedupKey)) {
              newItems.push({
                id: dedupKey,
                type: 'study_session',
                category: 'study_reminders',
                titleKey: 'notif.study_session.title',
                descriptionKey: 'notif.study_session.desc',
                params: {
                  subject: block.subjectName || 'Study Session',
                  minutes: diff,
                },
                createdAt: now.toISOString(),
                readAt: null,
                isRead: false,
                priority: 'important',
                actionLabelKey: 'reminders.action.open',
                actionUrl: `/app/focus?subjectId=${block.subjectId}`,
                sourceEntityId: block.id,
                deduplicationKey: dedupKey,
              });
              existingKeys.add(dedupKey);
            }
          }
        }
      }

      if (newItems.length > 0) {
        const merged = [...newItems, ...existing];
        const saved = await notificationRepository.saveNotifications(merged);
        set({ notifications: saved });
      }
    } catch {
      // ignore
    }
  },

  syncSocialInbox: async (userId) => {
    const currentUserId = getActiveStorageUserNamespace();
    const recipientId = userId ?? currentUserId;
    if (!recipientId || recipientId !== currentUserId) return;
    // Always use the current scoped store. The server is authoritative for
    // social notifications so cleared messages stay cleared after refresh.
    try {
      const rows = await fetchSocialInboxForUser(recipientId);
      if (getActiveStorageUserNamespace() !== recipientId) return;
      const socialItems: NotificationItem[] = rows.map((row) => ({
        id: 'social_' + row.id,
        type: row.source_type,
        category: 'community',
        title: row.title,
        message: row.body,
        createdAt: row.created_at,
        readAt: row.read_at,
        isRead: row.is_read,
        priority: 'important',
        actionUrl: row.action_url,
        sourceEntityId: row.source_id,
        deduplicationKey: 'social_' + row.id,
      }));
      const socialIds = new Set(socialItems.map((item) => item.id));
      const existing = await notificationRepository.getNotifications();
      if (getActiveStorageUserNamespace() !== recipientId) return;
      const retained = existing.filter((item) =>
        !item.id.startsWith('social_') || socialIds.has(item.id),
      ).filter((item) => !socialIds.has(item.id));
      const saved = await notificationRepository.saveNotifications([
        ...socialItems, ...retained,
      ]);
      if (getActiveStorageUserNamespace() === recipientId) {
        set({ notifications: saved });
      }
    } catch (error) {
      // A missing migration or offline browser must never suppress local
      // reminders or break the Notification Center.
      console.warn('[notifications] Social inbox synchronization failed:', error);
    }
  },

  addAchievementUnlocks: async (userId, items) => {
    if (resolveEffectiveStudentUserId() !== userId) return;
    const [existing, prefs] = await Promise.all([notificationRepository.getNotifications(), notificationRepository.getPreferences()]);
    if (resolveEffectiveStudentUserId() !== userId || !prefs.inAppNotificationsEnabled || !prefs.gamificationRemindersEnabled) return;
    const keys = new Set(existing.map(n => n.deduplicationKey));
    const fresh: NotificationItem[] = [];
    for (const item of items) {
      const id = `achievement_unlock_${item.id}`;
      if (keys.has(id)) continue;
      keys.add(id);
      fresh.push({ id, type: 'achievement_unlocked', category: 'achievements_rewards',
        titleKey: 'gamification.notifications.achievementUnlockedTitle',
        descriptionKey: 'gamification.notifications.achievementUnlockedDesc',
        params: { name: item.name, xp: item.xp }, createdAt: new Date().toISOString(),
        readAt: null, isRead: false, priority: 'normal', actionUrl: `${ROUTES.achievements}?highlight=${encodeURIComponent(item.id)}`,
        sourceEntityId: item.id, deduplicationKey: id });
    }
    if (!fresh.length) return;
    const saved = await notificationRepository.saveNotifications([...fresh, ...existing].slice(0, 20));
    if (resolveEffectiveStudentUserId() === userId) set({ notifications: saved });
  },

  addNotification: async (item: NotificationItem) => {
    const existing = get().notifications;
    const dedupKey = item.deduplicationKey || item.id;
    const filtered = existing.filter((n) => (n.deduplicationKey || n.id) !== dedupKey);
    const next = [item, ...filtered]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20);
    const saved = await notificationRepository.saveNotifications(next);
    set({ notifications: saved });
  },

  markAsRead: async (id: string) => {

    const next = get().notifications.map((n) =>
      n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
    );
    await notificationRepository.saveNotifications(next);
    set({ notifications: next });
    if (id.startsWith('social_')) {
      try { await markSocialNotificationRead(id.slice(7)); }
      catch (err) { console.warn('[notifications] Could not update read status:', err); }
    }
  },

  markAllAsRead: async () => {
    const next = get().notifications.map((n) => ({
      ...n,
      isRead: true,
      readAt: n.readAt || new Date().toISOString(),
    }));
    await notificationRepository.saveNotifications(next);
    set({ notifications: next });
    const userId = getActiveStorageUserNamespace();
    if (userId) {
      try { await markAllSocialNotificationsRead(userId); }
      catch (err) { console.warn('[notifications] Could not mark remote inbox as read:', err); }
    }
  },

  deleteNotification: async (id: string) => {
    const next = get().notifications.filter((n) => n.id !== id);
    await notificationRepository.saveNotifications(next);
    set({ notifications: next });
    if (id.startsWith('social_')) {
      try { await deleteSocialNotification(id.slice(7)); }
      catch (err) { console.warn('[notifications] Could not delete remote notification:', err); }
    }
  },

  clearAllNotifications: async () => {
    await notificationRepository.saveNotifications([]);
    set({ notifications: [] });
    const userId = getActiveStorageUserNamespace();
    if (userId) {
      try { await clearSocialNotifications(userId); }
      catch (err) { console.warn('[notifications] Could not clear remote inbox:', err); }
    }
  },

  dismissReminder: async (reminderId: string) => {
    const next = get().reminders.map((r) =>
      r.id === reminderId
        ? { ...r, status: 'dismissed' as const, dismissedAt: new Date().toISOString() }
        : r,
    );
    await notificationRepository.saveReminders(next);
    set({ reminders: next });
  },

  snoozeReminder: async (reminderId: string, minutes: number) => {
    const snoozeUntil = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    const next = get().reminders.map((r) =>
      r.id === reminderId
        ? { ...r, status: 'snoozed' as const, snoozedUntil: snoozeUntil }
        : r,
    );
    await notificationRepository.saveReminders(next);
    set({ reminders: next });
  },

  openDailyDigestModal: (digest?: DailyStudyDigestRecord) => {
    if (digest) {
      set({ activeDailyDigest: digest, isDailyDigestModalOpen: true });
    } else {
      void get()
        .generateTodayDigest()
        .then((gen) => {
          set({ activeDailyDigest: gen, isDailyDigestModalOpen: true });
        });
    }
  },

  closeDailyDigestModal: () => {
    set({ isDailyDigestModalOpen: false, activeDailyDigest: null });
  },

  generateTodayDigest: async () => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const [sessions, blocks, attempts, schedules, goals, missions, ledger, achievements] =
      await Promise.all([
        focusSessionRepository.getRecordedSessions(),
        timetableRepository.getMasterBlocks(DEMO_USER_ID),
        quizAttemptRepository.getAll(),
        revisionRepository.getSchedules(),
        goalRepository.getGoals(DEMO_USER_ID),
        missionRepository.getAllMissions(DEMO_USER_ID),
        gamificationRepository.getLedger(DEMO_USER_ID),
        gamificationRepository.getUnlockedAchievements(DEMO_USER_ID),
      ]);

    const xpToday = ledger
      .filter((t) => t.localDateKey === todayKey)
      .reduce((sum, t) => sum + t.totalXp, 0);

    const masteredCount = schedules.filter((s) => s.status === 'mastered').length;

    const digest = synthesizeDailyDigest({
      dateKey: todayKey,
      sessions,
      timetableBlocks: blocks,
      quizAttempts: attempts,
      dueSchedules: schedules,
      masteredSchedulesCount: masteredCount,
      goals,
      missions,
      currentStreakDays: 1,
      xpToday,
      unlockedAchievementsCount: achievements.length,
    });

    const existingDigests = await notificationRepository.getDailyDigests();
    const filtered = existingDigests.filter((d) => d.dateKey !== todayKey);
    const updated = [digest, ...filtered];
    await notificationRepository.saveDailyDigests(updated);
    set({ dailyDigests: updated, activeDailyDigest: digest });
    return digest;
  },

  updatePreferences: async (patch: Partial<NotificationPreferences>) => {
    const next = await notificationRepository.savePreferences({
      ...get().preferences,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    set({ preferences: next });
  },
}));
