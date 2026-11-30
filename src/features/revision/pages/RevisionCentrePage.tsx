import { resolveEffectiveStudentUserId } from '@/services/student/localUserOwnership';
import { hasUsableAnswer } from '@/services/league/knockoutReview';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  Flame,
  Layers,
  Play,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Swords,
  Tag,
  Target,
  Trash2,
  Trophy,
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
import { MAX_KNOCKOUT_HISTORY_COUNT } from '@/services/league/leagueRepository';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { useLeagueStore } from '@/store/useLeagueStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { canAccessAdvancedWeakAreaInsights } from '@/services/membership/membershipGates';
import {
  FREE_VISIBLE_WEAK_TOPICS_LIMIT,
  PRO_VISIBLE_WEAK_TOPICS_LIMIT,
} from '@/services/membership/membershipPolicy';
import { ProBadge } from '@/components/membership/ProBadge';
import { ProFeatureCard } from '@/components/membership/ProFeatureCard';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils/cn';
import type {
  EnrichedNotebookItem,
  MistakeNotebookFilterState,
  MistakeNotebookSortOption,
  QuestionDifficulty,
  QuizQuestionSnapshot,
} from '@/types/domain';
import type { KnockoutMatchRecord } from '@/types/league';

const PREDEFINED_TAGS = ['important', 'formula', 'concept', 'revisit'] as const;

interface KnockoutWrongQuestionItem {
  matchId: string;
  matchDate: string;
  opponentName: string;
  questionIndex: number;
  snapshot: QuizQuestionSnapshot;
  selectedOptionId: string | null;
  selectedOptionText: string;
  correctOptionText: string;
  responseTimeMs: number;
}

function getLocalizedStatement(snap: QuizQuestionSnapshot, lang: string): string {
  return lang === 'hi' && snap.statementHi ? snap.statementHi : snap.statement;
}

function getLocalizedExplanation(snap: QuizQuestionSnapshot, lang: string): string {
  return lang === 'hi' && snap.explanationHi
    ? snap.explanationHi
    : snap.explanation;
}

function getLocalizedSubjectName(
  item: { subjectName: string; subjectNameHi?: string },
  lang: string,
): string {
  return lang === 'hi' && item.subjectNameHi
    ? item.subjectNameHi
    : item.subjectName;
}

function getLocalizedTopicName(
  item: { topicName: string; topicNameHi?: string },
  lang: string,
): string {
  return lang === 'hi' && item.topicNameHi ? item.topicNameHi : item.topicName;
}

function buildEnrichedItemFromKnockoutWrong(
  wrong: KnockoutWrongQuestionItem,
  existingEnrichedMap: Map<string, EnrichedNotebookItem>,
): EnrichedNotebookItem {
  const existing = existingEnrichedMap.get(wrong.snapshot.questionId);
  if (existing) return {...existing, entry:{...existing.entry,questionSnapshot:wrong.snapshot}};

  const todayIso = new Date().toISOString();
  const todayDate = todayIso.slice(0, 10);
  return {
    entry: {
      id: `knockout_rev_${wrong.matchId}_${wrong.snapshot.questionId}`,
      userId: 'demo-student',
      sourceQuestionId: wrong.snapshot.questionId,
      questionSnapshot: wrong.snapshot,
      sourceAttemptId: wrong.matchId,
      sourceAttemptItemId: null,
      studentSubjectId: null,
      globalSubjectId: wrong.snapshot.subjectId || 'mathematics',
      topicId: wrong.snapshot.topicId || 'speed-maths',
      subtopicId: wrong.snapshot.subtopicId || null,
      examIds: [],
      difficulty: wrong.snapshot.difficulty,
      questionType: wrong.snapshot.type,
      captureSource: 'auto_incorrect',
      firstMistakenAt: wrong.matchDate || todayIso,
      lastMistakenAt: wrong.matchDate || todayIso,
      mistakeCount: 1,
      lastAttemptedAt: wrong.matchDate || todayIso,
      lastSubmittedAnswer: wrong.selectedOptionId
        ? {
            kind: 'single_choice',
            selectedOptionId: wrong.selectedOptionId,
          }
        : null,
      formattedLastSubmittedAnswer: wrong.selectedOptionText,
      latestEvaluationStatus: 'incorrect',
      mistakeHistory: [],
      personalNote: '',
      isBookmarked: false,
      scheduleId: `knockout_sched_${wrong.snapshot.questionId}`,
      createdAt: todayIso,
      updatedAt: todayIso,
      archivedAt: null,
    },
    schedule: {
      id: `knockout_sched_${wrong.snapshot.questionId}`,
      notebookEntryId: `knockout_rev_${wrong.matchId}_${wrong.snapshot.questionId}`,
      sourceQuestionId: wrong.snapshot.questionId,
      currentIntervalIndex: 0,
      intervalDays: 1,
      dueDate: todayDate,
      snoozedUntilDate: null,
      lastReviewedAt: null,
      reviewCount: 0,
      consecutiveSuccessfulReviews: 0,
      lastReviewOutcome: null,
      status: 'due',
      reviewHistory: [],
      createdAt: todayIso,
      updatedAt: todayIso,
    },
    effectiveStatus: 'due',
    isOverdue: false,
    isDueToday: true,
    isDueTomorrow: false,
    daysFromToday: 0,
    savedEntry: null,
  };
}

export function RevisionCentrePage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const preferences = useRevisionStore((s) => s.preferences);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);
  const revisionHydrated = useRevisionStore(s=>s.isHydrated);
  const repairKnockoutSnapshots = useRevisionStore(s=>s.repairKnockoutSnapshots);

  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);
  const updateSavedQuestionTagsAndNote = useRevisionStore(
    (s) => s.updateSavedQuestionTagsAndNote,
  );
  const addSavedQuestionToRevision = useRevisionStore(
    (s) => s.addSavedQuestionToRevision,
  );

  const attempts = usePracticeStore((s) => s.attempts);
  const taxonomy = usePracticeStore((s) => s.taxonomy);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  const recentMatches = useLeagueStore((s) => s.recentMatches);
  const hydrateLeagueHub = useLeagueStore((s) => s.hydrateLeagueHub);

  useEffect(() => {
    void hydrateRevision();
    void loadPracticeArena();
    void hydrateLeagueHub();
  }, [hydrateRevision, loadPracticeArena, hydrateLeagueHub]);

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
  const effectiveTier = useMembershipStore((s) => s.entitlements.effectiveTier);
  const isProInsightsAllowed = canAccessAdvancedWeakAreaInsights(effectiveTier);
  const maxVisibleWeakTopics = isProInsightsAllowed
    ? PRO_VISIBLE_WEAK_TOPICS_LIMIT
    : FREE_VISIBLE_WEAK_TOPICS_LIMIT;

  // Active unsolved items in Mistake Notebook
  const activeUnsolvedItems = useMemo(
    () =>
      enrichedItems.filter(
        (item) =>
          item.effectiveStatus !== 'archived' &&
          item.effectiveStatus !== 'mastered',
      ),
    [enrichedItems],
  );

  const existingEnrichedByQuestionId = useMemo(() => {
    const map = new Map<string, EnrichedNotebookItem>();
    for (const item of enrichedItems) {
      map.set(item.entry.sourceQuestionId, item);
    }
    return map;
  }, [enrichedItems]);

  // Latest max 7 completed 1v1 Knockout matches
  const latestKnockoutMatches: KnockoutMatchRecord[] = useMemo(
    () =>
      recentMatches
        .filter((m) => m.status === 'completed')
        .sort((a, b) => {
          const aTime = new Date(a.endedAt ?? a.createdAt).getTime();
          const bTime = new Date(b.endedAt ?? b.createdAt).getTime();
          return bTime - aTime;
        })
        .slice(0, MAX_KNOCKOUT_HISTORY_COUNT),
    [recentMatches],
  );

  useEffect(() => {
    if (!revisionHydrated) return;
    const userId = resolveEffectiveStudentUserId();
    const snapshots = new Map<string,QuizQuestionSnapshot>();
    for (const match of latestKnockoutMatches) {
      if (match.participantOneId !== userId) continue;
      for (const snapshot of match.questionSnapshots) {
        if (hasUsableAnswer(snapshot)) snapshots.set(snapshot.questionId,snapshot);
      }
    }
    void repairKnockoutSnapshots(userId,snapshots).catch(err=>console.warn('[revision] Answer repair unavailable:',err));
  }, [latestKnockoutMatches,revisionHydrated,repairKnockoutSnapshots]);

  // Extract wrong or unanswered questions per match across the latest 7 matches
  const knockoutMistakesByMatch = useMemo(() => {
    const map = new Map<string, KnockoutWrongQuestionItem[]>();
    for (const match of latestKnockoutMatches) {
      const answerByIdx = new Map(
        match.participantOneAnswers.map((a) => [a.questionIndex, a]),
      );
      const wrongList: KnockoutWrongQuestionItem[] = [];
      match.questionSnapshots.forEach((snap, idx) => {
        if (!hasUsableAnswer(snap)) return;
        const ans = answerByIdx.get(idx);
        const isCorrect = Boolean(ans?.isCorrect);
        if (!isCorrect) {
          const selectedOpt = snap.options.find(
            (o) => o.id === ans?.selectedOptionId,
          );
          const optText = selectedOpt
            ? language === 'hi' && selectedOpt.textHi
              ? selectedOpt.textHi
              : selectedOpt.text
            : ans?.selectedOptionId
              ? ans.selectedOptionId
              : t('revision.knockout.timedOut');
          wrongList.push({
            matchId: match.id,
            matchDate: match.endedAt ?? match.createdAt,
            opponentName: match.participantTwoStudentId,
            questionIndex: idx,
            snapshot: snap,
            selectedOptionId: ans?.selectedOptionId ?? null,
            selectedOptionText: optText,
            correctOptionText: formatCorrectAnswerText(snap, language),
            responseTimeMs: ans?.responseTimeMs ?? 0,
          });
        }
      });
      map.set(match.id, wrongList);
    }
    return map;
  }, [latestKnockoutMatches, language, t]);

  const allKnockoutWrongItems = useMemo(() => {
    const seenQuestionIds = new Set<string>();
    const list: KnockoutWrongQuestionItem[] = [];
    for (const match of latestKnockoutMatches) {
      const items = knockoutMistakesByMatch.get(match.id) ?? [];
      for (const item of items) {
        if (!seenQuestionIds.has(item.snapshot.questionId)) {
          seenQuestionIds.add(item.snapshot.questionId);
          list.push(item);
        }
      }
    }
    return list;
  }, [latestKnockoutMatches, knockoutMistakesByMatch]);

  // Path-based fallback tab if URL is /app/revision/saved or /app/revision/insights
  const pathFallbackTab: RevisionTabId | null = useMemo(() => {
    if (location.pathname.startsWith(ROUTES.revisionSaved)) return 'saved';
    if (location.pathname.startsWith(ROUTES.revisionInsights))
      return 'insights';
    if (location.pathname.startsWith(ROUTES.revisionNotebook))
      return 'notebook';
    return null;
  }, [location.pathname]);

  // Smart default tab logic:
  // 1. Mistake Notebook if mistakes exist
  // 2. 1v1 Knockout History if matches exist
  // 3. Saved Questions if saved questions exist
  // 4. Fallback to Mistake Notebook
  const smartDefaultTab: RevisionTabId = useMemo(() => {
    if (summary.activeMistakesCount > 0) return 'notebook';
    if (latestKnockoutMatches.length > 0) return 'knockout';
    if (summary.savedQuestionsCount > 0) return 'saved';
    return 'notebook';
  }, [
    summary.activeMistakesCount,
    latestKnockoutMatches.length,
    summary.savedQuestionsCount,
  ]);

  const rawTabParam = searchParams.get('tab');
  const activeTab: RevisionTabId =
    rawTabParam === 'knockout' ||
    rawTabParam === 'saved' ||
    rawTabParam === 'insights' ||
    rawTabParam === 'notebook'
      ? rawTabParam
      : (pathFallbackTab ?? smartDefaultTab);

  const scrollToTabContent = () => {
    setTimeout(() => {
      const el = document.getElementById('revision-tab-content');
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleSelectTab = (tab: RevisionTabId) => {
    setSessionActive(false);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
    scrollToTabContent();
  };

  // -------------------------------------------------------------
  // Recall Session State
  // -------------------------------------------------------------
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionItems, setSessionItems] = useState<EnrichedNotebookItem[]>([]);
  const [sessionTitle, setSessionTitle] = useState('');

  const startSessionWithPool = (
    pool: EnrichedNotebookItem[],
    title?: string,
  ) => {
    const ready = pool.filter(item=>hasUsableAnswer(item.entry.questionSnapshot));
    if (ready.length === 0) return;
    setSessionItems(ready);
    setSessionTitle(title || t('revision.session.defaultTitle'));
    setSessionActive(true);
    scrollToTabContent();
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
      subjectId: searchParams.get('subjectId') || 'all',
      topicId: searchParams.get('topicId') || 'all',
      subtopicId: 'all',
      examId: 'all',
      difficulty: 'all',
      questionType: 'all',
      status: 'all_active',
      repeatedOnly: false,
      bookmarkedOnly: false,
      hasNotesOnly: false,
      sortBy: 'most_recent_mistake',
    }));

  // Sync URL filter parameters (?subjectId=..., ?topicId=..., ?questionId=..., ?autostart=1)
  useEffect(() => {
    const qSubjectId = searchParams.get('subjectId');
    const qTopicId = searchParams.get('topicId');
    const qQuestionId = searchParams.get('questionId');
    const qAutostart = searchParams.get('autostart');

    if (qSubjectId || qTopicId) {
      setNotebookFilters((prev) => ({
        ...prev,
        subjectId: qSubjectId || prev.subjectId,
        topicId: qTopicId || prev.topicId,
      }));
    }

    if (
      qAutostart === '1' &&
      activeUnsolvedItems.length > 0 &&
      !sessionActive
    ) {
      let pool = activeUnsolvedItems;
      if (qQuestionId) {
        pool = pool.filter((i) => i.entry.sourceQuestionId === qQuestionId);
      } else if (qTopicId) {
        pool = pool.filter((i) => i.entry.topicId === qTopicId);
      } else if (qSubjectId) {
        pool = pool.filter(
          (i) =>
            i.entry.globalSubjectId === qSubjectId ||
            i.entry.studentSubjectId === qSubjectId,
        );
      }

      if (pool.length > 0) {
        setSessionItems(
          pool.slice(0, preferences.preferredSessionQuestionCount || 10),
        );
        setSessionTitle(t('revision.session.defaultTitle'));
        setSessionActive(true);
      }

      const cleaned = new URLSearchParams(searchParams);
      cleaned.delete('autostart');
      setSearchParams(cleaned, { replace: true });
    }
  }, [
    searchParams,
    setSearchParams,
    activeUnsolvedItems,
    preferences.preferredSessionQuestionCount,
    sessionActive,
    t,
  ]);

  const filteredNotebookItems = useMemo(
    () => filterAndSortNotebookItems(enrichedItems, notebookFilters),
    [enrichedItems, notebookFilters],
  );

  // -------------------------------------------------------------
  // 1v1 Knockout History State
  // -------------------------------------------------------------
  const [expandedMatchIds, setExpandedMatchIds] = useState<
    Record<string, boolean>
  >({});

  const toggleMatchExpanded = (matchId: string) => {
    setExpandedMatchIds((prev) => ({
      ...prev,
      [matchId]: prev[matchId] !== undefined ? !prev[matchId] : false,
    }));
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
        activeUnsolvedItems.map((item) => item.entry.sourceQuestionId),
      ),
    [activeUnsolvedItems],
  );

  const activeSaved = useMemo(
    () => savedQuestions.filter((s) => !s.archivedAt),
    [savedQuestions],
  );

  const savedQuestionIdsSet = useMemo(
    () => new Set(activeSaved.map((s) => s.sourceQuestionId)),
    [activeSaved],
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
            item.questionSnapshot.statementHi ?? '',
            item.questionSnapshot.explanation,
            item.questionSnapshot.explanationHi ?? '',
            item.questionSnapshot.subjectName,
            item.questionSnapshot.subjectNameHi ?? '',
            item.questionSnapshot.topicName,
            item.questionSnapshot.topicNameHi ?? '',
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

  const setEngagementContext = useEngagementContextStore(
    (s) => s.setEngagementContext,
  );
  const clearEngagementContext = useEngagementContextStore(
    (s) => s.clearEngagementContext,
  );

  useEffect(() => {
    if (sessionActive) return;
    const taxSubjId =
      activeTab === 'notebook' && notebookFilters.subjectId !== 'all'
        ? notebookFilters.subjectId
        : activeTab === 'saved' && savedSubjectFilter !== 'all'
          ? savedSubjectFilter
          : null;

    setEngagementContext({
      route: '/app/revision',
      sourceType: 'revision',
      subjectId: null,
      taxonomySubjectId: taxSubjId,
      topicId: null,
      questionId: null,
      isLoading: false,
      isPostSubmitSummary: false,
    });
  }, [
    sessionActive,
    activeTab,
    notebookFilters.subjectId,
    savedSubjectFilter,
    setEngagementContext,
  ]);

  useEffect(() => {
    return () => {
      clearEngagementContext('/app/revision');
    };
  }, [clearEngagementContext]);

  const totalCapturedMistakes = summary.totalUniqueMistakes;
  const masteryResolutionPercent =
    totalCapturedMistakes > 0
      ? Math.round((summary.solvedMistakesCount / totalCapturedMistakes) * 100)
      : 0;

  const getDifficultyLabel = (diff: QuestionDifficulty) => {
    if (diff === 'easy') return t('revision.filter.easy');
    if (diff === 'hard') return t('revision.filter.hard');
    return t('revision.filter.medium');
  };

  return (
    <PageContainer data-testid="revision-centre-page" className="space-y-6">
      <div data-tour-target="revision.header-nav">
        <RevisionHeaderNav
          dueAndOverdueCount={queue.totalDueAndOverdueCount}
          notebookCount={summary.activeMistakesCount}
          knockoutCount={latestKnockoutMatches.length}
          savedCount={summary.savedQuestionsCount}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
        />
      </div>

      <div
        id="revision-tab-content"
        data-tour-target="revision.tab-content"
        className="scroll-mt-20"
      >
        {/* ------------------------------------------------------------- */}
        {/* 1. MISTAKE NOTEBOOK (Rose/Coral accent) */}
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
                {/* Mistake Notebook Banner with Recall Session Trigger */}
                <div className="flex flex-col justify-between gap-4 rounded-3xl border border-rose-300/70 bg-linear-to-r from-rose-500/10 via-pink-500/10 to-rose-500/5 p-5 shadow-xs dark:border-rose-500/30 dark:bg-linear-to-r dark:from-rose-950/40 dark:via-pink-950/30 dark:to-slate-900 sm:flex-row sm:items-center sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/20 text-rose-600 dark:text-rose-300">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <h2 className="text-xl font-black text-foreground">
                        {t('revision.mistakes.title')}
                      </h2>
                      <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:text-rose-200">
                        {t('revision.mistakes.activeBadge', {
                          count: summary.activeMistakesCount,
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                      {t('revision.mistakes.subtitle')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      data-testid="due-page-start-session-btn"
                      disabled={filteredNotebookItems.length === 0}
                      onClick={() =>
                        startSessionWithPool(
                          filteredNotebookItems.slice(
                            0,
                            preferences.preferredSessionQuestionCount || 10,
                          ),
                          t('revision.session.defaultTitle'),
                        )
                      }
                      className="gap-1.5 bg-rose-600 font-bold text-white hover:bg-rose-700"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      <span>{t('revision.action.startRecallSession')}</span>
                      {filteredNotebookItems.length > 0 ? (
                        <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[11px]">
                          {Math.min(
                            filteredNotebookItems.length,
                            preferences.preferredSessionQuestionCount || 10,
                          )}
                        </span>
                      ) : null}
                    </Button>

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
                      {t('revision.action.repeatedFilter', {
                        count: summary.repeatedMistakesCount,
                      })}
                    </Button>
                  </div>
                </div>

                {/* Search & Filter Controls */}
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs ">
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
                      placeholder={t('revision.searchPlaceholder')}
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
                    className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium "
                  >
                    <option value="all">
                      {t('revision.filterAllSubjects')}
                    </option>
                    {taxonomy.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {language === 'hi' && s.nameHi ? s.nameHi : s.name}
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
                        difficulty: e.target.value as
                          | QuestionDifficulty
                          | 'all',
                      }))
                    }
                    className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium "
                  >
                    <option value="all">
                      {t('revision.filter.allDifficulties')}
                    </option>
                    <option value="easy">{t('revision.filter.easy')}</option>
                    <option value="medium">
                      {t('revision.filter.medium')}
                    </option>
                    <option value="hard">{t('revision.filter.hard')}</option>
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
                    className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium "
                  >
                    <option value="most_recent_mistake">
                      {t('revision.filter.sortMostRecent')}
                    </option>
                    <option value="highest_mistake_count">
                      {t('revision.filter.sortMostMistaken')}
                    </option>
                    <option value="difficulty_desc">
                      {t('revision.filter.sortHighestDifficulty')}
                    </option>
                  </select>
                </div>

                {/* Mistake Question Cards */}
                {filteredNotebookItems.length === 0 ? (
                  <div
                    data-testid="notebook-empty-state"
                    className="rounded-3xl border border-dashed border-border bg-surface/90 p-10 text-center "
                  >
                    <BookOpen className="mx-auto h-12 w-12 text-rose-400" />
                    <h3 className="mt-3 text-lg font-bold text-foreground">
                      {t('revision.mistakes.emptyTitle')}
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                      {t('revision.mistakes.emptyDesc')}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => navigate(ROUTES.subjects)}
                      >
                        {t('revision.action.practiceSubjects')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleSelectTab('knockout')}
                      >
                        {t('revision.action.viewKnockoutHistory')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredNotebookItems.map((item) => {
                      const { entry } = item;
                      const snap = entry.questionSnapshot;
                      const isSaved = savedQuestionIdsSet.has(
                        entry.sourceQuestionId,
                      );

                      return (
                        <div
                          key={entry.id}
                          data-testid={`notebook-entry-card-${entry.sourceQuestionId}`}
                          className="rounded-2xl border border-border bg-surface p-5 shadow-xs transition-shadow hover:shadow-sm "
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
                                {getLocalizedSubjectName(snap, language)} •{' '}
                                {getLocalizedTopicName(snap, language)}
                              </span>

                              <span className="rounded-md bg-slate-100 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                {getDifficultyLabel(entry.difficulty)}
                              </span>
                            </div>

                            {/* Only 2 buttons in Mistake Notebook: Revise Now & Save */}
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                data-testid={`notebook-revise-now-${entry.sourceQuestionId}`}
                                onClick={() =>
                                  startSessionWithPool(
                                    [item],
                                    t('revision.session.defaultTitle'),
                                  )
                                }
                                className="bg-rose-500 font-bold text-white hover:bg-rose-600"
                              >
                                <Play className="mr-1 h-3.5 w-3.5 fill-white" />
                                {t('revision.action.reviseNow')}
                              </Button>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                data-testid={`notebook-save-${entry.sourceQuestionId}`}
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
                                    isSaved &&
                                      'fill-purple-600 text-purple-600',
                                  )}
                                />
                                {isSaved
                                  ? t('revision.action.saved')
                                  : t('revision.action.save')}
                              </Button>
                            </div>
                          </div>

                          {/* Statement */}
                          <p className="mt-3 text-sm font-medium leading-relaxed text-foreground">
                            {getLocalizedStatement(snap, language)}
                          </p>

                          {/* Previous wrong answer display */}
                          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                            {t('revision.mistakes.previousAnswer')}{' '}
                            <strong className="text-rose-600 dark:text-rose-400">
                              {entry.formattedLastSubmittedAnswer ||
                                t('revision.mistakes.unanswered')}
                            </strong>
                          </div>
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
        {/* 2. 1V1 KNOCKOUT HISTORY & WRONG QUESTIONS REVISION */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'knockout' && (
          <div className="space-y-6" data-testid="revision-knockout-section">
            {sessionActive && sessionItems.length > 0 ? (
              <RevisionRecallSessionView
                items={sessionItems}
                sessionTitle={sessionTitle}
                onFinishSession={handleFinishSession}
              />
            ) : (
              <div className="space-y-5">
                {/* 1v1 Knockout History Header Banner */}
                <div className="flex flex-col justify-between gap-4 rounded-3xl border border-amber-300/70 bg-linear-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 p-5 shadow-xs dark:border-amber-500/30 dark:bg-linear-to-r dark:from-amber-950/40 dark:via-orange-950/30 dark:to-slate-900 sm:flex-row sm:items-center sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-300">
                        <Swords className="h-4 w-4" />
                      </span>
                      <h2 className="text-xl font-black text-foreground">
                        {t('revision.knockout.title')}
                      </h2>
                      <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-200">
                        {t('revision.knockout.latestMatchesBadge', {
                          count: latestKnockoutMatches.length,
                          max: MAX_KNOCKOUT_HISTORY_COUNT,
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                      {t('revision.knockout.subtitle', {
                        max: MAX_KNOCKOUT_HISTORY_COUNT,
                      })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      data-testid="knockout-revise-all-wrong-btn"
                      disabled={allKnockoutWrongItems.length === 0}
                      onClick={() =>
                        startSessionWithPool(
                          allKnockoutWrongItems.map((w) =>
                            buildEnrichedItemFromKnockoutWrong(
                              w,
                              existingEnrichedByQuestionId,
                            ),
                          ),
                          t('revision.knockout.title'),
                        )
                      }
                      className="gap-1.5 bg-linear-to-r from-amber-500 to-orange-500 font-bold text-white shadow-sm hover:from-amber-600 hover:to-orange-600"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      <span>
                        {t('revision.action.reviseAllWrong', {
                          count: allKnockoutWrongItems.length,
                        })}
                      </span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(ROUTES.practice)}
                    >
                      <Swords className="mr-1.5 h-3.5 w-3.5" />
                      {t('revision.action.playKnockout')}
                    </Button>
                  </div>
                </div>

                {/* Match History List (Max 7) */}
                {latestKnockoutMatches.length === 0 ? (
                  <div
                    data-testid="knockout-history-empty"
                    className="rounded-3xl border border-dashed border-border bg-surface/90 p-10 text-center "
                  >
                    <Swords className="mx-auto h-12 w-12 text-amber-500" />
                    <h3 className="mt-3 text-lg font-bold text-foreground">
                      {t('revision.knockout.emptyTitle')}
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                      {t('revision.knockout.emptyDesc')}
                    </p>
                    <div className="mt-5">
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => navigate(ROUTES.practice)}
                      >
                        {t('revision.action.enterLeagueArena')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {latestKnockoutMatches.map((match, matchIdx) => {
                      const p1 = match.finalSummary?.playerOne;
                      const p2 = match.finalSummary?.playerTwo;
                      const outcome = match.outcomeForPlayerOne ?? 'draw';
                      const wrongItems =
                        knockoutMistakesByMatch.get(match.id) ?? [];
                      const reviewUnavailable = match.questionSnapshots.length !== match.questionIds.length || !match.questionSnapshots.length || match.questionSnapshots.some(q=>!hasUsableAnswer(q));
                      // Expand first match by default if it has wrong questions
                      const isExpanded =
                        expandedMatchIds[match.id] !== undefined
                          ? expandedMatchIds[match.id]
                          : matchIdx === 0;
                      const playedDate = new Date(
                        match.endedAt ?? match.createdAt,
                      ).toLocaleString(language === 'hi' ? 'hi-IN' : undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <div
                          key={match.id}
                          data-testid={`knockout-history-card-${match.id}`}
                          className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-shadow hover:shadow-sm "
                        >
                          {/* Match Summary Row */}
                          <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                            <div className="flex flex-wrap items-center gap-3">
                              <span
                                className={cn(
                                  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-black uppercase',
                                  outcome === 'win'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : outcome === 'loss'
                                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                                )}
                              >
                                {outcome === 'win'
                                  ? t('revision.knockout.win')
                                  : outcome === 'loss'
                                    ? t('revision.knockout.loss')
                                    : t('revision.knockout.draw')}
                              </span>

                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-black text-foreground sm:text-base">
                                    vs {match.participantTwoStudentId}
                                  </span>
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                    {match.participantTwoTier} (
                                    {match.participantTwoRating})
                                  </span>
                                  {p1 ? (
                                    <span
                                      className={cn(
                                        'rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums',
                                        p1.ratingDelta >= 0
                                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                                      )}
                                    >
                                      {p1.ratingDelta >= 0
                                        ? `+${p1.ratingDelta}`
                                        : p1.ratingDelta}{' '}
                                      RP
                                    </span>
                                  ) : null}
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    {t('revision.knockout.score')}{' '}
                                    {p1?.correctCount ?? 0} –{' '}
                                    {p2?.correctCount ?? 0}
                                  </span>
                                  <span>•</span>
                                  <span>
                                    {t('revision.knockout.accuracy')}{' '}
                                    {p1 && p1.attemptedCount > 0
                                      ? `${Math.round((p1.correctCount / p1.attemptedCount) * 100)}%`
                                      : '0%'}
                                  </span>
                                  <span>•</span>
                                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                                    {reviewUnavailable ? (language==='hi'?'उत्तर अभी उपलब्ध नहीं हैं':'Answers temporarily unavailable') : t('revision.knockout.wrongMissed', {count:wrongItems.length})}
                                  </span>
                                  <span>•</span>
                                  <span>{playedDate}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {reviewUnavailable ? <Button variant="outline" size="sm" onClick={()=>void hydrateLeagueHub()}>{language==='hi'?'उत्तर लोड करें':'Retry loading answers'}</Button> : wrongItems.length > 0 ? (
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  data-testid={`knockout-revise-match-btn-${match.id}`}
                                  onClick={() =>
                                    startSessionWithPool(
                                      wrongItems.map((w) =>
                                        buildEnrichedItemFromKnockoutWrong(
                                          w,
                                          existingEnrichedByQuestionId,
                                        ),
                                      ),
                                      `vs ${match.participantTwoStudentId}`,
                                    )
                                  }
                                  className="bg-amber-500 font-bold text-white hover:bg-amber-600"
                                >
                                  <Play className="mr-1 h-3.5 w-3.5 fill-white" />
                                  {t('revision.action.reviseMistakesCount', {
                                    count: wrongItems.length,
                                  })}
                                </Button>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {t('revision.knockout.flawlessMatch')}
                                </span>
                              )}

                              {wrongItems.length > 0 ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleMatchExpanded(match.id)}
                                >
                                  {isExpanded ? (
                                    <>
                                      <ChevronUp className="mr-1 h-4 w-4" />
                                      {t('revision.action.hideQuestions')}
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="mr-1 h-4 w-4" />
                                      {t('revision.action.viewQuestions', {
                                        count: wrongItems.length,
                                      })}
                                    </>
                                  )}
                                </Button>
                              ) : null}
                            </div>
                          </div>

                          {/* Expandable Wrong Questions List for this Match */}
                          {isExpanded && wrongItems.length > 0 ? (
                            <div className="divide-y divide-slate-200/70 border-t border-slate-200/80 bg-slate-50/50 dark:divide-slate-800/70 dark:border-slate-800 dark:bg-slate-950/40">
                              {wrongItems.map((wrong) => {
                                const isSaved = savedQuestionIdsSet.has(
                                  wrong.snapshot.questionId,
                                );
                                return (
                                  <div
                                    key={`${match.id}_${wrong.snapshot.questionId}`}
                                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start"
                                  >
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                      <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-bold text-amber-800 dark:text-amber-300">
                                          Q{wrong.questionIndex + 1}
                                        </span>
                                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                                          {getLocalizedSubjectName(
                                            wrong.snapshot,
                                            language,
                                          )}{' '}
                                          •{' '}
                                          {getLocalizedTopicName(
                                            wrong.snapshot,
                                            language,
                                          )}
                                        </span>
                                        <span className="rounded-md bg-slate-200/70 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                          {getDifficultyLabel(
                                            wrong.snapshot.difficulty,
                                          )}
                                        </span>
                                      </div>

                                      <p className="text-sm font-semibold text-foreground">
                                        {getLocalizedStatement(
                                          wrong.snapshot,
                                          language,
                                        )}
                                      </p>

                                      <div className="flex flex-wrap items-center gap-4 text-xs">
                                        <span>
                                          {t('revision.knockout.yourAnswer')}{' '}
                                          <strong className="text-rose-600 dark:text-rose-400">
                                            {wrong.selectedOptionText}
                                          </strong>
                                        </span>
                                        <span>
                                          {t('revision.knockout.correctAnswer')}{' '}
                                          <strong className="text-emerald-600 dark:text-emerald-400">
                                            {wrong.correctOptionText}
                                          </strong>
                                        </span>
                                      </div>

                                      {wrong.snapshot.explanation ? (
                                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                          {getLocalizedExplanation(
                                            wrong.snapshot,
                                            language,
                                          )}
                                        </p>
                                      ) : null}
                                    </div>

                                    {/* Only 2 buttons in 1v1 Knockout History: Practice & Save */}
                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                      <Button
                                        type="button"
                                        variant="primary"
                                        size="sm"
                                        data-testid={`knockout-practice-question-${wrong.snapshot.questionId}`}
                                        onClick={() =>
                                          startSessionWithPool(
                                            [
                                              buildEnrichedItemFromKnockoutWrong(
                                                wrong,
                                                existingEnrichedByQuestionId,
                                              ),
                                            ],
                                            t('revision.session.defaultTitle'),
                                          )
                                        }
                                        className="bg-amber-500 font-bold text-white hover:bg-amber-600"
                                      >
                                        <Play className="mr-1 h-3 w-3 fill-white" />
                                        {t('revision.action.practice')}
                                      </Button>

                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        data-testid={`knockout-save-question-${wrong.snapshot.questionId}`}
                                        onClick={() =>
                                          void toggleSaveQuestion({
                                            snapshot: wrong.snapshot,
                                            sourceAttemptId: match.id,
                                          })
                                        }
                                      >
                                        <Bookmark
                                          className={cn(
                                            'mr-1 h-3.5 w-3.5',
                                            isSaved &&
                                              'fill-purple-600 text-purple-600',
                                          )}
                                        />
                                        {isSaved
                                          ? t('revision.action.saved')
                                          : t('revision.action.save')}
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })}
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-500/20 text-purple-600 dark:text-purple-300">
                        <Bookmark className="h-4 w-4" />
                      </span>
                      <h2 className="text-xl font-black text-foreground">
                        {t('revision.saved.title')}
                      </h2>
                      <span className="rounded-full bg-purple-500/20 px-2.5 py-0.5 text-xs font-bold text-purple-800 dark:text-purple-200">
                        {t('revision.saved.bookmarkedBadge', {
                          count: summary.savedQuestionsCount,
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                      {t('revision.saved.persistedHint')}
                    </p>
                  </div>
                </div>

                {/* Filter bar */}
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs ">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      data-testid="saved-search-input"
                      value={savedSearchQuery}
                      onChange={(e) => setSavedSearchQuery(e.target.value)}
                      placeholder={t('revision.filter.searchSavedPlaceholder')}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs focus:border-purple-500 focus:bg-white focus:outline-hidden dark:border-slate-800 dark:bg-slate-800/60"
                    />
                  </div>

                  <select
                    aria-label="Filter Saved by Subject"
                    value={savedSubjectFilter}
                    onChange={(e) => setSavedSubjectFilter(e.target.value)}
                    className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium "
                  >
                    <option value="all">
                      {t('revision.filterAllSubjects')}
                    </option>
                    {taxonomy.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {language === 'hi' && s.nameHi ? s.nameHi : s.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter Saved by Tag"
                    data-testid="saved-tag-filter"
                    value={savedTagFilter}
                    onChange={(e) => setSavedTagFilter(e.target.value)}
                    className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium "
                  >
                    <option value="all">{t('revision.filter.allTags')}</option>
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
                    className="rounded-3xl border border-dashed border-border bg-surface/90 p-10 text-center "
                  >
                    <Bookmark className="mx-auto h-12 w-12 text-purple-400" />
                    <h3 className="mt-3 text-lg font-bold text-foreground">
                      {t('revision.saved.emptyTitle')}
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                      {t('revision.saved.emptyDesc')}
                    </p>
                    <div className="mt-5">
                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => navigate(ROUTES.subjects)}
                      >
                        {t('revision.action.practiceSubjects')}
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
                        savedNoteDrafts[item.sourceQuestionId] ??
                        item.personalNote;

                      return (
                        <div
                          key={item.id}
                          data-testid={`saved-question-card-${item.sourceQuestionId}`}
                          className="rounded-2xl border border-border bg-surface p-5 shadow-xs transition-shadow hover:shadow-sm "
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-purple-600 dark:text-purple-400">
                                {getLocalizedSubjectName(snap, language)} •{' '}
                                {getLocalizedTopicName(snap, language)}
                              </span>
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                {getDifficultyLabel(snap.difficulty)}
                              </span>
                              {isInRevision ? (
                                <span
                                  data-testid={`saved-in-revision-badge-${item.sourceQuestionId}`}
                                  className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  {t('revision.action.inRevision')}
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
                                  className="bg-purple-600 font-bold text-white hover:bg-purple-700"
                                >
                                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                                  {t('revision.action.addToRevision')}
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
                                {isRevealed
                                  ? t('revision.action.hideAnswer')
                                  : t('revision.action.viewAnswer')}
                              </Button>

                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                data-testid={`saved-remove-${item.sourceQuestionId}`}
                                onClick={() =>
                                  void toggleSaveQuestion({ snapshot: snap })
                                }
                                title={t('revision.action.removeSaved')}
                              >
                                <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
                              </Button>
                            </div>
                          </div>

                          {/* Statement */}
                          <p className="mt-3 text-sm font-medium leading-relaxed text-foreground">
                            {getLocalizedStatement(snap, language)}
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
                                  savedCustomTagInput[item.sourceQuestionId] ??
                                  ''
                                }
                                onChange={(e) =>
                                  setSavedCustomTagInput((prev) => ({
                                    ...prev,
                                    [item.sourceQuestionId]: e.target.value,
                                  }))
                                }
                                placeholder={t(
                                  'revision.filter.newTagPlaceholder',
                                )}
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
                              placeholder={t(
                                'revision.filter.savedNotePlaceholder',
                              )}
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
                                ? t('revision.filter.savedNotice')
                                : t('revision.action.saveNote')}
                            </Button>
                          </div>

                          {/* Revealed Answer & Explanation */}
                          {isRevealed ? (
                            <div className="mt-4 space-y-2 rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/20">
                              <div>
                                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                                  {t('revision.knockout.correctAnswer')}{' '}
                                </span>
                                <span className="font-extrabold text-emerald-950 dark:text-emerald-100">
                                  {formatCorrectAnswerText(snap, language)}
                                </span>
                              </div>
                              <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                                {getLocalizedExplanation(snap, language)}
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
        {/* 4. WEAK AREAS & INSIGHTS (Redesigned: Total, Monthly, Weekly, Solved/Left, Difficulty, Weak Topics, Subject Load) */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'insights' && (
          <div className="space-y-6">
            {sessionActive && sessionItems.length > 0 ? (
              <RevisionRecallSessionView
                items={sessionItems}
                sessionTitle={sessionTitle}
                onFinishSession={handleFinishSession}
              />
            ) : (
              <>
                {/* Basic vs Pro Mistake Overview Strip */}
                <div
                  className={cn(
                    'grid gap-4 sm:grid-cols-2',
                    isProInsightsAllowed ? 'lg:grid-cols-4' : 'lg:grid-cols-2',
                  )}
                >
                  {/* 1. Total Mistakes (Always Free) */}
                  <div className="relative overflow-hidden rounded-2xl border border-rose-200/80 bg-linear-to-br from-rose-500/10 via-pink-500/5 to-transparent p-4 dark:border-rose-900/50 dark:from-rose-950/40">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        {t('revision.insights.totalMistakes')}
                      </span>
                      <BookOpen className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span
                        data-testid="insights-total-mistakes"
                        className="text-2xl font-black tabular-nums text-foreground"
                      >
                        {summary.totalUniqueMistakes}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {t('revision.insights.totalMistakesSub')}
                    </p>
                  </div>

                  {/* 2. Monthly Mistakes (30d) (Pro Trend Metric) */}
                  {isProInsightsAllowed && (
                    <div className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-linear-to-br from-amber-500/10 via-orange-500/5 to-transparent p-4 dark:border-amber-900/50 dark:from-amber-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                          {t('revision.insights.monthlyMistakes')}
                        </span>
                        <CalendarDays className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span
                          data-testid="insights-monthly-mistakes"
                          className="text-2xl font-black tabular-nums text-foreground"
                        >
                          {summary.monthlyMistakesCount}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {t('revision.insights.monthlyMistakesSub')}
                      </p>
                    </div>
                  )}

                  {/* 3. Weekly Mistakes (7d) (Pro Trend Metric) */}
                  {isProInsightsAllowed && (
                    <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-linear-to-br from-indigo-500/10 via-purple-500/5 to-transparent p-4 dark:border-indigo-900/50 dark:from-indigo-950/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                          {t('revision.insights.weeklyMistakes')}
                        </span>
                        <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span
                          data-testid="insights-weekly-mistakes"
                          className="text-2xl font-black tabular-nums text-foreground"
                        >
                          {summary.weeklyMistakesCount}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {t('revision.insights.weeklyMistakesSub')}
                      </p>
                    </div>
                  )}

                  {/* 4. Mistakes Solved vs Left (Always Free) */}
                  <div className="relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-linear-to-br from-emerald-500/10 via-cyan-500/5 to-transparent p-4 dark:border-emerald-900/50 dark:from-emerald-950/40">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        {t('revision.insights.solvedVsLeft')}
                      </span>
                      <Trophy className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <span
                        data-testid="insights-total-reviews"
                        className="text-2xl font-black tabular-nums text-foreground"
                      >
                        {masteryResolutionPercent}%
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold">
                        <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                          {t('revision.insights.solvedLabel', {
                            count: summary.solvedMistakesCount,
                          })}
                        </span>
                        <span className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-rose-700 dark:text-rose-300">
                          {t('revision.insights.leftLabel', {
                            count: summary.mistakesLeftCount,
                          })}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-linear-to-r from-emerald-500 to-cyan-500 transition-all duration-500"
                        style={{ width: `${masteryResolutionPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Mistakes by Difficulty Breakdown (Easy / Medium / Hard) - Pro Diagnostic Section */}
                {isProInsightsAllowed && (
                  <div className="rounded-3xl border border-border bg-surface p-5 shadow-xs  sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                          <Layers className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-black text-foreground sm:text-lg">
                              {t('revision.insights.difficultyTitle')}
                            </h2>
                            <ProBadge variant="active" size="xs" />
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('revision.insights.difficultySubtitle')}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3.5 sm:grid-cols-3">
                      {(
                        [
                          {
                            key: 'easy' as const,
                            label: t('revision.filter.easy'),
                            left: summary.difficultyCounts.easy,
                            total: summary.difficultyCounts.totalEasy,
                            badgeBg:
                              'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                            barBg: 'bg-emerald-500',
                            cardBorder:
                              'border-emerald-200/70 dark:border-emerald-900/40',
                          },
                          {
                            key: 'medium' as const,
                            label: t('revision.filter.medium'),
                            left: summary.difficultyCounts.medium,
                            total: summary.difficultyCounts.totalMedium,
                            badgeBg:
                              'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                            barBg: 'bg-amber-500',
                            cardBorder:
                              'border-amber-200/70 dark:border-amber-900/40',
                          },
                          {
                            key: 'hard' as const,
                            label: t('revision.filter.hard'),
                            left: summary.difficultyCounts.hard,
                            total: summary.difficultyCounts.totalHard,
                            badgeBg:
                              'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                            barBg: 'bg-rose-500',
                            cardBorder:
                              'border-rose-200/70 dark:border-rose-900/40',
                          },
                        ] as const
                      ).map((diffItem) => {
                        const pctLeft =
                          diffItem.total > 0
                            ? Math.round((diffItem.left / diffItem.total) * 100)
                            : 0;
                        const diffPool = activeUnsolvedItems.filter(
                          (i) => i.entry.difficulty === diffItem.key,
                        );
                        return (
                          <div
                            key={diffItem.key}
                            data-testid={`insights-difficulty-${diffItem.key}`}
                            className={cn(
                              'flex flex-col justify-between rounded-2xl border bg-slate-50/50 p-4 dark:bg-slate-800/40',
                              diffItem.cardBorder,
                            )}
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span
                                  className={cn(
                                    'rounded-lg px-2.5 py-0.5 text-xs font-extrabold',
                                    diffItem.badgeBg,
                                  )}
                                >
                                  {diffItem.label}
                                </span>
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  {t('revision.insights.activeLeftShort', {
                                    count: diffItem.left,
                                    total: diffItem.total,
                                  })}
                                </span>
                              </div>

                              <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-2xl font-black tabular-nums text-foreground">
                                  {diffItem.left}
                                </span>
                                <span className="text-xs text-slate-500">
                                  / {diffItem.total}
                                </span>
                              </div>

                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                <div
                                  className={cn(
                                    'h-full rounded-full transition-all',
                                    diffItem.barBg,
                                  )}
                                  style={{ width: `${pctLeft}%` }}
                                />
                              </div>
                            </div>

                            <div className="mt-3.5 pt-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={diffPool.length === 0}
                                onClick={() =>
                                  startSessionWithPool(
                                    diffPool.slice(
                                      0,
                                      preferences.preferredSessionQuestionCount ||
                                        10,
                                    ),
                                    t('revision.insights.reviseDifficulty', {
                                      difficulty: diffItem.label,
                                    }),
                                  )
                                }
                                className="h-8 w-full text-xs font-bold"
                              >
                                <Play className="mr-1.5 h-3 w-3" />
                                {t('revision.insights.reviseDifficulty', {
                                  difficulty: diffItem.label,
                                })}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Priority Weak Topics Radar (Top 3 on Free; Full Ranking on Pro) */}
                <div className="rounded-3xl border border-border bg-surface p-5 shadow-xs  sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
                        <Flame className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-black text-foreground sm:text-lg">
                            {t('revision.insights.priorityWeakTopics')}
                          </h2>
                          <span
                            data-testid="weak-topics-limit-badge"
                            className="rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-700 dark:text-cyan-300"
                          >
                            {isProInsightsAllowed
                              ? 'Full Pro Ranking'
                              : `Top ${FREE_VISIBLE_WEAK_TOPICS_LIMIT} in Free`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t('revision.insights.priorityWeakTopicsDesc')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {summary.weakTopics.length === 0 ? (
                    <div
                      data-testid="weak-empty-state"
                      className="mt-4 rounded-2xl border border-dashed border-border p-8 text-center"
                    >
                      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                      <h3 className="mt-2.5 text-base font-bold text-foreground">
                        {t('revision.weak.emptyTitle')}
                      </h3>
                      <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                        {t('revision.weak.emptyDesc')}
                      </p>
                      <div className="mt-4">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => navigate(ROUTES.subjects)}
                        >
                          {t('revision.action.practiceSubjects')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {summary.weakTopics
                        .slice(0, maxVisibleWeakTopics)
                        .map((topic, index) => {
                        const acc = topic.accuracyPercentage ?? 50;
                        return (
                          <div
                            key={topic.topicId}
                            data-testid={`weak-topic-card-${topic.topicId}`}
                            className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated/60 p-4 transition-all hover:border-cyan-500/40 hover:bg-white hover:shadow-xs "
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                                    #{index + 1} •{' '}
                                    {getLocalizedSubjectName(topic, language)}
                                  </span>
                                  <h3 className="truncate text-sm font-extrabold text-foreground">
                                    {getLocalizedTopicName(topic, language)}
                                  </h3>
                                </div>
                                {topic.accuracyPercentage !== null ? (
                                  <span
                                    className={cn(
                                      'shrink-0 rounded-lg px-2 py-0.5 text-xs font-black tabular-nums',
                                      acc < 50
                                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                        : acc < 75
                                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                                    )}
                                  >
                                    {topic.accuracyPercentage}%
                                  </span>
                                ) : null}
                              </div>

                              {/* Compact visual bar */}
                              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                <div
                                  className={cn(
                                    'h-full rounded-full transition-all',
                                    acc < 50
                                      ? 'bg-rose-500'
                                      : acc < 75
                                        ? 'bg-amber-500'
                                        : 'bg-emerald-500',
                                  )}
                                  style={{
                                    width: `${Math.max(12, Math.min(100, acc))}%`,
                                  }}
                                />
                              </div>

                              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-rose-700 dark:text-rose-300">
                                  {t('revision.insights.leftLabel', {
                                    count: topic.uniqueMistakeCount,
                                  })}
                                </span>
                                {topic.masteredCount > 0 ? (
                                  <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
                                    {t('revision.insights.solvedLabel', {
                                      count: topic.masteredCount,
                                    })}
                                  </span>
                                ) : null}
                                {topic.repeatedMistakeCount > 0 ? (
                                  <span className="rounded-md bg-orange-500/10 px-2 py-0.5 text-orange-700 dark:text-orange-300">
                                    {t('revision.insights.repeatedBadge', {
                                      count: topic.repeatedMistakeCount,
                                    })}
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            <div className="mt-3.5 flex items-center gap-2 pt-2">
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                  const pool = activeUnsolvedItems.filter(
                                    (i) => i.entry.topicId === topic.topicId,
                                  );
                                  if (pool.length > 0) {
                                    startSessionWithPool(
                                      pool,
                                      getLocalizedTopicName(topic, language),
                                    );
                                  } else {
                                    handleSelectTab('notebook');
                                    setNotebookFilters((f) => ({
                                      ...f,
                                      topicId: topic.topicId,
                                    }));
                                  }
                                }}
                                className="flex-1 bg-cyan-600 text-xs font-bold text-white hover:bg-cyan-700"
                              >
                                <Play className="mr-1 h-3 w-3 fill-white" />
                                {t('revision.action.revise')}
                              </Button>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  navigate(
                                    `/app/subjects/${encodeURIComponent(topic.globalSubjectId)}/practice/topic/${encodeURIComponent(topic.topicId)}`,
                                  )
                                }
                                className="flex-1 text-xs font-semibold"
                              >
                                <Target className="mr-1 h-3 w-3" />
                                {t('revision.action.practice')}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Subject Revision Load & Top Repeat Traps (Clean 2-Column Layout) */}
                {summary.weakSubjects.length > 0 ||
                summary.repeatedMistakeItems.length > 0 ? (
                  <div className="grid gap-5 lg:grid-cols-2">
                    {/* Subject Mistake Load */}
                    <div className="rounded-3xl border border-border bg-surface p-5 shadow-xs ">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-indigo-500" />
                        <h3 className="text-sm font-extrabold text-foreground">
                          {t('revision.insights.subjectLoadTitle')}
                        </h3>
                      </div>

                      <div className="mt-3.5 space-y-2.5">
                        {summary.weakSubjects.map((subj) => {
                          const totalSubj =
                            subj.uniqueMistakeCount + subj.masteredCount;
                          const resolvedPct =
                            totalSubj > 0
                              ? Math.round(
                                  (subj.masteredCount / totalSubj) * 100,
                                )
                              : 0;
                          return (
                            <div
                              key={subj.globalSubjectId}
                              data-testid={`weak-subject-row-${subj.globalSubjectId}`}
                              className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="truncate font-bold text-foreground">
                                    {getLocalizedSubjectName(subj, language)}
                                  </span>
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    {t('revision.insights.subjectLoadSub', {
                                      left: subj.uniqueMistakeCount,
                                      solved: subj.masteredCount,
                                    })}
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                  <div
                                    className="h-full rounded-full bg-indigo-500"
                                    style={{
                                      width: `${Math.max(8, resolvedPct)}%`,
                                    }}
                                  />
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={subj.uniqueMistakeCount === 0}
                                onClick={() => {
                                  const pool = activeUnsolvedItems.filter(
                                    (i) =>
                                      i.entry.globalSubjectId ===
                                      subj.globalSubjectId,
                                  );
                                  if (pool.length > 0) {
                                    startSessionWithPool(
                                      pool.slice(0, 10),
                                      getLocalizedSubjectName(subj, language),
                                    );
                                  }
                                }}
                                className="h-7 px-2.5 text-xs"
                              >
                                {t('revision.action.revise')}
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Top Repeat Trap Questions */}
                    <div className="rounded-3xl border border-border bg-surface p-5 shadow-xs ">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Repeat className="h-4 w-4 text-orange-500" />
                          <h3 className="text-sm font-extrabold text-foreground">
                            {t('revision.insights.repeatTrapsTitle')}
                          </h3>
                        </div>
                        <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[11px] font-bold text-orange-700 dark:text-orange-300">
                          {summary.repeatedMistakeItems.length}
                        </span>
                      </div>

                      {summary.repeatedMistakeItems.length === 0 ? (
                        <p className="mt-4 text-xs text-slate-500">
                          {t('revision.insights.repeatTrapsEmpty')}
                        </p>
                      ) : (
                        <div className="mt-3.5 space-y-2">
                          {summary.repeatedMistakeItems
                            .slice(0, 4)
                            .map((item) => {
                              const snap = item.entry.questionSnapshot;
                              return (
                                <div
                                  key={item.entry.id}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-orange-200/60 bg-orange-50/20 p-3 text-xs dark:border-orange-900/40 dark:bg-orange-950/15"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="rounded-sm bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-orange-800 dark:text-orange-300">
                                        {item.entry.mistakeCount}x
                                      </span>
                                      <span className="truncate font-semibold text-slate-600 dark:text-slate-400">
                                        {getLocalizedTopicName(snap, language)}
                                      </span>
                                    </div>
                                    <p className="mt-1 truncate font-medium text-foreground">
                                      {getLocalizedStatement(snap, language)}
                                    </p>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      startSessionWithPool(
                                        [item],
                                        t('revision.session.defaultTitle'),
                                      )
                                    }
                                    className="h-7 shrink-0 px-2.5 text-xs"
                                  >
                                    {t('revision.action.drill')}
                                  </Button>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Free User Preview Card for Advanced Weak Area Insights */}
                {!isProInsightsAllowed && (
                  <div data-testid="advanced-weak-insights-locked-section">
                    <ProFeatureCard
                      featureKey="advanced_insights"
                      title={t('membership.prompt.insights.title')}
                      description={t('membership.prompt.insights.description')}
                      highlights={[
                        t('membership.feature.advanced_insights.point1'),
                        t('membership.feature.advanced_insights.point2'),
                        t('membership.feature.advanced_insights.point3'),
                      ]}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
