import {
  isDisallowedImageReasoningText,
  normalizeApprovedTopicCode,
} from '@/services/questionBank/approvedCurriculum';
import {
  normalizeQuestionText,
  normalizeTagList,
  slugifyTaxonomyName,
} from '@/services/questionBank/questionNormalizer';
import type {
  BilingualQuestionJsonRecord,
  QuestionDifficulty,
  QuestionImportFormat,
  QuestionLicenseType,
  QuestionOption,
  QuestionRecord,
  QuestionStatus,
  QuestionTaxonomySnapshot,
  QuestionType,
  RawImportQuestionRow,
  StructuredQuestionAnswer,
} from '@/types/domain';

export const BILINGUAL_CSV_HEADERS = [
  'question_id',
  'topic_code',
  'question_type',
  'difficulty',
  'exam_codes',
  'question_en',
  'question_hi',
  'option_a_en',
  'option_a_hi',
  'option_b_en',
  'option_b_hi',
  'option_c_en',
  'option_c_hi',
  'option_d_en',
  'option_d_hi',
  'correct_option',
  'explanation_en',
  'explanation_hi',
  'status',
] as const;

export const DOCUMENTED_CSV_HEADERS = [
  'question_id',
  'question_type',
  'question_text',
  'language',
  'subject',
  'topic',
  'subtopic',
  'exam',
  'exam_year',
  'difficulty',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'correct_answer',
  'explanation',
  'marks',
  'negative_marks',
  'estimated_seconds',
  'tags',
  'source_name',
  'source_url',
  'license_type',
  'license_notes',
  'status',
] as const;

export const REQUIRED_CSV_HEADERS = [
  'question_type',
  'question_text',
  'subject',
  'topic',
  'correct_answer',
  'explanation',
] as const;

export const REQUIRED_BILINGUAL_CSV_HEADERS = [
  'question_id',
  'topic_code',
  'question_type',
  'difficulty',
  'exam_codes',
  'question_en',
  'question_hi',
  'option_a_en',
  'option_a_hi',
  'option_b_en',
  'option_b_hi',
  'option_c_en',
  'option_c_hi',
  'option_d_en',
  'option_d_hi',
  'correct_option',
  'explanation_en',
  'explanation_hi',
  'status',
] as const;

/**
 * Generates a copy-ready 19-column bilingual CSV template pre-filled with the requested topic_code.
 */
export function generateBilingualCsvTemplate(topicCode = 'VR-VER-001'): string {
  const safeCode = (topicCode || 'VR-VER-001').trim().toUpperCase();
  const sampleRow = [
    `${safeCode}-Q0001`,
    safeCode,
    'single_correct_mcq',
    'easy',
    'SSC_CGL|RRB_NTPC',
    '"Find the next number in the series: 3, 6, 11, 18, 27, ?"',
    '"श्रृंखला में अगली संख्या ज्ञात कीजिए: 3, 6, 11, 18, 27, ?"',
    '36',
    '36',
    '38',
    '38',
    '40',
    '40',
    '42',
    '42',
    'B',
    '"The differences between consecutive terms are +3, +5, +7, +9, so the next difference is +11. Therefore, 27 + 11 = 38."',
    '"क्रमागत पदों के बीच का अंतर +3, +5, +7, +9 है, इसलिए अगला अंतर +11 होगा। अतः 27 + 11 = 38।"',
    'published',
  ];
  return `${BILINGUAL_CSV_HEADERS.join(',')}\n${sampleRow.join(',')}`;
}

/**
 * Generates a copy-ready bilingual JSON template pre-filled with the requested topic_code.
 */
export function generateBilingualJsonTemplate(topicCode = 'VR-VER-001'): string {
  const safeCode = (topicCode || 'VR-VER-001').trim().toUpperCase();
  const sample: BilingualQuestionJsonRecord[] = [
    {
      question_id: `${safeCode}-Q0001`,
      topic_code: safeCode,
      question_type: 'single_correct_mcq',
      difficulty: 'easy',
      exam_codes: ['SSC_CGL', 'RRB_NTPC'],
      question: {
        en: 'Find the next number in the series: 3, 6, 11, 18, 27, ?',
        hi: 'श्रृंखला में अगली संख्या ज्ञात कीजिए: 3, 6, 11, 18, 27, ?',
      },
      options: {
        A: { en: '36', hi: '36' },
        B: { en: '38', hi: '38' },
        C: { en: '40', hi: '40' },
        D: { en: '42', hi: '42' },
      },
      correct_option: 'B',
      explanation: {
        en: 'The differences between consecutive terms are +3, +5, +7, +9, so the next difference is +11. Therefore, 27 + 11 = 38.',
        hi: 'क्रमागत पदों के बीच का अंतर +3, +5, +7, +9 है, इसलिए अगला अंतर +11 होगा। अतः 27 + 11 = 38।',
      },
      status: 'published',
    },
  ];
  return JSON.stringify(sample, null, 2);
}

/**
 * Deterministic RFC-4180 compliant CSV parser.
 */
export function parseCsvGrid(csvText: string): {
  rows: string[][];
  fatalError?: string;
} {
  const input = (csvText ?? '').replace(/^\uFEFF/, '');
  if (!input.trim()) {
    return { rows: [], fatalError: 'CSV file is empty.' };
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (currentField.trim().length === 0) {
        inQuotes = true;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
      continue;
    }

    if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
      i += 1;
      continue;
    }

    if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
      continue;
    }

    currentField += ch;
  }

  if (inQuotes) {
    return {
      rows: [],
      fatalError: 'Malformed CSV: unclosed quotation mark detected.',
    };
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim().length > 0)) {
      rows.push(currentRow);
    }
  }

  return { rows };
}

const DISALLOWED_IMAGE_COLUMN_NAMES = new Set([
  'image',
  'image_url',
  'imageurl',
  'media_url',
  'mediaurl',
  'figure',
  'figure_url',
  'diagram',
  'diagram_url',
]);

/**
 * Parses CSV content into RawImportQuestionRow[].
 * Supports both:
 * 1. The 19-column Bilingual Topic-Code CSV format (`topic_code`, `question_en`, `question_hi`, etc.)
 * 2. The legacy 25-column CSV format for backward compatibility.
 */
export function parseCsvImportContent(csvContent: string): {
  rawRows: RawImportQuestionRow[];
  fatalErrors: string[];
} {
  const { rows, fatalError } = parseCsvGrid(csvContent);
  if (fatalError) {
    return { rawRows: [], fatalErrors: [fatalError] };
  }
  if (rows.length < 2) {
    return {
      rawRows: [],
      fatalErrors: ['CSV must include a header row and at least one data row.'],
    };
  }

  const headerRow = rows[0].map((h) => {
    const cleaned = h
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_');
    const optMatch = cleaned.match(/^opt_([a-z])_(en|hi)$/);
    if (optMatch) {
      return `option_${optMatch[1]}_${optMatch[2]}`;
    }
    return cleaned;
  });

  const isBilingualCsv =
    headerRow.includes('topic_code') ||
    headerRow.includes('question_en') ||
    headerRow.includes('question_hi') ||
    headerRow.includes('option_a_en') ||
    headerRow.includes('correct_option');

  const colIndex = (name: string) => headerRow.indexOf(name);
  const getCell = (row: string[], name: string): string => {
    const idx = colIndex(name);
    if (idx < 0 || idx >= row.length) return '';
    return row[idx].trim();
  };

  if (isBilingualCsv) {
    const missingBilingual = REQUIRED_BILINGUAL_CSV_HEADERS.filter(
      (req) => !headerRow.includes(req),
    );
    if (missingBilingual.length > 0) {
      return {
        rawRows: [],
        fatalErrors: [
          `Missing required bilingual CSV columns: ${missingBilingual.join(', ')}.`,
        ],
      };
    }

    const extraOptionColumns = headerRow.filter((h) =>
      /^option_[e-z](_en|_hi)?$/.test(h),
    );
    const imageColumns = headerRow.filter((h) =>
      DISALLOWED_IMAGE_COLUMN_NAMES.has(h),
    );

    const rawRows: RawImportQuestionRow[] = [];
    for (let r = 1; r < rows.length; r += 1) {
      const row = rows[r];
      if (row.every((c) => c.trim().length === 0)) continue;

      const hasExtraOptionValue = extraOptionColumns.some(
        (col) => getCell(row, col).length > 0,
      );
      const hasImageCellValue =
        imageColumns.length > 0 &&
        imageColumns.some((col) => getCell(row, col).length > 0);

      const rawCorrectOption = getCell(row, 'correct_option');
      const hasMultipleCorrect =
        rawCorrectOption.includes(',') ||
        rawCorrectOption.includes('|') ||
        rawCorrectOption.includes(';') ||
        rawCorrectOption.trim().length > 1;

      const rawExamCodes = getCell(row, 'exam_codes');
      const parsedExamCodes = rawExamCodes
        .split(/[|,;]+/)
        .map((c) => c.trim())
        .filter(Boolean);

      rawRows.push({
        rowNumber: r + 1,
        isBilingualSchema: true,
        questionId: getCell(row, 'question_id'),
        topicCode: getCell(row, 'topic_code'),
        questionType: getCell(row, 'question_type'),
        difficulty: getCell(row, 'difficulty'),
        examCodes: parsedExamCodes,
        missingExamCodes: parsedExamCodes.length === 0,
        exam: rawExamCodes,
        questionEn: getCell(row, 'question_en'),
        questionHi: getCell(row, 'question_hi'),
        questionText: getCell(row, 'question_en'),
        optionAEn: getCell(row, 'option_a_en'),
        optionAHi: getCell(row, 'option_a_hi'),
        optionBEn: getCell(row, 'option_b_en'),
        optionBHi: getCell(row, 'option_b_hi'),
        optionCEn: getCell(row, 'option_c_en'),
        optionCHi: getCell(row, 'option_c_hi'),
        optionDEn: getCell(row, 'option_d_en'),
        optionDHi: getCell(row, 'option_d_hi'),
        correctOption: rawCorrectOption,
        correctAnswer: rawCorrectOption,
        explanationEn: getCell(row, 'explanation_en'),
        explanationHi: getCell(row, 'explanation_hi'),
        explanation: getCell(row, 'explanation_en'),
        status: getCell(row, 'status') || 'draft',
        suppliedOptionCount: hasExtraOptionValue ? 5 : 4,
        hasMultipleCorrectOptions: hasMultipleCorrect,
        hasDisallowedMediaField: hasImageCellValue,
      });
    }

    return { rawRows, fatalErrors: [] };
  }

  const missingHeaders = REQUIRED_CSV_HEADERS.filter(
    (req) => !headerRow.includes(req),
  );
  if (missingHeaders.length > 0) {
    return {
      rawRows: [],
      fatalErrors: [
        `Missing required CSV columns: ${missingHeaders.join(', ')}.`,
      ],
    };
  }

  const rawRows: RawImportQuestionRow[] = [];
  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (row.every((c) => c.trim().length === 0)) continue;

    rawRows.push({
      rowNumber: r + 1,
      questionId: getCell(row, 'question_id'),
      questionType: getCell(row, 'question_type'),
      questionText: getCell(row, 'question_text'),
      language: getCell(row, 'language') || 'en',
      subject: getCell(row, 'subject'),
      topic: getCell(row, 'topic'),
      subtopic: getCell(row, 'subtopic'),
      exam: getCell(row, 'exam'),
      examYear: getCell(row, 'exam_year'),
      difficulty: getCell(row, 'difficulty') || 'medium',
      optionA: getCell(row, 'option_a'),
      optionB: getCell(row, 'option_b'),
      optionC: getCell(row, 'option_c'),
      optionD: getCell(row, 'option_d'),
      correctAnswer: getCell(row, 'correct_answer'),
      explanation: getCell(row, 'explanation'),
      marks: getCell(row, 'marks'),
      negativeMarks: getCell(row, 'negative_marks'),
      estimatedSeconds: getCell(row, 'estimated_seconds'),
      tags: getCell(row, 'tags'),
      sourceName: getCell(row, 'source_name'),
      sourceUrl: getCell(row, 'source_url'),
      licenseType: getCell(row, 'license_type'),
      licenseNotes: getCell(row, 'license_notes'),
      status: getCell(row, 'status'),
    });
  }

  return { rawRows, fatalErrors: [] };
}

/**
 * Parses JSON content into RawImportQuestionRow[].
 * Supports:
 * 1. Canonical Bilingual JSON object or array (`topic_code`, `question: { en, hi }`, `options: { A, B, C, D }`, `correct_option`, `explanation: { en, hi }`)
 * 2. Single question object or array of question objects
 * 3. Versioned envelope `{ schemaVersion: 1, questions: [...] }`
 */
export function parseJsonImportContent(jsonContent: string): {
  rawRows: RawImportQuestionRow[];
  fatalErrors: string[];
} {
  const trimmed = (jsonContent ?? '').trim();
  if (!trimmed) {
    return { rawRows: [], fatalErrors: ['JSON file is empty.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      rawRows: [],
      fatalErrors: [
        `Malformed JSON: ${err instanceof Error ? err.message : 'Unable to parse JSON content.'}`,
      ],
    };
  }

  let items: unknown[] = [];

  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if ('schemaVersion' in obj || 'questions' in obj) {
      if (obj.schemaVersion !== undefined && obj.schemaVersion !== 1) {
        return {
          rawRows: [],
          fatalErrors: [
            `Unsupported JSON schemaVersion "${String(obj.schemaVersion)}". Expected schemaVersion: 1.`,
          ],
        };
      }
      if (!Array.isArray(obj.questions)) {
        return {
          rawRows: [],
          fatalErrors: [
            'JSON import envelope must contain a "questions" array.',
          ],
        };
      }
      items = obj.questions;
    } else {
      items = [obj];
    }
  } else {
    return {
      rawRows: [],
      fatalErrors: [
        'JSON root must be a question object, an array of questions, or a versioned import envelope.',
      ],
    };
  }

  if (items.length === 0) {
    return {
      rawRows: [],
      fatalErrors: ['No question records found in JSON input.'],
    };
  }

  const rawRows: RawImportQuestionRow[] = items.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      return { rowNumber: idx + 1 };
    }
    const r = item as Record<string, unknown>;

    const isBilingualJson =
      'topic_code' in r ||
      'question_en' in r ||
      'correct_option' in r ||
      r.question_type === 'single_correct_mcq' ||
      (r.question !== null &&
        typeof r.question === 'object' &&
        !Array.isArray(r.question));

    if (isBilingualJson) {
      const qObj =
        r.question && typeof r.question === 'object' && !Array.isArray(r.question)
          ? (r.question as Record<string, unknown>)
          : {};
      const expObj =
        r.explanation &&
        typeof r.explanation === 'object' &&
        !Array.isArray(r.explanation)
          ? (r.explanation as Record<string, unknown>)
          : {};
      const optsObj =
        r.options && typeof r.options === 'object' && !Array.isArray(r.options)
          ? (r.options as Record<string, Record<string, unknown>>)
          : {};

      const optionKeys = Object.keys(optsObj);
      const hasExactFourKeys =
        optionKeys.length === 4 &&
        ['A', 'B', 'C', 'D'].every((k) => k in optsObj);

      const hasDisallowedMedia =
        Boolean(r.image) ||
        Boolean(r.image_url) ||
        Boolean(r.mediaUrl) ||
        Boolean(r.media_url) ||
        Boolean(r.figure) ||
        Boolean(r.diagram) ||
        optionKeys.some((k) => {
          const optVal = optsObj[k];
          return (
            optVal &&
            typeof optVal === 'object' &&
            (Boolean(optVal.image) ||
              Boolean(optVal.image_url) ||
              Boolean(optVal.mediaUrl))
          );
        });

      const rawCorrect = r.correct_option ?? r.correctOption ?? r.correct_answer;
      const correctStr = Array.isArray(rawCorrect)
        ? rawCorrect.join(',')
        : String(rawCorrect ?? '').trim();
      const hasMultipleCorrect =
        Array.isArray(rawCorrect) ||
        correctStr.includes(',') ||
        correctStr.includes('|') ||
        correctStr.includes(';') ||
        correctStr.length > 1;

      const rawExamCodes = r.exam_codes ?? r.examCodes;
      const examCodesList: string[] = Array.isArray(rawExamCodes)
        ? rawExamCodes.map((e) => String(e).trim()).filter(Boolean)
        : typeof rawExamCodes === 'string'
          ? rawExamCodes
              .split(/[|,;]+/)
              .map((e) => e.trim())
              .filter(Boolean)
          : [];

      const questionEn = String(
        qObj.en ?? r.question_en ?? r.statement ?? '',
      ).trim();
      const questionHi = String(
        qObj.hi ?? r.question_hi ?? r.statementHi ?? '',
      ).trim();
      const explanationEn = String(
        expObj.en ?? r.explanation_en ?? (typeof r.explanation === 'string' ? r.explanation : '') ?? '',
      ).trim();
      const explanationHi = String(
        expObj.hi ?? r.explanation_hi ?? r.explanationHi ?? '',
      ).trim();

      const getOptLang = (letter: 'A' | 'B' | 'C' | 'D', lang: 'en' | 'hi'): string => {
        const entry = optsObj[letter] ?? optsObj[letter.toLowerCase()];
        if (entry && typeof entry === 'object') {
          return String(entry[lang] ?? '').trim();
        }
        const flatKey = `option_${letter.toLowerCase()}_${lang}`;
        return String(r[flatKey] ?? '').trim();
      };

      return {
        rowNumber: idx + 1,
        isBilingualSchema: true,
        questionId: String(r.question_id ?? r.questionId ?? r.id ?? '').trim(),
        topicCode: String(r.topic_code ?? r.topicCode ?? '').trim(),
        questionType: String(r.question_type ?? r.questionType ?? r.type ?? '').trim(),
        difficulty: String(r.difficulty ?? '').trim(),
        examCodes: examCodesList,
        missingExamCodes: examCodesList.length === 0,
        exam: examCodesList.join('|'),
        questionEn,
        questionHi,
        questionText: questionEn,
        optionAEn: getOptLang('A', 'en'),
        optionAHi: getOptLang('A', 'hi'),
        optionBEn: getOptLang('B', 'en'),
        optionBHi: getOptLang('B', 'hi'),
        optionCEn: getOptLang('C', 'en'),
        optionCHi: getOptLang('C', 'hi'),
        optionDEn: getOptLang('D', 'en'),
        optionDHi: getOptLang('D', 'hi'),
        correctOption: correctStr,
        correctAnswer: correctStr,
        explanationEn,
        explanationHi,
        explanation: explanationEn,
        status: String(r.status ?? 'draft').trim(),
        suppliedOptionCount:
          Object.keys(optsObj).length > 0
            ? hasExactFourKeys
              ? 4
              : Object.keys(optsObj).length
            : 4,
        hasMultipleCorrectOptions: hasMultipleCorrect,
        hasDisallowedMediaField: hasDisallowedMedia,
      };
    }

    const sourceObj =
      r.source && typeof r.source === 'object'
        ? (r.source as Record<string, unknown>)
        : {};

    return {
      rowNumber: idx + 1,
      questionId: String(r.id ?? r.question_id ?? r.questionId ?? '').trim(),
      questionType: String(r.type ?? r.question_type ?? r.questionType ?? '').trim(),
      questionText: String(
        r.statement ?? r.question_text ?? r.questionText ?? '',
      ).trim(),
      statementHi: r.statementHi ? String(r.statementHi).trim() : undefined,
      language: String(r.language ?? 'en').trim(),
      subject: String(r.subjectId ?? r.subject ?? '').trim(),
      topic: String(r.topicId ?? r.topic ?? '').trim(),
      topicCode: r.topicCode ? String(r.topicCode).trim() : undefined,
      subtopic: String(r.subtopicId ?? r.subtopic ?? '').trim(),
      exam: Array.isArray(r.examCategoryIds)
        ? r.examCategoryIds.join(',')
        : String(r.exam ?? r.examName ?? '').trim(),
      examYear: r.examYear !== undefined ? (r.examYear as number | string) : (r.exam_year as number | string | undefined),
      difficulty: String(r.difficulty ?? 'medium').trim(),
      optionA: r.option_a ? String(r.option_a) : undefined,
      optionB: r.option_b ? String(r.option_b) : undefined,
      optionC: r.option_c ? String(r.option_c) : undefined,
      optionD: r.option_d ? String(r.option_d) : undefined,
      options: Array.isArray(r.options)
        ? (r.options as Array<{ id: string; text: string; textHi?: string; explanation?: string }>)
        : undefined,
      correctAnswer: r.answer ?? r.correct_answer ?? r.correctAnswer,
      explanation: String(r.explanation ?? '').trim(),
      explanationHi: r.explanationHi ? String(r.explanationHi).trim() : undefined,
      solutionSteps: r.solutionSteps ? String(r.solutionSteps) : undefined,
      latexExpression: r.latexExpression ? String(r.latexExpression) : undefined,
      marks: (r.marks as number | string | undefined) ?? 2,
      negativeMarks:
        (r.negativeMarks ?? r.negative_marks) as number | string | undefined,
      estimatedSeconds:
        (r.estimatedSeconds ?? r.estimated_seconds) as number | string | undefined,
      tags: (r.tags as string | string[] | undefined) ?? [],
      sourceName: String(
        sourceObj.sourceName ?? r.source_name ?? r.sourceName ?? 'ZUSTUDY Import',
      ).trim(),
      sourceUrl: String(
        sourceObj.sourceUrl ?? r.source_url ?? r.sourceUrl ?? '',
      ).trim(),
      licenseType: String(
        sourceObj.licenseType ?? r.license_type ?? r.licenseType ?? 'original_zustudy',
      ).trim(),
      licenseNotes: String(
        sourceObj.licenseNotes ?? r.license_notes ?? r.licenseNotes ?? '',
      ).trim(),
      status: String(r.status ?? 'draft').trim(),
    };
  });

  return { rawRows, fatalErrors: [] };
}

function mapOptionAliasToId(alias: string, options: QuestionOption[]): string {
  const cleaned = alias.trim();
  const lower = cleaned.toLowerCase();

  // Direct match on option ID
  const directIdMatch = options.find(
    (o) => o.id.toLowerCase() === lower,
  );
  if (directIdMatch) return directIdMatch.id;

  // Match 'a', 'option_a', 'opt_a'
  const letterMap: Record<string, string> = {
    a: 'opt_a',
    option_a: 'opt_a',
    opt_a: 'opt_a',
    '1': 'opt_a',
    b: 'opt_b',
    option_b: 'opt_b',
    opt_b: 'opt_b',
    '2': 'opt_b',
    c: 'opt_c',
    option_c: 'opt_c',
    opt_c: 'opt_c',
    '3': 'opt_c',
    d: 'opt_d',
    option_d: 'opt_d',
    opt_d: 'opt_d',
    '4': 'opt_d',
  };
  if (letterMap[lower]) {
    const target = options.find((o) => o.id === letterMap[lower]);
    if (target) return target.id;
    return letterMap[lower];
  }

  // Match by option text
  const textMatch = options.find(
    (o) => normalizeQuestionText(o.text) === normalizeQuestionText(cleaned),
  );
  if (textMatch) return textMatch.id;

  return cleaned;
}

/**
 * Resolves a RawImportQuestionRow into a candidate QuestionRecord + diagnostic errors/warnings.
 */
export function resolveRawImportRow(params: {
  raw: RawImportQuestionRow;
  format: QuestionImportFormat;
  batchId: string;
  forceDraft: boolean;
  taxonomy: QuestionTaxonomySnapshot;
}): {
  question: QuestionRecord | null;
  errors: string[];
  warnings: string[];
  missingTaxonomy: string[];
  subjectLabel: string;
  topicLabel: string;
} {
  const { raw, format, batchId, forceDraft, taxonomy } = params;
  const errors: string[] = [];
  const warnings: string[] = [];
  const missingTaxonomy: string[] = [];

  if (raw.isBilingualSchema) {
    // 1. Validate topic_code against approved topic catalogue (NEVER auto-create a topic)
    const rawTopicCode = normalizeApprovedTopicCode(raw.topicCode || '');
    const matchedTopic = taxonomy.topics.find(
      (t) =>
        t.isActive !== false &&
        !t.isArchived &&
        t.topicCode.toUpperCase() === rawTopicCode,
    );
    const matchedSubject = matchedTopic
      ? taxonomy.subjects.find((s) => s.id === matchedTopic.subjectId)
      : undefined;

    if (!rawTopicCode) {
      missingTaxonomy.push('Missing topic_code.');
      errors.push(
        'Validation Rule 1: topic_code is required and must exist in the approved topic catalogue.',
      );
    } else if (!matchedTopic || !matchedSubject) {
      missingTaxonomy.push(`Unknown topic_code "${rawTopicCode}".`);
      errors.push(
        `Validation Rule 1: topic_code "${rawTopicCode}" does not exist in the approved topic catalogue. New topics are never auto-created during import.`,
      );
    }

    // 2. Validate question_id presence
    const rawQuestionId = (raw.questionId || '').trim();
    if (!rawQuestionId) {
      errors.push('Validation Rule 2: question_id is required.');
    }

    // 3. Validate English and Hindi question text
    const questionEn = (raw.questionEn || '').trim();
    const questionHi = (raw.questionHi || '').trim();
    if (!questionEn || !questionHi) {
      errors.push(
        'Validation Rule 3: Both English (question_en / question.en) and Hindi (question_hi / question.hi) question statements are required.',
      );
    } else if (questionEn.length < 5) {
      errors.push('English question statement must be at least 5 characters.');
    }

    // 4 & 5. Validate exactly 4 options in both English and Hindi, and none blank
    if (raw.suppliedOptionCount !== undefined && raw.suppliedOptionCount !== 4) {
      errors.push(
        `Validation Rule 4: Exactly 4 options (A, B, C, D) are required in both English and Hindi (found ${raw.suppliedOptionCount}).`,
      );
    }

    const optPairs: Array<{
      letter: 'A' | 'B' | 'C' | 'D';
      id: string;
      en: string;
      hi: string;
    }> = [
      {
        letter: 'A',
        id: 'opt_a',
        en: (raw.optionAEn || '').trim(),
        hi: (raw.optionAHi || '').trim(),
      },
      {
        letter: 'B',
        id: 'opt_b',
        en: (raw.optionBEn || '').trim(),
        hi: (raw.optionBHi || '').trim(),
      },
      {
        letter: 'C',
        id: 'opt_c',
        en: (raw.optionCEn || '').trim(),
        hi: (raw.optionCHi || '').trim(),
      },
      {
        letter: 'D',
        id: 'opt_d',
        en: (raw.optionDEn || '').trim(),
        hi: (raw.optionDHi || '').trim(),
      },
    ];

    for (const pair of optPairs) {
      if (!pair.en || !pair.hi) {
        errors.push(
          `Validation Rule 5: Option ${pair.letter} must be non-empty in both English and Hindi.`,
        );
      }
    }

    // 6 & 7. Validate correct_option is a single choice among A, B, C, D
    const rawCorrectOpt = (raw.correctOption || '').trim().toUpperCase();
    if (raw.hasMultipleCorrectOptions) {
      errors.push(
        `Validation Rule 7: Multiple correct answers ("${raw.correctOption}") are not permitted; only single-correct-answer MCQs are supported.`,
      );
    } else if (!['A', 'B', 'C', 'D'].includes(rawCorrectOpt)) {
      errors.push(
        `Validation Rule 6: correct_option "${raw.correctOption || ''}" is invalid. Must be one of A, B, C, or D.`,
      );
    }

    // 8. Validate question_type is single_correct_mcq
    const rawQType = (raw.questionType || '').trim().toLowerCase();
    if (rawQType !== 'single_correct_mcq') {
      errors.push(
        `Validation Rule 8: question_type must be "single_correct_mcq" (received "${raw.questionType || ''}").`,
      );
    }

    // 9. Validate English and Hindi explanations
    const explanationEn = (raw.explanationEn || '').trim();
    const explanationHi = (raw.explanationHi || '').trim();
    if (!explanationEn || !explanationHi) {
      errors.push(
        'Validation Rule 9: Both English (explanation_en / explanation.en) and Hindi (explanation_hi / explanation.hi) explanations are required.',
      );
    }

    // 10. Reject image or image-dependent fields
    if (
      raw.hasDisallowedMediaField ||
      isDisallowedImageReasoningText(questionEn)
    ) {
      errors.push(
        'Validation Rule 10: Image or figure-dependent fields are not permitted for text-only MCQ topics.',
      );
    }

    // 11. Validate required examination mapping (exam_codes)
    const rawExamCodesList = Array.isArray(raw.examCodes)
      ? raw.examCodes
      : typeof raw.examCodes === 'string'
        ? raw.examCodes.split(/[|,;]+/)
        : [];
    const examCodes = rawExamCodesList.map((c: string) => c.trim()).filter(Boolean);
    if (raw.missingExamCodes || examCodes.length === 0) {
      errors.push(
        'Validation Rule 11: exam_codes is required and must include at least one valid competitive examination code.',
      );
    }

    // Validate difficulty
    const diffRaw = (raw.difficulty || '').trim().toLowerCase();
    const validDiffs: QuestionDifficulty[] = ['easy', 'medium', 'hard'];
    if (!validDiffs.includes(diffRaw as QuestionDifficulty)) {
      errors.push(
        `Invalid difficulty "${raw.difficulty || ''}". Supported: easy, medium, hard.`,
      );
    }
    const difficulty: QuestionDifficulty = validDiffs.includes(
      diffRaw as QuestionDifficulty,
    )
      ? (diffRaw as QuestionDifficulty)
      : 'medium';

    // Map examCodes to taxonomy examCategoryIds
    const examCategoryIds: string[] = [];
    for (const code of examCodes) {
      const codeNorm = code.toLowerCase().replace(/_/g, ' ');
      const matchedExam = taxonomy.exams.find(
        (e) =>
          e.id.toLowerCase() === code.toLowerCase() ||
          e.slug.toLowerCase() === slugifyTaxonomyName(code) ||
          e.name.toLowerCase() === codeNorm ||
          e.name.toLowerCase().includes(codeNorm) ||
          e.category.toLowerCase() === code.split('_')[0].toLowerCase(),
      );
      if (matchedExam && !examCategoryIds.includes(matchedExam.id)) {
        examCategoryIds.push(matchedExam.id);
      }
    }
    if (examCategoryIds.length === 0 && examCodes.length > 0 && taxonomy.exams.length > 0) {
      examCategoryIds.push(taxonomy.exams[0].id);
    }

    const correctOptIdMap: Record<string, string> = {
      A: 'opt_a',
      B: 'opt_b',
      C: 'opt_c',
      D: 'opt_d',
    };
    const resolvedCorrectOptionId = correctOptIdMap[rawCorrectOpt] ?? 'opt_a';

    const options: QuestionOption[] = optPairs.map((p) => ({
      id: p.id,
      text: p.en,
      textHi: p.hi,
    }));

    const rawStatus = (raw.status || 'draft').trim().toLowerCase() as QuestionStatus;
    const validStatuses: QuestionStatus[] = [
      'draft',
      'pending_review',
      'approved',
      'published',
      'rejected',
      'archived',
    ];
    const status: QuestionStatus = forceDraft
      ? 'draft'
      : validStatuses.includes(rawStatus)
        ? rawStatus
        : 'draft';

    const nowIso = new Date().toISOString();
    const subjectId =
      matchedSubject?.id ?? `unmapped_subj_${rawTopicCode || 'unknown'}`;
    const topicId =
      matchedTopic?.id ?? `unmapped_topic_${rawTopicCode || 'unknown'}`;
    const subjectLabel = matchedSubject?.name ?? 'Unmapped Subject';
    const topicLabel = matchedTopic
      ? `${matchedTopic.name} (${matchedTopic.topicCode})`
      : rawTopicCode || 'Unmapped Topic';

    const candidate: QuestionRecord = {
      id: rawQuestionId || `q_imp_${batchId.slice(-6)}_r${raw.rowNumber}`,
      type: 'single_choice',
      statement: questionEn,
      statementHi: questionHi,
      language: 'en',
      options,
      answer: {
        kind: 'single_choice',
        correctOptionId: resolvedCorrectOptionId,
      },
      explanation: explanationEn,
      explanationHi: explanationHi,
      subjectId,
      topicId,
      topicCode: matchedTopic?.topicCode ?? rawTopicCode,
      subtopicId: null,
      examCategoryIds,
      examCodes,
      examName: examCodes.join(', ') || undefined,
      examYear: null,
      difficulty,
      marks: 2,
      negativeMarks: 0.5,
      estimatedSeconds: 60,
      tags: [matchedTopic?.topicCode ?? rawTopicCode].filter(Boolean),
      source: {
        sourceType: format === 'csv' ? 'csv_import' : 'json_import',
        sourceName: 'ZUSTUDY Bilingual Import',
        licenseType: 'original_zustudy',
        isSampleData: false,
        redistributable: true,
        importBatchId: batchId,
      },
      review: {
        publishedAt: status === 'published' ? nowIso : undefined,
      },
      status,
      version: 1,
      versionHistory: [
        {
          version: 1,
          timestamp: nowIso,
          actor: 'Bulk Import Pipeline',
          summary: `Imported bilingual MCQ via ${format.toUpperCase()} (${batchId}).`,
          status,
        },
      ],
      authorName: 'ZUSTUDY Admin',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return {
      question: candidate,
      errors,
      warnings,
      missingTaxonomy,
      subjectLabel,
      topicLabel,
    };
  }

  const validTypes: QuestionType[] = [
    'single_choice',
    'multiple_select',
    'true_false',
    'numerical',
    'fill_blank',
    'short_answer',
  ];
  const rawTypeNormalized = (raw.questionType || '').trim().toLowerCase();
  const rawType = (
    rawTypeNormalized === 'single_correct_mcq'
      ? 'single_choice'
      : rawTypeNormalized
  ) as QuestionType;
  if (!validTypes.includes(rawType)) {
    errors.push(
      `Invalid or missing question_type "${raw.questionType || ''}". Supported: ${validTypes.join(', ')}.`,
    );
  }
  const type: QuestionType = validTypes.includes(rawType)
    ? rawType
    : 'single_choice';

  const statement = (raw.questionText || '').trim();
  if (statement.length < 5) {
    errors.push('question_text is required and must be at least 5 characters.');
  }

  const explanation = (raw.explanation || '').trim();
  if (explanation.length < 3) {
    errors.push('explanation is required and must be at least 3 characters.');
  }

  const langRaw = (raw.language || 'en').trim().toLowerCase();
  const language = langRaw === 'hi' || langRaw === 'hindi' ? 'hi' : 'en';
  if (!['en', 'english', 'hi', 'hindi', ''].includes(langRaw)) {
    errors.push(`Unsupported language "${raw.language}". Use "en" or "hi".`);
  }

  const diffRaw = (raw.difficulty || 'medium').trim().toLowerCase();
  const validDiffs: QuestionDifficulty[] = ['easy', 'medium', 'hard'];
  const difficulty: QuestionDifficulty = validDiffs.includes(
    diffRaw as QuestionDifficulty,
  )
    ? (diffRaw as QuestionDifficulty)
    : 'medium';
  if (!validDiffs.includes(diffRaw as QuestionDifficulty)) {
    errors.push(
      `Invalid difficulty "${raw.difficulty}". Supported: easy, medium, hard.`,
    );
  }

  // Resolve Subject from Taxonomy (by ID, slug, name, or mappedStudentSubjectKeys)
  const rawSubj = (raw.subject || '').trim();
  const subjLower = rawSubj.toLowerCase();
  const matchedSubject = taxonomy.subjects.find(
    (s) =>
      s.id.toLowerCase() === subjLower ||
      s.slug.toLowerCase() === slugifyTaxonomyName(rawSubj) ||
      s.name.toLowerCase() === subjLower ||
      (s.nameHi && s.nameHi === rawSubj) ||
      s.mappedStudentSubjectKeys.some((k) => k.toLowerCase() === subjLower),
  );

  let subjectId = matchedSubject?.id ?? '';
  const subjectLabel = matchedSubject?.name ?? (rawSubj || 'Unmapped Subject');
  if (!rawSubj) {
    errors.push('subject is required.');
  } else if (!matchedSubject) {
    missingTaxonomy.push(`Subject "${rawSubj}" is not in the taxonomy.`);
    errors.push(`Unknown taxonomy subject "${rawSubj}".`);
    subjectId = `unmapped_subj_${slugifyTaxonomyName(rawSubj)}`;
  }

  // Resolve Topic from Taxonomy
  const rawTopic = (raw.topic || '').trim();
  const topicLower = rawTopic.toLowerCase();
  const matchedTopic = taxonomy.topics.find(
    (t) =>
      (!matchedSubject || t.subjectId === matchedSubject.id) &&
      t.parentTopicId === null &&
      (t.id.toLowerCase() === topicLower ||
        t.topicCode.toLowerCase() === topicLower ||
        t.slug.toLowerCase() === slugifyTaxonomyName(rawTopic) ||
        t.name.toLowerCase() === topicLower ||
        (t.nameHi && t.nameHi === rawTopic)),
  );

  let topicId = matchedTopic?.id ?? '';
  const topicLabel = matchedTopic?.name ?? (rawTopic || 'Unmapped Topic');
  if (!rawTopic) {
    errors.push('topic is required.');
  } else if (!matchedTopic) {
    missingTaxonomy.push(`Topic "${rawTopic}" is not in the taxonomy.`);
    errors.push(`Unknown taxonomy topic "${rawTopic}".`);
    topicId = `unmapped_topic_${slugifyTaxonomyName(rawTopic)}`;
  }

  // Optional Subtopic
  let subtopicId: string | null = null;
  const rawSubtopic = (raw.subtopic || '').trim();
  if (rawSubtopic) {
    const subLower = rawSubtopic.toLowerCase();
    const matchedSubtopic = taxonomy.topics.find(
      (t) =>
        t.parentTopicId !== null &&
        (!matchedTopic || t.parentTopicId === matchedTopic.id) &&
        (t.id.toLowerCase() === subLower ||
          t.slug.toLowerCase() === slugifyTaxonomyName(rawSubtopic) ||
          t.name.toLowerCase() === subLower),
    );
    if (matchedSubtopic) {
      subtopicId = matchedSubtopic.id;
    } else {
      missingTaxonomy.push(`Subtopic "${rawSubtopic}" not found.`);
      warnings.push(
        `Subtopic "${rawSubtopic}" was not found under "${topicLabel}".`,
      );
    }
  }

  // Resolve Exam Categories
  const examCategoryIds: string[] = [];
  const rawExamStr = (raw.exam || '').trim();
  if (rawExamStr) {
    const parts = rawExamStr.split(/[,;|]+/).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      const pLower = part.toLowerCase();
      const matchedExam = taxonomy.exams.find(
        (e) =>
          e.id.toLowerCase() === pLower ||
          e.slug.toLowerCase() === slugifyTaxonomyName(part) ||
          e.category.toLowerCase() === pLower ||
          e.name.toLowerCase().includes(pLower),
      );
      if (matchedExam && !examCategoryIds.includes(matchedExam.id)) {
        examCategoryIds.push(matchedExam.id);
      }
    }
  }
  if (examCategoryIds.length === 0 && taxonomy.exams.length > 0) {
    examCategoryIds.push(taxonomy.exams[0].id);
  }

  // Options construction
  const options: QuestionOption[] = [];
  if (Array.isArray(raw.options) && raw.options.length > 0) {
    for (let i = 0; i < raw.options.length; i += 1) {
      const item = raw.options[i];
      if (!item || typeof item !== 'object') continue;
      const optId = String(item.id || `opt_${String.fromCharCode(97 + i)}`).trim();
      const optText = String(item.text || '').trim();
      if (optText) {
        options.push({
          id: optId,
          text: optText,
          textHi: item.textHi ? String(item.textHi).trim() : undefined,
          explanation: item.explanation ? String(item.explanation) : undefined,
        });
      }
    }
  } else {
    const pairs: Array<[string, string | undefined]> = [
      ['opt_a', raw.optionA],
      ['opt_b', raw.optionB],
      ['opt_c', raw.optionC],
      ['opt_d', raw.optionD],
    ];
    for (const [id, text] of pairs) {
      if (text && text.trim().length > 0) {
        options.push({ id, text: text.trim() });
      }
    }
  }

  // Answer construction
  let answer: StructuredQuestionAnswer | null = null;
  const rawAns = raw.correctAnswer;

  if (
    rawAns &&
    typeof rawAns === 'object' &&
    !Array.isArray(rawAns) &&
    'kind' in (rawAns as Record<string, unknown>)
  ) {
    answer = rawAns as StructuredQuestionAnswer;
  } else {
    const ansStr = rawAns !== undefined && rawAns !== null ? String(rawAns).trim() : '';
    switch (type) {
      case 'single_choice': {
        if (!ansStr) {
          errors.push('correct_answer is required for single_choice question.');
          answer = { kind: 'single_choice', correctOptionId: '' };
        } else {
          const resolvedId = mapOptionAliasToId(ansStr, options);
          answer = { kind: 'single_choice', correctOptionId: resolvedId };
        }
        break;
      }
      case 'multiple_select': {
        const parts = Array.isArray(rawAns)
          ? rawAns.map((x) => String(x))
          : ansStr.split(/[,;|]+/).map((s) => s.trim()).filter(Boolean);
        const mappedIds = parts.map((p) => mapOptionAliasToId(p, options));
        if (mappedIds.length === 0) {
          errors.push(
            'At least one correct option is required for multiple_select question.',
          );
        }
        answer = {
          kind: 'multiple_select',
          correctOptionIds: mappedIds,
        };
        break;
      }
      case 'true_false': {
        const lowerAns = ansStr.toLowerCase();
        if (['true', 't', '1', 'yes', 'सत्य'].includes(lowerAns)) {
          answer = { kind: 'true_false', correctBoolean: true };
        } else if (['false', 'f', '0', 'no', 'असत्य'].includes(lowerAns)) {
          answer = { kind: 'true_false', correctBoolean: false };
        } else {
          errors.push(
            `Invalid boolean correct_answer "${ansStr}" for true_false question. Expected true or false.`,
          );
          answer = { kind: 'true_false', correctBoolean: true };
        }
        break;
      }
      case 'numerical': {
        // Support "12.5" or "12.5±0.1" or "12.5|0.1"
        const [valPart, tolPart] = ansStr.split(/[±|]/);
        const numVal = Number(valPart?.trim());
        const tolVal =
          tolPart !== undefined && tolPart.trim() !== ''
            ? Number(tolPart.trim())
            : 0;
        if (!ansStr || Number.isNaN(numVal) || !Number.isFinite(numVal)) {
          errors.push(
            `Invalid numeric correct_answer "${ansStr}" for numerical question.`,
          );
          answer = { kind: 'numerical', value: Number.NaN };
        } else {
          answer = {
            kind: 'numerical',
            value: numVal,
            tolerance: Number.isFinite(tolVal) && tolVal >= 0 ? tolVal : 0,
          };
        }
        break;
      }
      case 'fill_blank': {
        const accepted = Array.isArray(rawAns)
          ? rawAns.map((x) => String(x).trim()).filter(Boolean)
          : ansStr.split(/[|;]+/).map((s) => s.trim()).filter(Boolean);
        if (accepted.length === 0) {
          errors.push(
            'At least one accepted answer is required for fill_blank question.',
          );
        }
        answer = {
          kind: 'fill_blank',
          acceptedAnswers: accepted,
          caseSensitive: false,
        };
        break;
      }
      case 'short_answer': {
        if (ansStr.length < 2) {
          errors.push(
            'An expected answer guide is required for short_answer question.',
          );
        }
        answer = {
          kind: 'short_answer',
          expectedAnswerGuide: ansStr,
          requiresManualReview: true,
        };
        break;
      }
    }
  }

  // Marks & Timing
  const marksNum =
    raw.marks !== undefined && String(raw.marks).trim() !== ''
      ? Number(raw.marks)
      : 2;
  const negMarksNum =
    raw.negativeMarks !== undefined && String(raw.negativeMarks).trim() !== ''
      ? Number(raw.negativeMarks)
      : 0.5;
  const estSecondsNum =
    raw.estimatedSeconds !== undefined &&
    String(raw.estimatedSeconds).trim() !== ''
      ? Math.round(Number(raw.estimatedSeconds))
      : 60;

  if (!Number.isFinite(marksNum) || marksNum <= 0) {
    errors.push(`Invalid marks "${String(raw.marks)}". Must be > 0.`);
  }
  if (!Number.isFinite(negMarksNum) || negMarksNum < 0) {
    errors.push(
      `Invalid negative_marks "${String(raw.negativeMarks)}". Must be >= 0.`,
    );
  }
  if (
    Number.isFinite(marksNum) &&
    Number.isFinite(negMarksNum) &&
    negMarksNum > marksNum
  ) {
    errors.push('negative_marks cannot exceed marks.');
  }

  // License & Source
  const validLicenses: QuestionLicenseType[] = [
    'original_zustudy',
    'public_domain',
    'cc_by',
    'cc_by_sa',
    'licensed_partner',
    'internal_sample',
  ];
  const rawLic = (raw.licenseType || 'original_zustudy')
    .trim()
    .toLowerCase() as QuestionLicenseType;
  const licenseType: QuestionLicenseType = validLicenses.includes(rawLic)
    ? rawLic
    : 'original_zustudy';

  // Status (always overridden to 'draft' when forceDraft is true)
  const validStatuses: QuestionStatus[] = [
    'draft',
    'pending_review',
    'approved',
    'published',
    'rejected',
    'archived',
  ];
  const rawStatus = (raw.status || 'draft').trim().toLowerCase() as QuestionStatus;
  const status: QuestionStatus = forceDraft
    ? 'draft'
    : validStatuses.includes(rawStatus) && rawStatus !== 'published'
      ? rawStatus
      : 'draft';

  if (!forceDraft && rawStatus === 'published') {
    warnings.push(
      'Imported records cannot bypass review to auto-publish; saved as draft.',
    );
  }

  const nowIso = new Date().toISOString();
  const generatedId =
    raw.questionId && raw.questionId.trim().length > 0
      ? raw.questionId.trim()
      : `q_imp_${batchId.slice(-6)}_r${raw.rowNumber}`;

  const examYearNum =
    raw.examYear !== undefined && String(raw.examYear).trim() !== ''
      ? Number(raw.examYear)
      : null;

  const candidate: QuestionRecord = {
    id: generatedId,
    type,
    statement,
    statementHi: raw.statementHi,
    language,
    options,
    answer: answer!,
    explanation,
    explanationHi: raw.explanationHi,
    solutionSteps: raw.solutionSteps,
    latexExpression: raw.latexExpression,
    subjectId,
    topicId,
    topicCode: matchedTopic?.topicCode ?? raw.topicCode,
    subtopicId,
    examCategoryIds,
    examName: rawExamStr || undefined,
    examYear:
      examYearNum !== null &&
      Number.isInteger(examYearNum) &&
      examYearNum >= 1980 &&
      examYearNum <= 2040
        ? examYearNum
        : null,
    difficulty,
    marks: Number.isFinite(marksNum) && marksNum > 0 ? marksNum : 2,
    negativeMarks:
      Number.isFinite(negMarksNum) && negMarksNum >= 0 ? negMarksNum : 0,
    estimatedSeconds:
      Number.isFinite(estSecondsNum) && estSecondsNum >= 5
        ? Math.min(3600, estSecondsNum)
        : 60,
    tags: normalizeTagList(raw.tags),
    source: {
      sourceType: format === 'csv' ? 'csv_import' : 'json_import',
      sourceName: (raw.sourceName || '').trim() || 'ZUSTUDY Bulk Import',
      sourceUrl: raw.sourceUrl ? raw.sourceUrl.trim() : undefined,
      licenseType,
      licenseNotes: raw.licenseNotes ? raw.licenseNotes.trim() : undefined,
      isSampleData: licenseType === 'internal_sample',
      redistributable: true,
      importBatchId: batchId,
    },
    review: {},
    status,
    version: 1,
    versionHistory: [
      {
        version: 1,
        timestamp: nowIso,
        actor: 'Bulk Import Pipeline',
        summary: `Imported via ${format.toUpperCase()} batch (${batchId}).`,
        status,
      },
    ],
    authorName: 'ZUSTUDY Admin',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    question: candidate,
    errors,
    warnings,
    missingTaxonomy,
    subjectLabel,
    topicLabel,
  };
}
