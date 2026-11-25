import { getSupabaseClient } from '@/lib/supabase/client';

export type ModerationAction = 'ban' | 'unban' | 'delete';
export interface AccountModerationStatus {
  ok: true;
  banned: boolean;
  bannedUntil: string | null;
  protectedAccount: boolean;
}
async function invoke(body: Record<string, unknown>) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Account moderation requires a connected Supabase account.');
  const { data, error } = await client.functions.invoke('admin-user-moderation', { body });
  if (error) {
    let message = 'Account moderation unavailable. Check the deployed server function and your connection.';
    try {
      const context = (error as { context?: Response }).context;
      if (context && typeof context.json === 'function') {
        const payload = await context.json();
        if (typeof payload?.error === 'string') message = payload.error;
      }
    } catch { /* use safe fallback */ }
    throw new Error(message);
  }
  if (data?.ok !== true) throw new Error('The server did not confirm the operation.');
  return data;
}
export async function getAccountModerationStatus(targetId: string): Promise<AccountModerationStatus> {
  const data = await invoke({ action: 'status', targetId });
  if (typeof data.banned !== 'boolean' || typeof data.protectedAccount !== 'boolean') throw new Error('Invalid account status response.');
  return data;
}
export async function moderateAccount(targetId: string, action: ModerationAction, reason: string, confirmation: string): Promise<{ ok: true; auditWarning?: boolean }> {
  return invoke({ targetId, action, reason, confirmation });
}
