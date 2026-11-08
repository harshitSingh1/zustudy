import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addMonths, addWeeks, format } from 'date-fns';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Play,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { RevisionHeaderNav } from '@/features/revision/components/RevisionHeaderNav';
import {
  buildDueRevisionQueue,
  buildRevisionCalendarMonth,
  buildRevisionCalendarWeek,
} from '@/services/revision/revisionQueueAndCalendarEngine';
import {
  formatLocalDateKey,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function RevisionCalendarPage() {
  const navigate = useNavigate();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);

  useEffect(() => {
    void hydrateRevision();
  }, [hydrateRevision]);

  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [anchorDateKey, setAnchorDateKey] = useState(todayKey);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const queue = useMemo(
    () => buildDueRevisionQueue(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const monthData = useMemo(
    () =>
      buildRevisionCalendarMonth(
        anchorDateKey,
        notebookEntries,
        schedules,
        savedQuestions,
        todayKey,
      ),
    [anchorDateKey, notebookEntries, schedules, savedQuestions, todayKey],
  );

  const weekCells = useMemo(
    () =>
      buildRevisionCalendarWeek(
        anchorDateKey,
        notebookEntries,
        schedules,
        savedQuestions,
        todayKey,
      ),
    [anchorDateKey, notebookEntries, schedules, savedQuestions, todayKey],
  );

  const activeCells = viewMode === 'month' ? monthData.cells : weekCells;
  const selectedCell =
    activeCells.find((c) => c.dateKey === selectedDateKey) ??
    monthData.cells.find((c) => c.dateKey === selectedDateKey) ??
    monthData.cells.find((c) => c.isToday) ??
    monthData.cells[0];

  const handleNavigatePeriod = (delta: -1 | 1) => {
    const base = parseLocalDateKey(anchorDateKey);
    const nextDate =
      viewMode === 'month' ? addMonths(base, delta) : addWeeks(base, delta);
    const nextKey = formatLocalDateKey(nextDate);
    setAnchorDateKey(nextKey);
    setSelectedDateKey(nextKey);
  };

  return (
    <PageContainer data-testid="revision-calendar-page" className="space-y-6">
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={notebookEntries.filter((e) => !e.archivedAt).length}
        savedCount={savedQuestions.filter((s) => !s.archivedAt).length}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Calendar Grid (2 cols) */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {viewMode === 'month'
                  ? monthData.monthTitle
                  : `Week of ${weekCells[0]?.dateKey ?? anchorDateKey}`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 p-0.5 dark:border-slate-800">
                <button
                  type="button"
                  data-testid="calendar-view-month-btn"
                  onClick={() => setViewMode('month')}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-medium',
                    viewMode === 'month'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400',
                  )}
                >
                  Month
                </button>
                <button
                  type="button"
                  data-testid="calendar-view-week-btn"
                  onClick={() => setViewMode('week')}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-medium',
                    viewMode === 'week'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400',
                  )}
                >
                  Week
                </button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAnchorDateKey(todayKey);
                  setSelectedDateKey(todayKey);
                }}
              >
                Today
              </Button>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleNavigatePeriod(-1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleNavigatePeriod(1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-slate-500">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {activeCells.map((cell) => {
              const isSelected = cell.dateKey === selectedDateKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  data-testid={`revision-calendar-day-${cell.dateKey}`}
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  className={cn(
                    'flex min-h-[78px] flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors',
                    !cell.isCurrentMonth && viewMode === 'month'
                      ? 'opacity-45'
                      : '',
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600 dark:border-indigo-400 dark:bg-indigo-950/40'
                      : cell.isToday
                        ? 'border-indigo-300 bg-indigo-50/30 dark:border-indigo-800 dark:bg-slate-800/60'
                        : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/50',
                  )}
                >
                  <span
                    className={cn(
                      'text-xs font-semibold tabular-nums',
                      cell.isToday
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-700 dark:text-slate-300',
                    )}
                  >
                    {cell.dayOfMonth}
                  </span>

                  <div className="mt-1 flex flex-wrap gap-1">
                    {cell.overdueCount > 0 ? (
                      <span
                        data-testid={`calendar-badge-overdue-${cell.dateKey}`}
                        className="rounded-sm bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300"
                      >
                        {cell.overdueCount} overdue
                      </span>
                    ) : null}

                    {cell.dueCount > 0 ? (
                      <span
                        data-testid={`calendar-badge-due-${cell.dateKey}`}
                        className="rounded-sm bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300"
                      >
                        {cell.dueCount} due
                      </span>
                    ) : null}

                    {cell.completedCount > 0 ? (
                      <span
                        data-testid={`calendar-badge-completed-${cell.dateKey}`}
                        className="rounded-sm bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
                      >
                        {cell.completedCount} done
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Inspector Panel */}
        <div
          data-testid="revision-calendar-day-inspector"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Selected Date
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {selectedCell
                  ? format(parseLocalDateKey(selectedCell.dateKey), 'EEE, MMM d, yyyy')
                  : selectedDateKey}
              </h3>
            </div>

            {selectedCell && selectedCell.dueItems.length > 0 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                data-testid="calendar-revise-selected-date-btn"
                onClick={() =>
                  navigate(
                    `${ROUTES.revisionDue}?date=${selectedCell.dateKey}&autostart=1`,
                  )
                }
              >
                <Play className="mr-1 h-3.5 w-3.5" />
                Revise ({selectedCell.dueItems.length})
              </Button>
            ) : null}
          </div>

          {selectedCell ? (
            <div className="mt-4 space-y-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Scheduled / Due Items ({selectedCell.dueItems.length})
                </h4>
                {selectedCell.dueItems.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    No revision items scheduled for this date.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {selectedCell.dueItems.map((item) => (
                      <div
                        key={item.entry.id}
                        className="rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {item.entry.questionSnapshot.subjectName} •{' '}
                            {item.entry.questionSnapshot.topicName}
                          </span>
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium dark:bg-slate-800">
                            {item.schedule.intervalDays}d interval
                          </span>
                        </div>
                        <Link
                          to={`/app/revision/question/${item.entry.id}`}
                          className="mt-1 block font-medium text-slate-900 hover:underline dark:text-slate-100"
                        >
                          {item.entry.questionSnapshot.statement}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Completed Reviews on This Date (
                  {selectedCell.completedEvents.length})
                </h4>
                {selectedCell.completedEvents.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    No reviews recorded on this date.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {selectedCell.completedEvents.map(({ item, event }) => (
                      <div
                        key={event.id}
                        className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3 text-xs dark:border-emerald-900/40 dark:bg-emerald-950/20"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.entry.questionSnapshot.statement}
                        </div>
                        <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                          Outcome: {event.outcome.replace(/_/g, ' ')} • Next due{' '}
                          {event.newDueDate}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </PageContainer>
  );
}
