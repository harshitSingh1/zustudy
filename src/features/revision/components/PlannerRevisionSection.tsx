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
          `Scheduled ${result.scheduledCount} revision session(s) into your Timetable!`,
        );
      } else {
        setScheduleNotice(
          'Selected revision tasks are already scheduled on your Timetable for today.',
        );
      }
    } finally {
      setIsScheduling(false);
    }
  };

  return (
    <section
      data-testid="planner-revision-recommendations"
      className="rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-xs dark:border-indigo-900/50 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Spaced-Repetition & Weak-Topic Revision Recommendations
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select due or overdue revision topics to schedule dedicated blocks
              into your Timetable.
            </p>
          </div>
        </div>

        <Link
          to={ROUTES.revision}
          className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Open Revision Centre →
        </Link>
      </div>

      {suggestions.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800">
          No overdue or due-today revision topics need timetable scheduling right
          now. Complete practice quizzes or check upcoming intervals in the
          Revision Calendar.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {suggestions.map((item) => {
              const checked =
                selectedIds[item.id] !== undefined
                  ? selectedIds[item.id]
                  : true;
              return (
                <label
                  key={item.id}
                  data-testid={`planner-revision-suggestion-${item.topicId || item.globalSubjectId}`}
                  className="flex cursor-pointer flex-col justify-between gap-2 p-3.5 hover:bg-slate-50/70 sm:flex-row sm:items-center dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedIds((prev) => ({
                          ...prev,
                          [item.id]: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-xs text-amber-700 dark:text-amber-300">
                        {item.questionCount} question(s) • {item.reason}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    <span className="font-semibold">
                      ~{item.estimatedDurationMinutes} mins
                    </span>
                  </div>
                </label>
              );
            })}
          </div>

          {scheduleNotice ? (
            <div
              data-testid="planner-revision-scheduled-notice"
              className="flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{scheduleNotice}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-slate-500">
              {selectedSuggestions.length} revision block(s) selected • Total
              estimated duration: <strong>{totalEstimatedMinutes} mins</strong>
            </span>

            <Button
              type="button"
              variant="primary"
              size="sm"
              data-testid="planner-schedule-revisions-btn"
              disabled={selectedSuggestions.length === 0 || isScheduling}
              onClick={() => void handleScheduleSelected()}
            >
              <CalendarPlus className="mr-1.5 h-3.5 w-3.5" />
              Schedule Selected Revisions into Timetable
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
