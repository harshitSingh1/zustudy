import { Coffee, Flame, Pause, Sparkles, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { formatTimerClock } from '@/services/focus/timerEngine';
import type {
  ActiveFocusTimerRecord,
  ComputedTimerSnapshot,
  FocusTimerMode,
  SubjectColorKey,
} from '@/types/domain';

interface FocusTimerDialProps {
  activeTimer: ActiveFocusTimerRecord | null;
  snapshot: ComputedTimerSnapshot | null;
  previewMode: FocusTimerMode;
  previewSubjectName: string;
  previewSubjectColorKey: SubjectColorKey;
  previewSubjectIconKey: string;
  previewTopicTitle?: string;
  previewSessionTitle?: string;
  previewTargetMinutes: number;
  previewPomodoroCycles: number;
  todayTimerMinutes: number;
}

export function FocusTimerDial({
  activeTimer,
  snapshot,
  previewMode,
  previewSubjectName,
  previewSubjectColorKey,
  previewSubjectIconKey,
  previewTopicTitle,
  previewSessionTitle,
  previewTargetMinutes,
  previewPomodoroCycles,
  todayTimerMinutes,
}: FocusTimerDialProps) {
  const { t } = useTranslation();

  const status = activeTimer?.status ?? 'idle';
  const mode = activeTimer?.mode ?? previewMode;
  const subjectName = activeTimer?.subjectName ?? previewSubjectName;
  const subjectColorKey = activeTimer?.subjectColorKey ?? previewSubjectColorKey;
  const subjectIconKey = activeTimer?.subjectIconKey ?? previewSubjectIconKey;
  const topicTitle = activeTimer?.topicTitle ?? previewTopicTitle;
  const sessionTitle = activeTimer?.sessionTitle || previewSessionTitle || subjectName;

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === subjectColorKey) ?? SUBJECT_COLORS[0];

  const isBreak = status === 'break_running' || status === 'break_paused';
  const isRunning = status === 'running' || status === 'break_running';

  // Primary clock display:
  // - Break mode: remaining break time
  // - Countdown / Pomodoro: remaining focus time
  // - Stopwatch: elapsed focus time
  let primaryClockMs = 0;
  let secondaryClockMs = 0;
  let ringPercentage = 0;

  if (!activeTimer || !snapshot) {
    primaryClockMs =
      mode === 'stopwatch' ? 0 : Math.max(1, previewTargetMinutes) * 60_000;
    secondaryClockMs = 0;
    ringPercentage = 0;
  } else if (isBreak) {
    primaryClockMs = snapshot.remainingBreakMs;
    secondaryClockMs = snapshot.focusedMs;
    ringPercentage = snapshot.breakProgressPercentage;
  } else if (mode === 'stopwatch') {
    primaryClockMs = snapshot.focusedMs;
    secondaryClockMs =
      activeTimer.plannedMinutes > 0
        ? Math.max(0, activeTimer.plannedMinutes * 60_000 - snapshot.focusedMs)
        : 0;
    ringPercentage =
      activeTimer.plannedMinutes > 0
        ? Math.min(
            100,
            Math.round(
              (snapshot.focusedMs / (activeTimer.plannedMinutes * 60_000)) * 100,
            ),
          )
        : Math.min(100, Math.round(((snapshot.focusedSeconds % 3600) / 3600) * 100));
  } else {
    primaryClockMs = snapshot.remainingFocusMs;
    secondaryClockMs = snapshot.focusedMs;
    ringPercentage = snapshot.focusProgressPercentage;
  }

  const primaryClockText = formatTimerClock(primaryClockMs);
  const elapsedFocusText = formatTimerClock(snapshot?.focusedMs ?? 0);
  const breakMinutesRounded = snapshot
    ? Math.round(snapshot.totalBreakMs / 60_000)
    : 0;

  // SVG Ring Geometry
  const size = 288;
  const strokeWidth = 10;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, ringPercentage)) / 100) * circumference;

  const totalCycles =
    activeTimer?.sessionsBeforeLongBreak ?? previewPomodoroCycles;
  const currentCycle = activeTimer
    ? (activeTimer.completedFocusCycles % Math.max(1, totalCycles)) + 1
    : 1;

  function getStatusBadgeVariant() {
    switch (status) {
      case 'running':
        return 'primary' as const;
      case 'break_running':
      case 'break_paused':
        return 'success' as const;
      case 'paused':
      case 'interrupted':
        return 'warning' as const;
      case 'completed':
        return 'success' as const;
      case 'idle':
      default:
        return 'outline' as const;
    }
  }

  return (
    <Card
      data-testid="focus-timer-dial-card"
      className={cn(
        'relative overflow-hidden border transition-colors',
        isBreak
          ? 'border-accent-mint/40 bg-surface'
          : isRunning
            ? 'border-primary/40 bg-surface'
            : 'border-border bg-surface',
      )}
    >
      <CardContent className="flex flex-col items-center gap-6 p-6 sm:p-8">
        {/* Top Subject + Status Bar */}
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                colorMeta.badgeClass,
              )}
            >
              <OnboardingIcon iconKey={subjectIconKey} className="size-5" />
            </span>
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  data-testid="focus-dial-subject-name"
                  className="font-heading text-base font-bold text-foreground sm:text-lg"
                >
                  {subjectName}
                </h2>
                <Badge variant="outline" data-testid="focus-dial-mode-badge">
                  {t(`focus.mode.${mode}`)}
                </Badge>
              </div>
              <p
                data-testid="focus-dial-topic-title"
                className="text-xs text-foreground-soft"
              >
                {topicTitle || sessionTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant={getStatusBadgeVariant()}
              data-testid="focus-dial-status-badge"
            >
              {status === 'running' ? (
                <Flame className="mr-1 size-3.5" />
              ) : isBreak ? (
                <Coffee className="mr-1 size-3.5" />
              ) : status === 'paused' ? (
                <Pause className="mr-1 size-3.5" />
              ) : (
                <Timer className="mr-1 size-3.5" />
              )}
              {t(`focus.status.${status}`)}
            </Badge>
          </div>
        </div>

        {/* Circular SVG Precision Timer Ring */}
        <div className="relative flex items-center justify-center">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90 transform"
            aria-hidden="true"
          >
            {/* Background Track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-border"
            />
            {/* Animated Progress Arc */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={cn(
                'transition-[stroke-dashoffset] duration-300 ease-out',
                isBreak ? 'text-accent-mint' : 'text-primary',
              )}
            />
          </svg>

          {/* Center Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-6 text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {isBreak
                ? t('focus.dial.breakRemainingLabel')
                : mode === 'stopwatch'
                  ? t('focus.dial.elapsedLabel')
                  : t('focus.dial.remainingLabel')}
            </span>

            <div
              role="timer"
              aria-live="off"
              data-testid="focus-timer-clock-readout"
              className="font-mono text-5xl font-extrabold tracking-tight text-foreground numeric-tabular sm:text-6xl"
            >
              {primaryClockText}
            </div>

            {mode !== 'stopwatch' || isBreak ? (
              <span
                data-testid="focus-timer-elapsed-readout"
                className="text-xs font-medium text-foreground-soft numeric-tabular"
              >
                {t('focus.dial.elapsedLabel')}: {elapsedFocusText}
              </span>
            ) : secondaryClockMs > 0 ? (
              <span className="text-xs font-medium text-foreground-soft numeric-tabular">
                {t('focus.dial.remainingLabel')}: {formatTimerClock(secondaryClockMs)}
              </span>
            ) : null}

            {/* Pomodoro Cycle Indicator Dots */}
            {mode === 'pomodoro' ? (
              <div
                data-testid="focus-pomodoro-cycle-indicator"
                className="mt-1.5 flex items-center gap-1.5"
              >
                {Array.from({ length: Math.max(1, totalCycles) }).map((_, i) => {
                  const completed = activeTimer
                    ? i < activeTimer.completedFocusCycles % Math.max(1, totalCycles)
                    : false;
                  const active = i + 1 === currentCycle && !isBreak;
                  return (
                    <span
                      key={i}
                      className={cn(
                        'h-2 rounded-full transition-all',
                        completed
                          ? 'w-2 bg-accent-mint'
                          : active
                            ? 'w-5 bg-primary'
                            : 'w-2 bg-border-strong',
                      )}
                    />
                  );
                })}
                <span className="ml-1 text-[11px] font-semibold text-foreground-subtle numeric-tabular">
                  {t('focus.dial.pomodoroCycleLabel')
                    .replace('{current}', String(currentCycle))
                    .replace('{total}', String(totalCycles))}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Break Wellness Suggestions when in Break Mode */}
        {isBreak ? (
          <div
            data-testid="focus-break-wellness-panel"
            className="flex w-full flex-col gap-2 rounded-xl border border-accent-mint/30 bg-accent-mint/10 p-4 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <Coffee className="size-4 text-accent-mint" />
                {activeTimer?.currentBreakKind === 'long'
                  ? t('focus.break.longBadge')
                  : t('focus.break.shortBadge')}
              </span>
              <Sparkles className="size-4 text-accent-mint" />
            </div>
            <p className="text-foreground-soft">{t('focus.break.subtitle')}</p>
            <ul className="mt-1 grid grid-cols-1 gap-1.5 text-foreground sm:grid-cols-3">
              <li className="rounded-lg border border-border bg-surface/80 p-2">
                {t('focus.break.tip1')}
              </li>
              <li className="rounded-lg border border-border bg-surface/80 p-2">
                {t('focus.break.tip2')}
              </li>
              <li className="rounded-lg border border-border bg-surface/80 p-2">
                {t('focus.break.tip3')}
              </li>
            </ul>
          </div>
        ) : null}

        {/* Live Session Metrics Strip */}
        <div className="grid w-full grid-cols-2 gap-2.5 border-t border-border pt-4 text-xs sm:grid-cols-4">
          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/50 px-3 py-2">
            <span className="text-foreground-subtle">
              {t('focus.dial.elapsedLabel')}
            </span>
            <span
              data-testid="focus-metric-elapsed"
              className="font-mono font-bold text-foreground numeric-tabular"
            >
              {elapsedFocusText}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/50 px-3 py-2">
            <span className="text-foreground-subtle">
              {t('focus.completion.pauseCount')}
            </span>
            <span
              data-testid="focus-metric-pauses"
              className="font-mono font-bold text-foreground numeric-tabular"
            >
              {t('focus.dial.pausedCountLabel').replace(
                '{count}',
                String(activeTimer?.pauseCount ?? 0),
              )}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/50 px-3 py-2">
            <span className="text-foreground-subtle">
              {t('focus.completion.breakDuration')}
            </span>
            <span
              data-testid="focus-metric-break"
              className="font-mono font-bold text-foreground numeric-tabular"
            >
              {t('focus.dial.breakTimeLabel').replace(
                '{min}',
                String(breakMinutesRounded),
              )}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/50 px-3 py-2">
            <span className="text-foreground-subtle">
              {t('focus.history.metric.todayTimer')}
            </span>
            <span
              data-testid="focus-metric-today"
              className="font-mono font-bold text-primary numeric-tabular"
            >
              {t('focus.dial.todayFocusedLabel').replace(
                '{min}',
                String(todayTimerMinutes),
              )}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
