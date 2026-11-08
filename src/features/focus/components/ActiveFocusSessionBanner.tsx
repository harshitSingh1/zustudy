import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Coffee, Flame, Pause } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import {
  computeTimerSnapshot,
  formatTimerClock,
} from '@/services/focus/timerEngine';
import { useFocusStore } from '@/store/useFocusStore';

export function ActiveFocusSessionBanner() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const activeTimer = useFocusStore((s) => s.activeTimer);
  const loadFocusModule = useFocusStore((s) => s.loadFocusModule);
  const status = useFocusStore((s) => s.status);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (status === 'idle') {
      void loadFocusModule();
    }
  }, [status, loadFocusModule]);

  useEffect(() => {
    if (!activeTimer) return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTimer]);

  if (!activeTimer || location.pathname === ROUTES.focus) {
    return null;
  }

  const snap = computeTimerSnapshot(activeTimer, nowMs);
  const isBreak =
    activeTimer.status === 'break_running' ||
    activeTimer.status === 'break_paused';
  const displayMs = isBreak
    ? snap.remainingBreakMs
    : activeTimer.mode === 'stopwatch'
      ? snap.focusedMs
      : snap.remainingFocusMs;

  return (
    <div
      role="region"
      aria-label={t('focus.banner.activeLabel')}
      data-testid="global-active-focus-banner"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/30 bg-primary/10 px-4 py-2 text-xs"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={isBreak ? 'success' : 'primary'}>
          {isBreak ? (
            <Coffee className="mr-1 size-3.5" />
          ) : activeTimer.status === 'paused' ? (
            <Pause className="mr-1 size-3.5" />
          ) : (
            <Flame className="mr-1 size-3.5" />
          )}
          {t(`focus.status.${activeTimer.status}`)}
        </Badge>

        <span className="font-heading font-bold text-foreground">
          {activeTimer.subjectName}
          {activeTimer.topicTitle ? ` · ${activeTimer.topicTitle}` : ''}
        </span>

        <span
          data-testid="global-active-focus-clock"
          className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono font-bold text-primary numeric-tabular"
        >
          {formatTimerClock(displayMs)}
        </span>
      </div>

      <Button
        type="button"
        size="xs"
        data-testid="global-active-focus-open-button"
        trailingIcon={<ArrowRight className="size-3.5" />}
        onClick={() => navigate(ROUTES.focus)}
      >
        {t('focus.banner.returnToFocus')}
      </Button>
    </div>
  );
}
