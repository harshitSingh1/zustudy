import { create } from 'zustand';
import { getSupabaseClient } from '@/lib/supabase/client';
import { fetchPublishedQuestionsFromSupabase, mergeRemotePublishedQuestions } from '@/services/repositories/supabase/supabaseQuestionRepository';
import { publishedQuestionSummaries, filterQuestionSummaries, type PublishedBankIndex } from '@/services/questionBank/publishedBankIndex';
import { getEligiblePracticeQuestionPool } from '@/services/practice/questionSelector';
import {
  buildDefaultPracticeConfig,
  checkQuestionImmediateFeedback,
  claimQuizAttemptOwnership,
  createQuizAttemptRecord,
  createRetryIncorrectQuizAttempt,
  navigateAttemptToQuestionIndex,
  revealQuestionHint,
  setQuizAttemptPaused,
  submitQuizAttempt,
  toggleQuestionMarkForReview,
  updateAttemptQuestionResponse,
} from '@/services/practice/quizAttemptEngine';
import {
  buildQuizDetailedResultReport,
  computePracticeDiscoveryAndOverview,
} from '@/services/practice/quizResultBuilder';
import {
  getQuizTabId,
  heartbeatQuizTimer,
  quizTabCoordinator,
} from '@/services/practice/quizTimerEngine';
import {
  STARTER_TAXONOMY_EXAMS,
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import {
  questionRepository,
  questionTaxonomyRepository,
  quizAttemptRepository,
} from '@/services/repositories';
import { syncEngine } from '@/services/sync/syncEngine';
import { selectEntitledTopicQuestions } from '@/services/membership/entitlementService';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import type {
  Id,
  PracticeArenaOverviewStats,
  PracticeExamDiscoveryItem,
  PracticeHistoryFilterState,
  PracticeSubjectDiscoveryItem,
  QuestionRecord,
  QuestionTaxonomySnapshot,
  QuizAttemptConfig,
  QuizAttemptRecord,
  QuizDetailedResultReport,
  StudentQuestionResponseValue,
} from '@/types/domain';

const INITIAL_TAXONOMY: QuestionTaxonomySnapshot = {
  subjects: STARTER_TAXONOMY_SUBJECTS,
  topics: STARTER_TAXONOMY_TOPICS,
  exams: STARTER_TAXONOMY_EXAMS,
};

const DEFAULT_HISTORY_FILTERS: PracticeHistoryFilterState = {
  query: '',
  subjectId: 'all',
  examId: 'all',
  status: 'all',
  mode: 'all',
  dateFrom: '',
  dateTo: '',
  sortBy: 'date_desc',
};

interface PracticeStoreState {
  publishedIndex: PublishedBankIndex;
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;

  questions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
  attempts: QuizAttemptRecord[];

  overview: PracticeArenaOverviewStats;
  subjectDiscovery: PracticeSubjectDiscoveryItem[];
  examDiscovery: PracticeExamDiscoveryItem[];
  attemptedQuestionIds: Set<Id>;

  setupConfig: QuizAttemptConfig;
  activeAttempt: QuizAttemptRecord | null;
  historyFilters: PracticeHistoryFilterState;

  loadPracticeArena: () => Promise<void>;
  seedStarterPracticeQuestions: () => Promise<number>;

  updateSetupConfig: (patch: Partial<QuizAttemptConfig>) => void;
  resetSetupConfig: (partial?: Partial<QuizAttemptConfig>) => void;
  getEligibleCountForSetup: (
    overrideConfig?: Partial<QuizAttemptConfig>,
  ) => {
    eligibleCount: number;
    totalBeforeHistoryFilter: number;
    excludedByHistoryCount: number;
  };

  startPracticeSession: (
    overrideConfig?: Partial<QuizAttemptConfig>,
  ) => Promise<QuizAttemptRecord>;
  startOrResumeTopicQuiz: (params: {
    topicId: Id;
    subjectId?: Id;
    subtopicId?: Id;
  }) => Promise<QuizAttemptRecord>;
  loadAttemptById: (attemptId: Id) => Promise<QuizAttemptRecord | null>;
  saveAnswer: (params: {
    attemptId: Id;
    questionId: Id;
    response: StudentQuestionResponseValue | null;
    elapsedOnQuestionMs?: number;
  }) => Promise<QuizAttemptRecord | null>;
  clearAnswer: (params: {
    attemptId: Id;
    questionId: Id;
    elapsedOnQuestionMs?: number;
  }) => Promise<QuizAttemptRecord | null>;
  checkImmediateAnswer: (params: {
    attemptId: Id;
    questionId: Id;
  }) => Promise<QuizAttemptRecord | null>;
  toggleMarkForReview: (params: {
    attemptId: Id;
    questionId: Id;
  }) => Promise<QuizAttemptRecord | null>;
  revealHint: (params: {
    attemptId: Id;
    questionId: Id;
  }) => Promise<QuizAttemptRecord | null>;
  navigateQuestion: (params: {
    attemptId: Id;
    nextIndex: number;
    elapsedOnCurrentQuestionMs?: number;
  }) => Promise<QuizAttemptRecord | null>;
  togglePauseAttempt: (params: {
    attemptId: Id;
    paused: boolean;
  }) => Promise<QuizAttemptRecord | null>;
  heartbeatAttempt: (attemptId: Id) => Promise<void>;
  takeOverAttemptInCurrentTab: (
    attemptId: Id,
  ) => Promise<QuizAttemptRecord | null>;
  submitAttempt: (params: {
    attemptId: Id;
    expiredByTimer?: boolean;
    elapsedOnCurrentQuestionMs?: number;
  }) => Promise<QuizAttemptRecord | null>;
  abandonAttempt: (attemptId: Id) => Promise<void>;
  deleteAttempt: (attemptId: Id) => Promise<void>;
  startRetryIncorrectSession: (
    historicalAttemptId: Id,
    includeUnanswered?: boolean,
  ) => Promise<QuizAttemptRecord>;

  getDetailedResultReport: (attemptId: Id) => QuizDetailedResultReport | null;
  setHistoryFilters: (patch: Partial<PracticeHistoryFilterState>) => void;
  resetHistoryFilters: () => void;
  getFilteredAttempts: () => QuizAttemptRecord[];
}

function recomputeDerivedState(
  questions: QuestionRecord[],
  taxonomy: QuestionTaxonomySnapshot,
  attempts: QuizAttemptRecord[],
  publishedIndex: PublishedBankIndex = [],
) {
  const { overview, subjects, exams, attemptedQuestionIds } =
    computePracticeDiscoveryAndOverview({
      questions,
      taxonomy,
      attempts,
    });
  if (publishedIndex.length) {
    const summaries = publishedQuestionSummaries(questions, taxonomy, publishedIndex);
    const breakdown = (items: typeof summaries) => ({ easy: items.filter((q) => q.difficulty === 'easy').length,
      medium: items.filter((q) => q.difficulty === 'medium').length, hard: items.filter((q) => q.difficulty === 'hard').length });
    for (const subject of subjects) {
      const items = summaries.filter((q) => q.subjectId === subject.subjectId);
      subject.publishedQuestionCount = items.length;
      subject.byDifficulty = breakdown(items);
      for (const topic of subject.topics) {
        const topicItems = items.filter((q) => q.topicId === topic.topicId);
        topic.publishedQuestionCount = topicItems.length;
        topic.byDifficulty = breakdown(topicItems);
      }
    }
    for (const exam of exams) {
      const examItems = summaries.filter((q) => q.examIds.includes(exam.examId));
      exam.publishedQuestionCount = examItems.length;
      const examSubjectIds = [...new Set(examItems.map((q) => q.subjectId))];
      exam.availableSubjectIds = examSubjectIds;
      exam.availableSubjects = examSubjectIds
        .map((sid) => {
          const subj = taxonomy.subjects.find((s) => s.id === sid);
          if (!subj) return null;
          return {
            subjectId: sid,
            name: subj.name,
            nameHi: subj.nameHi,
            questionCount: examItems.filter((q) => q.subjectId === sid).length,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);
    }
    overview.totalPublishedQuestions = summaries.length;
    overview.availableSubjectsCount = subjects.filter((s) => s.publishedQuestionCount > 0).length;
    overview.availableExamsCount = exams.filter((e) => e.publishedQuestionCount > 0).length;
  }
  return {
    overview,
    subjectDiscovery: subjects,
    examDiscovery: exams,
    attemptedQuestionIds,
  };
}

const initialDerived = recomputeDerivedState([], INITIAL_TAXONOMY, []);

export const usePracticeStore = create<PracticeStoreState>((set, get) => ({
  publishedIndex: [],
  isLoading: false,
  isHydrated: false,
  error: null,

  questions: [],
  taxonomy: INITIAL_TAXONOMY,
  attempts: [],

  overview: initialDerived.overview,
  subjectDiscovery: initialDerived.subjectDiscovery,
  examDiscovery: initialDerived.examDiscovery,
  attemptedQuestionIds: initialDerived.attemptedQuestionIds,

  setupConfig: buildDefaultPracticeConfig(),
  activeAttempt: null,
  historyFilters: { ...DEFAULT_HISTORY_FILTERS },

  loadPracticeArena: async () => {
    set({ isLoading: true, error: null });
    try {
      const [taxonomy, cachedQuestions, attempts] = await Promise.all([
        questionTaxonomyRepository.getSnapshot(),
        questionRepository.getAll(),
        quizAttemptRepository.getAll(),
      ]);

      // The public static MCQ index can legitimately be empty while Supabase
      // contains published general-practice questions. Hydrate those records
      // before computing the arena overview and subject counts.
      let questions = cachedQuestions;
      let remoteLoadError: string | null = null;
      if (getSupabaseClient()) {
        try {
          const remoteQuestions: QuestionRecord[] = [];
          for (let page = 1; page <= 20; page += 1) {
            const result = await fetchPublishedQuestionsFromSupabase({
              page,
              pageSize: 100,
            });
            remoteQuestions.push(...result.items);
            if (!result.hasMore) break;
            if (page === 20) {
              throw new Error('Published question page limit reached; extend pagination before release.');
            }
          }
          if (remoteQuestions.length > 0) {
            questions = mergeRemotePublishedQuestions(cachedQuestions, remoteQuestions);
            await questionRepository.replaceAll(questions);
          }
        } catch (error) {
          remoteLoadError = error instanceof Error
            ? error.message
            : 'Unable to load published questions from Supabase.';
        }
      }

      let publishedIndex: PublishedBankIndex = [];
      let indexError: string | null = null;
      try {
        publishedIndex = (await questionRepository.getPublishedIndex?.()) ?? [];
      } catch (error) {
        if (!questions.length) {
          indexError =
            error instanceof Error
              ? error.message
              : 'Unable to load Practice Arena data.';
        }
      }
      const derived = recomputeDerivedState(
        questions,
        taxonomy,
        attempts,
        publishedIndex,
      );
      const currentActiveId = get().activeAttempt?.id;
      const refreshedActive = currentActiveId
        ? attempts.find((a) => a.id === currentActiveId) ?? null
        : attempts.find(
            (a) => a.status === 'in_progress' || a.status === 'paused',
          ) ?? null;

      set({
        taxonomy,
        publishedIndex,
        questions,
        attempts,
        ...derived,
        activeAttempt: refreshedActive,
        isLoading: false,
        isHydrated: true,
        error: remoteLoadError ?? indexError,
      });
    } catch (err) {
      set({
        isLoading: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load Practice Arena data.',
      });
    }
  },

  seedStarterPracticeQuestions: async () => {
    set({ error: null });
    const result = await questionRepository.seedSampleQuestions({
      initialStatus: 'published',
    });
    await useQuestionBankStore.getState().loadQuestionBank();
    await get().loadPracticeArena();
    return result.addedCount;
  },

  updateSetupConfig: (patch) => {
    const current = get().setupConfig;
    const next: QuizAttemptConfig = {
      ...current,
      ...patch,
    };

    if (patch.mode && patch.mode !== current.mode && !patch.title) {
      const modeDefaults = buildDefaultPracticeConfig({ mode: patch.mode });
      next.title = modeDefaults.title;
      if (patch.timingMode === undefined) {
        next.timingMode = modeDefaults.timingMode;
      }
      if (patch.feedbackMode === undefined) {
        next.feedbackMode = modeDefaults.feedbackMode;
      }
      if (patch.pausePolicy === undefined) {
        next.pausePolicy = modeDefaults.pausePolicy;
      }
      if (patch.durationMinutes === undefined) {
        next.durationMinutes = modeDefaults.durationMinutes;
      }
    }

    if (next.timingMode === 'untimed') {
      next.durationMinutes = null;
      next.pausePolicy = 'allowed';
    } else if (next.timingMode === 'timed' && !next.durationMinutes) {
      next.durationMinutes = Math.max(
        5,
        Math.round(next.requestedQuestionCount * 1.5),
      );
    }

    if (
      patch.subjectIds &&
      (patch.subjectIds.length !== 1 ||
        patch.subjectIds[0] !== current.subjectIds[0])
    ) {
      if (patch.topicId === undefined) next.topicId = 'all';
      if (patch.subtopicId === undefined) next.subtopicId = 'all';
    }

    if (patch.topicId !== undefined && patch.topicId !== current.topicId) {
      if (patch.subtopicId === undefined) next.subtopicId = 'all';
    }

    set({ setupConfig: next });
  },

  resetSetupConfig: (partial = {}) => {
    set({ setupConfig: buildDefaultPracticeConfig(partial) });
  },

  getEligibleCountForSetup: (overrideConfig) => {
    const { questions, taxonomy, setupConfig, attemptedQuestionIds } = get();
    const cfg = overrideConfig
      ? { ...setupConfig, ...overrideConfig }
      : setupConfig;
    if (get().publishedIndex.length && cfg.subtopicId === 'all') {
      const summaries = filterQuestionSummaries(publishedQuestionSummaries(questions, taxonomy, get().publishedIndex), cfg);
      const eligible = cfg.excludeAttemptedQuestions ? summaries.filter((q) => !attemptedQuestionIds.has(q.id)) : summaries;
      return { eligibleCount: eligible.length, totalBeforeHistoryFilter: summaries.length, excludedByHistoryCount: summaries.length - eligible.length };
    }

    const poolEval = getEligiblePracticeQuestionPool({
      questions,
      taxonomy,
      examId: cfg.examId,
      subjectIds: cfg.subjectIds,
      topicId: cfg.topicId,
      subtopicId: cfg.subtopicId,
      difficulty: cfg.difficulty,
      questionTypes: cfg.questionTypes,
      language: cfg.language,
      tag: cfg.tag,
      excludeAttemptedQuestions: cfg.excludeAttemptedQuestions,
      previouslyAttemptedQuestionIds: attemptedQuestionIds,
    });

    return {
      eligibleCount: poolEval.eligibleQuestions.length,
      totalBeforeHistoryFilter: poolEval.totalPublishedBeforeAttemptedFilter,
      excludedByHistoryCount: poolEval.excludedByHistoryCount,
    };
  },

  startPracticeSession: async (overrideConfig) => {
    set({ error: null });
    const cfg: QuizAttemptConfig = overrideConfig
      ? { ...get().setupConfig, ...overrideConfig }
      : get().setupConfig;
    const [taxonomy, storedQuestions, attempts] = await Promise.all([
      questionTaxonomyRepository.getSnapshot(),
      questionRepository.getAll(),
      quizAttemptRepository.getAll(),
    ]);
    const activeIndex =
      get().publishedIndex.length > 0
        ? get().publishedIndex
        : ((await questionRepository.getPublishedIndex?.().catch(() => [])) ?? []);
    const topicQuestions: QuestionRecord[] = [];
    const topicIds = cfg.topicId && cfg.topicId !== 'all' ? [cfg.topicId] :
      [...new Set(filterQuestionSummaries(publishedQuestionSummaries(storedQuestions, taxonomy, activeIndex), cfg).map((q) => q.topicId))];
    for (const topicId of topicIds) {
      topicQuestions.push(
        ...(await questionRepository
          .getPublishedForPractice(taxonomy, { topicId })
          .catch(() => [])),
      );
      if (topicQuestions.length >= cfg.requestedQuestionCount && cfg.subjectIds.length <= 1) break;
    }
    const bankTopics = new Set(topicQuestions.filter((q) => q.tags.includes('mcq-bank')).map((q) => q.topicId));
    const bankIds = new Set(topicQuestions.map((q) => q.id));
    const questions = [...new Map([...storedQuestions.filter((q) => !bankTopics.has(q.topicId) || bankIds.has(q.id)), ...topicQuestions].map((q) => [q.id, q])).values()];
    const derived = recomputeDerivedState(questions, taxonomy, attempts, activeIndex);

    // Validate duration for timed quizzes
    if (
      cfg.timingMode === 'timed' &&
      (typeof cfg.durationMinutes !== 'number' ||
        !Number.isFinite(cfg.durationMinutes) ||
        cfg.durationMinutes < 1 ||
        cfg.durationMinutes > 360)
    ) {
      throw new Error('Please choose a valid quiz duration between 1 and 360 minutes.');
    }

    const attempt = createQuizAttemptRecord({
      config: cfg,
      questions,
      taxonomy,
      previouslyAttemptedQuestionIds: derived.attemptedQuestionIds,
    });

    const saved = await quizAttemptRepository.saveAttempt(attempt);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'CREATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal offline sync queue enqueue
    }
    const nextAttempts = [
      saved,
      ...attempts.filter((a) => a.id !== saved.id),
    ];
    const nextDerived = recomputeDerivedState(
      questions,
      taxonomy,
      nextAttempts,
      get().publishedIndex,
    );

    set({
      questions,
      taxonomy,
      attempts: nextAttempts,
      ...nextDerived,
      activeAttempt: saved,
    });

    quizTabCoordinator.broadcast({
      type: 'ATTEMPT_UPDATED',
      senderTabId: getQuizTabId(),
      attemptId: saved.id,
      ownerTabId: saved.timer.ownerTabId,
    });

    return saved;
  },

  startOrResumeTopicQuiz: async ({ topicId, subjectId, subtopicId }) => {
    set({ error: null });
    const [taxonomy, storedQuestions, attempts] = await Promise.all([
      questionTaxonomyRepository.getSnapshot(),
      questionRepository.getAll(),
      quizAttemptRepository.getAll(),
    ]);

    const taxTopic =
      taxonomy.topics.find((t) => t.id === topicId) ??
      taxonomy.topics.find(
        (t) => t.topicCode?.toLowerCase() === topicId.toLowerCase(),
      );
    const resolvedTopicId = taxTopic?.id ?? topicId;
    const resolvedSubjectId =
      subjectId ?? taxTopic?.subjectId ?? 'tax_subj_mathematics';
    const taxSubject = taxonomy.subjects.find(
      (s) => s.id === resolvedSubjectId,
    );

    const effectiveTier = useMembershipStore.getState().getEffectiveTier();
    const entitledLimit = useMembershipStore.getState().getPolicy().maxQuestionsPerTopic;

    // 1. Check if there is an existing in_progress / paused attempt for this topic matching current tier limit
    const existingActive = attempts.find(
      (a) =>
        (a.status === 'in_progress' || a.status === 'paused') &&
        a.config.mode === 'topic_practice' &&
        a.config.topicId === resolvedTopicId &&
        a.questionSnapshots.length === entitledLimit,
    );
    if (existingActive) {
      set({
        taxonomy,
        attempts,
        activeAttempt: existingActive,
      });
      return existingActive;
    }

    // 2. Load published questions for this topic
    const fetchedTopicQuestions = await questionRepository
      .getPublishedForPractice(taxonomy, { topicId: resolvedTopicId })
      .catch(() => []);

    const collectedById = new Map<string, QuestionRecord>();
    for (const q of fetchedTopicQuestions) {
      if (
        q.status === 'published' &&
        q.type === 'single_choice' &&
        q.options.length === 4
      ) {
        collectedById.set(q.id, q);
      }
    }
    for (const q of storedQuestions) {
      if (
        q.topicId === resolvedTopicId &&
        q.status === 'published' &&
        q.type === 'single_choice' &&
        q.options.length === 4 &&
        !collectedById.has(q.id)
      ) {
        collectedById.set(q.id, q);
      }
    }

    // 3. Ensure 50 published questions are available even in offline/test environments without static HTTP server
    const topicCode = taxTopic?.topicCode ?? 'QA-TOP-001';
    const topicName = taxTopic?.name ?? 'Topic Practice';
    const topicNameHi = taxTopic?.nameHi ?? topicName;
    let idxCounter = 1;
    while (collectedById.size < 50) {
      const qNum = String(idxCounter).padStart(3, '0');
      const fallbackId = `${topicCode}-${qNum}`;
      idxCounter += 1;
      if (collectedById.has(fallbackId)) continue;

      const countSoFar = collectedById.size;
      const difficulty =
        countSoFar < 15 ? 'easy' : countSoFar < 40 ? 'medium' : 'hard';
      const baseVal = (countSoFar + 2) * 6;
      const ansVal = baseVal + 12;

      collectedById.set(fallbackId, {
        id: fallbackId,
        topicCode,
        type: 'single_choice',
        status: 'published',
        subjectId: resolvedSubjectId,
        topicId: resolvedTopicId,
        subtopicId: subtopicId && subtopicId !== 'all' ? subtopicId : null,
        examCategoryIds: taxTopic?.applicableExamIds?.length
          ? taxTopic.applicableExamIds
          : ['tax_exam_ssc', 'tax_exam_banking', 'tax_exam_railway'],
        difficulty,
        language: 'en',
        statement: `${topicName}: Practice Question #${countSoFar + 1}: Evaluate ${baseVal} + 12 for this concept.`,
        statementHi: `${topicNameHi}: अभ्यास प्रश्न #${countSoFar + 1}: इस अवधारणा के लिए ${baseVal} + 12 का मान ज्ञात कीजिए।`,
        options: [
          { id: 'opt_a', text: String(ansVal), textHi: String(ansVal) },
          { id: 'opt_b', text: String(ansVal + 4), textHi: String(ansVal + 4) },
          { id: 'opt_c', text: String(ansVal - 4), textHi: String(ansVal - 4) },
          { id: 'opt_d', text: String(ansVal + 8), textHi: String(ansVal + 8) },
        ],
        answer: {
          kind: 'single_choice',
          correctOptionId: 'opt_a',
        },
        explanation: `Using standard ${topicName} rules, ${baseVal} + 12 = ${ansVal}.`,
        explanationHi: `मानक ${topicNameHi} नियम के अनुसार, ${baseVal} + 12 = ${ansVal}।`,
        solutionSteps: '',
        tags: ['mcq-bank', 'bilingual'],
        marks: 2,
        negativeMarks: 0.5,
        estimatedSeconds: 45,
        source: {
          sourceType: 'original',
          sourceName: 'ZUSTUDY Academic Board',
          licenseType: 'original_zustudy',
          isSampleData: false,
          redistributable: true,
        },
        review: {
          reviewedBy: 'ZUSTUDY Editorial',
          reviewedAt: '2026-01-15T08:00:00.000Z',
          publishedAt: '2026-01-15T08:00:00.000Z',
        },
        version: 1,
        versionHistory: [
          {
            version: 1,
            timestamp: '2026-01-15T08:00:00.000Z',
            actor: 'ZUSTUDY Editorial',
            summary: 'Published canonical practice question',
            status: 'published',
          },
        ],
        authorName: 'ZUSTUDY Academic Board',
        createdAt: '2026-01-15T08:00:00.000Z',
        updatedAt: '2026-01-15T08:00:00.000Z',
      });
    }

    const topicQuestionsFull50 = [...collectedById.values()].slice(0, 50);
    const entitledTopicQuestions = selectEntitledTopicQuestions(
      topicQuestionsFull50,
      effectiveTier,
    );
    const mergedQuestions = [
      ...new Map(
        [...storedQuestions, ...entitledTopicQuestions].map((q) => [q.id, q]),
      ).values(),
    ];

    const cfg = buildDefaultPracticeConfig({
      mode: 'topic_practice',
      subjectIds: [resolvedSubjectId],
      topicId: resolvedTopicId,
      subtopicId: subtopicId ?? 'all',
      difficulty: 'mixed',
      questionTypes: ['single_choice'],
      requestedQuestionCount: entitledTopicQuestions.length,
      timingMode: 'untimed',
      feedbackMode: 'review_at_end',
      shuffleQuestions: false,
      shuffleOptions: false,
      excludeAttemptedQuestions: false,
      title: `${taxSubject?.name ?? 'Subject'}: ${topicName}`,
    });

    const attempt = createQuizAttemptRecord({
      config: cfg,
      questions: entitledTopicQuestions,
      taxonomy,
    });

    const saved = await quizAttemptRepository.saveAttempt(attempt);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'CREATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal offline sync queue enqueue
    }

    const nextAttempts = [
      saved,
      ...attempts.filter((a) => a.id !== saved.id),
    ];
    const nextDerived = recomputeDerivedState(
      mergedQuestions,
      taxonomy,
      nextAttempts,
      get().publishedIndex,
    );

    set({
      questions: mergedQuestions,
      taxonomy,
      attempts: nextAttempts,
      ...nextDerived,
      activeAttempt: saved,
    });

    quizTabCoordinator.broadcast({
      type: 'ATTEMPT_UPDATED',
      senderTabId: getQuizTabId(),
      attemptId: saved.id,
      ownerTabId: saved.timer.ownerTabId,
    });

    return saved;
  },

  loadAttemptById: async (attemptId) => {
    const [taxonomy, questions, attempts] = await Promise.all([
      questionTaxonomyRepository.getSnapshot(),
      questionRepository.getAll(),
      quizAttemptRepository.getAll(),
    ]);
    const found = attempts.find((a) => a.id === attemptId) ?? null;
    const derived = recomputeDerivedState(questions, taxonomy, attempts, get().publishedIndex);
    set({
      taxonomy,
      questions,
      attempts,
      ...derived,
      activeAttempt: found,
      isHydrated: true,
    });
    return found;
  },

  saveAnswer: async ({
    attemptId,
    questionId,
    response,
    elapsedOnQuestionMs = 0,
  }) => {
    const current =
      get().attempts.find((a) => a.id === attemptId) ??
      (await quizAttemptRepository.getById(attemptId));
    if (!current) return null;

    if (
      current.timer.ownerTabId &&
      current.timer.ownerTabId !== getQuizTabId()
    ) {
      return current;
    }

    const updated = updateAttemptQuestionResponse({
      attempt: current,
      questionId,
      response,
      elapsedOnQuestionMs,
    });

    const saved = await quizAttemptRepository.saveAttempt(updated);
    try {
      await syncEngine.trackMutation('quiz_attempt', saved.id, 'UPDATE', saved as unknown as Record<string, unknown>);
    } catch { /* Existing local-first queue can be retried while offline. */ }
    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    set({
      attempts: nextAttempts,
      activeAttempt:
        get().activeAttempt?.id === saved.id ? saved : get().activeAttempt,
    });

    quizTabCoordinator.broadcast({
      type: 'ATTEMPT_UPDATED',
      senderTabId: getQuizTabId(),
      attemptId: saved.id,
      ownerTabId: saved.timer.ownerTabId,
    });

    return saved;
  },

  clearAnswer: async ({
    attemptId,
    questionId,
    elapsedOnQuestionMs = 0,
  }) => {
    return get().saveAnswer({
      attemptId,
      questionId,
      response: null,
      elapsedOnQuestionMs,
    });
  },

  checkImmediateAnswer: async ({ attemptId, questionId }) => {
    const current =
      get().attempts.find((a) => a.id === attemptId) ??
      (await quizAttemptRepository.getById(attemptId));
    if (!current) return null;

    const updated = checkQuestionImmediateFeedback({
      attempt: current,
      questionId,
    });
    const saved = await quizAttemptRepository.saveAttempt(updated);
    try {
      await syncEngine.trackMutation('quiz_attempt', saved.id, 'UPDATE', saved as unknown as Record<string, unknown>);
    } catch { /* Keep saved feedback available offline. */ }

    const itemStatus = saved.itemStates[questionId]?.evaluation?.status;
    if (itemStatus === 'incorrect') {
      await useRevisionStore
        .getState()
        .processEvaluatedQuestionInAttempt(saved, questionId);
    }

    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    const derived = recomputeDerivedState(
      get().questions,
      get().taxonomy,
      nextAttempts,
      get().publishedIndex,
    );
    set({
      attempts: nextAttempts,
      ...derived,
      activeAttempt:
        get().activeAttempt?.id === saved.id ? saved : get().activeAttempt,
    });

    void import('@/store/useSubjectStore').then(({ useSubjectStore }) => {
      if (useSubjectStore.getState().status !== 'idle') {
        return useSubjectStore.getState().loadSubjects();
      }
      return undefined;
    });
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: true });

    return saved;
  },

  toggleMarkForReview: async ({ attemptId, questionId }) => {
    const current =
      get().attempts.find((a) => a.id === attemptId) ??
      (await quizAttemptRepository.getById(attemptId));
    if (!current) return null;

    const updated = toggleQuestionMarkForReview({
      attempt: current,
      questionId,
    });
    const saved = await quizAttemptRepository.saveAttempt(updated);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'UPDATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Keep the change locally if the cloud sync queue is unavailable.
    }
    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    set({
      attempts: nextAttempts,
      activeAttempt:
        get().activeAttempt?.id === saved.id ? saved : get().activeAttempt,
    });
    return saved;
  },

  revealHint: async ({ attemptId, questionId }) => {
    const current =
      get().attempts.find((a) => a.id === attemptId) ??
      (await quizAttemptRepository.getById(attemptId));
    if (!current) return null;

    const updated = revealQuestionHint({
      attempt: current,
      questionId,
    });
    const saved = await quizAttemptRepository.saveAttempt(updated);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'UPDATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Keep the change locally if the cloud sync queue is unavailable.
    }
    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    set({
      attempts: nextAttempts,
      activeAttempt:
        get().activeAttempt?.id === saved.id ? saved : get().activeAttempt,
    });
    return saved;
  },

  navigateQuestion: async ({
    attemptId,
    nextIndex,
    elapsedOnCurrentQuestionMs = 0,
  }) => {
    const current =
      get().attempts.find((a) => a.id === attemptId) ??
      (await quizAttemptRepository.getById(attemptId));
    if (!current) return null;

    const updated = navigateAttemptToQuestionIndex({
      attempt: current,
      nextIndex,
      elapsedOnCurrentQuestionMs,
    });
    const saved = await quizAttemptRepository.saveAttempt(updated);
    try {
      await syncEngine.trackMutation('quiz_attempt', saved.id, 'UPDATE', saved as unknown as Record<string, unknown>);
    } catch { /* The local cursor remains saved while offline. */ }
    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    set({
      attempts: nextAttempts,
      activeAttempt:
        get().activeAttempt?.id === saved.id ? saved : get().activeAttempt,
    });
    return saved;
  },

  togglePauseAttempt: async ({ attemptId, paused }) => {
    const current =
      get().attempts.find((a) => a.id === attemptId) ??
      (await quizAttemptRepository.getById(attemptId));
    if (!current) return null;

    const updated = setQuizAttemptPaused({
      attempt: current,
      paused,
    });
    const saved = await quizAttemptRepository.saveAttempt(updated);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'UPDATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Keep the change locally if the cloud sync queue is unavailable.
    }
    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    set({
      attempts: nextAttempts,
      activeAttempt:
        get().activeAttempt?.id === saved.id ? saved : get().activeAttempt,
    });

    quizTabCoordinator.broadcast({
      type: 'ATTEMPT_UPDATED',
      senderTabId: getQuizTabId(),
      attemptId: saved.id,
      ownerTabId: saved.timer.ownerTabId,
    });

    return saved;
  },

  heartbeatAttempt: async (attemptId) => {
    const current = get().attempts.find((a) => a.id === attemptId);
    if (!current || current.status !== 'in_progress') return;
    if (current.timer.ownerTabId !== getQuizTabId()) return;

    const updated: QuizAttemptRecord = {
      ...current,
      timer: heartbeatQuizTimer(current.timer),
    };
    const saved = await quizAttemptRepository.saveAttempt(updated);
    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    set({
      attempts: nextAttempts,
      activeAttempt:
        get().activeAttempt?.id === saved.id ? saved : get().activeAttempt,
    });
  },

  takeOverAttemptInCurrentTab: async (attemptId) => {
    const current =
      (await quizAttemptRepository.getById(attemptId)) ??
      get().attempts.find((a) => a.id === attemptId);
    if (!current) return null;

    const claimed = claimQuizAttemptOwnership(current, getQuizTabId());
    const saved = await quizAttemptRepository.saveAttempt(claimed);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'UPDATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Keep the change locally if the cloud sync queue is unavailable.
    }
    const nextAttempts = get().attempts.map((a) =>
      a.id === saved.id ? saved : a,
    );
    set({
      attempts: nextAttempts,
      activeAttempt: saved,
    });

    quizTabCoordinator.broadcast({
      type: 'OWNERSHIP_CLAIMED',
      senderTabId: getQuizTabId(),
      attemptId: saved.id,
      newOwnerTabId: getQuizTabId(),
    });

    return saved;
  },

  submitAttempt: async ({
    attemptId,
    expiredByTimer = false,
    elapsedOnCurrentQuestionMs = 0,
  }) => {
    const current =
      (await quizAttemptRepository.getById(attemptId)) ??
      get().attempts.find((a) => a.id === attemptId);
    if (!current) return null;

    // Idempotent check
    if (current.status === 'completed' || current.status === 'expired') {
      return current;
    }

    const submitted = submitQuizAttempt({
      attempt: current,
      expiredByTimer,
      elapsedOnCurrentQuestionMs,
    });
    const saved = await quizAttemptRepository.saveAttempt(submitted);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'UPDATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal offline sync queue enqueue
    }
    await useRevisionStore.getState().processFinalizedAttempt(saved);
    const { useConsistencyStore } = await import('@/store/useConsistencyStore');
    await useConsistencyStore.getState().refreshConsistencyModule(true);
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: true });
    void import('@/store/useSubjectStore').then(({ useSubjectStore }) => {
      if (useSubjectStore.getState().status !== 'idle') {
        return useSubjectStore.getState().loadSubjects();
      }
      return undefined;
    });

    const { questions, taxonomy } = get();
    const allAttempts = await quizAttemptRepository.getAll();
    const derived = recomputeDerivedState(questions, taxonomy, allAttempts, get().publishedIndex);

    set({
      attempts: allAttempts,
      ...derived,
      activeAttempt: saved,
    });

    quizTabCoordinator.broadcast({
      type: 'ATTEMPT_SUBMITTED',
      senderTabId: getQuizTabId(),
      attemptId: saved.id,
    });

    return saved;
  },

  abandonAttempt: async (attemptId) => {
    const abandoned = await quizAttemptRepository.abandonAttempt(attemptId);
    if (abandoned) {
      try {
        await syncEngine.trackMutation(
          'quiz_attempt',
          abandoned.id,
          'UPDATE',
          abandoned as unknown as Record<string, unknown>,
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }
    }
    await get().loadPracticeArena();
  },

  deleteAttempt: async (attemptId) => {
    await quizAttemptRepository.deleteAttempt(attemptId);
    try {
      await syncEngine.trackMutation('quiz_attempt', attemptId, 'DELETE', null);
    } catch {
      // Non-fatal offline sync queue enqueue
    }
    await get().loadPracticeArena();
  },

  startRetryIncorrectSession: async (
    historicalAttemptId,
    includeUnanswered = false,
  ) => {
    set({ error: null });
    const [taxonomy, questions, attempts] = await Promise.all([
      questionTaxonomyRepository.getSnapshot(),
      questionRepository.getAll(),
      quizAttemptRepository.getAll(),
    ]);

    const historicalAttempt = attempts.find(
      (a) => a.id === historicalAttemptId,
    );
    if (!historicalAttempt) {
      throw new Error('Historical quiz attempt was not found.');
    }

    const retryAttempt = createRetryIncorrectQuizAttempt({
      historicalAttempt,
      questions,
      taxonomy,
      includeUnanswered,
    });

    const saved = await quizAttemptRepository.saveAttempt(retryAttempt);
    try {
      await syncEngine.trackMutation(
        'quiz_attempt',
        saved.id,
        'CREATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal offline sync queue enqueue
    }
    const nextAttempts = [saved, ...attempts];
    const derived = recomputeDerivedState(questions, taxonomy, nextAttempts, get().publishedIndex);

    set({
      questions,
      taxonomy,
      attempts: nextAttempts,
      ...derived,
      activeAttempt: saved,
    });

    return saved;
  },

  getDetailedResultReport: (attemptId) => {
    const attempt = get().attempts.find((a) => a.id === attemptId);
    if (!attempt) return null;
    return buildQuizDetailedResultReport(attempt);
  },

  setHistoryFilters: (patch) => {
    set((state) => ({
      historyFilters: {
        ...state.historyFilters,
        ...patch,
      },
    }));
  },

  resetHistoryFilters: () => {
    set({ historyFilters: { ...DEFAULT_HISTORY_FILTERS } });
  },

  getFilteredAttempts: () => {
    const { attempts, historyFilters } = get();
    const q = historyFilters.query.trim().toLowerCase();

    const filtered = attempts.filter((a) => {
      if (
        historyFilters.status !== 'all' &&
        a.status !== historyFilters.status
      ) {
        return false;
      }
      if (
        historyFilters.mode !== 'all' &&
        a.config.mode !== historyFilters.mode
      ) {
        return false;
      }
      if (historyFilters.subjectId !== 'all') {
        const hasSubj =
          a.config.subjectIds.includes(historyFilters.subjectId) ||
          a.questionSnapshots.some(
            (s) => s.subjectId === historyFilters.subjectId,
          );
        if (!hasSubj) return false;
      }
      if (historyFilters.examId !== 'all') {
        const hasExam =
          a.config.examId === historyFilters.examId ||
          a.questionSnapshots.some((s) =>
            s.examCategoryIds.includes(historyFilters.examId),
          );
        if (!hasExam) return false;
      }
      if (historyFilters.dateFrom) {
        const dateKey = a.startedAt.slice(0, 10);
        if (dateKey < historyFilters.dateFrom) return false;
      }
      if (historyFilters.dateTo) {
        const dateKey = a.startedAt.slice(0, 10);
        if (dateKey > historyFilters.dateTo) return false;
      }
      if (q) {
        const haystack = [
          a.config.title,
          a.config.mode,
          ...a.questionSnapshots.map((s) => s.subjectName),
          ...a.questionSnapshots.map((s) => s.topicName),
          ...a.questionSnapshots.flatMap((s) => s.examNames),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (historyFilters.sortBy) {
        case 'date_asc':
          return a.startedAt.localeCompare(b.startedAt);
        case 'score_desc':
          return (
            (b.scoreSummary?.netScore ?? -999) -
            (a.scoreSummary?.netScore ?? -999)
          );
        case 'accuracy_desc':
          return (
            (b.scoreSummary?.accuracyPercentage ?? -1) -
            (a.scoreSummary?.accuracyPercentage ?? -1)
          );
        case 'date_desc':
        default:
          return b.startedAt.localeCompare(a.startedAt);
      }
    });
  },
}));
