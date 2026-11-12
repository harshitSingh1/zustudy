import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  resolveSubjectVisualTheme,
  type TimetableSubjectOption,
} from '@/features/timetable/components/TimetableSubjectGrid';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  formatDateHeading,
  formatMonthHeading,
  getTodayDateKey,
  getWeekDaysMondayFirst,
  parseDateKeyToLocal,
} from '@/services/timetable/recurrenceEngine';
import type { ExpandedTimetableOccurrence, TimetableViewMode } from '@/types/timetable';

interface TimetableHeaderControlsProps {
  viewMode: TimetableViewMode;
  selectedDate: string;
  occurrences?: ExpandedTimetableOccurrence[];
  subjects: TimetableSubjectOption[];
  onViewModeChange: (mode: TimetableViewMode) => void;
  onSelectDate: (dateKey: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

const WEEKDAY_SHORT_KEYS = [
  'timetable.weekday.sun',
  'timetable.weekday.mon',
  'timetable.weekday.tue',
  'timetable.weekday.wed',
  'timetable.weekday.thu',
  'timetable.weekday.fri',
  'timetable.weekday.sat',
] as const;

function formatCompactDuration(minutes: number): string {
  if (minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (hours === 0) return `${rem}m`;
  if (rem === 0) return `${hours}h`;
  return `${hours}h ${rem}m`;
}

export function TimetableHeaderControls({
  viewMode,
  selectedDate,
  occurrences = [],
  subjects,
  onViewModeChange,
  onSelectDate,
  onPrev,
  onNext,
  onToday,
}: TimetableHeaderControlsProps) {
  const { t, language } = useTranslation();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const todayKey = getTodayDateKey();
  const weekDays = getWeekDaysMondayFirst(selectedDate);

  const periodHeading = (() => {
    if (viewMode === 'day') {
      return formatDateHeading(selectedDate, locale);
    }
    if (viewMode === 'week') {
      const start = parseDateKeyToLocal(weekDays[0]);
      const end = parseDateKeyToLocal(weekDays[6]);
      const fmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
      const yearFmt = new Intl.DateTimeFormat(locale, { year: 'numeric' });
      return `${fmt.format(start)} – ${fmt.format(end)}, ${yearFmt.format(end)}`;
    }
    return formatMonthHeading(selectedDate, locale);
  })();

  const views: { key: TimetableViewMode; label: string }[] = [
    { key: 'day', label: t('timetable.views.day') },
    { key: 'week', label: t('timetable.views.week') },
    { key: 'month', label: t('timetable.views.month') },
  ];

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <section
      aria-label={t('nav.timetable')}
      className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-xs sm:p-4 dark:bg-[#111A2D]/95"
    >
      {/* Top Row: Period Heading, Navigation Arrows, Today & Subtle View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-border/80 bg-background/70 p-0.5 dark:bg-[#0B1222]">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onPrev}
              aria-label={t('timetable.page.prevPeriod')}
              data-testid="timetable-prev-button"
              className="size-8 rounded-lg"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToday}
              data-testid="timetable-today-button"
              className={cn(
                'h-8 rounded-lg px-2.5 text-xs font-semibold',
                selectedDate === todayKey && 'bg-primary/12 text-primary',
              )}
            >
              {t('timetable.page.today')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onNext}
              aria-label={t('timetable.page.nextPeriod')}
              data-testid="timetable-next-button"
              className="size-8 rounded-lg"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <h2
            className="text-sm font-bold tracking-tight text-foreground sm:text-base"
            data-testid="timetable-period-heading"
          >
            {periodHeading}
          </h2>
        </div>

        {/* Right Controls: Compact Date Picker + Unobtrusive View Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative inline-flex items-center">
            <span className="sr-only">{t('timetable.page.jumpToDate')}</span>
            <CalendarIcon className="pointer-events-none absolute left-2.5 size-3.5 text-foreground-muted" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  onSelectDate(e.target.value);
                }
              }}
              aria-label={t('timetable.page.jumpToDate')}
              data-testid="timetable-date-input"
              className="h-8 rounded-xl border border-border/80 bg-background/80 pl-8 pr-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:bg-[#0B1222]"
            />
          </label>

          <div
            role="group"
            aria-label={t('timetable.views.switcherAria')}
            className="inline-flex items-center rounded-xl border border-border/80 bg-background/70 p-0.5 dark:bg-[#0B1222]"
            data-testid="timetable-view-switcher"
          >
            {views.map((view) => {
              const active = viewMode === view.key;
              return (
                <button
                  key={view.key}
                  type="button"
                  onClick={() => onViewModeChange(view.key)}
                  data-testid={`timetable-view-${view.key}`}
                  aria-pressed={active}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all motion-reduce:transition-none',
                    active
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground-muted hover:text-foreground',
                  )}
                >
                  {view.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Primary 7-Day Horizontal Weekly Calendar Strip */}
      <div
        role="region"
        aria-label={t('timetable.views.week')}
        data-testid="timetable-week-strip"
        className="grid grid-cols-7 gap-1.5 sm:gap-2"
      >
        {weekDays.map((dateKey) => {
          const d = parseDateKeyToLocal(dateKey);
          const dayShort = t(WEEKDAY_SHORT_KEYS[d.getDay()]);
          const dayNum = d.getDate();
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;

          const dayOccurrences = occurrences.filter(
            (occ) => occ.date === dateKey && occ.status !== 'skipped',
          );
          const totalMinutes = dayOccurrences.reduce(
            (acc, occ) => acc + occ.plannedMinutes,
            0,
          );
          const hasSessions = dayOccurrences.length > 0;

          // Distinct subject dots for this day (up to 4)
          const uniqueSubjectDots = Array.from(
            new Set(dayOccurrences.map((occ) => occ.subjectId)),
          ).slice(0, 4);

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              data-testid={`weekly-day-tile-${dateKey}`}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              className={cn(
                'group relative flex flex-col items-center justify-between rounded-xl border px-1.5 py-2 text-center transition-all duration-200 motion-reduce:transition-none sm:px-2.5 sm:py-2.5',
                isSelected
                  ? 'border-primary bg-gradient-to-b from-primary/15 via-primary/8 to-primary/5 text-foreground shadow-sm ring-2 ring-primary/80 dark:from-primary/25 dark:via-primary/15 dark:to-[#151F36]'
                  : isToday
                    ? 'border-primary/40 bg-primary/5 text-foreground hover:border-primary/60 dark:bg-primary/10'
                    : 'border-border/60 bg-background/60 text-foreground hover:border-primary/30 hover:bg-muted/40 dark:bg-[#151F36]/70 dark:border-slate-800',
              )}
            >
              <span
                className={cn(
                  'text-[10px] font-semibold uppercase tracking-wider sm:text-xs',
                  isSelected
                    ? 'text-primary'
                    : isToday
                      ? 'text-primary'
                      : 'text-foreground-muted',
                )}
              >
                {dayShort}
              </span>

              <span
                className={cn(
                  'mt-1 inline-flex size-7 items-center justify-center rounded-full text-xs font-bold transition-transform group-hover:scale-105 motion-reduce:transition-none sm:size-8 sm:text-sm',
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : isToday
                      ? 'bg-primary/15 text-primary ring-1 ring-primary/40'
                      : 'text-foreground',
                )}
              >
                {dayNum}
              </span>

              {/* Session indicator dots + compact planned duration */}
              <div className="mt-1.5 flex min-h-[16px] flex-col items-center justify-center gap-0.5">
                {hasSessions ? (
                  <>
                    <div
                      className="flex items-center justify-center gap-1"
                      data-testid={`weekly-day-indicator-${dateKey}`}
                    >
                      {uniqueSubjectDots.map((subId) => {
                        const subj = subjectMap.get(subId);
                        const vis = resolveSubjectVisualTheme(subj);
                        return (
                          <span
                            key={subId}
                            className={cn('size-1.5 rounded-full', vis.dotClass)}
                          />
                        );
                      })}
                    </div>
                    <span className="hidden text-[10px] font-semibold text-foreground-soft sm:inline">
                      {formatCompactDuration(totalMinutes)}
                    </span>
                  </>
                ) : (
                  <span className="size-1 rounded-full bg-border/80" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
