import { getSupabaseClient } from '@/lib/supabase/client';

export interface ServerSocialNotification {
  id: string;
  recipient_id: string;
  source_type: string;
  source_id: string;
  title: string;
  body: string;
  action_url: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

// The notification inbox migration is newer than the generated Supabase types.
// Use a narrow adapter so new RPC/table typing does not depend on regenerating
// the entire database schema for this staging-only change.
function inbox() {
  const client = getSupabaseClient();
  if (!client) return null;
  // Temporary untyped adapter: the new inbox table is not in generated Database types.\n  // eslint-disable-next-line @typescript-eslint/no-explicit-any\n  const from = client.from.bind(client) as unknown as (table: string) => any;
  return from('social_inbox_notifications');
}

export async function fetchSocialInboxForUser(userId: string): Promise<ServerSocialNotification[]> {
  const table = inbox();
  if (!table) return [];
  const { data, error } = await table
    .select('id,recipient_id,source_type,source_id,title,body,action_url,is_read,read_at,created_at')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message ?? 'Unable to sync social notifications.');
  return (data ?? []) as ServerSocialNotification[];
}

export async function markSocialNotificationRead(id: string): Promise<void> {
  const table = inbox();
  if (!table) return;
  const { error } = await table.update({
    is_read: true,
    read_at: new Date().toISOString(),
  }).eq('id', id);
  if (error) throw new Error(error.message ?? 'Unable to mark social notification as read.');
}

export async function markAllSocialNotificationsRead(userId: string): Promise<void> {
  const table = inbox();
  if (!table) return;
  const { error } = await table.update({
    is_read: true,
    read_at: new Date().toISOString(),
  }).eq('recipient_id', userId).eq('is_read', false);
  if (error) throw new Error(error.message ?? 'Unable to mark social notifications as read.');
}

export async function deleteSocialNotification(id: string): Promise<void> {
  const table = inbox();
  if (!table) return;
  const { error } = await table.delete().eq('id', id);
  if (error) throw new Error(error.message ?? 'Unable to delete social notification.');
}

export async function clearSocialNotifications(userId: string): Promise<void> {
  const table = inbox();
  if (!table) return;
  const { error } = await table.delete().eq('recipient_id', userId);
  if (error) throw new Error(error.message ?? 'Unable to clear social notifications.');
}
