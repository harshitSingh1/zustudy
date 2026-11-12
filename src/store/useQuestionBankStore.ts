import { create } from 'zustand';
import {
  exportQuestionsToCsv,
  exportQuestionsToJson,
} from '@/services/questionBank/exportService';
import {
  buildImportPreview,
  executeImportPreviewTransaction,
} from '@/services/questionBank/importProcessor';
import {
  computeQuestionBankAnalytics,
  getPublishedQuestionsForPractice,
  searchAndFilterQuestions,
} from '@/services/questionBank/questionSearch';
import {
  STARTER_TAXONOMY_EXAMS,
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import {
  questionImportRepository,
  questionRepository,
  questionTaxonomyRepository,
} from '@/services/repositories';
import type {
  Id,
  ImportPreviewSummary,
  QuestionBankAnalyticsSummary,
  QuestionImportBatchRecord,
  QuestionImportFormat,
  QuestionImportMode,
  QuestionRecord,
  QuestionSearchFilters,
  QuestionStatus,
  QuestionTaxonomySnapshot,
  QuestionUpsertInput,
  TaxonomyExamUpsertInput,
  TaxonomySubjectUpsertInput,
  TaxonomyTopicUpsertInput,
} from '@/types/domain';

const DEFAULT_FILTERS: QuestionSearchFilters = {
  query: '',
  subjectId: 'all',
  topicId: 'all',
  subtopicId: 'all',
  examId: 'all',
  difficulty: 'all',
  type: 'all',
  language: 'all',
  status: 'all',
  tag: '',
  sourceType: 'all',
  onlyPublished: false,
  includeArchived: false,
  sortBy: 'updatedAt',
  sortDirection: 'desc',
};

const INITIAL_TAXONOMY: QuestionTaxonomySnapshot = {
  subjects: STARTER_TAXONOMY_SUBJECTS,
  topics: STARTER_TAXONOMY_TOPICS,
  exams: STARTER_TAXONOMY_EXAMS,
};

interface QuestionBankState {
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;

  questions: QuestionRecord[];
  filteredQuestions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
  importBatches: QuestionImportBatchRecord[];
  analytics: QuestionBankAnalyticsSummary;

  filters: QuestionSearchFilters;
  selectedQuestionIds: Id[];

  activeImportPreview: ImportPreviewSummary | null;
  activeImportRawContent: string;
  lastExecutedBatch: QuestionImportBatchRecord | null;

  loadQuestionBank: () => Promise<void>;
  setFilters: (patch: Partial<QuestionSearchFilters>) => void;
  resetFilters: () => void;

  toggleSelectQuestion: (questionId: Id) => void;
  selectAllFiltered: () => void;
  clearSelection: () => void;

  saveQuestion: (input: QuestionUpsertInput) => Promise<QuestionRecord>;
  duplicateQuestion: (questionId: Id) => Promise<QuestionRecord>;
  transitionQuestionStatus: (params: {
    questionId: Id;
    nextStatus: QuestionStatus;
    actor?: string;
    reviewerNotes?: string;
    rejectionReason?: string;
  }) => Promise<QuestionRecord>;
  bulkTransitionStatus: (
    nextStatus: QuestionStatus,
    reviewerNotes?: string,
  ) => Promise<void>;
  deleteQuestion: (questionId: Id) => Promise<void>;

  seedSampleQuestions: (
    initialStatus?: QuestionStatus,
  ) => Promise<{ addedCount: number; skippedCount: number }>;
  publishAllSampleQuestions: () => Promise<void>;

  upsertSubject: (input: TaxonomySubjectUpsertInput) => Promise<void>;
  toggleSubjectActive: (subjectId: Id, isActive: boolean) => Promise<void>;
  archiveSubject: (subjectId: Id, isArchived?: boolean) => Promise<void>;
  deleteSubject: (subjectId: Id) => Promise<void>;
  reorderSubject: (subjectId: Id, direction: 'up' | 'down') => Promise<void>;

  upsertTopic: (input: TaxonomyTopicUpsertInput) => Promise<void>;
  toggleTopicActive: (topicId: Id, isActive: boolean) => Promise<void>;
  archiveTopic: (topicId: Id, isArchived?: boolean) => Promise<void>;
  deleteTopic: (topicId: Id) => Promise<void>;
  reorderTopic: (topicId: Id, direction: 'up' | 'down') => Promise<void>;

  upsertExam: (input: TaxonomyExamUpsertInput) => Promise<void>;
  toggleExamActive: (examId: Id, isActive: boolean) => Promise<void>;
  archiveExam: (examId: Id, isArchived?: boolean) => Promise<void>;
  deleteExam: (examId: Id) => Promise<void>;

  generateImportPreview: (params: {
    fileName: string;
    format: QuestionImportFormat;
    content: string;
    mode: QuestionImportMode;
    forceDraft?: boolean;
    skipInvalidRows?: boolean;
  }) => ImportPreviewSummary;
  executeCurrentImportPreview: () => Promise<QuestionImportBatchRecord | null>;
  clearImportPreview: () => void;

  exportFilteredCsv: () => string;
  exportFilteredJson: () => string;
  getPublishedForPractice: (
    practiceFilters?: Omit<
      QuestionSearchFilters,
      'status' | 'onlyPublished' | 'includeArchived'
    >,
  ) => QuestionRecord[];
  resetAllQuestionBankData: () => Promise<void>;
}

function recomputeDerivedState(
  questions: QuestionRecord[],
  taxonomy: QuestionTaxonomySnapshot,
  filters: QuestionSearchFilters,
) {
  const filteredQuestions = searchAndFilterQuestions(
    questions,
    filters,
    taxonomy,
  );
  const analytics = computeQuestionBankAnalytics(questions, taxonomy);
  return { filteredQuestions, analytics };
}

export const useQuestionBankStore = create<QuestionBankState>((set, get) => ({
  isLoading: false,
  isHydrated: false,
  error: null,

  questions: [],
  filteredQuestions: [],
  taxonomy: INITIAL_TAXONOMY,
  importBatches: [],
  analytics: computeQuestionBankAnalytics([], INITIAL_TAXONOMY),

  filters: { ...DEFAULT_FILTERS },
  selectedQuestionIds: [],

  activeImportPreview: null,
  activeImportRawContent: '',
  lastExecutedBatch: null,

  loadQuestionBank: async () => {
    set({ isLoading: true, error: null });
    try {
      const [taxonomy, initialQuestions, importBatches] = await Promise.all([
        questionTaxonomyRepository.getSnapshot(),
        questionRepository.getAll(),
        questionImportRepository.getAllBatches(),
      ]);

      const questions = initialQuestions;

      const { filters } = get();
      const { filteredQuestions, analytics } = recomputeDerivedState(
        questions,
        taxonomy,
        filters,
      );
      set({
        taxonomy,
        questions,
        importBatches,
        filteredQuestions,
        analytics,
        isLoading: false,
        isHydrated: true,
      });
    } catch (err) {
      set({
        isLoading: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load question bank data.',
      });
    }
  },

  setFilters: (patch) => {
    const current = get().filters;
    const nextFilters: QuestionSearchFilters = {
      ...current,
      ...patch,
    };
    if (patch.subjectId !== undefined && patch.subjectId !== current.subjectId) {
      nextFilters.topicId = 'all';
      nextFilters.subtopicId = 'all';
    }
    if (patch.topicId !== undefined && patch.topicId !== current.topicId) {
      nextFilters.subtopicId = 'all';
    }
    const { questions, taxonomy } = get();
    const { filteredQuestions, analytics } = recomputeDerivedState(
      questions,
      taxonomy,
      nextFilters,
    );
    set({
      filters: nextFilters,
      filteredQuestions,
      analytics,
      selectedQuestionIds: [],
    });
  },

  resetFilters: () => {
    const nextFilters = { ...DEFAULT_FILTERS };
    const { questions, taxonomy } = get();
    const { filteredQuestions, analytics } = recomputeDerivedState(
      questions,
      taxonomy,
      nextFilters,
    );
    set({
      filters: nextFilters,
      filteredQuestions,
      analytics,
      selectedQuestionIds: [],
    });
  },

  toggleSelectQuestion: (questionId) => {
    const current = get().selectedQuestionIds;
    const next = current.includes(questionId)
      ? current.filter((id) => id !== questionId)
      : [...current, questionId];
    set({ selectedQuestionIds: next });
  },

  selectAllFiltered: () => {
    const allIds = get().filteredQuestions.map((q) => q.id);
    set({ selectedQuestionIds: allIds });
  },

  clearSelection: () => {
    set({ selectedQuestionIds: [] });
  },

  saveQuestion: async (input) => {
    set({ error: null });
    const { taxonomy } = get();
    const saved = await questionRepository.saveQuestion(input, taxonomy);
    await get().loadQuestionBank();
    return saved;
  },

  duplicateQuestion: async (questionId) => {
    set({ error: null });
    const copy = await questionRepository.duplicateQuestion(questionId);
    await get().loadQuestionBank();
    return copy;
  },

  transitionQuestionStatus: async (params) => {
    set({ error: null });
    const { taxonomy } = get();
    const updated = await questionRepository.transitionStatus({
      ...params,
      taxonomy,
    });
    await get().loadQuestionBank();
    return updated;
  },

  bulkTransitionStatus: async (nextStatus, reviewerNotes) => {
    set({ error: null });
    const { selectedQuestionIds, taxonomy } = get();
    if (selectedQuestionIds.length === 0) return;
    await questionRepository.bulkTransitionStatus({
      questionIds: selectedQuestionIds,
      nextStatus,
      reviewerNotes,
      taxonomy,
    });
    set({ selectedQuestionIds: [] });
    await get().loadQuestionBank();
  },

  deleteQuestion: async (questionId) => {
    set({ error: null });
    await questionRepository.deleteQuestion(questionId);
    set((state) => ({
      selectedQuestionIds: state.selectedQuestionIds.filter(
        (id) => id !== questionId,
      ),
    }));
    await get().loadQuestionBank();
  },

  seedSampleQuestions: async (initialStatus = 'published') => {
    set({ error: null });
    const result = await questionRepository.seedSampleQuestions({
      initialStatus,
    });
    await get().loadQuestionBank();
    return {
      addedCount: result.addedCount,
      skippedCount: result.skippedCount,
    };
  },

  publishAllSampleQuestions: async () => {
    set({ error: null });
    const { taxonomy } = get();
    await questionRepository.publishAllSampleQuestions(taxonomy);
    await get().loadQuestionBank();
  },

  upsertSubject: async (input) => {
    set({ error: null });
    await questionTaxonomyRepository.upsertSubject(input);
    await get().loadQuestionBank();
  },

  toggleSubjectActive: async (subjectId, isActive) => {
    set({ error: null });
    await questionTaxonomyRepository.toggleSubjectActive(subjectId, isActive);
    await get().loadQuestionBank();
  },

  archiveSubject: async (subjectId, isArchived = true) => {
    set({ error: null });
    await questionTaxonomyRepository.archiveSubject(subjectId, isArchived);
    await get().loadQuestionBank();
  },

  deleteSubject: async (subjectId) => {
    set({ error: null });
    const refSubjects = new Set(get().questions.map((q) => q.subjectId));
    await questionTaxonomyRepository.deleteSubject(subjectId, refSubjects);
    await get().loadQuestionBank();
  },

  reorderSubject: async (subjectId, direction) => {
    set({ error: null });
    await questionTaxonomyRepository.reorderSubject(subjectId, direction);
    await get().loadQuestionBank();
  },

  upsertTopic: async (input) => {
    set({ error: null });
    await questionTaxonomyRepository.upsertTopic(input);
    await get().loadQuestionBank();
  },

  toggleTopicActive: async (topicId, isActive) => {
    set({ error: null });
    await questionTaxonomyRepository.toggleTopicActive(topicId, isActive);
    await get().loadQuestionBank();
  },

  archiveTopic: async (topicId, isArchived = true) => {
    set({ error: null });
    await questionTaxonomyRepository.archiveTopic(topicId, isArchived);
    await get().loadQuestionBank();
  },

  deleteTopic: async (topicId) => {
    set({ error: null });
    const refTopics = new Set<string>();
    for (const q of get().questions) {
      refTopics.add(q.topicId);
      if (q.subtopicId) refTopics.add(q.subtopicId);
    }
    await questionTaxonomyRepository.deleteTopic(topicId, refTopics);
    await get().loadQuestionBank();
  },

  reorderTopic: async (topicId, direction) => {
    set({ error: null });
    await questionTaxonomyRepository.reorderTopic(topicId, direction);
    await get().loadQuestionBank();
  },

  upsertExam: async (input) => {
    set({ error: null });
    await questionTaxonomyRepository.upsertExam(input);
    await get().loadQuestionBank();
  },

  toggleExamActive: async (examId, isActive) => {
    set({ error: null });
    await questionTaxonomyRepository.toggleExamActive(examId, isActive);
    await get().loadQuestionBank();
  },

  archiveExam: async (examId, isArchived = true) => {
    set({ error: null });
    await questionTaxonomyRepository.archiveExam(examId, isArchived);
    await get().loadQuestionBank();
  },

  deleteExam: async (examId) => {
    set({ error: null });
    const refExams = new Set<string>();
    for (const q of get().questions) {
      for (const eId of q.examCategoryIds) {
        refExams.add(eId);
      }
    }
    await questionTaxonomyRepository.deleteExam(examId, refExams);
    await get().loadQuestionBank();
  },

  generateImportPreview: ({
    fileName,
    format,
    content,
    mode,
    forceDraft = true,
    skipInvalidRows = true,
  }) => {
    const { questions, taxonomy } = get();
    const preview = buildImportPreview({
      fileName,
      format,
      content,
      mode,
      forceDraft,
      skipInvalidRows,
      existingQuestions: questions,
      taxonomy,
    });
    set({
      activeImportPreview: preview,
      activeImportRawContent: content,
      lastExecutedBatch: null,
    });
    return preview;
  },

  executeCurrentImportPreview: async () => {
    const {
      activeImportPreview,
      activeImportRawContent,
      questions,
      importBatches,
    } = get();
    if (!activeImportPreview) return null;

    const { nextQuestions, batchRecord, aborted } =
      executeImportPreviewTransaction({
        preview: activeImportPreview,
        rawContent: activeImportRawContent,
        existingQuestions: questions,
        previousBatches: importBatches,
      });

    if (!aborted) {
      await questionRepository.replaceAll(nextQuestions);
    }
    await questionImportRepository.recordBatch(batchRecord);

    set({
      activeImportPreview: null,
      activeImportRawContent: '',
      lastExecutedBatch: batchRecord,
    });
    await get().loadQuestionBank();
    return batchRecord;
  },

  clearImportPreview: () => {
    set({
      activeImportPreview: null,
      activeImportRawContent: '',
    });
  },

  exportFilteredCsv: () => {
    const { filteredQuestions, taxonomy } = get();
    return exportQuestionsToCsv(filteredQuestions, taxonomy);
  },

  exportFilteredJson: () => {
    const { filteredQuestions } = get();
    return exportQuestionsToJson(filteredQuestions);
  },

  getPublishedForPractice: (practiceFilters = {}) => {
    const { questions, taxonomy } = get();
    return getPublishedQuestionsForPractice(
      questions,
      taxonomy,
      practiceFilters,
    );
  },

  resetAllQuestionBankData: async () => {
    await Promise.all([
      questionRepository.clearAll(),
      questionTaxonomyRepository.resetToStarterTaxonomy(),
      questionImportRepository.clearHistory(),
    ]);
    set({
      filters: { ...DEFAULT_FILTERS },
      selectedQuestionIds: [],
      activeImportPreview: null,
      activeImportRawContent: '',
      lastExecutedBatch: null,
    });
    await get().loadQuestionBank();
  },
}));
