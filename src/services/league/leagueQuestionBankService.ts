import * as XLSX from 'xlsx';
import { z } from 'zod';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { logAdminAction } from '@/services/admin/adminAuditService';
import {
  findOverlappingLeagueSchedule,
} from '@/services/league/zustudyLeagueEngine';
import { parseCsvGrid } from '@/services/questionBank/importParser';
import { isDisallowedImageReasoningText } from '@/services/questionBank/approvedCurriculum';
import { buildKnockoutSpeedMaths100Seed } from '@/services/league/seeds/knockoutSpeedMaths100';
import { buildIndependentLeagueQuestionBanksSeed } from '@/services/league/seeds/leagueSeasonStarterBanks';
import { createVersionedStore } from '@/services/storage/versionedStore';
import type {
  QuestionDifficulty,
  QuizQuestionSnapshot,
} from '@/types/domain';
import type {
  LeagueBankQuestionRecord,
  LeagueCorrectOptionLetter,
  LeagueImportFormat,
  LeagueImportPreview,
  LeagueImportValidationRowError,
  LeagueQuestionBankId,
  LeagueQuestionPublicationStatus,
  LeagueScheduledBatchRecord,
  LeagueUploadBatchRecord,
  ZustudyLeagueSeasonRecord,
  ZustudyLeagueType,
} from '@/types/league';

const passthroughArraySchema = <T>() =>
  z.array(z.any()) as unknown as z.ZodType<T[]>;

export const leagueBankQuestionsStore = createVersionedStore<
  LeagueBankQuestionRecord[]
>('league.bank_questions', 1, passthroughArraySchema<LeagueBankQuestionRecord>());

export const leagueUploadBatchesStore = createVersionedStore<
  LeagueUploadBatchRecord[]
>('league.upload_batches', 1, passthroughArraySchema<LeagueUploadBatchRecord>());

export const leagueScheduledBatchesStore = createVersionedStore<
  LeagueScheduledBatchRecord[]
>(
  'league.scheduled_batches',
  1,
  passthroughArraySchema<LeagueScheduledBatchRecord>(),
);

export const LEAGUE_BANK_CSV_HEADERS = [
  'question_id',
  'category',
  'difficulty',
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
  'scheduled_at',
] as const;

const BANK_DISPLAY_NAMES: Record<LeagueQuestionBankId, string> = {
  knockout_1v1: '1v1 Knockout Question Bank',
  weekly_league: 'Weekly League Question Bank',
  biweekly_league: 'Biweekly League Question Bank',
};

export function getLeagueBankDisplayName(bankId: LeagueQuestionBankId): string {
  return BANK_DISPLAY_NAMES[bankId];
}

function computeContentChecksum(input: string | Uint8Array): string {
  let hash = 2166136261;
  if (typeof input === 'string') {
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `chk_${(hash >>> 0).toString(16)}_${input.length}`;
  }
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input[i]!;
    hash = Math.imul(hash, 16777619);
  }
  return `chk_${(hash >>> 0).toString(16)}_${input.length}`;
}

function ensureSeededBankQuestions(): LeagueBankQuestionRecord[] {
  const existing = leagueBankQuestionsStore.read();
  if (existing && existing.length > 0) {
    return existing;
  }
  const initialSeed: LeagueBankQuestionRecord[] = [
    ...buildKnockoutSpeedMaths100Seed(),
    ...buildIndependentLeagueQuestionBanksSeed(),
  ];
  leagueBankQuestionsStore.write(initialSeed);
  return initialSeed;
}

export function serializeLeagueQuestionForRpc(q: LeagueBankQuestionRecord) {
  return {
    bank_id: q.bankId,
    external_question_id: q.questionId,
    category: q.category,
    difficulty: q.difficulty,
    correct_option: q.correctOption,
    status: q.status,
    scheduled_at: q.scheduledAt ?? null,
    question_en: q.question.en,
    question_hi: q.question.hi,
    explanation_en: q.explanation.en,
    explanation_hi: q.explanation.hi,
    options: q.options,
  };
}

function mapRemoteScheduledBatch(row: {
  id: string;
  bank_id: 'weekly_league' | 'biweekly_league';
  season_type: 'weekly' | 'biweekly';
  season_number: number;
  title: string;
  question_ids: unknown;
  scheduled_at: string;
  season_start_at: string;
  season_end_at: string;
  status: 'scheduled' | 'activated' | 'cancelled';
  activated_season_id?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}): LeagueScheduledBatchRecord {
  const questionIds = Array.isArray(row.question_ids)
    ? row.question_ids.filter((id): id is string => typeof id === 'string')
    : [];
  return {
    id: row.id,
    bankId: row.bank_id,
    seasonType: row.season_type,
    seasonNumber: Number(row.season_number),
    title: row.title,
    questionIds,
    scheduledAt: row.scheduled_at,
    seasonStartAt: row.season_start_at,
    seasonEndAt: row.season_end_at,
    status: row.status,
    activatedSeasonId: row.activated_season_id ?? null,
    createdBy: row.created_by ?? 'admin',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function syncBankQuestionsBestEffort(
  questions: readonly LeagueBankQuestionRecord[],
): Promise<void> {
  if (
    !isSupabaseConfigured() ||
    import.meta.env.MODE === 'test' ||
    questions.length === 0
  ) {
    return;
  }
  const client = getSupabaseClient();
  if (!client || typeof client.rpc !== 'function') return;
  try {
    const rpc = client.rpc.bind(client) as unknown as (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<{ error: { message?: string } | null }>;
    await rpc('admin_upsert_league_questions', {
      p_questions: questions.map(serializeLeagueQuestionForRpc),
    });
  } catch {
    // Non-fatal fallback; scheduling/season save RPCs also upsert referenced questions.
  }
}

export function leagueQuestionToSnapshot(
  rec: LeagueBankQuestionRecord,
): QuizQuestionSnapshot {
  const letters: readonly LeagueCorrectOptionLetter[] = ['A', 'B', 'C', 'D'];
  return {
    questionId: rec.questionId,
    version: 1,
    type: 'single_choice',
    difficulty: rec.difficulty,
    language: 'en',
    subjectId: `league_bank_${rec.bankId}`,
    subjectName: getLeagueBankDisplayName(rec.bankId),
    topicId: `league_cat_${rec.category.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    topicCode: rec.questionId,
    topicName: rec.category,
    statement: rec.question.en,
    statementHi: rec.question.hi,
    options: letters.map((l) => ({
      id: `opt_${l.toLowerCase()}`,
      text: rec.options[l].en,
      textHi: rec.options[l].hi,
    })),
    optionOrderIds: letters.map((l) => `opt_${l.toLowerCase()}`),
    answerSnapshot: {
      kind: 'single_choice',
      correctOptionId: `opt_${rec.correctOption.toLowerCase()}`,
    },
    explanation: rec.explanation.en,
    explanationHi: rec.explanation.hi,
    examCategoryIds: [],
    examNames: [],
    estimatedSeconds: rec.bankId === 'knockout_1v1' ? 8 : 60,
    tags: [rec.category],
    marks: rec.bankId === 'knockout_1v1' ? 100 : 2.5,
    negativeMarks: rec.bankId === 'knockout_1v1' ? 25 : 0.5,
  };
}

interface RawParsedRow {
  rowNumber: number;
  questionId: string;
  category: string;
  difficulty: string;
  questionEn: string;
  questionHi: string;
  optAEn: string;
  optAHi: string;
  optBEn: string;
  optBHi: string;
  optCEn: string;
  optCHi: string;
  optDEn: string;
  optDHi: string;
  correctOption: string;
  hasMultipleCorrect: boolean;
  hasExtraOptions: boolean;
  hasDisallowedMedia: boolean;
  explanationEn: string;
  explanationHi: string;
  status: string;
  scheduledAt: string;
}

function parseTableRowsFromGrid(rows: string[][]): {
  parsedRows: RawParsedRow[];
  fatalErrors: string[];
} {
  if (rows.length < 2) {
    return {
      parsedRows: [],
      fatalErrors: ['File must contain a header row and at least one question row.'],
    };
  }

  const headers = rows[0]!.map((h) =>
    String(h ?? '')
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_'),
  );
  const required = [
    'question_id',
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
  ];
  const missingCols = required.filter((col) => !headers.includes(col));
  if (missingCols.length > 0) {
    return {
      parsedRows: [],
      fatalErrors: [`Missing required columns: ${missingCols.join(', ')}.`],
    };
  }

  const getCell = (row: string[], col: string) => {
    const idx = headers.indexOf(col);
    return idx >= 0 && idx < row.length ? String(row[idx] ?? '').trim() : '';
  };

  const extraOptionCols = headers.filter((h) => /^option_[e-z](_en|_hi)?$/.test(h));
  const mediaCols = headers.filter((h) =>
    ['image', 'image_url', 'media_url', 'figure', 'diagram'].includes(h),
  );

  const parsedRows: RawParsedRow[] = [];
  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r]!;
    if (row.every((cell) => String(cell ?? '').trim() === '')) continue;

    const rawCorrect = getCell(row, 'correct_option');
    const hasMultipleCorrect =
      rawCorrect.includes(',') ||
      rawCorrect.includes('|') ||
      rawCorrect.includes(';') ||
      rawCorrect.trim().length > 1;

    parsedRows.push({
      rowNumber: r + 1,
      questionId: getCell(row, 'question_id'),
      category: getCell(row, 'category') || getCell(row, 'topic') || 'General',
      difficulty: getCell(row, 'difficulty'),
      questionEn: getCell(row, 'question_en'),
      questionHi: getCell(row, 'question_hi'),
      optAEn: getCell(row, 'option_a_en'),
      optAHi: getCell(row, 'option_a_hi'),
      optBEn: getCell(row, 'option_b_en'),
      optBHi: getCell(row, 'option_b_hi'),
      optCEn: getCell(row, 'option_c_en'),
      optCHi: getCell(row, 'option_c_hi'),
      optDEn: getCell(row, 'option_d_en'),
      optDHi: getCell(row, 'option_d_hi'),
      correctOption: rawCorrect,
      hasMultipleCorrect,
      hasExtraOptions: extraOptionCols.some((c) => getCell(row, c).length > 0),
      hasDisallowedMedia: mediaCols.some((c) => getCell(row, c).length > 0),
      explanationEn: getCell(row, 'explanation_en'),
      explanationHi: getCell(row, 'explanation_hi'),
      status: getCell(row, 'status') || 'published',
      scheduledAt: getCell(row, 'scheduled_at'),
    });
  }

  return { parsedRows, fatalErrors: [] };
}

function parseJsonBankRows(jsonText: string): {
  parsedRows: RawParsedRow[];
  fatalErrors: string[];
} {
  if (!jsonText.trim()) {
    return { parsedRows: [], fatalErrors: ['JSON content is empty.'] };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch (err) {
    return {
      parsedRows: [],
      fatalErrors: [
        `Invalid JSON: ${err instanceof Error ? err.message : 'Unable to parse.'}`,
      ],
    };
  }

  let items: unknown[] = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.questions)) {
      items = obj.questions;
    } else {
      items = [obj];
    }
  } else {
    return {
      parsedRows: [],
      fatalErrors: ['JSON must be an object, array, or { questions: [...] }.'],
    };
  }

  if (items.length === 0) {
    return { parsedRows: [], fatalErrors: ['No question records found in JSON.'] };
  }

  const parsedRows: RawParsedRow[] = items.map((entry, idx) => {
    const r = (entry && typeof entry === 'object' ? entry : {}) as Record<
      string,
      unknown
    >;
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

    const optKeys = Object.keys(optsObj);
    const hasExtraOptions =
      optKeys.length > 0 &&
      (optKeys.length !== 4 || !['A', 'B', 'C', 'D'].every((k) => k in optsObj));

    const getOpt = (letter: 'A' | 'B' | 'C' | 'D', lang: 'en' | 'hi') => {
      const val = optsObj[letter] ?? optsObj[letter.toLowerCase()];
      if (val && typeof val === 'object') {
        return String(val[lang] ?? '').trim();
      }
      const flat = `option_${letter.toLowerCase()}_${lang}`;
      return String(r[flat] ?? '').trim();
    };

    const rawCorrect = r.correct_option ?? r.correctOption ?? '';
    const correctStr = Array.isArray(rawCorrect)
      ? rawCorrect.join(',')
      : String(rawCorrect).trim();
    const hasMultipleCorrect =
      Array.isArray(rawCorrect) ||
      correctStr.includes(',') ||
      correctStr.includes('|') ||
      correctStr.includes(';') ||
      correctStr.length > 1;

    const hasDisallowedMedia =
      Boolean(r.image) ||
      Boolean(r.image_url) ||
      Boolean(r.media_url) ||
      Boolean(r.figure) ||
      Boolean(r.diagram);

    return {
      rowNumber: idx + 1,
      questionId: String(r.question_id ?? r.questionId ?? r.id ?? '').trim(),
      category: String(r.category ?? r.topic ?? '').trim(),
      difficulty: String(r.difficulty ?? '').trim(),
      questionEn: String(qObj.en ?? r.question_en ?? '').trim(),
      questionHi: String(qObj.hi ?? r.question_hi ?? '').trim(),
      optAEn: getOpt('A', 'en'),
      optAHi: getOpt('A', 'hi'),
      optBEn: getOpt('B', 'en'),
      optBHi: getOpt('B', 'hi'),
      optCEn: getOpt('C', 'en'),
      optCHi: getOpt('C', 'hi'),
      optDEn: getOpt('D', 'en'),
      optDHi: getOpt('D', 'hi'),
      correctOption: correctStr,
      hasMultipleCorrect,
      hasExtraOptions,
      hasDisallowedMedia,
      explanationEn: String(
        expObj.en ?? r.explanation_en ?? '',
      ).trim(),
      explanationHi: String(
        expObj.hi ?? r.explanation_hi ?? '',
      ).trim(),
      status: String(r.status ?? 'published').trim(),
      scheduledAt: String(r.scheduled_at ?? r.scheduledAt ?? '').trim(),
    };
  });

  return { parsedRows, fatalErrors: [] };
}

function validateParsedRowsForBank(params: {
  bankId: LeagueQuestionBankId;
  format: LeagueImportFormat;
  fileName: string;
  fileChecksum: string;
  parsedRows: RawParsedRow[];
  fatalErrors: string[];
  actorId?: string;
  allowExistingBankQuestions?: boolean;
}): LeagueImportPreview {
  const {
    bankId,
    format,
    fileName,
    fileChecksum,
    parsedRows,
    fatalErrors,
    allowExistingBankQuestions = false,
  } = params;
  const existingBankQuestions = ensureSeededBankQuestions().filter(
    (q) => q.bankId === bankId,
  );
  const batches = leagueUploadBatchesStore.read() ?? [];
  const isDuplicateBatch =
    !allowExistingBankQuestions &&
    batches.some(
      (b) =>
        b.bankId === bankId &&
        b.fileChecksum === fileChecksum &&
        b.importedCount > 0,
    );

  const existingIds = new Set(
    existingBankQuestions.map((q) => q.questionId.trim().toLowerCase()),
  );
  const existingStems = new Set(
    existingBankQuestions.map((q) => q.question.en.trim().toLowerCase()),
  );
  const batchSeenIds = new Set<string>();
  const batchSeenStems = new Set<string>();

  const validQuestions: LeagueBankQuestionRecord[] = [];
  const errors: LeagueImportValidationRowError[] = [];

  let duplicateRecords = 0;
  let missingTranslations = 0;
  let invalidCorrectAnswers = 0;
  let missingExplanations = 0;
  const difficultyDistribution = { easy: 0, medium: 0, hard: 0 };

  const nowIso = new Date().toISOString();

  for (const row of parsedRows) {
    const rowErrors: LeagueImportValidationRowError[] = [];
    const qId = row.questionId.trim();
    const qIdNorm = qId.toLowerCase();
    const stemNorm = row.questionEn.trim().toLowerCase();

    if (!qId) {
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: `(Row ${row.rowNumber})`,
        errorType: 'invalid_field',
        message: 'question_id is required.',
      });
    } else if (
      batchSeenIds.has(qIdNorm) ||
      (!allowExistingBankQuestions && existingIds.has(qIdNorm))
    ) {
      duplicateRecords += 1;
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId,
        errorType: 'duplicate',
        message: `Duplicate question_id "${qId}" in ${getLeagueBankDisplayName(bankId)}.`,
      });
    } else if (
      stemNorm &&
      (batchSeenStems.has(stemNorm) ||
        (!allowExistingBankQuestions && existingStems.has(stemNorm)))
    ) {
      duplicateRecords += 1;
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId,
        errorType: 'duplicate',
        message: `Duplicate question text detected for "${qId}".`,
      });
    }

    if (
      !row.questionEn ||
      !row.questionHi ||
      !row.optAEn ||
      !row.optAHi ||
      !row.optBEn ||
      !row.optBHi ||
      !row.optCEn ||
      !row.optCHi ||
      !row.optDEn ||
      !row.optDHi
    ) {
      missingTranslations += 1;
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId || `(Row ${row.rowNumber})`,
        errorType: 'missing_translation',
        message:
          'English and Hindi question text plus all 4 English & Hindi options (A, B, C, D) are required.',
      });
    }

    if (row.hasExtraOptions) {
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId || `(Row ${row.rowNumber})`,
        errorType: 'invalid_options',
        message: 'Must contain exactly 4 options: A, B, C, and D.',
      });
    }

    const normalizedCorrect = row.correctOption.trim().toUpperCase();
    if (
      row.hasMultipleCorrect ||
      !['A', 'B', 'C', 'D'].includes(normalizedCorrect)
    ) {
      invalidCorrectAnswers += 1;
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId || `(Row ${row.rowNumber})`,
        errorType: 'invalid_correct_answer',
        message: `Invalid correct_option "${row.correctOption}". Must be a single value: A, B, C, or D.`,
      });
    }

    if (!row.explanationEn || !row.explanationHi) {
      missingExplanations += 1;
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId || `(Row ${row.rowNumber})`,
        errorType: 'missing_explanation',
        message: 'Both English and Hindi explanations are required.',
      });
    }

    const diffLower = row.difficulty.trim().toLowerCase();
    if (!['easy', 'medium', 'hard'].includes(diffLower)) {
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId || `(Row ${row.rowNumber})`,
        errorType: 'invalid_difficulty',
        message: `Invalid difficulty "${row.difficulty}". Must be easy, medium, or hard.`,
      });
    }

    if (!row.category.trim()) {
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId || `(Row ${row.rowNumber})`,
        errorType: 'missing_category',
        message: 'Category is required.',
      });
    }

    if (
      row.hasDisallowedMedia ||
      isDisallowedImageReasoningText(row.questionEn)
    ) {
      rowErrors.push({
        rowNumber: row.rowNumber,
        questionId: qId || `(Row ${row.rowNumber})`,
        errorType: 'disallowed_media',
        message: 'Image/figure-dependent questions are not permitted.',
      });
    }

    const rawStatus = row.status.trim().toLowerCase() as LeagueQuestionPublicationStatus;
    const status: LeagueQuestionPublicationStatus = [
      'draft',
      'published',
      'scheduled',
      'archived',
    ].includes(rawStatus)
      ? rawStatus
      : 'published';

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      continue;
    }

    batchSeenIds.add(qIdNorm);
    batchSeenStems.add(stemNorm);
    const diff = diffLower as QuestionDifficulty;
    difficultyDistribution[diff] += 1;

    validQuestions.push({
      id: `lbq_${bankId}_${qId}_${Date.now().toString(36)}_${row.rowNumber}`,
      questionId: qId,
      bankId,
      question: {
        en: row.questionEn,
        hi: row.questionHi,
      },
      options: {
        A: { en: row.optAEn, hi: row.optAHi },
        B: { en: row.optBEn, hi: row.optBHi },
        C: { en: row.optCEn, hi: row.optCHi },
        D: { en: row.optDEn, hi: row.optDHi },
      },
      correctOption: normalizedCorrect as LeagueCorrectOptionLetter,
      explanation: {
        en: row.explanationEn,
        hi: row.explanationHi,
      },
      difficulty: diff,
      category: row.category.trim(),
      status,
      scheduledBatchId: null,
      scheduledAt: row.scheduledAt ? new Date(row.scheduledAt).toISOString() : null,
      publishedAt: status === 'published' ? nowIso : null,
      uploadBatchId: null,
      createdBy: params.actorId ?? 'admin',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  const invalidRowNumbers = new Set(errors.map((e) => e.rowNumber));

  return {
    bankId,
    format,
    fileName,
    fileChecksum,
    totalRecords: parsedRows.length,
    validRecords: validQuestions.length,
    invalidRecords: invalidRowNumbers.size,
    duplicateRecords,
    missingTranslations,
    invalidCorrectAnswers,
    missingExplanations,
    difficultyDistribution,
    validQuestions,
    errors,
    fatalErrors,
    isDuplicateBatch,
  };
}

export const leagueQuestionBankService = {
  getBankQuestions(filters?: {
    bankId?: LeagueQuestionBankId;
    search?: string;
    difficulty?: QuestionDifficulty | 'all';
    status?: LeagueQuestionPublicationStatus | 'all';
    languageAvailability?: 'all' | 'bilingual_complete';
  }): LeagueBankQuestionRecord[] {
    const all = ensureSeededBankQuestions();
    const searchNorm = (filters?.search ?? '').trim().toLowerCase();

    return all.filter((q) => {
      if (filters?.bankId && q.bankId !== filters.bankId) return false;
      if (
        filters?.difficulty &&
        filters.difficulty !== 'all' &&
        q.difficulty !== filters.difficulty
      ) {
        return false;
      }
      if (
        filters?.status &&
        filters.status !== 'all' &&
        q.status !== filters.status
      ) {
        return false;
      }
      if (filters?.languageAvailability === 'bilingual_complete') {
        if (!q.question.en || !q.question.hi || !q.explanation.en || !q.explanation.hi) {
          return false;
        }
      }
      if (searchNorm) {
        const hay = `${q.questionId} ${q.category} ${q.question.en} ${q.question.hi}`.toLowerCase();
        if (!hay.includes(searchNorm)) return false;
      }
      return true;
    });
  },

  getBankSummary(bankId: LeagueQuestionBankId) {
    const qs = this.getBankQuestions({ bankId });
    const batches = (leagueUploadBatchesStore.read() ?? []).filter(
      (b) => b.bankId === bankId,
    );
    return {
      bankId,
      bankName: getLeagueBankDisplayName(bankId),
      totalCount: qs.length,
      publishedCount: qs.filter((q) => q.status === 'published').length,
      scheduledCount: qs.filter((q) => q.status === 'scheduled').length,
      draftCount: qs.filter((q) => q.status === 'draft').length,
      bilingualCompleteCount: qs.filter(
        (q) =>
          q.question.en.trim().length > 0 &&
          q.question.hi.trim().length > 0 &&
          q.explanation.en.trim().length > 0 &&
          q.explanation.hi.trim().length > 0,
      ).length,
      uploadHistory: batches,
    };
  },

  getUploadHistory(bankId?: LeagueQuestionBankId): LeagueUploadBatchRecord[] {
    const all = leagueUploadBatchesStore.read() ?? [];
    return bankId ? all.filter((b) => b.bankId === bankId) : all;
  },

  getScheduledBatches(
    bankId?: 'weekly_league' | 'biweekly_league',
  ): LeagueScheduledBatchRecord[] {
    const all = leagueScheduledBatchesStore.read() ?? [];
    return bankId ? all.filter((b) => b.bankId === bankId) : all;
  },

  previewBulkImport(params: {
    bankId: LeagueQuestionBankId;
    format: LeagueImportFormat;
    fileName: string;
    content: string | ArrayBuffer | Uint8Array;
    actorId?: string;
    allowExistingBankQuestions?: boolean;
  }): LeagueImportPreview {
    const {
      bankId,
      format,
      fileName,
      content,
      allowExistingBankQuestions = false,
    } = params;

    if (format === 'xlsx') {
      const bytes =
        content instanceof Uint8Array
          ? content
          : content instanceof ArrayBuffer
            ? new Uint8Array(content)
            : new TextEncoder().encode(String(content));
      const checksum = computeContentChecksum(bytes);
      try {
        const workbook = XLSX.read(bytes, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          return validateParsedRowsForBank({
            bankId,
            format,
            fileName,
            fileChecksum: checksum,
            parsedRows: [],
            fatalErrors: ['Excel workbook contains no worksheets.'],
            actorId: params.actorId,
            allowExistingBankQuestions,
          });
        }
        const sheet = workbook.Sheets[firstSheetName]!;
        const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: '',
        }) as string[][];
        const { parsedRows, fatalErrors } = parseTableRowsFromGrid(grid);
        return validateParsedRowsForBank({
          bankId,
          format,
          fileName,
          fileChecksum: checksum,
          parsedRows,
          fatalErrors,
          actorId: params.actorId,
          allowExistingBankQuestions,
        });
      } catch (err) {
        return validateParsedRowsForBank({
          bankId,
          format,
          fileName,
          fileChecksum: checksum,
          parsedRows: [],
          fatalErrors: [
            `Failed to parse XLSX workbook: ${err instanceof Error ? err.message : 'Corrupt Excel file.'}`,
          ],
          actorId: params.actorId,
          allowExistingBankQuestions,
        });
      }
    }

    const text = typeof content === 'string' ? content : new TextDecoder().decode(content);
    const checksum = computeContentChecksum(text);

    if (format === 'csv') {
      const { rows, fatalError } = parseCsvGrid(text);
      if (fatalError) {
        return validateParsedRowsForBank({
          bankId,
          format,
          fileName,
          fileChecksum: checksum,
          parsedRows: [],
          fatalErrors: [fatalError],
          actorId: params.actorId,
          allowExistingBankQuestions,
        });
      }
      const { parsedRows, fatalErrors } = parseTableRowsFromGrid(rows);
      return validateParsedRowsForBank({
        bankId,
        format,
        fileName,
        fileChecksum: checksum,
        parsedRows,
        fatalErrors,
        actorId: params.actorId,
        allowExistingBankQuestions,
      });
    }

    const { parsedRows, fatalErrors } = parseJsonBankRows(text);
    return validateParsedRowsForBank({
      bankId,
      format,
      fileName,
      fileChecksum: checksum,
      parsedRows,
      fatalErrors,
      actorId: params.actorId,
      allowExistingBankQuestions,
    });
  },

  async commitBulkImport(params: {
    preview: LeagueImportPreview;
    allowPartialValidOnly?: boolean;
    adminId: string;
    adminEmail: string;
  }): Promise<{
    batch: LeagueUploadBatchRecord;
    importedQuestions: LeagueBankQuestionRecord[];
  }> {
    const { preview, allowPartialValidOnly = false, adminId, adminEmail } = params;

    if (preview.fatalErrors.length > 0) {
      throw new Error(preview.fatalErrors.join(' '));
    }

    if (preview.isDuplicateBatch) {
      throw new Error(
        `Duplicate upload rejected: "${preview.fileName}" (${preview.fileChecksum}) was already imported into ${getLeagueBankDisplayName(preview.bankId)}.`,
      );
    }

    if (preview.invalidRecords > 0 && !allowPartialValidOnly) {
      throw new Error(
        `Upload rejected: ${preview.invalidRecords} invalid record(s) found. Fix errors or download the error report before importing.`,
      );
    }

    if (preview.validQuestions.length === 0) {
      throw new Error('No valid questions available to import.');
    }

    const batchId = `lbatch_${preview.bankId}_${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();

    const currentBank = ensureSeededBankQuestions();
    const existingIds = new Set(
      currentBank
        .filter((q) => q.bankId === preview.bankId)
        .map((q) => q.questionId.toLowerCase()),
    );

    const toInsert = preview.validQuestions
      .filter((q) => !existingIds.has(q.questionId.toLowerCase()))
      .map((q) => ({
        ...q,
        uploadBatchId: batchId,
        createdBy: adminId,
        updatedAt: nowIso,
      }));

    if (toInsert.length === 0) {
      throw new Error('All records in this batch already exist in the target bank.');
    }

    leagueBankQuestionsStore.write([...toInsert, ...currentBank]);

    const batchRecord: LeagueUploadBatchRecord = {
      id: batchId,
      bankId: preview.bankId,
      format: preview.format,
      fileName: preview.fileName,
      fileChecksum: preview.fileChecksum,
      totalRecords: preview.totalRecords,
      importedCount: toInsert.length,
      rejectedCount: preview.invalidRecords,
      validationStatus:
        preview.invalidRecords > 0 ? 'partial_warnings' : 'verified',
      uploadedBy: adminId,
      uploadedByEmail: adminEmail,
      createdAt: nowIso,
    };

    const existingBatches = leagueUploadBatchesStore.read() ?? [];
    leagueUploadBatchesStore.write([batchRecord, ...existingBatches]);
    await syncBankQuestionsBestEffort(toInsert);

    await logAdminAction({
      adminId,
      adminEmail,
      actionType: 'bulk_import',
      targetType: 'import_batch',
      targetId: batchId,
      details: {
        bankId: preview.bankId,
        format: preview.format,
        importedCount: toInsert.length,
        rejectedCount: preview.invalidRecords,
        checksum: preview.fileChecksum,
      },
      reason: `Imported ${toInsert.length} bilingual questions into ${getLeagueBankDisplayName(preview.bankId)}`,
    });

    return { batch: batchRecord, importedQuestions: toInsert };
  },

  async createManualQuestion(params: {
    bankId: LeagueQuestionBankId;
    questionId: string;
    category: string;
    difficulty: QuestionDifficulty;
    questionEn: string;
    questionHi: string;
    options: Record<LeagueCorrectOptionLetter, { en: string; hi: string }>;
    correctOption: LeagueCorrectOptionLetter;
    explanationEn: string;
    explanationHi: string;
    status: LeagueQuestionPublicationStatus;
    scheduledAt?: string | null;
    adminId: string;
    adminEmail: string;
  }): Promise<LeagueBankQuestionRecord> {
    const preview = validateParsedRowsForBank({
      bankId: params.bankId,
      format: 'json',
      fileName: `manual_${params.questionId}.json`,
      fileChecksum: `manual_${params.questionId}_${Date.now()}`,
      parsedRows: [
        {
          rowNumber: 1,
          questionId: params.questionId,
          category: params.category,
          difficulty: params.difficulty,
          questionEn: params.questionEn,
          questionHi: params.questionHi,
          optAEn: params.options.A.en,
          optAHi: params.options.A.hi,
          optBEn: params.options.B.en,
          optBHi: params.options.B.hi,
          optCEn: params.options.C.en,
          optCHi: params.options.C.hi,
          optDEn: params.options.D.en,
          optDHi: params.options.D.hi,
          correctOption: params.correctOption,
          hasMultipleCorrect: false,
          hasExtraOptions: false,
          hasDisallowedMedia: false,
          explanationEn: params.explanationEn,
          explanationHi: params.explanationHi,
          status: params.status,
          scheduledAt: params.scheduledAt ?? '',
        },
      ],
      fatalErrors: [],
      actorId: params.adminId,
    });

    if (preview.errors.length > 0 || preview.validQuestions.length !== 1) {
      throw new Error(preview.errors.map((e) => e.message).join(' '));
    }

    const created = preview.validQuestions[0]!;
    const current = ensureSeededBankQuestions();
    leagueBankQuestionsStore.write([created, ...current]);
    await syncBankQuestionsBestEffort([created]);

    await logAdminAction({
      adminId: params.adminId,
      adminEmail: params.adminEmail,
      actionType: 'question_create',
      targetType: 'question',
      targetId: created.questionId,
      details: {
        bankId: created.bankId,
        difficulty: created.difficulty,
        category: created.category,
        status: created.status,
      },
      reason: `Manually added question ${created.questionId} to ${getLeagueBankDisplayName(created.bankId)}`,
    });

    return created;
  },

  async updateQuestionStatus(params: {
    questionId: string;
    bankId: LeagueQuestionBankId;
    status: LeagueQuestionPublicationStatus;
    adminId: string;
    adminEmail: string;
  }): Promise<LeagueBankQuestionRecord> {
    const all = ensureSeededBankQuestions();
    const target = all.find(
      (q) => q.bankId === params.bankId && q.questionId === params.questionId,
    );
    if (!target) {
      throw new Error(`Question ${params.questionId} not found in ${params.bankId}.`);
    }
    const nowIso = new Date().toISOString();
    const updated: LeagueBankQuestionRecord = {
      ...target,
      status: params.status,
      publishedAt:
        params.status === 'published'
          ? target.publishedAt ?? nowIso
          : target.publishedAt,
      updatedAt: nowIso,
    };
    leagueBankQuestionsStore.write(
      all.map((q) => (q.id === updated.id ? updated : q)),
    );
    await syncBankQuestionsBestEffort([updated]);

    await logAdminAction({
      adminId: params.adminId,
      adminEmail: params.adminEmail,
      actionType:
        params.status === 'published'
          ? 'question_publish'
          : params.status === 'archived'
            ? 'question_archive'
            : 'question_edit',
      targetType: 'question',
      targetId: updated.questionId,
      details: { bankId: updated.bankId, status: updated.status },
      reason: `Updated question status to ${params.status}`,
    });

    return updated;
  },

  async fetchRemoteScheduledBatches(): Promise<LeagueScheduledBatchRecord[]> {
    const localBatches = leagueScheduledBatchesStore.read() ?? [];
    if (!isSupabaseConfigured() || import.meta.env.MODE === 'test') {
      return localBatches;
    }
    const client = getSupabaseClient();
    if (!client || typeof client.rpc !== 'function') {
      return localBatches;
    }
    try {
      const rpc = client.rpc.bind(client) as unknown as (
        fn: string,
      ) => Promise<{ data: unknown; error: { message?: string } | null }>;
      const { data, error } = await rpc('admin_list_league_scheduled_batches');
      if (error || !Array.isArray(data)) {
        return localBatches;
      }
      const remoteBatches = data.map((row) =>
        mapRemoteScheduledBatch(
          row as Parameters<typeof mapRemoteScheduledBatch>[0],
        ),
      );
      const remoteIds = new Set(remoteBatches.map((b) => b.id));
      const localOnly = localBatches.filter((b) => !remoteIds.has(b.id));
      const merged = [...remoteBatches, ...localOnly];
      leagueScheduledBatchesStore.write(merged);
      return merged;
    } catch {
      return localBatches;
    }
  },

  async resolveScheduleBatchQuestionIds(params: {
    seasonType: ZustudyLeagueType;
    uploadPreview?: LeagueImportPreview | null;
    adminId: string;
    adminEmail: string;
  }): Promise<{
    questionIds: string[];
    uploadedUsedCount: number;
    bankFillCount: number;
  }> {
    const bankId: 'weekly_league' | 'biweekly_league' =
      params.seasonType === 'weekly' ? 'weekly_league' : 'biweekly_league';
    const nowIso = new Date().toISOString();

    let uploadedIds: string[] = [];

    if (params.uploadPreview) {
      if (params.uploadPreview.fatalErrors.length > 0) {
        throw new Error(params.uploadPreview.fatalErrors.join(' '));
      }
      if (params.uploadPreview.validQuestions.length === 0) {
        throw new Error(
          'Uploaded file has 0 valid questions. Fix the reported errors or clear the uploaded file to select questions from the Question Bank.',
        );
      }

      const batchId = `lbatch_${bankId}_${Date.now().toString(36)}`;
      const currentBank = ensureSeededBankQuestions();
      const uploadedByNormId = new Map<string, LeagueBankQuestionRecord>();
      for (const q of params.uploadPreview.validQuestions) {
        uploadedByNormId.set(q.questionId.trim().toLowerCase(), {
          ...q,
          bankId,
          status:
            q.status === 'archived' || q.status === 'draft'
              ? 'published'
              : q.status,
          uploadBatchId: batchId,
          createdBy: params.adminId,
          updatedAt: nowIso,
        });
      }

      const existingIds = new Set(
        currentBank
          .filter((q) => q.bankId === bankId)
          .map((q) => q.questionId.trim().toLowerCase()),
      );

      const updatedExisting = currentBank.map((q) => {
        if (q.bankId !== bankId) return q;
        const replacement = uploadedByNormId.get(
          q.questionId.trim().toLowerCase(),
        );
        return replacement ? { ...replacement, id: q.id } : q;
      });

      const newToInsert = Array.from(uploadedByNormId.values()).filter(
        (q) => !existingIds.has(q.questionId.trim().toLowerCase()),
      );

      const nextBank = [...newToInsert, ...updatedExisting];
      leagueBankQuestionsStore.write(nextBank);

      if (newToInsert.length > 0) {
        const batchRecord: LeagueUploadBatchRecord = {
          id: batchId,
          bankId,
          format: params.uploadPreview.format,
          fileName: params.uploadPreview.fileName,
          fileChecksum: params.uploadPreview.fileChecksum,
          totalRecords: params.uploadPreview.totalRecords,
          importedCount: newToInsert.length,
          rejectedCount: params.uploadPreview.invalidRecords,
          validationStatus:
            params.uploadPreview.invalidRecords > 0
              ? 'partial_warnings'
              : 'verified',
          uploadedBy: params.adminId,
          uploadedByEmail: params.adminEmail,
          createdAt: nowIso,
        };
        const existingUploadBatches = leagueUploadBatchesStore.read() ?? [];
        leagueUploadBatchesStore.write([batchRecord, ...existingUploadBatches]);
      }

      await syncBankQuestionsBestEffort(Array.from(uploadedByNormId.values()));

      uploadedIds = Array.from(uploadedByNormId.values()).map(
        (q) => q.questionId,
      );
    }

    if (uploadedIds.length >= 40) {
      return {
        questionIds: uploadedIds.slice(0, 40),
        uploadedUsedCount: 40,
        bankFillCount: 0,
      };
    }

    const remainingNeeded = 40 - uploadedIds.length;
    const uploadedIdSet = new Set(
      uploadedIds.map((id) => id.trim().toLowerCase()),
    );
    const bankQuestions = this.getBankQuestions({ bankId }).filter(
      (q) =>
        q.status !== 'archived' &&
        q.status !== 'draft' &&
        !uploadedIdSet.has(q.questionId.trim().toLowerCase()),
    );

    const usedInBatches = new Set(
      this.getScheduledBatches(bankId)
        .filter((b) => b.status !== 'cancelled')
        .flatMap((b) => b.questionIds.map((id) => id.trim().toLowerCase())),
    );
    const unusedInBank = bankQuestions.filter(
      (q) => !usedInBatches.has(q.questionId.trim().toLowerCase()),
    );
    const usedInBank = bankQuestions.filter((q) =>
      usedInBatches.has(q.questionId.trim().toLowerCase()),
    );
    const orderedBankCandidates = [...unusedInBank, ...usedInBank];
    const bankFillIds = orderedBankCandidates
      .slice(0, remainingNeeded)
      .map((q) => q.questionId);

    const combinedIds = [...uploadedIds, ...bankFillIds];
    if (combinedIds.length < 40) {
      throw new Error(
        `A scheduled ${params.seasonType} season requires 40 valid bilingual questions (${uploadedIds.length} from upload + ${bankFillIds.length} available in ${getLeagueBankDisplayName(bankId)} = ${combinedIds.length}). Upload more valid questions first.`,
      );
    }

    return {
      questionIds: combinedIds,
      uploadedUsedCount: uploadedIds.length,
      bankFillCount: bankFillIds.length,
    };
  },

  async createScheduledLeagueBatch(params: {
    seasonType: ZustudyLeagueType;
    seasonNumber: number;
    title: string;
    scheduledAt: string;
    seasonStartAt: string;
    seasonEndAt: string;
    questionIds?: string[];
    existingSeasons?: readonly ZustudyLeagueSeasonRecord[];
    nowMs?: number;
    adminId: string;
    adminEmail: string;
  }): Promise<LeagueScheduledBatchRecord> {
    const bankId: 'weekly_league' | 'biweekly_league' =
      params.seasonType === 'weekly' ? 'weekly_league' : 'biweekly_league';
    const bankQuestions = this.getBankQuestions({ bankId }).filter(
      (q) => q.status !== 'archived' && q.status !== 'draft',
    );

    let chosenIds = params.questionIds ?? [];
    if (chosenIds.length === 0) {
      // Pick 40 unused questions in the bank not already assigned to another scheduled/activated batch
      const usedInBatches = new Set(
        this.getScheduledBatches(bankId)
          .filter((b) => b.status !== 'cancelled')
          .flatMap((b) => b.questionIds),
      );
      const unused = bankQuestions.filter((q) => !usedInBatches.has(q.questionId));
      const sourcePool = unused.length >= 40 ? unused : bankQuestions;
      chosenIds = sourcePool.slice(0, 40).map((q) => q.questionId);
    }

    const validMap = new Map(bankQuestions.map((q) => [q.questionId, q]));
    const resolvedQuestions = chosenIds
      .map((id) => validMap.get(id))
      .filter((q): q is LeagueBankQuestionRecord => Boolean(q));

    if (resolvedQuestions.length !== 40) {
      throw new Error(
        `A scheduled ${params.seasonType} season requires exactly 40 valid bilingual questions in ${getLeagueBankDisplayName(bankId)} (found ${resolvedQuestions.length}).`,
      );
    }

    const startMs = new Date(params.seasonStartAt).getTime();
    const endMs = new Date(params.seasonEndAt).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      throw new Error('Season end date must be after start date.');
    }
    if (params.nowMs !== undefined && endMs <= params.nowMs) {
      throw new Error(
        'Season end date/deadline has already passed. Choose a future end date.',
      );
    }

    const overlap = findOverlappingLeagueSchedule({
      type: params.seasonType,
      startAt: params.seasonStartAt,
      endAt: params.seasonEndAt,
      seasons: params.existingSeasons,
      scheduledBatches: this.getScheduledBatches(bankId),
      nowMs: params.nowMs,
    });
    if (overlap) {
      throw new Error(
        `Schedule overlaps existing ${params.seasonType} ${overlap.conflictKind === 'season' ? 'season' : 'scheduled batch'} "${overlap.conflictTitle}" (ends ${new Date(overlap.conflictEndAt).toLocaleString()}). Choose a start time on or after ${new Date(overlap.conflictEndAt).toLocaleString()}.`,
      );
    }

    const nowIso = new Date(params.nowMs ?? Date.now()).toISOString();
    const batchId = `sched_${bankId}_s${params.seasonNumber}_${Date.now().toString(36)}`;
    const record: LeagueScheduledBatchRecord = {
      id: batchId,
      bankId,
      seasonType: params.seasonType,
      seasonNumber: params.seasonNumber,
      title: params.title.trim(),
      questionIds: resolvedQuestions.map((q) => q.questionId),
      scheduledAt: new Date(params.scheduledAt).toISOString(),
      seasonStartAt: new Date(params.seasonStartAt).toISOString(),
      seasonEndAt: new Date(params.seasonEndAt).toISOString(),
      status: 'scheduled',
      activatedSeasonId: null,
      createdBy: params.adminId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isSupabaseConfigured() && import.meta.env.MODE !== 'test') {
      const client = getSupabaseClient();
      if (client && typeof client.rpc === 'function') {
        const rpc = client.rpc.bind(client) as unknown as (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{
          data: unknown;
          error: { code?: string; message?: string } | null;
        }>;
        const { data, error } = await rpc('admin_schedule_league_batch', {
          p_batch_id: record.id,
          p_season_type: record.seasonType,
          p_season_number: record.seasonNumber,
          p_title: record.title,
          p_scheduled_at: record.scheduledAt,
          p_season_start_at: record.seasonStartAt,
          p_season_end_at: record.seasonEndAt,
          p_question_ids: record.questionIds,
          p_questions: resolvedQuestions.map(serializeLeagueQuestionForRpc),
        });
        if (error) {
          const msg = error.message ?? 'Unable to schedule batch on server.';
          if (
            error.code !== '42883' &&
            error.code !== 'PGRST202' &&
            !/Could not find the function|schema cache/i.test(msg)
          ) {
            throw new Error(msg);
          }
          // Fallback if RPC is not yet in remote schema cache: sync questions and upsert directly
          await syncBankQuestionsBestEffort(resolvedQuestions);
          if (typeof client.from === 'function') {
            await (
              client.from('league_scheduled_batches') as unknown as {
                upsert: (
                  row: Record<string, unknown>,
                  opts: { onConflict: string },
                ) => Promise<{ error?: unknown }>;
              }
            ).upsert(
              {
                id: record.id,
                bank_id: record.bankId,
                season_type: record.seasonType,
                season_number: record.seasonNumber,
                title: record.title,
                question_ids: record.questionIds,
                scheduled_at: record.scheduledAt,
                season_start_at: record.seasonStartAt,
                season_end_at: record.seasonEndAt,
                status: 'scheduled',
                updated_at: nowIso,
              },
              { onConflict: 'id' },
            );
          }
        } else if (data && typeof data === 'object') {
          const remoteRecord = mapRemoteScheduledBatch(
            data as Parameters<typeof mapRemoteScheduledBatch>[0],
          );
          const existingBatches = leagueScheduledBatchesStore.read() ?? [];
          leagueScheduledBatchesStore.write([
            remoteRecord,
            ...existingBatches.filter((b) => b.id !== remoteRecord.id),
          ]);
          return remoteRecord;
        }
      }
    }

    const allQuestions = ensureSeededBankQuestions();
    const chosenSet = new Set(record.questionIds);
    leagueBankQuestionsStore.write(
      allQuestions.map((q) =>
        q.bankId === bankId && chosenSet.has(q.questionId)
          ? {
              ...q,
              scheduledBatchId: batchId,
              scheduledAt: record.scheduledAt,
              updatedAt: nowIso,
            }
          : q,
      ),
    );

    const existingBatches = leagueScheduledBatchesStore.read() ?? [];
    leagueScheduledBatchesStore.write([record, ...existingBatches]);

    await logAdminAction({
      adminId: params.adminId,
      adminEmail: params.adminEmail,
      actionType: 'league_season_manage',
      targetType: 'league_season',
      targetId: batchId,
      details: {
        bankId,
        seasonNumber: record.seasonNumber,
        questionCount: record.questionIds.length,
        scheduledAt: record.scheduledAt,
      },
      reason: `Scheduled 40-question batch for ${record.title}`,
    });

    return record;
  },

  async cancelScheduledBatch(
    paramsOrBatchId:
      | string
      | {
          batchId: string;
          adminId?: string;
          adminEmail?: string;
        },
  ): Promise<void> {
    const batchId =
      typeof paramsOrBatchId === 'string'
        ? paramsOrBatchId.trim()
        : (paramsOrBatchId?.batchId ?? '').trim();
    const adminId =
      typeof paramsOrBatchId === 'string'
        ? 'admin_default'
        : paramsOrBatchId?.adminId || 'admin_default';
    const adminEmail =
      typeof paramsOrBatchId === 'string'
        ? 'admin@zustudy.com'
        : paramsOrBatchId?.adminEmail || 'admin@zustudy.com';

    if (!batchId) {
      throw new Error('Batch ID is required to cancel a scheduled league.');
    }

    const batches = leagueScheduledBatchesStore.read() ?? [];
    const target = batches.find((b) => b.id === batchId);
    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured() && import.meta.env.MODE !== 'test') {
      const client = getSupabaseClient();
      if (client && typeof client.rpc === 'function') {
        const rpc = client.rpc.bind(client) as unknown as (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{
          error: { code?: string; message?: string } | null;
        }>;
        const { error } = await rpc('admin_cancel_league_scheduled_batch', {
          p_batch_id: batchId,
        });
        if (error) {
          const msg = error.message ?? '';
          const isMissingRpc =
            error.code === '42883' ||
            error.code === 'PGRST202' ||
            /Could not find the function|schema cache/i.test(msg);
          if (isMissingRpc) {
            if (typeof client.from === 'function') {
              await (
                client.from('league_scheduled_batches') as unknown as {
                  update: (patch: Record<string, unknown>) => {
                    eq: (
                      col: string,
                      val: string,
                    ) => Promise<{ error?: unknown }>;
                  };
                }
              )
                .update({
                  status: 'cancelled',
                  updated_at: nowIso,
                })
                .eq('id', batchId);
            }
          } else if (!/not found/i.test(msg)) {
            throw new Error(msg || 'Unable to cancel scheduled batch.');
          }
        }
      }
    }

    const allQuestions = ensureSeededBankQuestions();
    if (allQuestions.some((q) => q.scheduledBatchId === batchId)) {
      leagueBankQuestionsStore.write(
        allQuestions.map((q) =>
          q.scheduledBatchId === batchId
            ? {
                ...q,
                scheduledBatchId: null,
                scheduledAt: null,
                status: q.status === 'scheduled' ? 'published' : q.status,
                updatedAt: nowIso,
              }
            : q,
        ),
      );
    }

    if (target) {
      leagueScheduledBatchesStore.write(
        batches.map((b) =>
          b.id === batchId
            ? { ...b, status: 'cancelled' as const, updatedAt: nowIso }
            : b,
        ),
      );
      await logAdminAction({
        adminId,
        adminEmail,
        actionType: 'league_season_manage',
        targetType: 'league_season',
        targetId: batchId,
        details: { status: 'cancelled' },
        reason: `Cancelled scheduled batch ${target.title}`,
      });
    }
  },

  markScheduledBatchCancelled(batchId: string) {
    const batches = leagueScheduledBatchesStore.read() ?? [];
    if (!batches.some((b) => b.id === batchId && b.status === 'scheduled')) {
      return;
    }
    const nowIso = new Date().toISOString();
    leagueScheduledBatchesStore.write(
      batches.map((b) =>
        b.id === batchId
          ? { ...b, status: 'cancelled' as const, updatedAt: nowIso }
          : b,
      ),
    );
  },

  markScheduledBatchActivated(batchId: string, seasonId: string) {
    const batches = leagueScheduledBatchesStore.read() ?? [];
    const target = batches.find((b) => b.id === batchId);
    if (!target) return;
    const nowIso = new Date().toISOString();

    const nextBatches = batches.map((b) =>
      b.id === batchId
        ? {
            ...b,
            status: 'activated' as const,
            activatedSeasonId: seasonId,
            updatedAt: nowIso,
          }
        : b,
    );
    leagueScheduledBatchesStore.write(nextBatches);

    const chosenSet = new Set(target.questionIds);
    const allQuestions = ensureSeededBankQuestions();
    leagueBankQuestionsStore.write(
      allQuestions.map((q) =>
        q.bankId === target.bankId && chosenSet.has(q.questionId)
          ? {
              ...q,
              status: 'published',
              publishedAt: q.publishedAt ?? nowIso,
              updatedAt: nowIso,
            }
          : q,
      ),
    );
  },

  generateSampleJson(bankId: LeagueQuestionBankId): string {
    const prefix =
      bankId === 'knockout_1v1'
        ? 'KO-SM-NEW'
        : bankId === 'weekly_league'
          ? 'WL-NEW'
          : 'BL-NEW';
    const sample = [
      {
        question_id: `${prefix}-001`,
        category: bankId === 'knockout_1v1' ? 'Percentages' : 'Quantitative Aptitude',
        difficulty: 'easy',
        question: {
          en: 'What is 35% of 420?',
          hi: '420 का 35% कितना होता है?',
        },
        options: {
          A: { en: '137', hi: '137' },
          B: { en: '147', hi: '147' },
          C: { en: '157', hi: '157' },
          D: { en: '167', hi: '167' },
        },
        correct_option: 'B',
        explanation: {
          en: '35% of 420 = (35 × 420) ÷ 100 = 147.',
          hi: '420 का 35% = (35 × 420) ÷ 100 = 147।',
        },
        status: 'published',
      },
    ];
    return JSON.stringify(sample, null, 2);
  },

  generateSampleCsv(bankId: LeagueQuestionBankId): string {
    const prefix =
      bankId === 'knockout_1v1'
        ? 'KO-SM-NEW'
        : bankId === 'weekly_league'
          ? 'WL-NEW'
          : 'BL-NEW';
    const category =
      bankId === 'knockout_1v1' ? 'Addition & Subtraction' : 'General Arithmetic';
    const row = [
      `${prefix}-001`,
      category,
      'easy',
      '"Compute quickly: 85 + 35 - 20"',
      '"त्वरित गणना करें: 85 + 35 - 20"',
      '95',
      '95',
      '100',
      '100',
      '105',
      '105',
      '110',
      '110',
      'B',
      '"85 + 35 = 120; 120 - 20 = 100."',
      '"85 + 35 = 120; 120 - 20 = 100।"',
      'published',
      '',
    ];
    return `${LEAGUE_BANK_CSV_HEADERS.join(',')}\n${row.join(',')}`;
  },

  generateSampleXlsxBytes(bankId: LeagueQuestionBankId): Uint8Array {
    const prefix =
      bankId === 'knockout_1v1'
        ? 'KO-SM-NEW'
        : bankId === 'weekly_league'
          ? 'WL-NEW'
          : 'BL-NEW';
    const category =
      bankId === 'knockout_1v1' ? 'Multiplication & Division' : 'Quantitative Aptitude';
    const aoa = [
      [...LEAGUE_BANK_CSV_HEADERS],
      [
        `${prefix}-001`,
        category,
        'easy',
        'Find the value of (16 × 5) ÷ 4',
        '(16 × 5) ÷ 4 का मान ज्ञात कीजिए',
        '18',
        '18',
        '20',
        '20',
        '22',
        '22',
        '24',
        '24',
        'B',
        '16 × 5 = 80; 80 ÷ 4 = 20.',
        '16 × 5 = 80; 80 ÷ 4 = 20।',
        'published',
        '',
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as Uint8Array;
  },

  generateErrorReportCsv(preview: LeagueImportPreview): string {
    const headers = ['row_number', 'question_id', 'error_type', 'message'];
    const escapeCell = (val: unknown) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = preview.errors.map((err) =>
      [err.rowNumber, err.questionId, err.errorType, err.message]
        .map(escapeCell)
        .join(','),
    );
    return `${headers.join(',')}\n${rows.join('\n')}`;
  },

  clearAllForTests() {
    leagueBankQuestionsStore.clear();
    leagueUploadBatchesStore.clear();
    leagueScheduledBatchesStore.clear();
  },
};
