import {
  CURATED_ADDITIONAL_SUBJECTS,
  resolveCanonicalSubjectIdentity,
} from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient } from '@/lib/supabase/client';
import { fetchPublishedQuestionsFromSupabase } from '@/services/repositories/supabase/supabaseQuestionRepository';
import { formatLocalDateKey } from '@/services/analytics/dateRangeUtils';
import { evaluateQuestionResponse } from '@/services/practice/answerEvaluator';
import { buildQuestionSnapshot } from '@/services/practice/questionSelector';
import {
  filterProfessionalKnowledgeTopicsForExams,
  resolveEducationalContentLanguage,
} from '@/services/questionBank/approvedCurriculum';
import {
  dailySubjectStoriesStore,
  questionRepository,
  questionTaxonomyRepository,
  quizAttemptRepository,
  quizAttemptsStore,
} from '@/services/repositories';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import { resolveTaxonomySubjectForStudentSubject } from '@/services/subjects/topicProgressCalculator';
import { syncEngine } from '@/services/sync/syncEngine';
import type {
  DailyStoryStatus,
  DailySubjectStoryRecord,
  Language,
  QuestionRecord,
  QuestionTaxonomySnapshot,
  QuizAttemptRecord,
  SubjectRecord,
  TaxonomyTopicRecord,
} from '@/types/domain';

export const DAILY_STORY_XP_ATTEMPT = 10;
export const DAILY_STORY_XP_CORRECT_BONUS = 5;
export const DAILY_STORY_XP_CORRECT_TOTAL =
  DAILY_STORY_XP_ATTEMPT + DAILY_STORY_XP_CORRECT_BONUS;

/**
 * Explicit mapping from curated additional subjects that legitimately have published
 * MCQs inside the 62 approved curriculum topics. Curated subjects NOT listed here
 * (e.g. Physics, Chemistry, Biology, Hindi Language, CDP, Teaching Aptitude) have no
 * published MCQ bank and must honestly surface `no_bank`.
 */
export const CURATED_SUBJECT_TO_PUBLISHED_TOPIC_IDS: Readonly<
  Record<string, readonly string[]>
> = {
  polity: ['tax_topic_ga_polity'],
  history: [
    'tax_topic_ga_history_geography',
    'tax_topic_ga_ancient_medieval_history',
  ],
  geography: [
    'tax_topic_ga_physical_geography',
    'tax_topic_ga_history_geography',
  ],
  economy: ['tax_topic_ga_economy'],
  banking_awareness: ['tax_topic_ga_economy'],
  static_gk: ['tax_topic_ga_static_gk'],
};

const topicQuestionsCache = new Map<string, QuestionRecord[]>();

export function clearDailyStoryTopicCacheForTests(): void {
  topicQuestionsCache.clear();
}

export function getLocalTodayDateKey(date: Date = new Date()): string {
  return formatLocalDateKey(date);
}

export function getPreviousCalendarDateKey(dateKey: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!parts) return '';
  const dt = new Date(
    Number(parts[1]),
    Number(parts[2]) - 1,
    Number(parts[3]) - 1,
  );
  return formatLocalDateKey(dt);
}

export function getCanonicalSubjectKeyForDailyStory(
  subject: Pick<SubjectRecord, 'id' | 'subjectKey' | 'name' | 'isCustom'>,
): string {
  const identity = resolveCanonicalSubjectIdentity(subject);
  if (identity.coreTemplate) {
    return identity.coreTemplate.subjectKey;
  }
  if (identity.curatedOption) {
    return identity.curatedOption.subjectKey;
  }
  const normalized = (subject.subjectKey || subject.name || subject.id || 'custom')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return normalized ? `custom_${normalized}` : `custom_${subject.id}`;
}

export function buildDailyStoryId(
  dateKey: string,
  canonicalSubjectKey: string,
): string {
  return `${dateKey}__${canonicalSubjectKey}`;
}

export function resolvePublishedTopicsForStudentSubject(
  subject: Pick<SubjectRecord, 'id' | 'subjectKey' | 'name' | 'isCustom'>,
  taxonomy: QuestionTaxonomySnapshot,
  studentExamKeys: readonly string[] = [],
): TaxonomyTopicRecord[] {
  const identity = resolveCanonicalSubjectIdentity(subject);

  if (identity.kind === 'core' && identity.coreTemplate) {
    const taxSubject = resolveTaxonomySubjectForStudentSubject(subject);
    if (!taxSubject) return [];
    const baseTopics = taxonomy.topics
      .filter(
        (t) =>
          t.subjectId === taxSubject.id &&
          t.parentTopicId === null &&
          t.isActive &&
          !t.isArchived,
      )
      .sort((a, b) => a.displayOrder - b.displayOrder);

    if (taxSubject.id === 'tax_subj_professional_knowledge') {
      return filterProfessionalKnowledgeTopicsForExams(
        baseTopics,
        studentExamKeys,
      );
    }
    return baseTopics;
  }

  if (identity.kind === 'curated' && identity.curatedOption) {
    const mappedTopicIds =
      CURATED_SUBJECT_TO_PUBLISHED_TOPIC_IDS[identity.curatedOption.subjectKey];
    if (!mappedTopicIds || mappedTopicIds.length === 0) {
      return [];
    }
    const idSet = new Set(mappedTopicIds);
    return taxonomy.topics
      .filter((t) => idSet.has(t.id) && t.isActive && !t.isArchived)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  // Fallback: if a custom subject explicitly matches a non-core taxonomy subject in tests/admin
  const curatedByName = CURATED_ADDITIONAL_SUBJECTS.find(
    (c) => c.name.trim().toLowerCase() === subject.name.trim().toLowerCase(),
  );
  if (curatedByName) {
    const mappedTopicIds =
      CURATED_SUBJECT_TO_PUBLISHED_TOPIC_IDS[curatedByName.subjectKey];
    if (!mappedTopicIds) return [];
    const idSet = new Set(mappedTopicIds);
    return taxonomy.topics.filter(
      (t) => idSet.has(t.id) && t.isActive && !t.isArchived,
    );
  }

  return [];
}

export function getStoryStatus(
  storyRecord: DailySubjectStoryRecord | undefined | null,
  hasBank: boolean,
): DailyStoryStatus {
  if (!hasBank) {
    return 'no_bank';
  }
  if (storyRecord?.answeredAt) {
    return storyRecord.isCorrect ? 'answered_correct' : 'answered_incorrect';
  }
  return 'new_available';
}

export function deterministicHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

async function loadTopicPublishedQuestions(
  topicId: string,
  taxonomy: QuestionTaxonomySnapshot,
): Promise<QuestionRecord[]> {
  const cached = topicQuestionsCache.get(topicId);
  if (cached && cached.length > 0) {
    return cached;
  }

  let questions: QuestionRecord[] = [];
  try {
    questions = await questionRepository.getPublishedForPractice(taxonomy, {
      topicId,
    });
  } catch {
    questions = [];
  }

  if (questions.length === 0) {
    try {
      const localAll = await questionRepository.getAll();
      questions = localAll.filter(
        (q) => q.topicId === topicId && q.status === 'published',
      );
    } catch {
      questions = [];
    }
  }

  const eligible = questions.filter(
    (q) => q.status === 'published' && q.type === 'single_choice' && q.options.length >= 2,
  );
  if (eligible.length > 0) {
    topicQuestionsCache.set(topicId, eligible);
  }
  return eligible;
}

export async function checkSubjectsHaveBank(
  subjects: readonly SubjectRecord[],
  studentExamKeys: readonly string[] = [],
): Promise<Record<string, boolean>> {
  const taxonomy = await questionTaxonomyRepository.getSnapshot();
  const publishedIndex =
    (await questionRepository.getPublishedIndex?.().catch(() => [])) ?? [];

  const indexedCountByTopic = new Map<string, number>();
  for (const entry of publishedIndex) {
    indexedCountByTopic.set(entry.topic_id, entry.questions.length);
  }

  // Fallback check against local questionRepository when static index is unavailable (e.g. unit tests)
  let storedCountByTopic: Map<string, number> | null = null;
  if (indexedCountByTopic.size === 0) {
    storedCountByTopic = new Map<string, number>();
    try {
      const allStored = await questionRepository.getAll();
      for (const q of allStored) {
        if (q.status === 'published' && q.type === 'single_choice') {
          storedCountByTopic.set(
            q.topicId,
            (storedCountByTopic.get(q.topicId) ?? 0) + 1,
          );
        }
      }
    } catch {
      // ignore
    }
  }

  const result: Record<string, boolean> = {};
  for (const subject of subjects) {
    const canonicalKey = getCanonicalSubjectKeyForDailyStory(subject);
    const resolvedTopics = resolvePublishedTopicsForStudentSubject(
      subject,
      taxonomy,
      studentExamKeys,
    );
    if (resolvedTopics.length === 0) {
      result[canonicalKey] = false;
      continue;
    }

    let hasBank = resolvedTopics.some(
      (t) =>
        (indexedCountByTopic.get(t.id) ?? 0) > 0 ||
        (storedCountByTopic?.get(t.id) ?? 0) > 0 ||
        (topicQuestionsCache.get(t.id)?.length ?? 0) > 0,
    );

    // The static catalogue can be empty even when Supabase has published MCQs.
    // Search across the resolved subject, rather than probing its first topic:
    // QA-ARI-005 / 006 are not the first Quantitative Aptitude topics.
    if (!hasBank && indexedCountByTopic.size === 0 && getSupabaseClient()) {
      const eligibleTopicIds = new Set(resolvedTopics.map((t) => t.id));
      try {
        for (let page = 1; page <= 20 && !hasBank; page += 1) {
          const remote = await fetchPublishedQuestionsFromSupabase({
            subjectId: resolvedTopics[0]!.subjectId,
            page,
            pageSize: 100,
          });
          for (const q of remote.items) {
            if (!eligibleTopicIds.has(q.topicId)) continue;
            hasBank = true;
            const cached = topicQuestionsCache.get(q.topicId) ?? [];
            if (!cached.some((existing) => existing.id === q.id)) {
              topicQuestionsCache.set(q.topicId, [...cached, q]);
            }
          }
          if (!remote.hasMore) break;
        }
      } catch {
        // No speculative positive status on remote errors. Existing cache
        // remains available for offline use.
      }
    }
    if (!hasBank && indexedCountByTopic.size === 0 && !getSupabaseClient()) {
      // Offline/local fallback: check the full set, not only the first topic.
      for (const topic of resolvedTopics) {
        if ((await loadTopicPublishedQuestions(topic.id, taxonomy)).length > 0) {
          hasBank = true;
          break;
        }
      }
    }

    result[canonicalKey] = hasBank;
  }

  return result;
}

export async function getAllDailyStoriesForDate(
  dateKey: string = getLocalTodayDateKey(),
  userId: string = DEMO_USER_ID,
): Promise<DailySubjectStoryRecord[]> {
  const all = dailySubjectStoriesStore.read() ?? [];
  return all.filter(
    (item) =>
      item.dateKey === dateKey &&
      recordBelongsToLocalUser(item.userId, userId),
  );
}

export async function loadQuestionRecordForStory(
  story: DailySubjectStoryRecord,
  taxonomySnapshot?: QuestionTaxonomySnapshot,
): Promise<QuestionRecord | null> {
  const taxonomy =
    taxonomySnapshot ?? (await questionTaxonomyRepository.getSnapshot());
  const topicQuestions = await loadTopicPublishedQuestions(
    story.topicId,
    taxonomy,
  );
  const matched = topicQuestions.find((q) => q.id === story.questionId);
  if (matched) return matched;

  try {
    const direct = await questionRepository.getById(story.questionId);
    if (direct && direct.status === 'published') return direct;
  } catch {
    // ignore
  }
  return null;
}

export async function ensureDailyStoryAssignment(params: {
  subject: SubjectRecord;
  dateKey?: string;
  userId?: string;
  studentExamKeys?: readonly string[];
}): Promise<{
  story: DailySubjectStoryRecord | null;
  question: QuestionRecord | null;
  hasBank: boolean;
}> {
  const dateKey = params.dateKey ?? getLocalTodayDateKey();
  const userId = params.userId ?? DEMO_USER_ID;
  const canonicalSubjectKey = getCanonicalSubjectKeyForDailyStory(params.subject);
  const storyId = buildDailyStoryId(dateKey, canonicalSubjectKey);

  const [taxonomy, publishedIndex] = await Promise.all([
    questionTaxonomyRepository.getSnapshot(),
    questionRepository.getPublishedIndex?.().catch(() => []) ?? Promise.resolve([]),
  ]);
  const existingStories = dailySubjectStoriesStore.read() ?? [];

  const existing = existingStories.find(
    (s) =>
      (s.id === storyId ||
        (s.dateKey === dateKey &&
          s.canonicalSubjectKey === canonicalSubjectKey)) &&
      recordBelongsToLocalUser(s.userId, userId),
  );

  if (existing) {
    const loadedQuestion = await loadQuestionRecordForStory(existing, taxonomy);
    if (loadedQuestion || existing.answeredAt) {
      return {
        story: existing,
        question: loadedQuestion,
        hasBank: Boolean(loadedQuestion),
      };
    }
  }

  const candidateTopics = resolvePublishedTopicsForStudentSubject(
    params.subject,
    taxonomy,
    params.studentExamKeys ?? [],
  );

  if (candidateTopics.length === 0) {
    return { story: null, question: null, hasBank: false };
  }

  const indexedCountByTopic = new Map<string, number>();
  for (const entry of publishedIndex) {
    indexedCountByTopic.set(entry.topic_id, entry.questions.length);
  }

  const topicsWithPotential =
    indexedCountByTopic.size > 0
      ? candidateTopics.filter((t) => (indexedCountByTopic.get(t.id) ?? 0) > 0)
      : candidateTopics;

  const searchPoolTopics =
    topicsWithPotential.length > 0 ? topicsWithPotential : candidateTopics;

  // Deterministic start topic so we only fetch one topic file in typical 62-topic bank usage
  const topicStartIdx =
    deterministicHash(`${userId}:${dateKey}:${canonicalSubjectKey}:topic`) %
    searchPoolTopics.length;

  let chosenTopic: TaxonomyTopicRecord | null = null;
  let chosenQuestions: QuestionRecord[] = [];

  for (let offset = 0; offset < searchPoolTopics.length; offset++) {
    const topic =
      searchPoolTopics[(topicStartIdx + offset) % searchPoolTopics.length]!;
    const questions = await loadTopicPublishedQuestions(topic.id, taxonomy);
    if (questions.length > 0) {
      chosenTopic = topic;
      chosenQuestions = questions;
      break;
    }
  }

  if (!chosenTopic || chosenQuestions.length === 0) {
    return { story: null, question: null, hasBank: false };
  }

  // Prefer bilingual questions when available
  const bilingualPool = chosenQuestions.filter(
    (q) => Boolean(q.statementHi?.trim()) && Boolean(q.explanationHi?.trim()),
  );
  const workingPool =
    bilingualPool.length > 0 ? bilingualPool : chosenQuestions;

  // Exclude yesterday's / most recent assigned question for this subject to avoid consecutive repeats
  const prevDateKey = getPreviousCalendarDateKey(dateKey);
  const priorStoriesForSubject = existingStories
    .filter(
      (s) =>
        s.canonicalSubjectKey === canonicalSubjectKey &&
        s.dateKey < dateKey &&
        recordBelongsToLocalUser(s.userId, userId),
    )
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const lastQuestionId =
    priorStoriesForSubject.find((s) => s.dateKey === prevDateKey)?.questionId ??
    priorStoriesForSubject[0]?.questionId ??
    null;

  const filteredPool =
    lastQuestionId && workingPool.length > 1
      ? workingPool.filter((q) => q.id !== lastQuestionId)
      : workingPool;

  const finalPool = filteredPool.length > 0 ? filteredPool : workingPool;
  const pickIdx =
    deterministicHash(`${userId}:${dateKey}:${canonicalSubjectKey}:question`) %
    finalPool.length;
  const pickedQuestion = finalPool[pickIdx]!;

  const nowIso = new Date().toISOString();
  const newStory: DailySubjectStoryRecord = {
    id: storyId,
    userId,
    dateKey,
    subjectId: params.subject.id,
    canonicalSubjectKey,
    questionId: pickedQuestion.id,
    topicId: chosenTopic.id,
    topicCode: pickedQuestion.topicCode ?? chosenTopic.topicCode ?? chosenTopic.id,
    selectedOptionId: null,
    correctOptionId: null,
    isCorrect: null,
    xpAwarded: 0,
    assignedAt: nowIso,
    answeredAt: null,
    quizAttemptId: null,
    updatedAt: nowIso,
  };

  const nextStories = [
    ...existingStories.filter((s) => s.id !== storyId),
    newStory,
  ];
  dailySubjectStoriesStore.write(nextStories);

  try {
    await syncEngine.trackMutation(
      'daily_subject_story',
      newStory.id,
      'CREATE',
      newStory as unknown as Record<string, unknown>,
    );
  } catch {
    // Non-fatal offline sync outbox enqueue
  }

  return {
    story: newStory,
    question: pickedQuestion,
    hasBank: true,
  };
}

export async function submitDailyStoryAnswer(params: {
  subject: SubjectRecord;
  story: DailySubjectStoryRecord;
  question: QuestionRecord;
  selectedOptionId: string;
  uiLanguage: Language;
  userId?: string;
}): Promise<{
  story: DailySubjectStoryRecord;
  attempt: QuizAttemptRecord | null;
  isCorrect: boolean;
  xpAwarded: number;
  addedToRevision: boolean;
}> {
  const userId = params.userId ?? DEMO_USER_ID;
  const allStories = dailySubjectStoriesStore.read() ?? [];
  const persisted =
    allStories.find((s) => s.id === params.story.id) ?? params.story;

  // Idempotency guard: only one submission allowed per subject per day
  if (persisted.answeredAt) {
    return {
      story: persisted,
      attempt: null,
      isCorrect: Boolean(persisted.isCorrect),
      xpAwarded: persisted.xpAwarded,
      addedToRevision: false,
    };
  }

  const taxonomy = await questionTaxonomyRepository.getSnapshot();
  const snapshot = buildQuestionSnapshot(
    params.question,
    taxonomy,
    false,
    () => 0.5,
  );
  const response = {
    kind: 'single_choice' as const,
    selectedOptionId: params.selectedOptionId,
  };
  const evaluation = evaluateQuestionResponse(snapshot, response);
  const isCorrect = evaluation.status === 'correct';
  const xpAwarded = isCorrect
    ? DAILY_STORY_XP_CORRECT_TOTAL
    : DAILY_STORY_XP_ATTEMPT;
  const correctOptionId =
    params.question.answer.kind === 'single_choice'
      ? params.question.answer.correctOptionId
      : null;

  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  const attemptId = `daily_story_${persisted.dateKey}_${persisted.canonicalSubjectKey}`;

  const attempt: QuizAttemptRecord = {
    id: attemptId,
    userId,
    config: {
      mode: 'topic_practice',
      title: `${params.subject.name} · Daily QOTD (${persisted.dateKey})`,
      examId: 'all',
      subjectIds: [params.subject.id],
      topicId: persisted.topicId,
      subtopicId: persisted.canonicalSubjectKey,
      difficulty: params.question.difficulty,
      questionTypes: [params.question.type],
      language: resolveEducationalContentLanguage(params.uiLanguage),
      tag: 'daily_subject_story',
      requestedQuestionCount: 1,
      timingMode: 'untimed',
      durationMinutes: null,
      pausePolicy: 'disabled',
      feedbackMode: 'immediate',
      shuffleQuestions: false,
      shuffleOptions: false,
      excludeAttemptedQuestions: false,
    },
    status: 'completed',
    currentQuestionIndex: 0,
    questionIds: [params.question.id],
    questionSnapshots: [snapshot],
    itemStates: {
      [params.question.id]: {
        questionId: params.question.id,
        visited: true,
        markedForReview: false,
        hintRevealed: false,
        immediateChecked: true,
        response,
        evaluation,
        timeSpentMs: 15_000,
        lastAnsweredAt: nowIso,
      },
    },
    timer: {
      timingMode: 'untimed',
      pausePolicy: 'disabled',
      configuredDurationMs: null,
      startedAtMs: nowMs,
      lastTransitionAtMs: nowMs,
      lastHeartbeatAtMs: nowMs,
      pausedAtMs: null,
      accumulatedPausedMs: 0,
      accumulatedElapsedMs: 15_000,
      submittedAtMs: nowMs,
      expiredByTimer: false,
      ownerTabId: 'daily_story',
      hasClockAnomaly: false,
    },
    scoreSummary: {
      totalQuestions: 1,
      attemptedCount: 1,
      correctCount: isCorrect ? 1 : 0,
      incorrectCount: isCorrect ? 0 : 1,
      unansweredCount: 0,
      pendingManualReviewCount: 0,
      markedForReviewCount: 0,
      totalPossibleMarks: evaluation.maxMarks || 1,
      autoGradablePossibleMarks: evaluation.maxMarks || 1,
      marksEarned: evaluation.marksAwarded,
      negativeMarksDeducted: evaluation.negativeMarksDeducted,
      netScore: evaluation.netMarks,
      scorePercentage: isCorrect ? 100 : 0,
      accuracyPercentage: isCorrect ? 100 : 0,
      isProvisionalScore: false,
      totalTimeTakenMs: 15_000,
      averageTimePerAttemptedMs: 15_000,
    },
    selectionWarnings: [],
    startedAt: nowIso,
    submittedAt: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await quizAttemptRepository.saveAttempt(attempt);
  try {
    await syncEngine.trackMutation(
      'quiz_attempt',
      attempt.id,
      'CREATE',
      attempt as unknown as Record<string, unknown>,
    );
  } catch {
    // Non-fatal
  }

  let addedToRevision = false;
  if (!isCorrect) {
    const { useRevisionStore } = await import('@/store/useRevisionStore');
    const revRes = await useRevisionStore
      .getState()
      .processFinalizedAttempt(attempt, persisted.dateKey);
    addedToRevision =
      revRes.newlyCapturedEntryIds.length > 0 ||
      revRes.updatedEntryIds.length > 0 ||
      !isCorrect;
  }

  const updatedStory: DailySubjectStoryRecord = {
    ...persisted,
    selectedOptionId: params.selectedOptionId,
    correctOptionId,
    isCorrect,
    xpAwarded,
    answeredAt: nowIso,
    quizAttemptId: attempt.id,
    updatedAt: nowIso,
  };

  const nextStories = allStories.some((s) => s.id === updatedStory.id)
    ? allStories.map((s) => (s.id === updatedStory.id ? updatedStory : s))
    : [...allStories, updatedStory];
  dailySubjectStoriesStore.write(nextStories);

  try {
    await syncEngine.trackMutation(
      'daily_subject_story',
      updatedStory.id,
      'UPDATE',
      updatedStory as unknown as Record<string, unknown>,
    );
  } catch {
    // Non-fatal
  }

  // Synchronize XP/gamification, subject topic metrics (e.g. 0/50 -> 1/50), and consistency
  const [
    { useGamificationStore },
    { useSubjectStore },
    { useConsistencyStore },
  ] = await Promise.all([
    import('@/store/useGamificationStore'),
    import('@/store/useSubjectStore'),
    import('@/store/useConsistencyStore'),
  ]);

  await useGamificationStore.getState().hydrateAndSync({
    referenceDateKey: persisted.dateKey,
    emitNotifications: true,
  });
  await useSubjectStore.getState().loadSubjects();
  if (useConsistencyStore.getState().status !== 'idle') {
    await useConsistencyStore.getState().refreshConsistencyModule(true);
  }

  return {
    story: updatedStory,
    attempt,
    isCorrect,
    xpAwarded,
    addedToRevision,
  };
}

export interface DailyAnswerDistribution {
  totalResponses: number;
  percentages: Record<string, number>;
  counts: Record<string, number>;
  hasResponses: boolean;
}

export function computeHamiltonPercentages(
  counts: Record<string, number>,
  optionIds: readonly string[],
): Record<string, number> {
  const total = optionIds.reduce((sum, id) => sum + (counts[id] ?? 0), 0);
  if (total <= 0) {
    const empty: Record<string, number> = {};
    for (const id of optionIds) empty[id] = 0;
    return empty;
  }

  const quotas: { id: string; floor: number; fraction: number; originalIndex: number }[] = [];
  let floorSum = 0;

  optionIds.forEach((id, idx) => {
    const count = counts[id] ?? 0;
    const exact = (count / total) * 100;
    const floor = Math.floor(exact);
    const fraction = exact - floor;
    floorSum += floor;
    quotas.push({ id, floor, fraction, originalIndex: idx });
  });

  let remainder = 100 - floorSum;
  quotas.sort((a, b) => {
    if (b.fraction !== a.fraction) {
      return b.fraction - a.fraction;
    }
    return a.originalIndex - b.originalIndex;
  });

  const result: Record<string, number> = {};
  for (let i = 0; i < quotas.length; i++) {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder--;
    result[quotas[i].id] = quotas[i].floor + extra;
  }

  return result;
}

export function getDailyQuestionAnswerDistribution(
  questionId: string,
  optionIds: readonly string[],
): DailyAnswerDistribution {
  const counts: Record<string, number> = {};
  for (const id of optionIds) counts[id] = 0;

  const stories = dailySubjectStoriesStore.read() ?? [];
  const recordedStoryAttemptIds = new Set<string>();

  for (const story of stories) {
    if (
      story.questionId === questionId &&
      story.selectedOptionId &&
      counts[story.selectedOptionId] !== undefined
    ) {
      counts[story.selectedOptionId]++;
      if (story.quizAttemptId) {
        recordedStoryAttemptIds.add(story.quizAttemptId);
      }
    }
  }

  const attempts = quizAttemptsStore.read() ?? [];
  for (const attempt of attempts) {
    if (recordedStoryAttemptIds.has(attempt.id)) continue;
    const itemState = attempt.itemStates?.[questionId];
    if (
      itemState?.response?.kind === 'single_choice' &&
      itemState.response.selectedOptionId &&
      counts[itemState.response.selectedOptionId] !== undefined
    ) {
      counts[itemState.response.selectedOptionId]++;
      continue;
    }
    const legacyAnswers = (
      attempt as { userAnswers?: Array<{ questionId: string; selectedOptionId?: string }> }
    ).userAnswers;
    if (!legacyAnswers) continue;
    for (const ans of legacyAnswers) {
      if (
        ans.questionId === questionId &&
        ans.selectedOptionId &&
        counts[ans.selectedOptionId] !== undefined
      ) {
        counts[ans.selectedOptionId]++;
      }
    }
  }

  const totalResponses = optionIds.reduce((sum, id) => sum + (counts[id] ?? 0), 0);
  const percentages = computeHamiltonPercentages(counts, optionIds);

  return {
    totalResponses,
    percentages,
    counts,
    hasResponses: totalResponses > 0,
  };
}

