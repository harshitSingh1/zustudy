import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { getSupabaseClient } from '@/lib/supabase/client';
import { Trophy, RefreshCw } from 'lucide-react';

type Season = { id:string; title:string; type:'weekly'|'biweekly'; season_number:number; status:string; start_at:string; end_at:string };
type Attempt = { season_id:string; attempt_status:string; score:number|string; started_at:string; submitted_at:string|null; correct_count:number };
type Session = { season_id:string; state:string; deadline_at:string; incident_count:number; last_incident:string|null };
type Activity = {season:Season;attempt?:Attempt;session?:Session};

export function AdminLeagueAttemptReset({userId}:{userId:string}) {
 const [rows,setRows]=useState<Activity[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [refresh,setRefresh]=useState(0);
 const [selected,setSelected]=useState<string|null>(null);
 const [reason,setReason]=useState('');
 const [confirm,setConfirm]=useState(false);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  const client=getSupabaseClient(); let live=true;
  setLoading(true);setError('');
  if(!client){setError('Online database unavailable.');setLoading(false);return;}
  void Promise.all([
   client.from('league_seasons').select('id,title,type,season_number,status,start_at,end_at').order('start_at',{ascending:false}),
   client.from('league_participations').select('season_id,attempt_status,score,started_at,submitted_at,correct_count').eq('user_id',userId),
   client.rpc('admin_get_student_league_sessions' as never,{p_user_id:userId} as never)
  ]).then(([s,p,e])=>{
   if(!live)return;
   if(s.error||p.error||e.error)throw Error(s.error?.message||p.error?.message||e.error?.message||'Unable to load League activity');
   const seasons=(s.data??[]) as unknown as Season[];
   const attempts=(p.data??[]) as unknown as Attempt[];
   const sessions=(e.data??[]) as unknown as Session[];
   const now=Date.now();
   setRows(seasons.filter(s=>attempts.some(p=>p.season_id===s.id)||sessions.some(e=>e.season_id===s.id)||(s.status==='active'&&Date.parse(s.start_at)<=now&&now<Date.parse(s.end_at))).map(season=>({season,attempt:attempts.find(p=>p.season_id===season.id),session:sessions.find(e=>e.season_id===season.id)})));
  }).catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load League activity');}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[userId,refresh]);
 async function reset(){
  const client=getSupabaseClient();if(!client||!selected||!confirm||reason.trim().length<3||busy)return;
  setBusy(true);setError('');setNotice('');
  try{
   const {error}=await client.rpc('admin_reset_ranked_league_attempt' as never,{p_user_id:userId,p_season_id:selected,p_reason:reason.trim()} as never);
   if(error)throw Error(error.message);
   setRows(old=>old.map(r=>r.season.id===selected?{season:r.season}:r));setNotice('Attempt and score reset. Student can re-enter.');setSelected(null);setReason('');setConfirm(false);setRefresh(n=>n+1);
  }catch(e){setError(e instanceof Error?e.message:'Reset failed');}finally{setBusy(false);}
 }
 function open(id:string){setSelected(id);setReason('');setConfirm(false);setNotice('');setError('');}
 return <section className="space-y-4 rounded-xl border border-border bg-surface p-4" data-testid="admin-student-league-activity">
  <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-sm font-bold"><Trophy className="size-4 text-amber-500"/>Weekly & Biweekly League Activity</h2><Button variant="outline" size="sm" disabled={loading||busy} onClick={()=>setRefresh(n=>n+1)}><RefreshCw className="size-3.5"/>Refresh</Button></div>
  {loading&&<p role="status" className="text-xs text-foreground-muted">Loading League activity…</p>}
  {error&&<p role="alert" className="text-xs text-rose-600">{error}</p>}
  {notice&&<p role="status" className="text-xs text-emerald-600">{notice}</p>}
  {!loading&&!error&&rows.length===0&&<p className="text-xs text-foreground-muted">No League activity recorded.</p>}
  <div className="grid gap-3 sm:grid-cols-2">{rows.map(({season,attempt,session})=>{
   const now=Date.now(),openSeason=season.status==='active'&&Date.parse(season.start_at)<=now&&Date.parse(season.end_at)>=now+1800000;
   const status=attempt?.attempt_status==='submitted'?'Submitted':session?.state==='active'?(Date.parse(session.deadline_at)<=now?'Awaiting finalization':'In progress'):session?.state==='forfeited'||attempt?'Ended / reset required':'Not attempted';
   return <article key={season.id} className="space-y-2 rounded-lg border border-border bg-background/50 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold">{season.title}</h3><span className="rounded bg-primary/10 px-2 py-1 text-[11px] font-medium">{status}</span></div>
    <p className="text-xs text-foreground-soft">Score: {attempt?.attempt_status==='submitted'?Number(attempt.score)+' / 100':'—'}{attempt?.attempt_status==='submitted'?' · '+attempt.correct_count+'/40 correct':''}</p>
    {attempt&&<p className="text-[11px] text-foreground-muted">Started: {new Date(attempt.started_at).toLocaleString()}</p>}
    {attempt?.submitted_at&&<p className="text-[11px] text-foreground-muted">Submitted: {new Date(attempt.submitted_at).toLocaleString()}</p>}
    {session&&<p className="text-[11px] text-foreground-muted">Warnings: {session.incident_count}{session.last_incident?' · '+session.last_incident.replace(/_/g,' '):''}</p>}
    {openSeason&&(attempt||session)&&<Button variant="destructive" size="sm" disabled={busy||loading} onClick={()=>{open(season.id); window.setTimeout(()=>document.querySelector('[aria-label="Confirm League reset"]')?.scrollIntoView({block:'nearest'}),0);}}>Reset {season.type==='weekly'?'Weekly':'Biweekly'} attempt</Button>}
   </article>;
  })}</div>
  {selected&&<div className="space-y-2 rounded-lg border border-rose-500/30 p-3" role="region" aria-label="Confirm League reset">{error&&<p role="alert" className="text-xs text-rose-600">{error}</p>}<h3 className="text-xs font-bold">Reset {rows.find(r=>r.season.id===selected)?.season.title}</h3><p className="text-xs">Removes this attempt and score after recording an audit snapshot. Previously awarded rewards are not reversed.</p><textarea aria-label="Reset reason" placeholder="Administrative reason" maxLength={500} className="w-full rounded border border-border bg-background p-2 text-xs" value={reason} onChange={e=>setReason(e.target.value)} disabled={busy}/><label className="flex gap-2 text-xs"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)} disabled={busy}/>Confirm removal of attempt and score</label><div className="flex gap-2"><Button variant="outline" size="sm" disabled={busy} onClick={()=>setSelected(null)}>Cancel</Button><Button variant="destructive" size="sm" loading={busy} disabled={busy||!confirm||reason.trim().length<3} onClick={()=>void reset()}>Confirm reset</Button></div></div>}
 </section>;
}
