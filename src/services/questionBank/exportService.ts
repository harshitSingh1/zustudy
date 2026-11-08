import { DOCUMENTED_CSV_HEADERS } from '@/services/questionBank/importParser';
import type {
  QuestionJsonImportEnvelope,
  QuestionRecord,
  QuestionTaxonomySnapshot,
  StructuredQuestionAnswer,
} from '@/types/domain';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function serializeAnswerForCsv(answer: StructuredQuestionAnswer): string {
  switch (answer.kind) {
    case 'single_choice':
      return answer.correctOptionId;
    case 'multiple_select':
      return answer.correctOptionIds.join('|');
    case 'true_false':
      return answer.correctBoolean ? 'true' : 'false';
    case 'numerical':
      return answer.tolerance && answer.tolerance > 0
        ? `${answer.value}|${answer.tolerance}`
        : String(answer.value);
    case 'fill_blank':
      return answer.acceptedAnswers.join('|');
    case 'short_answer':
      return answer.expectedAnswerGuide;
  }
}

/**
 * Exports a list of QuestionRecord items to RFC-4180 CSV matching the documented import schema
 * so exported CSV files can be re-imported without loss.
 */
export function exportQuestionsToCsv(
  questions: QuestionRecord[],
  taxonomy?: QuestionTaxonomySnapshot,
): string {
  const headerLine = DOCUMENTED_CSV_HEADERS.join(',');
  const lines: string[] = [headerLine];

  for (const q of questions) {
    const subj = taxonomy?.subjects.find((s) => s.id === q.subjectId);
    const topic = taxonomy?.topics.find((t) => t.id === q.topicId);
    const subtopic = q.subtopicId
      ? taxonomy?.topics.find((t) => t.id === q.subtopicId)
      : undefined;

    const optA =
      q.options.find((o) => o.id === 'opt_a')?.text ?? q.options[0]?.text ?? '';
    const optB =
      q.options.find((o) => o.id === 'opt_b')?.text ?? q.options[1]?.text ?? '';
    const optC =
      q.options.find((o) => o.id === 'opt_c')?.text ?? q.options[2]?.text ?? '';
    const optD =
      q.options.find((o) => o.id === 'opt_d')?.text ?? q.options[3]?.text ?? '';

    const row = [
      q.id,
      q.type,
      q.statement,
      q.language,
      subj?.slug ?? q.subjectId,
      topic?.slug ?? q.topicId,
      subtopic?.slug ?? (q.subtopicId || ''),
      q.examCategoryIds.join('|'),
      q.examYear ?? '',
      q.difficulty,
      optA,
      optB,
      optC,
      optD,
      serializeAnswerForCsv(q.answer),
      q.explanation,
      q.marks,
      q.negativeMarks,
      q.estimatedSeconds,
      q.tags.join('|'),
      q.source.sourceName,
      q.source.sourceUrl ?? '',
      q.source.licenseType,
      q.source.licenseNotes ?? '',
      q.status,
    ].map(escapeCsvCell);

    lines.push(row.join(','));
  }

  return lines.join('\n');
}

/**
 * Exports a list of QuestionRecord items to a versioned JSON envelope (`schemaVersion: 1`)
 * that can be directly re-imported by the JSON import pipeline.
 */
export function exportQuestionsToJson(questions: QuestionRecord[]): string {
  const envelope: QuestionJsonImportEnvelope = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    source: 'ZUSTUDY Question Bank Studio',
    questions,
  };
  return JSON.stringify(envelope, null, 2);
}
