import { getSupabaseClient } from '@/lib/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

export type SupportRequest = Database['public']['Tables']['support_requests']['Row'];
export const supportCategories = ['account','technical','billing','feedback','other'] as const;
export const supportStatuses = ['new','in_progress','resolved'] as const;
export type SupportStatus = typeof supportStatuses[number];
export interface ContactDraft { name: string; email: string; category: string; subject: string; message: string }
// The legacy app-wide schema omits GenericSchema metadata for older tables.
// Narrow the same client to the support schema, whose rows and RPC are typed.
type SupportDatabase = { public: {
  Tables: Pick<Database['public']['Tables'], 'support_requests'>;
  Views: Record<never, never>;
  Functions: Pick<Database['public']['Functions'], 'submit_support_request'>;
} };
function client(): SupabaseClient<SupportDatabase> {
  const c = getSupabaseClient();
  if (!c) throw new Error('Support backend unavailable');
  return c as unknown as SupabaseClient<SupportDatabase>;
}
export async function submitSupportRequest(draft: ContactDraft): Promise<string> {
  const { data, error } = await client().rpc('submit_support_request', {
    p_name: draft.name.trim(), p_email: draft.email.trim(), p_category: draft.category,
    p_subject: draft.subject.trim(), p_message: draft.message.trim(),
  });
  if (error || !data) {
    // Log only the backend error code, never the submitted personal information.
    console.warn('[support] Submission failed', error?.code ?? 'missing_receipt');
    throw new Error(error?.code === 'P0001' ? 'rate_limited' : 'submit_failed');
  }
  return data;
}
export async function listSupportRequests(status: string, page: number) {
  let query = client().from('support_requests').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('id', { ascending: false });
  if (status !== 'all') query = query.eq('status', status);
  const { data, error, count } = await query.range(page * 20, page * 20 + 19);
  if (error) throw new Error('Support inbox unavailable');
  return { rows: data ?? [], total: count ?? 0 };
}
export async function updateSupportStatus(id: string, status: SupportStatus) {
  const { data, error } = await client().from('support_requests').update({ status }).eq('id', id).select('id').single();
  if (error || !data) throw new Error('Unable to update request');
}
