import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Flame,
  Target,
} from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  getTodayDateKey,
  parseDateKeyToLocal,
} from '@/services/timetable/recurrenceEngine';
import type { TwelveMonthActivitySummary } from '@/services/analytics/studyTimeAggregator';
import { resolveAuthoritativeStudyTargets } from '@/services/student/canonicalStudentService';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import type { TimetableSubjectOption } from '@/features/timetable/components/TimetableSubjectGrid';
import type { StudentOnboardingProfile } from '@/types/onboarding';
import type { ExpandedTimetableOccurrence } from '@/types/timetable';

interface TimetableSummaryBarProps {
  occurrences: ExpandedTimetableOccurrence[];
  subjects: TimetableSubjectOption[];
  profile: StudentOnboardingProfile;
  selectedDate?: string;
  twelveMonthSummary?: TwelveMonthActivitySummary | null;
  onAddSession?: () => void;
}

function formatMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const rem = safe % 60;
  if (hours === 0) return `${rem}m`;
  if (rem === 0) return `${hours}h`;
  return `${hours}h ${rem}m`;
}

export function TimetableSummaryBar({
  occurrences,
  subjects,
  profile,
  selectedDate,
  twelveMonthSummary,
  onAddSession,
}: TimetableSummaryBarProps) {
  const { t, language } = useTranslation();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const todayKey = getTodayDateKey();
  const targetDateKey = selectedDate || todayKey;
  const isSelectedToday = targetDateKey === todayKey;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateScrollButtons();
    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    window.addEventListener('resize', updateScrollButtons);
    return () => {
      el.removeEventListener('scroll', updateScrollButtons);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [updateScrollButtons, occurrences, subjects, twelveMonthSummary]);

  const handleScroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollAmount = Math.max(320, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  const selectedDateLabel = (() => {
    const parsed = parseDateKeyToLocal(targetDateKey);
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  })();

  const activeForSelectedDate = occurrences.filter(
    (occ) => occ.date === targetDateKey && occ.status !== 'skipped',
  );

  const totalPlannedMinutes = activeForSelectedDate.reduce(
    (sum, occ) => sum + occ.plannedMinutes,
    0,
  );
  const completedCount = activeForSelectedDate.filter(
    (occ) => occ.status === 'completed',
  ).length;
  const totalSessionsCount = activeForSelectedDate.length;

  const plannedSubjectsCount = new Set(
    activeForSelectedDate.map((occ) => occ.subjectId),
  ).size;
  const totalSubjectsCount = Math.max(subjects.length, plannedSubjectsCount);

  const goals = useConsistencyStore((s) => s.goals);

  const dailyTargetMinutes = resolveAuthoritativeStudyTargets({
    profile,
    goals,
  }).dailyTargetMinutes;

  const goalProgressPercent =
    dailyTargetMinutes > 0
      ? Math.min(100, Math.round((totalPlannedMinutes / dailyTargetMinutes) * 100))
      : 0;

  // Progress / 12-month metrics
  const total12mMinutes = twelveMonthSummary?.totalStudyMinutes ?? 0;
  const todayActualMinutes =
    twelveMonthSummary?.daysByDate?.[targetDateKey]?.actualMinutes ??
    twelveMonthSummary?.daysByDate?.[todayKey]?.actualMinutes ??
    0;
  const qualifyingStudyDaysCount =
    twelveMonthSummary?.qualifyingStudyDaysCount ?? 0;
  const currentStreakDays = twelveMonthSummary?.currentStreakDays ?? 0;
  const longestStreakDays = twelveMonthSummary?.longestStreakDays ?? 0;

  return (
    <section
      aria-label={t('timetable.summary.plannedTime')}
      data-testid="timetable-summary-bar"
      className="relative flex items-center gap-2"
    >
      {onAddSession && (
        <button
          type="button"
          onClick={onAddSession}
          data-testid="timetable-add-session-button"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 text-xs font-bold text-foreground shadow-xs transition-colors hover:border-primary/50 hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Plus aria-hidden="true" className="size-4 text-primary" />
          {t('timetable.dialog.createTitle')}
        </button>
      )}

      {/* Left medium scroll icon button */}
      <button
        type="button"
        onClick={() => handleScroll('left')}
        aria-label="Scroll summary cards left"
        data-testid="timetable-summary-scroll-left"
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card/95 text-foreground shadow-xs transition-all hover:border-primary/40 hover:bg-muted/60 active:scale-95 dark:bg-[#111A2D]/95',
          !canScrollLeft && 'opacity-45',
        )}
      >
        <ChevronLeft className="size-5" />
      </button>

      {/* Single-row scrollable container across all screen sizes with hidden scrollbar */}
      <div
        ref={scrollRef}
        className="flex min-w-0 flex-1 flex-nowrap items-stretch gap-3.5 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* 1st Card: Study Time (Past 12 months) vs Study Time (today) */}
        <div
          data-testid="kpi-total-study-time"
          className="flex min-w-[310px] shrink-0 items-stretch justify-between gap-4 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-indigo-50/40 to-white px-4 py-3.5 shadow-xs sm:min-w-[330px] dark:border-sky-500/30 dark:from-[#112236] dark:via-[#111A2D] dark:to-[#151F36]"
        >
          <div className="flex flex-col justify-between">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-sky-500/15 text-sky-600 dark:bg-sky-500/25 dark:text-sky-300">
                <Clock className="size-3" />
              </span>
              <p className="whitespace-nowrap text-xs font-bold text-sky-950/85 dark:text-sky-200">
                Study Time
              </p>
            </div>
            <p
              data-testid="kpi-total-study-time-value"
              className="mt-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-sky-950 dark:text-white numeric-tabular"
            >
              {formatMinutes(total12mMinutes)}
            </p>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-sky-900/75 dark:text-sky-200/75">
              Past 12 months
            </p>
          </div>

          <div className="flex flex-col items-center justify-center px-1">
            <span className="rounded-full border border-sky-300/60 bg-sky-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-sky-700 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300">
              vs
            </span>
          </div>

          <div className="flex flex-col justify-between text-right">
            <p className="whitespace-nowrap text-xs font-bold text-sky-950/85 dark:text-sky-200">
              Study Time
            </p>
            <p
              data-testid="timetable-summary-today-study-time"
              className="mt-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-sky-950 dark:text-white numeric-tabular"
            >
              {formatMinutes(todayActualMinutes)}
            </p>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-sky-900/75 dark:text-sky-200/75">
              today
            </p>
          </div>
        </div>

        {/* 2nd Card: Study Days vs Current Streak */}
        <div
          data-testid="kpi-study-days-card"
          className="flex min-w-[350px] shrink-0 items-stretch justify-between gap-4 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-amber-50/35 to-white px-4 py-3.5 shadow-xs sm:min-w-[370px] dark:border-violet-500/30 dark:from-[#1B1736] dark:via-[#111A2D] dark:to-[#151F36]"
        >
          <div className="flex flex-col justify-between">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-violet-500/15 text-violet-600 dark:bg-violet-500/25 dark:text-violet-300">
                <CalendarCheck className="size-3" />
              </span>
              <p className="whitespace-nowrap text-xs font-bold text-violet-950/85 dark:text-violet-200">
                Study Days
              </p>
            </div>
            <p
              data-testid="kpi-study-days-value"
              className="mt-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-violet-950 dark:text-white numeric-tabular"
            >
              {qualifyingStudyDaysCount}
            </p>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-violet-900/75 dark:text-violet-200/75">
              Active days in the past year
            </p>
          </div>

          <div className="flex flex-col items-center justify-center px-1">
            <span className="rounded-full border border-violet-300/60 bg-violet-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-700 dark:border-violet-400/30 dark:bg-violet-400/15 dark:text-violet-300">
              vs
            </span>
          </div>

          <div className="flex flex-col justify-between text-right">
            <div className="flex items-center justify-end gap-1">
              <Flame className="size-3.5 shrink-0 text-amber-500" />
              <p className="whitespace-nowrap text-xs font-bold text-violet-950/85 dark:text-violet-200">
                Current Streak
              </p>
            </div>
            <p
              data-testid="consistency-current-streak"
              className="mt-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-violet-950 dark:text-white numeric-tabular"
            >
              {currentStreakDays} days
            </p>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-violet-900/75 dark:text-violet-200/75 numeric-tabular">
              Best streak: {longestStreakDays} days
            </p>
          </div>
        </div>

        {/* 3rd Card: Planned Today vs Daily Goal */}
        <div className="flex min-w-[350px] shrink-0 items-stretch justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-amber-50/35 to-white px-4 py-3.5 shadow-xs sm:min-w-[370px] dark:border-indigo-500/30 dark:from-[#131D38] dark:via-[#111A2D] dark:to-[#151F36]">
          <div className="flex flex-col justify-between">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/25 dark:text-indigo-300">
                <Clock className="size-3" />
              </span>
              <p className="whitespace-nowrap text-xs font-bold text-indigo-950/85 dark:text-indigo-200">
                {isSelectedToday
                  ? t('timetable.summary.plannedTime')
                  : t('timetable.summary.plannedForDate', { date: selectedDateLabel })}
              </p>
            </div>
            <p
              className="mt-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-indigo-950 dark:text-white numeric-tabular"
              data-testid="timetable-summary-planned-minutes"
            >
              {formatMinutes(totalPlannedMinutes)}
            </p>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-indigo-900/75 dark:text-indigo-200/75">
              {t('timetable.calendar.sessionsScheduledCount', {
                count: String(totalSessionsCount),
              })}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center px-1">
            <span className="rounded-full border border-indigo-300/60 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-400/15 dark:text-indigo-300">
              vs
            </span>
          </div>

          <div className="flex flex-col justify-between text-right">
            <div className="flex items-center justify-end gap-1">
              <Target className="size-3.5 shrink-0 text-amber-500" />
              <p className="whitespace-nowrap text-xs font-bold text-indigo-950/85 dark:text-indigo-200">
                {t('timetable.summary.dailyGoal')}
              </p>
            </div>
            <div className="mt-1.5 flex items-baseline justify-end gap-1.5">
              <p
                className="whitespace-nowrap text-xl font-extrabold tracking-tight text-indigo-950 dark:text-white numeric-tabular"
                data-testid="timetable-summary-daily-goal"
              >
                {formatMinutes(dailyTargetMinutes)}
              </p>
              <span
                className="whitespace-nowrap rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/25 dark:text-amber-200 numeric-tabular"
                data-testid="timetable-summary-remaining-minutes"
              >
                {goalProgressPercent}%
              </span>
            </div>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-indigo-900/75 dark:text-indigo-200/75">
              {t('timetable.summary.goalProgress', {
                percent: String(goalProgressPercent),
              })}
            </p>
          </div>
        </div>

        {/* 4th Card: Completed sessions vs today subjects */}
        <div className="flex min-w-[330px] shrink-0 items-stretch justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-teal-50/50 to-white px-4 py-3.5 shadow-xs sm:min-w-[350px] dark:border-emerald-500/30 dark:from-[#10262A] dark:via-[#111A2D] dark:to-[#151F36]">
          <div className="flex flex-col justify-between">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/25 dark:text-emerald-300">
                <CheckCircle2 className="size-3" />
              </span>
              <p className="whitespace-nowrap text-xs font-bold text-emerald-950/85 dark:text-emerald-200">
                Completed sessions
              </p>
            </div>
            <p
              className="mt-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-emerald-950 dark:text-white numeric-tabular"
              data-testid="timetable-summary-completed-count"
            >
              {completedCount}{' '}
              <span className="text-sm font-semibold text-emerald-800/70 dark:text-emerald-300/75">
                / {totalSessionsCount}
              </span>
            </p>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-emerald-900/75 dark:text-emerald-200/75">
              {completedCount} of {totalSessionsCount} done
            </p>
          </div>

          <div className="flex flex-col items-center justify-center px-1">
            <span className="rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-300">
              vs
            </span>
          </div>

          <div className="flex flex-col justify-between text-right">
            <div className="flex items-center justify-end gap-1">
              <BookOpen className="size-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
              <p className="whitespace-nowrap text-xs font-bold text-emerald-950/85 dark:text-emerald-200">
                today subjects
              </p>
            </div>
            <p
              data-testid="timetable-summary-planned-subjects"
              className="mt-1.5 whitespace-nowrap text-xl font-extrabold tracking-tight text-emerald-950 dark:text-white numeric-tabular"
            >
              {plannedSubjectsCount}/{totalSubjectsCount}
            </p>
            <p className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-emerald-900/75 dark:text-emerald-200/75">
              planned subjects
            </p>
          </div>
        </div>
      </div>

      {/* Right medium scroll icon button */}
      <button
        type="button"
        onClick={() => handleScroll('right')}
        aria-label="Scroll summary cards right"
        data-testid="timetable-summary-scroll-right"
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card/95 text-foreground shadow-xs transition-all hover:border-primary/40 hover:bg-muted/60 active:scale-95 dark:bg-[#111A2D]/95',
          !canScrollRight && 'opacity-45',
        )}
      >
        <ChevronRight className="size-5" />
      </button>
    </section>
  );
}
