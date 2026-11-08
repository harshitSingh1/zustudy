import { format } from 'date-fns';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { parseLocalDateKey } from '@/services/timetable/recurrenceEngine';
import { getVisibleDateRange } from '@/store/useTimetableStore';
import type { SubjectRecord, TimetableViewMode } from '@/types/domain';

interface TimetableHeaderControlsProps {
  selectedDate: string;
  viewMode: TimetableViewMode;
  subjectFilter: string;
  showFullDayHours: boolean;
  subjects: SubjectRecord[];
  onViewModeChange: (mode: TimetableViewMode) => void;
  onNavigatePeriod: (direction: 'prev' | 'next' | 'today') => void;
  onSelectDate: (dateKey: string) => void;
  onSubjectFilterChange: (subjectId: string) => void;
  onToggleFullDayHours: (fullDay: boolean) => void;
}

export function TimetableHeaderControls({
  selectedDate,
  viewMode,
  subjectFilter,
  showFullDayHours,
  subjects,
  onViewModeChange,
  onNavigatePeriod,
  onSelectDate,
  onSubjectFilterChange,
  onToggleFullDayHours,
}: TimetableHeaderControlsProps) {
  const { t, language } = useTranslation();
  const anchorDate = parseLocalDateKey(selectedDate);
  const { startDateKey, endDateKey } = getVisibleDateRange(selectedDate, viewMode);

  function formatPeriodLabel(): string {
    const localeCode = language === 'hi' ? 'hi-IN' : 'en-IN';
    if (viewMode === 'day') {
      return new Intl.DateTimeFormat(localeCode, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(anchorDate);
    }

    if (viewMode === 'week') {
      const start = parseLocalDateKey(startDateKey);
      const end = parseLocalDateKey(endDateKey);
      const startFmt = new Intl.DateTimeFormat(localeCode, {
        day: 'numeric',
        month: 'short',
      }).format(start);
      const endFmt = new Intl.DateTimeFormat(localeCode, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(end);
      return `${startFmt} – ${endFmt}`;
    }

    return new Intl.DateTimeFormat(localeCode, {
      month: 'long',
      year: 'numeric',
    }).format(anchorDate);
  }

  const viewModes: Array<{ mode: TimetableViewMode; label: string }> = [
    { mode: 'day', label: t('timetable.view.day') },
    { mode: 'week', label: t('timetable.view.week') },
    { mode: 'month', label: t('timetable.view.month') },
  ];

  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const isTodaySelected = selectedDate === todayKey;

  return (
    <Card data-testid="timetable-header-controls">
      <CardContent className="flex flex-col gap-4 p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          {/* Left: Period Navigation & Active Date Indicator */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                aria-label={t('timetable.page.prevPeriod')}
                data-testid="timetable-prev-button"
                onClick={() => onNavigatePeriod('prev')}
                className=" inline-flex size-8 items-center justify-center rounded-md text-foreground-soft transition-colors hover:bg-surface hover:text-foreground"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                data-testid="timetable-today-button"
                onClick={() => onNavigatePeriod('today')}
                className={cn(
                  'px-3 py-1 text-xs font-semibold transition-colors rounded-md',
                  isTodaySelected
                    ? 'bg-primary/15 text-primary'
                    : 'text-foreground hover:bg-surface',
                )}
              >
                {t('timetable.page.today')}
              </button>
              <button
                type="button"
                aria-label={t('timetable.page.nextPeriod')}
                data-testid="timetable-next-button"
                onClick={() => onNavigatePeriod('next')}
                className="inline-flex size-8 items-center justify-center rounded-md text-foreground-soft transition-colors hover:bg-surface hover:text-foreground"
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>

            <h2
              data-testid="timetable-period-label"
              className="font-heading text-base font-bold text-foreground sm:text-lg numeric-tabular"
            >
              {formatPeriodLabel()}
            </h2>
          </div>

          {/* Right: View Switcher (Day / Week / Month) */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={t('timetable.view.switcherAria')}
              data-testid="timetable-view-switcher"
              className="inline-flex items-center rounded-lg border border-border bg-background p-1"
            >
              {viewModes.map(({ mode, label }) => {
                const active = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    data-testid={`timetable-view-${mode}`}
                    aria-pressed={active}
                    onClick={() => onViewModeChange(mode)}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-primary text-background shadow-xs'
                        : 'text-foreground-soft hover:text-foreground',
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom row: Date Picker, Subject Filter, and Grid Hours Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Direct Date Jump Input */}
            <div className="inline-flex items-center gap-1.5">
              <CalendarIcon aria-hidden="true" className="size-3.5 text-foreground-subtle" />
              <label htmlFor="timetable-date-jump" className="sr-only">
                {t('timetable.page.selectDate')}
              </label>
              <input
                id="timetable-date-jump"
                data-testid="timetable-date-input"
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) {
                    onSelectDate(e.target.value);
                  }
                }}
                className="h-8 rounded-lg border border-border-input bg-surface px-2.5 text-xs font-medium text-foreground numeric-tabular focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>

            {/* Subject Filter */}
            <div className="inline-flex items-center gap-1.5">
              <Filter aria-hidden="true" className="size-3.5 text-foreground-subtle" />
              <select
                aria-label={t('timetable.page.filterSubject')}
                data-testid="timetable-subject-filter"
                value={subjectFilter}
                onChange={(e) => onSubjectFilterChange(e.target.value)}
                className="h-8 rounded-lg border border-border-input bg-surface px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="all">{t('timetable.page.allSubjects')}</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>

              {subjectFilter !== 'all' ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onSubjectFilterChange('all')}
                  leadingIcon={<RotateCcw className="size-3" />}
                >
                  {t('timetable.page.clearFilter')}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Study Window vs Full 24h toggle for Day & Week views */}
          {viewMode !== 'month' ? (
            <button
              type="button"
              aria-label={t('timetable.page.toggleHoursAria')}
              data-testid="timetable-hours-toggle"
              aria-pressed={showFullDayHours}
              onClick={() => onToggleFullDayHours(!showFullDayHours)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground-soft transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Clock aria-hidden="true" className="size-3.5 text-primary" />
              <span>
                {showFullDayHours
                  ? t('timetable.page.hoursFullDay')
                  : t('timetable.page.hoursAvailableOnly')}
              </span>
            </button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
