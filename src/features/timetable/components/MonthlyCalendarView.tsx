import { CheckCircle2, Play, Repeat } from 'lucide-react';
import {
  resolveSubjectVisualTheme,
  type TimetableSubjectOption,
} from '@/features/timetable/components/TimetableSubjectGrid';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  addDaysToDateKey,
  getMonthGridRange,
  getTodayDateKey,
  parseDateKeyToLocal,
} from '@/services/timetable/recurrenceEngine';
import type { ExpandedTimetableOccurrence } from '@/types/timetable';

interface MonthlyCalendarViewProps {
  selectedDate: string;
  occurrences: ExpandedTimetableOccurrence[];
  subjects: TimetableSubjectOption[];
  onSelectDay: (dateKey: string, openDayView?: boolean) => void;
  onSelectOccurrence: (occurrence: ExpandedTimetableOccurrence) => void;
}

const WEEKDAY_HEADERS = [
  'timetable.weekday.mon',
  'timetable.weekday.tue',
  'timetable.weekday.wed',
  'timetable.weekday.thu',
  'timetable.weekday.fri',
  'timetable.weekday.sat',
  'timetable.weekday.sun',
] as const;

export function MonthlyCalendarView({
  selectedDate,
  occurrences,
  subjects,
  onSelectDay,
  onSelectOccurrence,
}: MonthlyCalendarViewProps) {
  const { t } = useTranslation();
  const todayKey = getTodayDateKey();
  const selectedMonth = parseDateKeyToLocal(selectedDate).getMonth();
  const { start, end } = getMonthGridRange(selectedDate);

  const days: string[] = [];
  let cursor = start;
  while (cursor <= end && days.length < 42) {
    days.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div
      className="flex flex-col rounded-2xl border border-border/80 bg-card/95 shadow-xs dark:bg-[#111A2D]/95"
      data-testid="monthly-calendar-view"
    >
      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 border-b border-border/70 bg-muted/25 dark:bg-[#151F36]/70">
        {WEEKDAY_HEADERS.map((key) => (
          <div
            key={key}
            className="border-r border-border/50 px-2 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-foreground-muted last:border-r-0"
          >
            {t(key)}
          </div>
        ))}
      </div>

      {/* 6-week Day Cells Grid */}
      <div className="grid grid-cols-7">
        {days.map((dateKey) => {
          const d = parseDateKeyToLocal(dateKey);
          const isCurrentMonth = d.getMonth() === selectedMonth;
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;
          const dayOccurrences = occurrences.filter((o) => o.date === dateKey);
          const visibleItems = dayOccurrences.slice(0, 3);
          const extraCount = Math.max(
            0,
            dayOccurrences.length - visibleItems.length,
          );
          const totalMin = dayOccurrences
            .filter((o) => o.status !== 'skipped')
            .reduce((acc, o) => acc + o.plannedMinutes, 0);

          return (
            <div
              key={dateKey}
              onClick={() => onSelectDay(dateKey, false)}
              onDoubleClick={() => onSelectDay(dateKey, true)}
              data-testid={`monthly-day-cell-${dateKey}`}
              className={cn(
                'flex min-h-[112px] cursor-pointer flex-col justify-between border-b border-r border-border/50 p-2 transition-colors hover:bg-muted/30',
                !isCurrentMonth && 'bg-muted/15 text-foreground-muted/60',
                isSelected &&
                  'bg-primary/[0.06] ring-1 ring-inset ring-primary/40 dark:bg-primary/[0.12]',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDay(dateKey, true);
                  }}
                  data-testid={`monthly-day-number-${dateKey}`}
                  className={cn(
                    'inline-flex size-6 items-center justify-center rounded-full text-xs font-bold transition-colors hover:bg-primary/15',
                    isToday
                      ? 'bg-primary text-primary-foreground'
                      : isCurrentMonth
                        ? 'text-foreground'
                        : 'text-foreground-muted/60',
                  )}
                >
                  {d.getDate()}
                </button>

                {totalMin > 0 && (
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    {Math.round((totalMin / 60) * 10) / 10}h
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-1 flex-col gap-1">
                {visibleItems.map((occ) => {
                  const subj = subjectMap.get(occ.subjectId);
                  const visual = resolveSubjectVisualTheme(
                    subj
                      ? {
                          name: subj.name,
                          colorKey: occ.colorKey || subj.colorKey,
                          iconKey: subj.iconKey,
                        }
                      : { name: occ.title, colorKey: occ.colorKey },
                    occ.colorKey,
                  );

                  return (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectOccurrence(occ);
                      }}
                      data-testid={`monthly-occurrence-${occ.id}`}
                      className={cn(
                        'flex w-full items-center justify-between gap-1 truncate rounded-lg border px-1.5 py-0.5 text-left text-[10px] font-medium transition-opacity hover:opacity-90',
                        visual.pillClass,
                        occ.status === 'completed' && 'opacity-80',
                        occ.status === 'skipped' && 'opacity-45 line-through',
                      )}
                    >
                      <span className="truncate">
                        <span className="mr-1 font-mono opacity-80">
                          {occ.startTime}
                        </span>
                        {occ.title}
                      </span>
                      <span className="flex shrink-0 items-center gap-0.5">
                        {occ.status === 'completed' && (
                          <CheckCircle2 className="size-2.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {occ.status === 'in_progress' && (
                          <Play className="size-2.5 text-sky-600 dark:text-sky-400" />
                        )}
                        {occ.isRecurring && (
                          <Repeat className="size-2.5 opacity-70" />
                        )}
                      </span>
                    </button>
                  );
                })}

                {extraCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDay(dateKey, true);
                    }}
                    className="text-left text-[10px] font-semibold text-primary hover:underline"
                  >
                    {t('timetable.calendar.moreSessions', {
                      count: String(extraCount),
                    })}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
