import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  reportSecureLeagueEvent,
  reportSecureLeaguePageExit,
  type LeagueSecurityEvent,
} from '@/services/league/leagueExamSecurity';

/** Browser-only signals are deterrents, not proof of cheating.
 * The database owns the attempt's deadline, incident count and forfeit state.
 */
export function LeagueExamGuard({
  seasonId,
  deadlineAt,
  onForfeit,
  onExit,
  onDeadline,
  children,
}: {
  seasonId: string;
  deadlineAt: string;
  onForfeit: () => void;
  onExit: () => void;
  onDeadline: () => void | Promise<void>;
  children: ReactNode;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState('');
  const warningSequence=useRef(0);
  const [blocked,setBlocked]=useState(()=>!document.fullscreenElement);
  const [restoring,setRestoring]=useState(false);
  const dialogRef=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=dialogRef.current;if(blocked&&dialog&&!dialog.open)dialog.showModal();else if(!blocked&&dialog?.open)dialog.close();},[blocked]);
  const forfeited = useRef(false);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const forfeitRef = useRef(onForfeit);
  forfeitRef.current = onForfeit;
  const deadlineRef = useRef(onDeadline);
  deadlineRef.current = onDeadline;
  const deadlineSent = useRef(false);

  useEffect(() => {
    mounted.current = true;
    const forfeit = (reason: string) => {
      if (forfeited.current) return;
      forfeited.current = true;
      setNotice(reason + ' — your ranked attempt has ended.');
      forfeitRef.current();
    };
    const send = async (event: LeagueSecurityEvent) => {
      const messages: Record<LeagueSecurityEvent,string> = {heartbeat:'',fullscreen_exit:'You can only take this examination in fullscreen.',hidden:'Switching tabs, windows or applications is not allowed during the examination.',page_exit:'Leaving the examination does not pause the timer.',copy:'Copying questions or answers is not allowed.',paste:'Pasting content into the examination is not allowed.',cut:'Cutting or copying examination content is not allowed.',contextmenu:'Right-click menus are not allowed during the examination.',restricted_shortcut:'Copy, paste, print, save and other restricted keyboard shortcuts are not allowed.'};
      const sequence=event==='heartbeat'?warningSequence.current:++warningSequence.current;
      if(event!=='heartbeat'){setBlocked(true);setNotice(messages[event]);}
      if (forfeited.current || (event === 'heartbeat' && inFlight.current)) return;
      if (event === 'heartbeat') inFlight.current = true;
      try {
        const result = await reportSecureLeagueEvent(seasonId, event);
        if (!mounted.current) return;
        if (result.state !== 'active') {
          forfeit('Exam session ended');
        } else if (event !== 'heartbeat' && sequence===warningSequence.current) {
          setNotice(messages[event]);
        }
      } catch {
        if (mounted.current && event === 'heartbeat') {
          setNotice('Connection problem: reconnect immediately. The server timer continues.');
        }
      } finally {
        if (event === 'heartbeat') inFlight.current = false;
      }
    };

    const restricted = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      void send(e.type as LeagueSecurityEvent);
    };
    const keydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) &&
        ['c', 'v', 'x', 'p', 's', 'u'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        e.stopPropagation();
        void send('restricted_shortcut');
      }
    };
    const visibility = () => {
      if (document.hidden) void send('hidden');
    };
    const fullscreen = () => {
      if (!document.fullscreenElement) void send('fullscreen_exit');
    };
    const blur = () => { if(!document.hidden) void send('hidden'); };
    const pagehide = () => {
      void reportSecureLeaguePageExit(seasonId);
      // Even if reporting fails, the server deadline remains unchanged.
    };

    for (const event of ['contextmenu', 'copy', 'cut', 'paste']) {
      document.addEventListener(event, restricted, true);
    }
    document.addEventListener('keydown', keydown, true);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('fullscreenchange', fullscreen);
    window.addEventListener('pagehide', pagehide);
    window.addEventListener('blur', blur);

    const interval = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (!deadlineSent.current && current >= Date.parse(deadlineAt)) {
        deadlineSent.current = true;
        Promise.resolve(deadlineRef.current()).catch(()=>{ deadlineSent.current=false; });
      }
    }, 1_000);
    const heartbeat = window.setInterval(() => void send('heartbeat'), 10_000);
    void send('heartbeat');

    return () => {
      mounted.current = false;
      window.clearInterval(interval);
      window.clearInterval(heartbeat);
      for (const event of ['contextmenu', 'copy', 'cut', 'paste']) {
        document.removeEventListener(event, restricted, true);
      }
      document.removeEventListener('keydown', keydown, true);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('fullscreenchange', fullscreen);
      window.removeEventListener('pagehide', pagehide);
      window.removeEventListener('blur', blur);
      // Effect cleanup (including React StrictMode) must not exit fullscreen or forfeit.
    };
  }, [seasonId, deadlineAt]);

  const remaining = Math.max(0, Date.parse(deadlineAt) - now);
  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className="space-y-3" data-testid="secure-league-exam">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm" role="status">
        <span>Ranked exam · stay in fullscreen · timer continues when away</span>
        <strong className="font-mono" data-testid="secure-league-timer">
          {minutes}:{String(seconds).padStart(2, '0')}
        </strong>
      </div>
      {notice && !blocked && <p role="status" className="text-xs text-text-secondary">{notice}</p>}
      <div inert={blocked||remaining===0} aria-hidden={blocked||remaining===0}>{children}</div>
      <dialog ref={dialogRef} onCancel={e=>{e.preventDefault();onExit();}} className="fixed inset-0 m-auto w-[min(92vw,440px)] rounded-2xl border border-amber-500/40 bg-surface p-6 text-text-primary shadow-2xl backdrop:bg-black/70">
        <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">Exam paused</h2><button type="button" aria-label="Close and save exam" className="rounded-lg px-3 py-1 text-xl" onClick={onExit}>×</button></div>
        <p className="mt-3 text-sm">{notice||'Fullscreen is required to answer questions.'}</p>
        <p className="mt-2 text-sm">Your exam timer continues. Remaining: <strong className="font-mono">{minutes}:{String(seconds).padStart(2,'0')}</strong></p>
        <div className="mt-5 flex flex-wrap gap-2"><button type="button" className="rounded-lg bg-primary px-4 py-2 font-semibold text-white" disabled={restoring||remaining===0} onClick={async()=>{setRestoring(true);try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();if(document.fullscreenElement&&!document.hidden){++warningSequence.current;setBlocked(false);setNotice('');}}catch{setNotice('Unable to enter fullscreen. Save and exit to retry.');}finally{setRestoring(false);}}}>Return to fullscreen</button><button type="button" className="rounded-lg border border-border px-4 py-2" onClick={onExit}>Save & Exit</button></div>
      </dialog>
    </div>
  );
}
