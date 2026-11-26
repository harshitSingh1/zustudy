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
  onDeadline,
  children,
}: {
  seasonId: string;
  deadlineAt: string;
  onForfeit: () => void;
  onDeadline: () => void | Promise<void>;
  children: ReactNode;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState('');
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
      if (forfeited.current || (event === 'heartbeat' && inFlight.current)) return;
      if (event === 'heartbeat') inFlight.current = true;
      try {
        const result = await reportSecureLeagueEvent(seasonId, event);
        if (!mounted.current) return;
        if (result.state !== 'active') {
          forfeit('Exam session ended');
        } else if (event !== 'heartbeat') {
          setNotice('Warning ' + (result.incidents ?? 1) +
            ': exam rules reminder. Your timer continues.');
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
      {!document.fullscreenElement && <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm" onClick={()=>void document.documentElement.requestFullscreen?.().catch(()=>undefined)}>Return to fullscreen</button>}
      {notice && <div role="alert" className="rounded-lg border border-amber-500 bg-amber-500/10 p-3 text-sm">{notice}</div>}
      {children}
    </div>
  );
}
