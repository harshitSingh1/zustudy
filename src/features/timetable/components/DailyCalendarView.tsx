import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  FastForward,
  GripHorizontal,
  Lock,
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
  getActiveCommitmentsForDate,
} from '@/services/timetable/conflictDetector';
import {
  calculateDurationMinutes,
  getIsoDayOfWeek,
  minutesToTime,
  snapMinutesToIncrement,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  StudentOnboardingProfile,
} from '@/types/domain';

const HOUR_HEIGHT_PX = 64; // 64px per hour => 16px per 15-minute slot

interface DragPreviewState {
  occurrence: ExpandedTimetableOccurrence;
  mode: 'move' | 'resize';
  initialClientY: number;
  initialStartMin: number;
  initialEndMin: number;
  currentStartMin: number;
  currentEndMin: number;
  hasMoved: boolean;
}

interface DailyCalendarViewProps {
  selectedDate: string; // YYYY-MM-DD
  occurrences: ExpandedTimetableOccurrence[];
  profile: StudentOnboardingProfile;
  showFullDayHours: boolean;
  hasSubjectFilter: boolean;
  onClearSubjectFilter: () => void;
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

export function DailyCalendarView({
  selectedDate,
  occurrences,
  profile,
  showFullDayHours,
  hasSubjectFilter,
  onClearSubjectFilter,
  onSlotClick,
  onSelectOccurrence,
  onMoveOrResizeOccurrence,
}: DailyCalendarViewProps) {
  const { t } = useTranslation();
  const [dragState, setDragState] = useState<DragPreviewState | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  const dragRef = useRef<DragPreviewState | null>(null);
  dragRef.current = dragState;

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

      const deltaY = e.clientY - current.initialClientY;
      const movedEnough = current.hasMoved || Math.abs(deltaY) >= 5;
      const rawDeltaMinutes = (deltaY / HOUR_HEIGHT_PX) * 60;
      const snappedDelta = snapMinutesToIncrement(rawDeltaMinutes, 15);

      if (current.mode === 'move') {
        const duration = current.initialEndMin - current.initialStartMin;
        const nextStart = Math.max(
          0,
          Math.min(24 * 60 - duration, current.initialStartMin + snappedDelta),
        );
        const nextEnd = Math.min(23 * 60 + 59, nextStart + duration);
        setDragState({
          ...current,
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

      if (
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
          date: finalDrag.occurrence.date,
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
  }, [dragState, onMoveOrResizeOccurrence, onSelectOccurrence]);

  const { startHour, endHour } = computeVisibleHourRange(
    profile,
    occurrences,
    showFullDayHours,
  );
  const hoursCount = Math.max(1, endHour - startHour);
  const hours = Array.from({ length: hoursCount }, (_, idx) => startHour + idx);

  const positionedOccurrences = assignOverlapColumns(occurrences);
  const activeCommitments = getActiveCommitmentsForDate(selectedDate, profile);
  const isoDay = getIsoDayOfWeek(selectedDate);
  const isAvailableStudyDay =
    (profile.availability?.availableDays ?? []).length === 0 ||
    profile.availability.availableDays.includes(isoDay);

  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const isToday = selectedDate === todayKey;
  const showCurrentTimeIndicator =
    isToday && nowMinutes >= startHour * 60 && nowMinutes <= endHour * 60;
  const currentTimeTopPx = ((nowMinutes - startHour * 60) / 60) * HOUR_HEIGHT_PX;

  function startPointerInteraction(
    e: React.PointerEvent,
    occurrence: ExpandedTimetableOccurrence,
    mode: 'move' | 'resize',
  ) {
    e.stopPropagation();
    const startMin = timeToMinutes(occurrence.startTime);
    const endMin = Math.max(startMin + 15, timeToMinutes(occurrence.endTime));
    setDragState({
      occurrence,
      mode,
      initialClientY: e.clientY,
      initialStartMin: startMin,
      initialEndMin: endMin,
      currentStartMin: startMin,
      currentEndMin: endMin,
      hasMoved: false,
    });
  }

  return (
    <div className="flex flex-col gap-4" data-testid="timetable-daily-view">
      {/* Empty State Banner when no sessions are scheduled */}
      {occurrences.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="size-6" />}
          title={
            hasSubjectFilter
              ? t('timetable.empty.filteredTitle')
              : t('timetable.empty.dayTitle')
          }
          description={
            hasSubjectFilter
              ? t('timetable.empty.filteredDescription')
              : t('timetable.empty.dayDescription')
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

      {/* Daily Timeline Grid Card */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 text-xs text-foreground-subtle">
            <div className="flex flex-wrap items-center gap-2">
              <span>{t('timetable.grid.clickSlotPrompt')}</span>
              {!isAvailableStudyDay ? (
                <Badge variant="warning">
                  {t('timetable.grid.unavailableDayBadge')}
                </Badge>
              ) : null}
            </div>
            <span className="hidden sm:inline">{t('timetable.grid.dragHint')}</span>
          </div>

          <div className="relative flex select-none overflow-x-auto">
            {/* Left Hour Axis */}
            <div className="flex w-16 shrink-0 flex-col border-r border-border pr-2">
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

            {/* Right Interactive Timeline Canvas */}
            <div
              className="relative flex-1 min-w-[260px]"
              style={{ height: `${hoursCount * HOUR_HEIGHT_PX}px` }}
            >
              {/* Clickable Hour & Half-Hour Slots */}
              {hours.map((hour) => {
                const topSlotTime = `${String(hour).padStart(2, '0')}:00`;
                const bottomSlotTime = `${String(hour).padStart(2, '0')}:30`;

                return (
                  <div
                    key={hour}
                    style={{ height: `${HOUR_HEIGHT_PX}px` }}
                    className="flex flex-col border-b border-border/70"
                  >
                    <button
                      type="button"
                      data-testid={`daily-slot-${topSlotTime}`}
                      aria-label={`${t('timetable.page.addSession')} ${topSlotTime}`}
                      onClick={() => onSlotClick(selectedDate, topSlotTime)}
                      className="h-1/2 w-full border-b border-dashed border-border/40 text-left transition-colors hover:bg-primary/5 focus-visible:bg-primary/10 focus-visible:outline-none"
                    />
                    <button
                      type="button"
                      data-testid={`daily-slot-${bottomSlotTime}`}
                      aria-label={`${t('timetable.page.addSession')} ${bottomSlotTime}`}
                      onClick={() => onSlotClick(selectedDate, bottomSlotTime)}
                      className="h-1/2 w-full text-left transition-colors hover:bg-primary/5 focus-visible:bg-primary/10 focus-visible:outline-none"
                    />
                  </div>
                );
              })}

              {/* Fixed Commitments / Coaching Blocks from Onboarding */}
              {activeCommitments.map((commitment) => {
                const commStart = timeToMinutes(commitment.startTime);
                const commEnd = timeToMinutes(commitment.endTime);
                if (commEnd <= commStart) return null;

                const clampedStart = Math.max(startHour * 60, commStart);
                const clampedEnd = Math.min(endHour * 60, commEnd);
                if (clampedEnd <= clampedStart) return null;

                const topPx = ((clampedStart - startHour * 60) / 60) * HOUR_HEIGHT_PX;
                const heightPx = Math.max(
                  24,
                  ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT_PX,
                );

                return (
                  <div
                    key={commitment.id}
                    data-testid={`daily-commitment-${commitment.id}`}
                    style={{
                      top: `${topPx}px`,
                      height: `${heightPx}px`,
                    }}
                    className="pointer-events-none absolute inset-x-1 z-10 flex items-center justify-between rounded-lg border border-dashed border-border-strong bg-surface/80 px-3 py-1 text-xs text-foreground-subtle"
                  >
                    <span className="flex items-center gap-1.5 font-medium truncate">
                      <Lock aria-hidden="true" className="size-3 shrink-0" />
                      <span className="truncate">{commitment.title}</span>
                    </span>
                    <span className="shrink-0 numeric-tabular text-[11px]">
                      {commitment.startTime} – {commitment.endTime}
                    </span>
                  </div>
                );
              })}

              {/* Current Time Indicator */}
              {showCurrentTimeIndicator ? (
                <div
                  data-testid="daily-current-time-indicator"
                  style={{ top: `${currentTimeTopPx}px` }}
                  className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
                >
                  <span className="size-2.5 -ml-1.5 rounded-full bg-danger shadow-xs" />
                  <span className="h-[2px] flex-1 bg-danger/80" />
                </div>
              ) : null}

              {/* Scheduled Study Sessions (Side-by-Side when overlapping) */}
              {positionedOccurrences.map((occ) => {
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
                  ((effectiveStartMin - startHour * 60) / 60) * HOUR_HEIGHT_PX;
                const heightPx = Math.max(
                  36,
                  (effectiveDurationMin / 60) * HOUR_HEIGHT_PX,
                );

                const colIndex = occ.columnIndex ?? 0;
                const totalCols = Math.max(1, occ.totalColumns ?? 1);
                const widthPercent = 100 / totalCols;
                const leftPercent = colIndex * widthPercent;

                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === occ.colorKey) ??
                  SUBJECT_COLORS[0];

                const displayStartTime = minutesToTime(effectiveStartMin);
                const displayEndTime = minutesToTime(effectiveEndMin);
                const displayDuration = formatDuration(effectiveDurationMin * 60_000);

                return (
                  <div
                    key={occ.id}
                    role="button"
                    tabIndex={0}
                    data-testid={`daily-session-block-${occ.id}`}
                    aria-label={`${occ.title || occ.subjectName} ${displayStartTime} - ${displayEndTime}`}
                    style={{
                      top: `${topPx}px`,
                      height: `${heightPx}px`,
                      left: `calc(${leftPercent}% + 4px)`,
                      width: `calc(${widthPercent}% - 8px)`,
                    }}
                    onPointerDown={(e) => startPointerInteraction(e, occ, 'move')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectOccurrence(occ);
                      }
                    }}
                    className={cn(
                      'group absolute z-20 flex flex-col justify-between overflow-hidden rounded-xl border p-2.5 text-left shadow-sm transition-shadow cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      colorMeta.badgeClass,
                      occ.status === 'completed' && 'border-success/60',
                      occ.status === 'skipped' && 'opacity-60 line-through',
                      isDraggingThis && 'z-40 ring-2 ring-primary shadow-md',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            'flex size-6 shrink-0 items-center justify-center rounded-lg border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon iconKey={occ.iconKey} className="size-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-heading text-xs font-bold text-foreground sm:text-sm">
                              {occ.title || occ.subjectName}
                            </span>
                            {occ.isRecurring ? (
                              <Repeat
                                aria-label={t('timetable.recurrence.badge')}
                                className="size-3 shrink-0 text-primary"
                              />
                            ) : null}
                          </div>
                          {occ.topicTitle && heightPx >= 56 ? (
                            <p className="truncate text-[11px] text-foreground-soft">
                              {occ.subjectName} · {occ.topicTitle}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {occ.status === 'completed' ? (
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-3.5 text-success"
                          />
                        ) : occ.status === 'skipped' ? (
                          <FastForward
                            aria-hidden="true"
                            className="size-3.5 text-warning"
                          />
                        ) : null}
                        <span className="rounded-md bg-background/80 px-1.5 py-0.5 text-[11px] font-semibold text-foreground numeric-tabular">
                          <Clock aria-hidden="true" className="mr-1 inline size-3 text-primary" />
                          {displayStartTime} – {displayEndTime} ({displayDuration})
                        </span>
                      </div>
                    </div>

                    {/* Bottom Resize Handle */}
                    <div
                      role="separator"
                      aria-label="Resize session duration"
                      data-testid={`daily-session-resize-${occ.id}`}
                      onPointerDown={(e) => startPointerInteraction(e, occ, 'resize')}
                      className="absolute inset-x-0 bottom-0 flex h-3 cursor-ns-resize items-center justify-center bg-background/40 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <GripHorizontal aria-hidden="true" className="size-3 text-foreground-subtle" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
