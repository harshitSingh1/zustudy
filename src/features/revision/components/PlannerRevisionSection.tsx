import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { computePlannerRevisionSuggestions } from '@/services/revision/revisionInsightsEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import { ROUTES } from '@/lib/constants/routes';

export function PlannerRevisionSection() {
  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const preferences = useRevisionStore((s) => s.preferences);
  const isHydrated = useRevisionStore((s) => s.isHydrated);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);
  const scheduleRevisionSuggestionsIntoTimetable = useRevisionStore(
    (s) => s.scheduleRevisionSuggestionsIntoTimetable,
  );

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const studentSubjects = useMemo(
    () => subjectsWithMetrics.map((m) => m.subject),
    [subjectsWithMetrics],
  );
  const taxonomy = usePracticeStore((s) => s.taxonomy);
  const loadTimetable = useTimetableStore((s) => s.loadTimetable);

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
        taxonomySubjects: taxonomy.subjects,
      }),
    [
      notebookEntries,
      schedules,
      savedQuestions,
      preferences,
      studentSubjects,
      taxonomy.subjects,
    ],
  );

  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);
  const [isScheduling, setIsScheduling] = useState(false);

  const selectedSuggestions = useMemo(
    () =>
      suggestions.filter((s) =>
        selectedIds[s.id] !== undefined ? selectedIds[s.id] : true,
      ),
    [suggestions, selectedIds],
  );

  const totalEstimatedMinutes = useMemo(
    () =>
      selectedSuggestions.reduce(
        (acc, item) => acc + item.estimatedDurationMinutes,
        0,
      ),
    [selectedSuggestions],
  );

  // Do not show a large empty card when no revision topics are due
  if (suggestions.length === 0 && !scheduleNotice) {
    return null;
  }

  const handleScheduleSelected = async () => {
    if (selectedSuggestions.length === 0 || isScheduling) return;
    setIsScheduling(true);
    try {
      const result = await scheduleRevisionSuggestionsIntoTimetable(
        selectedSuggestions,
      );
      await loadTimetable();
      if (result.scheduledCount > 0) {
        setScheduleNotice(
          `Added ${result.scheduledCount} revision session(s) to your Timetable!`,
        );
      } else {
        setScheduleNotice(
          'Selected revision tasks are already on your Timetable for today.',
        );
      }
    } finally {
      setIsScheduling(false);
    }
  };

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
              Add due revision blocks directly into your study schedule.
            </p>
          </div>
        </div>

        <Link
          to={ROUTES.revision}
          className="text-xs font-bold text-primary hover:underline"
        >
          Revision Centre →
        </Link>
      </div>

      <div className="mt-3.5 space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {suggestions.map((item) => {
            const checked =
              selectedIds[item.id] !== undefined
                ? selectedIds[item.id]
                : true;
            return (
              <label
                key={item.id}
                data-testid={`planner-revision-suggestion-${item.topicId || item.globalSubjectId}`}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3 transition-colors hover:border-primary/40"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setSelectedIds((prev) => ({
                        ...prev,
                        [item.id]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 size-4 rounded accent-primary"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-foreground sm:text-sm">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-warning">
                      {item.questionCount} question(s) • {item.reason}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-surface px-2 py-1 text-xs font-semibold text-foreground-soft numeric-tabular">
                  <Clock className="size-3 text-primary" />
                  <span>{item.estimatedDurationMinutes}m</span>
                </div>
              </label>
            );
          })}
        </div>

        {scheduleNotice ? (
          <div
            data-testid="planner-revision-scheduled-notice"
            className="flex items-center gap-2 rounded-xl bg-success/15 px-3.5 py-2.5 text-xs font-semibold text-success"
          >
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{scheduleNotice}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-xs text-foreground-soft numeric-tabular">
            {selectedSuggestions.length} selected ·{' '}
            <strong className="text-foreground">{totalEstimatedMinutes}m</strong>
          </span>

          <Button
            type="button"
            variant="primary"
            size="sm"
            data-testid="planner-schedule-revisions-btn"
            disabled={selectedSuggestions.length === 0 || isScheduling}
            onClick={() => void handleScheduleSelected()}
          >
            <CalendarPlus className="mr-1.5 size-3.5" />
            Add Revisions to Timetable
          </Button>
        </div>
      </div>
    </section>
  );
}
