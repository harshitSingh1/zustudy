import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { leagueExamCopy, type LeagueExamLanguage } from './leagueExamCopy';
import './leagueExamPremium.css';
import {
  reportSecureLeagueEvent,
  reportSecureLeaguePageExit,
  type LeagueSecurityEvent,
} from '@/services/league/leagueExamSecurity';

/** Browser-only signals are deterrents, not proof of cheating.
 * The database owns the attempt's deadline, incident count and forfeit state.
 */
export function LeagueExamGuard({
  language = 'en',
  seasonId,
  deadlineAt,
  onForfeit,
  onExit,
  onDeadline,
  children,
}: {
  language?: LeagueExamLanguage;
  seasonId: string;
  deadlineAt: string;
  onForfeit: () => void;
  onExit: () => void;
  onDeadline: () => void | Promise<void>;
  children: ReactNode;
}) {
  const copy=leagueExamCopy[language];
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
      setNotice(reason);
      forfeitRef.current();
    };
    const send = async (event: LeagueSecurityEvent) => {
      const messages = copy.events;
      const sequence=event==='heartbeat'?warningSequence.current:++warningSequence.current;
      if(event!=='heartbeat'){setBlocked(true);setNotice(messages[event]);}
      if (forfeited.current || (event === 'heartbeat' && inFlight.current)) return;
      if (event === 'heartbeat') inFlight.current = true;
      try {
        const result = await reportSecureLeagueEvent(seasonId, event);
        if (!mounted.current) return;
        if (result.state !== 'active') {
          forfeit(copy.ended);
        } else if (event !== 'heartbeat' && sequence===warningSequence.current) {
          setNotice(messages[event]);
        }
      } catch {
        if (mounted.current && event === 'heartbeat') {
          setNotice(copy.connection);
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
  }, [seasonId, deadlineAt, copy]);

  const remaining = Math.max(0, Date.parse(deadlineAt) - now);
  const minutes = Math.floor(remaining / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className="space-y-3" data-testid="secure-league-exam">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs sm:gap-3 sm:p-3 sm:text-sm" role="status">
        <span className="min-w-0 flex-1 leading-snug">{copy.banner}</span>
        <strong className="shrink-0 font-mono text-sm tabular-nums sm:text-base" data-testid="secure-league-timer">
          {minutes}:{String(seconds).padStart(2, '0')}
        </strong>
      </div>
      {notice && !blocked && <p role="status" className="text-xs text-text-secondary">{notice}</p>}
      <div inert={blocked||remaining===0} aria-hidden={blocked||remaining===0}>{children}</div>
      <dialog ref={dialogRef} onCancel={e=>{e.preventDefault();onExit();}} aria-labelledby="league-warning-title" className="league-warning-dialog fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,600px)] overflow-y-auto rounded-3xl border border-amber-500/30 bg-surface-elevated p-5 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:p-7">
        <div className="flex items-center gap-4"><div className="league-exam-orb league-warning-orb" aria-hidden="true"><AlertTriangle className="size-10"/></div><h2 id="league-warning-title" className="flex-1 text-xl font-black sm:text-2xl">{copy.warning}</h2><button type="button" aria-label={copy.close} className="rounded-lg px-3 py-1 text-xl" onClick={onExit}>×</button></div>
        <p className="mt-3 text-sm">{notice||copy.events.fullscreen_exit}</p>
        <p className="mt-2 text-sm">Your exam timer continues. Remaining: <strong className="font-mono">{minutes}:{String(seconds).padStart(2,'0')}</strong></p>
        <div className="mt-5 flex flex-wrap gap-2"><button type="button" className="rounded-lg bg-primary px-4 py-2 font-semibold text-white" disabled={restoring||remaining===0} onClick={async()=>{setRestoring(true);try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();if(document.fullscreenElement&&!document.hidden){++warningSequence.current;setBlocked(false);setNotice('');}}catch{setNotice(copy.failed);}finally{setRestoring(false);}}}>{copy.return}</button><button type="button" className="rounded-lg border border-border px-4 py-2" onClick={onExit}>{copy.exit}</button></div>
      </dialog>
    </div>
  );
}
