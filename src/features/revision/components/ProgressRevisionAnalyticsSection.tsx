import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Repeat,
  Sparkles,
} from 'lucide-react';
import { computeRevisionAnalyticsSummary } from '@/services/revision/revisionInsightsEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { ROUTES } from '@/lib/constants/routes';

interface ProgressRevisionAnalyticsSectionProps {
  periodStartDateKey?: string;
  periodEndDateKey?: string;
}

export function ProgressRevisionAnalyticsSection({
  periodStartDateKey,
  periodEndDateKey,
}: ProgressRevisionAnalyticsSectionProps) {
  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const isHydrated = useRevisionStore((s) => s.isHydrated);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);

  useEffect(() => {
    if (!isHydrated) {
      void hydrateRevision();
    }
  }, [isHydrated, hydrateRevision]);

  const summary = useMemo(
    () =>
      computeRevisionAnalyticsSummary({
        entries: notebookEntries,
        schedules,
        saved: savedQuestions,
        periodStartDateKey,
        periodEndDateKey,
      }),
    [
      notebookEntries,
      schedules,
      savedQuestions,
      periodStartDateKey,
      periodEndDateKey,
    ],
  );

  return (
    <section
      data-testid="progress-revision-analytics-section"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Spaced-Repetition & Mistake Recall Analytics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tracked independently from Focus Timer study hours and Practice
              Arena quiz attempts.
            </p>
          </div>
        </div>

        <Link
          to={ROUTES.revisionInsights}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Weak Areas & Insights <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="text-xs text-slate-500">Questions Reviewed</div>
          <div
            data-testid="progress-revision-reviewed-count"
            className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100"
          >
            {summary.reviewsCompletedInPeriod}
          </div>
          <div className="text-[11px] text-slate-500">
            {summary.totalReviewsCompletedAllTime} all-time
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="text-xs text-slate-500">Recall Success Rate</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {summary.recallSuccessRateInPeriod !== null
              ? `${summary.recallSuccessRateInPeriod}%`
              : '—'}
          </div>
          <div className="text-[11px] text-slate-500">
            {summary.easyRecallCountInPeriod} easy /{' '}
            {summary.difficultRecallCountInPeriod} hard
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            <span>Due Queue</span>
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.totalDueNowCount}
          </div>
          <div className="text-[11px] text-slate-500">
            {summary.overdueCount} overdue • {summary.dueTodayCount} today
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>Mastered</span>
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {summary.masteredCount}
          </div>
          <div className="text-[11px] text-slate-500">
            Completed 30d cycle
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Repeat className="h-3.5 w-3.5 text-orange-500" />
            <span>7d Consistency</span>
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.activeRevisionDaysLast7}/7 days
          </div>
          <div className="text-[11px] text-slate-500">
            Active recall days
          </div>
        </div>
      </div>
    </section>
  );
}
