import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Eye,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { RevisionHeaderNav } from '@/features/revision/components/RevisionHeaderNav';
import { buildDueRevisionQueue } from '@/services/revision/revisionQueueAndCalendarEngine';
import { formatCorrectAnswerText } from '@/services/practice/answerEvaluator';
import { useRevisionStore } from '@/store/useRevisionStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';

const PREDEFINED_TAGS = ['important', 'formula', 'concept', 'revisit'] as const;

export function SavedQuestionsPage() {
  const navigate = useNavigate();

  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const schedules = useRevisionStore((s) => s.schedules);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);
  const updateSavedQuestionTagsAndNote = useRevisionStore(
    (s) => s.updateSavedQuestionTagsAndNote,
  );
  const addSavedQuestionToRevision = useRevisionStore(
    (s) => s.addSavedQuestionToRevision,
  );

  const taxonomy = usePracticeStore((s) => s.taxonomy);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  useEffect(() => {
    void hydrateRevision();
    void loadPracticeArena();
  }, [hydrateRevision, loadPracticeArena]);

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [revisionLinkFilter, setRevisionLinkFilter] = useState<
    'all' | 'in_revision' | 'not_in_revision'
  >('all');

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [customTagInput, setCustomTagInput] = useState<Record<string, string>>(
    {},
  );
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const queue = useMemo(
    () => buildDueRevisionQueue(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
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

  const filteredSaved = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSaved
      .filter((item) => {
        const inRev = activeNotebookQuestionIds.has(item.sourceQuestionId);
        if (revisionLinkFilter === 'in_revision' && !inRev) return false;
        if (revisionLinkFilter === 'not_in_revision' && inRev) return false;

        if (
          subjectFilter !== 'all' &&
          item.globalSubjectId !== subjectFilter &&
          item.studentSubjectId !== subjectFilter
        ) {
          return false;
        }
        if (topicFilter !== 'all' && item.topicId !== topicFilter) {
          return false;
        }
        if (
          tagFilter !== 'all' &&
          !item.tags.map((t) => t.toLowerCase()).includes(tagFilter)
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
  }, [
    activeSaved,
    activeNotebookQuestionIds,
    revisionLinkFilter,
    subjectFilter,
    topicFilter,
    tagFilter,
    searchQuery,
  ]);

  const handleToggleTag = async (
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

  const handleAddCustomTag = async (
    sourceQuestionId: string,
    currentTags: string[],
  ) => {
    const raw = (customTagInput[sourceQuestionId] ?? '').trim().toLowerCase();
    if (!raw) return;
    if (!currentTags.some((t) => t.toLowerCase() === raw)) {
      await updateSavedQuestionTagsAndNote(sourceQuestionId, {
        tags: [...currentTags, raw],
      });
    }
    setCustomTagInput((prev) => ({ ...prev, [sourceQuestionId]: '' }));
  };

  const handleSaveNote = async (
    sourceQuestionId: string,
    currentNote: string,
  ) => {
    const draft = noteDrafts[sourceQuestionId] ?? currentNote;
    await updateSavedQuestionTagsAndNote(sourceQuestionId, {
      personalNote: draft,
    });
    setSavedNoticeId(sourceQuestionId);
    setTimeout(() => {
      setSavedNoticeId((curr) => (curr === sourceQuestionId ? null : curr));
    }, 1800);
  };

  return (
    <PageContainer data-testid="saved-questions-page" className="space-y-6">
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={activeNotebookQuestionIds.size}
        savedCount={activeSaved.length}
      />

      {/* Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              data-testid="saved-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved questions, notes, or tags..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-800/60"
            />
          </div>

          <select
            aria-label="Filter Saved by Subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setTopicFilter('all');
            }}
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
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="all">All Tags</option>
            {allDistinctTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Saved by Revision Status"
            data-testid="saved-revision-status-filter"
            value={revisionLinkFilter}
            onChange={(e) =>
              setRevisionLinkFilter(
                e.target.value as 'all' | 'in_revision' | 'not_in_revision',
              )
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="all">All Saved Questions</option>
            <option value="in_revision">In Spaced Revision</option>
            <option value="not_in_revision">Bookmark Only (Not in Revision)</option>
          </select>
        </div>
      </div>

      {/* Saved Questions List */}
      {filteredSaved.length === 0 ? (
        <div
          data-testid="saved-empty-state"
          className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900"
        >
          <Bookmark className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            No saved questions found
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Bookmark important formulas, tricky concepts, or exam questions
            during Practice Arena sessions or on your Quiz Results page.
          </p>
          <div className="mt-4">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => navigate(ROUTES.practice)}
            >
              Open Practice Arena
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSaved.map((item) => {
            const snap = item.questionSnapshot;
            const isInRevision = activeNotebookQuestionIds.has(
              item.sourceQuestionId,
            );
            const isRevealed = Boolean(revealedIds[item.id]);
            const noteVal =
              noteDrafts[item.sourceQuestionId] ?? item.personalNote;

            return (
              <div
                key={item.id}
                data-testid={`saved-question-card-${item.sourceQuestionId}`}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {snap.subjectName} • {snap.topicName}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {snap.difficulty}
                    </span>
                    <span className="text-slate-400">
                      Saved {item.savedAt.slice(0, 10)}
                    </span>
                    {isInRevision ? (
                      <span
                        data-testid={`saved-in-revision-badge-${item.sourceQuestionId}`}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300"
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
                          void addSavedQuestionToRevision(item.sourceQuestionId)
                        }
                      >
                        <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                        Add to Revision
                      </Button>
                    ) : (
                      <Link
                        to={`/app/revision/question/notebook_${item.sourceQuestionId}`}
                        className="inline-flex items-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-slate-50 dark:border-slate-800 dark:text-indigo-400"
                      >
                        Open Revision Schedule
                      </Link>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid={`saved-reveal-answer-${item.sourceQuestionId}`}
                      onClick={() =>
                        setRevealedIds((prev) => ({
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
                      <Trash2 className="h-4 w-4 text-slate-500 hover:text-rose-600" />
                    </Button>
                  </div>
                </div>

                {/* Question Statement */}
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
                          void handleToggleTag(
                            item.sourceQuestionId,
                            item.tags,
                            tag,
                          )
                        }
                        className={cn(
                          'rounded-md border px-2 py-0.5 font-medium transition-colors',
                          active
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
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
                          void handleToggleTag(
                            item.sourceQuestionId,
                            item.tags,
                            customTag,
                          )
                        }
                        className="rounded-md border border-indigo-500 bg-indigo-500/15 px-2 py-0.5 font-medium text-indigo-700 dark:text-indigo-300"
                      >
                        #{customTag} ×
                      </button>
                    ))}

                  <div className="ml-1 flex items-center gap-1">
                    <input
                      type="text"
                      value={customTagInput[item.sourceQuestionId] ?? ''}
                      onChange={(e) =>
                        setCustomTagInput((prev) => ({
                          ...prev,
                          [item.sourceQuestionId]: e.target.value,
                        }))
                      }
                      placeholder="Add tag..."
                      className="w-24 rounded-md border border-slate-200 px-2 py-0.5 text-xs dark:border-slate-800 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void handleAddCustomTag(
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
                      setNoteDrafts((prev) => ({
                        ...prev,
                        [item.sourceQuestionId]: e.target.value,
                      }))
                    }
                    placeholder="Add a personal note, formula reminder, or shortcut..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid={`saved-save-note-${item.sourceQuestionId}`}
                    onClick={() =>
                      void handleSaveNote(
                        item.sourceQuestionId,
                        item.personalNote,
                      )
                    }
                  >
                    {savedNoticeId === item.sourceQuestionId
                      ? 'Saved!'
                      : 'Save Note'}
                  </Button>
                </div>

                {/* Revealed Answer & Explanation */}
                {isRevealed ? (
                  <div className="mt-4 space-y-2 rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <div>
                      <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                        Correct Answer:{' '}
                      </span>
                      <span className="font-bold text-emerald-950 dark:text-emerald-100">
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
    </PageContainer>
  );
}
