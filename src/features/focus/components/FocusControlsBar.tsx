import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  FastForward,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { formatTimerClock } from '@/services/focus/timerEngine';
import type {
  ActiveFocusTimerRecord,
  ComputedTimerSnapshot,
} from '@/types/domain';

interface FocusControlsBarProps {
  activeTimer: ActiveFocusTimerRecord | null;
  snapshot: ComputedTimerSnapshot | null;
  canStart: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStartBreak: () => void;
  onPauseBreak: () => void;
  onResumeBreak: () => void;
  onFinishBreakEarly: () => void;
  onFinishSession: () => void;
  onResetSession: () => void;
}

export function FocusControlsBar({
  activeTimer,
  snapshot,
  canStart,
  onStart,
  onPause,
  onResume,
  onStartBreak,
  onPauseBreak,
  onResumeBreak,
  onFinishBreakEarly,
  onFinishSession,
  onResetSession,
}: FocusControlsBarProps) {
  const { t } = useTranslation();
  const [confirmingReset, setConfirmingReset] = useState(false);

  const status = activeTimer?.status ?? 'idle';

  useEffect(() => {
    setConfirmingReset(false);
  }, [status, activeTimer?.id]);

  // Keyboard shortcut: Spacebar to pause/resume active session when not focused inside an input/textarea/select
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space') return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (status === 'running') {
        event.preventDefault();
        onPause();
      } else if (status === 'paused') {
        event.preventDefault();
        onResume();
      } else if (status === 'break_running') {
        event.preventDefault();
        onPauseBreak();
      } else if (status === 'break_paused') {
        event.preventDefault();
        onResumeBreak();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, onPause, onResume, onPauseBreak, onResumeBreak]);

  const hasAccumulatedTime = (snapshot?.focusedMs ?? 0) >= 5_000;

  function handleResetRequest() {
    if (hasAccumulatedTime) {
      setConfirmingReset(true);
    } else {
      onResetSession();
    }
  }

  return (
    <div
      data-testid="focus-controls-bar"
      className="flex flex-col items-center gap-3"
    >
      <div className="flex flex-wrap items-center justify-center gap-3">
        {status === 'idle' ? (
          <Button
            type="button"
            size="lg"
            disabled={!canStart}
            data-testid="focus-start-button"
            leadingIcon={<Play className="size-5" />}
            onClick={onStart}
          >
            {t('focus.controls.start')}
          </Button>
        ) : null}

        {status === 'running' ? (
          <>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              data-testid="focus-pause-button"
              leadingIcon={<Pause className="size-5" />}
              onClick={onPause}
            >
              {t('focus.controls.pause')}
            </Button>

            <Button
              type="button"
              size="lg"
              variant="outline"
              data-testid="focus-take-break-button"
              leadingIcon={<Coffee className="size-4 text-accent-mint" />}
              onClick={onStartBreak}
            >
              {t('focus.controls.takeBreak')}
            </Button>

            <Button
              type="button"
              size="lg"
              data-testid="focus-finish-button"
              leadingIcon={<CheckCircle2 className="size-5" />}
              onClick={onFinishSession}
            >
              {t('focus.controls.finish')}
            </Button>
          </>
        ) : null}

        {status === 'paused' || status === 'interrupted' ? (
          <>
            <Button
              type="button"
              size="lg"
              data-testid="focus-resume-button"
              leadingIcon={<Play className="size-5" />}
              onClick={onResume}
            >
              {t('focus.controls.resume')}
            </Button>

            <Button
              type="button"
              size="lg"
              variant="outline"
              data-testid="focus-take-break-button"
              leadingIcon={<Coffee className="size-4 text-accent-mint" />}
              onClick={onStartBreak}
            >
              {t('focus.controls.takeBreak')}
            </Button>

            <Button
              type="button"
              size="lg"
              variant="secondary"
              data-testid="focus-finish-button"
              leadingIcon={<CheckCircle2 className="size-5 text-success" />}
              onClick={onFinishSession}
            >
              {t('focus.controls.finish')}
            </Button>
          </>
        ) : null}

        {status === 'break_running' ? (
          <>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              data-testid="focus-pause-break-button"
              leadingIcon={<Pause className="size-5" />}
              onClick={onPauseBreak}
            >
              {t('focus.controls.pauseBreak')}
            </Button>

            <Button
              type="button"
              size="lg"
              data-testid="focus-finish-break-early-button"
              leadingIcon={<FastForward className="size-5" />}
              onClick={onFinishBreakEarly}
            >
              {t('focus.controls.finishBreakEarly')}
            </Button>

            <Button
              type="button"
              size="lg"
              variant="outline"
              data-testid="focus-finish-button"
              leadingIcon={<CheckCircle2 className="size-5" />}
              onClick={onFinishSession}
            >
              {t('focus.controls.finish')}
            </Button>
          </>
        ) : null}

        {status === 'break_paused' ? (
          <>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              data-testid="focus-resume-break-button"
              leadingIcon={<Play className="size-5" />}
              onClick={onResumeBreak}
            >
              {t('focus.controls.resumeBreak')}
            </Button>

            <Button
              type="button"
              size="lg"
              data-testid="focus-start-next-cycle-button"
              leadingIcon={<Play className="size-5" />}
              onClick={onFinishBreakEarly}
            >
              {t('focus.controls.startNextCycle')}
            </Button>

            <Button
              type="button"
              size="lg"
              variant="outline"
              data-testid="focus-finish-button"
              leadingIcon={<CheckCircle2 className="size-5" />}
              onClick={onFinishSession}
            >
              {t('focus.controls.finish')}
            </Button>
          </>
        ) : null}

        {status === 'completed' ? (
          <>
            <Button
              type="button"
              size="lg"
              variant="outline"
              data-testid="focus-take-break-button"
              leadingIcon={<Coffee className="size-4 text-accent-mint" />}
              onClick={onStartBreak}
            >
              {t('focus.controls.takeBreak')}
            </Button>

            <Button
              type="button"
              size="lg"
              data-testid="focus-finish-button"
              leadingIcon={<CheckCircle2 className="size-5" />}
              onClick={onFinishSession}
            >
              {t('focus.controls.finish')}
            </Button>
          </>
        ) : null}

        {status !== 'idle' ? (
          <Button
            type="button"
            size="lg"
            variant="ghost"
            data-testid="focus-reset-button"
            leadingIcon={<RotateCcw className="size-4" />}
            onClick={handleResetRequest}
          >
            {t('focus.controls.reset')}
          </Button>
        ) : null}
      </div>

      {/* Reset Confirmation Alert */}
      {confirmingReset ? (
        <div
          role="alert"
          data-testid="focus-reset-confirm-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs"
        >
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-foreground">
              {t('focus.controls.confirmResetTitle')}
            </span>
            <span className="text-foreground-soft">
              {t('focus.controls.confirmResetDesc').replace(
                '{time}',
                formatTimerClock(snapshot?.focusedMs ?? 0),
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="xs"
              variant="destructive"
              data-testid="focus-confirm-reset-action"
              onClick={() => {
                setConfirmingReset(false);
                onResetSession();
              }}
            >
              {t('focus.controls.confirmResetAction')}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              data-testid="focus-cancel-reset-action"
              onClick={() => setConfirmingReset(false)}
            >
              {t('focus.controls.cancelReset')}
            </Button>
          </div>
        </div>
      ) : null}

      {status !== 'idle' ? (
        <p className="text-[11px] text-foreground-subtle">
          {t('focus.controls.keyboardHint')}
        </p>
      ) : null}
    </div>
  );
}
