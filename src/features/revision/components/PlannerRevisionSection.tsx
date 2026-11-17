import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { computePlannerRevisionSuggestions } from '@/services/revision/revisionInsightsEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import { ROUTES } from '@/lib/constants/routes';

export function PlannerRevisionSection() {
  const navigate = useNavigate();
  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const preferences = useRevisionStore((s) => s.preferences);
  const isHydrated = useRevisionStore((s) => s.isHydrated);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const studentSubjects = useMemo(
    () => subjectsWithMetrics.map((m) => m.subject),
    [subjectsWithMetrics],
  );
  const studentTopics = useMemo(
    () => subjectsWithMetrics.flatMap((m) => m.topics),
    [subjectsWithMetrics],
  );
  const taxonomy = usePracticeStore((s) => s.taxonomy);
  const masterBlocks = useTimetableStore((s) => s.masterBlocks);

  useEffect(() => {
    if (!isHydrated) {
      void hydrateRevision();
    }
  }, [isHydrated, hydrateRevision]);

  const suggestions = useMemo(
    () =>
      computePlannerRevisionSuggestions({
        entries: notebookEntries,
        schedules,
        saved: savedQuestions,
        preferences,
        studentSubjects,
        studentTopics,
        taxonomySubjects: taxonomy.subjects,
        existingBlocks: masterBlocks,
      }),
    [
      notebookEntries,
      schedules,
      savedQuestions,
      preferences,
      studentSubjects,
      studentTopics,
      taxonomy.subjects,
      masterBlocks,
    ],
  );

  const totalWrongQuestions = useMemo(
    () => suggestions.reduce((sum, item) => sum + item.questionCount, 0),
    [suggestions],
  );

  // Hide the card when no revision topics remain
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <section
      data-testid="planner-revision-recommendations"
      className="rounded-2xl border-2 border-primary/25 bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Sparkles className="size-4" />
          </span>
          <div>
            <h2 className="font-heading text-sm font-extrabold text-foreground sm:text-base">
              Revision Topics Ready ({suggestions.length})
            </h2>
            <p className="text-xs text-foreground-soft">
              Revise your {totalWrongQuestions} wrong &amp; due question
              {totalWrongQuestions === 1 ? '' : 's'} directly in Revision Centre
              instead of cluttering your timetable.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          data-testid="planner-schedule-revisions-btn"
          onClick={() => navigate(`${ROUTES.revision}?tab=notebook`)}
        >
          <RotateCcw className="mr-1.5 size-3.5" />
          Revise Wrong Questions
          <ArrowRight className="ml-1.5 size-3.5" />
        </Button>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {suggestions.map((item) => {
          const targetUrl = item.topicId
            ? `${ROUTES.revision}?tab=notebook&topicId=${encodeURIComponent(item.topicId)}`
            : `${ROUTES.revision}?tab=notebook&subjectId=${encodeURIComponent(item.globalSubjectId)}`;
          return (
            <Link
              key={item.id}
              to={targetUrl}
              data-testid={`planner-revision-suggestion-${item.topicId || item.globalSubjectId}`}
              className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3 transition-all hover:border-primary/50 hover:bg-primary/5"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <BookOpen className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-foreground group-hover:text-primary sm:text-sm">
                    {item.title}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-medium text-warning">
                    {item.questionCount} wrong question
                    {item.questionCount === 1 ? '' : 's'} • {item.reason}
                  </div>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary transition-transform group-hover:translate-x-0.5">
                Revise
                <ArrowRight className="size-3" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

