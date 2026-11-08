import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Play,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildDueRevisionQueue } from '@/services/revision/revisionQueueAndCalendarEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { ROUTES } from '@/lib/constants/routes';

export function DashboardRevisionOverview() {
  const navigate = useNavigate();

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

  const queue = useMemo(
    () => buildDueRevisionQueue(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const activeNotebookCount = useMemo(
    () => notebookEntries.filter((e) => !e.archivedAt).length,
    [notebookEntries],
  );
  const activeSavedCount = useMemo(
    () => savedQuestions.filter((s) => !s.archivedAt).length,
    [savedQuestions],
  );

  return (
    <section
      data-testid="dashboard-revision-overview"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Smart Revision & Mistake Notebook
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Spaced-repetition recall queue from your practice quiz mistakes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            data-testid="dashboard-revise-now-btn"
            onClick={() =>
              navigate(
                queue.totalDueAndOverdueCount > 0
                  ? `${ROUTES.revisionDue}?autostart=1`
                  : ROUTES.revision,
              )
            }
          >
            <Play className="mr-1.5 h-3.5 w-3.5" />
            {queue.totalDueAndOverdueCount > 0
              ? `Revise Now (${queue.totalDueAndOverdueCount})`
              : 'Open Revision Centre'}
          </Button>
          <Link
            to={ROUTES.revision}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Centre <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            <span>Overdue</span>
          </div>
          <div
            data-testid="dashboard-revision-overdue-count"
            className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100"
          >
            {queue.overdue.length}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            <span>Due Today</span>
          </div>
          <div
            data-testid="dashboard-revision-due-today-count"
            className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100"
          >
            {queue.dueToday.length}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
            <span>Upcoming</span>
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {queue.dueTomorrow.length + queue.upcoming.length}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
            <span>Notebook / Saved</span>
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activeNotebookCount} / {activeSavedCount}
          </div>
        </div>
      </div>
    </section>
  );
}
