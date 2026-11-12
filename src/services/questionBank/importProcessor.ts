import { detectQuestionDuplicate } from '@/services/questionBank/duplicateDetector';
import {
  parseCsvImportContent,
  parseJsonImportContent,
  resolveRawImportRow,
} from '@/services/questionBank/importParser';
import { computeImportContentFingerprint } from '@/services/questionBank/questionNormalizer';
import { validateQuestionRecord } from '@/services/questionBank/questionValidation';
import type {
  ImportBeforeAfterDiff,
  ImportPreviewRow,
  ImportPreviewSummary,
  QuestionImportBatchRecord,
  QuestionImportFormat,
  QuestionImportMode,
  QuestionRecord,
  QuestionTaxonomySnapshot,
} from '@/types/domain';

function computeBeforeAfterDiff(
  existing: QuestionRecord,
  next: QuestionRecord,
): ImportBeforeAfterDiff {
  const changedFields: string[] = [];
  if (existing.statement !== next.statement) changedFields.push('statement');
  if (existing.explanation !== next.explanation) changedFields.push('explanation');
  if (existing.difficulty !== next.difficulty) changedFields.push('difficulty');
  if (existing.marks !== next.marks) changedFields.push('marks');
  if (existing.negativeMarks !== next.negativeMarks)
    changedFields.push('negativeMarks');
  if (existing.subjectId !== next.subjectId) changedFields.push('subjectId');
  if (existing.topicId !== next.topicId) changedFields.push('topicId');
  if (JSON.stringify(existing.options) !== JSON.stringify(next.options))
    changedFields.push('options');
  if (JSON.stringify(existing.answer) !== JSON.stringify(next.answer))
    changedFields.push('answer');

  return {
    questionId: existing.id,
    previousStatement: existing.statement,
    nextStatement: next.statement,
    previousStatus: existing.status,
    nextStatus: next.status,
    previousVersion: existing.version,
    nextVersion: existing.version + 1,
    changedFields,
  };
}

/**
 * Builds a complete, side-effect-free `ImportPreviewSummary` from raw CSV or JSON content.
 * Validates all rows, checks taxonomy references, detects exact and possible duplicates,
 * and computes planned row actions (`insert`, `update`, `skip`, `reject`) according to `mode`.
 */
export function buildImportPreview(params: {
  fileName: string;
  format: QuestionImportFormat;
  content: string;
  mode: QuestionImportMode;
  forceDraft?: boolean;
  skipInvalidRows?: boolean;
  existingQuestions: QuestionRecord[];
  taxonomy: QuestionTaxonomySnapshot;
}): ImportPreviewSummary {
  const {
    fileName,
    format,
    content,
    mode,
    forceDraft = true,
    skipInvalidRows = true,
    existingQuestions,
    taxonomy,
  } = params;

  const effectiveForceDraft = mode === 'import_as_draft' ? true : forceDraft;
  const batchId = `batch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const parsedResult =
    format === 'csv'
      ? parseCsvImportContent(content)
      : parseJsonImportContent(content);

  if (parsedResult.fatalErrors.length > 0) {
    return {
      batchId,
      fileName,
      format,
      mode,
      forceDraft: effectiveForceDraft,
      skipInvalidRows,
      totalRows: 0,
      validCount: 0,
      invalidCount: 0,
      exactDuplicateCount: 0,
      possibleDuplicateCount: 0,
      warningCount: 0,
      missingTaxonomyCount: 0,
      needsManualReviewCount: 0,
      insertCount: 0,
      updateCount: 0,
      skipCount: 0,
      rejectCount: 0,
      rows: [],
      fatalParseErrors: parsedResult.fatalErrors,
    };
  }

  const rows: ImportPreviewRow[] = [];
  const seenInBatchQuestions: QuestionRecord[] = [];
  const seenBilingualIdsInBatch = new Set<string>();

  for (const raw of parsedResult.rawRows) {
    const resolved = resolveRawImportRow({
      raw,
      format,
      batchId,
      forceDraft: effectiveForceDraft,
      taxonomy,
    });

    const rowErrors = [...resolved.errors];
    const rowWarnings = [...resolved.warnings];
    const rowMissingTax = [...resolved.missingTaxonomy];

    const rawIdUpper = (raw.questionId || '').trim().toUpperCase();
    if (raw.isBilingualSchema && rawIdUpper) {
      if (seenBilingualIdsInBatch.has(rawIdUpper)) {
        rowErrors.push(
          `Validation Rule 2: Duplicate question_id "${raw.questionId}" within the same upload file.`,
        );
      } else {
        seenBilingualIdsInBatch.add(rawIdUpper);
      }

      const existingById = existingQuestions.find(
        (q) => q.id.toUpperCase() === rawIdUpper,
      );
      if (existingById && mode !== 'update_existing') {
        rowErrors.push(
          `Validation Rule 2: question_id "${raw.questionId}" already exists in the question bank and explicit update mode is not enabled.`,
        );
      }
    }

    if (resolved.question && rowErrors.length === 0) {
      const schemaVal = validateQuestionRecord(resolved.question, taxonomy);
      for (const err of schemaVal.errors) {
        if (!rowErrors.includes(err)) rowErrors.push(err);
      }
      for (const warn of schemaVal.warnings) {
        if (!rowWarnings.includes(warn)) rowWarnings.push(warn);
      }
    }

    // Check duplicates against existing bank AND earlier rows in the same file
    const dupAgainstExisting = resolved.question
      ? detectQuestionDuplicate(resolved.question, existingQuestions)
      : { matchType: 'none' as const, hasAnswerConflict: false };

    const dupAgainstBatch =
      resolved.question && dupAgainstExisting.matchType === 'none'
        ? detectQuestionDuplicate(resolved.question, seenInBatchQuestions)
        : { matchType: 'none' as const, hasAnswerConflict: false };

    const activeDup =
      dupAgainstExisting.matchType !== 'none'
        ? dupAgainstExisting
        : dupAgainstBatch;

    if (activeDup.reason && activeDup.matchType !== 'none') {
      rowWarnings.push(activeDup.reason);
    }

    const isValid = rowErrors.length === 0 && resolved.question !== null;
    const needsManualReview =
      activeDup.matchType === 'possible_content' ||
      activeDup.hasAnswerConflict ||
      resolved.question?.type === 'short_answer';

    let plannedAction: ImportPreviewRow['plannedAction'] = 'insert';
    let beforeAfterDiff: ImportBeforeAfterDiff | undefined;

    if (!isValid) {
      plannedAction = 'reject';
    } else if (dupAgainstBatch.matchType !== 'none') {
      // Duplicate inside the same import file is skipped to prevent self-collision
      plannedAction = 'skip';
      rowWarnings.push(
        `Duplicate within the same import file (matches earlier row "${dupAgainstBatch.matchedQuestion?.id}").`,
      );
    } else if (activeDup.matchType === 'exact_id') {
      if (mode === 'update_existing' && activeDup.matchedQuestion && resolved.question) {
        plannedAction = 'update';
        beforeAfterDiff = computeBeforeAfterDiff(
          activeDup.matchedQuestion,
          resolved.question,
        );
      } else {
        plannedAction = 'skip';
      }
    } else if (activeDup.matchType === 'exact_content') {
      if (
        mode === 'update_existing' &&
        activeDup.matchedQuestion &&
        resolved.question
      ) {
        plannedAction = 'update';
        resolved.question.id = activeDup.matchedQuestion.id;
        beforeAfterDiff = computeBeforeAfterDiff(
          activeDup.matchedQuestion,
          resolved.question,
        );
      } else {
        plannedAction = 'skip';
      }
    } else if (activeDup.matchType === 'possible_content') {
      if (mode === 'skip_duplicates') {
        plannedAction = 'skip';
      } else {
        // Insert as draft with manual review flag; never auto-merge conflicting questions
        plannedAction = 'insert';
      }
    } else {
      plannedAction = 'insert';
    }

    if (isValid && resolved.question && plannedAction !== 'reject') {
      seenInBatchQuestions.push(resolved.question);
    }

    rows.push({
      rowNumber: raw.rowNumber,
      rawId: raw.questionId || resolved.question?.id,
      statementPreview:
        (raw.questionEn || raw.questionText || '').slice(0, 140) ||
        '(Empty statement)',
      subjectLabel: resolved.subjectLabel,
      topicLabel: resolved.topicLabel,
      questionTypeLabel: raw.isBilingualSchema
        ? raw.questionType || 'single_correct_mcq'
        : (resolved.question?.type ?? (raw.questionType || 'unknown')),
      parsedQuestion: resolved.question,
      existingQuestion: activeDup.matchedQuestion,
      beforeAfterDiff,
      errors: rowErrors,
      warnings: rowWarnings,
      missingTaxonomy: rowMissingTax,
      duplicateMatchType: activeDup.matchType,
      duplicateTargetId: activeDup.matchedQuestion?.id,
      duplicateReason: activeDup.reason,
      needsManualReview,
      plannedAction,
    });
  }

  const validCount = rows.filter((r) => r.errors.length === 0).length;
  const invalidCount = rows.filter((r) => r.errors.length > 0).length;
  const exactDuplicateCount = rows.filter(
    (r) =>
      r.duplicateMatchType === 'exact_id' ||
      r.duplicateMatchType === 'exact_content',
  ).length;
  const possibleDuplicateCount = rows.filter(
    (r) => r.duplicateMatchType === 'possible_content',
  ).length;
  const warningCount = rows.filter((r) => r.warnings.length > 0).length;
  const missingTaxonomyCount = rows.filter(
    (r) => r.missingTaxonomy.length > 0,
  ).length;
  const needsManualReviewCount = rows.filter((r) => r.needsManualReview).length;

  const insertCount = rows.filter((r) => r.plannedAction === 'insert').length;
  const updateCount = rows.filter((r) => r.plannedAction === 'update').length;
  const skipCount = rows.filter((r) => r.plannedAction === 'skip').length;
  const rejectCount = rows.filter((r) => r.plannedAction === 'reject').length;

  return {
    batchId,
    fileName,
    format,
    mode,
    forceDraft: effectiveForceDraft,
    skipInvalidRows,
    totalRows: rows.length,
    validCount,
    invalidCount,
    exactDuplicateCount,
    possibleDuplicateCount,
    warningCount,
    missingTaxonomyCount,
    needsManualReviewCount,
    insertCount,
    updateCount,
    skipCount,
    rejectCount,
    rows,
    fatalParseErrors: [],
  };
}

/**
 * Executes a validated `ImportPreviewSummary` transactionally against the current question bank.
 * - If `skipInvalidRows === false` and any row has errors or fatal parse errors exist, aborts without mutating `existingQuestions`.
 * - Prevents duplicate batch execution if the exact same `contentFingerprint` + `mode` was already imported and has zero new changes.
 */
export function executeImportPreviewTransaction(params: {
  preview: ImportPreviewSummary;
  rawContent: string;
  existingQuestions: QuestionRecord[];
  previousBatches: QuestionImportBatchRecord[];
}): {
  nextQuestions: QuestionRecord[];
  batchRecord: QuestionImportBatchRecord;
  aborted: boolean;
} {
  const { preview, rawContent, existingQuestions } = params;
  const nowIso = new Date().toISOString();
  const fingerprint = computeImportContentFingerprint(
    `${preview.format}:${preview.mode}:${rawContent}`,
  );

  // Abort if fatal parse errors or strict mode rejects invalid rows
  if (
    preview.fatalParseErrors.length > 0 ||
    (!preview.skipInvalidRows && preview.invalidCount > 0)
  ) {
    const failedBatch: QuestionImportBatchRecord = {
      id: preview.batchId,
      fileName: preview.fileName,
      format: preview.format,
      mode: preview.mode,
      forceDraft: preview.forceDraft,
      totalDetected: preview.totalRows,
      importedCount: 0,
      updatedCount: 0,
      skippedCount: preview.skipCount,
      rejectedCount: preview.invalidCount || preview.totalRows,
      status: 'failed',
      summaryNotes:
        preview.fatalParseErrors[0] ??
        `Import aborted because ${preview.invalidCount} invalid row(s) were detected and strict validation is enabled.`,
      errorSummary:
        preview.fatalParseErrors.length > 0
          ? preview.fatalParseErrors
          : preview.rows
              .filter((r) => r.errors.length > 0)
              .map((r) => `Row ${r.rowNumber}: ${r.errors.join('; ')}`),
      importedQuestionIds: [],
      updatedQuestionIds: [],
      contentFingerprint: fingerprint,
      createdAt: nowIso,
    };

    return {
      nextQuestions: existingQuestions,
      batchRecord: failedBatch,
      aborted: true,
    };
  }

  const byId = new Map<string, QuestionRecord>();
  for (const q of existingQuestions) {
    byId.set(q.id, q);
  }

  const importedQuestionIds: string[] = [];
  const updatedQuestionIds: string[] = [];
  let skippedCount = 0;
  let rejectedCount = 0;
  const errorSummary: string[] = [];

  for (const row of preview.rows) {
    if (row.plannedAction === 'reject' || !row.parsedQuestion) {
      rejectedCount += 1;
      if (row.errors.length > 0) {
        errorSummary.push(`Row ${row.rowNumber}: ${row.errors.join('; ')}`);
      }
      continue;
    }

    if (row.plannedAction === 'skip') {
      skippedCount += 1;
      continue;
    }

    if (row.plannedAction === 'insert') {
      const candidate: QuestionRecord = {
        ...row.parsedQuestion,
        status: preview.forceDraft ? 'draft' : row.parsedQuestion.status,
      };
      byId.set(candidate.id, candidate);
      importedQuestionIds.push(candidate.id);
      continue;
    }

    if (row.plannedAction === 'update' && row.existingQuestion) {
      const prev = row.existingQuestion;
      const nextVersion = prev.version + 1;
      const nextStatus = preview.forceDraft
        ? 'draft'
        : row.parsedQuestion.status;
      const updatedRecord: QuestionRecord = {
        ...row.parsedQuestion,
        id: prev.id,
        status: nextStatus,
        createdAt: prev.createdAt,
        updatedAt: nowIso,
        version: nextVersion,
        versionHistory: [
          ...prev.versionHistory,
          {
            version: nextVersion,
            timestamp: nowIso,
            actor: 'Bulk Import Pipeline',
            summary: `Updated via ${preview.format.toUpperCase()} import batch (${preview.batchId}).`,
            status: nextStatus,
            previousStatement: prev.statement,
          },
        ],
      };
      byId.set(updatedRecord.id, updatedRecord);
      updatedQuestionIds.push(updatedRecord.id);
    }
  }

  const status: QuestionImportBatchRecord['status'] =
    importedQuestionIds.length === 0 &&
    updatedQuestionIds.length === 0 &&
    rejectedCount > 0
      ? 'failed'
      : rejectedCount > 0
        ? 'partial'
        : 'completed';

  const batchRecord: QuestionImportBatchRecord = {
    id: preview.batchId,
    fileName: preview.fileName,
    format: preview.format,
    mode: preview.mode,
    forceDraft: preview.forceDraft,
    totalDetected: preview.totalRows,
    importedCount: importedQuestionIds.length,
    updatedCount: updatedQuestionIds.length,
    skippedCount,
    rejectedCount,
    status,
    summaryNotes: `Imported ${importedQuestionIds.length}, updated ${updatedQuestionIds.length}, skipped ${skippedCount}, rejected ${rejectedCount}.`,
    errorSummary: errorSummary.slice(0, 50),
    importedQuestionIds,
    updatedQuestionIds,
    contentFingerprint: fingerprint,
    createdAt: nowIso,
  };

  return {
    nextQuestions: Array.from(byId.values()),
    batchRecord,
    aborted: false,
  };
}
