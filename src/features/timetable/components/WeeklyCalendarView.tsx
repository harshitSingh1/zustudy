import { useEffect, useState } from 'react';
import { CheckCircle2, Play, Repeat } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { FreeDayEmptyState } from '@/features/timetable/components/FreeDayEmptyState';
import {
  resolveSubjectVisualTheme,
  type TimetableSubjectOption,
} from '@/features/timetable/components/TimetableSubjectGrid';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  assignOverlapColumns,
  computeVisibleHourRange,
  getFixedCommitmentsForDate,
  minutesToTime,
  timeToMinutes,
} from '@/services/timetable/conflictDetector';
import {
  formatDateHeading,
  getTodayDateKey,
  getWeekDaysMondayFirst,
  parseDateKeyToLocal,
} from '@/services/timetable/recurrenceEngine';
import type { StudentOnboardingProfile } from '@/types/onboarding';
import type { ExpandedTimetableOccurrence } from '@/types/timetable';

interface WeeklyCalendarViewProps {
  selectedDate: string;
  occurrences: ExpandedTimetableOccurrence[];
  subjects: TimetableSubjectOption[];
  profile: StudentOnboardingProfile;
  showFullDayHours: boolean;
  onSelectDate: (dateKey: string) => void;
  onCreateAtSlot: (dateKey: string, startTime: string) => void;
  onSelectOccurrence: (occurrence: ExpandedTimetableOccurrence) => void;
  onMoveOccurrence: (
    occurrence: ExpandedTimetableOccurrence,
    newDate: string,
    newStartTime: string,
    newEndTime: string,
  ) => void;
}

const HOUR_ROW_HEIGHT = 56; // px per hour

const WEEKDAY_SHORT_KEYS = [
  'timetable.weekday.sun',
  'timetable.weekday.mon',
  'timetable.weekday.tue',
  'timetable.weekday.wed',
  'timetable.weekday.thu',
  'timetable.weekday.fri',
  'timetable.weekday.sat',
] as const;

function snapTo15(minutes: number): number {
  return Math.round(minutes / 15) * 15;
}

function formatDurationBadge(minutes: number): string {
  const safe = Math.max(15, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function WeeklyCalendarView({
  selectedDate,
  occurrences,
  subjects,
  profile,
  showFullDayHours,
  onSelectDate,
  onCreateAtSlot,
  onSelectOccurrence,
  onMoveOccurrence,
}: WeeklyCalendarViewProps) {
  const { t, language } = useTranslation();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const todayKey = getTodayDateKey();
  const weekDays = getWeekDaysMondayFirst(selectedDate);
  const isSelectedToday = selectedDate === todayKey;

  const { startHour, endHour } = computeVisibleHourRange(
    profile,
    occurrences,
    showFullDayHours,
  );
  const hours = Array.from(
    { length: Math.max(1, endHour - startHour) },
    (_, i) => startHour + i,
  );
  const totalHeight = hours.length * HOUR_ROW_HEIGHT;

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  // Live current time indicator
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Drag / Resize state
  const [dragState, setDragState] = useState<{
    occurrence: ExpandedTimetableOccurrence;
    mode: 'move' | 'resize';
    initialY: number;
    initialStartMin: number;
    initialEndMin: number;
    previewDate: string;
    previewStartMin: number;
    previewEndMin: number;
    hasMoved: boolean;
  } | null>(null);

  useEffect(() => {
    if (!dragState) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaPx = e.clientY - dragState.initialY;
      const deltaMinutes = snapTo15((deltaPx / HOUR_ROW_HEIGHT) * 60);
      if (Math.abs(deltaPx) > 4) {
        setDragState((prev) => {
          if (!prev) return null;
          if (prev.mode === 'move') {
            const duration = prev.initialEndMin - prev.initialStartMin;
            const nextStart = Math.max(
              startHour * 60,
              Math.min(endHour * 60 - duration, prev.initialStartMin + deltaMinutes),
            );
            return {
              ...prev,
              previewStartMin: nextStart,
              previewEndMin: nextStart + duration,
              hasMoved: true,
            };
          } else {
            const nextEnd = Math.max(
              prev.initialStartMin + 15,
              Math.min(endHour * 60, prev.initialEndMin + deltaMinutes),
            );
            return {
              ...prev,
              previewEndMin: nextEnd,
              hasMoved: true,
            };
          }
        });
      }
    };

    const handleMouseUp = () => {
      if (
        dragState.hasMoved &&
        (dragState.previewDate !== dragState.occurrence.date ||
          dragState.previewStartMin !== dragState.initialStartMin ||
          dragState.previewEndMin !== dragState.initialEndMin)
      ) {
        onMoveOccurrence(
          dragState.occurrence,
          dragState.previewDate,
          minutesToTime(dragState.previewStartMin),
          minutesToTime(dragState.previewEndMin),
        );
      }
      setDragState(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, startHour, endHour, onMoveOccurrence]);

  const selectedDayOccurrences = occurrences.filter(
    (occ) => occ.date === selectedDate && occ.status !== 'skipped',
  );
  const selectedDateLabel = formatDateHeading(selectedDate, locale);

  return (
    <div
      className="flex flex-col gap-3.5 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-xs sm:p-4 dark:bg-[#111A2D]/95"
      data-testid="weekly-calendar-view"
    >
      {/* Today's / Selected Day's Study Timeline Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
            {isSelectedToday
              ? t('timetable.calendar.timelineHeading')
              : t('timetable.calendar.selectedDayTimelineHeading', {
                  date: selectedDateLabel,
                })}
          </h2>
          <p className="text-xs text-foreground-muted">{selectedDateLabel}</p>
        </div>

        <Badge variant="outline" className="rounded-full px-2.5 py-0.5 text-xs font-semibold">
          {selectedDayOccurrences.length > 0
            ? t('timetable.calendar.sessionsScheduledCount', {
                count: String(selectedDayOccurrences.length),
              })
            : t('timetable.calendar.freeDayBadge')}
        </Badge>
      </div>

      {/* Friendly Empty State when the selected day has no scheduled sessions */}
      {selectedDayOccurrences.length === 0 && (
        <FreeDayEmptyState
          testId="daily-empty-state"
          onAddSession={() => onCreateAtSlot(selectedDate, '09:00')}
        />
      )}

      {/* Interactive Weekly Schedule Grid */}
      <div className="overflow-x-auto rounded-xl border border-border/60 bg-background/50 dark:bg-[#0B1222]/60">
        <div className="min-w-[680px] select-none">
          {/* Sticky 7-Day Column Header Row */}
          <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] border-b border-border/70 bg-muted/25 dark:bg-[#151F36]/70">
            <div className="border-r border-border/50 p-2 text-center font-mono text-[10px] text-foreground-muted">
              IST
            </div>
            {weekDays.map((dateKey) => {
              const d = parseDateKeyToLocal(dateKey);
              const dayShort = t(WEEKDAY_SHORT_KEYS[d.getDay()]);
              const dayNum = d.getDate();
              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDate;
              const dayTotalMin = occurrences
                .filter((o) => o.date === dateKey && o.status !== 'skipped')
                .reduce((acc, o) => acc + o.plannedMinutes, 0);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => onSelectDate(dateKey)}
                  data-testid={`weekly-day-header-${dateKey}`}
                  className={cn(
                    'flex flex-col items-center justify-center border-r border-border/50 px-1.5 py-2 text-center transition-colors last:border-r-0 hover:bg-muted/50',
                    isSelected && 'bg-primary/[0.08] dark:bg-primary/[0.15]',
                  )}
                >
                  <span
                    className={cn(
                      'text-[10px] font-semibold uppercase tracking-wider',
                      isToday || isSelected ? 'text-primary' : 'text-foreground-muted',
                    )}
                  >
                    {dayShort}
                  </span>
                  <span
                    className={cn(
                      'mt-0.5 inline-flex size-6 items-center justify-center rounded-full text-xs font-bold',
                      isToday
                        ? 'bg-primary text-primary-foreground'
                        : isSelected
                          ? 'bg-primary/15 text-primary ring-1 ring-primary/40'
                          : 'text-foreground',
                    )}
                  >
                    {dayNum}
                  </span>
                  {dayTotalMin > 0 && (
                    <span className="mt-0.5 text-[10px] font-medium text-foreground-muted">
                      {formatDurationBadge(dayTotalMin)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Scrollable Time Grid Body */}
          <div
            className="relative grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]"
            style={{ height: `${totalHeight}px` }}
          >
            {/* Left Time Axis */}
            <div className="relative border-r border-border/50 bg-muted/10">
              {hours.map((hour) => {
                const topPx = (hour - startHour) * HOUR_ROW_HEIGHT;
                return (
                  <div
                    key={hour}
                    style={{ top: `${topPx}px`, height: `${HOUR_ROW_HEIGHT}px` }}
                    className="absolute inset-x-0 border-b border-border/40 pr-1.5 pt-1 text-right font-mono text-[10px] text-foreground-muted"
                  >
                    {minutesToTime(hour * 60)}
                  </div>
                );
              })}
            </div>

            {/* 7 Day Columns */}
            {weekDays.map((dateKey) => {
              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDate;
              const dayOccurrences = occurrences.filter((o) => o.date === dateKey);
              const positioned = assignOverlapColumns(dayOccurrences);
              const fixedCommitments = getFixedCommitmentsForDate(profile, dateKey);

              return (
                <div
                  key={dateKey}
                  onMouseEnter={() => {
                    if (dragState && dragState.mode === 'move') {
                      setDragState((prev) =>
                        prev ? { ...prev, previewDate: dateKey, hasMoved: true } : null,
                      );
                    }
                  }}
                  className={cn(
                    'relative border-r border-border/50 last:border-r-0',
                    isSelected && 'bg-primary/[0.03] dark:bg-primary/[0.06]',
                    isToday && 'bg-primary/[0.02]',
                  )}
                  data-testid={`weekly-column-${dateKey}`}
                >
                  {/* Hour clickable slots */}
                  {hours.map((hour) => {
                    const topPx = (hour - startHour) * HOUR_ROW_HEIGHT;
                    const slotStart = minutesToTime(hour * 60);
                    return (
                      <button
                        key={hour}
                        type="button"
                        onClick={() => onCreateAtSlot(dateKey, slotStart)}
                        style={{ top: `${topPx}px`, height: `${HOUR_ROW_HEIGHT}px` }}
                        data-testid={`weekly-slot-${dateKey}-${hour}`}
                        aria-label={`${t('timetable.page.addSession')} ${dateKey} ${slotStart}`}
                        className="absolute inset-x-0 w-full border-b border-border/40 text-left transition-colors hover:bg-primary/[0.05] focus-visible:bg-primary/[0.08] focus-visible:outline-none"
                      />
                    );
                  })}

                  {/* Fixed Commitments */}
                  {fixedCommitments.map((comm) => {
                    const sMin = Math.max(startHour * 60, timeToMinutes(comm.startTime));
                    const eMin = Math.min(endHour * 60, timeToMinutes(comm.endTime));
                    if (eMin <= sMin) return null;
                    const topPx = ((sMin - startHour * 60) / 60) * HOUR_ROW_HEIGHT;
                    const heightPx = Math.max(18, ((eMin - sMin) / 60) * HOUR_ROW_HEIGHT);

                    return (
                      <div
                        key={comm.id}
                        style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                        className="pointer-events-none absolute inset-x-0.5 z-10 overflow-hidden rounded-lg border border-dashed border-foreground-muted/35 bg-muted/60 px-1.5 py-0.5 text-[10px] text-foreground-muted"
                      >
                        <p className="truncate font-medium">{comm.title}</p>
                      </div>
                    );
                  })}

                  {/* Current Time Line */}
                  {isToday && nowMinutes >= startHour * 60 && nowMinutes <= endHour * 60 && (
                    <div
                      style={{
                        top: `${((nowMinutes - startHour * 60) / 60) * HOUR_ROW_HEIGHT}px`,
                      }}
                      className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
                    >
                      <span className="-ml-1 size-2 rounded-full bg-rose-500" />
                      <div className="h-[1.5px] flex-1 bg-rose-500" />
                    </div>
                  )}

                  {/* Scheduled Study Sessions */}
                  {positioned.map((occ) => {
                    const isDragging = dragState?.occurrence.id === occ.id;
                    const startMin = isDragging
                      ? dragState.previewStartMin
                      : timeToMinutes(occ.startTime);
                    const endMin = isDragging
                      ? dragState.previewEndMin
                      : Math.max(startMin + 15, timeToMinutes(occ.endTime));

                    const clampedStart = Math.max(startHour * 60, startMin);
                    const clampedEnd = Math.min(endHour * 60, endMin);
                    if (clampedEnd <= clampedStart) return null;

                    const topPx = ((clampedStart - startHour * 60) / 60) * HOUR_ROW_HEIGHT;
                    const heightPx = Math.max(
                      32,
                      ((clampedEnd - clampedStart) / 60) * HOUR_ROW_HEIGHT - 2,
                    );

                    const subject = subjectMap.get(occ.subjectId);
                    const visual = resolveSubjectVisualTheme(
                      subject
                        ? {
                            name: subject.name,
                            colorKey: occ.colorKey || subject.colorKey,
                            iconKey: subject.iconKey,
                          }
                        : { name: occ.title, colorKey: occ.colorKey },
                      occ.colorKey,
                    );
                    const widthPercent = 100 / Math.max(1, occ.totalColumns ?? 1);
                    const leftPercent = (occ.columnIndex ?? 0) * widthPercent;
                    const durationMins = endMin - startMin;

                    return (
                      <div
                        key={occ.id}
                        style={{
                          top: `${topPx}px`,
                          height: `${heightPx}px`,
                          left: `calc(${leftPercent}% + 2px)`,
                          width: `calc(${widthPercent}% - 4px)`,
                        }}
                        onMouseDown={(e) => {
                          if (e.button !== 0) return;
                          setDragState({
                            occurrence: occ,
                            mode: 'move',
                            initialY: e.clientY,
                            initialStartMin: startMin,
                            initialEndMin: endMin,
                            previewDate: occ.date,
                            previewStartMin: startMin,
                            previewEndMin: endMin,
                            hasMoved: false,
                          });
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!dragState?.hasMoved) {
                            onSelectOccurrence(occ);
                          }
                        }}
                        data-testid={`weekly-occurrence-${occ.id}`}
                        className={cn(
                          'group/block absolute z-20 flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-l-4 px-2 py-1 text-[11px] shadow-2xs transition-shadow hover:shadow-md',
                          visual.cardClass,
                          visual.timelineAccentBorder,
                          occ.status === 'completed' && 'opacity-85',
                          occ.status === 'skipped' && 'opacity-50 line-through',
                          isDragging && 'z-40 opacity-90 shadow-lg ring-2 ring-primary',
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-mono text-[10px] font-semibold opacity-80">
                              {isDragging ? minutesToTime(startMin) : occ.startTime} (
                              {formatDurationBadge(durationMins)})
                            </span>
                            <div className="flex shrink-0 items-center gap-0.5">
                              {occ.status === 'completed' && (
                                <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />
                              )}
                              {occ.status === 'in_progress' && (
                                <Play className="size-3 text-sky-600 dark:text-sky-400" />
                              )}
                              {occ.isRecurring && (
                                <Repeat className="size-2.5 opacity-75" />
                              )}
                            </div>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1">
                            <OnboardingIcon
                              iconKey={visual.iconKey}
                              className="size-3 shrink-0 opacity-85"
                            />
                            <p className="truncate font-bold leading-tight">
                              {occ.title || occ.subjectName}
                            </p>
                          </div>
                          {heightPx >= 48 && subject && (
                            <p className="truncate text-[10px] font-medium opacity-75">
                              {subject.name} • {t(`timetable.status.${occ.status}`)}
                            </p>
                          )}
                        </div>

                        {/* Subtle bottom resize handle */}
                        <div
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            if (e.button !== 0) return;
                            setDragState({
                              occurrence: occ,
                              mode: 'resize',
                              initialY: e.clientY,
                              initialStartMin: startMin,
                              initialEndMin: endMin,
                              previewDate: occ.date,
                              previewStartMin: startMin,
                              previewEndMin: endMin,
                              hasMoved: false,
                            });
                          }}
                          className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize bg-transparent hover:bg-foreground/15"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
