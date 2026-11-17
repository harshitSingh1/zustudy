import { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  Pause,
  Play,
  Timer,
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { getLandingShowcaseCopy } from './landingShowcaseCopy';

const SUBJECT_ACCENT_STYLES = {
  quant: {
    bar: 'bg-teal-500 dark:bg-teal-400',
    badgeText: 'text-teal-700 dark:text-teal-300',
    ringStroke: '#14b8a6',
    activeBorder: 'border-teal-500/50 dark:border-teal-400/50',
    activeSurface: 'bg-teal-500/[0.06] dark:bg-teal-400/[0.08]',
  },
  english: {
    bar: 'bg-sky-500 dark:bg-sky-400',
    badgeText: 'text-sky-700 dark:text-sky-300',
    ringStroke: '#0ea5e9',
    activeBorder: 'border-sky-500/60 dark:border-sky-400/60',
    activeSurface: 'bg-sky-500/[0.07] dark:bg-sky-400/[0.09]',
  },
  gk: {
    bar: 'bg-amber-500 dark:bg-amber-400',
    badgeText: 'text-amber-700 dark:text-amber-300',
    ringStroke: '#f59e0b',
    activeBorder: 'border-amber-500/50 dark:border-amber-400/50',
    activeSurface: 'bg-amber-500/[0.06] dark:bg-amber-400/[0.08]',
  },
} as const;

export function HeroLearningUniverse() {
  const { language, t } = useTranslation();
  const copy = getLandingShowcaseCopy(language).hero;
  const previewCaption = getLandingShowcaseCopy(language).previewCaption;

  const [selectedBlockId, setSelectedBlockId] = useState<'quant' | 'english' | 'gk'>('english');
  const [focusPaused, setFocusPaused] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({
    quant: 1,
    english: 1,
    gk: 1,
  });

  const activeBlock =
    copy.studyBlocks.find((b) => b.id === selectedBlockId) ?? copy.studyBlocks[1];
  const accent = SUBJECT_ACCENT_STYLES[activeBlock.id];
  const chosenOptionIdx = selectedAnswers[activeBlock.id] ?? 1;
  const isChosenCorrect = chosenOptionIdx === activeBlock.correctIndex;

  // Progress ring geometry (r = 28, circumference ≈ 175.9)
  const circumference = 2 * Math.PI * 28;
  const ringProgress =
    activeBlock.statusType === 'completed'
      ? 1
      : activeBlock.statusType === 'active'
        ? 0.64
        : 0.18;
  const strokeDashoffset = circumference * (1 - ringProgress);

  return (
    <div
      role="region"
      aria-label={t('landing.hero.universeAria')}
      data-testid="hero-learning-universe"
      className="relative mx-auto w-full max-w-[640px]"
    >
      {/* Subtle atmospheric illumination behind the workspace panel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-[28px] bg-gradient-to-br from-sky-500/12 via-violet-500/10 to-teal-500/10 blur-2xl dark:from-sky-400/18 dark:via-violet-500/16 dark:to-teal-400/12"
      />

      {/* Main Connected Study Workspace Frame */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0d1526]/95 dark:shadow-[0_24px_60px_-16px_rgba(2,6,23,0.75)]">
        {/* Top Workspace Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-4 py-3 sm:px-5 dark:border-slate-800/80 dark:bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <span className="font-heading text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {copy.workspaceTitle}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t('landing.preview.subtitle')}
            </span>
          </div>
          <span className="font-mono text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
            {t('landing.preview.dailyGoalValue')}
          </span>
        </div>

        {/* Workspace Body: Connected 4-Part Composition */}
        <div className="space-y-4 p-4 sm:p-5">
          {/* Top Row: A. The Planned Day (Left) + B. The Active Focus State (Right) */}
          <div className="grid gap-3.5 sm:grid-cols-12">
            {/* A. THE PLANNED DAY */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:col-span-7 dark:border-slate-800/80 dark:bg-slate-900/50">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <CalendarClock aria-hidden="true" className="size-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{copy.scheduleHeading}</span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {copy.workspaceSubtitle.split(' ')[0]}
                </span>
              </div>

              <div className="space-y-2" role="tablist" aria-label={copy.scheduleHeading}>
                {copy.studyBlocks.map((block) => {
                  const isSelected = block.id === activeBlock.id;
                  const blockAccent = SUBJECT_ACCENT_STYLES[block.id];

                  return (
                    <button
                      key={block.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedBlockId(block.id);
                        setFocusPaused(false);
                      }}
                      className={cn(
                        'group flex w-full items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
                        isSelected
                          ? cn(
                              'bg-white shadow-2xs dark:bg-slate-900',
                              blockAccent.activeBorder,
                            )
                          : 'border-slate-200/70 bg-white/60 hover:border-slate-300 hover:bg-white dark:border-slate-800/70 dark:bg-slate-900/40 dark:hover:border-slate-700',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={cn('h-7 w-1 shrink-0 rounded-full', blockAccent.bar)}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                            {block.subject}
                          </p>
                          <p className="truncate font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {block.timeRange} · {block.duration}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {block.statusType === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                            <Check aria-hidden="true" className="size-3 stroke-[2.5]" />
                            {block.statusLabel}
                          </span>
                        ) : (
                          <span
                            className={cn(
                              'text-[11px] font-semibold',
                              block.statusType === 'active'
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-amber-600 dark:text-amber-400',
                            )}
                          >
                            {block.statusLabel}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* B. THE ACTIVE FOCUS STATE */}
            <div
              className={cn(
                'flex flex-col justify-between rounded-xl border p-3.5 transition-colors sm:col-span-5',
                accent.activeBorder,
                accent.activeSurface,
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Timer aria-hidden="true" className="size-3.5 text-violet-600 dark:text-violet-400" />
                  <span>{copy.focusHeading}</span>
                </div>
                <span className={cn('text-[11px] font-semibold', accent.badgeText)}>
                  {focusPaused ? copy.focusPausedLabel : copy.focusRunningLabel}
                </span>
              </div>

              {/* Central Progress Ring + Timer Readout */}
              <div className="my-2 flex items-center gap-3.5">
                <div className="relative flex size-16 shrink-0 items-center justify-center">
                  <svg
                    viewBox="0 0 68 68"
                    className="-rotate-90 size-16"
                    aria-hidden="true"
                  >
                    <circle
                      cx="34"
                      cy="34"
                      r="28"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      className="text-slate-200/90 dark:text-slate-800"
                    />
                    <circle
                      cx="34"
                      cy="34"
                      r="28"
                      fill="none"
                      stroke={accent.ringStroke}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <span className="font-mono text-xs font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                    {activeBlock.focusRemaining}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                    {activeBlock.subject}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-300">
                    {activeBlock.topicTitle}
                  </p>
                  <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {activeBlock.focusTotal}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200/70 pt-2 dark:border-slate-800/70">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Pomodoro / Countdown
                </span>
                <button
                  type="button"
                  onClick={() => setFocusPaused((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  {focusPaused ? (
                    <>
                      <Play aria-hidden="true" className="size-3 fill-current" />
                      {copy.resumeAction}
                    </>
                  ) : (
                    <>
                      <Pause aria-hidden="true" className="size-3" />
                      {copy.pauseAction}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* C. THE LEARNING AND PRACTICE STATE (Connected to Selected Subject) */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 dark:border-slate-800/80 dark:bg-slate-900/75">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <BookOpen aria-hidden="true" className="size-3.5 text-sky-600 dark:text-sky-400" />
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {copy.practiceHeading}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {activeBlock.topicTitle}
                </span>
              </div>

              <span
                className={cn(
                  'text-[11px] font-semibold',
                  isChosenCorrect
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-amber-600 dark:text-amber-400',
                )}
              >
                {isChosenCorrect ? copy.correctFeedback : copy.tryAnotherFeedback}
              </span>
            </div>

            <p className="mt-2.5 text-xs font-semibold leading-relaxed text-slate-800 sm:text-[13px] dark:text-slate-100">
              {activeBlock.questionPrompt}
            </p>

            {/* 4 Compact Interactive Options */}
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {activeBlock.options.map((opt, idx) => {
                const isSelected = chosenOptionIdx === idx;
                const isRightOption = idx === activeBlock.correctIndex;

                return (
                  <button
                    key={`${activeBlock.id}_opt_${idx}`}
                    type="button"
                    onClick={() =>
                      setSelectedAnswers((prev) => ({
                        ...prev,
                        [activeBlock.id]: idx,
                      }))
                    }
                    className={cn(
                      'flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-left font-mono text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
                      isSelected && isRightOption
                        ? 'border-teal-500/80 bg-teal-500/10 text-teal-900 dark:border-teal-400/80 dark:bg-teal-400/15 dark:text-teal-200'
                        : isSelected && !isRightOption
                          ? 'border-amber-500/80 bg-amber-500/10 text-amber-900 dark:border-amber-400/80 dark:bg-amber-400/15 dark:text-amber-200'
                          : 'border-slate-200/80 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:border-slate-700',
                    )}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && isRightOption && (
                      <Check aria-hidden="true" className="size-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mt-2 text-[11px] leading-normal text-slate-500 dark:text-slate-400">
              {activeBlock.shortcutNote}
            </p>
          </div>

          {/* D. THE PROGRESS OUTCOME (Weekly Consistency Rhythm Strip) */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 sm:flex-row sm:items-center dark:border-slate-800/80 dark:bg-slate-900/60">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {copy.progressHeading}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {copy.blocksCompletedLabel}
              </p>
            </div>

            {/* 7-Day Rhythm Cells */}
            <div className="flex items-center gap-1.5" aria-label={copy.progressHeading}>
              {copy.weeklyDays.map((dayLabel, idx) => {
                const isCompletedDay = idx < 4;
                const isToday = idx === 4;
                return (
                  <div
                    key={dayLabel}
                    className="flex flex-col items-center gap-1"
                  >
                    <div
                      className={cn(
                        'flex size-6 items-center justify-center rounded-md border text-[10px] font-bold transition-colors',
                        isCompletedDay
                          ? 'border-teal-500/40 bg-teal-500/15 text-teal-700 dark:border-teal-400/40 dark:bg-teal-400/20 dark:text-teal-300'
                          : isToday
                            ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:border-sky-400 dark:bg-sky-400/20 dark:text-sky-300'
                            : 'border-slate-200 bg-white/80 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500',
                      )}
                    >
                      {isCompletedDay ? (
                        <Check aria-hidden="true" className="size-3 stroke-[2.5]" />
                      ) : isToday ? (
                        '•'
                      ) : (
                        ''
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Honest Preview Caption */}
        <div className="border-t border-slate-200/70 bg-slate-50/90 px-4 py-2 text-center text-[11px] text-slate-500 dark:border-slate-800/80 dark:bg-slate-950/60 dark:text-slate-400">
          {previewCaption}
        </div>
      </div>
    </div>
  );
}
