import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Play, Plus, Repeat } from 'lucide-react';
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
} from '@/services/timetable/recurrenceEngine';
import type { StudentOnboardingProfile } from '@/types/onboarding';
import type { ExpandedTimetableOccurrence } from '@/types/timetable';

interface DailyCalendarViewProps {
  dateKey: string;
  occurrences: ExpandedTimetableOccurrence[];
  subjects: TimetableSubjectOption[];
  profile: StudentOnboardingProfile;
  showFullDayHours: boolean;
  onCreateAtSlot: (dateKey: string, startTime?: string) => void;
  onSelectOccurrence: (occurrence: ExpandedTimetableOccurrence) => void;
  onMoveOccurrence: (
    occurrence: ExpandedTimetableOccurrence,
    newDate: string,
    newStartTime: string,
    newEndTime: string,
  ) => void;
}

const HOUR_ROW_HEIGHT = 64; // px per hour (15m = 16px)

function snapTo15(minutes: number): number {
  return Math.round(minutes / 15) * 15;
}

function formatDurationLabel(minutes: number): string {
  const safe = Math.max(15, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function DailyCalendarView({
  dateKey,
  occurrences,
  subjects,
  profile,
  showFullDayHours,
  onCreateAtSlot,
  onSelectOccurrence,
  onMoveOccurrence,
}: DailyCalendarViewProps) {
  const { t, language } = useTranslation();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const todayKey = getTodayDateKey();
  const isToday = dateKey === todayKey;

  const dayOccurrences = occurrences.filter((occ) => occ.date === dateKey);
  const positionedOccurrences = assignOverlapColumns(dayOccurrences);
  const fixedCommitments = getFixedCommitmentsForDate(profile, dateKey);

  const { startHour, endHour } = computeVisibleHourRange(
    profile,
    dayOccurrences,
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

  // Drag / Resize interaction state
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<{
    occurrence: ExpandedTimetableOccurrence;
    mode: 'move' | 'resize';
    initialY: number;
    initialStartMin: number;
    initialEndMin: number;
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
        (dragState.previewStartMin !== dragState.initialStartMin ||
          dragState.previewEndMin !== dragState.initialEndMin)
      ) {
        onMoveOccurrence(
          dragState.occurrence,
          dateKey,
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
  }, [dragState, dateKey, startHour, endHour, onMoveOccurrence]);

  const dateLabel = formatDateHeading(dateKey, locale);

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-xs sm:p-4 dark:bg-[#111A2D]/95"
      data-testid="daily-calendar-view"
    >
      {/* Friendly Study Timeline Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
            {isToday
              ? t('timetable.calendar.timelineHeading')
              : t('timetable.calendar.selectedDayTimelineHeading', { date: dateLabel })}
          </h2>
          <p className="text-xs text-foreground-muted">{dateLabel}</p>
        </div>

        <button
          type="button"
          onClick={() => onCreateAtSlot(dateKey)}
          data-testid="timetable-day-add-session-button"
          aria-label={t('timetable.page.addSession')}
          className="inline-flex flex-col items-center justify-center gap-0.5 rounded-xl border border-indigo-500/40 bg-indigo-600 px-3.5 py-1.5 text-white shadow-xs transition-all hover:bg-indigo-500 active:scale-[0.98] dark:border-indigo-400/40 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold leading-tight">
            <Plus className="size-3.5 stroke-[2.5]" />
            <span>{t('timetable.page.addSession')}</span>
          </span>
          <span className="text-[11px] font-medium leading-tight text-indigo-100">
            {t('timetable.calendar.sessionsScheduledCount', {
              count: String(dayOccurrences.length),
            })}
          </span>
        </button>
      </div>

      {/* Friendly Empty State when no sessions exist on this day */}
      {dayOccurrences.length === 0 && (
        <FreeDayEmptyState
          testId="daily-empty-state"
          onAddSession={() => onCreateAtSlot(dateKey, '09:00')}
        />
      )}

      {/* Interactive Timeline Container */}
      <div className="relative overflow-x-auto rounded-xl border border-border/60 bg-background/50 dark:bg-[#0B1222]/60">
        <div
          ref={gridRef}
          className="relative min-w-[280px] select-none"
          style={{ height: `${totalHeight}px` }}
        >
          {/* Hour grid lines & click-to-schedule slots */}
          {hours.map((hour) => {
            const topPx = (hour - startHour) * HOUR_ROW_HEIGHT;
            const slotStart = minutesToTime(hour * 60);
            return (
              <div
                key={hour}
                style={{ top: `${topPx}px`, height: `${HOUR_ROW_HEIGHT}px` }}
                className="group absolute inset-x-0 flex border-b border-border/45"
              >
                <div className="w-14 shrink-0 border-r border-border/45 pr-2 pt-1.5 text-right font-mono text-[11px] font-medium text-foreground-muted sm:w-16">
                  {slotStart}
                </div>
                <button
                  type="button"
                  onClick={() => onCreateAtSlot(dateKey, slotStart)}
                  data-testid={`daily-hour-slot-${hour}`}
                  aria-label={`${t('timetable.page.addSession')} ${slotStart}`}
                  className="relative flex-1 text-left transition-colors hover:bg-primary/[0.04] focus-visible:bg-primary/[0.06] focus-visible:outline-none"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 border-b border-dashed border-border/25" />
                </button>
              </div>
            );
          })}

          {/* Fixed Commitments (non-editable shaded overlays) */}
          {fixedCommitments.map((comm) => {
            const sMin = Math.max(startHour * 60, timeToMinutes(comm.startTime));
            const eMin = Math.min(endHour * 60, timeToMinutes(comm.endTime));
            if (eMin <= sMin) return null;
            const topPx = ((sMin - startHour * 60) / 60) * HOUR_ROW_HEIGHT;
            const heightPx = Math.max(22, ((eMin - sMin) / 60) * HOUR_ROW_HEIGHT);

            return (
              <div
                key={comm.id}
                style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                className="pointer-events-none absolute left-14 right-2 z-10 flex items-center justify-between rounded-xl border border-dashed border-foreground-muted/35 bg-muted/65 px-3 py-1 text-xs text-foreground-muted sm:left-16"
                data-testid={`daily-commitment-${comm.id}`}
              >
                <span className="truncate font-medium">{comm.title}</span>
                <span className="font-mono text-[10px]">
                  {comm.startTime} – {comm.endTime}
                </span>
              </div>
            );
          })}

          {/* Current time indicator line */}
          {isToday && nowMinutes >= startHour * 60 && nowMinutes <= endHour * 60 && (
            <div
              style={{
                top: `${((nowMinutes - startHour * 60) / 60) * HOUR_ROW_HEIGHT}px`,
              }}
              className="pointer-events-none absolute left-12 right-0 z-30 flex items-center sm:left-14"
              data-testid="daily-current-time-line"
            >
              <span className="size-2.5 rounded-full bg-rose-500 shadow-xs" />
              <div className="h-[2px] flex-1 bg-rose-500/80" />
            </div>
          )}

          {/* Study Session Cards */}
          {positionedOccurrences.map((occ) => {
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
              38,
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
                  left: `calc(3.75rem + (100% - 4.25rem) * ${leftPercent / 100})`,
                  width: `calc((100% - 4.25rem) * ${widthPercent / 100} - 4px)`,
                }}
                onMouseDown={(e) => {
                  if (e.button !== 0) return;
                  setDragState({
                    occurrence: occ,
                    mode: 'move',
                    initialY: e.clientY,
                    initialStartMin: startMin,
                    initialEndMin: endMin,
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
                data-testid={`daily-occurrence-${occ.id}`}
                className={cn(
                  'group/block absolute z-20 flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-l-4 px-3 py-1.5 shadow-xs transition-shadow hover:shadow-md',
                  visual.cardClass,
                  visual.timelineAccentBorder,
                  occ.status === 'completed' && 'opacity-85',
                  occ.status === 'skipped' && 'opacity-50 line-through',
                  isDragging && 'z-40 opacity-90 shadow-lg ring-2 ring-primary',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex size-6 shrink-0 items-center justify-center rounded-lg',
                        visual.iconBadgeClass,
                      )}
                    >
                      <OnboardingIcon iconKey={visual.iconKey} className="size-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {occ.status === 'completed' && (
                          <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {occ.status === 'in_progress' && (
                          <Play className="size-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                        )}
                        <p className="truncate text-xs font-bold leading-tight sm:text-sm">
                          {occ.title || occ.subjectName}
                        </p>
                      </div>
                      {heightPx >= 52 && (
                        <p className="truncate text-[11px] font-medium opacity-80">
                          {subject?.name ?? occ.subjectName}
                          {occ.topicTitle ? ` • ${occ.topicTitle}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {occ.isRecurring && (
                      <Repeat
                        className="size-3 shrink-0 opacity-75"
                        aria-label={t('timetable.calendar.recurringBadge')}
                      />
                    )}
                    <span className="inline-flex items-center gap-1 rounded-md bg-background/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-xs dark:bg-black/30">
                      <Clock className="size-2.5" />
                      {isDragging ? minutesToTime(startMin) : occ.startTime} –{' '}
                      {isDragging ? minutesToTime(endMin) : occ.endTime} (
                      {formatDurationLabel(durationMins)})
                    </span>
                  </div>
                </div>

                {heightPx >= 68 && (
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full border px-2 py-0.5 font-semibold',
                        visual.pillClass,
                      )}
                    >
                      {t(`timetable.status.${occ.status}`)}
                    </span>
                    {(occ.breakMinutes ?? 0) > 0 && (
                      <span className="opacity-75">
                        {t('timetable.calendar.breakLabel', {
                          minutes: String(occ.breakMinutes ?? 0),
                        })}
                      </span>
                    )}
                  </div>
                )}

                {/* Bottom resize handle (subtle, no instruction text) */}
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
                      previewStartMin: startMin,
                      previewEndMin: endMin,
                      hasMoved: false,
                    });
                  }}
                  className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize bg-transparent hover:bg-foreground/15"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
