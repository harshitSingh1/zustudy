import React from 'react';
import { CalendarCheck, Clock, Flame, Info } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import type { TwelveMonthActivitySummary } from '@/services/analytics/studyTimeAggregator';

interface ProgressEssentialCardsProps {
  summary: TwelveMonthActivitySummary;
}

export const ProgressEssentialCards: React.FC<ProgressEssentialCardsProps> = ({
  summary,
}) => {
  const { t } = useTranslation();

  const totalFormatted = formatDuration(summary.totalStudyMinutes * 60_000);
  const currentStreakLabel =
    summary.currentStreakDays === 1
      ? t('progress.kpi.studyStreak.singleDay')
      : summary.currentStreakDays > 1
        ? t('progress.kpi.studyStreak.days').replace(
            '{count}',
            String(summary.currentStreakDays),
          )
        : t('progress.kpi.studyStreak.empty');

  const studyTimeTooltip = t('progress.cards.studyTime.tooltip');
  const studyDaysTooltip = t('progress.cards.studyDays.tooltip');
  const streakTooltip = t('progress.cards.currentStreak.tooltip').replace(
    '{best}',
    String(summary.longestStreakDays),
  );

  return (
    <div
      data-testid="progress-essential-cards"
      className="grid grid-cols-1 gap-4 md:grid-cols-3"
    >
      {/* 1. Study Time Card */}
      <div
        data-testid="kpi-total-study-time"
        title={studyTimeTooltip}
        className="group relative flex flex-col justify-between gap-3 rounded-3xl border border-border bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-sky-500/40 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-wider uppercase text-foreground-subtle">
              {t('progress.cards.studyTime.title')}
            </span>
            <Info
              aria-label={studyTimeTooltip}
              className="size-3.5 text-foreground-subtle/70 transition-colors group-hover:text-sky-500"
            />
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <Clock className="size-5" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span
            data-testid="kpi-total-study-time-value"
            className="font-heading text-3xl font-black tracking-tight text-foreground sm:text-4xl numeric-tabular"
          >
            {totalFormatted}
          </span>
          <span className="text-xs font-semibold text-foreground-soft">
            {t('progress.cards.studyTime.sub')}
          </span>
        </div>
      </div>

      {/* 2. Study Days Card */}
      <div
        data-testid="kpi-study-days-card"
        title={studyDaysTooltip}
        className="group relative flex flex-col justify-between gap-3 rounded-3xl border border-border bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-violet-500/40 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-wider uppercase text-foreground-subtle">
              {t('progress.cards.studyDays.title')}
            </span>
            <Info
              aria-label={studyDaysTooltip}
              className="size-3.5 text-foreground-subtle/70 transition-colors group-hover:text-violet-500"
            />
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <CalendarCheck className="size-5" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span
            data-testid="kpi-study-days-value"
            className="font-heading text-3xl font-black tracking-tight text-foreground sm:text-4xl numeric-tabular"
          >
            {summary.qualifyingStudyDaysCount}
          </span>
          <span className="text-xs font-semibold text-foreground-soft">
            {t('progress.cards.studyDays.sub')}
          </span>
        </div>
      </div>

      {/* 3. Current Streak Card */}
      <div
        data-testid="kpi-current-streak-card"
        title={streakTooltip}
        className="group relative flex flex-col justify-between gap-3 rounded-3xl border border-border bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-amber-500/40 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-wider uppercase text-foreground-subtle">
              {t('progress.cards.currentStreak.title')}
            </span>
            <Info
              aria-label={streakTooltip}
              className="size-3.5 text-foreground-subtle/70 transition-colors group-hover:text-amber-500"
            />
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Flame className="size-5" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span
            data-testid="consistency-current-streak"
            className="font-heading text-3xl font-black tracking-tight text-foreground sm:text-4xl numeric-tabular"
          >
            {currentStreakLabel}
          </span>
          <span className="text-xs font-semibold text-foreground-soft numeric-tabular">
            {summary.longestStreakDays > 0
              ? t('progress.cards.currentStreak.bestSub').replace(
                  '{best}',
                  String(summary.longestStreakDays),
                )
              : t('progress.cards.currentStreak.startSub')}
          </span>
        </div>
      </div>
    </div>
  );
};
