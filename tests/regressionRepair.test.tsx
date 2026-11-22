import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import {
  CORE_SUBJECT_TEMPLATES,
  createDefaultOnboardingProfile,
} from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { formatLocalDateKey } from '@/services/timetable/recurrenceEngine';
import {
  onboardingProfileStore,
  quizAttemptRepository,
  subjectRepository,
  subjectsStore,
  timetableBlocksStore,
} from '@/services/repositories';
import { buildDefaultPracticeConfig } from '@/services/practice/quizAttemptEngine';
import { getQuizTabId } from '@/services/practice/quizTimerEngine';
import { mapRowToTimetableBlock } from '@/services/repositories/supabase/mappers';
import { timetableSessionBlockSchema } from '@/lib/validation/timetable';
import {
  buildCanonicalTopicsForSubject,
  computeCanonicalTopicAttemptStats,
  countMasteredCanonicalTopics,
  deriveTopicStatusFromAttemptCount,
} from '@/services/subjects/topicProgressCalculator';
import { buildDueRevisionQueue } from '@/services/revision/revisionQueueAndCalendarEngine';
import { STARTER_TAXONOMY_TOPICS } from '@/services/questionBank/starterTaxonomy';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type {
  QuizAttemptRecord,
  QuizQuestionSnapshot,
  SubjectRecord,
  TimetableSessionBlock,
} from '@/types/domain';
import { renderRoute } from './renderRoute';
import * as supabaseClientModule from '@/lib/supabase/client';

// Subject and timetable persistence tests must not be redirected by a
// previously active guided product tour. Tour navigation has its own tests.
import { vi } from 'vitest';
vi.mock('@/features/tour/components/ProductTourOverlay', () => ({
  ProductTourOverlay: () => null,
}));

type StoredQuizAttemptRecord = QuizAttemptRecord & { userId?: string };

function makeTopicAttempt(params: {
  id: string;
  topicId: string;
  subjectId: string;
  questionIds: string[];
  incorrectQuestionIds?: string[];
  status?: QuizAttemptRecord['status'];
  userId?: string;
}): StoredQuizAttemptRecord {
  const nowIso = '2026-11-12T10:00:00.000Z';
  const incorrectSet = new Set(params.incorrectQuestionIds ?? []);
  const snapshots: QuizQuestionSnapshot[] = params.questionIds.map((qId) => ({
    questionId: qId,
    version: 1,
    type: 'single_choice',
    statement: `Question ${qId}`,
    language: 'en',
    options: [
      { id: 'opt-a', text: 'Answer A' },
      { id: 'opt-b', text: 'Answer B' },
      { id: 'opt-c', text: 'Answer C' },
      { id: 'opt-d', text: 'Answer D' },
    ],
    optionOrderIds: ['opt-a', 'opt-b', 'opt-c', 'opt-d'],
    answerSnapshot: { kind: 'single_choice', correctOptionId: 'opt-a' },
    explanation: 'Option A is correct.',
    solutionSteps: 'Check option A.',
    subjectId: params.subjectId,
    subjectName: 'Quantitative Aptitude',
    topicId: params.topicId,
    topicName: 'Percentage',
    subtopicId: null,
    examCategoryIds: ['tax_exam_ibps_so'],
    examNames: ['IBPS SO'],
    difficulty: 'medium',
    marks: 1,
    negativeMarks: 0.25,
    estimatedSeconds: 60,
    tags: [],
  }));

  const itemStates: QuizAttemptRecord['itemStates'] = {};
  for (const qId of params.questionIds) {
    const isWrong = incorrectSet.has(qId);
    itemStates[qId] = {
      questionId: qId,
      visited: true,
      markedForReview: false,
      hintRevealed: false,
      immediateChecked: true,
      response: {
        kind: 'single_choice',
        selectedOptionId: isWrong ? 'opt-b' : 'opt-a',
      },
      evaluation: {
        questionId: qId,
        status: isWrong ? 'incorrect' : 'correct',
        isAttempted: true,
        isCorrect: !isWrong,
        requiresManualReview: false,
        maxMarks: 1,
        negativeMarks: 0.25,
        marksAwarded: isWrong ? 0 : 1,
        negativeMarksDeducted: isWrong ? 0.25 : 0,
        netMarks: isWrong ? -0.25 : 1,
      },
      timeSpentMs: 15000,
      lastAnsweredAt: nowIso,
    };
  }

  const startedAtMs = Date.parse(nowIso);
  return {
    id: params.id,
    userId: params.userId ?? DEMO_USER_ID,
    config: buildDefaultPracticeConfig({
      title: `Session ${params.id}`,
      mode: 'topic_practice',
      subjectIds: [params.subjectId],
      topicId: params.topicId,
      requestedQuestionCount: params.questionIds.length,
      timingMode: 'untimed',
      feedbackMode: 'immediate',
      excludeAttemptedQuestions: false,
    }),
    status: params.status ?? 'completed',
    currentQuestionIndex: 0,
    questionIds: params.questionIds,
    questionSnapshots: snapshots,
    itemStates,
    selectionWarnings: [],
    timer: {
      timingMode: 'untimed',
      pausePolicy: 'allowed',
      configuredDurationMs: null,
      startedAtMs,
      lastTransitionAtMs: startedAtMs,
      lastHeartbeatAtMs: startedAtMs,
      pausedAtMs: null,
      accumulatedPausedMs: 0,
      accumulatedElapsedMs: 15000,
      submittedAtMs:
        (params.status ?? 'completed') === 'completed' ? startedAtMs + 15000 : null,
      expiredByTimer: false,
      ownerTabId: getQuizTabId(),
      hasClockAnomaly: false,
    },
    scoreSummary: null,
    startedAt: nowIso,
    submittedAt: (params.status ?? 'completed') === 'completed' ? nowIso : null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

describe('Regression Repair Suite: Favorites, Subjects, Topic Mastery, Revision Capture & Timetable', () => {
  beforeEach(() => {
    // This suite exercises local repository persistence and synthetic UUID
    // ownership, not a real staging backend. Prevent presence/RPC/WebSocket
    // calls from escaping the jsdom test worker.
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(null);
    window.localStorage.clear();
    useAuthStore.getState().resetForTesting();
    useSubjectStore.getState().resetStoreForTests();
    useTimetableStore.getState().resetStoreForTests();
    useOnboardingStore.setState({
      status: 'idle',
      profile: {
        ...createDefaultOnboardingProfile(DEMO_USER_ID),
        onboardingCompleted: true,
      },
      completedSteps: [],
      savedCompletedProfile: null,
    });
    onboardingProfileStore.write({
      ...createDefaultOnboardingProfile(DEMO_USER_ID),
      onboardingCompleted: true,
    });
    useRevisionStore.setState({
      notebookEntries: [],
      savedQuestions: [],
      schedules: [],
      isHydrated: false,
      isLoading: false,
      error: null,
    });
    usePracticeStore.setState({
      attempts: [],
      activeAttempt: null,
      isHydrated: false,
      isLoading: false,
    });
  });

  it('Phase 1: shows all 7 primary subjects + custom subject in Favorite Subjects editor, enforces/indicates 5-max limit, saves & persists after refresh', async () => {
    useAuthStore.getState().enterLocalWorkspace();

    // Seed a custom subject AND core subjects with legacy hyphenated favorite IDs
    const customSubj = await subjectRepository.saveSubject(
      {
        name: 'Indian Economy',
        category: 'custom',
        iconKey: 'book-open',
        colorKey: 'mint',
        priority: 'medium',
        difficulty: 'medium',
        dailyTargetMinutes: 30,
        examIds: [],
        isActive: true,
        isCustom: true,
      },
      DEMO_USER_ID,
    );

    await useGamificationStore.getState().hydrateAndSync();
    await useGamificationStore.getState().updatePersonalizationProfile({
      displayName: 'Harshit',
      favoriteSubjectIds: ['sub-quant', 'sub-verbal-reasoning', 'sub-speed-maths', 'sub-english'],
    });
    await useSubjectStore.getState().loadSubjects();

    const firstRender = renderRoute(ROUTES.profile);

    await waitFor(() => {
      expect(screen.getByTestId('student-profile-favorite-subjects-editor')).toBeInTheDocument();
    });

    // All 7 canonical primary subjects + Indian Economy must appear in selector
    for (const tpl of CORE_SUBJECT_TEMPLATES) {
      expect(
        screen.getByTestId(`favorite-subject-option-${tpl.subjectKey}`),
      ).toBeInTheDocument();
    }
    expect(screen.getByText('Indian Economy')).toBeInTheDocument();

    // Normalized legacy IDs show 4 / 5 selected initially
    expect(screen.getByTestId('favorite-subjects-count-badge')).toHaveTextContent('4 / 5');

    // Select a 5th favorite: General Awareness
    fireEvent.click(screen.getByTestId('favorite-subject-option-general_awareness'));
    expect(screen.getByTestId('favorite-subjects-count-badge')).toHaveTextContent('5 / 5');
    expect(screen.getByTestId('favorite-subjects-limit-indicator')).toBeInTheDocument();

    // Attempting to select a 6th (Computer Knowledge) is blocked at 5
    fireEvent.click(screen.getByTestId('favorite-subject-option-computer_knowledge'));
    expect(screen.getByTestId('favorite-subjects-count-badge')).toHaveTextContent('5 / 5');

    // Replace one favorite: deselect Speed Maths, then select Computer Knowledge
    fireEvent.click(screen.getByTestId('favorite-subject-option-speed_maths'));
    expect(screen.getByTestId('favorite-subjects-count-badge')).toHaveTextContent('4 / 5');
    fireEvent.click(screen.getByTestId('favorite-subject-option-computer_knowledge'));
    expect(screen.getByTestId('favorite-subjects-count-badge')).toHaveTextContent('5 / 5');

    // Save changes
    fireEvent.click(screen.getByTestId('student-profile-save-button'));

    await waitFor(() => {
      expect(screen.getByTestId('student-profile-saved-banner')).toBeInTheDocument();
    });

    // Academic Summary immediately reflects updated 5 favorites
    const summaryContainer = screen.getByTestId('student-profile-favorite-subjects-summary');
    expect(summaryContainer).toHaveTextContent('Quantitative Aptitude');
    expect(summaryContainer).toHaveTextContent('Verbal Reasoning');
    expect(summaryContainer).toHaveTextContent('English');
    expect(summaryContainer).toHaveTextContent('General Awareness');
    expect(summaryContainer).toHaveTextContent('Computer Knowledge');
    expect(summaryContainer).not.toHaveTextContent('Speed Maths');

    // Unmount and re-mount (simulating page refresh) and re-verify persisted favorites
    firstRender.unmount();
    await useGamificationStore.getState().hydrateAndSync();
    renderRoute(ROUTES.profile);

    await waitFor(() => {
      const reloadedSummary = screen.getByTestId('student-profile-favorite-subjects-summary');
      expect(reloadedSummary).toHaveTextContent('Computer Knowledge');
      expect(reloadedSummary).toHaveTextContent('General Awareness');
      expect(reloadedSummary).not.toHaveTextContent('Speed Maths');
    });
    expect(customSubj.id).toBeTruthy();
  });

  it('Phase 2: Subjects page restores all 7 canonical subjects in Subject Stories & Cards even with partial saved subjects & 0 attempts', async () => {
    useAuthStore.getState().enterLocalWorkspace();

    // Store only 4 canonical subjects in subjectsStore to simulate broken regression state
    const partialFour: SubjectRecord[] = CORE_SUBJECT_TEMPLATES.slice(0, 4).map(
      (tpl, idx) => ({
        id: tpl.id,
        userId: DEMO_USER_ID,
        subjectKey: tpl.subjectKey,
        name: tpl.name,
        description: tpl.description,
        category: 'competitive',
        iconKey: tpl.iconKey,
        colorKey: tpl.colorKey,
        priority: tpl.priority,
        difficulty: tpl.difficulty,
        dailyTargetMinutes: tpl.dailyTargetMinutes,
        examIds: ['tax_exam_ibps_so'],
        isActive: true,
        isCustom: false,
        displayOrder: idx,
        source: 'user',
        createdAt: '2026-11-01T08:00:00.000Z',
        updatedAt: '2026-11-01T08:00:00.000Z',
      }),
    );
    subjectsStore.write(partialFour);

    // The repository automatically repairs missing canonical built-ins,
    // rather than silently losing the four already saved.
    const { router: subjectsRouter } = renderRoute(ROUTES.subjects);
    await waitFor(() => {
      expect(subjectsRouter.state.location.pathname).toBe(ROUTES.subjects);
      expect(useSubjectStore.getState().subjectsWithMetrics).toHaveLength(7);
    });
    await waitFor(() => {
      for (const tpl of CORE_SUBJECT_TEMPLATES) {
        expect(screen.getByTestId(`subject-card-${tpl.id}`)).toBeInTheDocument();
        expect(screen.getByTestId(`subject-story-item-${tpl.id}`)).toBeInTheDocument();
      }
    });

    // Verify canonical 62 topics sum across all 7 subjects with 0 completed at 0 attempts
    const metrics = useSubjectStore.getState().subjectsWithMetrics;
    expect(metrics).toHaveLength(7);
    const totalTopics = metrics.reduce((sum, m) => sum + m.topicProgress.totalTopics, 0);
    expect(totalTopics).toBe(62);
    expect(metrics.every((m) => m.topicProgress.completedTopics === 0)).toBe(true);
  });

  it('Phase 3 & 4: enforces 0/50 -> not_started, 1..49/50 -> in_progress (no premature mastery), deduplicates repeats, and updates Mastered Topics in Student Profile at 50/50', async () => {
    useAuthStore.getState().enterLocalWorkspace();

    expect(deriveTopicStatusFromAttemptCount(0, 50).status).toBe('not_started');
    expect(deriveTopicStatusFromAttemptCount(1, 50)).toMatchObject({
      status: 'in_progress',
      masteryState: 'learning',
    });
    expect(deriveTopicStatusFromAttemptCount(10, 50)).toMatchObject({
      status: 'in_progress',
      masteryState: 'learning',
    });
    expect(deriveTopicStatusFromAttemptCount(49, 50)).toMatchObject({
      status: 'in_progress',
      masteryState: 'learning',
    });
    expect(deriveTopicStatusFromAttemptCount(50, 50)).toMatchObject({
      status: 'completed',
      masteryState: 'mastered',
      completionPercentage: 100,
    });

    const pctTopic = STARTER_TAXONOMY_TOPICS.find(
      (t) => t.id === 'tax_topic_math_percentage',
    )!;
    expect(pctTopic).toBeDefined();

    const qaSubj: SubjectRecord = {
      id: 'sub_quant',
      userId: DEMO_USER_ID,
      subjectKey: 'quantitative_aptitude',
      name: 'Quantitative Aptitude',
      category: 'competitive',
      iconKey: 'calculator',
      colorKey: 'sky',
      priority: 'high',
      difficulty: 'medium',
      dailyTargetMinutes: 45,
      examIds: [],
      isActive: true,
      isCustom: false,
      displayOrder: 0,
      source: 'user',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    };

    // Repeating the exact same 1 question 5 times stays 1 / 50 -> in_progress
    const repeatedSameQ = Array.from({ length: 5 }, (_, idx) =>
      makeTopicAttempt({
        id: `repeat-${idx}`,
        topicId: pctTopic.id,
        subjectId: pctTopic.subjectId,
        questionIds: ['QA-PCT-001'],
      }),
    );
    const repeatStats = computeCanonicalTopicAttemptStats(repeatedSameQ);
    expect(repeatStats.get(pctTopic.id)?.attemptedCount).toBe(1);
    expect(repeatStats.get(pctTopic.id)?.status).toBe('in_progress');
    expect(countMasteredCanonicalTopics(repeatedSameQ)).toBe(0);

    // Attempting 49 distinct questions -> in_progress (NOT mastered)
    const fortyNineIds = Array.from(
      { length: 49 },
      (_, idx) => `QA-PCT-${String(idx + 1).padStart(3, '0')}`,
    );
    const attempt49 = makeTopicAttempt({
      id: 'att-49',
      topicId: pctTopic.id,
      subjectId: pctTopic.subjectId,
      questionIds: fortyNineIds,
    });
    const topics49 = buildCanonicalTopicsForSubject({
      subject: qaSubj,
      storedTopics: [],
      quizAttempts: [attempt49],
    });
    expect(topics49.find((t) => t.id === pctTopic.id)?.status).toBe('in_progress');
    expect(countMasteredCanonicalTopics([attempt49])).toBe(0);

    // Attempting the 50th distinct question -> completed / mastered
    const attempt50th = makeTopicAttempt({
      id: 'att-50',
      topicId: pctTopic.id,
      subjectId: pctTopic.subjectId,
      questionIds: ['QA-PCT-050'],
      status: 'in_progress', // Inline practice checked immediately also counts
    });
    await quizAttemptRepository.saveAttempt(attempt49);
    await quizAttemptRepository.saveAttempt(attempt50th);

    const topics50 = buildCanonicalTopicsForSubject({
      subject: qaSubj,
      storedTopics: [],
      quizAttempts: [attempt49, attempt50th],
    });
    expect(topics50.find((t) => t.id === pctTopic.id)?.status).toBe('completed');
    expect(countMasteredCanonicalTopics([attempt49, attempt50th])).toBe(1);

    // Render Student Profile -> verifies "Mastered Topics" label and value 1
    await useGamificationStore.getState().hydrateAndSync();
    renderRoute(ROUTES.profile);

    await waitFor(() => {
      const milestone = screen.getByTestId('student-milestone-mastered-topics');
      expect(milestone).toHaveTextContent('Mastered Topics');
      expect(milestone).toHaveTextContent('1');
    });
    expect(screen.queryByText('Mastered Questions')).not.toBeInTheDocument();
  });

  it('Phase 5: automatically sends every incorrectly answered question (inline + finalized quiz) into Mistake Notebook and Due Queue idempotently', async () => {
    // 1. Inline practice checkImmediateAnswer -> wrong answer immediately enters Mistake Notebook + Due Queue
    const inlineAttempt = makeTopicAttempt({
      id: 'att-inline-1',
      topicId: 'tax_topic_math_percentage',
      subjectId: 'tax_subj_mathematics',
      questionIds: ['QA-PCT-001', 'QA-PCT-002'],
      incorrectQuestionIds: ['QA-PCT-001'],
      status: 'in_progress',
    });
    // Mark second question unchecked initially
    inlineAttempt.itemStates['QA-PCT-002'] = {
      ...inlineAttempt.itemStates['QA-PCT-002']!,
      immediateChecked: false,
      response: null,
      evaluation: undefined,
    };
    await quizAttemptRepository.saveAttempt(inlineAttempt);
    usePracticeStore.setState({ attempts: [inlineAttempt], activeAttempt: inlineAttempt });

    await usePracticeStore.getState().checkImmediateAnswer({
      attemptId: 'att-inline-1',
      questionId: 'QA-PCT-001',
    });

    const todayKey = formatLocalDateKey(new Date());
    let revState = useRevisionStore.getState();
    expect(revState.notebookEntries).toHaveLength(1);
    expect(revState.notebookEntries[0]?.sourceQuestionId).toBe('QA-PCT-001');
    expect(revState.notebookEntries[0]?.mistakeCount).toBe(1);

    let queue = buildDueRevisionQueue(
      revState.notebookEntries,
      revState.schedules,
      revState.savedQuestions,
      todayKey,
    );
    expect(queue.actionableQueue).toHaveLength(1);
    expect(queue.actionableQueue[0]?.entry.sourceQuestionId).toBe('QA-PCT-001');

    // 2. Finalizing that same attempt with a 2nd wrong answer is idempotent for Q1 and captures Q2
    await usePracticeStore.getState().saveAnswer({
      attemptId: 'att-inline-1',
      questionId: 'QA-PCT-002',
      response: { kind: 'single_choice', selectedOptionId: 'opt-c' },
    });
    await usePracticeStore.getState().submitAttempt({ attemptId: 'att-inline-1' });

    revState = useRevisionStore.getState();
    expect(revState.notebookEntries).toHaveLength(2);
    expect(
      revState.notebookEntries.find((e) => e.sourceQuestionId === 'QA-PCT-001')?.mistakeCount,
    ).toBe(1);
    expect(
      revState.notebookEntries.find((e) => e.sourceQuestionId === 'QA-PCT-002')?.mistakeCount,
    ).toBe(1);

    queue = buildDueRevisionQueue(
      revState.notebookEntries,
      revState.schedules,
      revState.savedQuestions,
      todayKey,
    );
    expect(queue.actionableQueue).toHaveLength(2);

    // 3. Getting Q1 wrong again in a new finalized attempt increments mistakeCount -> 2 and preserves history
    const secondAttempt = makeTopicAttempt({
      id: 'att-final-2',
      topicId: 'tax_topic_math_percentage',
      subjectId: 'tax_subj_mathematics',
      questionIds: ['QA-PCT-001'],
      incorrectQuestionIds: ['QA-PCT-001'],
      status: 'completed',
    });
    await quizAttemptRepository.saveAttempt(secondAttempt);
    await useRevisionStore.getState().processFinalizedAttempt(secondAttempt, todayKey);

    const q1Entry = useRevisionStore
      .getState()
      .notebookEntries.find((e) => e.sourceQuestionId === 'QA-PCT-001');
    expect(q1Entry?.mistakeCount).toBe(2);
    expect(q1Entry?.mistakeHistory).toHaveLength(2);
  });

  it('Phase 6: restores persisted timetable blocks across auth UUIDs, Supabase null/time normalization, and sync outbox recovery while isolating foreign users', async () => {
    const authUuid = 'a4f8892c-0218-4bef-bbb1-431f963fbbdc';
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: authUuid,
        email: 'sharshitsingh007@gmail.com',
        fullName: 'Harshit Singh',
        avatarUrl: null,
        emailVerified: true,
        provider: 'email',
        createdAt: '2026-10-01T00:00:00.000Z',
        lastSignInAt: '2026-10-01T00:00:00.000Z',
      },
    });
    onboardingProfileStore.write({
      ...createDefaultOnboardingProfile(authUuid),
      onboardingCompleted: true,
    });

    const todayKey = formatLocalDateKey(new Date());

    // Supabase row with null optional columns, HH:mm:ss times, array overrides, and payload
    const supabaseBlock = mapRowToTimetableBlock({
      id: 'blk-supabase-1',
      user_id: authUuid,
      subject_id: 'sub-quant',
      topic_id: null,
      title: 'Quantitative Drill',
      date_key: todayKey,
      start_time: '08:00:00',
      end_time: '09:30:00',
      duration_minutes: 90,
      status: 'planned',
      is_locked: false,
      recurrence_rule: null,
      exclusions: null,
      overrides: null,
      payload: {
        subjectName: 'Quantitative Aptitude',
        iconKey: 'calculator',
        colorKey: 'sky',
        notes: null,
      },
      created_at: '2026-11-10T06:00:00.000Z',
      updated_at: '2026-11-10T06:00:00.000Z',
    });

    // Validate through schema directly with status: 'cancelled' & JSONB nulls
    const parsedDirect = timetableSessionBlockSchema.safeParse({
      id: 'blk-cancelled-jsonb',
      userId: DEMO_USER_ID,
      subjectId: 'sub_english',
      subjectName: 'English',
      title: 'Reading Comprehension Session',
      date: todayKey,
      startTime: '14:00:00',
      endTime: '15:00:00',
      sessionType: 'practice',
      status: 'cancelled',
      recurrence: null,
      overrides: [],
      notes: null,
      createdAt: '2026-11-10T06:00:00.000Z',
      updatedAt: '2026-11-10T06:00:00.000Z',
    });
    expect(parsedDirect.success).toBe(true);

    const foreignBlock: TimetableSessionBlock = {
      ...supabaseBlock,
      id: 'blk-foreign-user',
      userId: 'usr-foreign-999',
      title: 'Should Be Isolated',
    };

    timetableBlocksStore.write([supabaseBlock, foreignBlock]);

    // Pending sync outbox timetable block that was not yet written to blocks store
    const outboxBlock: TimetableSessionBlock = {
      ...supabaseBlock,
      id: 'blk-outbox-recovered',
      title: 'Evening Revision Slot',
      startTime: '18:00',
      endTime: '19:00',
    };
    window.localStorage.setItem(
      'zustudy.v1.sync.outbox',
      JSON.stringify([
        {
          id: 'mut-1',
          entityType: 'timetable',
          entityId: outboxBlock.id,
          operation: 'CREATE',
          payload: outboxBlock,
          createdAt: '2026-11-12T08:00:00.000Z',
          retryCount: 0,
        },
      ]),
    );

    await useTimetableStore.getState().loadTimetable();
    const loadedBlocks = useTimetableStore.getState().masterBlocks;

    expect(loadedBlocks.map((b) => b.id)).toContain('blk-supabase-1');
    expect(loadedBlocks.map((b) => b.id)).toContain('blk-outbox-recovered');
    expect(loadedBlocks.map((b) => b.id)).not.toContain('blk-foreign-user');
    const restoredQuant = loadedBlocks.find((b) => b.id === 'blk-supabase-1');
    expect(restoredQuant?.startTime).toBe('08:00');
    expect(restoredQuant?.subjectId).toBe('sub_quant');

    // The calendar is date-scoped. Explicitly select the seeded session date
    // so this checks restored records rather than whatever date a previous
    // test left in the singleton timetable store.
    useTimetableStore.getState().setSelectedDate(todayKey);
    useTimetableStore.getState().setViewMode('day');
    useTimetableStore.getState().setSubjectFilter('all');
    const { router: timetableRouter } = renderRoute(
      `${ROUTES.timetable}?date=${todayKey}`,
      { session: 'authenticated' },
    );
    await waitFor(() => {
      expect(timetableRouter.state.location.pathname).toBe(ROUTES.timetable);
      expect(useTimetableStore.getState().masterBlocks.map((b) => b.id)).toContain('blk-supabase-1');
    });
    expect(await screen.findByTestId('timetable-page')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Quantitative Drill')).toBeInTheDocument();
      expect(screen.getByText('Evening Revision Slot')).toBeInTheDocument();
    });
    expect(screen.queryByText('Should Be Isolated')).not.toBeInTheDocument();
  });
});
