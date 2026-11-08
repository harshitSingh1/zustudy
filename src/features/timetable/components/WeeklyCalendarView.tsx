import { useEffect, useRef, useState } from 'react';
import { addDays, format, startOfWeek } from 'date-fns';
import {
  CalendarPlus,
  CheckCircle2,
  FastForward,
  GripHorizontal,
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
  assignOverlapColumns,
  computeVisibleHourRange,
} from '@/services/timetable/conflictDetector';
import {
  calculateDurationMinutes,
  formatLocalDateKey,
  minutesToTime,
  parseLocalDateKey,
  snapMinutesToIncrement,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  StudentOnboardingProfile,
} from '@/types/domain';

const HOUR_HEIGHT_PX = 56; // 56px per hour in week view

interface WeekDragPreviewState {
  occurrence: ExpandedTimetableOccurrence;
  mode: 'move' | 'resize';
  initialClientX: number;
  initialClientY: number;
  initialDayIndex: number;
  columnWidth: number;
  initialStartMin: number;
  initialEndMin: number;
  currentDayIndex: number;
  currentStartMin: number;
  currentEndMin: number;
  hasMoved: boolean;
}

interface WeeklyCalendarViewProps {
  selectedDate: string; // YYYY-MM-DD
  occurrences: ExpandedTimetableOccurrence[];
  profile: StudentOnboardingProfile;
  showFullDayHours: boolean;
  hasSubjectFilter: boolean;
  onClearSubjectFilter: () => void;
  onSelectDate: (dateKey: string) => void;
  onSlotClick: (dateKey: string, startTime: string) => void;
  onSelectOccurrence: (occurrence: ExpandedTimetableOccurrence) => void;
  onMoveOrResizeOccurrence: (
    occurrence: ExpandedTimetableOccurrence,
    changes: {
      date: string;
      startTime: string;
      endTime: string;
      plannedMinutes: number;
    },
  ) => void;
}

export function WeeklyCalendarView({
  selectedDate,
  occurrences,
  profile,
  showFullDayHours,
  hasSubjectFilter,
  onClearSubjectFilter,
  onSelectDate,
  onSlotClick,
  onSelectOccurrence,
  onMoveOrResizeOccurrence,
}: WeeklyCalendarViewProps) {
  const { t, language } = useTranslation();
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<WeekDragPreviewState | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  const dragRef = useRef<WeekDragPreviewState | null>(null);
  dragRef.current = dragState;

  const weekStart = startOfWeek(parseLocalDateKey(selectedDate), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, idx) => {
    const dateObj = addDays(weekStart, idx);
    const dateKey = formatLocalDateKey(dateObj);
    const isoDay = idx + 1; // 1 = Mon .. 7 = Sun
    return {
      dateObj,
      dateKey,
      isoDay,
    };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!dragState) return;

    function handlePointerMove(e: PointerEvent) {
      const current = dragRef.current;
      if (!current) return;

      const deltaX = e.clientX - current.initialClientX;
      const deltaY = e.clientY - current.initialClientY;
      const movedEnough =
        current.hasMoved || Math.abs(deltaX) >= 5 || Math.abs(deltaY) >= 5;

      const rawDeltaMinutes = (deltaY / HOUR_HEIGHT_PX) * 60;
      const snappedDelta = snapMinutesToIncrement(rawDeltaMinutes, 15);

      if (current.mode === 'move') {
        const colDelta =
          current.columnWidth > 20
            ? Math.round(deltaX / current.columnWidth)
            : 0;
        const nextDayIndex = Math.max(
          0,
          Math.min(6, current.initialDayIndex + colDelta),
        );
        const duration = current.initialEndMin - current.initialStartMin;
        const nextStart = Math.max(
          0,
          Math.min(24 * 60 - duration, current.initialStartMin + snappedDelta),
        );
        const nextEnd = Math.min(23 * 60 + 59, nextStart + duration);

        setDragState({
          ...current,
          currentDayIndex: nextDayIndex,
          currentStartMin: nextStart,
          currentEndMin: nextEnd,
          hasMoved: movedEnough,
        });
      } else {
        const nextEnd = Math.max(
          current.initialStartMin + 15,
          Math.min(23 * 60 + 59, current.initialEndMin + snappedDelta),
        );
        setDragState({
          ...current,
          currentEndMin: nextEnd,
          hasMoved: movedEnough,
        });
      }
    }

    function handlePointerUp() {
      const finalDrag = dragRef.current;
      setDragState(null);
      if (!finalDrag) return;

      if (!finalDrag.hasMoved) {
        onSelectOccurrence(finalDrag.occurrence);
        return;
      }

      const targetDay = weekDays[finalDrag.currentDayIndex];
      const targetDateKey = targetDay ? targetDay.dateKey : finalDrag.occurrence.date;

      if (
        targetDateKey !== finalDrag.occurrence.date ||
        finalDrag.currentStartMin !== finalDrag.initialStartMin ||
        finalDrag.currentEndMin !== finalDrag.initialEndMin
      ) {
        const nextStartTime = minutesToTime(finalDrag.currentStartMin);
        const nextEndTime = minutesToTime(finalDrag.currentEndMin);
        const nextPlannedMinutes = Math.max(
          15,
          calculateDurationMinutes(nextStartTime, nextEndTime),
        );
        onMoveOrResizeOccurrence(finalDrag.occurrence, {
          date: targetDateKey,
          startTime: nextStartTime,
          endTime: nextEndTime,
          plannedMinutes: nextPlannedMinutes,
        });
      }
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, onMoveOrResizeOccurrence, onSelectOccurrence, weekDays]);

  const { startHour, endHour } = computeVisibleHourRange(
    profile,
    occurrences,
    showFullDayHours,
  );
  const hoursCount = Math.max(1, endHour - startHour);
  const hours = Array.from({ length: hoursCount }, (_, idx) => startHour + idx);

  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const localeCode = language === 'hi' ? 'hi-IN' : 'en-IN';
  const availableDaysSet = new Set(profile.availability?.availableDays ?? []);

  function startWeekPointerDrag(
    e: React.PointerEvent,
    occurrence: ExpandedTimetableOccurrence,
    dayIndex: number,
    mode: 'move' | 'resize',
  ) {
    e.stopPropagation();
    const containerWidth = gridContainerRef.current?.clientWidth ?? 700;
    const colWidth = Math.max(80, (containerWidth - 56) / 7);
    const startMin = timeToMinutes(occurrence.startTime);
    const endMin = Math.max(startMin + 15, timeToMinutes(occurrence.endTime));

    setDragState({
      occurrence,
      mode,
      initialClientX: e.clientX,
      initialClientY: e.clientY,
      initialDayIndex: dayIndex,
      columnWidth: colWidth,
      initialStartMin: startMin,
      initialEndMin: endMin,
      currentDayIndex: dayIndex,
      currentStartMin: startMin,
      currentEndMin: endMin,
      hasMoved: false,
    });
  }

  return (
    <div className="flex flex-col gap-4" data-testid="timetable-weekly-view">
      {occurrences.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="size-6" />}
          title={
            hasSubjectFilter
              ? t('timetable.empty.filteredTitle')
              : t('timetable.empty.weekTitle')
          }
          description={
            hasSubjectFilter
              ? t('timetable.empty.filteredDescription')
              : t('timetable.empty.weekDescription')
          }
          primaryAction={
            <Button
              type="button"
              size="sm"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => onSlotClick(selectedDate, '09:00')}
            >
              {t('timetable.page.addSession')}
            </Button>
          }
          secondaryAction={
            hasSubjectFilter ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClearSubjectFilter}
              >
                {t('timetable.page.clearFilter')}
              </Button>
            ) : undefined
          }
        />
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-3 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5 text-xs text-foreground-subtle">
            <span>{t('timetable.grid.clickSlotPrompt')}</span>
            <span className="hidden md:inline">{t('timetable.grid.dragHint')}</span>
          </div>

          <div
            ref={gridContainerRef}
            className="overflow-x-auto select-none"
          >
            <div className="min-w-[760px]">
              {/* 7-Day Header Strip */}
              <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border pb-2">
                <div className="p-1" />
                {weekDays.map(({ dateObj, dateKey, isoDay }) => {
                  const isToday = dateKey === todayKey;
                  const isSelected = dateKey === selectedDate;
                  const isPast = dateKey < todayKey;
                  const isAvailable =
                    availableDaysSet.size === 0 || availableDaysSet.has(isoDay);

                  const dayPlannedMinutes = occurrences
                    .filter((occ) => occ.date === dateKey && occ.status !== 'skipped')
                    .reduce((acc, occ) => acc + occ.plannedMinutes, 0);

                  const dayShort = new Intl.DateTimeFormat(localeCode, {
                    weekday: 'short',
                  }).format(dateObj);

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      data-testid={`weekly-day-header-${dateKey}`}
                      onClick={() => onSelectDate(dateKey)}
                      className={cn(
                        'mx-0.5 flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-colors',
                        isToday
                          ? 'border-primary/60 bg-primary/10'
                          : isSelected
                            ? 'border-border-strong bg-surface'
                            : 'border-transparent hover:bg-surface/60',
                        isPast && !isToday && 'opacity-75',
                      )}
                    >
                      <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                        <span>{dayShort}</span>
                        {!isAvailable ? (
                          <span
                            title={t('timetable.grid.unavailableDayBadge')}
                            className="size-1.5 rounded-full bg-warning"
                          />
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'font-heading text-base font-extrabold numeric-tabular',
                            isToday ? 'text-primary' : 'text-foreground',
                          )}
                        >
                          {dateObj.getDate()}
                        </span>
                        {isToday ? (
                          <Badge variant="primary" className="px-1.5 py-0 text-[10px]">
                            {t('timetable.grid.todayBadge')}
                          </Badge>
                        ) : null}
                      </div>

                      <span
                        data-testid={`weekly-day-total-${dateKey}`}
                        className="text-[11px] font-medium text-foreground-soft numeric-tabular"
                      >
                        {dayPlannedMinutes > 0
                          ? formatDuration(dayPlannedMinutes * 60_000)
                          : '0m'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 7-Day Vertical Time Grid */}
              <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))]">
                {/* Left Hour Labels */}
                <div className="flex flex-col border-r border-border pr-2">
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      style={{ height: `${HOUR_HEIGHT_PX}px` }}
                      className="flex items-start justify-end pt-1 text-[11px] font-medium text-foreground-subtle numeric-tabular"
                    >
                      {`${String(hour).padStart(2, '0')}:00`}
                    </div>
                  ))}
                </div>

                {/* 7 Day Columns */}
                {weekDays.map(({ dateKey }, dayIndex) => {
                  const isToday = dateKey === todayKey;
                  const isPast = dateKey < todayKey;
                  const showNowLine =
                    isToday &&
                    nowMinutes >= startHour * 60 &&
                    nowMinutes <= endHour * 60;
                  const nowTopPx =
                    ((nowMinutes - startHour * 60) / 60) * HOUR_HEIGHT_PX;

                  // Include occurrences that belong to this column (or are currently being dragged into this column)
                  const rawDayOccurrences = occurrences.filter((occ) => {
                    if (dragState?.occurrence.id === occ.id) {
                      return dragState.currentDayIndex === dayIndex;
                    }
                    return occ.date === dateKey;
                  });
                  const positionedDayOccurrences =
                    assignOverlapColumns(rawDayOccurrences);

                  return (
                    <div
                      key={dateKey}
                      data-testid={`weekly-day-column-${dateKey}`}
                      style={{ height: `${hoursCount * HOUR_HEIGHT_PX}px` }}
                      className={cn(
                        'relative border-r border-border/70 last:border-r-0',
                        isToday && 'bg-primary/[0.02]',
                        isPast && !isToday && 'bg-background/40',
                      )}
                    >
                      {/* Clickable Hour Cells */}
                      {hours.map((hour) => {
                        const slotTime = `${String(hour).padStart(2, '0')}:00`;
                        return (
                          <button
                            key={hour}
                            type="button"
                            data-testid={`weekly-slot-${dateKey}-${slotTime}`}
                            aria-label={`${t('timetable.page.addSession')} ${dateKey} ${slotTime}`}
                            style={{ height: `${HOUR_HEIGHT_PX}px` }}
                            onClick={() => onSlotClick(dateKey, slotTime)}
                            className="block w-full border-b border-border/60 text-left transition-colors hover:bg-primary/5 focus-visible:bg-primary/10 focus-visible:outline-none"
                          />
                        );
                      })}

                      {/* Current Time Line */}
                      {showNowLine ? (
                        <div
                          style={{ top: `${nowTopPx}px` }}
                          className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
                        >
                          <span className="size-2 -ml-1 rounded-full bg-danger" />
                          <span className="h-[2px] flex-1 bg-danger/80" />
                        </div>
                      ) : null}

                      {/* Day's Scheduled Sessions */}
                      {positionedDayOccurrences.map((occ) => {
                        const isDraggingThis = dragState?.occurrence.id === occ.id;
                        const effectiveStartMin = isDraggingThis
                          ? dragState.currentStartMin
                          : timeToMinutes(occ.startTime);
                        const effectiveEndMin = isDraggingThis
                          ? dragState.currentEndMin
                          : Math.max(
                              effectiveStartMin + 15,
                              timeToMinutes(occ.endTime),
                            );
                        const effectiveDurationMin = Math.max(
                          15,
                          effectiveEndMin - effectiveStartMin,
                        );

                        const topPx =
                          ((effectiveStartMin - startHour * 60) / 60) *
                          HOUR_HEIGHT_PX;
                        const heightPx = Math.max(
                          32,
                          (effectiveDurationMin / 60) * HOUR_HEIGHT_PX,
                        );

                        const colIdx = occ.columnIndex ?? 0;
                        const totalCols = Math.max(1, occ.totalColumns ?? 1);
                        const widthPct = 100 / totalCols;
                        const leftPct = colIdx * widthPct;

                        const colorMeta =
                          SUBJECT_COLORS.find((c) => c.key === occ.colorKey) ??
                          SUBJECT_COLORS[0];

                        const displayStart = minutesToTime(effectiveStartMin);
                        const displayEnd = minutesToTime(effectiveEndMin);

                        return (
                          <div
                            key={occ.id}
                            role="button"
                            tabIndex={0}
                            data-testid={`weekly-session-block-${occ.id}`}
                            aria-label={`${occ.title || occ.subjectName} ${dateKey} ${displayStart} - ${displayEnd}`}
                            style={{
                              top: `${topPx}px`,
                              height: `${heightPx}px`,
                              left: `calc(${leftPct}% + 2px)`,
                              width: `calc(${widthPct}% - 4px)`,
                            }}
                            onPointerDown={(e) =>
                              startWeekPointerDrag(e, occ, dayIndex, 'move')
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onSelectOccurrence(occ);
                              }
                            }}
                            className={cn(
                              'group absolute z-20 flex flex-col justify-between overflow-hidden rounded-lg border p-1.5 text-left shadow-xs cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                              colorMeta.badgeClass,
                              occ.status === 'completed' && 'border-success/60',
                              occ.status === 'skipped' && 'opacity-60 line-through',
                              isPast && !isToday && 'opacity-85',
                              isDraggingThis && 'z-40 ring-2 ring-primary shadow-md',
                            )}
                          >
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="inline-flex items-center gap-1 truncate font-heading text-[11px] font-bold text-foreground">
                                  <OnboardingIcon
                                    iconKey={occ.iconKey}
                                    className="size-3 shrink-0"
                                  />
                                  <span className="truncate">
                                    {occ.title || occ.subjectName}
                                  </span>
                                </span>
                                <span className="flex shrink-0 items-center gap-0.5">
                                  {occ.isRecurring ? (
                                    <Repeat className="size-2.5 text-primary" />
                                  ) : null}
                                  {occ.status === 'completed' ? (
                                    <CheckCircle2 className="size-3 text-success" />
                                  ) : occ.status === 'skipped' ? (
                                    <FastForward className="size-3 text-warning" />
                                  ) : null}
                                </span>
                              </div>

                              <span className="truncate text-[10px] font-medium text-foreground-soft numeric-tabular">
                                {displayStart} – {displayEnd}
                              </span>
                            </div>

                            {/* Bottom Resize Handle */}
                            <div
                              role="separator"
                              aria-label="Resize session duration"
                              data-testid={`weekly-session-resize-${occ.id}`}
                              onPointerDown={(e) =>
                                startWeekPointerDrag(e, occ, dayIndex, 'resize')
                              }
                              className="absolute inset-x-0 bottom-0 flex h-2.5 cursor-ns-resize items-center justify-center bg-background/40 opacity-0 transition-opacity group-hover:opacity-100"
                            >
                              <GripHorizontal
                                aria-hidden="true"
                                className="size-2.5 text-foreground-subtle"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
