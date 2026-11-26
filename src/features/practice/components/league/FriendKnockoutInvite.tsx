import {useEffect,useRef,useState} from 'react';
import {Users,Copy,Ticket,Loader2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {getSupabaseClient} from '@/lib/supabase/client';
import {useLeagueStore} from '@/store/useLeagueStore';

type Invite={code?:string;expires_at?:string;status:'waiting'|'matched'|'expired';match_id?:string};
async function rpc(name:string,args:Record<string,string>={}):Promise<Invite>{
 const client=getSupabaseClient();if(!client)throw Error('Sign in online to challenge a friend.');
 const {data,error}=await client.rpc(name as never,args as never);
 if(error)throw Error(error.message);return data as unknown as Invite;
}
export function FriendKnockoutInvite({disabled=false,onWaitingChange}:{disabled?:boolean;onWaitingChange:(waiting:boolean)=>void}){
 const hydrate=useLeagueStore(s=>s.hydrateLeagueHub);
 const userId=useLeagueStore(s=>s.profile.userId);
 const [invite,setInvite]=useState<Invite|null>(null);
 const [code,setCode]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [copied,setCopied]=useState(false);
 const [now,setNow]=useState(Date.now());
 const pending=useRef(false);
 const alive=useRef(true);
 const owner=useRef(userId);owner.current=userId;
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{setInvite(null);setCode('');setError('');setCopied(false);setBusy(false);pending.current=false;onWaitingChange(false);},[userId,onWaitingChange]);
 const waiting=invite?.status==='waiting';
 useEffect(()=>{onWaitingChange(Boolean(waiting||busy));return()=>onWaitingChange(false);},[waiting,busy,onWaitingChange]);
 useEffect(()=>{
 if(!waiting||!invite?.code)return;
 let active=true;let inFlight=false;
 const poll=async()=>{if(inFlight||pending.current)return;inFlight=true;try{const result=await rpc('get_knockout_friend_invite',{p_code:invite.code!});if(!active)return;if(result.status==='matched'){await hydrate();if(active && (useLeagueStore.getState().activeMatch?.id===result.match_id || useLeagueStore.getState().completedMatchForResult?.id===result.match_id))setInvite(result);else if(active)setError('Match found. Reconnecting…');}else if(result.status==='expired')setInvite(result);}catch(e){if(active)setError(e instanceof Error?e.message:'Unable to check invite');}finally{inFlight=false;}};
 const timer=window.setInterval(()=>{setNow(Date.now());void poll();},1500);
 return()=>{active=false;window.clearInterval(timer);};
 },[waiting,invite?.code,hydrate,userId]);
 async function run(name:string,args:Record<string,string>={}){
 if(pending.current)return;pending.current=true;setBusy(true);setError('');setCopied(false);const current=owner.current;
 try{const result=await rpc(name,args);if(!alive.current||owner.current!==current)return;if(result.status==='matched'){await hydrate();if(useLeagueStore.getState().activeMatch?.id!==result.match_id && useLeagueStore.getState().completedMatchForResult?.id!==result.match_id)throw Error('Match created, but loading failed. Re-enter the code or refresh to reconnect.');}if(alive.current&&owner.current===current)setInvite(result);}
 catch(e){if(alive.current&&owner.current===current)setError(e instanceof Error?e.message:'Unable to connect');}
 finally{if(alive.current&&owner.current===current){pending.current=false;setBusy(false);}}
 }
 const minutes=Math.max(0,Math.ceil((Date.parse(invite?.expires_at??'')-now)/60000)||0);
 return <section className="space-y-3 rounded-[22px] border border-primary/20 bg-gradient-to-br from-primary/5 via-surface to-violet-500/5 p-4 sm:p-5 shadow-sm" data-testid="knockout-friend-invite">
 <div className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-violet-300/40 bg-gradient-to-br from-violet-400 to-indigo-600 text-white shadow-[0_4px_0_#4338ca,0_8px_16px_#6366f130]"><Users className="size-6"/></span><div><h3 className="text-base font-black">Challenge a friend</h3><p className="text-xs text-text-secondary">Play for fun · No change to rating or wins/losses · No competitive rewards</p></div></div>
 {error&&<p role="alert" className="text-xs text-rose-600">{error}</p>}
 {waiting ? <div className="space-y-3 rounded-xl border border-border bg-background p-3"><p className="text-xs font-semibold">Share this one-time code with your friend.</p><div className="flex flex-wrap items-center justify-between gap-2"><strong className="font-mono text-xl tracking-widest text-primary">{invite.code}</strong><Button variant="outline" size="sm" onClick={async()=>{try{await navigator.clipboard.writeText(invite.code!);setCopied(true);}catch{setError('Copy the code manually.');}}}><Copy className="size-4"/>{copied?'Copied':'Copy code'}</Button></div><p className="flex items-center gap-2 text-xs text-text-secondary"><Loader2 className="size-3.5 animate-spin"/>Waiting for friend · {minutes} min remaining</p><Button variant="outline" size="sm" disabled={busy} onClick={()=>void run('cancel_knockout_friend_invite',{p_code:invite.code!})}>Cancel invite</Button></div>:
 <div className="grid gap-3 sm:grid-cols-2"><Button variant="outline" className="min-h-11 border-primary/30 bg-primary/5 font-bold text-primary" disabled={disabled||busy} onClick={()=>void run('create_knockout_friend_invite')}><Ticket className="size-4"/>Invite friend</Button><form className="flex gap-2" onSubmit={e=>{e.preventDefault();if(code.length===10)void run('join_knockout_friend_invite',{p_code:code});}}><input aria-label="Friend invite code" placeholder="Enter invite code" value={code} maxLength={10} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g,''))} className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"/><Button type="submit" variant="outline" className="min-h-11 shrink-0 rounded-xl font-bold" disabled={disabled||busy||code.length!==10}>Join</Button></form></div>}
 {invite?.status==='expired'&&<p className="text-xs text-text-secondary">Invite closed. Create a new code to play.</p>}
 </section>;
}
