import { Card, CardContent } from '@/components/ui/card';
import { SectionHeading } from '@/components/ui/section-heading';
import {
  SUBJECT_COLORS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type {
  DayPlannedVsActualItem,
  HeatmapDayCell,
  StudyPeriodDistributionItem,
  SubjectAnalyticsItem,
  WeekdayProductivityItem,
} from '@/types/domain';

interface ProductivityChartsSectionProps {
  dailyItems: DayPlannedVsActualItem[];
  subjectAnalytics: SubjectAnalyticsItem[];
  weekdayProductivity: WeekdayProductivityItem[];
  studyPeriodDistribution: StudyPeriodDistributionItem[];
  heatmapCells: HeatmapDayCell[];
}

const HEATMAP_INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-surface-hover border-border',
  1: 'bg-primary/20 border-primary/30',
  2: 'bg-primary/45 border-primary/50',
  3: 'bg-primary/70 border-primary/75',
  4: 'bg-primary border-primary',
};

export function ProductivityChartsSection({
  dailyItems,
  subjectAnalytics,
  weekdayProductivity,
  studyPeriodDistribution,
  heatmapCells,
}: ProductivityChartsSectionProps) {
  const { t } = useTranslation();

  const maxDailyValue = Math.max(
    60,
    ...dailyItems.map((d) => Math.max(d.actualMinutes, d.plannedMinutes)),
  );

  const maxWeekdayMinutes = Math.max(
    30,
    ...weekdayProductivity.map((w) =>
      Math.max(w.totalMinutes, w.plannedMinutes),
    ),
  );

  const subjectsWithStudy = subjectAnalytics.filter((s) => s.actualMinutes > 0);
  const totalActualMinutes = dailyItems.reduce(
    (sum, d) => sum + d.actualMinutes,
    0,
  );
  const totalPlannedMinutes = dailyItems.reduce(
    (sum, d) => sum + d.plannedMinutes,
    0,
  );
  const activeDaysCount = dailyItems.filter((d) => d.actualMinutes > 0).length;

  // Build SVG polyline points for Daily Study-Time Trend
  const chartWidth = 640;
  const chartHeight = 160;
  const padX = 24;
  const padY = 18;
  const usableWidth = chartWidth - padX * 2;
  const usableHeight = chartHeight - padY * 2;

  const trendPoints = dailyItems.map((item, idx) => {
    const x =
      dailyItems.length <= 1
        ? chartWidth / 2
        : padX + (idx / (dailyItems.length - 1)) * usableWidth;
    const y =
      padY +
      usableHeight -
      Math.min(1, item.actualMinutes / maxDailyValue) * usableHeight;
    return { x, y, item };
  });

  const polylineAttr = trendPoints
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    trendPoints.length > 1
      ? `M ${trendPoints[0].x.toFixed(1)} ${(padY + usableHeight).toFixed(1)} ` +
        trendPoints
          .map((pt) => `L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
          .join(' ') +
        ` L ${trendPoints[trendPoints.length - 1].x.toFixed(1)} ${(padY + usableHeight).toFixed(1)} Z`
      : '';

  return (
    <section
      aria-label={t('progress.charts.title')}
      data-testid="progress-charts-section"
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('progress.charts.title')}
        description={t('progress.charts.subtitle')}
      />

      {/* Screen-reader accessible text summary */}
      <p className="sr-only" data-testid="progress-charts-sr-summary">
        {t('progress.charts.accessibleSummary')
          .replace('{actual}', String(totalActualMinutes))
          .replace('{days}', String(activeDaysCount))
          .replace('{planned}', String(totalPlannedMinutes))}
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 1. Daily Study-Time Trend (Line/Area Chart) */}
        <Card
          data-testid="chart-daily-study-trend"
          className="lg:col-span-6"
        >
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('progress.charts.dailyTrend.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('progress.charts.dailyTrend.subtitle')}
                </p>
              </div>
              <span className="text-xs font-semibold text-primary numeric-tabular">
                {formatDuration(totalActualMinutes * 60_000)}
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                role="img"
                aria-label={t('progress.charts.dailyTrend.title')}
                className="h-40 w-full min-w-[300px]"
              >
                {/* Horizontal Reference Lines */}
                {[0, 0.5, 1].map((ratio) => {
                  const y = padY + usableHeight * (1 - ratio);
                  return (
                    <g key={ratio}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartWidth - padX}
                        y2={y}
                        stroke="currentColor"
                        strokeDasharray="3 3"
                        className="text-border"
                      />
                      <text
                        x={4}
                        y={y + 3}
                        className="fill-foreground-subtle text-[9px] numeric-tabular"
                      >
                        {Math.round(maxDailyValue * ratio)}m
                      </text>
                    </g>
                  );
                })}

                {areaPath ? (
                  <path
                    d={areaPath}
                    className="fill-primary/15"
                  />
                ) : null}

                {trendPoints.length > 1 ? (
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    points={polylineAttr}
                    className="text-primary"
                  />
                ) : null}

                {trendPoints.map((pt) => (
                  <g key={pt.item.date}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={3.5}
                      className="fill-primary stroke-surface"
                      strokeWidth="1.5"
                    >
                      <title>{`${pt.item.date}: ${pt.item.actualMinutes}m (${pt.item.timerMinutes}m timer, ${pt.item.manualMinutes}m manual)`}</title>
                    </circle>
                  </g>
                ))}
              </svg>
            </div>

            {/* Compact X-axis labels */}
            <div className="flex items-center justify-between text-[11px] text-foreground-subtle numeric-tabular">
              <span>{dailyItems[0]?.date}</span>
              {dailyItems.length > 2 ? (
                <span>
                  {dailyItems[Math.floor(dailyItems.length / 2)]?.date}
                </span>
              ) : null}
              <span>{dailyItems[dailyItems.length - 1]?.date}</span>
            </div>
          </CardContent>
        </Card>

        {/* 2. Daily Planned vs. Actual Grouped Bar Chart */}
        <Card
          data-testid="chart-planned-vs-actual"
          className="lg:col-span-6"
        >
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('progress.charts.pvaBar.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('progress.charts.pvaBar.subtitle')}
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-foreground-soft">
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-xs bg-secondary/45" />
                  {t('progress.pva.metric.planned')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-xs bg-primary" />
                  {t('progress.pva.metric.actual')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 pt-2 sm:gap-2">
              {dailyItems.slice(-14).map((day) => {
                const plannedHeight = Math.round(
                  (day.plannedMinutes / maxDailyValue) * 100,
                );
                const actualHeight = Math.round(
                  (day.actualMinutes / maxDailyValue) * 100,
                );
                return (
                  <div
                    key={day.date}
                    className="flex flex-col items-center gap-1.5"
                    title={`${day.date} — Planned: ${day.plannedMinutes}m, Actual: ${day.actualMinutes}m`}
                  >
                    <div className="flex h-28 w-full items-end justify-center gap-1 rounded-lg bg-background/50 px-1 py-1.5">
                      <div
                        className="w-2.5 rounded-t-sm bg-secondary/45 transition-all"
                        style={{
                          height: `${
                            day.plannedMinutes > 0
                              ? Math.max(8, plannedHeight)
                              : 2
                          }%`,
                        }}
                      />
                      <div
                        className="w-2.5 rounded-t-sm bg-primary transition-all"
                        style={{
                          height: `${
                            day.actualMinutes > 0
                              ? Math.max(8, actualHeight)
                              : 2
                          }%`,
                        }}
                      />
                    </div>
                    <span className="text-[10px] text-foreground-subtle numeric-tabular">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 3. Subject Study Distribution (Proportional Bar + Legend) */}
        <Card
          data-testid="chart-subject-distribution"
          className="lg:col-span-6"
        >
          <CardContent className="flex flex-col gap-4 p-5">
            <div>
              <h3 className="font-heading text-base font-bold text-foreground">
                {t('progress.charts.subjectDist.title')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('progress.charts.subjectDist.subtitle')}
              </p>
            </div>

            {subjectsWithStudy.length === 0 ? (
              <p className="py-6 text-center text-xs text-foreground-soft">
                {t('progress.subjects.metric.neverStudied')}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Stacked Proportional Bar */}
                <div className="flex h-4 w-full overflow-hidden rounded-full bg-surface-hover">
                  {subjectsWithStudy.map((subj) => {
                    const colorMeta =
                      SUBJECT_COLORS.find((c) => c.key === subj.colorKey) ??
                      SUBJECT_COLORS[0];
                    return (
                      <div
                        key={subj.subjectId}
                        style={{
                          width: `${Math.max(
                            4,
                            subj.shareOfTotalStudyPercentage,
                          )}%`,
                        }}
                        className={cn('h-full transition-all', colorMeta.swatchClass)}
                        title={`${subj.subjectName}: ${subj.actualMinutes}m (${subj.shareOfTotalStudyPercentage}%)`}
                      />
                    );
                  })}
                </div>

                {/* Subject Legend List */}
                <div className="flex flex-col gap-2">
                  {subjectsWithStudy.map((subj) => {
                    const colorMeta =
                      SUBJECT_COLORS.find((c) => c.key === subj.colorKey) ??
                      SUBJECT_COLORS[0];
                    return (
                      <div
                        key={subj.subjectId}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              'size-2.5 shrink-0 rounded-full',
                              colorMeta.swatchClass,
                            )}
                          />
                          <span className="truncate font-medium text-foreground">
                            {subj.subjectName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-foreground-soft numeric-tabular">
                          <span className="font-semibold text-foreground">
                            {formatDuration(subj.actualMinutes * 60_000)}
                          </span>
                          <span>({subj.shareOfTotalStudyPercentage}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 4. Study Activity Heatmap (Calendar Grid) */}
        <Card
          data-testid="chart-activity-heatmap"
          className="lg:col-span-6"
        >
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {t('progress.charts.heatmap.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('progress.charts.heatmap.subtitle')}
                </p>
              </div>

              {/* 5-step Intensity Legend */}
              <div className="flex items-center gap-1.5 text-[11px] text-foreground-subtle numeric-tabular">
                <span>{t('progress.charts.heatmap.legendLess')}</span>
                {([0, 1, 2, 3, 4] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className={cn(
                      'size-3 rounded-xs border',
                      HEATMAP_INTENSITY_CLASSES[lvl],
                    )}
                  />
                ))}
                <span>{t('progress.charts.heatmap.legendMore')}</span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {heatmapCells.map((cell) => (
                <div
                  key={cell.date}
                  data-testid={`heatmap-cell-${cell.date}`}
                  data-intensity={cell.intensity}
                  title={`${cell.date}: ${cell.actualMinutes}m studied (${cell.sessionsCount} sessions)`}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-[10px] numeric-tabular transition-colors',
                    HEATMAP_INTENSITY_CLASSES[cell.intensity],
                    cell.isToday && 'ring-1 ring-primary',
                  )}
                >
                  <span className="font-semibold text-foreground">
                    {cell.date.slice(8)}
                  </span>
                  <span className="text-[9px] text-foreground-soft">
                    {cell.actualMinutes > 0 ? `${cell.actualMinutes}m` : '0m'}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 5. Weekday Productivity (Mon–Sun) & Time-of-Day Windows */}
        <Card
          data-testid="chart-weekday-productivity"
          className="lg:col-span-7"
        >
          <CardContent className="flex flex-col gap-4 p-5">
            <div>
              <h3 className="font-heading text-base font-bold text-foreground">
                {t('progress.charts.weekday.title')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('progress.charts.weekday.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {weekdayProductivity.map((wp) => {
                const weekdayMeta = WEEKDAYS.find((w) => w.day === wp.dayOfWeek);
                const label = weekdayMeta
                  ? t(weekdayMeta.shortKey)
                  : String(wp.dayOfWeek);
                const barPct = Math.round(
                  (wp.totalMinutes / maxWeekdayMinutes) * 100,
                );
                return (
                  <div
                    key={wp.dayOfWeek}
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-background/40 p-2.5"
                  >
                    <span className="text-xs font-semibold text-foreground">
                      {label}
                    </span>
                    <div className="flex h-20 w-3.5 items-end overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className="w-full rounded-full bg-primary transition-all"
                        style={{
                          height: `${wp.totalMinutes > 0 ? Math.max(10, barPct) : 3}%`,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-foreground numeric-tabular">
                      {formatDuration(wp.totalMinutes * 60_000)}
                    </span>
                    <span className="text-[10px] text-foreground-subtle numeric-tabular">
                      avg {wp.averageMinutes}m
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 6. Time-of-Day Study Windows */}
        <Card
          data-testid="chart-time-of-day"
          className="lg:col-span-5"
        >
          <CardContent className="flex flex-col gap-4 p-5">
            <div>
              <h3 className="font-heading text-base font-bold text-foreground">
                {t('progress.charts.timeOfDay.title')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('progress.charts.timeOfDay.subtitle')}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {studyPeriodDistribution.map((item) => (
                <div key={item.period} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {t(
                        `progress.studyPeriod.${item.period}` as Parameters<
                          typeof t
                        >[0],
                      )}
                    </span>
                    <span className="text-foreground-soft numeric-tabular">
                      {formatDuration(item.minutes * 60_000)} ({item.percentage}
                      %)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="h-full rounded-full bg-secondary transition-all"
                      style={{ width: `${Math.min(100, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
