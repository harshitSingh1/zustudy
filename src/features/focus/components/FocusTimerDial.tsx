import { Coffee, Flame, Pause, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
  todayTimerMinutes?: number;
}

export function FocusTimerDial({
  activeTimer,
  snapshot,
  previewMode,
  previewSubjectName,
  previewSubjectColorKey,
  previewSubjectIconKey,
  previewTopicTitle,
  previewTargetMinutes,
  previewPomodoroCycles,
}: FocusTimerDialProps) {
  const { t } = useTranslation();

  const status = activeTimer?.status ?? 'idle';
  const mode = activeTimer?.mode ?? previewMode;
  const subjectName = activeTimer?.subjectName ?? previewSubjectName;
  const subjectColorKey = activeTimer?.subjectColorKey ?? previewSubjectColorKey;
  const subjectIconKey = activeTimer?.subjectIconKey ?? previewSubjectIconKey;
  const topicTitle = activeTimer?.topicTitle ?? previewTopicTitle;

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === subjectColorKey) ?? SUBJECT_COLORS[0];

  const isBreak = status === 'break_running' || status === 'break_paused';
  const isRunning = status === 'running' || status === 'break_running';
  const isPaused =
    status === 'paused' ||
    status === 'break_paused' ||
    status === 'interrupted';

  // Primary clock display:
  // - Break mode: remaining break time
  // - Countdown / Pomodoro: remaining focus time
  // - Stopwatch: elapsed focus time
  let primaryClockMs = 0;
  let ringPercentage = 0;

  if (!activeTimer || !snapshot) {
    primaryClockMs =
      mode === 'stopwatch' ? 0 : Math.max(1, previewTargetMinutes) * 60_000;
    ringPercentage = 0;
  } else if (isBreak) {
    primaryClockMs = snapshot.remainingBreakMs;
    ringPercentage = snapshot.breakProgressPercentage;
  } else if (mode === 'stopwatch') {
    primaryClockMs = snapshot.focusedMs;
    ringPercentage =
      activeTimer.plannedMinutes > 0
        ? Math.min(
            100,
            Math.round(
              (snapshot.focusedMs / (activeTimer.plannedMinutes * 60_000)) * 100,
            ),
          )
        : Math.min(
            100,
            Math.round(((snapshot.focusedSeconds % 3600) / 3600) * 100),
          );
  } else {
    primaryClockMs = snapshot.remainingFocusMs;
    ringPercentage = snapshot.focusProgressPercentage;
  }

  const primaryClockText = formatTimerClock(primaryClockMs);

  // SVG Ring Geometry
  const size = 300;
  const center = size / 2;
  const strokeWidth = 12;
  const radius = (size - strokeWidth * 3.2) / 2;
  const innerRadius = radius - 16;
  const circumference = 2 * Math.PI * radius;
  const clampedPercent = Math.min(100, Math.max(0, ringPercentage));
  const strokeDashoffset =
    circumference - (clampedPercent / 100) * circumference;

  // Progress head coordinates (starts at top -90deg)
  const angleRad = ((clampedPercent / 100) * 360 - 90) * (Math.PI / 180);
  const headX = center + radius * Math.cos(angleRad);
  const headY = center + radius * Math.sin(angleRad);

  const totalCycles =
    activeTimer?.sessionsBeforeLongBreak ?? previewPomodoroCycles;
  const currentCycle = activeTimer
    ? (activeTimer.completedFocusCycles % Math.max(1, totalCycles)) + 1
    : 1;

  return (
    <div
      data-testid="focus-timer-dial-card"
      className={cn(
        'relative flex flex-col items-center overflow-hidden rounded-3xl border-2 px-5 py-7 transition-all duration-500 sm:px-8 sm:py-9',
        isBreak
          ? 'border-emerald-400/50 bg-gradient-to-b from-white via-emerald-50/30 to-teal-50/40 shadow-[0_20px_50px_-15px_rgba(16,185,129,0.18)] dark:border-emerald-400/40 dark:from-[#111A2D] dark:via-[#11242B] dark:to-[#131F36] dark:shadow-[0_24px_60px_-15px_rgba(16,185,129,0.25)]'
          : isRunning
            ? 'border-sky-400/60 bg-gradient-to-b from-white via-sky-50/30 to-violet-50/30 shadow-[0_20px_50px_-15px_rgba(14,165,233,0.2)] dark:border-sky-400/50 dark:from-[#111A2D] dark:via-[#131E38] dark:to-[#181B38] dark:shadow-[0_24px_60px_-15px_rgba(56,189,248,0.25)]'
            : isPaused
              ? 'border-amber-400/50 bg-gradient-to-b from-white to-amber-50/20 shadow-lg dark:border-amber-400/40 dark:from-[#111A2D] dark:to-[#191B2C]'
              : 'border-slate-200/90 bg-gradient-to-b from-white via-slate-50/40 to-sky-50/20 shadow-[0_16px_40px_-15px_rgba(15,23,42,0.08)] dark:border-slate-700/80 dark:from-[#111A2D] dark:via-[#131D33] dark:to-[#151F36] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.5)]',
      )}
    >
      {/* Ambient Radial Glow & Subtle Gaming HUD Corner Geometry */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl transition-opacity duration-700',
          isBreak
            ? 'bg-emerald-400/20 opacity-90 dark:bg-emerald-400/15'
            : isRunning
              ? 'bg-sky-400/25 opacity-100 dark:bg-sky-400/20'
              : 'bg-violet-400/15 opacity-60 dark:bg-sky-500/10',
        )}
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25 dark:opacity-20"
      >
        <defs>
          <pattern
            id="focus-hud-grid"
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.6"
              className="text-slate-300 dark:text-slate-700"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#focus-hud-grid)" />
      </svg>

      {/* Top Subject & Status Pill Header */}
      <div className="relative z-10 mb-5 flex w-full flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-xl border shadow-2xs',
              colorMeta.badgeClass,
            )}
          >
            <OnboardingIcon iconKey={subjectIconKey} className="size-4" />
          </span>
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="focus-dial-subject-name"
                className="font-heading text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-slate-100"
              >
                {subjectName}
              </span>
              <Badge
                variant="outline"
                data-testid="focus-dial-mode-badge"
                className="text-[11px] font-bold"
              >
                {t(`focus.mode.${mode}`)}
              </Badge>
            </div>
            {topicTitle && (
              <span
                data-testid="focus-dial-topic-title"
                className="line-clamp-1 text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                {topicTitle}
              </span>
            )}
          </div>
        </div>

        {/* Status Badge */}
        <div
          data-testid="focus-dial-status-badge"
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold tracking-wide shadow-2xs transition-colors',
            isBreak
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300'
              : status === 'running'
                ? 'border-sky-400/60 bg-sky-500/15 text-sky-700 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-300'
                : isPaused
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-700 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'border-slate-200 bg-slate-100/90 text-slate-600 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-300',
          )}
        >
          {status === 'running' ? (
            <Flame className="size-3.5 text-sky-500 dark:text-sky-400" />
          ) : isBreak ? (
            <Coffee className="size-3.5 text-emerald-500 dark:text-emerald-400" />
          ) : isPaused ? (
            <Pause className="size-3.5 text-amber-500 dark:text-amber-400" />
          ) : (
            <Sparkles className="size-3.5 text-violet-500 dark:text-violet-400" />
          )}
          <span>{t(`focus.status.${status}`)}</span>
        </div>
      </div>

      {/* 3D Layered Circular Timer Dial */}
      <div className="relative z-10 my-1 flex items-center justify-center">
        {/* Outer 3D Bevel Halo */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-2 rounded-full border transition-all duration-500',
            isBreak
              ? 'border-emerald-400/25 bg-gradient-to-br from-emerald-500/5 via-transparent to-teal-500/10 shadow-[inset_0_2px_20px_rgba(16,185,129,0.12)]'
              : isRunning
                ? 'border-sky-400/30 bg-gradient-to-br from-sky-500/10 via-transparent to-violet-500/10 shadow-[inset_0_2px_24px_rgba(56,189,248,0.16)]'
                : 'border-slate-200/70 bg-gradient-to-br from-slate-100/40 via-transparent to-slate-200/30 dark:border-slate-800/90 dark:from-slate-800/30 dark:to-slate-900/40',
          )}
        />

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="relative z-10 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="focus-ring-grad-active"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="50%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <linearGradient
              id="focus-ring-grad-break"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="55%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <linearGradient
              id="focus-ring-grad-paused"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
            <filter
              id="focus-ring-glow"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Subtle Inner Decorative Dashed Ring */}
          <circle
            cx={center}
            cy={center}
            r={innerRadius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={1.25}
            strokeDasharray="3 6"
            className="text-slate-300/70 dark:text-slate-700/70"
          />

          {/* 12 Perimeter Clock Tick Marks */}
          {Array.from({ length: 12 }).map((_, idx) => {
            const tickAngle = (idx * 30 - 90) * (Math.PI / 180);
            const r1 = radius + 12;
            const r2 = radius + (idx % 3 === 0 ? 18 : 15);
            return (
              <line
                key={idx}
                x1={center + r1 * Math.cos(tickAngle)}
                y1={center + r1 * Math.sin(tickAngle)}
                x2={center + r2 * Math.cos(tickAngle)}
                y2={center + r2 * Math.sin(tickAngle)}
                stroke="currentColor"
                strokeWidth={idx % 3 === 0 ? 2 : 1.2}
                strokeLinecap="round"
                className="text-slate-300 dark:text-slate-700"
              />
            );
          })}

          {/* Background Ring Track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200/90 dark:text-slate-800/90"
          />

          {/* Animated Progress Ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke={
              isBreak
                ? 'url(#focus-ring-grad-break)'
                : isPaused
                  ? 'url(#focus-ring-grad-paused)'
                  : 'url(#focus-ring-grad-active)'
            }
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform={`rotate(-90 ${center} ${center})`}
            filter={isRunning ? 'url(#focus-ring-glow)' : undefined}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />

          {/* Glowing Progress Head Indicator */}
          {clampedPercent > 0 && (
            <circle
              cx={headX}
              cy={headY}
              r={strokeWidth * 0.62}
              className={cn(
                'fill-white stroke-[3px] transition-all duration-300',
                isBreak
                  ? 'stroke-emerald-400'
                  : isPaused
                    ? 'stroke-amber-400'
                    : 'stroke-sky-400',
              )}
            />
          )}
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <span className="mb-1 text-[11px] font-extrabold tracking-widest text-slate-400 uppercase dark:text-slate-400">
            {isBreak
              ? activeTimer?.currentBreakKind === 'long'
                ? t('focus.break.longBadge')
                : t('focus.status.break_running')
              : mode === 'stopwatch'
                ? t('focus.dial.elapsedLabel')
                : t('focus.dial.remainingLabel')}
          </span>

          <div
            role="timer"
            aria-live="off"
            data-testid="focus-timer-clock-readout"
            className={cn(
              'font-mono text-5xl font-black tracking-tight numeric-tabular transition-colors sm:text-6xl',
              isBreak
                ? 'text-emerald-600 dark:text-emerald-300'
                : 'text-slate-900 dark:text-white',
            )}
          >
            {primaryClockText}
          </div>

          {/* Pomodoro Cycle Indicator Dots */}
          {mode === 'pomodoro' && (
            <div
              data-testid="focus-pomodoro-cycle-indicator"
              className="mt-3 flex flex-col items-center gap-1.5"
            >
              <div className="flex items-center gap-1.5">
                {Array.from({ length: Math.max(1, totalCycles) }).map(
                  (_, i) => {
                    const completed = activeTimer
                      ? i <
                        activeTimer.completedFocusCycles %
                          Math.max(1, totalCycles)
                      : false;
                    const active = i + 1 === currentCycle && !isBreak;
                    return (
                      <span
                        key={i}
                        className={cn(
                          'h-2 rounded-full transition-all duration-300',
                          completed
                            ? 'w-2.5 bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                            : active
                              ? 'w-6 bg-gradient-to-r from-sky-400 to-violet-500 shadow-[0_0_10px_rgba(56,189,248,0.5)]'
                              : 'w-2 bg-slate-300 dark:bg-slate-700',
                        )}
                      />
                    );
                  },
                )}
              </div>
              <span className="text-[11px] font-bold text-slate-500 numeric-tabular dark:text-slate-400">
                {t('focus.dial.pomodoroCycleLabel')
                  .replace('{current}', String(currentCycle))
                  .replace('{total}', String(totalCycles))}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

