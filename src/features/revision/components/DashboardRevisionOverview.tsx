import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Play,
  Repeat,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildDueRevisionQueue } from '@/services/revision/revisionQueueAndCalendarEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { ROUTES } from '@/lib/constants/routes';

function SmartRevisionIllustration() {
  return (
    <svg
      viewBox="0 0 84 64"
      fill="none"
      aria-hidden="true"
      className="hidden h-14 w-20 shrink-0 select-none sm:block"
    >
      <rect
        x="10"
        y="12"
        width="48"
        height="38"
        rx="9"
        transform="rotate(-6 10 12)"
        fill="#F59E0B"
        fillOpacity="0.22"
      />
      <rect
        x="20"
        y="14"
        width="48"
        height="38"
        rx="9"
        fill="#D97706"
      />
      <path
        d="M35 30 A9 9 0 1 1 51 35"
        stroke="#FEF3C7"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M49 27 L53 31 L48 34"
        stroke="#FEF3C7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
      className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-surface to-rose-500/5 p-5 text-foreground shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300 shadow-sm">
            <Repeat className="size-5" />
          </span>
          <div>
            <h3 className="font-heading text-base font-bold text-foreground">
              Smart Revision & Mistake Notebook
            </h3>
            <p className="text-xs text-foreground-soft">
              Spaced-repetition recall queue from your practice quiz mistakes
            </p>
          </div>
        </div>

        <SmartRevisionIllustration />
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-background/70 p-2.5">
          <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            <span>Overdue</span>
          </div>
          <div
            data-testid="dashboard-revision-overdue-count"
            className="mt-1 text-lg font-extrabold tabular-nums text-foreground"
          >
            {queue.overdue.length}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background/70 p-2.5">
          <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            <span>Due Today</span>
          </div>
          <div
            data-testid="dashboard-revision-due-today-count"
            className="mt-1 text-lg font-extrabold tabular-nums text-foreground"
          >
            {queue.dueToday.length}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background/70 p-2.5">
          <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
            <span>Upcoming</span>
          </div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
            {queue.dueTomorrow.length + queue.upcoming.length}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background/70 p-2.5">
          <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
            <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
            <span>Notebook / Saved</span>
          </div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
            {activeNotebookCount} / {activeSavedCount}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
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
          <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
          {queue.totalDueAndOverdueCount > 0
            ? `Revise Now (${queue.totalDueAndOverdueCount})`
            : 'Open Revision Centre'}
        </Button>
        <Link
          to={ROUTES.revision}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Centre <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
