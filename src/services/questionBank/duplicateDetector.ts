import {
  normalizeOptionsSignature,
  normalizeQuestionText,
} from '@/services/questionBank/questionNormalizer';
import type {
  DuplicateMatchType,
  QuestionRecord,
  StructuredQuestionAnswer,
} from '@/types/domain';

export interface DuplicateCheckResult {
  matchType: DuplicateMatchType;
  matchedQuestion?: QuestionRecord;
  reason?: string;
  hasAnswerConflict: boolean;
}

function serializeCanonicalAnswer(answer: StructuredQuestionAnswer): string {
  switch (answer.kind) {
    case 'single_choice':
      return `single:${answer.correctOptionId}`;
    case 'multiple_select':
      return `multi:${[...answer.correctOptionIds].sort().join(',')}`;
    case 'true_false':
      return `tf:${answer.correctBoolean}`;
    case 'numerical':
      return `num:${answer.value}:${answer.tolerance ?? 0}`;
    case 'fill_blank':
      return `blank:${answer.acceptedAnswers
        .map((a) => normalizeQuestionText(a))
        .sort()
        .join('|')}`;
    case 'short_answer':
      return `short:${normalizeQuestionText(answer.expectedAnswerGuide)}`;
  }
}

/**
 * Deterministic duplicate detector comparing a candidate question against existing bank records.
 * Distinguishes:
 * - `exact_id`: Identical stable question ID
 * - `exact_content`: Identical normalized statement + type + subject + option signature + identical answer
 * - `possible_content`: Identical or near-identical normalized statement in same subject, or same content with conflicting answer/explanation
 */
export function detectQuestionDuplicate(
  candidate: Pick<
    QuestionRecord,
    'id' | 'type' | 'statement' | 'subjectId' | 'topicId' | 'options' | 'answer' | 'explanation'
  >,
  existingQuestions: QuestionRecord[],
  excludeQuestionId?: string,
): DuplicateCheckResult {
  const candidateNormStatement = normalizeQuestionText(candidate.statement);
  const candidateOptSig = normalizeOptionsSignature(candidate.options || []);
  const candidateAnswerSig = serializeCanonicalAnswer(candidate.answer);

  // 1. Check exact ID match first
  for (const existing of existingQuestions) {
    if (excludeQuestionId && existing.id === excludeQuestionId) continue;
    if (candidate.id && existing.id === candidate.id) {
      const existingAnswerSig = serializeCanonicalAnswer(existing.answer);
      const hasAnswerConflict = existingAnswerSig !== candidateAnswerSig;
      return {
        matchType: 'exact_id',
        matchedQuestion: existing,
        reason: `Question ID "${existing.id}" already exists in the question bank.`,
        hasAnswerConflict,
      };
    }
  }

  if (!candidateNormStatement) {
    return { matchType: 'none', hasAnswerConflict: false };
  }

  // 2. Check normalized statement & content matches
  for (const existing of existingQuestions) {
    if (excludeQuestionId && existing.id === excludeQuestionId) continue;
    const existingNormStatement = normalizeQuestionText(existing.statement);
    if (!existingNormStatement) continue;

    if (existingNormStatement === candidateNormStatement) {
      const existingOptSig = normalizeOptionsSignature(existing.options || []);
      const existingAnswerSig = serializeCanonicalAnswer(existing.answer);
      const sameSubject = existing.subjectId === candidate.subjectId;
      const sameType = existing.type === candidate.type;
      const sameOptions = existingOptSig === candidateOptSig;
      const sameAnswer = existingAnswerSig === candidateAnswerSig;

      if (sameSubject && sameType && sameOptions && sameAnswer) {
        return {
          matchType: 'exact_content',
          matchedQuestion: existing,
          reason: `Exact content duplicate of question "${existing.id}" in the same subject and question type.`,
          hasAnswerConflict: false,
        };
      }

      return {
        matchType: 'possible_content',
        matchedQuestion: existing,
        reason: !sameAnswer
          ? `Possible duplicate of "${existing.id}" with a different correct answer (requires manual review).`
          : `Possible duplicate of "${existing.id}" with different options or taxonomy classification.`,
        hasAnswerConflict: !sameAnswer,
      };
    }
  }

  return { matchType: 'none', hasAnswerConflict: false };
}
