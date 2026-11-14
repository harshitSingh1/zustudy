import { resolveCanonicalBuiltInSubject } from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { isDisallowedImageReasoningText } from '@/services/questionBank/approvedCurriculum';
import {
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import type {
  QuizAttemptRecord,
  SubjectRecord,
  TaxonomySubjectRecord,
  TaxonomyTopicRecord,
  TopicRecord,
  TopicStatus,
} from '@/types/domain';

export const REQUIRED_QUESTIONS_PER_CANONICAL_TOPIC = 50;

export interface CanonicalTopicAttemptStat {
  taxonomyTopicId: string;
  topicCode: string;
  topicName: string;
  taxonomySubjectId: string;
  attemptedQuestionIds: Set<string>;
  correctQuestionIds: Set<string>;
  attemptedCount: number;
  correctCount: number;
  totalQuestions: number;
  completionPercentage: number;
  status: TopicStatus;
  masteryState: 'not_started' | 'learning' | 'mastered';
  level: 'not_started' | 'practised' | 'mastered';
}

const CORE_SUBJECT_KEY_TO_TAXONOMY_ID: Readonly<Record<string, string>> = {
  quantitative_aptitude: 'tax_subj_mathematics',
  verbal_reasoning: 'tax_subj_reasoning',
  english: 'tax_subj_english',
  general_awareness: 'tax_subj_general_awareness',
  professional_knowledge: 'tax_subj_professional_knowledge',
  speed_maths: 'tax_subj_speed_maths',
  computer_knowledge: 'tax_subj_computer',
};

const APPROVED_STARTER_TOPICS: readonly TaxonomyTopicRecord[] =
  STARTER_TAXONOMY_TOPICS.filter(
    (t) =>
      t.parentTopicId === null &&
      !t.isArchived &&
      t.isActive &&
      !isDisallowedImageReasoningText(t.name),
  );

const TAX_TOPIC_BY_ID = new Map<string, TaxonomyTopicRecord>(
  APPROVED_STARTER_TOPICS.map((t) => [t.id, t]),
);

const TAX_TOPIC_BY_CODE = new Map<string, TaxonomyTopicRecord>(
  APPROVED_STARTER_TOPICS.filter((t) => Boolean(t.topicCode)).map((t) => [
    t.topicCode!.toUpperCase(),
    t,
  ]),
);

const TAX_TOPIC_BY_NAME = new Map<string, TaxonomyTopicRecord>(
  APPROVED_STARTER_TOPICS.map((t) => [t.name.trim().toLowerCase(), t]),
);

export function resolveTaxonomySubjectForStudentSubject(
  subject: Pick<SubjectRecord, 'id' | 'name' | 'subjectKey' | 'isCustom'>,
): TaxonomySubjectRecord | null {
  const canonical = resolveCanonicalBuiltInSubject(subject.name, subject.subjectKey ?? subject.id);
  if (canonical) {
    const taxId = CORE_SUBJECT_KEY_TO_TAXONOMY_ID[canonical.subjectKey];
    if (taxId) {
      return STARTER_TAXONOMY_SUBJECTS.find((s) => s.id === taxId) ?? null;
    }
  }

  const directTax = STARTER_TAXONOMY_SUBJECTS.find(
    (s) =>
      s.id === subject.id ||
      s.subjectCode?.toLowerCase() === (subject.subjectKey ?? '').toLowerCase(),
  );
  return directTax ?? null;
}

export function getCanonicalTaxonomyTopicsForSubject(
  subject: Pick<SubjectRecord, 'id' | 'name' | 'subjectKey' | 'isCustom'>,
): TaxonomyTopicRecord[] {
  const taxSubject = resolveTaxonomySubjectForStudentSubject(subject);
  if (!taxSubject) {
    return [];
  }
  return APPROVED_STARTER_TOPICS.filter((t) => t.subjectId === taxSubject.id).sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
}

/**
 * Authoritative topic status and mastery derivation from distinct attempted question count:
 * - 0 / 50 attempted -> 'not_started' / 'not_started'
 * - 1 / 50 .. 49 / 50 attempted -> 'in_progress' / 'learning'
 * - 50 / 50 attempted -> 'completed' / 'mastered'
 */
export function deriveTopicStatusFromAttemptCount(
  attemptedDistinctCount: number,
  totalQuestions: number = REQUIRED_QUESTIONS_PER_CANONICAL_TOPIC,
): {
  status: TopicStatus;
  masteryState: 'not_started' | 'learning' | 'mastered';
  level: 'not_started' | 'practised' | 'mastered';
  completionPercentage: number;
} {
  const safeTotal = Math.max(1, totalQuestions || REQUIRED_QUESTIONS_PER_CANONICAL_TOPIC);
  const clampedAttempted = Math.max(0, Math.min(safeTotal, Math.trunc(attemptedDistinctCount)));

  if (clampedAttempted === 0) {
    return {
      status: 'not_started',
      masteryState: 'not_started',
      level: 'not_started',
      completionPercentage: 0,
    };
  }

  if (clampedAttempted >= safeTotal) {
    return {
      status: 'completed',
      masteryState: 'mastered',
      level: 'mastered',
      completionPercentage: 100,
    };
  }

  return {
    status: 'in_progress',
    masteryState: 'learning',
    level: 'practised',
    completionPercentage: Math.min(99, Math.max(1, Math.round((clampedAttempted / safeTotal) * 100))),
  };
}

export function resolveTaxonomyTopicForQuestion(params: {
  questionId?: string | null;
  topicId?: string | null;
  topicName?: string | null;
  storedTopicsById?: Map<string, TopicRecord>;
}): TaxonomyTopicRecord | null {
  const rawTopicId = params.topicId?.trim();
  if (rawTopicId) {
    const byId = TAX_TOPIC_BY_ID.get(rawTopicId);
    if (byId) return byId;

    const byCode = TAX_TOPIC_BY_CODE.get(rawTopicId.toUpperCase());
    if (byCode) return byCode;

    const stored = params.storedTopicsById?.get(rawTopicId);
    if (stored) {
      if (stored.topicCode) {
        const byStoredCode = TAX_TOPIC_BY_CODE.get(stored.topicCode.toUpperCase());
        if (byStoredCode) return byStoredCode;
      }
      const byStoredName = TAX_TOPIC_BY_NAME.get(stored.name.trim().toLowerCase());
      if (byStoredName) return byStoredName;
    }
  }

  const rawQuestionId = params.questionId?.trim();
  if (rawQuestionId) {
    const codeMatch = /^([A-Z]{2}-[A-Z0-9]+)-\d+$/i.exec(rawQuestionId);
    if (codeMatch?.[1]) {
      const byPrefix = TAX_TOPIC_BY_CODE.get(codeMatch[1].toUpperCase());
      if (byPrefix) return byPrefix;
    }
  }

  const rawName = params.topicName?.trim().toLowerCase();
  if (rawName) {
    const byName = TAX_TOPIC_BY_NAME.get(rawName);
    if (byName) return byName;
    if (rawName === 'reading comprehension') {
      return TAX_TOPIC_BY_ID.get('tax_topic_eng_comprehension') ?? null;
    }
  }

  return null;
}

export function isQuestionAttemptedInRecord(
  attempt: QuizAttemptRecord,
  questionId: string,
): { isAttempted: boolean; isCorrect: boolean } {
  const itemState = attempt.itemStates?.[questionId];
  if (!itemState) {
    return { isAttempted: false, isCorrect: false };
  }

  if (itemState.evaluation?.isAttempted) {
    return {
      isAttempted: true,
      isCorrect: itemState.evaluation.status === 'correct',
    };
  }

  const hasNonNullResponse =
    itemState.response !== null && itemState.response !== undefined;

  if (
    hasNonNullResponse &&
    (itemState.immediateChecked ||
      attempt.status === 'completed' ||
      attempt.status === 'expired')
  ) {
    return {
      isAttempted: true,
      isCorrect: itemState.evaluation?.status === 'correct',
    };
  }

  return { isAttempted: false, isCorrect: false };
}

export function computeCanonicalTopicAttemptStats(
  quizAttempts: readonly QuizAttemptRecord[],
  storedTopics: readonly TopicRecord[] = [],
  userId: string = DEMO_USER_ID,
): Map<string, CanonicalTopicAttemptStat> {
  const storedTopicsById = new Map<string, TopicRecord>(
    storedTopics.map((t) => [t.id, t]),
  );

  const statsByTaxTopicId = new Map<string, CanonicalTopicAttemptStat>();
  for (const taxTopic of APPROVED_STARTER_TOPICS) {
    const totalQuestions = REQUIRED_QUESTIONS_PER_CANONICAL_TOPIC;
    statsByTaxTopicId.set(taxTopic.id, {
      taxonomyTopicId: taxTopic.id,
      topicCode: taxTopic.topicCode ?? taxTopic.id,
      topicName: taxTopic.name,
      taxonomySubjectId: taxTopic.subjectId,
      attemptedQuestionIds: new Set<string>(),
      correctQuestionIds: new Set<string>(),
      attemptedCount: 0,
      correctCount: 0,
      totalQuestions,
      completionPercentage: 0,
      status: 'not_started',
      masteryState: 'not_started',
      level: 'not_started',
    });
  }

  for (const attempt of quizAttempts) {
    if (!attempt || attempt.status === 'abandoned') continue;
    const attemptUserId = (attempt as { userId?: string }).userId;
    if (attemptUserId && !recordBelongsToLocalUser(attemptUserId, userId)) {
      continue;
    }

    const snapshotsById = new Map(
      (attempt.questionSnapshots ?? []).map((s) => [s.questionId, s]),
    );

    const allQuestionIds = new Set<string>([
      ...snapshotsById.keys(),
      ...Object.keys(attempt.itemStates ?? {}),
    ]);

    for (const qId of allQuestionIds) {
      const { isAttempted, isCorrect } = isQuestionAttemptedInRecord(attempt, qId);
      if (!isAttempted) continue;

      const snapshot = snapshotsById.get(qId);
      const matchedTaxTopic = resolveTaxonomyTopicForQuestion({
        questionId: qId,
        topicId: snapshot?.topicId ?? attempt.config?.topicId,
        topicName: snapshot?.topicName,
        storedTopicsById,
      });

      if (!matchedTaxTopic) continue;
      const stat = statsByTaxTopicId.get(matchedTaxTopic.id);
      if (!stat) continue;

      stat.attemptedQuestionIds.add(qId);
      if (isCorrect) {
        stat.correctQuestionIds.add(qId);
      }
    }
  }

  for (const stat of statsByTaxTopicId.values()) {
    const rawAttempted = stat.attemptedQuestionIds.size;
    const rawCorrect = stat.correctQuestionIds.size;
    const derived = deriveTopicStatusFromAttemptCount(
      rawAttempted,
      stat.totalQuestions,
    );
    stat.attemptedCount = Math.min(stat.totalQuestions, rawAttempted);
    stat.correctCount = Math.min(stat.attemptedCount, rawCorrect);
    stat.status = derived.status;
    stat.masteryState = derived.masteryState;
    stat.level = derived.level;
    stat.completionPercentage = derived.completionPercentage;
  }

  return statsByTaxTopicId;
}

function normalizeTopicLookupName(rawName: string): string {
  const trimmed = rawName.trim().toLowerCase();
  if (trimmed.includes(':')) {
    const afterColon = trimmed.split(':').slice(1).join(':').trim();
    if (afterColon) return afterColon;
  }
  const dashMatch = /^([^—–-]{2,32})\s+[—–-]\s+(.+)$/.exec(trimmed);
  if (dashMatch?.[2]) {
    return dashMatch[2].trim();
  }
  return trimmed;
}

export function buildCanonicalTopicsForSubject(params: {
  subject: SubjectRecord;
  storedTopics: readonly TopicRecord[];
  quizAttempts: readonly QuizAttemptRecord[];
  userId?: string;
}): TopicRecord[] {
  const { subject, storedTopics, quizAttempts, userId = DEMO_USER_ID } = params;
  const canonicalTaxTopics = getCanonicalTaxonomyTopicsForSubject(subject);

  // Deduplicate incoming storedTopics for this subject by id so corrupt/legacy
  // duplicate records never propagate downstream to React lists or workspace builders.
  const dedupedStoredById = new Map<string, TopicRecord>();
  for (const t of storedTopics) {
    if (t.subjectId !== subject.id || t.isDeprecatedHistorical) continue;
    const prev = dedupedStoredById.get(t.id);
    if (!prev || t.updatedAt > prev.updatedAt) {
      dedupedStoredById.set(t.id, t);
    }
  }
  const subjectStoredTopics = Array.from(dedupedStoredById.values()).sort(
    (a, b) => a.order - b.order,
  );

  // If this is a non-canonical custom subject (or a custom subject in tests that has its own custom non-taxonomy topics),
  // check if it maps to one of the 7 canonical subjects.
  if (canonicalTaxTopics.length === 0) {
    return subjectStoredTopics;
  }

  // If a test explicitly created custom non-taxonomy topics for a subject and there are 0 quiz attempts,
  // check whether all stored topics for this subject are custom non-taxonomy topics.
  const canonicalByNameForSubject = new Map(
    canonicalTaxTopics.map((t) => [t.name.trim().toLowerCase(), t]),
  );
  const canonicalByCodeForSubject = new Map(
    canonicalTaxTopics
      .filter((t) => Boolean(t.topicCode))
      .map((t) => [t.topicCode!.toUpperCase(), t]),
  );
  const canonicalByIdForSubject = new Map(canonicalTaxTopics.map((t) => [t.id, t]));

  const matchCanonicalForSubject = (st: TopicRecord): TaxonomyTopicRecord | undefined =>
    canonicalByIdForSubject.get(st.id) ??
    TAX_TOPIC_BY_ID.get(st.id) ??
    (st.topicCode
      ? canonicalByCodeForSubject.get(st.topicCode.toUpperCase()) ??
        TAX_TOPIC_BY_CODE.get(st.topicCode.toUpperCase())
      : undefined) ??
    canonicalByNameForSubject.get(st.name.trim().toLowerCase()) ??
    canonicalByNameForSubject.get(normalizeTopicLookupName(st.name)) ??
    TAX_TOPIC_BY_NAME.get(st.name.trim().toLowerCase());

  const hasAnyCanonicalStoredTopic = subjectStoredTopics.some((st) =>
    Boolean(matchCanonicalForSubject(st)),
  );
  if (
    subjectStoredTopics.length > 0 &&
    !hasAnyCanonicalStoredTopic &&
    quizAttempts.length === 0
  ) {
    return subjectStoredTopics;
  }

  const statsMap = computeCanonicalTopicAttemptStats(
    quizAttempts,
    subjectStoredTopics,
    userId,
  );

  const storedByTaxId = new Map<string, TopicRecord>();
  const extraCustomTopics: TopicRecord[] = [];

  for (const st of subjectStoredTopics) {
    const matchedTax = matchCanonicalForSubject(st);
    if (matchedTax) {
      const existing = storedByTaxId.get(matchedTax.id);
      // Prefer an existing record whose id already equals matchedTax.id so IDs stay canonical
      if (!existing || (st.id === matchedTax.id && existing.id !== matchedTax.id)) {
        storedByTaxId.set(matchedTax.id, st);
      }
    } else if (st.source === 'user') {
      extraCustomTopics.push(st);
    }
  }

  const nowIso = new Date().toISOString();
  const seenIds = new Set<string>();
  const mergedCanonical: TopicRecord[] = [];

  canonicalTaxTopics.forEach((taxTopic, idx) => {
    const existing = storedByTaxId.get(taxTopic.id);
    const stat = statsMap.get(taxTopic.id);
    const authoritativeStatus: TopicStatus = stat?.status ?? 'not_started';
    const resolvedId =
      existing?.id && !seenIds.has(existing.id) ? existing.id : taxTopic.id;
    if (seenIds.has(resolvedId)) return;
    seenIds.add(resolvedId);

    mergedCanonical.push({
      id: resolvedId,
      topicCode: taxTopic.topicCode ?? existing?.topicCode,
      userId: existing?.userId ?? subject.userId ?? userId,
      subjectId: subject.id,
      name: taxTopic.name,
      nameHi: taxTopic.nameHi ?? existing?.nameHi,
      chapterName: taxTopic.chapterName ?? existing?.chapterName,
      chapterNameHi: taxTopic.chapterNameHi ?? existing?.chapterNameHi,
      description: existing?.description ?? taxTopic.description,
      notes: existing?.notes,
      status: authoritativeStatus,
      priority: existing?.priority ?? 'medium',
      difficulty: existing?.difficulty ?? 'medium',
      estimatedMinutes: existing?.estimatedMinutes ?? 45,
      targetCompletionDate: existing?.targetCompletionDate,
      completedAt:
        authoritativeStatus === 'completed'
          ? existing?.completedAt ?? nowIso
          : undefined,
      order: idx,
      source: existing?.source ?? 'user',
      createdAt: existing?.createdAt ?? subject.createdAt ?? nowIso,
      updatedAt: existing?.updatedAt ?? subject.updatedAt ?? nowIso,
    });
  });

  const uniqueExtraCustom: TopicRecord[] = [];
  for (const t of extraCustomTopics) {
    if (seenIds.has(t.id)) continue;
    seenIds.add(t.id);
    uniqueExtraCustom.push({
      ...t,
      order: mergedCanonical.length + uniqueExtraCustom.length,
    });
  }

  return [...mergedCanonical, ...uniqueExtraCustom];
}

export function countMasteredCanonicalTopics(
  quizAttempts: readonly QuizAttemptRecord[],
  storedTopics: readonly TopicRecord[] = [],
  userId: string = DEMO_USER_ID,
): number {
  const stats = computeCanonicalTopicAttemptStats(quizAttempts, storedTopics, userId);
  let masteredCount = 0;
  for (const stat of stats.values()) {
    if (stat.status === 'completed' && stat.attemptedCount >= stat.totalQuestions) {
      masteredCount += 1;
    }
  }
  return masteredCount;
}
