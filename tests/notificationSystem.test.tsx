import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as supabaseClientModule from '@/lib/supabase/client';
import { renderRoute } from './renderRoute';
import { notificationRepository } from '@/services/repositories';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import {
  fetchAdminBroadcastCampaigns,
  sendAdminBroadcast,
} from '@/services/admin/adminNotificationService';
import type { NotificationItem } from '@/types/notification';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';

describe('ZUSTUDY Notification System Redesign', () => {

  beforeEach(async () => {
    vi.restoreAllMocks();
    // Broadcast fixtures target locally seeded synthetic students, never the
    // configured remote Supabase project.
    vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(false);
    await notificationRepository.clearAll();
    useNotificationStore.setState({
      notifications: [],
      reminders: [],
      dailyDigests: [],
      weeklyDigests: [],
    });
    // Set authenticated admin in both authStore and adminStore
    const adminUser: AuthenticatedUserSummary = {
      id: 'admin-001',
      email: 'sharshitsingh007@gmail.com',
      fullName: 'Harshit Singh',
      avatarUrl: null,
      emailVerified: true,
      provider: 'email',
      createdAt: new Date().toISOString(),
      lastSignInAt: new Date().toISOString(),
    };
    useAuthStore.setState({
      status: 'authenticated',
      user: adminUser,
    });

    useAdminStore.setState({
      isAdmin: true,
      adminRole: 'super_admin',
      adminEmail: 'sharshitsingh007@gmail.com',
      adminUserId: 'admin-001',
      authCheckStatus: 'authorized',
      isCheckingAuth: false,
    });
  });


  describe('1. Navbar Notification Icon & Badge Rules', () => {
    it('Case 0 unread: Badge is completely hidden (never displays 0)', async () => {
      // 0 unread
      await notificationRepository.saveNotifications([]);
      renderRoute('/app/dashboard');

      const bellBtn = await screen.findByTestId('navbar-notification-bell');
      expect(bellBtn).toBeInTheDocument();
      // Badge must NOT exist
      expect(screen.queryByTestId('navbar-notification-badge')).not.toBeInTheDocument();
    });

    it('Case 1 to 9 unread: Displays exact unread count (e.g. 1, 5, 9)', async () => {
      const items: NotificationItem[] = Array.from({ length: 5 }, (_, i) => ({
        id: `notif-badge-${i}`,
        type: 'study_session',
        category: 'study_reminders',
        title: `Test Alert ${i}`,
        message: `Description ${i}`,
        createdAt: new Date(Date.now() - i * 60000).toISOString(),
        readAt: null,
        isRead: false,
        priority: 'normal',
        deduplicationKey: `dedup_badge_${i}`,
      }));

      await notificationRepository.saveNotifications(items);
      renderRoute('/app/dashboard');

      const badge = await screen.findByTestId('navbar-notification-badge');
      expect(badge).toBeInTheDocument();
      expect(badge.textContent).toBe('5');
    });

    it('Case > 9 unread: Displays 9+ when count exceeds 9 (e.g. 10 or 15)', async () => {
      const items: NotificationItem[] = Array.from({ length: 12 }, (_, i) => ({
        id: `notif-over-nine-${i}`,
        type: 'admin_broadcast',
        category: 'admin_broadcast',
        title: `Broadcast ${i}`,
        message: `Announcement details ${i}`,
        createdAt: new Date(Date.now() - i * 60000).toISOString(),
        readAt: null,
        isRead: false,
        priority: 'important',
        deduplicationKey: `dedup_over_nine_${i}`,
      }));

      await notificationRepository.saveNotifications(items);
      renderRoute('/app/dashboard');

      const badge = await screen.findByTestId('navbar-notification-badge');
      expect(badge).toBeInTheDocument();
      expect(badge.textContent).toBe('9+');
    });
  });

  describe('2. Student Notification Panel & Auto-Mark-as-Read on Open', () => {
    it('Merely loading the app does NOT mark notifications read', async () => {
      await notificationRepository.saveNotifications([
        {
          id: 'notif-unread-1',
          type: 'revision_due',
          category: 'revision_reminders',
          title: 'Revision Due Today',
          message: 'You have 5 questions due for spaced repetition.',
          createdAt: new Date().toISOString(),
          readAt: null,
          isRead: false,
          priority: 'important',
          deduplicationKey: 'dedup_rev_due',
        },
      ]);

      renderRoute('/app/dashboard');
      // Badge should show 1
      const badge = await screen.findByTestId('navbar-notification-badge');
      expect(badge.textContent).toBe('1');

      // In repository and store, isRead is still false
      const list = await notificationRepository.getNotifications();
      expect(list[0]?.isRead).toBe(false);
    });

    it('Explicitly opening the notification panel by clicking bell marks all unread as read and clears badge', async () => {
      await notificationRepository.saveNotifications([
        {
          id: 'notif-unread-auto',
          type: 'admin_broadcast',
          category: 'admin_broadcast',
          title: 'Official Notification: SSC Exam Schedule',
          message: 'Exam schedule has been updated.',
          createdAt: new Date().toISOString(),
          readAt: null,
          isRead: false,
          priority: 'important',
          deduplicationKey: 'dedup_official_schedule',
        },
      ]);

      renderRoute('/app/dashboard');
      const bellBtn = await screen.findByTestId('navbar-notification-bell');
      expect(await screen.findByTestId('navbar-notification-badge')).toBeInTheDocument();

      // Click bell to open panel
      fireEvent.click(bellBtn);

      // Panel opens
      expect(await screen.findByTestId('notification-panel')).toBeInTheDocument();

      // Store and repository should now have isRead: true
      await waitFor(() => {
        const notifs = useNotificationStore.getState().notifications;
        expect(notifs.find((n) => n.id === 'notif-unread-auto')?.isRead).toBe(true);
      });

      // Navbar badge is now cleared/hidden
      await waitFor(() => {
        expect(screen.queryByTestId('navbar-notification-badge')).not.toBeInTheDocument();
      });
    });

    it('Clicking notification with actionUrl navigates to destination route', async () => {
      await notificationRepository.saveNotifications([
        {
          id: 'notif-with-link',
          type: 'study_session',
          category: 'study_reminders',
          title: 'Start Practice Session',
          message: 'Practice Quantitative Aptitude now.',
          actionUrl: '/app/notifications',
          createdAt: new Date().toISOString(),
          readAt: null,
          isRead: false,
          priority: 'normal',
          deduplicationKey: 'dedup_notifications_link',
        },
      ]);

      renderRoute('/app/dashboard');
      const bellBtn = await screen.findByTestId('navbar-notification-bell');
      fireEvent.click(bellBtn);

      const itemEl = await screen.findByTestId('notification-panel-item-notif-with-link');
      expect(itemEl).toBeInTheDocument();

      fireEvent.click(itemEl);

      // Destination reached (Notification Centre loads)
      expect(await screen.findByTestId('notification-centre-page')).toBeInTheDocument();
    });
  });



  describe('3. Inbox Retention (Maximum 20 notifications per user)', () => {
    it('Permanently caps user inbox to the 20 newest notifications', async () => {
      // Create 26 notifications with increasing timestamps
      const baseTime = Date.now() - 30 * 60000;
      const twentySixItems: NotificationItem[] = Array.from({ length: 26 }, (_, i) => ({
        id: `notif-retention-${i}`,
        type: 'study_session',
        category: 'study_reminders',
        title: `Study Session #${i}`,
        message: `Message #${i}`,
        createdAt: new Date(baseTime + i * 10000).toISOString(),
        readAt: null,
        isRead: false,
        priority: 'normal',
        deduplicationKey: `dedup_retention_${i}`,
      }));

      // Save to repository
      const saved = await notificationRepository.saveNotifications(twentySixItems);

      // Must be capped at exactly 20
      expect(saved.length).toBe(20);

      // The 6 oldest items (0..5) must be pruned
      const savedIds = new Set(saved.map((n) => n.id));
      expect(savedIds.has('notif-retention-0')).toBe(false);
      expect(savedIds.has('notif-retention-5')).toBe(false);
      // The newest items (25, 24, etc.) must be present
      expect(savedIds.has('notif-retention-25')).toBe(true);
      expect(savedIds.has('notif-retention-24')).toBe(true);
    });
  });

  describe('4. Admin Notification Broadcast Management (/app/admin/notifications)', () => {
    it('Renders the admin notification broadcast composer and preview', async () => {
      renderRoute('/app/admin/notifications');

      expect(await screen.findByTestId('admin-notifications-page')).toBeInTheDocument();
      expect(screen.getByTestId('broadcast-title-input')).toBeInTheDocument();
      expect(screen.getByTestId('broadcast-message-input')).toBeInTheDocument();
      expect(screen.getByTestId('broadcast-preview-item')).toBeInTheDocument();
      expect(screen.getByTestId('target-mode-single')).toBeInTheDocument();
      expect(screen.getByTestId('target-mode-multiple')).toBeInTheDocument();
      expect(screen.getByTestId('target-mode-all')).toBeInTheDocument();
    });

    it('Dispatches a broadcast to a single user and records campaign history', async () => {
      const result = await sendAdminBroadcast({
        title: 'Special Mock Test Scheduled',
        message: 'A live mock test will begin tomorrow at 10:00 AM.',
        targetMode: 'single',
        targetUserIds: ['usr-student-001'],
        actionUrl: '/app/practice',
        priority: 'important',
        adminEmail: 'sharshitsingh007@gmail.com',
      });

      expect(result.success).toBe(true);
      expect(result.deliveredCount).toBe(1);
      expect(result.campaign.title).toBe('Special Mock Test Scheduled');
      expect(result.campaign.actionUrl).toBe('/app/practice');

      // Verify campaign was saved to admin campaign history
      const history = await fetchAdminBroadcastCampaigns();
      expect(history.length).toBeGreaterThanOrEqual(1);
      expect(history[0]?.title).toBe('Special Mock Test Scheduled');
    });

    it('Broadcasting to all users requires explicit confirmation dialog in UI', async () => {
      renderRoute('/app/admin/notifications');

      await screen.findByTestId('admin-notifications-page');

      // Target mode: all
      const allModeBtn = screen.getByTestId('target-mode-all');
      fireEvent.click(allModeBtn);

      // Fill title & message
      const titleInput = screen.getByTestId('broadcast-title-input');
      const msgInput = screen.getByTestId('broadcast-message-input');

      fireEvent.change(titleInput, {
        target: { value: 'All Users Announcement: Maintenance Update' },
      });
      fireEvent.change(msgInput, {
        target: { value: 'Platform update will occur at midnight.' },
      });

      // Click submit
      const submitBtn = screen.getByTestId('broadcast-submit-button');
      fireEvent.click(submitBtn);

      // Confirmation dialog MUST appear
      const confirmDialog = await screen.findByTestId('all-users-confirm-dialog');
      expect(confirmDialog).toBeInTheDocument();
      expect(screen.getByText(/Send notification to all users\?/i)).toBeInTheDocument();

      // Click confirm broadcast button
      const confirmBtn = screen.getByTestId('confirm-all-broadcast-button');
      fireEvent.click(confirmBtn);

      // Post-send summary should appear
      await waitFor(() => {
        expect(screen.getByTestId('broadcast-delivery-summary')).toBeInTheDocument();
      });
    });
  });
});
