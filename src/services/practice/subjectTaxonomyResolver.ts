import { resolveCanonicalBuiltInSubject } from '@/features/onboarding/constants/onboardingCatalog';
import { resolveTaxonomySubjectIdForStudentSubject } from '@/features/subjects/utils/subjectTaxonomyResolver';
import {
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import { resolveCanonicalTargetSubject } from '@/services/subjects/subjectDeduplicator';
import type {
  QuestionRecord,
  SubjectRecord,
  TaxonomySubjectRecord,
  TaxonomyTopicRecord,
} from '@/types/domain';

export interface ResolveCanonicalStudentSubjectParams {
  subjectId?: string | null;
  taxonomySubjectId?: string | null;
  subjectKey?: string | null;
  subjectName?: string | null;
  topicId?: string | null;
  questionId?: string | null;
  subjects: readonly SubjectRecord[];
  taxonomyTopics?: readonly TaxonomyTopicRecord[];
  taxonomySubjects?: readonly TaxonomySubjectRecord[];
  questions?: readonly QuestionRecord[];
}

/**
 * Resolves any combination of student subject ID, taxonomy subject ID, topic ID,
 * or question ID to the student's canonical active `SubjectRecord.id`.
 * Never guesses an unrelated subject - returns `null` when no match exists.
 */
export function resolveCanonicalStudentSubjectId(
  params: ResolveCanonicalStudentSubjectParams,
): string | null {
  const {
    subjectId,
    taxonomySubjectId,
    subjectKey,
    subjectName,
    topicId,
    questionId,
    subjects,
    taxonomyTopics = STARTER_TAXONOMY_TOPICS,
    taxonomySubjects = STARTER_TAXONOMY_SUBJECTS,
    questions = [],
  } = params;

  if (!subjects || subjects.length === 0) {
    return null;
  }

  // Prefer active subjects, fallback to full list if inactive record specifically targeted
  const activeSubjects = subjects.filter((s) => s.isActive !== false);
  const searchPool = activeSubjects.length > 0 ? activeSubjects : subjects;

  // 1. Direct match on provided student subjectId
  if (subjectId && subjectId.trim()) {
    const trimmed = subjectId.trim();
    const direct = resolveCanonicalTargetSubject(trimmed, searchPool);
    if (direct) return direct.id;
  }

  // 2. Resolve taxonomy subject & topic IDs through question -> topic -> taxonomy subject chain
  let effectiveTopicId = topicId?.trim() || null;
  let effectiveTaxSubjectId = taxonomySubjectId?.trim() || null;

  if (!effectiveTaxSubjectId && subjectId?.startsWith('tax_subj_')) {
    effectiveTaxSubjectId = subjectId.trim();
  }

  if (questionId && (!effectiveTaxSubjectId || !effectiveTopicId)) {
    const q = questions.find((item) => item.id === questionId);
    if (q) {
      if (!effectiveTaxSubjectId && q.subjectId) {
        effectiveTaxSubjectId = q.subjectId;
      }
      if (!effectiveTopicId && q.topicId) {
        effectiveTopicId = q.topicId;
      }
    }
  }

  if (!effectiveTaxSubjectId && effectiveTopicId) {
    const topicMatch =
      taxonomyTopics.find((t) => t.id === effectiveTopicId) ??
      STARTER_TAXONOMY_TOPICS.find((t) => t.id === effectiveTopicId);
    if (topicMatch?.subjectId) {
      effectiveTaxSubjectId = topicMatch.subjectId;
    }
  }

  // 3. Match effectiveTaxSubjectId against canonical student subjects
  if (effectiveTaxSubjectId) {
    const taxSubj =
      taxonomySubjects.find((ts) => ts.id === effectiveTaxSubjectId) ??
      STARTER_TAXONOMY_SUBJECTS.find((ts) => ts.id === effectiveTaxSubjectId);

    if (taxSubj) {
      for (const candidateKey of taxSubj.mappedStudentSubjectKeys) {
        const matched = resolveCanonicalTargetSubject(candidateKey, searchPool);
        if (matched) return matched.id;
        const byKey = searchPool.find(
          (s) => s.subjectKey.trim().toLowerCase() === candidateKey.toLowerCase(),
        );
        if (byKey) return byKey.id;
      }

      const bySlugOrName = searchPool.find(
        (s) =>
          s.subjectKey.trim().toLowerCase() === taxSubj.slug.toLowerCase() ||
          s.name.trim().toLowerCase() === taxSubj.name.toLowerCase(),
      );
      if (bySlugOrName) return bySlugOrName.id;
    }

    const byResolver = searchPool.find(
      (s) =>
        resolveTaxonomySubjectIdForStudentSubject(s) === effectiveTaxSubjectId,
    );
    if (byResolver) return byResolver.id;
  }

  // 4. Match by explicit subjectKey or subjectName
  if (subjectKey || subjectName) {
    const canonicalBuiltIn = resolveCanonicalBuiltInSubject(
      subjectName || '',
      subjectKey || undefined,
    );
    if (canonicalBuiltIn) {
      const matched = resolveCanonicalTargetSubject(
        canonicalBuiltIn.id,
        searchPool,
      );
      if (matched) return matched.id;
    }

    const normKey = subjectKey?.trim().toLowerCase();
    const normName = subjectName?.trim().toLowerCase();
    const exactMetaMatch = searchPool.find(
      (s) =>
        (normKey && s.subjectKey.trim().toLowerCase() === normKey) ||
        (normName && s.name.trim().toLowerCase() === normName),
    );
    if (exactMetaMatch) return exactMetaMatch.id;
  }

  return null;
}
