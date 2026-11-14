import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Play,
  Repeat,
  RotateCcw,
  Search,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { RevisionHeaderNav } from '@/features/revision/components/RevisionHeaderNav';
import {
  buildDueRevisionQueue,
  enrichNotebookItems,
  filterAndSortNotebookItems,
} from '@/services/revision/revisionQueueAndCalendarEngine';
import { computeRevisionAnalyticsSummary } from '@/services/revision/revisionInsightsEngine';
import { formatCorrectAnswerText } from '@/services/practice/answerEvaluator';
import { useRevisionStore } from '@/store/useRevisionStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import type {
  MistakeNotebookFilterState,
  MistakeNotebookSortOption,
  MistakeNotebookStatusFilter,
  QuestionDifficulty,
  QuestionType,
} from '@/types/domain';

export function MistakeNotebookPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);
  const updatePersonalNote = useRevisionStore((s) => s.updatePersonalNote);
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);
  const markMastered = useRevisionStore((s) => s.markMastered);
  const reopenMastered = useRevisionStore((s) => s.reopenMastered);
  const snoozeSchedule = useRevisionStore((s) => s.snoozeSchedule);
  const removeOrArchiveNotebookEntry = useRevisionStore(
    (s) => s.removeOrArchiveNotebookEntry,
  );

  const taxonomy = usePracticeStore((s) => s.taxonomy);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  useEffect(() => {
    void hydrateRevision();
    void loadPracticeArena();
  }, [hydrateRevision, loadPracticeArena]);

  const [filters, setFilters] = useState<MistakeNotebookFilterState>(() => ({
    searchQuery: searchParams.get('q') ?? '',
    subjectId: searchParams.get('subjectId') ?? 'all',
    topicId: searchParams.get('topicId') ?? 'all',
    subtopicId: 'all',
    examId: searchParams.get('examId') ?? 'all',
    difficulty: 'all',
    questionType: 'all',
    status:
      (searchParams.get('status') as MistakeNotebookStatusFilter) ||
      'all_active',
    repeatedOnly: searchParams.get('repeated') === '1',
    bookmarkedOnly: false,
    hasNotesOnly: false,
    sortBy: 'due_soonest',
  }));

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const enrichedItems = useMemo(
    () => enrichNotebookItems(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const filteredItems = useMemo(
    () => filterAndSortNotebookItems(enrichedItems, filters),
    [enrichedItems, filters],
  );

  const queue = useMemo(
    () => buildDueRevisionQueue(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const summary = useMemo(
    () =>
      computeRevisionAnalyticsSummary({
        entries: notebookEntries,
        schedules,
        saved: savedQuestions,
        taxonomySubjects: taxonomy.subjects,
      }),
    [notebookEntries, schedules, savedQuestions, taxonomy.subjects],
  );

  const availableTopics = useMemo(() => {
    const list =
      filters.subjectId === 'all'
        ? taxonomy.topics
        : taxonomy.topics.filter((t) => t.subjectId === filters.subjectId);
    return Array.from(new Map(list.map((t) => [t.id, t])).values());
  }, [taxonomy.topics, filters.subjectId]);

  const handleSaveNote = async (sourceQuestionId: string, currentNote: string) => {
    const draft = noteDrafts[sourceQuestionId] ?? currentNote;
    await updatePersonalNote(sourceQuestionId, draft);
    setSavedNoticeId(sourceQuestionId);
    setTimeout(() => {
      setSavedNoticeId((curr) => (curr === sourceQuestionId ? null : curr));
    }, 1800);
  };

  return (
    <PageContainer data-testid="mistake-notebook-page" className="space-y-6">
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={summary.activeMistakesCount}
        savedCount={summary.savedQuestionsCount}
      />

      {/* Notebook Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Unique Mistakes</div>
          <div
            data-testid="notebook-summary-total"
            className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-50"
          >
            {summary.activeMistakesCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Due for Revision</div>
          <div
            data-testid="notebook-summary-due"
            className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400"
          >
            {summary.totalDueNowCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Reviews Completed</div>
          <div className="mt-1 text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {summary.totalReviewsCompletedAllTime}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Repeated Mistakes</div>
          <div
            data-testid="notebook-summary-repeated"
            className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400"
          >
            {summary.repeatedMistakesCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Mastered</div>
          <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {summary.masteredCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Recall Success (7d)</div>
          <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-50">
            {summary.recallSuccessRateInPeriod !== null
              ? `${summary.recallSuccessRateInPeriod}%`
              : '–'}
          </div>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              data-testid="notebook-search-input"
              value={filters.searchQuery}
              onChange={(e) =>
                setFilters((f) => ({ ...f, searchQuery: e.target.value }))
              }
              placeholder="Search question statement, explanation, or personal notes..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-800/60"
            />
          </div>

          <select
            aria-label="Filter by Status"
            data-testid="notebook-status-filter"
            value={filters.status}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                status: e.target.value as MistakeNotebookStatusFilter,
              }))
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="all_active">All Active Mistakes</option>
            <option value="due">Due & Overdue Now</option>
            <option value="overdue">Overdue Only</option>
            <option value="upcoming">Upcoming</option>
            <option value="mastered">Mastered</option>
            <option value="snoozed">Snoozed</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Filter by Subject"
            data-testid="notebook-subject-filter"
            value={filters.subjectId}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                subjectId: e.target.value,
                topicId: 'all',
              }))
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="all">All Subjects</option>
            {taxonomy.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Topic"
            data-testid="notebook-topic-filter"
            value={filters.topicId}
            onChange={(e) =>
              setFilters((f) => ({ ...f, topicId: e.target.value }))
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="all">All Topics</option>
            {availableTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Difficulty"
            data-testid="notebook-difficulty-filter"
            value={filters.difficulty}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                difficulty: e.target.value as QuestionDifficulty | 'all',
              }))
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            aria-label="Filter by Question Type"
            value={filters.questionType}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                questionType: e.target.value as QuestionType | 'all',
              }))
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="all">All Question Types</option>
            <option value="single_choice">Single Choice</option>
            <option value="multiple_select">Multiple Select</option>
            <option value="true_false">True / False</option>
            <option value="numerical">Numerical</option>
            <option value="fill_blank">Fill in the Blank</option>
            <option value="short_answer">Short Answer</option>
          </select>

          <select
            aria-label="Sort Mistakes"
            data-testid="notebook-sort-select"
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                sortBy: e.target.value as MistakeNotebookSortOption,
              }))
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="due_soonest">Sort: Due Soonest</option>
            <option value="most_recent_mistake">Sort: Most Recent Mistake</option>
            <option value="highest_mistake_count">
              Sort: Highest Mistake Count
            </option>
            <option value="difficulty_desc">Sort: Highest Difficulty</option>
            <option value="subject_asc">Sort: Subject A–Z</option>
          </select>
        </div>

        {/* Toggle chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="notebook-toggle-repeated"
              onClick={() =>
                setFilters((f) => ({ ...f, repeatedOnly: !f.repeatedOnly }))
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors',
                filters.repeatedOnly
                  ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400',
              )}
            >
              <Repeat className="h-3.5 w-3.5" />
              Repeated Mistakes Only (2x+)
            </button>

            <button
              type="button"
              data-testid="notebook-toggle-bookmarked"
              onClick={() =>
                setFilters((f) => ({
                  ...f,
                  bookmarkedOnly: !f.bookmarkedOnly,
                }))
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors',
                filters.bookmarkedOnly
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400',
              )}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved / Bookmarked Only
            </button>

            <button
              type="button"
              onClick={() =>
                setFilters((f) => ({ ...f, hasNotesOnly: !f.hasNotesOnly }))
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors',
                filters.hasNotesOnly
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400',
              )}
            >
              <Filter className="h-3.5 w-3.5" />
              With Personal Notes
            </button>
          </div>

          <span className="text-slate-500">
            Showing {filteredItems.length} question
            {filteredItems.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Filtered Notebook List */}
      {filteredItems.length === 0 ? (
        <div
          data-testid="notebook-empty-state"
          className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900"
        >
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            No notebook entries match your current view
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            {notebookEntries.length === 0
              ? 'Complete a Practice Arena quiz to automatically capture incorrect questions into your Mistake Notebook.'
              : 'Try clearing one or more filters to view all your captured mistake questions.'}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {notebookEntries.length === 0 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => navigate(ROUTES.practice)}
              >
                Go to Practice Arena
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setFilters({
                    searchQuery: '',
                    subjectId: 'all',
                    topicId: 'all',
                    subtopicId: 'all',
                    examId: 'all',
                    difficulty: 'all',
                    questionType: 'all',
                    status: 'all_active',
                    repeatedOnly: false,
                    bookmarkedOnly: false,
                    hasNotesOnly: false,
                    sortBy: 'due_soonest',
                  })
                }
              >
                Reset All Filters
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const { entry, schedule, effectiveStatus, isOverdue } = item;
            const snap = entry.questionSnapshot;
            const isExpanded = Boolean(expandedIds[entry.id]);
            const noteVal =
              noteDrafts[entry.sourceQuestionId] ?? entry.personalNote;

            return (
              <div
                key={entry.id}
                data-testid={`notebook-entry-card-${entry.sourceQuestionId}`}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Header badges */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={cn(
                        'rounded-md px-2 py-0.5 font-semibold',
                        effectiveStatus === 'mastered'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : isOverdue
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : effectiveStatus === 'due'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                      )}
                    >
                      {effectiveStatus === 'mastered'
                        ? 'Mastered'
                        : isOverdue
                          ? `Overdue (${Math.abs(item.daysFromToday)}d)`
                          : effectiveStatus === 'due'
                            ? 'Due Today'
                            : `Due ${schedule.dueDate} (${schedule.intervalDays}d interval)`}
                    </span>

                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {snap.subjectName} • {snap.topicName}
                    </span>

                    <span className="rounded-md bg-slate-100 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {entry.difficulty}
                    </span>

                    <span
                      data-testid={`notebook-mistake-count-${entry.sourceQuestionId}`}
                      className={cn(
                        'rounded-md px-2 py-0.5 font-semibold',
                        entry.mistakeCount >= 2
                          ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                      )}
                    >
                      Mistaken {entry.mistakeCount}x
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      data-testid={`notebook-revise-now-${entry.sourceQuestionId}`}
                      onClick={() =>
                        navigate(
                          `${ROUTES.revisionDue}?questionId=${entry.sourceQuestionId}&autostart=1`,
                        )
                      }
                    >
                      <Play className="mr-1 h-3.5 w-3.5" />
                      Revise Now
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void toggleSaveQuestion({
                          snapshot: snap,
                          sourceAttemptId: entry.sourceAttemptId,
                        })
                      }
                    >
                      <Bookmark
                        className={cn(
                          'mr-1 h-3.5 w-3.5',
                          entry.isBookmarked &&
                            'fill-indigo-600 text-indigo-600',
                        )}
                      />
                      {entry.isBookmarked ? 'Saved' : 'Save'}
                    </Button>

                    {effectiveStatus === 'mastered' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid={`notebook-reopen-${entry.sourceQuestionId}`}
                        onClick={() =>
                          void reopenMastered(entry.sourceQuestionId)
                        }
                      >
                        <RotateCcw className="mr-1 h-3.5 w-3.5" />
                        Reopen
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid={`notebook-mark-mastered-${entry.sourceQuestionId}`}
                        onClick={() =>
                          void markMastered(entry.sourceQuestionId)
                        }
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        Mastered
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [entry.id]: !isExpanded,
                        }))
                      }
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      {isExpanded ? 'Hide Solution' : 'Inspect Solution'}
                    </Button>

                    <Link
                      to={`/app/revision/question/${entry.id}`}
                      className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                    >
                      Full Detail
                    </Link>
                  </div>
                </div>

                {/* Question Statement */}
                <p className="mt-3 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                  {snap.statement}
                </p>

                {/* Always show compact previous answer vs status */}
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Previous Answer:{' '}
                    <strong className="text-rose-600 dark:text-rose-400">
                      {entry.formattedLastSubmittedAnswer || 'Unanswered'}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    Reviews Completed: <strong>{schedule.reviewCount}</strong>
                  </span>
                  {schedule.lastReviewedAt ? (
                    <>
                      <span>•</span>
                      <span>
                        Last Reviewed: {schedule.lastReviewedAt.slice(0, 10)}
                      </span>
                    </>
                  ) : null}
                </div>

                {/* Expandable Solution, Notes & Schedule Controls */}
                {isExpanded ? (
                  <div className="mt-4 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 p-3 text-xs dark:border-rose-900/50 dark:bg-rose-950/30">
                        <div className="font-semibold text-rose-700 dark:text-rose-300">
                          Your Mistaken Response
                        </div>
                        <div className="mt-1 font-medium text-rose-950 dark:text-rose-100">
                          {entry.formattedLastSubmittedAnswer || 'Unanswered'}
                        </div>
                      </div>

                      <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Correct Answer
                        </div>
                        <div className="mt-1 font-semibold text-emerald-950 dark:text-emerald-100">
                          {formatCorrectAnswerText(snap)}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/60">
                      <div className="font-semibold text-slate-700 dark:text-slate-200">
                        Explanation
                      </div>
                      <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                        {snap.explanation}
                      </p>
                      {snap.solutionSteps ? (
                        <p className="mt-1.5 leading-relaxed text-slate-500">
                          {snap.solutionSteps}
                        </p>
                      ) : null}
                    </div>

                    {/* Personal Note Editor */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Personal Revision Note
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          data-testid={`notebook-note-input-${entry.sourceQuestionId}`}
                          value={noteVal}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [entry.sourceQuestionId]: e.target.value,
                            }))
                          }
                          placeholder="Write why you missed this or the key formula to remember..."
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          data-testid={`notebook-save-note-${entry.sourceQuestionId}`}
                          onClick={() =>
                            void handleSaveNote(
                              entry.sourceQuestionId,
                              entry.personalNote,
                            )
                          }
                        >
                          {savedNoticeId === entry.sourceQuestionId
                            ? 'Saved!'
                            : 'Save Note'}
                        </Button>
                      </div>
                    </div>

                    {/* Snooze & Archive Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            void snoozeSchedule(entry.sourceQuestionId, 1)
                          }
                        >
                          <Clock className="mr-1 h-3.5 w-3.5" />
                          Snooze 1 Day
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            void snoozeSchedule(entry.sourceQuestionId, 3)
                          }
                        >
                          <Clock className="mr-1 h-3.5 w-3.5" />
                          Snooze 3 Days
                        </Button>
                      </div>

                      <div>
                        {entry.archivedAt ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void removeOrArchiveNotebookEntry(
                                entry.id,
                                'restore',
                              )
                            }
                          >
                            Restore to Active Notebook
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            data-testid={`notebook-archive-${entry.sourceQuestionId}`}
                            onClick={() =>
                              void removeOrArchiveNotebookEntry(
                                entry.id,
                                'archive',
                              )
                            }
                          >
                            <Archive className="mr-1 h-3.5 w-3.5" />
                            Archive Entry
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}
