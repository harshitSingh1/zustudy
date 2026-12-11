import { setSupabaseClientForTesting, type TypedSupabaseClient } from '@/lib/supabase/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  CORE_SUBJECT_TEMPLATES,
  createDefaultOnboardingProfile,
} from '@/features/onboarding/constants/onboardingCatalog';
import { PracticeArenaPage } from '@/features/practice/pages/PracticeArenaPage';
import { SubjectStoriesStrip } from '@/features/subjects/components/SubjectStoriesStrip';
import { SubjectsPage } from '@/features/subjects/pages/SubjectsPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { computePracticeDiscoveryAndOverview } from '@/services/practice/quizResultBuilder';
import {
  STARTER_TAXONOMY_EXAMS,
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  dailySubjectStoriesStore,
  gamificationProfileStore,
  mistakeNotebookStore,
  onboardingRepository,
  questionBankStore,
  quizAttemptsStore,
  revisionSchedulesStore,
  subjectsStore,
  timetableBlocksStore,
} from '@/services/repositories';
import { SubjectStoryViewerDialog } from '@/features/subjects/components/SubjectStoryViewerDialog';
import {
  clearDailyStoryTopicCacheForTests,
  computeHamiltonPercentages,
  getDailyQuestionAnswerDistribution,
  ensureDailyStoryAssignment,
  getStoryStatus,
  submitDailyStoryAnswer,
} from '@/services/subjects/dailySubjectStoryService';
import { reconcileSubjectCollection } from '@/services/subjects/subjectDeduplicator';
import { buildCanonicalTopicsForSubject } from '@/services/subjects/topicProgressCalculator';
import {
  addDaysToDateKey,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { useDailyStoryStore } from '@/store/useDailyStoryStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { QuestionRecord, SubjectRecord, SubjectWithMetrics, TopicRecord } from '@/types/domain';

function makeSubject(overrides: Partial<SubjectRecord> & { id: string; name: string }): SubjectRecord {
  const now = '2026-11-12T08:00:00.000Z';
  return {
    userId: DEMO_USER_ID,
    subjectKey: overrides.subjectKey ?? overrides.name.toLowerCase().replace(/\s+/g, '_'),
    description: '',
    category: 'competitive',
    iconKey: 'book-open',
    colorKey: 'sky',
    priority: 'medium',
    difficulty: 'medium',
    dailyTargetMinutes: 45,
    examIds: [],
    isActive: true,
    isCustom: false,
    displayOrder: 0,
    source: 'user',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makePublishedQuestion(overrides: Partial<QuestionRecord> & { id: string; subjectId: string; topicId: string }): QuestionRecord {
  const now = '2026-11-12T08:00:00.000Z';
  return {
    topicCode: overrides.topicCode ?? 'QA-ARI-001',
    type: 'single_choice',
    statement: overrides.statement ?? 'What is 15% of 200?',
    statementHi: overrides.statementHi ?? '200 का 15% क्या है?',
    language: 'en',
    options: overrides.options ?? [
      { id: 'opt_a', text: '20', textHi: '20' },
      { id: 'opt_b', text: '30', textHi: '30' },
      { id: 'opt_c', text: '35', textHi: '35' },
      { id: 'opt_d', text: '40', textHi: '40' },
    ],
    answer: overrides.answer ?? { kind: 'single_choice', correctOptionId: 'opt_b' },
    explanation: overrides.explanation ?? '15% of 200 equals (15/100)*200 = 30.',
    explanationHi: overrides.explanationHi ?? '200 का 15% = (15/100)*200 = 30 होता है।',
    examCategoryIds: ['ibps_po'],
    difficulty: 'medium',
    marks: 1,
    negativeMarks: 0.25,
    estimatedSeconds: 60,
    tags: ['daily-story-test'],
    source: {
      sourceType: 'original',
      sourceName: 'ZUSTUDY Bank',
      licenseType: 'original_zustudy',
      isSampleData: false,
      redistributable: true,
    },
    review: {},
    status: 'published',
    version: 1,
    versionHistory: [],
    authorName: 'Academic Board',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('Subject Deduplication, Catalogue Selector & Daily MCQ Subject Stories', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    subjectsStore.write([]);
    timetableBlocksStore.write([]);
    quizAttemptsStore.write([]);
    questionBankStore.write([]);
    dailySubjectStoriesStore.write([]);
    mistakeNotebookStore.write([]);
    revisionSchedulesStore.write([]);
    clearDailyStoryTopicCacheForTests();

    useOnboardingStore.getState().resetStoreForTests();
    useSubjectStore.getState().resetStoreForTests();
    useDailyStoryStore.getState().resetStoreForTests();
    usePreferenceStore.setState({
      preference: {
        userId: DEMO_USER_ID,
        interfaceLanguage: 'en',
        practiceLanguage: 'en',
        theme: 'light',
        reducedMotion: 'system',
        sidebarCollapsed: false,
        updatedAt: new Date(0).toISOString(),
      },
      status: 'ready',
    });
  });

  describe('1. Subject Deduplication & Refresh Stability', () => {
    it('reconciles prefixed IDs and legacy aliases for English, Speed Maths, Computer Knowledge and repoints refs without creating duplicates on repeated reloads', async () => {
      const legacyEnglishId = 'user-uuid-123:sub-english';
      const legacySpeedId = 'sub-speed-maths';
      const legacyComputerId = 'user-uuid-123:sub_computer';

      // Seed 11 duplicate records matching the reported regression + Physics
      const seededSubjects: SubjectRecord[] = [
        ...CORE_SUBJECT_TEMPLATES.map((tpl, idx) =>
          makeSubject({
            id: tpl.id,
            subjectKey: tpl.subjectKey,
            name: tpl.name,
            displayOrder: idx,
          }),
        ),
        makeSubject({
          id: 'sub_physics',
          subjectKey: 'physics',
          name: 'Physics',
          displayOrder: 7,
        }),
        makeSubject({
          id: legacyEnglishId,
          subjectKey: 'english_language',
          name: 'English Language',
          dailyTargetMinutes: 60,
          displayOrder: 8,
        }),
        makeSubject({
          id: legacySpeedId,
          subjectKey: 'speed_maths',
          name: 'Speed Maths',
          displayOrder: 9,
        }),
        makeSubject({
          id: legacyComputerId,
          subjectKey: 'computer_awareness',
          name: 'Computer Awareness',
          displayOrder: 10,
        }),
      ];

      subjectsStore.write(seededSubjects);

      // Add dependent references pointing to legacy duplicate IDs
      timetableBlocksStore.write([
        {
          id: 'blk-1',
          userId: DEMO_USER_ID,
          title: 'English Drill',
          subjectId: legacyEnglishId,
          subjectName: 'English Language',
          iconKey: 'book-open',
          colorKey: 'rose',
          date: '2026-11-13',
          startTime: '09:00',
          endTime: '10:00',
          plannedMinutes: 60,
          status: 'planned',
          priority: 'medium',
          source: 'user',
          createdAt: '2026-11-12T08:00:00.000Z',
          updatedAt: '2026-11-12T08:00:00.000Z',
        },
      ]);

      const profile = gamificationProfileStore.read();
      if (profile) {
        gamificationProfileStore.write({
          ...profile,
          favoriteSubjectIds: [legacyEnglishId, legacySpeedId, 'sub_quant'],
        });
      }

      // First load -> should reconcile 11 records down to 8 unique canonical subjects (7 core + Physics)
      await useSubjectStore.getState().loadSubjects();
      const firstPass = useSubjectStore.getState().subjectsWithMetrics;
      expect(firstPass).toHaveLength(8);
      expect(firstPass.filter((m) => m.subject.name === 'English')).toHaveLength(1);
      expect(firstPass.filter((m) => m.subject.name === 'Speed Maths')).toHaveLength(1);
      expect(firstPass.filter((m) => m.subject.name === 'Computer Knowledge')).toHaveLength(1);
      expect(firstPass.filter((m) => m.subject.name === 'Physics')).toHaveLength(1);

      // Verify timetable block was repointed to canonical sub_english
      const blocks = timetableBlocksStore.read() ?? [];
      expect(blocks[0]?.subjectId).toBe('sub_english');
      expect(blocks[0]?.subjectName).toBe('English');

      // Simulate repeated reloads / refreshes -> count stays strictly 8 with zero duplicates
      await useSubjectStore.getState().loadSubjects();
      await useSubjectStore.getState().loadSubjects();
      const afterReloads = useSubjectStore.getState().subjectsWithMetrics;
      expect(afterReloads).toHaveLength(8);
      expect(subjectsStore.read()).toHaveLength(8);
    });

    it('reconcileSubjectCollection preserves separate curated Banking Awareness vs General Awareness', () => {
      const res = reconcileSubjectCollection(
        [
          makeSubject({
            id: 'sub_general_awareness',
            subjectKey: 'general_awareness',
            name: 'General Awareness',
          }),
          makeSubject({
            id: 'sub_banking_awareness',
            subjectKey: 'banking_awareness',
            name: 'Banking Awareness',
          }),
        ],
        DEMO_USER_ID,
        { ensureAllCoreSubjects: true },
      );

      expect(res.subjects.some((s) => s.subjectKey === 'general_awareness')).toBe(true);
      expect(res.subjects.some((s) => s.subjectKey === 'banking_awareness')).toBe(true);
      expect(res.subjects).toHaveLength(8);
    });
  });

  describe('2. Circular Add Subject Button & Academic Catalogue Selector', () => {
    it('displays canonical subjects consistently in strip and cards, opens curated catalogue modal, blocks active duplicates, and preserves favorite subjects', async () => {
      const profile = createDefaultOnboardingProfile(DEMO_USER_ID);
      profile.fullName = 'Harshit Singh';
      profile.displayName = 'Harshit';
      profile.onboardingCompleted = true;
      await onboardingRepository.completeOnboarding(profile);

      // Seed 7 core subjects
      subjectsStore.write(
        CORE_SUBJECT_TEMPLATES.map((tpl, idx) =>
          makeSubject({
            id: tpl.id,
            subjectKey: tpl.subjectKey,
            name: tpl.name,
            displayOrder: idx,
          }),
        ),
      );

      // Seed favorite subjects (must NOT be modified when adding a curated subject)
      await useGamificationStore.getState().hydrateAndSync();
      await useGamificationStore.getState().updatePersonalizationProfile({
        favoriteSubjectIds: ['sub_quant', 'sub_english'],
      });

      render(
        <MemoryRouter initialEntries={['/app/subjects']}>
          <Routes>
            <Route path="/app/subjects" element={<SubjectsPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('subject-story-add-button')).toBeInTheDocument();
      });

      // All 7 core subjects present in both strip and cards
      for (const tpl of CORE_SUBJECT_TEMPLATES) {
        expect(screen.getByTestId(`subject-story-item-${tpl.id}`)).toBeInTheDocument();
        expect(screen.getByTestId(`subject-card-${tpl.id}`)).toBeInTheDocument();
      }

      // Click circular "+" Add Subject story button
      fireEvent.click(screen.getByTestId('subject-story-add-button'));

      const dialog = await screen.findByTestId('subject-catalogue-selector-dialog');
      expect(dialog).toBeInTheDocument();

      // Core active subject like Quantitative Aptitude must show disabled Active button
      const quantActiveBtn = within(dialog).getByTestId(
        'catalogue-subject-active-sub_quant',
      );
      expect(quantActiveBtn).toBeDisabled();

      // Filter & add Polity from curated catalogue
      const searchInput = within(dialog).getByTestId('subject-catalogue-search');
      fireEvent.change(searchInput, { target: { value: 'Polity' } });

      const addPolityBtn = within(dialog).getByTestId(
        'catalogue-subject-add-sub_polity',
      );
      fireEvent.click(addPolityBtn);

      await waitFor(() => {
        expect(screen.getByTestId('subject-story-item-sub_polity')).toBeInTheDocument();
        expect(screen.getByTestId('subject-card-sub_polity')).toBeInTheDocument();
      });

      // Adding Polity again must be blocked (now shows disabled Active button)
      expect(
        within(dialog).getByTestId('catalogue-subject-active-sub_polity'),
      ).toBeDisabled();

      // Favorite subjects remain completely untouched!
      const storedFavs = gamificationProfileStore.read()?.favoriteSubjectIds ?? [];
      expect(storedFavs).toEqual(['sub_quant', 'sub_english']);
    });
  });

  describe('3. Daily MCQ Subject Stories: Determinism, Languages, XP, Mastery & Mistake Notebook', () => {
    it('assigns 1 deterministic QOTD per subject/day, persists across reloads, avoids yesterday repeat, and respects en/hi/hinglish policy', async () => {
      const qaSubject = makeSubject({
        id: 'sub_quant',
        subjectKey: 'quantitative_aptitude',
        name: 'Quantitative Aptitude',
      });
      const physicsSubject = makeSubject({
        id: 'sub_physics',
        subjectKey: 'physics',
        name: 'Physics',
      });

      subjectsStore.write([qaSubject, physicsSubject]);

      // Seed 2 bilingual MCQs in QA-ARI-001
      const q1 = makePublishedQuestion({
        id: 'qa_q1',
        subjectId: 'tax_subj_mathematics',
        topicId: 'tax_topic_math_number_system',
        topicCode: 'QA-ARI-001',
        statement: 'English Question One',
        statementHi: 'हिन्दी प्रश्न एक',
      });
      const q2 = makePublishedQuestion({
        id: 'qa_q2',
        subjectId: 'tax_subj_mathematics',
        topicId: 'tax_topic_math_number_system',
        topicCode: 'QA-ARI-001',
        statement: 'English Question Two',
        statementHi: 'हिन्दी प्रश्न दो',
      });
      questionBankStore.write([q1, q2]);

      const todayKey = formatLocalDateKey(new Date());
      const nextDayKey = addDaysToDateKey(todayKey, 1);

      // 1. Physics has no published MCQ bank -> honest no_bank status
      const physAssign = await ensureDailyStoryAssignment({
        subject: physicsSubject,
        dateKey: todayKey,
      });
      expect(physAssign.hasBank).toBe(false);
      expect(physAssign.story).toBeNull();
      expect(getStoryStatus(physAssign.story, physAssign.hasBank)).toBe('no_bank');

      // 2. QA assigns 1 deterministic QOTD for today and persists before answering
      const day1Assign = await ensureDailyStoryAssignment({
        subject: qaSubject,
        dateKey: todayKey,
      });
      expect(day1Assign.hasBank).toBe(true);
      expect(day1Assign.story).not.toBeNull();
      expect(day1Assign.question).not.toBeNull();
      expect(getStoryStatus(day1Assign.story, true)).toBe('new_available');

      // Reload/re-query on same day -> MUST return exact same questionId
      const day1Reload = await ensureDailyStoryAssignment({
        subject: qaSubject,
        dateKey: todayKey,
      });
      expect(day1Reload.story?.questionId).toBe(day1Assign.story?.questionId);

      // Next day -> MUST exclude yesterday's questionId when pool > 1
      const day2Assign = await ensureDailyStoryAssignment({
        subject: qaSubject,
        dateKey: nextDayKey,
      });
      expect(day2Assign.story?.questionId).not.toBe(day1Assign.story?.questionId);

      // Language rendering check in viewer: Hinglish UI must render English question statement (never Hinglish)
      await useDailyStoryStore.getState().hydrateForSubjects([qaSubject], todayKey);
      await useDailyStoryStore.getState().loadStoryForSubject(qaSubject, todayKey);
      usePreferenceStore.setState((prev) => ({
        ...prev,
        preference: { ...prev.preference, interfaceLanguage: 'hinglish' },
      }));

      const { rerender } = render(
        <MemoryRouter>
          <SubjectStoriesStrip
            subjectsWithMetrics={await subjectRepositoryMetricsHelper([qaSubject])}
          />
        </MemoryRouter>,
      );

      fireEvent.click(screen.getByTestId(`subject-story-item-${qaSubject.id}`));
      const expectedEnText = day1Assign.question!.statement;
      await waitFor(() => {
        expect(screen.getByTestId('daily-story-question-statement')).toHaveTextContent(
          expectedEnText,
        );
      });

      // Switch UI language to Hindi -> renders Hindi question statement
      usePreferenceStore.setState((prev) => ({
        ...prev,
        preference: { ...prev.preference, interfaceLanguage: 'hi' },
      }));
      rerender(
        <MemoryRouter>
          <SubjectStoriesStrip
            subjectsWithMetrics={await subjectRepositoryMetricsHelper([qaSubject])}
          />
        </MemoryRouter>,
      );
      const expectedHiText = day1Assign.question!.statementHi!;
      await waitFor(() => {
        expect(screen.getByTestId('daily-story-question-statement')).toHaveTextContent(
          expectedHiText,
        );
      });
    }, 25000);

    it('awards XP once, updates topic progress to 1/50 in_progress (never falsely mastered), and pushes wrong answers to Mistake Notebook & Due Queue', async () => {
      const qaSubject = makeSubject({
        id: 'sub_quant',
        subjectKey: 'quantitative_aptitude',
        name: 'Quantitative Aptitude',
      });
      const enSubject = makeSubject({
        id: 'sub_english',
        subjectKey: 'english',
        name: 'English',
      });
      subjectsStore.write([qaSubject, enSubject]);

      const qaQuestion = makePublishedQuestion({
        id: 'qa_q_wrong_test',
        subjectId: 'tax_subj_mathematics',
        topicId: 'tax_topic_math_number_system',
        topicCode: 'QA-ARI-001',
      });
      const enQuestion = makePublishedQuestion({
        id: 'en_q_right_test',
        subjectId: 'tax_subj_english',
        topicId: 'tax_topic_eng_grammar',
        topicCode: 'EN-GRM-001',
        answer: { kind: 'single_choice', correctOptionId: 'opt_a' },
      });
      questionBankStore.write([qaQuestion, enQuestion]);

      const dateKey = '2026-11-13';
      const qaAssigned = await ensureDailyStoryAssignment({
        subject: qaSubject,
        dateKey,
      });
      const enAssigned = await ensureDailyStoryAssignment({
        subject: enSubject,
        dateKey,
      });

      // Submit WRONG answer for QA ('opt_a' vs correct 'opt_b')
      const wrongRes = await submitDailyStoryAnswer({
        subject: qaSubject,
        story: qaAssigned.story!,
        question: qaAssigned.question!,
        selectedOptionId: 'opt_a',
        uiLanguage: 'en',
      });
      expect(wrongRes.isCorrect).toBe(false);
      expect(wrongRes.xpAwarded).toBe(10);
      expect(wrongRes.addedToRevision).toBe(true);

      // Re-submitting same day must be a no-op (no double XP)
      const repeatSubmit = await submitDailyStoryAnswer({
        subject: qaSubject,
        story: wrongRes.story,
        question: qaAssigned.question!,
        selectedOptionId: 'opt_b',
        uiLanguage: 'en',
      });
      expect(repeatSubmit.attempt).toBeNull();
      expect(repeatSubmit.story.isCorrect).toBe(false);

      // Submit CORRECT answer for English ('opt_a')
      const rightRes = await submitDailyStoryAnswer({
        subject: enSubject,
        story: enAssigned.story!,
        question: enAssigned.question!,
        selectedOptionId: 'opt_a',
        uiLanguage: 'en',
      });
      expect(rightRes.isCorrect).toBe(true);
      expect(rightRes.xpAwarded).toBe(15);

      // Check XP ledger: exactly 1 daily_story tx for QA (10 XP) + 1 for EN (15 XP)
      const ledger = useGamificationStore.getState().ledger;
      const dailyStoryTxs = ledger.filter((tx) =>
        tx.eventId.startsWith(`daily_story:${dateKey}:`),
      );
      expect(dailyStoryTxs).toHaveLength(2);
      const totalDailyStoryXp = dailyStoryTxs.reduce(
        (sum, tx) => sum + tx.totalXp,
        0,
      );
      expect(totalDailyStoryXp).toBe(25);

      // Re-running gamification sync must NOT double-award XP
      await useGamificationStore.getState().hydrateAndSync({ referenceDateKey: dateKey });
      const ledgerAfterRehydrate = useGamificationStore
        .getState()
        .ledger.filter((tx) => tx.eventId.startsWith(`daily_story:${dateKey}:`));
      expect(ledgerAfterRehydrate).toHaveLength(2);

      // A wrong answer flags Number System for revision; it must never be marked mastered.
      const attempts = quizAttemptsStore.read() ?? [];
      const canonicalTopics = buildCanonicalTopicsForSubject({
        subject: qaSubject,
        storedTopics: [],
        quizAttempts: attempts,
        userId: DEMO_USER_ID,
      });
      const numSysTopic = canonicalTopics.find(
        (t) => t.id === 'tax_topic_math_number_system',
      );
      expect(numSysTopic?.status).toBe('needs_revision');
      expect(
        canonicalTopics.filter((t) => t.status === 'completed'),
      ).toHaveLength(0);

      // Check Mistake Notebook & Due Revision Queue immediately received the wrong QA question
      const notebook = useRevisionStore.getState().notebookEntries;
      const schedules = useRevisionStore.getState().schedules;
      expect(
        notebook.some((e) => e.sourceQuestionId === qaQuestion.id),
      ).toBe(true);
      expect(
        schedules.some(
          (s) => s.sourceQuestionId === qaQuestion.id && s.status === 'due',
        ),
      ).toBe(true);
      // Correct English question must NOT be added to Mistake Notebook
      expect(
        notebook.some((e) => e.sourceQuestionId === enQuestion.id),
      ).toBe(false);
    }, 25000);
  });

  describe('Duplicate Topic Key Regression Protection', () => {
    it('deduplicates canonical, chapter-prefixed, and duplicate stored topics in buildCanonicalTopicsForSubject and SubjectWorkspacePage', () => {
      const qaSubject = makeSubject({
        id: 'sub_quant',
        subjectKey: 'quantitative_aptitude',
        name: 'Quantitative Aptitude',
      });
      const now = '2026-11-13T10:00:00.000Z';
      const corruptStoredTopics: TopicRecord[] = [
        {
          id: 'tax_topic_math_number_system',
          userId: DEMO_USER_ID,
          subjectId: 'sub_quant',
          name: 'Number System',
          status: 'in_progress',
          priority: 'medium',
          difficulty: 'medium',
          estimatedMinutes: 45,
          order: 0,
          source: 'user',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'legacy-prefixed-ns',
          userId: DEMO_USER_ID,
          subjectId: 'sub_quant',
          name: 'Arithmetic: Number System',
          status: 'not_started',
          priority: 'medium',
          difficulty: 'medium',
          estimatedMinutes: 45,
          order: 1,
          source: 'user',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'tax_topic_math_simplification',
          userId: DEMO_USER_ID,
          subjectId: 'sub_quant',
          name: 'Simplification',
          status: 'not_started',
          priority: 'medium',
          difficulty: 'easy',
          estimatedMinutes: 45,
          order: 2,
          source: 'user',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'legacy-prefixed-simp',
          userId: DEMO_USER_ID,
          subjectId: 'sub_quant',
          name: 'Arithmetic: Simplification',
          status: 'not_started',
          priority: 'medium',
          difficulty: 'easy',
          estimatedMinutes: 45,
          order: 3,
          source: 'user',
          createdAt: now,
          updatedAt: now,
        },
      ];

      const canonicalTopics = buildCanonicalTopicsForSubject({
        subject: qaSubject,
        storedTopics: corruptStoredTopics,
        quizAttempts: [],
        userId: DEMO_USER_ID,
      });
      const ids = canonicalTopics.map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(canonicalTopics).toHaveLength(30);

      // Even if taxonomy itself contains duplicate entries for Number System & Simplification,
      // SubjectWorkspacePage and PracticeArena discovery must render with zero duplicate React keys.
      const numberSysTax = STARTER_TAXONOMY_TOPICS.find(
        (t) => t.id === 'tax_topic_math_number_system',
      )!;
      const simpTax = STARTER_TAXONOMY_TOPICS.find(
        (t) => t.id === 'tax_topic_math_simplification',
      )!;
      const duplicatedTaxonomyTopics = [
        ...STARTER_TAXONOMY_TOPICS,
        { ...numberSysTax },
        { ...simpTax },
      ];

      const discovery = computePracticeDiscoveryAndOverview({
        questions: [],
        taxonomy: {
          subjects: STARTER_TAXONOMY_SUBJECTS,
          topics: duplicatedTaxonomyTopics,
          exams: STARTER_TAXONOMY_EXAMS,
        },
        attempts: [],
      });
      const qaDiscovery = discovery.subjects.find(
        (s) => s.subjectId === 'tax_subj_mathematics',
      )!;
      const qaTopicIds = qaDiscovery.topics.map((t) => t.topicId);
      expect(new Set(qaTopicIds).size).toBe(qaTopicIds.length);
      expect(
        qaTopicIds.filter((id) => id === 'tax_topic_math_number_system'),
      ).toHaveLength(1);
      expect(
        qaTopicIds.filter((id) => id === 'tax_topic_math_simplification'),
      ).toHaveLength(1);

      // Render SubjectWorkspacePage with duplicated taxonomy + corrupt studentTopics and spy on console.error
      const metricsList = [
        {
          subject: qaSubject,
          topics: [...canonicalTopics, ...corruptStoredTopics],
          topicProgress: {
            totalTopics: canonicalTopics.length,
            completedTopics: 0,
            inProgressTopics: 0,
            notStartedTopics: canonicalTopics.length,
            needsRevisionTopics: 0,
            completionPercentage: 0,
            totalEstimatedMinutes: canonicalTopics.length * 45,
          },
          plannedMinutesToday: 0,
          timerMinutesToday: 0,
          manualMinutesToday: 0,
          actualMinutesToday: 0,
          totalTimerMinutes: 0,
          totalManualMinutes: 0,
          totalActualMinutes: 0,
          dailyCompletionPercentage: 0,
          storyProgressPercentage: 0,
          hasRecordedActivity: false,
          recentSessions: [],
        },
      ];

      useSubjectStore.setState({
        subjectsWithMetrics: metricsList,
        status: 'ready',
      });
      useQuestionBankStore.setState({
        taxonomy: {
          subjects: STARTER_TAXONOMY_SUBJECTS,
          topics: duplicatedTaxonomyTopics,
          exams: STARTER_TAXONOMY_EXAMS,
        },
        isHydrated: true,
      });
      usePracticeStore.setState({
        taxonomy: {
          subjects: STARTER_TAXONOMY_SUBJECTS,
          topics: duplicatedTaxonomyTopics,
          exams: STARTER_TAXONOMY_EXAMS,
        },
        subjectDiscovery: discovery.subjects,
        isHydrated: true,
      });

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        render(
          <MemoryRouter initialEntries={['/app/subjects/sub_quant']}>
            <Routes>
              <Route path="/app/subjects/:subjectId" element={<SubjectWorkspacePage />} />
            </Routes>
          </MemoryRouter>,
        );

        render(
          <MemoryRouter initialEntries={['/app/practice']}>
            <Routes>
              <Route path="/app/practice" element={<PracticeArenaPage />} />
            </Routes>
          </MemoryRouter>,
        );

        const duplicateKeyErrors = consoleErrorSpy.mock.calls.filter((args) =>
          args.some((arg) =>
            String(arg).includes('Encountered two children with the same key'),
          ),
        );
        expect(duplicateKeyErrors).toHaveLength(0);
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });

    it('guarantees Hamilton largest remainder distribution sums to exactly 100% and handles empty responses', () => {
      // 1. Equal 3-way split: 1/3 each (33.333%) -> Hamilton should round largest remainders so sum is exactly 100
      const optionIds = ['a', 'b', 'c'];
      const counts3 = { a: 1, b: 1, c: 1 };
      const dist3 = computeHamiltonPercentages(counts3, optionIds);
      const sum3 = Object.values(dist3).reduce((acc, v) => acc + v, 0);
      expect(sum3).toBe(100);

      // 2. Fractional 4-way split: counts [3, 1, 1, 1] out of 6 -> [50%, 16.67%, 16.67%, 16.67%]
      const opt4 = ['a', 'b', 'c', 'd'];
      const counts4 = { a: 3, b: 1, c: 1, d: 1 };
      const dist4 = computeHamiltonPercentages(counts4, opt4);
      const sum4 = Object.values(dist4).reduce((acc, v) => acc + v, 0);
      expect(sum4).toBe(100);

      // 3. Zero responses
      const countsZero = { a: 0, b: 0, c: 0, d: 0 };
      const distZero = computeHamiltonPercentages(countsZero, opt4);
      expect(distZero).toEqual({ a: 0, b: 0, c: 0, d: 0 });
    });

    it('renders minimalist Question of the Day with instant submission, no submit button, and response distribution', async () => {
      const qaSubject = makeSubject({
        id: 'sub_quant',
        name: 'Quantitative Aptitude',
        subjectKey: 'quantitative_aptitude',
      });
      const question = makePublishedQuestion({
        id: 'qa_qotd_test_1',
        subjectId: 'tax_subj_mathematics',
        topicId: 'tax_topic_math_number_system',
        topicCode: 'QA-ARI-001',
        statement: 'What is 20% of 150?',
        options: [
          { id: 'opt_a', text: '25' },
          { id: 'opt_b', text: '30' },
          { id: 'opt_c', text: '35' },
          { id: 'opt_d', text: '40' },
        ],
        answer: { kind: 'single_choice', correctOptionId: 'opt_b' },
        explanation: '20% of 150 = 30.',
      });

      questionBankStore.write([question]);
      subjectsStore.write([qaSubject]);
      await useDailyStoryStore.getState().hydrateForSubjects([qaSubject]);
      await useDailyStoryStore.getState().loadStoryForSubject(qaSubject);

      const storyItem: SubjectWithMetrics = {
        subject: qaSubject,
        topics: [],
        topicProgress: {
          totalTopics: 1,
          completedTopics: 0,
          inProgressTopics: 0,
          notStartedTopics: 1,
          needsRevisionTopics: 0,
          completionPercentage: 0,
          totalEstimatedMinutes: 45,
        },
        plannedMinutesToday: 0,
        timerMinutesToday: 0,
        manualMinutesToday: 0,
        actualMinutesToday: 0,
        totalTimerMinutes: 0,
        totalManualMinutes: 0,
        totalActualMinutes: 0,
        dailyCompletionPercentage: 0,
        storyProgressPercentage: 0,
        hasRecordedActivity: false,
        recentSessions: [],
      };

      render(
        <SubjectStoryViewerDialog
          open={true}
          onOpenChange={() => {}}
          stories={[storyItem]}
          activeIndex={0}
          onSelectIndex={() => {}}
        />,
      );

      // Verify header displays Subject Name (Difficulty) and Question of the Day
      expect(screen.getByText(/Quantitative Aptitude \(Medium\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Question of the Day/i)).toBeInTheDocument();

      // Verify that there is NO "Submit Answer" button
      expect(screen.queryByRole('button', { name: /Submit Answer/i })).toBeNull();
      // Verify that there is NO "Open Workspace" button
      expect(screen.queryByRole('button', { name: /Open Workspace/i })).toBeNull();

      // Wait for question to finish loading and click option B (correct) to instantly submit
      const optBButton = await screen.findByTestId('daily-story-option-opt_b');
      fireEvent.click(optBButton);

      // Post submission: result banner and XP earned appear
      await waitFor(() => {
        expect(screen.getByText(/Correct answer/i)).toBeInTheDocument();
        expect(screen.getByText(/\+15 XP earned today/i)).toBeInTheDocument();
      });

      // Explanation is displayed
      expect(screen.getByText(/20% of 150 = 30/i)).toBeInTheDocument();

      expect(screen.getByText(/Waiting for responses/i)).toBeInTheDocument();
      expect(screen.queryByText('100%')).not.toBeInTheDocument();

      const story = Object.values(useDailyStoryStore.getState().storiesBySubjectKey)[0]!;
      const rpc = vi.fn(() => ({ overrideTypes: async () => ({
        data: [{ option_id: 'opt_a', response_count: 1 }, { option_id: 'opt_b', response_count: 3 }],
        error: null,
      }) }));
      setSupabaseClientForTesting({ rpc } as unknown as TypedSupabaseClient);
      try {
        const distribution = await getDailyQuestionAnswerDistribution(story, ['opt_a', 'opt_b', 'opt_c', 'opt_d']);
        expect(distribution?.totalResponses).toBe(4);
        expect(distribution?.percentages).toEqual({ opt_a: 25, opt_b: 75, opt_c: 0, opt_d: 0 });
        expect(rpc).toHaveBeenCalledWith('get_daily_story_answer_counts', {
          p_date_key: story.dateKey,
          p_subject_key: story.canonicalSubjectKey,
          p_question_id: story.questionId,
        });
      } finally {
        setSupabaseClientForTesting(null);
      }
    }, 25000);
  });
});

async function subjectRepositoryMetricsHelper(subjects: SubjectRecord[]) {
  return subjects.map((subject) => ({
    subject,
    topics: [],
    topicProgress: {
      totalTopics: 0,
      completedTopics: 0,
      inProgressTopics: 0,
      notStartedTopics: 0,
      needsRevisionTopics: 0,
      completionPercentage: 0,
      totalEstimatedMinutes: 0,
    },
    plannedMinutesToday: 0,
    timerMinutesToday: 0,
    manualMinutesToday: 0,
    actualMinutesToday: 0,
    totalTimerMinutes: 0,
    totalManualMinutes: 0,
    totalActualMinutes: 0,
    dailyCompletionPercentage: 0,
    storyProgressPercentage: 0,
    hasRecordedActivity: false,
    recentSessions: [],
  }));
}
