import { normalizeQuestionText } from '@/services/questionBank/questionNormalizer';
import { validateQuestionRecord } from '@/services/questionBank/questionValidation';
import type {
  QuestionBankAnalyticsSummary,
  QuestionDifficulty,
  QuestionRecord,
  QuestionSearchFilters,
  QuestionTaxonomySnapshot,
} from '@/types/domain';

const DIFFICULTY_RANK: Record<QuestionDifficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

/**
 * Reusable question search, filtering, and sorting engine.
 */
export function searchAndFilterQuestions(
  questions: QuestionRecord[],
  filters: QuestionSearchFilters,
  taxonomy?: QuestionTaxonomySnapshot,
): QuestionRecord[] {
  const queryNorm = normalizeQuestionText(filters.query);
  const includeArchived = Boolean(filters.includeArchived);
  const onlyPublished = Boolean(filters.onlyPublished);

  const filtered = questions.filter((q) => {
    if (onlyPublished) {
      if (q.status !== 'published') return false;
      const val = validateQuestionRecord(q, taxonomy);
      if (!val.canPublish) return false;
      if (taxonomy) {
        const subj = taxonomy.subjects.find((s) => s.id === q.subjectId);
        const top = taxonomy.topics.find((t) => t.id === q.topicId);
        if (!subj || !subj.isActive || subj.isArchived) return false;
        if (!top || !top.isActive || top.isArchived) return false;
      }
    } else if (filters.status && filters.status !== 'all') {
      if (q.status !== filters.status) return false;
    } else if (!includeArchived && q.status === 'archived') {
      return false;
    }

    if (
      filters.subjectId &&
      filters.subjectId !== 'all' &&
      q.subjectId !== filters.subjectId
    ) {
      return false;
    }

    if (
      filters.topicId &&
      filters.topicId !== 'all' &&
      q.topicId !== filters.topicId
    ) {
      return false;
    }

    if (
      filters.subtopicId &&
      filters.subtopicId !== 'all' &&
      q.subtopicId !== filters.subtopicId
    ) {
      return false;
    }

    if (
      filters.examId &&
      filters.examId !== 'all' &&
      !q.examCategoryIds.includes(filters.examId)
    ) {
      return false;
    }

    if (
      filters.difficulty &&
      filters.difficulty !== 'all' &&
      q.difficulty !== filters.difficulty
    ) {
      return false;
    }

    if (filters.type && filters.type !== 'all' && q.type !== filters.type) {
      return false;
    }

    if (
      filters.language &&
      filters.language !== 'all' &&
      q.language !== filters.language &&
      !(q.tags.includes('bilingual') && q.statementHi?.trim() && q.explanationHi?.trim() && q.options.every((o) => o.textHi?.trim()))
    ) {
      return false;
    }

    if (
      filters.sourceType &&
      filters.sourceType !== 'all' &&
      q.source.sourceType !== filters.sourceType
    ) {
      return false;
    }

    if (filters.tag && filters.tag.trim().length > 0) {
      const targetTag = filters.tag.trim().toLowerCase();
      if (!q.tags.some((t) => t.toLowerCase().includes(targetTag))) {
        return false;
      }
    }

    if (queryNorm) {
      const haystack = [
        q.id,
        q.topicCode || '',
        q.statement,
        q.statementHi || '',
        q.explanation,
        q.explanationHi || '',
        q.examName || '',
        ...(q.examCodes ?? []),
        ...q.tags,
        ...q.options.map((o) => o.text),
        ...q.options.map((o) => o.textHi || ''),
      ]
        .map((part) => normalizeQuestionText(part))
        .join(' ');
      if (!haystack.includes(queryNorm)) {
        return false;
      }
    }

    return true;
  });

  const sortBy = filters.sortBy ?? 'updatedAt';
  const sortDirection = filters.sortDirection ?? 'desc';
  const dir = sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'createdAt':
        return a.createdAt.localeCompare(b.createdAt) * dir;
      case 'difficulty':
        return (
          (DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]) * dir
        );
      case 'marks':
        return (a.marks - b.marks) * dir;
      case 'updatedAt':
      default:
        return a.updatedAt.localeCompare(b.updatedAt) * dir;
    }
  });
}

/**
 * Student-safe Practice Arena retrieval service.
 * Strictly returns ONLY valid, published, text-based 4-option single-choice MCQs belonging to active, non-archived taxonomy entries.
 * Draft, pending_review, approved, rejected, archived, image-dependent, and legacy non-MCQ questions are never exposed to student practice.
 */
export function getPublishedQuestionsForPractice(
  questions: QuestionRecord[],
  taxonomy: QuestionTaxonomySnapshot,
  filters: Omit<QuestionSearchFilters, 'status' | 'onlyPublished' | 'includeArchived'> = {},
): QuestionRecord[] {
  const results = searchAndFilterQuestions(
    questions,
    {
      ...filters,
      type: filters.type && filters.type !== 'all' ? filters.type : 'single_choice',
      onlyPublished: true,
      includeArchived: false,
    },
    taxonomy,
  );
  return results.filter(
    (q) =>
      q.type === 'single_choice' &&
      q.answer.kind === 'single_choice' &&
      q.options.length === 4 &&
      !q.needsAdminImageReview &&
      !q.mediaUrl?.trim() &&
      !q.options.some((opt) => Boolean(opt.mediaUrl?.trim())),
  );
}

/**
 * Computes real-time summary analytics from the question bank and taxonomy.
 */
export function computeQuestionBankAnalytics(
  questions: QuestionRecord[],
  taxonomy: QuestionTaxonomySnapshot,
): QuestionBankAnalyticsSummary {
  let publishedCount = 0;
  let draftCount = 0;
  let pendingReviewCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  let archivedCount = 0;
  let sampleQuestionsCount = 0;

  const byDifficulty: QuestionBankAnalyticsSummary['byDifficulty'] = {
    easy: 0,
    medium: 0,
    hard: 0,
  };

  const byType: QuestionBankAnalyticsSummary['byType'] = {
    single_choice: 0,
    multiple_select: 0,
    true_false: 0,
    numerical: 0,
    fill_blank: 0,
    short_answer: 0,
  };

  const byLanguage: QuestionBankAnalyticsSummary['byLanguage'] = {
    en: 0,
    hi: 0,
    hinglish: 0,
  };

  const subjCounts = new Map<
    string,
    { total: number; published: number; draft: number }
  >();
  const examCounts = new Map<string, { total: number; published: number }>();

  for (const q of questions) {
    if (q.status === 'published') publishedCount += 1;
    else if (q.status === 'draft') draftCount += 1;
    else if (q.status === 'pending_review') pendingReviewCount += 1;
    else if (q.status === 'approved') approvedCount += 1;
    else if (q.status === 'rejected') rejectedCount += 1;
    else if (q.status === 'archived') archivedCount += 1;

    if (q.source.isSampleData) sampleQuestionsCount += 1;

    byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] ?? 0) + 1;
    byType[q.type] = (byType[q.type] ?? 0) + 1;
    byLanguage[q.language] = (byLanguage[q.language] ?? 0) + 1;

    const sCur = subjCounts.get(q.subjectId) ?? {
      total: 0,
      published: 0,
      draft: 0,
    };
    sCur.total += 1;
    if (q.status === 'published') sCur.published += 1;
    if (q.status === 'draft') sCur.draft += 1;
    subjCounts.set(q.subjectId, sCur);

    for (const examId of q.examCategoryIds) {
      const eCur = examCounts.get(examId) ?? { total: 0, published: 0 };
      eCur.total += 1;
      if (q.status === 'published') eCur.published += 1;
      examCounts.set(examId, eCur);
    }
  }

  const bySubject = taxonomy.subjects
    .filter((s) => !s.isArchived || subjCounts.has(s.id))
    .map((s) => {
      const stats = subjCounts.get(s.id) ?? {
        total: 0,
        published: 0,
        draft: 0,
      };
      return {
        subjectId: s.id,
        subjectName: s.name,
        total: stats.total,
        published: stats.published,
        draft: stats.draft,
      };
    });

  const byExam = taxonomy.exams
    .filter((e) => !e.isArchived || examCounts.has(e.id))
    .map((e) => {
      const stats = examCounts.get(e.id) ?? { total: 0, published: 0 };
      return {
        examId: e.id,
        examName: e.name,
        total: stats.total,
        published: stats.published,
      };
    });

  return {
    totalQuestions: questions.length,
    publishedCount,
    draftCount,
    pendingReviewCount,
    approvedCount,
    rejectedCount,
    archivedCount,
    sampleQuestionsCount,
    bySubject,
    byExam,
    byDifficulty,
    byType,
    byLanguage,
  };
}
