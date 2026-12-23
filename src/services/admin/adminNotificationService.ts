import { ROUTES } from '@/lib/constants/routes';
import { z } from 'zod';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { createVersionedStore, type VersionedStore } from '@/services/storage/versionedStore';
import { logAdminAction } from '@/services/admin/adminAuditService';
import { fetchAdminStudents, type AdminStudentSummary } from '@/services/admin/adminUserRepository';
import { notificationRepository } from '@/services/repositories';
import { useNotificationStore } from '@/store/useNotificationStore';
import { DEMO_USER_ID } from '@/lib/constants/app';
import type {
  AdminNotificationCampaign,
  NotificationItem,
  NotificationPriority,
  NotificationTargetMode,
} from '@/types/notification';

const adminNotificationCampaignSchema: z.ZodType<AdminNotificationCampaign> = z.object({
  id: z.string(),
  title: z.string().min(1),
  message: z.string().min(1),
  targetMode: z.enum(['single', 'multiple', 'all']),
  targetUserIds: z.array(z.string()).optional(),
  targetUserEmails: z.array(z.string()).optional(),
  actionUrl: z.string().optional(),
  priority: z.enum(['info', 'normal', 'important']),
  createdByAdminEmail: z.string(),
  createdAt: z.string(),
  intendedCount: z.number(),
  deliveredCount: z.number(),
  failedCount: z.number(),
  status: z.enum(['sent', 'failed', 'partial']),
});

const campaignsListSchema = z.array(adminNotificationCampaignSchema);

const adminCampaignsStore: VersionedStore<AdminNotificationCampaign[]> = createVersionedStore(
  'admin.notification_campaigns',
  1,
  campaignsListSchema,
);

export interface SendBroadcastParams {
  title: string;
  message: string;
  targetMode: NotificationTargetMode;
  targetUserIds?: string[];
  actionUrl?: string;
  priority?: NotificationPriority;
  adminEmail: string;
}

export interface BroadcastResult {
  success: boolean;
  campaign: AdminNotificationCampaign;
  intendedCount: number;
  deliveredCount: number;
  failedCount: number;
  error?: string;
}

// Available internal destination routes for broadcast announcements
export const ALLOWED_BROADCAST_ROUTES = [
  { value: '', label: 'None (No destination link)' },
  { value: '/app/dashboard', label: 'Student Dashboard (/app/dashboard)' },
  { value: '/app/subjects', label: 'Subjects Studio (/app/subjects)' },
  { value: ROUTES.league, label: `League (${ROUTES.league})` },
  { value: '/app/revision/due', label: 'Due Revision (/app/revision/due)' },
  { value: ROUTES.iqArena, label: `IQ Arena (${ROUTES.iqArena})` },
  { value: '/app/missions', label: 'Daily Missions (/app/missions)' },
  { value: ROUTES.progress, label: `Progress (${ROUTES.progress})` },
  { value: ROUTES.achievements, label: `Achievements (${ROUTES.achievements})` },
  { value: '/app/notifications', label: 'Notification Centre (/app/notifications)' },
] as const;

export async function fetchEligibleBroadcastRecipients(
  query?: string,
): Promise<AdminStudentSummary[]> {
  const result = await fetchAdminStudents({
    search: query?.trim() || undefined,
    pageSize: 50,
  });
  return result.students;
}

export async function getEligibleUserCount(): Promise<number> {
  const result = await fetchAdminStudents({ pageSize: 1 });
  return Math.max(result.total, 1);
}

export async function fetchAdminBroadcastCampaigns(): Promise<AdminNotificationCampaign[]> {
  const stored = adminCampaignsStore.read();
  if (!stored) return [];
  return [...stored].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function sendAdminBroadcast(
  params: SendBroadcastParams,
): Promise<BroadcastResult> {
  const cleanTitle = params.title.trim();
  const cleanMessage = params.message.trim();

  if (!cleanTitle) {
    throw new Error('Notification title is required.');
  }
  if (!cleanMessage) {
    throw new Error('Notification message is required.');
  }
  if (params.actionUrl && !params.actionUrl.startsWith('/app/')) {
    throw new Error('Notification link destination must be an internal route starting with /app/.');
  }

  // Determine recipients
  let recipients: Array<{ id: string; name: string; email: string }> = [];

  if (params.targetMode === 'single') {
    if (!params.targetUserIds || params.targetUserIds.length !== 1) {
      throw new Error('Please select exactly one recipient for single user mode.');
    }
    const allStudents = await fetchEligibleBroadcastRecipients();
    const found = allStudents.find((s) => s.id === params.targetUserIds![0]);
    if (found) {
      recipients = [{ id: found.id, name: found.name, email: found.email }];
    } else {
      recipients = [{ id: params.targetUserIds[0]!, name: 'Recipient', email: 'user@zustudy.internal' }];
    }
  } else if (params.targetMode === 'multiple') {
    if (!params.targetUserIds || params.targetUserIds.length === 0) {
      throw new Error('Please select at least one recipient.');
    }
    const allStudents = await fetchEligibleBroadcastRecipients();
    const idSet = new Set(params.targetUserIds);
    recipients = allStudents
      .filter((s) => idSet.has(s.id))
      .map((s) => ({ id: s.id, name: s.name, email: s.email }));
    // If some selected IDs were not in the first 50 students, fill them
    for (const uid of params.targetUserIds) {
      if (!recipients.some((r) => r.id === uid)) {
        recipients.push({ id: uid, name: 'Student', email: `${uid}@zustudy.internal` });
      }
    }
  } else {
    // All Users
    const allStudents = await fetchEligibleBroadcastRecipients();
    recipients = allStudents.map((s) => ({ id: s.id, name: s.name, email: s.email }));
    if (!recipients.some((r) => r.id === DEMO_USER_ID)) {
      recipients.push({ id: DEMO_USER_ID, name: 'Active Learner', email: 'learner@zustudy.internal' });
    }
  }

  const campaignId = `camp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const intendedCount = recipients.length;
  let deliveredCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    try {
      const dedupKey = `broadcast_${campaignId}_${recipient.id}`;
      const notificationItem: NotificationItem = {
        id: `notif_${campaignId}_${recipient.id}`,
        type: 'admin_broadcast',
        category: 'admin_broadcast',
        title: cleanTitle,
        message: cleanMessage,
        senderAdminEmail: params.adminEmail,
        createdAt: now,
        readAt: null,
        isRead: false,
        priority: params.priority || 'normal',
        actionLabelKey: params.actionUrl ? 'reminders.action.open' : undefined,
        actionUrl: params.actionUrl || undefined,
        deduplicationKey: dedupKey,
      };

      // Deliver locally to DEMO_USER_ID or current user inbox
      if (recipient.id === DEMO_USER_ID || recipient.id.startsWith('usr-student-001')) {
        await useNotificationStore.getState().addNotification(notificationItem);
      } else {
        // Enforce 20 inbox items retention limit for any user
        const existing = await notificationRepository.getNotifications(recipient.id);
        const filtered = existing.filter((n) => n.deduplicationKey !== dedupKey);
        const merged = [notificationItem, ...filtered]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 20);
        await notificationRepository.saveNotifications(merged, recipient.id);
      }

      // If Supabase is available, sync to user's remote notification records
      if (isSupabaseConfigured()) {
        const supabase = getSupabaseClient();
        if (supabase) {
          try {
            const { data: rawRecord } = await supabase
              .from('notification_records')
              .select('notifications')
              .eq('user_id', recipient.id)
              .maybeSingle();

            const record = rawRecord as { notifications?: NotificationItem[] } | null;
            const existingRemote: NotificationItem[] = Array.isArray(record?.notifications)
              ? record.notifications
              : [];

            const deduplicated = [
              notificationItem,
              ...existingRemote.filter((n) => n.deduplicationKey !== dedupKey),
            ]
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .slice(0, 20);

            const notifTable = supabase.from('notification_records') as unknown as {
              upsert: (payload: {
                user_id: string;
                notifications: NotificationItem[];
                updated_at: string;
              }) => Promise<{ error: unknown }>;
            };
            await notifTable.upsert({
              user_id: recipient.id,
              notifications: deduplicated,
              updated_at: now,
            });
          } catch (syncErr) {
            console.warn('[AdminBroadcast] Remote sync error for user:', recipient.id, syncErr);
          }
        }
      }

      deliveredCount++;
    } catch (deliverErr) {
      console.error('[AdminBroadcast] Failed to deliver to recipient:', recipient.id, deliverErr);
      failedCount++;
    }
  }

  const campaign: AdminNotificationCampaign = {
    id: campaignId,
    title: cleanTitle,
    message: cleanMessage,
    targetMode: params.targetMode,
    targetUserIds: recipients.map((r) => r.id),
    targetUserEmails: recipients.map((r) => r.email),
    actionUrl: params.actionUrl,
    priority: params.priority || 'normal',
    createdByAdminEmail: params.adminEmail,
    createdAt: now,
    intendedCount,
    deliveredCount,
    failedCount,
    status: failedCount === 0 ? 'sent' : deliveredCount > 0 ? 'partial' : 'failed',
  };

  // Save campaign in admin store (separate from student 20-inbox limit)
  const existingCampaigns = adminCampaignsStore.read() || [];
  adminCampaignsStore.write([campaign, ...existingCampaigns]);

  // Log in administrative audit logs
  try {
    await logAdminAction({
      adminId: 'admin_user',
      adminEmail: params.adminEmail,
      actionType: 'notification_broadcast',
      targetType: 'system',
      targetId: campaignId,
      details: {
        campaignId,
        title: cleanTitle,
        targetMode: params.targetMode,
        intendedCount,
        deliveredCount,
        actionUrl: params.actionUrl || null,
        priority: params.priority || 'normal',
      },
      reason: `Broadcast announcement to ${params.targetMode} users`,
    });
  } catch (auditErr) {
    console.warn('[AdminBroadcast] Audit log error:', auditErr);
  }

  return {
    success: deliveredCount > 0,
    campaign,
    intendedCount,
    deliveredCount,
    failedCount,
  };
}
