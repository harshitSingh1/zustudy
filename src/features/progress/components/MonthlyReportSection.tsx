import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SectionHeading } from '@/components/ui/section-heading';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { shiftMonthKey } from '@/services/analytics/dateRangeUtils';
import type { MonthlyReportData } from '@/types/domain';

interface MonthlyReportSectionProps {
  report: MonthlyReportData;
  referenceDateKey: string;
  onChangeMonthKey: (monthKey: string) => void;
}

const HEATMAP_INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-surface-hover border-border',
  1: 'bg-primary/20 border-primary/30',
  2: 'bg-primary/45 border-primary/50',
  3: 'bg-primary/70 border-primary/75',
  4: 'bg-primary border-primary',
};

export function MonthlyReportSection({
  report,
  referenceDateKey,
  onChangeMonthKey,
}: MonthlyReportSectionProps) {
  const { t } = useTranslation();
  const cmp = report.comparisonWithPreviousMonth;

  return (
    <section
      aria-label={t('progress.monthly.title')}
      data-testid="progress-monthly-report-section"
      className="flex flex-col gap-5"
    >
      {/* Header & Month Selector */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <SectionHeading
          title={t('progress.monthly.title')}
          description={`${report.startDate} – ${report.endDate}`}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            data-testid="monthly-report-prev-month"
            onClick={() => onChangeMonthKey(shiftMonthKey(report.monthKey, -1))}
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
            {t('progress.monthly.prevMonth')}
          </Button>

          <Input
            type="month"
            data-testid="monthly-report-month-input"
            aria-label={t('progress.monthly.selectMonth')}
            value={report.monthKey}
            onChange={(e) => onChangeMonthKey(e.target.value)}
            className="h-8 w-40 text-xs numeric-tabular"
          />

          <Button
            type="button"
            variant="outline"
            size="xs"
            data-testid="monthly-report-next-month"
            onClick={() => onChangeMonthKey(shiftMonthKey(report.monthKey, 1))}
          >
            {t('progress.monthly.nextMonth')}
            <ChevronRight aria-hidden="true" className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="xs"
            data-testid="monthly-report-this-month"
            onClick={() => onChangeMonthKey(referenceDateKey.slice(0, 7))}
          >
            {t('progress.monthly.thisMonthBtn')}
          </Button>
        </div>
      </div>

      {/* Monthly KPI Summary Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.totalStudyTime.title')}
            </span>
            <span
              data-testid="monthly-report-total-minutes"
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
              data-testid="monthly-report-daily-average"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {formatDuration(report.dailyAverageMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              Active Study Days
            </span>
            <span
              data-testid="monthly-report-active-days"
              className="font-heading text-xl font-extrabold text-foreground numeric-tabular"
            >
              {report.activeStudyDaysCount} / {report.totalCalendarDays}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.studySessions.title')}
            </span>
            <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
              {report.totalSessionsCount}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.kpi.goalCompletion.title')}
            </span>
            <span className="font-heading text-xl font-extrabold text-foreground numeric-tabular">
              {report.goalCompletionPercentage !== null
                ? `${report.goalCompletionPercentage}%`
                : t('progress.kpi.goalCompletion.unconfigured')}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-subtle">
              {t('progress.monthly.vsPrevMonth')}
            </span>
            <div className="flex items-center gap-1.5 font-heading text-base font-extrabold text-foreground numeric-tabular">
              {cmp.direction === 'up' ? (
                <TrendingUp className="size-4 text-success" />
              ) : cmp.direction === 'down' ? (
                <TrendingDown className="size-4 text-warning" />
              ) : null}
              <span data-testid="monthly-report-prev-comparison">
                {cmp.percentageChange !== null
                  ? `${cmp.percentageChange > 0 ? '+' : ''}${cmp.percentageChange}%`
                  : `${cmp.deltaMinutes >= 0 ? '+' : ''}${cmp.deltaMinutes}m`}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Breakdown Within Month */}
      <Card data-testid="monthly-report-weekly-buckets">
        <CardContent className="flex flex-col gap-3 p-5">
          <h3 className="font-heading text-base font-bold text-foreground">
            {t('progress.monthly.weeklyBreakdownTitle')}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {report.weeklyBreakdown.map((wb) => (
              <div
                key={wb.weekIndex}
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-background/40 p-3 text-xs"
              >
                <span className="font-semibold text-foreground numeric-tabular">
                  {t('progress.monthly.weekBucketLabel')
                    .replace('{index}', String(wb.weekIndex))
                    .replace('{start}', wb.startDate.slice(5))
                    .replace('{end}', wb.endDate.slice(5))}
                </span>
                <span className="font-heading text-lg font-extrabold text-primary numeric-tabular">
                  {formatDuration(wb.actualMinutes * 60_000)}
                </span>
                <span className="text-[11px] text-foreground-soft numeric-tabular">
                  {wb.sessionsCount} sessions · {wb.activeDaysCount}d active
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Monthly Activity Calendar Heatmap */}
      <Card data-testid="monthly-report-heatmap">
        <CardContent className="flex flex-col gap-3 p-5">
          <h3 className="font-heading text-base font-bold text-foreground">
            {t('progress.charts.heatmap.title')}
          </h3>
          <div className="grid grid-cols-7 gap-2">
            {report.heatmapCells.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.actualMinutes}m`}
                className={cn(
                  'flex flex-col items-center justify-center rounded-lg border p-2 text-xs numeric-tabular',
                  HEATMAP_INTENSITY_CLASSES[cell.intensity],
                )}
              >
                <span className="font-bold text-foreground">
                  {cell.date.slice(8)}
                </span>
                <span className="text-[10px] text-foreground-soft">
                  {cell.actualMinutes}m
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
