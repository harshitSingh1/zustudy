import { CheckCircle2, Clock, Plus, Target } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  getTodayDateKey,
  parseDateKeyToLocal,
} from '@/services/timetable/recurrenceEngine';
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

/**
 * Custom 3D-inspired study clock & calendar vector illustration
 */
function StudyClockIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="size-11 shrink-0 drop-shadow-xs"
    >
      <defs>
        <linearGradient id="clockBodyGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id="clockFaceGrad" x1="14" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="bellGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>
      {/* Top alarm bells */}
      <path
        d="M14 14C10.5 10.5 11.5 6 16 6C19.5 6 22 9 22 12L14 14Z"
        fill="url(#bellGrad)"
      />
      <path
        d="M50 14C53.5 10.5 52.5 6 48 6C44.5 6 42 9 42 12L50 14Z"
        fill="url(#bellGrad)"
      />
      {/* Clock outer 3D rim */}
      <circle cx="32" cy="35" r="23" fill="url(#clockBodyGrad)" />
      {/* Inner clock face */}
      <circle cx="32" cy="34" r="18" fill="url(#clockFaceGrad)" />
      {/* Hour markers */}
      <circle cx="32" cy="19" r="1.5" fill="#6366F1" />
      <circle cx="47" cy="34" r="1.5" fill="#6366F1" />
      <circle cx="32" cy="49" r="1.5" fill="#6366F1" />
      <circle cx="17" cy="34" r="1.5" fill="#6366F1" />
      {/* Clock hands */}
      <path
        d="M32 34V24M32 34L40 38"
        stroke="#312E81"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="34" r="2.5" fill="#F59E0B" />
    </svg>
  );
}

export function TimetableSummaryBar({
  occurrences,
  profile,
  selectedDate,
  onAddSession,
}: TimetableSummaryBarProps) {
  const { t, language } = useTranslation();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const todayKey = getTodayDateKey();
  const targetDateKey = selectedDate || todayKey;
  const isSelectedToday = targetDateKey === todayKey;

  const selectedDateLabel = (() => {
    const parsed = parseDateKeyToLocal(targetDateKey);
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  })();

  // Filter occurrences to the selected date if available, falling back to active occurrences if none match targetDateKey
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

  const goals = useConsistencyStore((s) => s.goals);

  const dailyTargetMinutes = resolveAuthoritativeStudyTargets({
    profile,
    goals,
  }).dailyTargetMinutes;

  const goalProgressPercent =
    dailyTargetMinutes > 0
      ? Math.min(100, Math.round((totalPlannedMinutes / dailyTargetMinutes) * 100))
      : 0;

  return (
    <section
      aria-label={t('timetable.summary.plannedTime')}
      data-testid="timetable-summary-bar"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* 1st Div: "Add Study Session" button */}
      <div className="flex h-full min-h-[96px] items-stretch">
        <button
          type="button"
          onClick={onAddSession}
          data-testid="timetable-add-session-button"
          aria-label={t('timetable.page.addSession')}
          className="group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-2xl border-2 border-indigo-600 bg-gradient-to-br from-indigo-600 via-indigo-600 to-indigo-700 p-3.5 text-white shadow-xs transition-all hover:scale-[1.01] hover:border-indigo-500 hover:shadow-md active:scale-[0.99] motion-reduce:transition-none dark:border-indigo-400 dark:from-indigo-600 dark:via-indigo-700 dark:to-[#1e1b4b]"
        >
          <div className="min-w-0 flex-1 text-left">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex size-6 items-center justify-center rounded-lg bg-white/20 text-white shadow-2xs">
                <Plus className="size-3.5 stroke-[2.5]" />
              </span>
              <p className="truncate text-xs font-semibold text-indigo-100">
                {t('timetable.page.addSession')}
              </p>
            </div>
            <p className="mt-1.5 text-base font-extrabold tracking-tight text-white sm:text-lg">
              {t('timetable.page.addSession')}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-indigo-100/80">
              Schedule a study block
            </p>
          </div>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-xs transition-transform group-hover:scale-110 motion-reduce:transition-none">
            <Plus className="size-5 stroke-[2.5]" />
          </span>
        </button>
      </div>

      {/* 2nd Div: Planned Today / Planned for Selected Date */}
      <div className="relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-sky-50/50 to-white p-3.5 shadow-xs dark:border-indigo-500/30 dark:from-[#131D38] dark:via-[#111A2D] dark:to-[#151F36]">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex size-6 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/25 dark:text-indigo-300">
              <Clock className="size-3.5" />
            </span>
            <p className="truncate text-xs font-semibold text-indigo-950/80 dark:text-indigo-200">
              {isSelectedToday
                ? t('timetable.summary.plannedTime')
                : t('timetable.summary.plannedForDate', { date: selectedDateLabel })}
            </p>
          </div>
          <p
            className="mt-1.5 text-xl font-extrabold tracking-tight text-indigo-950 sm:text-2xl dark:text-white"
            data-testid="timetable-summary-planned-minutes"
          >
            {formatMinutes(totalPlannedMinutes)}
          </p>
          <p className="mt-0.5 truncate text-[11px] font-medium text-indigo-900/65 dark:text-indigo-200/70">
            {t('timetable.calendar.sessionsScheduledCount', {
              count: String(totalSessionsCount),
            })}
          </p>
        </div>
        <StudyClockIllustration />
      </div>

      {/* 3rd Div: Completed Sessions */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-teal-50/50 to-white p-3.5 shadow-xs dark:border-emerald-500/30 dark:from-[#10262A] dark:via-[#111A2D] dark:to-[#151F36]">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex size-6 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/25 dark:text-emerald-300">
              <CheckCircle2 className="size-3.5" />
            </span>
            <p className="truncate text-xs font-semibold text-emerald-950/80 dark:text-emerald-200">
              {t('timetable.summary.completed')}
            </p>
          </div>
          <p
            className="mt-1.5 text-xl font-extrabold tracking-tight text-emerald-950 sm:text-2xl dark:text-white"
            data-testid="timetable-summary-completed-count"
          >
            {completedCount}{' '}
            <span className="text-sm font-semibold text-emerald-800/70 dark:text-emerald-300/75">
              / {totalSessionsCount}
            </span>
          </p>
          <p className="mt-0.5 truncate text-[11px] font-medium text-emerald-900/65 dark:text-emerald-200/70">
            {totalSessionsCount > 0
              ? t('timetable.summary.sessionsCount', {
                  completed: String(completedCount),
                  total: String(totalSessionsCount),
                })
              : t('timetable.summary.noSessionsDone')}
          </p>
        </div>

        {/* Circular visual completion ring */}
        <div className="relative flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500/25 bg-emerald-500/10 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {totalSessionsCount > 0
            ? `${Math.round((completedCount / totalSessionsCount) * 100)}%`
            : '0%'}
        </div>
      </div>

      {/* 4th Div: Daily Goal */}
      <div className="flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-white p-3.5 shadow-xs dark:border-amber-500/30 dark:from-[#261D18] dark:via-[#111A2D] dark:to-[#151F36]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex size-6 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:bg-amber-500/25 dark:text-amber-300">
                <Target className="size-3.5" />
              </span>
              <p className="truncate text-xs font-semibold text-amber-950/80 dark:text-amber-200">
                {t('timetable.summary.dailyGoal')}
              </p>
            </div>
            <p
              className="mt-1.5 text-xl font-extrabold tracking-tight text-amber-950 sm:text-2xl dark:text-white"
              data-testid="timetable-summary-daily-goal"
            >
              {formatMinutes(dailyTargetMinutes)}
            </p>
          </div>
          <span
            className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/25 dark:text-amber-200"
            data-testid="timetable-summary-remaining-minutes"
          >
            {goalProgressPercent}%
          </span>
        </div>

        <div className="mt-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-950/10 dark:bg-white/10">
            <div
              className={cn(
                'h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300 motion-reduce:transition-none',
              )}
              style={{ width: `${goalProgressPercent}%` }}
            />
          </div>
          <p className="mt-1 truncate text-[11px] font-medium text-amber-900/70 dark:text-amber-200/70">
            {goalProgressPercent >= 100
              ? t('timetable.summary.goalReached')
              : t('timetable.summary.goalProgress', {
                  percent: String(goalProgressPercent),
                })}
          </p>
        </div>
      </div>
    </section>
  );
}
