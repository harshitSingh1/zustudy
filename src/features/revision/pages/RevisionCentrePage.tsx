import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Play,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Tag,
  Target,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import {
  RevisionHeaderNav,
  type RevisionTabId,
} from '@/features/revision/components/RevisionHeaderNav';
import { RevisionRecallSessionView } from '@/features/revision/components/RevisionRecallSessionView';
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
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils/cn';
import type {
  EnrichedNotebookItem,
  MistakeNotebookFilterState,
  MistakeNotebookSortOption,
  QuestionDifficulty,
} from '@/types/domain';

const PREDEFINED_TAGS = ['important', 'formula', 'concept', 'revisit'] as const;

export function RevisionCentrePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const preferences = useRevisionStore((s) => s.preferences);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);

  const updatePersonalNote = useRevisionStore((s) => s.updatePersonalNote);
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);
  const updateSavedQuestionTagsAndNote = useRevisionStore(
    (s) => s.updateSavedQuestionTagsAndNote,
  );
  const addSavedQuestionToRevision = useRevisionStore(
    (s) => s.addSavedQuestionToRevision,
  );
  const markMastered = useRevisionStore((s) => s.markMastered);
  const reopenMastered = useRevisionStore((s) => s.reopenMastered);
  const snoozeSchedule = useRevisionStore((s) => s.snoozeSchedule);
  const removeOrArchiveNotebookEntry = useRevisionStore(
    (s) => s.removeOrArchiveNotebookEntry,
  );

  const attempts = usePracticeStore((s) => s.attempts);
  const taxonomy = usePracticeStore((s) => s.taxonomy);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  useEffect(() => {
    void hydrateRevision();
    void loadPracticeArena();
  }, [hydrateRevision, loadPracticeArena]);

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
        attempts,
        taxonomySubjects: taxonomy.subjects,
      }),
    [notebookEntries, schedules, savedQuestions, attempts, taxonomy.subjects],
  );

  const enrichedItems = useMemo(
    () => enrichNotebookItems(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  // Smart default tab logic:
  // 1. Due Queue if due/overdue items exist
  // 2. Mistake Notebook if mistakes exist
  // 3. Saved Questions if saved questions exist
  // 4. Fallback to Due Queue
  const smartDefaultTab: RevisionTabId = useMemo(() => {
    if (queue.totalDueAndOverdueCount > 0) return 'due';
    if (summary.activeMistakesCount > 0) return 'notebook';
    if (summary.savedQuestionsCount > 0) return 'saved';
    return 'due';
  }, [
    queue.totalDueAndOverdueCount,
    summary.activeMistakesCount,
    summary.savedQuestionsCount,
  ]);

  const activeTab: RevisionTabId =
    (searchParams.get('tab') as RevisionTabId) || smartDefaultTab;

  const handleSelectTab = (tab: RevisionTabId) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  };

  // -------------------------------------------------------------
  // Due Session State
  // -------------------------------------------------------------
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionItems, setSessionItems] = useState<EnrichedNotebookItem[]>([]);
  const [sessionTitle, setSessionTitle] = useState('Due Revision Recall Session');

  const startSessionWithPool = (
    pool: EnrichedNotebookItem[],
    title = 'Due Revision Recall Session',
  ) => {
    if (pool.length === 0) return;
    setSessionItems(pool);
    setSessionTitle(title);
    setSessionActive(true);
  };

  const handleFinishSession = () => {
    setSessionActive(false);
    setSessionItems([]);
  };

  // -------------------------------------------------------------
  // Mistake Notebook Filter State
  // -------------------------------------------------------------
  const [notebookFilters, setNotebookFilters] =
    useState<MistakeNotebookFilterState>(() => ({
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
    }));
  const [notebookExpandedIds, setNotebookExpandedIds] = useState<
    Record<string, boolean>
  >({});
  const [notebookNoteDrafts, setNotebookNoteDrafts] = useState<
    Record<string, string>
  >({});
  const [notebookSavedNoticeId, setNotebookSavedNoticeId] = useState<
    string | null
  >(null);

  const filteredNotebookItems = useMemo(
    () => filterAndSortNotebookItems(enrichedItems, notebookFilters),
    [enrichedItems, notebookFilters],
  );

  const handleSaveNotebookNote = async (
    sourceQuestionId: string,
    currentNote: string,
  ) => {
    const draft = notebookNoteDrafts[sourceQuestionId] ?? currentNote;
    await updatePersonalNote(sourceQuestionId, draft);
    setNotebookSavedNoticeId(sourceQuestionId);
    setTimeout(() => {
      setNotebookSavedNoticeId((curr) =>
        curr === sourceQuestionId ? null : curr,
      );
    }, 1800);
  };

  // -------------------------------------------------------------
  // Saved Questions Filter State
  // -------------------------------------------------------------
  const [savedSearchQuery, setSavedSearchQuery] = useState('');
  const [savedSubjectFilter, setSavedSubjectFilter] = useState('all');
  const [savedTagFilter, setSavedTagFilter] = useState('all');
  const [savedRevealedIds, setSavedRevealedIds] = useState<
    Record<string, boolean>
  >({});
  const [savedNoteDrafts, setSavedNoteDrafts] = useState<
    Record<string, string>
  >({});
  const [savedCustomTagInput, setSavedCustomTagInput] = useState<
    Record<string, string>
  >({});
  const [savedSavedNoticeId, setSavedSavedNoticeId] = useState<string | null>(
    null,
  );

  const activeNotebookQuestionIds = useMemo(
    () =>
      new Set(
        notebookEntries
          .filter((e) => !e.archivedAt)
          .map((e) => e.sourceQuestionId),
      ),
    [notebookEntries],
  );

  const activeSaved = useMemo(
    () => savedQuestions.filter((s) => !s.archivedAt),
    [savedQuestions],
  );

  const allDistinctTags = useMemo(() => {
    const set = new Set<string>(PREDEFINED_TAGS);
    for (const s of activeSaved) {
      for (const tag of s.tags) {
        if (tag.trim()) set.add(tag.trim().toLowerCase());
      }
    }
    return Array.from(set);
  }, [activeSaved]);

  const filteredSavedQuestions = useMemo(() => {
    const q = savedSearchQuery.trim().toLowerCase();
    return activeSaved
      .filter((item) => {
        if (
          savedSubjectFilter !== 'all' &&
          item.globalSubjectId !== savedSubjectFilter &&
          item.studentSubjectId !== savedSubjectFilter
        ) {
          return false;
        }
        if (
          savedTagFilter !== 'all' &&
          !item.tags.map((t) => t.toLowerCase()).includes(savedTagFilter)
        ) {
          return false;
        }
        if (q) {
          const hay = [
            item.questionSnapshot.statement,
            item.questionSnapshot.explanation,
            item.questionSnapshot.subjectName,
            item.questionSnapshot.topicName,
            item.personalNote,
            ...item.tags,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }, [activeSaved, savedSubjectFilter, savedTagFilter, savedSearchQuery]);

  const handleToggleSavedTag = async (
    sourceQuestionId: string,
    currentTags: string[],
    tag: string,
  ) => {
    const normalized = tag.trim().toLowerCase();
    if (!normalized) return;
    const exists = currentTags.some((t) => t.toLowerCase() === normalized);
    const nextTags = exists
      ? currentTags.filter((t) => t.toLowerCase() !== normalized)
      : [...currentTags, normalized];
    await updateSavedQuestionTagsAndNote(sourceQuestionId, { tags: nextTags });
  };

  const handleAddCustomSavedTag = async (
    sourceQuestionId: string,
    currentTags: string[],
  ) => {
    const raw = (savedCustomTagInput[sourceQuestionId] ?? '')
      .trim()
      .toLowerCase();
    if (!raw) return;
    if (!currentTags.some((t) => t.toLowerCase() === raw)) {
      await updateSavedQuestionTagsAndNote(sourceQuestionId, {
        tags: [...currentTags, raw],
      });
    }
    setSavedCustomTagInput((prev) => ({ ...prev, [sourceQuestionId]: '' }));
  };

  const handleSaveSavedNote = async (
    sourceQuestionId: string,
    currentNote: string,
  ) => {
    const draft = savedNoteDrafts[sourceQuestionId] ?? currentNote;
    await updateSavedQuestionTagsAndNote(sourceQuestionId, {
      personalNote: draft,
    });
    setSavedSavedNoticeId(sourceQuestionId);
    setTimeout(() => {
      setSavedSavedNoticeId((curr) =>
        curr === sourceQuestionId ? null : curr,
      );
    }, 1800);
  };

  return (
    <PageContainer data-testid="revision-centre-page" className="space-y-6">
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={summary.activeMistakesCount}
        savedCount={summary.savedQuestionsCount}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
      />

      {/* ------------------------------------------------------------- */}
      {/* 1. DUE QUEUE & SESSION (Amber/Orange accent) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'due' && (
        <div className="space-y-6">
          {sessionActive && sessionItems.length > 0 ? (
            <RevisionRecallSessionView
              items={sessionItems}
              sessionTitle={sessionTitle}
              onFinishSession={handleFinishSession}
            />
          ) : (
            <div className="space-y-6">
              {/* Compact "Ready to Revise?" Banner */}
              <div className="flex flex-col justify-between gap-4 rounded-3xl border border-amber-300/70 bg-linear-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 p-5 shadow-xs dark:border-amber-500/30 dark:bg-linear-to-r dark:from-amber-950/40 dark:via-orange-950/30 dark:to-slate-900 sm:flex-row sm:items-center sm:p-6">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-300">
                      <Clock className="h-4 w-4" />
                    </span>
                    <h2 className="text-xl font-black text-slate-900 dark:text-slate-50">
                      {t('revision.due.readyTitle')}
                    </h2>
                    {queue.totalDueAndOverdueCount > 0 ? (
                      <span className="inline-flex items-center rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-200">
                        {t('revision.due.waiting', {
                          count: queue.totalDueAndOverdueCount,
                        })}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                    {queue.overdue.length > 0
                      ? `${queue.overdue.length} overdue questions prioritized by spacing schedule.`
                      : 'Untimed recall quizzes strengthen memory retention and spacing intervals.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    variant="primary"
                    size="default"
                    data-testid="due-page-start-session-btn"
                    disabled={queue.actionableQueue.length === 0}
                    onClick={() =>
                      startSessionWithPool(
                        queue.actionableQueue.slice(
                          0,
                          preferences.preferredSessionQuestionCount || 10,
                        ),
                        'Due & Overdue Recall Session',
                      )
                    }
                    className="gap-2 bg-linear-to-r from-amber-500 to-orange-500 font-bold text-white shadow-md shadow-amber-500/20 hover:from-amber-600 hover:to-orange-600"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>{t('revision.due.startRevision')}</span>
                    {queue.actionableQueue.length > 0 ? (
                      <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-xs">
                        {Math.min(
                          queue.actionableQueue.length,
                          preferences.preferredSessionQuestionCount || 10,
                        )}
                      </span>
                    ) : null}
                  </Button>

                  {queue.upcoming.length > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={() =>
                        startSessionWithPool(
                          queue.upcoming.slice(0, 10),
                          'Upcoming Recall Session',
                        )
                      }
                      className="border-slate-300 text-xs font-semibold dark:border-slate-700"
                    >
                      Review Upcoming ({queue.upcoming.length})
                    </Button>
                  ) : null}
                </div>
              </div>

              {/* Actionable Due Queue List or Clean Empty State */}
              {queue.actionableQueue.length === 0 ? (
                <div
                  data-testid="due-queue-empty"
                  className="rounded-3xl border border-dashed border-slate-200/90 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                  <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t('revision.due.emptyTitle')}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    {t('revision.due.emptyDesc')}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleSelectTab('notebook')}
                      className="gap-1.5"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-rose-500" />
                      Browse Mistake Notebook ({summary.activeMistakesCount})
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleSelectTab('insights')}
                      className="gap-1.5"
                    >
                      <Target className="h-3.5 w-3.5 text-cyan-500" />
                      Check Weak Topics
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>
                      {queue.actionableQueue.length} question
                      {queue.actionableQueue.length === 1 ? '' : 's'} waiting for
                      spaced-repetition review
                    </span>
                    <span className="text-amber-600 dark:text-amber-400">
                      {queue.overdue.length} overdue • {queue.dueToday.length} due
                      today
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                    {queue.actionableQueue.map((item) => {
                      const snap = item.entry.questionSnapshot;
                      return (
                        <div
                          key={item.entry.id}
                          data-testid={`due-queue-item-${item.entry.sourceQuestionId}`}
                          className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center dark:hover:bg-slate-800/40"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={cn(
                                  'rounded-md px-2 py-0.5 font-bold',
                                  item.isOverdue
                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                                )}
                              >
                                {item.isOverdue
                                  ? `Overdue (${Math.abs(item.daysFromToday)}d)`
                                  : 'Due Today'}
                              </span>

                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {snap.subjectName} • {snap.topicName}
                              </span>

                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                {item.schedule.intervalDays}d interval
                              </span>

                              {item.entry.mistakeCount >= 2 ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/15 px-2 py-0.5 text-[11px] font-bold text-orange-700 dark:text-orange-300">
                                  <Repeat className="h-3 w-3" />
                                  Mistaken {item.entry.mistakeCount}x
                                </span>
                              ) : null}
                            </div>

                            <p className="mt-1.5 text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                              {snap.statement}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              data-testid={`due-item-revise-btn-${item.entry.sourceQuestionId}`}
                              onClick={() =>
                                startSessionWithPool(
                                  [item],
                                  'Single Question Review',
                                )
                              }
                              className="bg-amber-500 hover:bg-amber-600 text-white font-bold"
                            >
                              <Play className="mr-1 h-3.5 w-3.5 fill-white" />
                              Revise
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                void snoozeSchedule(
                                  item.entry.sourceQuestionId,
                                  1,
                                )
                              }
                            >
                              Snooze 1d
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                void markMastered(item.entry.sourceQuestionId)
                              }
                            >
                              Mastered
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 2. MISTAKE NOTEBOOK (Rose/Coral accent) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'notebook' && (
        <div className="space-y-6">
          {sessionActive && sessionItems.length > 0 ? (
            <RevisionRecallSessionView
              items={sessionItems}
              sessionTitle={sessionTitle}
              onFinishSession={handleFinishSession}
            />
          ) : (
            <div className="space-y-5">
              {/* Mistake Notebook Banner */}
              <div className="flex flex-col justify-between gap-4 rounded-3xl border border-rose-300/70 bg-linear-to-r from-rose-500/10 via-pink-500/10 to-rose-500/5 p-5 shadow-xs dark:border-rose-500/30 dark:bg-linear-to-r dark:from-rose-950/40 dark:via-pink-950/30 dark:to-slate-900 sm:flex-row sm:items-center sm:p-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/20 text-rose-600 dark:text-rose-300">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <h2 className="text-xl font-black text-slate-900 dark:text-slate-50">
                      {t('revision.mistakes.title')}
                    </h2>
                    <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:text-rose-200">
                      {summary.activeMistakesCount} active
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                    {t('revision.mistakes.subtitle')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setNotebookFilters((f) => ({
                        ...f,
                        repeatedOnly: !f.repeatedOnly,
                      }))
                    }
                    className={cn(
                      'rounded-xl text-xs font-semibold',
                      notebookFilters.repeatedOnly
                        ? 'border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                        : '',
                    )}
                  >
                    <Repeat className="mr-1 h-3.5 w-3.5" />
                    Repeated ({summary.repeatedMistakesCount})
                  </Button>
                </div>
              </div>

              {/* Search & Filter Controls */}
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    data-testid="notebook-search-input"
                    value={notebookFilters.searchQuery}
                    onChange={(e) =>
                      setNotebookFilters((f) => ({
                        ...f,
                        searchQuery: e.target.value,
                      }))
                    }
                    placeholder="Search mistakes by question text or topic..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs focus:border-rose-500 focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-800/60"
                  />
                </div>

                <select
                  aria-label="Filter by Subject"
                  data-testid="notebook-subject-filter"
                  value={notebookFilters.subjectId}
                  onChange={(e) =>
                    setNotebookFilters((f) => ({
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
                  aria-label="Filter by Difficulty"
                  data-testid="notebook-difficulty-filter"
                  value={notebookFilters.difficulty}
                  onChange={(e) =>
                    setNotebookFilters((f) => ({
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
                  aria-label="Sort Mistakes"
                  data-testid="notebook-sort-select"
                  value={notebookFilters.sortBy}
                  onChange={(e) =>
                    setNotebookFilters((f) => ({
                      ...f,
                      sortBy: e.target.value as MistakeNotebookSortOption,
                    }))
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="due_soonest">Sort: Due Soonest</option>
                  <option value="most_recent_mistake">
                    Sort: Most Recent Mistake
                  </option>
                  <option value="highest_mistake_count">
                    Sort: Most Mistaken
                  </option>
                </select>
              </div>

              {/* Mistake Question Cards */}
              {filteredNotebookItems.length === 0 ? (
                <div
                  data-testid="notebook-empty-state"
                  className="rounded-3xl border border-dashed border-slate-200/90 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <BookOpen className="mx-auto h-12 w-12 text-rose-400" />
                  <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t('revision.mistakes.emptyTitle')}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    {t('revision.mistakes.emptyDesc')}
                  </p>
                  <div className="mt-5">
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => navigate(ROUTES.practice)}
                    >
                      Open Practice Arena
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredNotebookItems.map((item) => {
                    const { entry, schedule, effectiveStatus } = item;
                    const snap = entry.questionSnapshot;
                    const isExpanded = Boolean(notebookExpandedIds[entry.id]);
                    const noteVal =
                      notebookNoteDrafts[entry.sourceQuestionId] ??
                      entry.personalNote;

                    return (
                      <div
                        key={entry.id}
                        data-testid={`notebook-entry-card-${entry.sourceQuestionId}`}
                        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              data-testid={`notebook-mistake-count-${entry.sourceQuestionId}`}
                              className="rounded-md bg-rose-500/15 px-2 py-0.5 font-bold text-rose-700 dark:text-rose-300"
                            >
                              {t('revision.mistakes.timesMistaken', {
                                count: entry.mistakeCount,
                              })}
                            </span>

                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {snap.subjectName} • {snap.topicName}
                            </span>

                            <span className="rounded-md bg-slate-100 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              {entry.difficulty}
                            </span>

                            <span className="text-[11px] text-slate-500">
                              Next due: {schedule.dueDate} ({schedule.intervalDays}
                              d)
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              data-testid={`notebook-revise-now-${entry.sourceQuestionId}`}
                              onClick={() =>
                                startSessionWithPool(
                                  [item],
                                  'Mistake Re-attempt Quiz',
                                )
                              }
                              className="bg-rose-500 hover:bg-rose-600 text-white font-bold"
                            >
                              <Play className="mr-1 h-3.5 w-3.5 fill-white" />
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
                                    'fill-purple-600 text-purple-600',
                                )}
                              />
                              {entry.isBookmarked ? 'Saved' : 'Save'}
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setNotebookExpandedIds((prev) => ({
                                  ...prev,
                                  [entry.id]: !isExpanded,
                                }))
                              }
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" />
                              {isExpanded ? 'Hide Solution' : 'Inspect'}
                            </Button>
                          </div>
                        </div>

                        {/* Statement */}
                        <p className="mt-3 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                          {snap.statement}
                        </p>

                        {/* Previous wrong answer display */}
                        <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          Previous Answer:{' '}
                          <strong className="text-rose-600 dark:text-rose-400">
                            {entry.formattedLastSubmittedAnswer || 'Unanswered'}
                          </strong>
                        </div>

                        {/* Expanded details */}
                        {isExpanded ? (
                          <div className="mt-4 space-y-3.5 border-t border-slate-200 pt-4 dark:border-slate-800">
                            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                              <div className="font-bold text-emerald-800 dark:text-emerald-300">
                                Correct Answer: {formatCorrectAnswerText(snap)}
                              </div>
                              <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                                {snap.explanation}
                              </p>
                            </div>

                            {/* Personal note input */}
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <input
                                type="text"
                                data-testid={`notebook-note-input-${entry.sourceQuestionId}`}
                                value={noteVal}
                                onChange={(e) =>
                                  setNotebookNoteDrafts((prev) => ({
                                    ...prev,
                                    [entry.sourceQuestionId]: e.target.value,
                                  }))
                                }
                                placeholder="Add key formula or mistake insight note..."
                                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                data-testid={`notebook-save-note-${entry.sourceQuestionId}`}
                                onClick={() =>
                                  void handleSaveNotebookNote(
                                    entry.sourceQuestionId,
                                    entry.personalNote,
                                  )
                                }
                              >
                                {notebookSavedNoticeId === entry.sourceQuestionId
                                  ? 'Saved!'
                                  : 'Save Note'}
                              </Button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    void snoozeSchedule(
                                      entry.sourceQuestionId,
                                      1,
                                    )
                                  }
                                >
                                  Snooze 1 Day
                                </Button>
                                {effectiveStatus === 'mastered' ? (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      void reopenMastered(
                                        entry.sourceQuestionId,
                                      )
                                    }
                                  >
                                    Reopen
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      void markMastered(
                                        entry.sourceQuestionId,
                                      )
                                    }
                                  >
                                    Mark Mastered
                                  </Button>
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  void removeOrArchiveNotebookEntry(
                                    entry.id,
                                    entry.archivedAt ? 'restore' : 'archive',
                                  )
                                }
                                className="text-slate-500 hover:text-rose-600"
                              >
                                <Archive className="mr-1 h-3.5 w-3.5" />
                                {entry.archivedAt ? 'Restore' : 'Archive'}
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 3. SAVED QUESTIONS (Violet accent) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'saved' && (
        <div className="space-y-6">
          {sessionActive && sessionItems.length > 0 ? (
            <RevisionRecallSessionView
              items={sessionItems}
              sessionTitle={sessionTitle}
              onFinishSession={handleFinishSession}
            />
          ) : (
            <div className="space-y-5">
              {/* Saved Questions Banner */}
              <div className="flex flex-col justify-between gap-4 rounded-3xl border border-purple-300/70 bg-linear-to-r from-purple-500/10 via-indigo-500/10 to-purple-500/5 p-5 shadow-xs dark:border-purple-500/30 dark:bg-linear-to-r dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-slate-900 sm:flex-row sm:items-center sm:p-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-500/20 text-purple-600 dark:text-purple-300">
                      <Bookmark className="h-4 w-4" />
                    </span>
                    <h2 className="text-xl font-black text-slate-900 dark:text-slate-50">
                      {t('revision.saved.title')}
                    </h2>
                    <span className="rounded-full bg-purple-500/20 px-2.5 py-0.5 text-xs font-bold text-purple-800 dark:text-purple-200">
                      {summary.savedQuestionsCount} bookmarked
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                    {t('revision.saved.subtitle')}
                  </p>
                </div>
              </div>

              {/* Filter bar */}
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    data-testid="saved-search-input"
                    value={savedSearchQuery}
                    onChange={(e) => setSavedSearchQuery(e.target.value)}
                    placeholder="Search saved questions, notes, or tags..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs focus:border-purple-500 focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-800/60"
                  />
                </div>

                <select
                  aria-label="Filter Saved by Subject"
                  value={savedSubjectFilter}
                  onChange={(e) => setSavedSubjectFilter(e.target.value)}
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
                  aria-label="Filter Saved by Tag"
                  data-testid="saved-tag-filter"
                  value={savedTagFilter}
                  onChange={(e) => setSavedTagFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="all">All Tags</option>
                  {allDistinctTags.map((tag) => (
                    <option key={tag} value={tag}>
                      #{tag}
                    </option>
                  ))}
                </select>
              </div>

              {/* Saved Cards List */}
              {filteredSavedQuestions.length === 0 ? (
                <div
                  data-testid="saved-empty-state"
                  className="rounded-3xl border border-dashed border-slate-200/90 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <Bookmark className="mx-auto h-12 w-12 text-purple-400" />
                  <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t('revision.saved.emptyTitle')}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    {t('revision.saved.emptyDesc')}
                  </p>
                  <div className="mt-5">
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => navigate(ROUTES.practice)}
                    >
                      Open Practice Arena
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSavedQuestions.map((item) => {
                    const snap = item.questionSnapshot;
                    const isInRevision = activeNotebookQuestionIds.has(
                      item.sourceQuestionId,
                    );
                    const isRevealed = Boolean(savedRevealedIds[item.id]);
                    const noteVal =
                      savedNoteDrafts[item.sourceQuestionId] ?? item.personalNote;

                    return (
                      <div
                        key={item.id}
                        data-testid={`saved-question-card-${item.sourceQuestionId}`}
                        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-purple-600 dark:text-purple-400">
                              {snap.subjectName} • {snap.topicName}
                            </span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              {snap.difficulty}
                            </span>
                            {isInRevision ? (
                              <span
                                data-testid={`saved-in-revision-badge-${item.sourceQuestionId}`}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                In Spaced Revision
                              </span>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {!isInRevision ? (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                data-testid={`saved-add-to-revision-${item.sourceQuestionId}`}
                                onClick={() =>
                                  void addSavedQuestionToRevision(
                                    item.sourceQuestionId,
                                  )
                                }
                                className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
                              >
                                <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                                Add to Revision
                              </Button>
                            ) : null}

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              data-testid={`saved-reveal-answer-${item.sourceQuestionId}`}
                              onClick={() =>
                                setSavedRevealedIds((prev) => ({
                                  ...prev,
                                  [item.id]: !isRevealed,
                                }))
                              }
                            >
                              <Eye className="mr-1.5 h-3.5 w-3.5" />
                              {isRevealed ? 'Hide Answer' : 'View Answer'}
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              data-testid={`saved-remove-${item.sourceQuestionId}`}
                              onClick={() =>
                                void toggleSaveQuestion({ snapshot: snap })
                              }
                              title="Remove from Saved Questions"
                            >
                              <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
                            </Button>
                          </div>
                        </div>

                        {/* Statement */}
                        <p className="mt-3 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                          {snap.statement}
                        </p>

                        {/* Tags Bar */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                          <Tag className="mr-1 h-3.5 w-3.5 text-slate-400" />
                          {PREDEFINED_TAGS.map((tag) => {
                            const active = item.tags.some(
                              (t) => t.toLowerCase() === tag,
                            );
                            return (
                              <button
                                key={tag}
                                type="button"
                                data-testid={`saved-tag-chip-${item.sourceQuestionId}-${tag}`}
                                onClick={() =>
                                  void handleToggleSavedTag(
                                    item.sourceQuestionId,
                                    item.tags,
                                    tag,
                                  )
                                }
                                className={cn(
                                  'rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors',
                                  active
                                    ? 'border-purple-500 bg-purple-500/15 text-purple-700 dark:text-purple-300'
                                    : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-800',
                                )}
                              >
                                #{tag}
                              </button>
                            );
                          })}

                          {item.tags
                            .filter(
                              (t) =>
                                !PREDEFINED_TAGS.includes(
                                  t.toLowerCase() as (typeof PREDEFINED_TAGS)[number],
                                ),
                            )
                            .map((customTag) => (
                              <button
                                key={customTag}
                                type="button"
                                onClick={() =>
                                  void handleToggleSavedTag(
                                    item.sourceQuestionId,
                                    item.tags,
                                    customTag,
                                  )
                                }
                                className="rounded-md border border-purple-500 bg-purple-500/15 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300"
                              >
                                #{customTag} ×
                              </button>
                            ))}

                          <div className="ml-1 flex items-center gap-1">
                            <input
                              type="text"
                              value={
                                savedCustomTagInput[item.sourceQuestionId] ?? ''
                              }
                              onChange={(e) =>
                                setSavedCustomTagInput((prev) => ({
                                  ...prev,
                                  [item.sourceQuestionId]: e.target.value,
                                }))
                              }
                              placeholder="New tag..."
                              className="w-20 rounded-md border border-slate-200 px-2 py-0.5 text-xs dark:border-slate-800 dark:bg-slate-800"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void handleAddCustomSavedTag(
                                  item.sourceQuestionId,
                                  item.tags,
                                )
                              }
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50 dark:border-slate-800"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {/* Personal Note Editor */}
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            data-testid={`saved-note-input-${item.sourceQuestionId}`}
                            value={noteVal}
                            onChange={(e) =>
                              setSavedNoteDrafts((prev) => ({
                                ...prev,
                                [item.sourceQuestionId]: e.target.value,
                              }))
                            }
                            placeholder="Add a formula reminder or bookmark takeaway..."
                            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-testid={`saved-save-note-${item.sourceQuestionId}`}
                            onClick={() =>
                              void handleSaveSavedNote(
                                item.sourceQuestionId,
                                item.personalNote,
                              )
                            }
                          >
                            {savedSavedNoticeId === item.sourceQuestionId
                              ? 'Saved!'
                              : 'Save Note'}
                          </Button>
                        </div>

                        {/* Revealed Answer & Explanation */}
                        {isRevealed ? (
                          <div className="mt-4 space-y-2 rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/20">
                            <div>
                              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                                Correct Answer:{' '}
                              </span>
                              <span className="font-extrabold text-emerald-950 dark:text-emerald-100">
                                {formatCorrectAnswerText(snap)}
                              </span>
                            </div>
                            <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                              {snap.explanation}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 4. WEAK AREAS & INSIGHTS (Cyan/Blue accent) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'insights' && (
        <div className="space-y-6">
          {/* Weak Areas Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-cyan-300/70 bg-linear-to-r from-cyan-500/10 via-blue-500/10 to-cyan-500/5 p-5 shadow-xs dark:border-cyan-500/30 dark:bg-linear-to-r dark:from-cyan-950/40 dark:via-blue-950/30 dark:to-slate-900 sm:flex-row sm:items-center sm:p-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-600 dark:text-cyan-300">
                  <Flame className="h-4 w-4" />
                </span>
                <h2 className="text-xl font-black text-slate-900 dark:text-slate-50">
                  {t('revision.weak.title')}
                </h2>
                {summary.weakTopics.length > 0 ? (
                  <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-xs font-bold text-cyan-800 dark:text-cyan-200">
                    {summary.weakTopics.length} priority topics
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                {t('revision.weak.subtitle')}
              </p>
            </div>
          </div>

          {/* Weak Topics Cards */}
          {summary.weakTopics.length === 0 ? (
            <div
              data-testid="weak-empty-state"
              className="rounded-3xl border border-dashed border-slate-200/90 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900/60"
            >
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('revision.weak.emptyTitle')}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                {t('revision.weak.emptyDesc')}
              </p>
              <div className="mt-5">
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => navigate(ROUTES.practice)}
                >
                  Open Practice Arena
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {summary.weakTopics.map((topic) => (
                <div
                  key={topic.topicId}
                  data-testid={`weak-topic-card-${topic.topicId}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {topic.topicName}
                      </span>
                      <span className="rounded-md bg-cyan-500/10 px-2.5 py-0.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                        {topic.subjectName}
                      </span>
                    </div>

                    <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                      Why suggested: {topic.whySuggested}
                    </p>

                    <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                      <div>
                        <div className="text-[11px] text-slate-500">Mistakes</div>
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {topic.uniqueMistakeCount} (
                          {topic.repeatedMistakeCount} repeated)
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Due Now</div>
                        <div className="font-bold text-amber-600 dark:text-amber-400">
                          {topic.dueRevisionCount}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">
                          Quiz Accuracy
                        </div>
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {topic.accuracyPercentage !== null
                            ? `${topic.accuracyPercentage}%`
                            : '–'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        navigate(
                          `/app/practice/subject/${topic.globalSubjectId}/topic/${topic.topicId}`,
                        )
                      }
                      className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold"
                    >
                      <Target className="mr-1.5 h-3.5 w-3.5" />
                      {t('revision.action.practiseTopic')}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const pool = enrichedItems.filter(
                          (i) => i.entry.topicId === topic.topicId,
                        );
                        if (pool.length > 0) {
                          startSessionWithPool(
                            pool,
                            `${topic.topicName} Recall Review`,
                          );
                        } else {
                          handleSelectTab('notebook');
                          setNotebookFilters((f) => ({
                            ...f,
                            topicId: topic.topicId,
                          }));
                        }
                      }}
                    >
                      <Play className="mr-1.5 h-3.5 w-3.5" />
                      Revise Topic
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
