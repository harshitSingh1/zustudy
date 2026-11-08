import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SectionHeading } from '@/components/ui/section-heading';
import { WEEKDAYS } from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { addDaysToDateKey } from '@/services/analytics/dateRangeUtils';
import type { WeeklyReportData } from '@/types/domain';

interface WeeklyReportSectionProps {
  report: WeeklyReportData;
  referenceDateKey: string;
  onChangeWeekDate: (dateKey: string) => void;
}

export function WeeklyReportSection({
  report,
  referenceDateKey,
  onChangeWeekDate,
}: WeeklyReportSectionProps) {
  const { t } = useTranslation();

  const maxDayMinutes = Math.max(
    60,
    ...report.dailyItems.map((d) =>
      Math.max(d.actualMinutes, d.plannedMinutes),
    ),
  );

  const cmp = report.comparisonWithPreviousWeek;

  return (
    <section
      aria-label={t('progress.weekly.title')}
      data-testid="progress-weekly-report-section"
      className="flex flex-col gap-5"
    >
      {/* Header & Week Selector */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <SectionHeading
          title={t('progress.weekly.title')}
          description={t('progress.weekly.weekRangeLabel')
            .replace('{start}', report.weekStartDate)
            .replace('{end}', report.weekEndDate)}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            data-testid="weekly-report-prev-week"
            onClick={() =>
              onChangeWeekDate(addDaysToDateKey(report.weekStartDate, -7))
            }
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
            {t('progress.weekly.prevWeek')}
          </Button>

          <Input
            type="date"
            data-testid="weekly-report-date-input"
            aria-label={t('progress.weekly.selectWeek')}
            value={report.weekStartDate}
            onChange={(e) => onChangeWeekDate(e.target.value)}
            className="h-8 w-40 text-xs numeric-tabular"
          />

          <Button
            type="button"
            variant="outline"
            size="xs"
            data-testid="weekly-report-next-week"
            onClick={() =>
              onChangeWeekDate(addDaysToDateKey(report.weekStartDate, 7))
            }
          >
            {t('progress.weekly.nextWeek')}
            <ChevronRight aria-hidden="true" className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="xs"
            data-testid="weekly-report-this-week"
            onClick={() => onChangeWeekDate(referenceDateKey)}
          >
            {t('progress.weekly.thisWeekBtn')}
          </Button>
        </div>
      </div>

      {/* Weekly KPI Summary Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.totalStudyTime.title')}
            </span>
            <span
              data-testid="weekly-report-total-minutes"
              className="font-heading text-xl font-extrabold text-primary numeric-tabular"
            >
              {formatDuration(report.totalActualMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.dailyAverage.title')}
            </span>
            <span
              data-testid="weekly-report-daily-average"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {formatDuration(report.dailyAverageMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.pva.metric.planned')}
            </span>
            <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
              {formatDuration(report.plannedMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.studySessions.title')}
            </span>
            <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
              {report.sessionsCompletedCount}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.weekly.mostProductiveDay')}
            </span>
            <span
              data-testid="weekly-report-most-productive-day"
              className="font-heading text-sm font-bold text-foreground numeric-tabular"
            >
              {report.mostProductiveDay
                ? `${report.mostProductiveDay.date} (${formatDuration(
                    report.mostProductiveDay.actualMinutes * 60_000,
                  )})`
                : t('progress.weekly.noProductiveDay')}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.weekly.vsPrevWeek')}
            </span>
            <div className="flex items-center gap-1.5 font-heading text-base font-extrabold text-foreground numeric-tabular">
              {cmp.direction === 'up' ? (
                <TrendingUp className="size-4 text-success" />
              ) : cmp.direction === 'down' ? (
                <TrendingDown className="size-4 text-warning" />
              ) : null}
              <span data-testid="weekly-report-prev-comparison">
                {cmp.percentageChange !== null
                  ? `${cmp.percentageChange > 0 ? '+' : ''}${cmp.percentageChange}%`
                  : `${cmp.deltaMinutes >= 0 ? '+' : ''}${cmp.deltaMinutes}m`}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 7-Day Planned vs Actual Breakdown */}
      <Card data-testid="weekly-report-daily-chart">
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-foreground">
              {t('progress.charts.pvaBar.title')}
            </h3>
            {report.goalCompletionPercentage !== null ? (
              <Badge variant="primary" className="numeric-tabular">
                {t('progress.kpi.goalCompletion.title')}:{' '}
                {report.goalCompletionPercentage}%
              </Badge>
            ) : null}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {report.dailyItems.map((day) => {
              const weekdayMeta = WEEKDAYS.find((w) => w.day === day.dayOfWeek);
              const label = weekdayMeta
                ? t(weekdayMeta.shortKey)
                : day.date.slice(5);
              const plannedPct = Math.round(
                (day.plannedMinutes / maxDayMinutes) * 100,
              );
              const actualPct = Math.round(
                (day.actualMinutes / maxDayMinutes) * 100,
              );

              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background/40 p-3"
                >
                  <span className="text-xs font-semibold text-foreground">
                    {label}
                  </span>
                  <span className="text-[10px] text-foreground-subtle numeric-tabular">
                    {day.date.slice(5)}
                  </span>

                  <div className="flex h-28 w-full items-end justify-center gap-1.5 rounded-lg bg-surface-hover/50 p-1.5">
                    <div
                      className="w-3 rounded-t-sm bg-secondary/45"
                      style={{
                        height: `${
                          day.plannedMinutes > 0 ? Math.max(8, plannedPct) : 2
                        }%`,
                      }}
                      title={`Planned: ${day.plannedMinutes}m`}
                    />
                    <div
                      className="w-3 rounded-t-sm bg-primary"
                      style={{
                        height: `${
                          day.actualMinutes > 0 ? Math.max(8, actualPct) : 2
                        }%`,
                      }}
                      title={`Actual: ${day.actualMinutes}m`}
                    />
                  </div>

                  <span className="text-xs font-bold text-foreground numeric-tabular">
                    {formatDuration(day.actualMinutes * 60_000)}
                  </span>
                  <span className="text-[10px] text-foreground-soft numeric-tabular">
                    / {formatDuration(day.plannedMinutes * 60_000)}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
