import { APPROVED_TOPIC_CODE_BY_ID } from '@/services/questionBank/approvedCurriculum';
import {
  BILINGUAL_CSV_HEADERS,
  DOCUMENTED_CSV_HEADERS,
} from '@/services/questionBank/importParser';
import type {
  BilingualQuestionJsonRecord,
  QuestionJsonImportEnvelope,
  QuestionRecord,
  QuestionTaxonomySnapshot,
  StandardMcqOptionLetter,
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
 * Exports a list of QuestionRecord items to the 19-column Bilingual Topic-Code CSV schema.
 */
export function exportQuestionsToBilingualCsv(
  questions: QuestionRecord[],
  taxonomy?: QuestionTaxonomySnapshot,
): string {
  const headerLine = BILINGUAL_CSV_HEADERS.join(',');
  const lines: string[] = [headerLine];

  for (const q of questions) {
    const topic = taxonomy?.topics.find((t) => t.id === q.topicId);
    const topicCode =
      q.topicCode ||
      topic?.topicCode ||
      APPROVED_TOPIC_CODE_BY_ID[q.topicId] ||
      q.topicId;

    const optA = q.options.find((o) => o.id === 'opt_a') ?? q.options[0];
    const optB = q.options.find((o) => o.id === 'opt_b') ?? q.options[1];
    const optC = q.options.find((o) => o.id === 'opt_c') ?? q.options[2];
    const optD = q.options.find((o) => o.id === 'opt_d') ?? q.options[3];

    const correctOptId =
      q.answer.kind === 'single_choice' ? q.answer.correctOptionId : 'opt_a';
    const correctLetter: StandardMcqOptionLetter =
      correctOptId === 'opt_b'
        ? 'B'
        : correctOptId === 'opt_c'
          ? 'C'
          : correctOptId === 'opt_d'
            ? 'D'
            : 'A';

    const examCodes =
      q.examCodes && q.examCodes.length > 0
        ? q.examCodes.join('|')
        : q.examCategoryIds.join('|') || 'SSC_CGL';

    const row = [
      q.id,
      topicCode,
      'single_correct_mcq',
      q.difficulty,
      examCodes,
      q.statement,
      q.statementHi || q.statement,
      optA?.text ?? '',
      optA?.textHi || optA?.text || '',
      optB?.text ?? '',
      optB?.textHi || optB?.text || '',
      optC?.text ?? '',
      optC?.textHi || optC?.text || '',
      optD?.text ?? '',
      optD?.textHi || optD?.text || '',
      correctLetter,
      q.explanation,
      q.explanationHi || q.explanation,
      q.status,
    ].map(escapeCsvCell);

    lines.push(row.join(','));
  }

  return lines.join('\n');
}

/**
 * Exports a list of QuestionRecord items to the canonical Bilingual JSON array format.
 */
export function exportQuestionsToBilingualJson(
  questions: QuestionRecord[],
  taxonomy?: QuestionTaxonomySnapshot,
): string {
  const records: BilingualQuestionJsonRecord[] = questions.map((q) => {
    const topic = taxonomy?.topics.find((t) => t.id === q.topicId);
    const topicCode =
      q.topicCode ||
      topic?.topicCode ||
      APPROVED_TOPIC_CODE_BY_ID[q.topicId] ||
      q.topicId;

    const optA = q.options.find((o) => o.id === 'opt_a') ?? q.options[0];
    const optB = q.options.find((o) => o.id === 'opt_b') ?? q.options[1];
    const optC = q.options.find((o) => o.id === 'opt_c') ?? q.options[2];
    const optD = q.options.find((o) => o.id === 'opt_d') ?? q.options[3];

    const correctOptId =
      q.answer.kind === 'single_choice' ? q.answer.correctOptionId : 'opt_a';
    const correctLetter: StandardMcqOptionLetter =
      correctOptId === 'opt_b'
        ? 'B'
        : correctOptId === 'opt_c'
          ? 'C'
          : correctOptId === 'opt_d'
            ? 'D'
            : 'A';

    return {
      question_id: q.id,
      topic_code: topicCode,
      question_type: 'single_correct_mcq',
      difficulty: q.difficulty,
      exam_codes:
        q.examCodes && q.examCodes.length > 0
          ? q.examCodes
          : q.examCategoryIds.length > 0
            ? q.examCategoryIds
            : ['SSC_CGL'],
      question: {
        en: q.statement,
        hi: q.statementHi || q.statement,
      },
      options: {
        A: { en: optA?.text ?? '', hi: optA?.textHi || optA?.text || '' },
        B: { en: optB?.text ?? '', hi: optB?.textHi || optB?.text || '' },
        C: { en: optC?.text ?? '', hi: optC?.textHi || optC?.text || '' },
        D: { en: optD?.text ?? '', hi: optD?.textHi || optD?.text || '' },
      },
      correct_option: correctLetter,
      explanation: {
        en: q.explanation,
        hi: q.explanationHi || q.explanation,
      },
      status: q.status,
    };
  });

  return JSON.stringify(records, null, 2);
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

/**
 * Generates a ready-to-upload 19-column Bilingual CSV template pre-populated with the specified `topicCode`.
 */
export function generateBilingualCsvTemplate(
  topicCode = 'VR-VER-001',
): string {
  const headerLine = BILINGUAL_CSV_HEADERS.join(',');
  const row1 = [
    `${topicCode}-Q0001`,
    topicCode,
    'single_correct_mcq',
    'easy',
    'SSC_CGL|SSC_CHSL|RRB_NTPC',
    'Select the related word from the given alternatives: Doctor : Hospital :: Teacher : ?',
    'दिए गए विकल्पों में से संबंधित शब्द चुनिए: डॉक्टर : अस्पताल :: शिक्षक : ?',
    'School',
    'विद्यालय',
    'Court',
    'न्यायालय',
    'Field',
    'मैदान',
    'Laboratory',
    'प्रयोगशाला',
    'A',
    'A doctor works in a hospital; similarly, a teacher works in a school.',
    'जिस प्रकार डॉक्टर का कार्यस्थल अस्पताल है, उसी प्रकार शिक्षक का कार्यस्थल विद्यालय है।',
    'published',
  ].map(escapeCsvCell);

  const row2 = [
    `${topicCode}-Q0002`,
    topicCode,
    'single_correct_mcq',
    'medium',
    'SSC_CGL|IBPS_PO|RRB_NTPC',
    'If 25% of a number is 75, what is 40% of that number?',
    'यदि किसी संख्या का 25%, 75 है, तो उस संख्या का 40% क्या होगा?',
    '100',
    '100',
    '120',
    '120',
    '140',
    '140',
    '150',
    '150',
    'B',
    'Let the number be x. 0.25x = 75 => x = 300. Therefore, 40% of 300 = 120.',
    'मान लीजिए संख्या x है। x का 25% = 75 => x = 300। अतः 300 का 40% = 120।',
    'published',
  ].map(escapeCsvCell);

  return [headerLine, row1.join(','), row2.join(',')].join('\n');
}

/**
 * Generates a ready-to-upload canonical Bilingual JSON array template pre-populated with the specified `topicCode`.
 */
export function generateBilingualJsonTemplate(
  topicCode = 'VR-VER-001',
): string {
  const records: BilingualQuestionJsonRecord[] = [
    {
      question_id: `${topicCode}-Q0001`,
      topic_code: topicCode,
      question_type: 'single_correct_mcq',
      difficulty: 'easy',
      exam_codes: ['SSC_CGL', 'SSC_CHSL', 'RRB_NTPC'],
      question: {
        en: 'Select the related word from the given alternatives: Doctor : Hospital :: Teacher : ?',
        hi: 'दिए गए विकल्पों में से संबंधित शब्द चुनिए: डॉक्टर : अस्पताल :: शिक्षक : ?',
      },
      options: {
        A: { en: 'School', hi: 'विद्यालय' },
        B: { en: 'Court', hi: 'न्यायालय' },
        C: { en: 'Field', hi: 'मैदान' },
        D: { en: 'Laboratory', hi: 'प्रयोगशाला' },
      },
      correct_option: 'A',
      explanation: {
        en: 'A doctor works in a hospital; similarly, a teacher works in a school.',
        hi: 'जिस प्रकार डॉक्टर का कार्यस्थल अस्पताल है, उसी प्रकार शिक्षक का कार्यस्थल विद्यालय है।',
      },
      status: 'published',
    },
  ];
  return JSON.stringify(records, null, 2);
}
