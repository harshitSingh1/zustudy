import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  PenLine,
  Timer,
  X,
} from 'lucide-react';
import { WEEKDAYS } from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import {
  enumerateDateRange,
  getIsoDayOfWeek,
  getMonthBounds,
} from '@/services/analytics/dateRangeUtils';
import type {
  ContributionDayRecord,
  TwelveMonthActivitySummary,
} from '@/services/analytics/studyTimeAggregator';

interface ProgressActivityCalendarProps {
  summary: TwelveMonthActivitySummary;
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'border-slate-200/80 bg-slate-100/90 hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-800/45 dark:hover:border-slate-700',
  1: 'border-sky-300/90 bg-sky-200/85 hover:border-sky-400 dark:border-sky-700/70 dark:bg-sky-900/65 dark:hover:border-sky-500',
  2: 'border-cyan-500/80 bg-cyan-400/85 hover:border-cyan-500 dark:border-cyan-500/70 dark:bg-cyan-600/80 dark:hover:border-cyan-400',
  3: 'border-indigo-600/85 bg-indigo-500 hover:border-indigo-400 dark:border-indigo-400/80 dark:bg-indigo-500/90',
  4: 'border-emerald-600 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.28)] hover:border-emerald-400 dark:border-emerald-300/90 dark:bg-emerald-400',
};

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatFullDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const monthName = FULL_MONTH_NAMES[m - 1] ?? '';
  return `${d} ${monthName} ${y}`;
}

function formatShortDateLabel(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  if (!m || !d) return dateKey;
  const monthName = FULL_MONTH_NAMES[m - 1] ?? '';
  return `${d} ${monthName}`;
}

function formatMonthYearLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const monthName = FULL_MONTH_NAMES[m - 1] ?? '';
  return `${monthName} ${y}`;
}

export const ProgressActivityCalendar: React.FC<
  ProgressActivityCalendarProps
> = ({ summary }) => {
  const { t } = useTranslation();

  // Selected day for the compact slide-over / bottom-sheet detail drawer
  const [selectedDay, setSelectedDay] = useState<ContributionDayRecord | null>(
    null,
  );
  // Hovered day for floating tooltip in the 12-month grid
  const [hoveredDay, setHoveredDay] = useState<ContributionDayRecord | null>(
    null,
  );

  // Month navigation for mobile / month view
  const currentMonthKey = summary.referenceDateKey.slice(0, 7);
  const [selectedMonthKey, setSelectedMonthKey] =
    useState<string>(currentMonthKey);
  const [mobileOrMonthOverride, setMobileOrMonthOverride] = useState<
    'year' | 'month'
  >('year');

  // Group 12-month days into 7-day week columns (Monday..Sunday)
  const weekColumns = useMemo(() => {
    const cols: ContributionDayRecord[][] = [];
    for (let i = 0; i < summary.days.length; i += 7) {
      cols.push(summary.days.slice(i, i + 7));
    }
    return cols;
  }, [summary.days]);

  // Determine month label above each week column where a new month begins
  const monthHeaderLabels = useMemo(() => {
    const labels = new Map<number, string>();
    let lastMonth = '';
    weekColumns.forEach((week, colIndex) => {
      const firstDayInMonth =
        week.find((d) => d.date.endsWith('-01')) ??
        (colIndex === 0 ? week[0] : null);
      if (firstDayInMonth) {
        const monthPart = firstDayInMonth.date.slice(0, 7);
        if (monthPart !== lastMonth) {
          const monthNum = Number(firstDayInMonth.date.slice(5, 7));
          if (monthNum >= 1 && monthNum <= 12) {
            // Avoid crowding if the very first column is within 2 columns of the next month
            if (colIndex === 0 && weekColumns.length > 2) {
              const secondWeekHasFirst = weekColumns[1]?.some((d) =>
                d.date.endsWith('-01'),
              );
              if (secondWeekHasFirst) {
                return;
              }
            }
            labels.set(colIndex, SHORT_MONTH_NAMES[monthNum - 1]);
            lastMonth = monthPart;
          }
        }
      }
    });
    return labels;
  }, [weekColumns]);

  // Build monthly calendar cells for the selected month (used on mobile and when Month View is toggled)
  const monthViewData = useMemo(() => {
    const bounds = getMonthBounds(selectedMonthKey);
    const dates = enumerateDateRange(bounds.startDate, bounds.endDate);
    const firstIsoDay = getIsoDayOfWeek(bounds.startDate);
    const leadingEmptyCount = Math.max(0, firstIsoDay - 1);

    const cells: ContributionDayRecord[] = dates.map((dateKey) => {
      const existing = summary.daysByDate[dateKey];
      if (existing) return existing;
      const isFuture = dateKey > summary.referenceDateKey;
      const isToday = dateKey === summary.referenceDateKey;
      return {
        date: dateKey,
        dayOfWeek: getIsoDayOfWeek(dateKey),
        actualMinutes: 0,
        timerMinutes: 0,
        manualMinutes: 0,
        sessionsCount: 0,
        intensity: 0,
        isToday,
        isFuture,
        isQualifyingDay: false,
        subjectsStudied: [],
        slices: [],
      };
    });

    return {
      bounds,
      leadingEmptyCount,
      cells,
      canGoNext: selectedMonthKey < currentMonthKey,
    };
  }, [
    selectedMonthKey,
    summary.daysByDate,
    summary.referenceDateKey,
    currentMonthKey,
  ]);

  const buildDayTooltipText = (day: ContributionDayRecord): string => {
    const dateLabel = formatFullDateLabel(day.date);
    if (day.isFuture) {
      return dateLabel;
    }
    if (day.actualMinutes <= 0) {
      return `${dateLabel} · ${t('progress.calendar.tooltipNoStudy')}`;
    }
    const durationLabel = t('progress.calendar.tooltipStudied').replace(
      '{duration}',
      formatDuration(day.actualMinutes * 60_000),
    );
    const sessionsLabel = t('progress.calendar.tooltipSessions')
      .replace('{count}', String(day.sessionsCount))
      .replace('{plural}', day.sessionsCount === 1 ? '' : 's');
    const subjectsLabel =
      day.subjectsStudied.length > 0
        ? ` · ${day.subjectsStudied.slice(0, 2).join(', ')}${day.subjectsStudied.length > 2 ? ` +${day.subjectsStudied.length - 2}` : ''}`
        : '';
    return `${dateLabel} · ${durationLabel} · ${sessionsLabel}${subjectsLabel}`;
  };

  const handleDaySelect = (day: ContributionDayRecord) => {
    if (day.isFuture) return;
    setSelectedDay((prev) => (prev?.date === day.date ? null : day));
  };

  const legendTooltipText = t('progress.calendar.legendTooltip').replace(
    '{target}',
    formatDuration(summary.dailyTargetMinutes * 60_000),
  );

  return (
    <section
      data-testid="progress-activity-calendar-section"
      className="flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      {/* Top Header & View Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Calendar className="size-5 text-primary" aria-hidden="true" />
            <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
              {t('progress.calendar.title')}
            </h2>
          </div>
          <p className="text-xs font-medium text-foreground-soft sm:text-sm">
            {t('progress.calendar.subtitle').replace(
              '{days}',
              String(summary.qualifyingStudyDaysCount),
            )}
          </p>
        </div>

        {/* Desktop Year / Month View Switcher */}
        <div className="hidden items-center gap-1 rounded-xl border border-border bg-background/60 p-1 md:inline-flex">
          <button
            type="button"
            data-testid="calendar-view-year-btn"
            onClick={() => setMobileOrMonthOverride('year')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-bold transition-all',
              mobileOrMonthOverride === 'year'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-foreground-soft hover:text-foreground',
            )}
          >
            {t('progress.calendar.viewYear')}
          </button>
          <button
            type="button"
            data-testid="calendar-view-month-btn"
            onClick={() => setMobileOrMonthOverride('month')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-bold transition-all',
              mobileOrMonthOverride === 'month'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-foreground-soft hover:text-foreground',
            )}
          >
            {t('progress.calendar.viewMonth')}
          </button>
        </div>
      </div>

      {/* DESKTOP 12-MONTH CONTRIBUTION GRID */}
      <div
        data-testid="consistency-calendar-grid"
        className={cn(
          'flex-col gap-3',
          mobileOrMonthOverride === 'year' ? 'hidden md:flex' : 'hidden',
        )}
      >
        <div className="overflow-x-auto pb-2">
          <div className="inline-flex min-w-full flex-col gap-1.5">
            {/* Month Labels Row */}
            <div className="flex items-center gap-1 pl-9">
              {weekColumns.map((_, colIdx) => {
                const label = monthHeaderLabels.get(colIdx);
                return (
                  <div
                    key={`month-col-${colIdx}`}
                    className=" relative h-4 w-3.5 shrink-0"
                  >
                    {label && (
                      <span className="absolute left-0 top-0 text-[10px] font-bold tracking-tight text-foreground-subtle whitespace-nowrap">
                        {label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 7 Weekday Rows × 53 Week Columns */}
            <div className="flex items-start gap-2">
              {/* Weekday Labels Column */}
              <div className="grid grid-rows-7 gap-1 pr-1 text-[10px] font-semibold text-foreground-subtle">
                {WEEKDAYS.map((w, idx) => (
                  <div
                    key={w.day}
                    className="flex h-3.5 items-center leading-none"
                  >
                    {idx % 2 === 0 ? t(w.shortKey) : ''}
                  </div>
                ))}
              </div>

              {/* Contribution Week Columns */}
              <div className="flex items-center gap-1">
                {weekColumns.map((week, colIdx) => (
                  <div
                    key={`week-col-${colIdx}`}
                    className="grid grid-rows-7 gap-1"
                  >
                    {week.map((day) => {
                      const isSelected = selectedDay?.date === day.date;
                      const tooltipText = buildDayTooltipText(day);

                      return (
                        <button
                          key={day.date}
                          type="button"
                          disabled={day.isFuture}
                          data-testid={`calendar-day-${day.date}`}
                          aria-label={tooltipText}
                          title={tooltipText}
                          onMouseEnter={() =>
                            !day.isFuture && setHoveredDay(day)
                          }
                          onMouseLeave={() =>
                            setHoveredDay((prev) =>
                              prev?.date === day.date ? null : prev,
                            )
                          }
                          onFocus={() => !day.isFuture && setHoveredDay(day)}
                          onBlur={() =>
                            setHoveredDay((prev) =>
                              prev?.date === day.date ? null : prev,
                            )
                          }
                          onClick={() => handleDaySelect(day)}
                          className={cn(
                            'size-3.5 rounded-[4px] border transition-all duration-150 focus:outline-none',
                            day.isFuture
                              ? 'cursor-default border-border/40 bg-surface-hover/25 opacity-30'
                              : INTENSITY_CLASSES[day.intensity],
                            day.isToday &&
                              'ring-2 ring-primary ring-offset-1 ring-offset-surface',
                            isSelected &&
                              'scale-125 ring-2 ring-foreground ring-offset-1 ring-offset-surface',
                          )}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Hover / Focus Preview Strip + Compact Intensity Legend */}
        <div className="flex flex-col gap-2.5 border-t border-border/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            data-testid="calendar-hover-preview"
            className="min-h-[20px] text-xs font-medium text-foreground-soft numeric-tabular"
          >
            {hoveredDay ? (
              <span className="inline-flex flex-wrap items-center gap-1.5 text-foreground">
                <span className="font-bold">
                  {formatFullDateLabel(hoveredDay.date)}
                </span>
                <span>·</span>
                <span className="font-semibold text-primary">
                  {hoveredDay.actualMinutes > 0
                    ? t('progress.calendar.tooltipStudied').replace(
                        '{duration}',
                        formatDuration(hoveredDay.actualMinutes * 60_000),
                      )
                    : t('progress.calendar.tooltipNoStudy')}
                </span>
                {hoveredDay.sessionsCount > 0 && (
                  <>
                    <span>·</span>
                    <span>
                      {t('progress.calendar.tooltipSessions')
                        .replace('{count}', String(hoveredDay.sessionsCount))
                        .replace(
                          '{plural}',
                          hoveredDay.sessionsCount === 1 ? '' : 's',
                        )}
                    </span>
                  </>
                )}
                {hoveredDay.subjectsStudied.length > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-foreground-soft">
                      {hoveredDay.subjectsStudied.join(', ')}
                    </span>
                  </>
                )}
              </span>
            ) : (
              <span>{t('progress.weekly.clickHint')}</span>
            )}
          </div>

          {/* Less Activity -> More Activity Legend */}
          <div
            title={legendTooltipText}
            className="flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span className="text-[11px] font-medium text-foreground-subtle">
              {t('progress.calendar.legendLess')}
            </span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={cn(
                  'size-3.5 rounded-[4px] border',
                  INTENSITY_CLASSES[lvl],
                )}
              />
            ))}
            <span className="text-[11px] font-medium text-foreground-subtle">
              {t('progress.calendar.legendMore')}
            </span>
            <Info
              aria-label={legendTooltipText}
              className="ml-0.5 size-3.5 text-foreground-subtle/70"
            />
          </div>
        </div>
      </div>

      {/* MOBILE & MONTH CALENDAR VIEW (Always visible on mobile; visible on desktop when Month View is selected) */}
      <div
        data-testid="progress-monthly-calendar-grid"
        className={cn(
          'flex flex-col gap-4',
          mobileOrMonthOverride === 'month' ? 'flex' : 'flex md:hidden',
        )}
      >
        {/* Month Navigation Bar */}
        <div className="flex items-center justify-between rounded-2xl border border-border bg-background/50 px-3 py-2">
          <button
            type="button"
            data-testid="calendar-prev-month-btn"
            aria-label={t('progress.monthly.prevMonth')}
            onClick={() =>
              setSelectedMonthKey(monthViewData.bounds.previousMonthKey)
            }
            className="flex size-8 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors hover:bg-surface-hover"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span
            data-testid="calendar-month-label"
            className="font-heading text-sm font-bold text-foreground"
          >
            {formatMonthYearLabel(selectedMonthKey)}
          </span>
          <button
            type="button"
            data-testid="calendar-next-month-btn"
            aria-label={t('progress.monthly.nextMonth')}
            disabled={!monthViewData.canGoNext}
            onClick={() =>
              monthViewData.canGoNext &&
              setSelectedMonthKey(monthViewData.bounds.nextMonthKey)
            }
            className="flex size-8 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors hover:bg-surface-hover disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {/* 7-Column Weekday Headers */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((w) => (
            <span
              key={w.day}
              className="text-[11px] font-bold uppercase text-foreground-subtle"
            >
              {t(w.shortKey)}
            </span>
          ))}
        </div>

        {/* Month Day Tiles */}
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: monthViewData.leadingEmptyCount }).map(
            (_, idx) => (
              <div key={`empty-${idx}`} className="h-11 rounded-xl" />
            ),
          )}
          {monthViewData.cells.map((day) => {
            const dayNumber = Number(day.date.slice(8, 10));
            const isSelected = selectedDay?.date === day.date;
            const hasLightText = day.intensity >= 3;

            return (
              <button
                key={`month-cell-${day.date}`}
                type="button"
                disabled={day.isFuture}
                data-testid={`month-calendar-day-${day.date}`}
                title={buildDayTooltipText(day)}
                onClick={() => handleDaySelect(day)}
                className={cn(
                  'relative flex h-11 flex-col items-center justify-center rounded-xl border text-xs font-bold transition-all numeric-tabular',
                  day.isFuture
                    ? 'cursor-default border-border/40 bg-surface-hover/20 text-foreground-subtle/40'
                    : INTENSITY_CLASSES[day.intensity],
                  !day.isFuture &&
                    (hasLightText
                      ? 'text-white dark:text-slate-950'
                      : 'text-foreground'),
                  day.isToday &&
                    'ring-2 ring-primary ring-offset-1 ring-offset-surface',
                  isSelected &&
                    'ring-2 ring-foreground ring-offset-1 ring-offset-surface',
                )}
              >
                <span>{dayNumber}</span>
                {day.actualMinutes > 0 && (
                  <span
                    className={cn(
                      'text-[9px] font-semibold leading-none',
                      hasLightText
                        ? 'text-white/90 dark:text-slate-900'
                        : 'text-foreground-soft',
                    )}
                  >
                    {formatDuration(day.actualMinutes * 60_000)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Mobile Legend */}
        <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-foreground-subtle">
          <span>{t('progress.weekly.clickHint')}</span>
          <div className="flex items-center gap-1">
            <span>{t('progress.calendar.legendLess')}</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={cn(
                  'size-3 rounded-[3px] border',
                  INTENSITY_CLASSES[lvl],
                )}
              />
            ))}
            <span>{t('progress.calendar.legendMore')}</span>
          </div>
        </div>
      </div>

      {/* SELECTED DAY DETAIL DRAWER / BOTTOM SHEET */}
      {selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:justify-end sm:p-4"
          onClick={() => setSelectedDay(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('progress.calendar.dayDrawerTitle').replace(
              '{date}',
              formatShortDateLabel(selectedDay.date),
            )}
            data-testid="progress-day-detail-drawer"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82vh] w-full flex-col gap-5 overflow-y-auto rounded-t-3xl border border-border bg-surface p-6 shadow-2xl sm:h-auto sm:max-w-md sm:rounded-3xl"
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-heading text-lg font-black text-foreground">
                    {t('progress.calendar.dayDrawerTitle').replace(
                      '{date}',
                      formatShortDateLabel(selectedDay.date),
                    )}
                  </h3>
                  {selectedDay.isToday && (
                    <span className="rounded-lg bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                      {t('progress.calendar.todayBadge')}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium text-foreground-subtle">
                  {formatFullDateLabel(selectedDay.date)}
                </span>
              </div>
              <button
                type="button"
                data-testid="close-day-detail-drawer"
                aria-label={t('progress.calendar.closeDrawer')}
                onClick={() => setSelectedDay(null)}
                className="flex size-8 items-center justify-center rounded-full bg-surface-hover text-foreground-soft transition-colors hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Total Actual Study Time */}
            <div className="flex items-center justify-between rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Clock className="size-4" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                  {t('progress.calendar.dayDrawerTotal')}
                </span>
              </div>
              <span
                data-testid="day-drawer-total-time"
                className="font-heading text-2xl font-black text-foreground numeric-tabular"
              >
                {formatDuration(selectedDay.actualMinutes * 60_000)}
              </span>
            </div>

            {/* Subjects Studied */}
            {selectedDay.subjectsStudied.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                  {t('progress.calendar.dayDrawerSubjects')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedDay.subjectsStudied.map((subj) => (
                    <span
                      key={subj}
                      className="rounded-xl border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-bold text-foreground"
                    >
                      {subj}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Recorded Sessions List */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                {t('progress.calendar.dayDrawerSessions')}
              </span>
              {selectedDay.slices.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-background/40 p-5 text-center text-xs font-medium text-foreground-soft">
                  {t('progress.calendar.dayDrawerEmpty')}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {selectedDay.slices.map((slice) => {
                    const durationMin = Math.max(
                      1,
                      Math.round(slice.activeMs / 60_000),
                    );
                    const isTimer = slice.recordingMethod === 'timer';
                    return (
                      <div
                        key={slice.sliceId}
                        data-testid={`day-drawer-session-${slice.sessionId}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/50 px-4 py-3"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="truncate text-sm font-bold text-foreground">
                            {slice.subjectName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground-subtle">
                            {isTimer ? (
                              <Timer className="size-3 text-sky-500" />
                            ) : (
                              <PenLine className="size-3 text-violet-500" />
                            )}
                            {isTimer
                              ? t('progress.calendar.recordingTimer')
                              : t('progress.calendar.recordingManual')}
                          </span>
                        </div>
                        <span className="shrink-0 font-heading text-sm font-extrabold text-foreground numeric-tabular">
                          {formatDuration(durationMin * 60_000)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
