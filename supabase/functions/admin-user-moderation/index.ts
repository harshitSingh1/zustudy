// Authenticated administrator-only account moderation. Never accepts a client role or actor ID.
import { buildCorsHeaders, getAuthenticatedUser, getServiceSupabase, jsonResponse } from '../_shared/commerce.ts';
// @ts-expect-error Supabase Edge Runtime resolves URL imports
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
declare const Deno: { env: { get(key: string): string | undefined }; serve(handler: (req: Request) => Promise<Response> | Response): void };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: buildCorsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405, req);
  try {
    const actor = await getAuthenticatedUser(req);
    if (!actor) return jsonResponse({ error: 'Authentication required.' }, 401, req);
    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_ANON_KEY');
    const authorization = req.headers.get('Authorization');
    if (!url || !key || !authorization) return jsonResponse({ error: 'Server configuration unavailable.' }, 503, req);
    const scoped = createClient(url, key, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authorized, error: authError } = await scoped.rpc('is_admin');
    if (authError || authorized !== true || !actor.email_confirmed_at || !actor.email ||
        (actor.banned_until && Date.parse(actor.banned_until) > Date.now())) {
      return jsonResponse({ error: 'Administrator permission required.' }, 403, req);
    }
    let body: Record<string, unknown>;
    try { body = await req.json(); } catch { return jsonResponse({ error: 'Invalid JSON.' }, 400, req); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return jsonResponse({ error: 'Invalid request.' }, 400, req);
    const action = body.action;
    const targetId = typeof body.targetId === 'string' ? body.targetId.toLowerCase() : '';
    if (!UUID.test(targetId) || !['status','ban','unban','delete'].includes(String(action))) return jsonResponse({ error: 'Invalid account or action.' }, 400, req);
    const db = getServiceSupabase();
    const { data: targetData, error: targetError } = await db.auth.admin.getUserById(targetId);
    if (targetError || !targetData?.user) return jsonResponse({ error: 'Account not found or unavailable.' }, 404, req);
    const target = targetData.user;
    const { data: role, error: roleError } = await db.from('admin_roles').select('role').eq('user_id', targetId).maybeSingle();
    if (roleError) return jsonResponse({ error: 'Unable to verify target privileges.' }, 503, req);
    const protectedAccount = actor.id === targetId || Boolean(role) ||
      ['sharshitsingh007@gmail.com','sharshitsingh015@gmail.com'].includes((target.email ?? '').trim().toLowerCase());
    const bannedUntil = target.banned_until ?? null;
    const banned = Boolean(bannedUntil && Date.parse(bannedUntil) > Date.now());
    if (action === 'status') return jsonResponse({ ok: true, banned, bannedUntil, protectedAccount }, 200, req);
    if (protectedAccount) return jsonResponse({ error: 'Administrator accounts and your own account are protected.' }, 403, req);
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (reason.length < 3 || reason.length > 500) return jsonResponse({ error: 'Provide a reason between 3 and 500 characters.' }, 400, req);
    if (action === 'delete' && body.confirmation !== 'DELETE') return jsonResponse({ error: 'Permanent deletion confirmation required.' }, 400, req);
    const actionType = action === 'ban' ? 'student_account_ban' : action === 'unban' ? 'student_account_unban' : 'student_account_delete';
    const operationId = crypto.randomUUID();
    const audit = (outcome: string) => db.from('admin_audit_logs').insert({
      admin_id: actor.id, admin_email: actor.email, action_type: actionType,
      target_type: 'student', target_id: targetId, reason,
      details: { operationId, outcome, previousBannedUntil: bannedUntil },
    });
    const attempt = await audit('requested');
    if (attempt.error) return jsonResponse({ error: 'Audit logging unavailable; no account change attempted.' }, 503, req);
    // Recheck authority immediately before a destructive operation.
    const fresh = await scoped.rpc('is_admin');
    if (fresh.error || fresh.data !== true) return jsonResponse({ error: 'Administrator permission changed.' }, 403, req);
    const result = action === 'delete'
      ? await db.auth.admin.deleteUser(targetId, false)
      : await db.auth.admin.updateUserById(targetId, { ban_duration: action === 'ban' ? '876000h' : 'none' });
    if (result.error) {
      await audit('failed');
      console.error('[admin-user-moderation] Auth operation failed', operationId, result.error.code);
      return jsonResponse({ error: 'Account operation failed. No success was recorded; check account status before retrying.' }, 409, req);
    }
    const completed = await audit('completed');
    return jsonResponse({ ok: true, auditWarning: Boolean(completed.error) }, 200, req);
  } catch (error) {
    console.error('[admin-user-moderation] Request failed', error instanceof Error ? error.name : 'unknown');
    return jsonResponse({ error: 'Unable to complete request. Check account status before retrying.' }, 500, req);
  }
});
