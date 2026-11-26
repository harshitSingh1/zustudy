import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';

export type LeagueSecurityEvent =
  | 'heartbeat' | 'hidden' | 'fullscreen_exit' | 'page_exit'
  | 'copy' | 'paste' | 'cut' | 'contextmenu' | 'restricted_shortcut';

export const isSecureLeagueAvailable = (userId: string): boolean =>
  isSupabaseConfigured() &&
  /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(userId);

/** The server creates one non-restartable 30-minute attempt per season/user. */
export async function beginSecureLeagueAttempt(seasonId: string) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Secure ranked examinations require an online account.');
  const { data, error } = await client.rpc('start_secure_league_exam' as never, {
    p_season_id: seasonId,
  } as never);
  if (error) throw new Error(error.message);
  return data as unknown as { startedAt: string; deadlineAt: string; state: string };
}

export async function reportSecureLeagueEvent(
  seasonId: string,
  event: LeagueSecurityEvent,
): Promise<{ state: string; incidents?: number; deadlineAt?: string }> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Secure exam connection unavailable');
  const { data, error } = await client.rpc('secure_league_exam_event' as never, {
    p_season_id: seasonId,
    p_event: event,
  } as never);
  if (error) throw new Error(error.message);
  return data as unknown as { state: string; incidents?: number; deadlineAt?: string };
}

/** Best-effort authenticated report when the page is being discarded.
 * Re-entry remains prohibited by the database even if this request is dropped.
 */
export async function reportSecureLeaguePageExit(seasonId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { data } = await client.auth.getSession();
  const jwt = data.session?.access_token;
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!jwt || !url || !key) return;
  try {
    void fetch(url + '/rest/v1/rpc/secure_league_exam_event', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: key,
        Authorization: 'Bearer ' + jwt },
      body: JSON.stringify({ p_season_id: seasonId, p_event: 'page_exit' }),
    });
  } catch {
    // Browser navigation can discard keepalive; server single-entry rule survives.
  }
}

export type LeagueExamState = 'active' | 'submitted' | 'forfeited';
export async function fetchLeagueExamStates(): Promise<Record<string, LeagueExamState>> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Secure exam connection unavailable');
  const { data, error } = await client.rpc('get_my_league_exam_states' as never);
  if (error) throw new Error(error.message);
  return Object.fromEntries((data as unknown as {season_id:string;state:LeagueExamState}[] ?? []).map(row=>[row.season_id,row.state]));
}
export async function fetchLeagueDisplayNames(): Promise<Record<string,string>> {
  const client = getSupabaseClient();
  if (!client) return {};
  const { data, error } = await client.rpc('get_league_display_names' as never);
  if (error) throw new Error(error.message);
  return Object.fromEntries((data as unknown as {user_id:string;display_name:string}[] ?? []).map(row=>[row.user_id,row.display_name]));
}
