import type { QuizAttemptRecord } from '@/types/domain';
import type { KnockoutMatchRecord, ZustudyLeagueParticipationRecord } from '@/types/league';
import { getSupabaseClient } from '@/lib/supabase/client';

export type MistakeSource = 'subjects' | 'knockout' | 'weekly' | 'biweekly' | 'league';
export interface MistakeCountRow { id: string; source: MistakeSource; incorrect: number; unanswered: number; date: string }
const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0,Math.floor(n)) : 0;
export function collectMistakeCounts(userId:string, attempts: readonly QuizAttemptRecord[], matches: readonly KnockoutMatchRecord[], participations: readonly ZustudyLeagueParticipationRecord[]): MistakeCountRow[] {
  const rows = new Map<string,MistakeCountRow>();
  for (const a of attempts) {
    if (a.userId !== userId || !['completed','expired'].includes(a.status)) continue;
    const evaluations = Object.values(a.itemStates).map(s=>s.evaluation);
    rows.set('subjects:'+a.id,{id:a.id,source:'subjects',incorrect:count(a.scoreSummary?.incorrectCount ?? evaluations.filter(e=>e?.status==='incorrect').length),unanswered:count(a.scoreSummary?.unansweredCount ?? evaluations.filter(e=>e?.status==='unanswered').length),date:a.submittedAt ?? a.updatedAt});
  }
  for (const m of matches) {
    if (m.participantOneId!==userId || m.status!=='completed' || m.isFriendly) continue;
    const s=m.finalSummary?.playerOne;
    if (!s) continue;
    rows.set('knockout:'+m.id,{id:m.id,source:'knockout',incorrect:count(s.incorrectCount),unanswered:count(s.unansweredCount),date:m.endedAt??m.createdAt});
  }
  for (const p of participations) {
    if (p.userId!==userId || p.attemptStatus!=='submitted') continue;
    rows.set('league:'+p.seasonId,{id:p.seasonId,source:p.seasonType,incorrect:count(p.incorrectCount),unanswered:count(p.unansweredCount),date:p.submittedAt??p.startedAt});
  }
  return [...rows.values()];
}
export function summarizeMistakeCounts(rows:readonly MistakeCountRow[], now = new Date()) {
  const sources={subjects:0,knockout:0,weekly:0,biweekly:0,league:0};
  let total=0, unanswered=0, weekly=0,monthly=0;
  const seen=new Set<string>();
  for(const row of rows) {
    const key=row.source+':'+row.id;
    if(seen.has(key))continue;
    seen.add(key);
    const n=count(row.incorrect);
    sources[row.source]+=n; total+=n; unanswered+=count(row.unanswered);
    const age=now.getTime()-Date.parse(row.date);
    if(age>=0&&age<7*86400000)weekly+=n;
    if(age>=0&&age<30*86400000)monthly+=n;
  }
  return {sources,total,unanswered,weekly,monthly};
}

type QueryResult={data:Record<string,unknown>[]|null;error:{message:string}|null};
type ReadQuery=PromiseLike<QueryResult>&{eq:(column:string,value:string)=>ReadQuery;or:(filter:string)=>ReadQuery;order:(column:string,options:{ascending:boolean})=>ReadQuery;range:(from:number,to:number)=>ReadQuery};
export async function fetchCompetitionMistakeCounts(userId:string, seasonTypes:ReadonlyMap<string,'weekly'|'biweekly'>):Promise<MistakeCountRow[]> {
  const client=getSupabaseClient();
  if(!client)throw Error('Competition history unavailable');
  const session=await client.auth.getSession();
  if(session.data.session?.user.id!==userId)throw Error('Account changed');
  const table=(name:string,columns:string)=>(client.from(name as 'league_matches') as unknown as {select:(columns:string)=>ReadQuery}).select(columns);
  async function pages(query:()=>ReadQuery) {
    const rows:Record<string,unknown>[]=[];
    for(let offset=0;;offset+=200) {
      const {data,error}=await query().order('id',{ascending:true}).range(offset,offset+199);
      if(error||!data)throw Error(error?.message??'History unavailable');
      rows.push(...data);
      if(data.length<200)return rows;
    }
  }
  const [matches,parts]=await Promise.all([
    pages(()=>table('league_matches','id,participant_one_id,participant_two_id,is_friendly,final_scores,ended_at,created_at,status').or('participant_one_id.eq.'+userId+',participant_two_id.eq.'+userId).eq('status','completed')),
    pages(()=>table('league_participations','id,season_id,user_id,attempt_status,incorrect_count,unanswered_count,submitted_at,started_at').eq('user_id',userId).eq('attempt_status','submitted')),
  ]);
  const result:MistakeCountRow[]=[];
  for(const m of matches) {
    if(m.is_friendly || (m.participant_one_id!==userId&&m.participant_two_id!==userId))continue;
    const scores=m.final_scores as {playerOne?:{incorrectCount?:number;unansweredCount?:number};playerTwo?:{incorrectCount?:number;unansweredCount?:number}}|null;
    const own=m.participant_one_id===userId?scores?.playerOne:scores?.playerTwo;
    if(typeof own?.incorrectCount!=='number')throw Error('Incomplete historical match scores');
    result.push({id:String(m.id),source:'knockout',incorrect:count(own.incorrectCount),unanswered:count(own.unansweredCount),date:String(m.ended_at??m.created_at)});
  }
  for(const p of parts) {
    if(p.user_id!==userId)continue;
    const id=String(p.season_id);
    result.push({id,source:seasonTypes.get(id)??(id.includes('biweekly')?'biweekly':id.includes('weekly')?'weekly':'league'),incorrect:count(p.incorrect_count),unanswered:count(p.unanswered_count),date:String(p.submitted_at??p.started_at)});
  }
  if((await client.auth.getSession()).data.session?.user.id!==userId)throw Error('Account changed');
  return result;
}
