import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FastForward,
  Keyboard,
  Pause,
  Play,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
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
  onStartBreak?: () => void;
  onPauseBreak: () => void;
  onResumeBreak: () => void;
  onFinishBreakEarly: () => void;
  onFinishSession: () => void;
  onResetSession?: () => void;
}

export function FocusControlsBar({
  activeTimer,
  canStart,
  onStart,
  onPause,
  onResume,
  onPauseBreak,
  onResumeBreak,
  onFinishBreakEarly,
  onFinishSession,
}: FocusControlsBarProps) {
  const { t } = useTranslation();
  const [showShortcutTip, setShowShortcutTip] = useState(false);

  const status = activeTimer?.status ?? 'idle';

  // Keyboard shortcut: Spacebar to pause/resume active session when not focused inside an input/textarea/select/button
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
      } else if (status === 'paused' || status === 'interrupted') {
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

  return (
    <div
      data-testid="focus-controls-bar"
      className="flex w-full flex-col items-center gap-2.5"
    >
      <div className="flex w-full flex-wrap items-center justify-center gap-3">
        {status === 'idle' ? (
          <button
            type="button"
            disabled={!canStart}
            data-testid="focus-start-button"
            onClick={onStart}
            className="inline-flex h-13 w-full max-w-xs items-center justify-center gap-2.5 rounded-2xl border-2 border-slate-900 bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 px-8 text-base font-extrabold tracking-wide text-white shadow-[0_6px_0_0_#0f172a] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_0_0_#0f172a] active:translate-y-0.5 active:shadow-[0_2px_0_0_#0f172a] disabled:cursor-not-allowed disabled:opacity-50 dark:border-sky-300/40 dark:shadow-[0_6px_0_0_rgba(14,165,233,0.3)]"
          >
            <Play className="size-5 fill-current" />
            <span>{t('focus.controls.start')}</span>
          </button>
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
              className="min-w-36 rounded-2xl border-2 font-extrabold"
            >
              {t('focus.controls.pause')}
            </Button>

            <Button
              type="button"
              size="lg"
              data-testid="focus-finish-button"
              leadingIcon={<CheckCircle2 className="size-5" />}
              onClick={onFinishSession}
              className="min-w-36 rounded-2xl font-extrabold"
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
              className="min-w-36 rounded-2xl font-extrabold"
            >
              {t('focus.controls.resume')}
            </Button>

            <Button
              type="button"
              size="lg"
              variant="secondary"
              data-testid="focus-finish-button"
              leadingIcon={<CheckCircle2 className="size-5 text-emerald-500" />}
              onClick={onFinishSession}
              className="min-w-36 rounded-2xl border-2 font-extrabold"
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
              className="min-w-36 rounded-2xl border-2 font-extrabold"
            >
              {t('focus.controls.pauseBreak')}
            </Button>

            <Button
              type="button"
              size="lg"
              data-testid="focus-finish-break-early-button"
              leadingIcon={<FastForward className="size-5" />}
              onClick={onFinishBreakEarly}
              className="min-w-36 rounded-2xl font-extrabold"
            >
              {t('focus.controls.finishBreakEarly')}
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
              className="min-w-36 rounded-2xl border-2 font-extrabold"
            >
              {t('focus.controls.resumeBreak')}
            </Button>

            <Button
              type="button"
              size="lg"
              data-testid="focus-finish-break-early-button"
              leadingIcon={<FastForward className="size-5" />}
              onClick={onFinishBreakEarly}
              className="min-w-36 rounded-2xl font-extrabold"
            >
              {t('focus.controls.finishBreakEarly')}
            </Button>
          </>
        ) : null}

        {status === 'completed' ? (
          <Button
            type="button"
            size="lg"
            data-testid="focus-finish-button"
            leadingIcon={<CheckCircle2 className="size-5" />}
            onClick={onFinishSession}
            className="min-w-40 rounded-2xl font-extrabold"
          >
            {t('focus.completion.done')}
          </Button>
        ) : null}

        {/* Subtle Keyboard Shortcut Tooltip Icon during Active Session */}
        {status !== 'idle' && (
          <div className="relative">
            <button
              type="button"
              aria-label={t('focus.controls.keyboardHint')}
              onMouseEnter={() => setShowShortcutTip(true)}
              onMouseLeave={() => setShowShortcutTip(false)}
              onFocus={() => setShowShortcutTip(true)}
              onBlur={() => setShowShortcutTip(false)}
              className="inline-flex size-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-400 transition-colors hover:text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:text-slate-200"
            >
              <Keyboard className="size-4" />
            </button>
            {showShortcutTip && (
              <div
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-md dark:border-slate-700"
              >
                {t('focus.controls.keyboardHint')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

