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
  return data as unknown as { startedAt: string; deadlineAt: string; state: string; participationId: string; responses: import('@/types/league').ZustudyLeagueParticipationRecord['responses'] };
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

export async function saveResumableLeagueProgress(seasonId:string,attemptId:string,responses:import('@/types/league').ZustudyLeagueParticipationRecord['responses']) {
 const client=getSupabaseClient(); if(!client)throw new Error('Connection unavailable');
 const {error}=await client.rpc('save_resumable_league_progress' as never,{p_season_id:seasonId,p_attempt_id:attemptId,p_responses:responses} as never);
 if(error)throw new Error(error.message);
}
export async function finalizeDueLeagueExams() {
 const client=getSupabaseClient(); if(!client)throw new Error('Connection unavailable');
 const {error}=await client.rpc('finalize_due_my_league_exams' as never);
 if(error)throw new Error(error.message);
}
export async function fetchRankedLeagueQuestions(seasonId:string):Promise<import('@/types/domain').QuizQuestionSnapshot[]> {
 const client=getSupabaseClient(); if(!client)throw new Error('Connection unavailable');
 const {data,error}=await client.rpc('get_my_ranked_league_questions' as never,{p_season_id:seasonId} as never);
 if(error)throw new Error(error.message);
 const rows=(data??[]) as unknown as {question_index:number;question_id:string;category:string;difficulty:'easy'|'medium'|'hard';statement_en:string;statement_hi:string;options_json:{letter:string;text_en:string;text_hi:string}[]}[];
 if(rows.length!==40||rows.some(q=>q.options_json?.length!==4))throw new Error('Server question set incomplete; contact administrator');
 return rows.sort((a,b)=>a.question_index-b.question_index).map(q=>({questionId:q.question_id,version:1,type:'single_choice',difficulty:q.difficulty,language:'en',subjectId:'league_ranked',subjectName:'Ranked League',topicId:q.category,topicCode:q.question_id,topicName:q.category,statement:q.statement_en,statementHi:q.statement_hi,options:q.options_json.map(o=>({id:'opt_'+o.letter.toLowerCase(),text:o.text_en,textHi:o.text_hi})),optionOrderIds:q.options_json.map(o=>'opt_'+o.letter.toLowerCase()),answerSnapshot:{kind:'single_choice',correctOptionId:'__server_only__'},explanation:'',explanationHi:'',examCategoryIds:[],examNames:[],estimatedSeconds:60,tags:[q.category],marks:2.5,negativeMarks:.5}));
}

export async function submitRankedLeague(seasonId:string,attemptId:string) {
 const client=getSupabaseClient(); if(!client)throw new Error('Connection unavailable');
 const {error}=await client.rpc('submit_my_ranked_league' as never,{p_season_id:seasonId,p_attempt_id:attemptId} as never);
 if(error)throw new Error(error.message);
}
