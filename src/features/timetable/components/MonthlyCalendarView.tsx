import { addDays, differenceInCalendarDays, format } from 'date-fns';
import {
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FastForward,
  Plus,
  Repeat,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import {
  formatLocalDateKey,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { getVisibleDateRange } from '@/store/useTimetableStore';
import type { ExpandedTimetableOccurrence } from '@/types/domain';

interface MonthlyCalendarViewProps {
  selectedDate: string; // YYYY-MM-DD
  occurrences: ExpandedTimetableOccurrence[];
  onSelectDate: (dateKey: string) => void;
  onOpenDayView: (dateKey: string) => void;
  onScheduleOnDate: (dateKey: string) => void;
  onSelectOccurrence: (occurrence: ExpandedTimetableOccurrence) => void;
}

export function MonthlyCalendarView({
  selectedDate,
  occurrences,
  onSelectDate,
  onOpenDayView,
  onScheduleOnDate,
  onSelectOccurrence,
}: MonthlyCalendarViewProps) {
  const { t, language } = useTranslation();
  const localeCode = language === 'hi' ? 'hi-IN' : 'en-IN';
  const todayKey = format(new Date(), 'yyyy-MM-dd');

  const { startDateKey, endDateKey, calendarStartKey, calendarEndKey } =
    getVisibleDateRange(selectedDate, 'month');

  const calStart = parseLocalDateKey(calendarStartKey);
  const calEnd = parseLocalDateKey(calendarEndKey);
  const totalCalendarDays = Math.max(
    28,
    differenceInCalendarDays(calEnd, calStart) + 1,
  );

  const calendarDays = Array.from({ length: totalCalendarDays }, (_, idx) => {
    const dateObj = addDays(calStart, idx);
    const dateKey = formatLocalDateKey(dateObj);
    const inCurrentMonth = dateKey >= startDateKey && dateKey <= endDateKey;
    return {
      dateObj,
      dateKey,
      inCurrentMonth,
    };
  });

  // Group occurrences by dateKey
  const occurrencesByDate = new Map<string, ExpandedTimetableOccurrence[]>();
  for (const occ of occurrences) {
    const list = occurrencesByDate.get(occ.date) ?? [];
    list.push(occ);
    occurrencesByDate.set(occ.date, list);
  }

  const weekdayHeaders = Array.from({ length: 7 }, (_, idx) => {
    const d = addDays(calStart, idx);
    return new Intl.DateTimeFormat(localeCode, { weekday: 'short' }).format(d);
  });

  const selectedDayOccurrences = occurrencesByDate.get(selectedDate) ?? [];

  return (
    <div
      className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]"
      data-testid="timetable-monthly-view"
    >
      {/* Left: Month Calendar Grid */}
      <Card>
        <CardContent className="flex flex-col gap-2 p-3 sm:p-4">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 border-b border-border pb-2 text-center">
            {weekdayHeaders.map((label, idx) => (
              <div
                key={idx}
                className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle"
              >
                {label}
              </div>
            ))}
          </div>

          {/* Month Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map(({ dateObj, dateKey, inCurrentMonth }) => {
              const dayOccurrences = occurrencesByDate.get(dateKey) ?? [];
              const activeDayOccurrences = dayOccurrences.filter(
                (o) => o.status !== 'skipped',
              );
              const plannedMinutes = activeDayOccurrences.reduce(
                (acc, o) => acc + o.plannedMinutes,
                0,
              );

              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDate;
              const visibleItems = dayOccurrences.slice(0, 3);
              const extraCount = Math.max(0, dayOccurrences.length - visibleItems.length);

              return (
                <button
                  key={dateKey}
                  type="button"
                  data-testid={`monthly-day-cell-${dateKey}`}
                  onClick={() => onSelectDate(dateKey)}
                  className={cn(
                    'flex min-h-[104px] flex-col justify-between rounded-xl border p-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                    isSelected
                      ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
                      : isToday
                        ? 'border-primary/60 bg-primary/5'
                        : 'border-border bg-surface hover:border-border-strong',
                    !inCurrentMonth && 'opacity-45 bg-background/40',
                  )}
                >
                  {/* Top Row: Date number + session count */}
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={cn(
                        'inline-flex size-6 items-center justify-center rounded-full font-heading text-xs font-extrabold numeric-tabular',
                        isToday
                          ? 'bg-primary text-background'
                          : 'text-foreground',
                      )}
                    >
                      {dateObj.getDate()}
                    </span>

                    {dayOccurrences.length > 0 ? (
                      <span
                        data-testid={`monthly-day-count-${dateKey}`}
                        className="rounded-md bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-soft numeric-tabular"
                      >
                        {dayOccurrences.length === 1
                          ? t('timetable.grid.singleSessionCount')
                          : t('timetable.grid.sessionsCount').replace(
                              '{count}',
                              String(dayOccurrences.length),
                            )}
                      </span>
                    ) : null}
                  </div>

                  {/* Middle: Compact Subject-Colored Session Indicators */}
                  <div className="my-1.5 flex w-full flex-col gap-1">
                    {visibleItems.map((occ) => {
                      const colorMeta =
                        SUBJECT_COLORS.find((c) => c.key === occ.colorKey) ??
                        SUBJECT_COLORS[0];
                      return (
                        <div
                          key={occ.id}
                          className={cn(
                            'flex items-center justify-between gap-1 truncate rounded-md border px-1.5 py-0.5 text-[10px] font-medium',
                            colorMeta.badgeClass,
                            occ.status === 'skipped' && 'opacity-55 line-through',
                          )}
                        >
                          <span className="truncate">
                            {occ.title || occ.subjectName}
                          </span>
                          <span className="shrink-0 numeric-tabular opacity-85">
                            {occ.startTime}
                          </span>
                        </div>
                      );
                    })}

                    {extraCount > 0 ? (
                      <span className="text-[10px] font-semibold text-primary numeric-tabular">
                        {t('timetable.grid.moreSessions').replace(
                          '{count}',
                          String(extraCount),
                        )}
                      </span>
                    ) : null}
                  </div>

                  {/* Bottom: Total Planned Duration */}
                  <div className="flex w-full items-center justify-between text-[10px] text-foreground-subtle numeric-tabular">
                    {plannedMinutes > 0 ? (
                      <span data-testid={`monthly-day-duration-${dateKey}`}>
                        {t('timetable.grid.dayTotal').replace(
                          '{duration}',
                          formatDuration(plannedMinutes * 60_000),
                        )}
                      </span>
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Right: Selected Day Schedule Inspector */}
      <Card data-testid="monthly-selected-day-panel">
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="font-heading text-base font-bold text-foreground numeric-tabular">
                {t('timetable.grid.selectedDaySchedule').replace(
                  '{date}',
                  selectedDate,
                )}
              </h3>
              <p className="text-xs text-foreground-soft numeric-tabular">
                {selectedDayOccurrences.length === 1
                  ? t('timetable.grid.singleSessionCount')
                  : t('timetable.grid.sessionsCount').replace(
                      '{count}',
                      String(selectedDayOccurrences.length),
                    )}
              </p>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onOpenDayView(selectedDate)}
              trailingIcon={<ArrowRight className="size-3.5" />}
            >
              {t('timetable.view.day')}
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            data-testid="monthly-schedule-on-day-button"
            leadingIcon={<Plus className="size-4" />}
            onClick={() => onScheduleOnDate(selectedDate)}
          >
            {t('timetable.grid.scheduleOnDay').replace('{date}', selectedDate)}
          </Button>

          {selectedDayOccurrences.length === 0 ? (
            <EmptyState
              icon={<CalendarPlus className="size-5" />}
              title={t('timetable.empty.dayTitle')}
              description={t('timetable.empty.dayDescription')}
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {selectedDayOccurrences.map((occ) => {
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === occ.colorKey) ??
                  SUBJECT_COLORS[0];
                const durationText = formatDuration(occ.plannedMinutes * 60_000);

                return (
                  <button
                    key={occ.id}
                    type="button"
                    data-testid={`monthly-inspector-session-${occ.id}`}
                    onClick={() => onSelectOccurrence(occ)}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-3 text-left transition-colors hover:border-border-strong"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            'flex size-7 shrink-0 items-center justify-center rounded-lg border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon
                            iconKey={occ.iconKey}
                            className="size-3.5"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                'truncate font-heading text-xs font-bold text-foreground sm:text-sm',
                                occ.status === 'skipped' && 'line-through opacity-70',
                              )}
                            >
                              {occ.title || occ.subjectName}
                            </span>
                            {occ.isRecurring ? (
                              <Repeat className="size-3 shrink-0 text-primary" />
                            ) : null}
                          </div>
                          <span className="text-[11px] text-foreground-soft">
                            {occ.subjectName}
                            {occ.topicTitle ? ` · ${occ.topicTitle}` : ''}
                          </span>
                        </div>
                      </div>

                      {occ.status === 'completed' ? (
                        <CheckCircle2 className="size-4 shrink-0 text-success" />
                      ) : occ.status === 'skipped' ? (
                        <FastForward className="size-4 shrink-0 text-warning" />
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {t('timetable.status.planned')}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-foreground-soft numeric-tabular">
                      <span className="inline-flex items-center gap-1">
                        <Clock aria-hidden="true" className="size-3 text-primary" />
                        {occ.startTime} – {occ.endTime}
                      </span>
                      <span>{durationText}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
