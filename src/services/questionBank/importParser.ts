import {
  normalizeQuestionText,
  normalizeTagList,
  slugifyTaxonomyName,
} from '@/services/questionBank/questionNormalizer';
import type {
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

/**
 * Deterministic RFC-4180 compliant CSV parser.
 * Supports:
 * - Quoted fields containing commas and newlines
 * - Escaped double quotes (`""`)
 * - Unicode / Hindi Devanagari text
 * - CRLF and LF line endings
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

/**
 * Parses CSV content into RawImportQuestionRow[].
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

  const headerRow = rows[0].map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_'),
  );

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

  const colIndex = (name: string) => headerRow.indexOf(name);
  const getCell = (row: string[], name: string): string => {
    const idx = colIndex(name);
    if (idx < 0 || idx >= row.length) return '';
    return row[idx].trim();
  };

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
 * 1. Single question object
 * 2. Array of question objects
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
      language: String(r.language ?? 'en').trim(),
      subject: String(r.subjectId ?? r.subject ?? '').trim(),
      topic: String(r.topicId ?? r.topic ?? '').trim(),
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
        ? (r.options as Array<{ id: string; text: string; explanation?: string }>)
        : undefined,
      correctAnswer: r.answer ?? r.correct_answer ?? r.correctAnswer,
      explanation: String(r.explanation ?? '').trim(),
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

  const validTypes: QuestionType[] = [
    'single_choice',
    'multiple_select',
    'true_false',
    'numerical',
    'fill_blank',
    'short_answer',
  ];
  const rawType = (raw.questionType || '').trim().toLowerCase() as QuestionType;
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
    language,
    options,
    answer: answer!,
    explanation,
    solutionSteps: raw.solutionSteps,
    latexExpression: raw.latexExpression,
    subjectId,
    topicId,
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
