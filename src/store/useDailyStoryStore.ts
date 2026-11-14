import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  checkSubjectsHaveBank,
  ensureDailyStoryAssignment,
  getAllDailyStoriesForDate,
  getCanonicalSubjectKeyForDailyStory,
  getLocalTodayDateKey,
  submitDailyStoryAnswer,
} from '@/services/subjects/dailySubjectStoryService';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  DailySubjectStoryRecord,
  Language,
  QuestionRecord,
  SubjectRecord,
} from '@/types/domain';

interface DailyStoryStoreState {
  activeDateKey: string;
  storiesBySubjectKey: Record<string, DailySubjectStoryRecord>;
  questionsByStoryId: Record<string, QuestionRecord>;
  hasBankBySubjectKey: Record<string, boolean>;
  loadingBySubjectKey: Record<string, boolean>;
  submittingBySubjectKey: Record<string, boolean>;
  addedToRevisionBySubjectKey: Record<string, boolean>;
  errorBySubjectKey: Record<string, string | null>;

  hydrateForSubjects: (
    subjects: readonly SubjectRecord[],
    dateKey?: string,
  ) => Promise<void>;
  loadStoryForSubject: (
    subject: SubjectRecord,
    dateKey?: string,
  ) => Promise<{
    story: DailySubjectStoryRecord | null;
    question: QuestionRecord | null;
    hasBank: boolean;
  }>;
  submitAnswer: (params: {
    subject: SubjectRecord;
    selectedOptionId: string;
    uiLanguage: Language;
  }) => Promise<{
    isCorrect: boolean;
    xpAwarded: number;
    addedToRevision: boolean;
  } | null>;
  resetStoreForTests: () => void;
}

export const useDailyStoryStore = create<DailyStoryStoreState>()((set, get) => ({
  activeDateKey: getLocalTodayDateKey(),
  storiesBySubjectKey: {},
  questionsByStoryId: {},
  hasBankBySubjectKey: {},
  loadingBySubjectKey: {},
  submittingBySubjectKey: {},
  addedToRevisionBySubjectKey: {},
  errorBySubjectKey: {},

  async hydrateForSubjects(subjects, dateKey = getLocalTodayDateKey()) {
    const examKeys = useOnboardingStore
      .getState()
      .profile.examinations.map((e) => e.examKey);

    const [persistedStories, bankMap] = await Promise.all([
      getAllDailyStoriesForDate(dateKey, DEMO_USER_ID),
      checkSubjectsHaveBank(subjects, examKeys),
    ]);

    const storiesMap: Record<string, DailySubjectStoryRecord> = {};
    for (const story of persistedStories) {
      storiesMap[story.canonicalSubjectKey] = story;
    }

    set({
      activeDateKey: dateKey,
      storiesBySubjectKey: storiesMap,
      hasBankBySubjectKey: bankMap,
    });
  },

  async loadStoryForSubject(subject, dateKey = getLocalTodayDateKey()) {
    const canonicalKey = getCanonicalSubjectKeyForDailyStory(subject);
    const current = get();
    const existingStory =
      current.activeDateKey === dateKey
        ? current.storiesBySubjectKey[canonicalKey]
        : undefined;
    const existingQuestion = existingStory
      ? current.questionsByStoryId[existingStory.id]
      : undefined;

    if (
      existingStory &&
      existingQuestion &&
      current.hasBankBySubjectKey[canonicalKey] !== false
    ) {
      return {
        story: existingStory,
        question: existingQuestion,
        hasBank: true,
      };
    }

    set((state) => ({
      loadingBySubjectKey: { ...state.loadingBySubjectKey, [canonicalKey]: true },
      errorBySubjectKey: { ...state.errorBySubjectKey, [canonicalKey]: null },
    }));

    try {
      const examKeys = useOnboardingStore
        .getState()
        .profile.examinations.map((e) => e.examKey);

      const res = await ensureDailyStoryAssignment({
        subject,
        dateKey,
        userId: DEMO_USER_ID,
        studentExamKeys: examKeys,
      });

      set((state) => {
        const nextStories = { ...state.storiesBySubjectKey };
        const nextQuestions = { ...state.questionsByStoryId };
        if (res.story) {
          nextStories[canonicalKey] = res.story;
          if (res.question) {
            nextQuestions[res.story.id] = res.question;
          }
        }
        return {
          activeDateKey: dateKey,
          storiesBySubjectKey: nextStories,
          questionsByStoryId: nextQuestions,
          hasBankBySubjectKey: {
            ...state.hasBankBySubjectKey,
            [canonicalKey]: res.hasBank,
          },
          loadingBySubjectKey: {
            ...state.loadingBySubjectKey,
            [canonicalKey]: false,
          },
        };
      });

      return res;
    } catch (err) {
      set((state) => ({
        loadingBySubjectKey: {
          ...state.loadingBySubjectKey,
          [canonicalKey]: false,
        },
        errorBySubjectKey: {
          ...state.errorBySubjectKey,
          [canonicalKey]:
            err instanceof Error
              ? err.message
              : 'Could not load daily question.',
        },
      }));
      return { story: null, question: null, hasBank: false };
    }
  },

  async submitAnswer({ subject, selectedOptionId, uiLanguage }) {
    const canonicalKey = getCanonicalSubjectKeyForDailyStory(subject);
    const state = get();
    const story = state.storiesBySubjectKey[canonicalKey];
    if (!story) return null;
    const question = state.questionsByStoryId[story.id];
    if (!question) return null;

    set((prev) => ({
      submittingBySubjectKey: {
        ...prev.submittingBySubjectKey,
        [canonicalKey]: true,
      },
      errorBySubjectKey: { ...prev.errorBySubjectKey, [canonicalKey]: null },
    }));

    try {
      const result = await submitDailyStoryAnswer({
        subject,
        story,
        question,
        selectedOptionId,
        uiLanguage,
        userId: DEMO_USER_ID,
      });

      set((prev) => ({
        storiesBySubjectKey: {
          ...prev.storiesBySubjectKey,
          [canonicalKey]: result.story,
        },
        submittingBySubjectKey: {
          ...prev.submittingBySubjectKey,
          [canonicalKey]: false,
        },
        addedToRevisionBySubjectKey: {
          ...prev.addedToRevisionBySubjectKey,
          [canonicalKey]: result.addedToRevision,
        },
      }));

      return {
        isCorrect: result.isCorrect,
        xpAwarded: result.xpAwarded,
        addedToRevision: result.addedToRevision,
      };
    } catch (err) {
      set((prev) => ({
        submittingBySubjectKey: {
          ...prev.submittingBySubjectKey,
          [canonicalKey]: false,
        },
        errorBySubjectKey: {
          ...prev.errorBySubjectKey,
          [canonicalKey]:
            err instanceof Error ? err.message : 'Failed to submit answer.',
        },
      }));
      return null;
    }
  },

  resetStoreForTests() {
    set({
      activeDateKey: getLocalTodayDateKey(),
      storiesBySubjectKey: {},
      questionsByStoryId: {},
      hasBankBySubjectKey: {},
      loadingBySubjectKey: {},
      submittingBySubjectKey: {},
      addedToRevisionBySubjectKey: {},
      errorBySubjectKey: {},
    });
  },
}));
