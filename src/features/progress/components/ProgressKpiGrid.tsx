import {
  CalendarCheck2,
  Clock,
  Flame,
  Layers,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type { PeriodKpiSummary } from '@/types/domain';

interface ProgressKpiGridProps {
  kpis: PeriodKpiSummary;
  onConfigureGoals?: () => void;
}

export function ProgressKpiGrid({
  kpis,
  onConfigureGoals,
}: ProgressKpiGridProps) {
  const { t } = useTranslation();

  const totalFormatted = formatDuration(kpis.totalActualMinutes * 60_000);
  const timerFormatted = formatDuration(kpis.timerMinutes * 60_000);
  const manualFormatted = formatDuration(kpis.manualMinutes * 60_000);
  const dailyAvgFormatted = formatDuration(kpis.dailyAverageMinutes * 60_000);
  const goalTargetFormatted = formatDuration(kpis.goalTargetMinutes * 60_000);

  return (
    <section
      aria-label={t('progress.kpi.totalStudyTime.title')}
      data-testid="progress-kpi-grid"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
    >
      {/* 1. Total Study Time */}
      <Card data-testid="kpi-total-study-time">
        <CardContent className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('progress.kpi.totalStudyTime.title')}
            </span>
            <Clock aria-hidden="true" className="size-4 text-primary" />
          </div>
          <span
            data-testid="kpi-total-study-time-value"
            className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
          >
            {totalFormatted}
          </span>
          <div className="flex flex-col gap-0.5 text-[11px] text-foreground-soft numeric-tabular">
            <span data-testid="kpi-total-study-time-breakdown">
              {t('progress.kpi.totalStudyTime.sub')
                .replace('{timer}', timerFormatted)
                .replace('{manual}', manualFormatted)}
            </span>
            {kpis.totalBreakMinutes > 0 || kpis.totalPausedMinutes > 0 ? (
              <span
                data-testid="kpi-break-excluded-note"
                className="text-foreground-subtle"
              >
                {t('progress.kpi.totalStudyTime.breakExcluded')
                  .replace('{breakMin}', String(kpis.totalBreakMinutes))
                  .replace('{pauseMin}', String(kpis.totalPausedMinutes))}
              </span>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* 2. Daily Average */}
      <Card data-testid="kpi-daily-average">
        <CardContent className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('progress.kpi.dailyAverage.title')}
            </span>
            <TrendingUp aria-hidden="true" className="size-4 text-secondary" />
          </div>
          <span
            data-testid="kpi-daily-average-value"
            className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
          >
            {dailyAvgFormatted}
          </span>
          <span className="text-[11px] text-foreground-soft numeric-tabular">
            {t('progress.kpi.dailyAverage.sub')
              .replace('{elapsed}', String(kpis.elapsedCalendarDays))
              .replace('{active}', String(kpis.activeStudyDaysCount))}
          </span>
        </CardContent>
      </Card>

      {/* 3. Study Sessions */}
      <Card data-testid="kpi-study-sessions">
        <CardContent className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('progress.kpi.studySessions.title')}
            </span>
            <Layers aria-hidden="true" className="size-4 text-accent-mint" />
          </div>
          <span
            data-testid="kpi-study-sessions-value"
            className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
          >
            {kpis.totalSessionsCount}
          </span>
          <span
            data-testid="kpi-study-sessions-breakdown"
            className="text-[11px] text-foreground-soft numeric-tabular"
          >
            {t('progress.kpi.studySessions.sub')
              .replace('{timer}', String(kpis.timerSessionsCount))
              .replace('{manual}', String(kpis.manualSessionsCount))
              .replace('{completed}', String(kpis.completedSessionsCount))}
          </span>
        </CardContent>
      </Card>

      {/* 4. Goal Completion */}
      <Card data-testid="kpi-goal-completion">
        <CardContent className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('progress.kpi.goalCompletion.title')}
            </span>
            <Target aria-hidden="true" className="size-4 text-primary" />
          </div>
          {kpis.hasConfiguredGoal && kpis.goalCompletionPercentage !== null ? (
            <>
              <span
                data-testid="kpi-goal-completion-value"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {kpis.goalCompletionPercentage}%
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {t('progress.kpi.goalCompletion.sub')
                  .replace('{actual}', totalFormatted)
                  .replace('{target}', goalTargetFormatted)}
              </span>
            </>
          ) : (
            <>
              <span
                data-testid="kpi-goal-completion-unconfigured"
                className="font-heading text-lg font-bold text-foreground-soft"
              >
                {t('progress.kpi.goalCompletion.unconfigured')}
              </span>
              <button
                type="button"
                onClick={onConfigureGoals}
                className="text-left text-[11px] font-medium text-primary hover:underline"
              >
                {t('progress.kpi.goalCompletion.unconfiguredSub')}
              </button>
            </>
          )}
        </CardContent>
      </Card>

      {/* 5. Timetable Adherence */}
      <Card data-testid="kpi-timetable-adherence">
        <CardContent className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('progress.kpi.timetableAdherence.title')}
            </span>
            <CalendarCheck2
              aria-hidden="true"
              className="size-4 text-secondary"
            />
          </div>
          {kpis.timetableAdherencePercentage !== null ? (
            <>
              <span
                data-testid="kpi-timetable-adherence-value"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {kpis.timetableAdherencePercentage}%
              </span>
              <span className="text-[11px] text-foreground-soft numeric-tabular">
                {t('progress.kpi.timetableAdherence.sub')
                  .replace(
                    '{completed}',
                    String(kpis.completedPlannedSessionsCount),
                  )
                  .replace(
                    '{eligible}',
                    String(kpis.eligiblePlannedSessionsCount),
                  )}
              </span>
            </>
          ) : (
            <>
              <span
                data-testid="kpi-timetable-adherence-empty"
                className="font-heading text-base font-bold text-foreground-soft"
              >
                {t('progress.kpi.timetableAdherence.noPlan')}
              </span>
              <span className="text-[11px] text-foreground-soft">
                {t('progress.kpi.timetableAdherence.noPlanSub')}
              </span>
            </>
          )}
        </CardContent>
      </Card>

      {/* 6. Current Study Streak */}
      <Card data-testid="kpi-study-streak">
        <CardContent className="flex flex-col justify-between gap-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('progress.kpi.studyStreak.title')}
            </span>
            <Flame
              aria-hidden="true"
              className={cn(
                'size-4',
                kpis.hasHistoricalActivity && kpis.currentStreakDays > 0
                  ? 'text-achievement'
                  : 'text-foreground-subtle',
              )}
            />
          </div>
          <span
            data-testid="kpi-study-streak-value"
            className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
          >
            {!kpis.hasHistoricalActivity || kpis.currentStreakDays === 0
              ? t('progress.kpi.studyStreak.empty')
              : kpis.currentStreakDays === 1
                ? t('progress.kpi.studyStreak.singleDay')
                : t('progress.kpi.studyStreak.days').replace(
                    '{count}',
                    String(kpis.currentStreakDays),
                  )}
          </span>
          <span className="text-[11px] text-foreground-soft numeric-tabular">
            {kpis.hasHistoricalActivity
              ? t('progress.kpi.studyStreak.sub').replace(
                  '{longest}',
                  String(kpis.longestStreakDaysInPeriod),
                )
              : t('progress.kpi.studyStreak.emptySub')}
          </span>
        </CardContent>
      </Card>
    </section>
  );
}
