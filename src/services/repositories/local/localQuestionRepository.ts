import {
  APPROVED_TOPIC_CODE_BY_ID,
  isDisallowedImageReasoningText,
} from '@/services/questionBank/approvedCurriculum';
import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';
import { validateQuestionRecord } from '@/services/questionBank/questionValidation';
import { buildOriginalSampleQuestions } from '@/services/questionBank/sampleQuestionBank';
import { RepositoryError } from '@/services/repositories/errors';
import type { QuestionRepository } from '@/services/repositories/interfaces/QuestionRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { QuestionRecord, QuestionStatus } from '@/types/domain';

export function createLocalQuestionRepository(
  questionsStore: VersionedStore<QuestionRecord[]>,
): QuestionRepository {
  function readAll(): QuestionRecord[] {
    const raw = questionsStore.read() ?? [];
    let changed = false;
    const reconciled = raw.map((q) => {
      const inferredTopicCode =
        q.topicCode || APPROVED_TOPIC_CODE_BY_ID[q.topicId];
      const hasImageDependency =
        Boolean(q.mediaUrl?.trim()) ||
        (q.options ?? []).some((opt) => Boolean(opt.mediaUrl?.trim())) ||
        isDisallowedImageReasoningText(q.statement);
      const needsFlag = hasImageDependency && !q.needsAdminImageReview;

      if (
        (inferredTopicCode && q.topicCode !== inferredTopicCode) ||
        needsFlag
      ) {
        changed = true;
        return {
          ...q,
          topicCode: inferredTopicCode ?? q.topicCode,
          needsAdminImageReview: hasImageDependency
            ? true
            : q.needsAdminImageReview,
        };
      }
      return q;
    });
    if (changed) {
      questionsStore.write(reconciled);
    }
    return reconciled;
  }

  return {
    async getAll() {
      return readAll();
    },

    async getById(questionId) {
      const all = readAll();
      return all.find((q) => q.id === questionId) ?? null;
    },

    async saveQuestion(input, taxonomy) {
      const all = readAll();
      const nowIso = new Date().toISOString();
      const existingIdx = input.id
        ? all.findIndex((q) => q.id === input.id)
        : -1;
      const existing = existingIdx >= 0 ? all[existingIdx] : undefined;

      const requestedStatus: QuestionStatus =
        input.status ?? existing?.status ?? 'draft';
      const nextVersion = existing ? existing.version + 1 : 1;

      const matchedTopic = taxonomy?.topics.find(
        (t) =>
          t.id === input.topicId ||
          (input.topicCode &&
            t.topicCode.toUpperCase() === input.topicCode.trim().toUpperCase()),
      );

      const resolvedTopicCode =
        input.topicCode?.trim().toUpperCase() ||
        matchedTopic?.topicCode ||
        existing?.topicCode ||
        APPROVED_TOPIC_CODE_BY_ID[input.topicId];

      const hasMediaFlag =
        Boolean(input.mediaUrl?.trim()) ||
        (input.options ?? []).some((o) => Boolean(o.mediaUrl?.trim())) ||
        isDisallowedImageReasoningText(input.statement);

      const candidate: QuestionRecord = {
        id:
          existing?.id ??
          input.id ??
          `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        type: input.type,
        statement: input.statement.trim(),
        statementHi: input.statementHi?.trim() || existing?.statementHi,
        language: input.language,
        options: input.options ?? [],
        answer: input.answer,
        explanation: input.explanation.trim(),
        explanationHi: input.explanationHi?.trim() || existing?.explanationHi,
        solutionSteps: input.solutionSteps?.trim() || undefined,
        solutionStepsHi:
          input.solutionStepsHi?.trim() || existing?.solutionStepsHi,
        latexExpression: input.latexExpression?.trim() || undefined,
        mediaUrl: input.mediaUrl?.trim() || undefined,
        mediaAlt: input.mediaAlt?.trim() || undefined,
        needsAdminImageReview:
          input.needsAdminImageReview ?? (hasMediaFlag ? true : undefined),
        subjectId: input.subjectId,
        topicId: matchedTopic?.id ?? input.topicId,
        topicCode: resolvedTopicCode,
        subtopicId: input.subtopicId ?? null,
        examCategoryIds: input.examCategoryIds ?? [],
        examCodes: input.examCodes ?? existing?.examCodes,
        examName: input.examName?.trim() || undefined,
        examYear: input.examYear ?? null,
        difficulty: input.difficulty,
        marks: input.marks,
        negativeMarks: input.negativeMarks,
        estimatedSeconds: input.estimatedSeconds,
        tags: input.tags ?? [],
        source: {
          sourceType: input.source?.sourceType ?? existing?.source.sourceType ?? 'original',
          sourceName:
            input.source?.sourceName?.trim() ||
            existing?.source.sourceName ||
            'ZUSTUDY Admin Studio',
          sourceUrl:
            input.source?.sourceUrl?.trim() || existing?.source.sourceUrl,
          licenseType:
            input.source?.licenseType ??
            existing?.source.licenseType ??
            'original_zustudy',
          licenseNotes:
            input.source?.licenseNotes?.trim() ||
            existing?.source.licenseNotes,
          isSampleData:
            input.source?.isSampleData ??
            existing?.source.isSampleData ??
            false,
          redistributable:
            input.source?.redistributable ??
            existing?.source.redistributable ??
            true,
          importBatchId:
            input.source?.importBatchId ?? existing?.source.importBatchId,
        },
        review: {
          ...existing?.review,
          reviewerNotes:
            input.reviewerNotes?.trim() ?? existing?.review.reviewerNotes,
          submittedAt:
            requestedStatus === 'pending_review'
              ? nowIso
              : existing?.review.submittedAt,
          publishedAt:
            requestedStatus === 'published'
              ? nowIso
              : existing?.review.publishedAt,
        },
        status: requestedStatus,
        version: nextVersion,
        versionHistory: [
          ...(existing?.versionHistory ?? []),
          {
            version: nextVersion,
            timestamp: nowIso,
            actor: input.authorName?.trim() || 'ZUSTUDY Admin',
            summary: existing
              ? `Updated question content (${requestedStatus}).`
              : `Created question (${requestedStatus}).`,
            status: requestedStatus,
            previousStatement: existing?.statement,
          },
        ],
        authorName:
          input.authorName?.trim() || existing?.authorName || 'ZUSTUDY Admin',
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };

      const validation = validateQuestionRecord(candidate, taxonomy);
      if (!validation.isValid) {
        throw new RepositoryError(
          'validation',
          validation.errors[0] || 'Question validation failed.',
        );
      }

      if (requestedStatus === 'published' && !validation.canPublish) {
        throw new RepositoryError(
          'validation',
          'Question cannot be published while required fields or taxonomy references are invalid.',
        );
      }

      const nextList = [...all];
      if (existingIdx >= 0) {
        nextList[existingIdx] = candidate;
      } else {
        nextList.unshift(candidate);
      }
      questionsStore.write(nextList);
      return candidate;
    },

    async replaceAll(questions) {
      questionsStore.write(questions);
      return questions;
    },

    async duplicateQuestion(questionId) {
      const all = readAll();
      const source = all.find((q) => q.id === questionId);
      if (!source) {
        throw new RepositoryError('not_found', 'Question to duplicate was not found.');
      }
      const nowIso = new Date().toISOString();
      const copy: QuestionRecord = {
        ...source,
        id: `q_copy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        statement: `${source.statement} (Copy)`,
        status: 'draft',
        version: 1,
        review: {},
        versionHistory: [
          {
            version: 1,
            timestamp: nowIso,
            actor: 'ZUSTUDY Admin',
            summary: `Duplicated from question ${source.id}.`,
            status: 'draft',
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const next = [copy, ...all];
      questionsStore.write(next);
      return copy;
    },

    async transitionStatus({
      questionId,
      nextStatus,
      actor = 'ZUSTUDY Reviewer',
      reviewerNotes,
      rejectionReason,
      taxonomy,
    }) {
      const all = readAll();
      const idx = all.findIndex((q) => q.id === questionId);
      if (idx === -1) {
        throw new RepositoryError('not_found', 'Question not found.');
      }
      const existing = all[idx];
      const validation = validateQuestionRecord(existing, taxonomy);

      if (nextStatus === 'published' && !validation.canPublish) {
        throw new RepositoryError(
          'validation',
          validation.errors[0] ||
            'Question cannot be published until all validation errors are resolved.',
        );
      }

      if (
        nextStatus === 'rejected' &&
        (!rejectionReason || !rejectionReason.trim())
      ) {
        throw new RepositoryError(
          'validation',
          'A rejection reason is required when rejecting a question.',
        );
      }

      const nowIso = new Date().toISOString();
      const nextVersion = existing.version + 1;
      const updated: QuestionRecord = {
        ...existing,
        status: nextStatus,
        version: nextVersion,
        review: {
          ...existing.review,
          submittedAt:
            nextStatus === 'pending_review'
              ? nowIso
              : existing.review.submittedAt,
          submittedBy:
            nextStatus === 'pending_review'
              ? actor
              : existing.review.submittedBy,
          reviewedAt: ['approved', 'published', 'rejected'].includes(nextStatus)
            ? nowIso
            : existing.review.reviewedAt,
          reviewedBy: ['approved', 'published', 'rejected'].includes(nextStatus)
            ? actor
            : existing.review.reviewedBy,
          reviewerNotes:
            reviewerNotes !== undefined
              ? reviewerNotes.trim()
              : existing.review.reviewerNotes,
          rejectionReason:
            nextStatus === 'rejected'
              ? rejectionReason?.trim()
              : nextStatus === 'draft'
                ? existing.review.rejectionReason
                : undefined,
          approvedAt:
            nextStatus === 'approved' || nextStatus === 'published'
              ? nowIso
              : existing.review.approvedAt,
          publishedAt:
            nextStatus === 'published'
              ? nowIso
              : existing.review.publishedAt,
        },
        versionHistory: [
          ...existing.versionHistory,
          {
            version: nextVersion,
            timestamp: nowIso,
            actor,
            summary:
              nextStatus === 'rejected'
                ? `Rejected: ${rejectionReason?.trim()}`
                : `Status changed from ${existing.status} to ${nextStatus}.`,
            status: nextStatus,
          },
        ],
        updatedAt: nowIso,
      };

      const nextList = [...all];
      nextList[idx] = updated;
      questionsStore.write(nextList);
      return updated;
    },

    async bulkTransitionStatus({
      questionIds,
      nextStatus,
      actor = 'ZUSTUDY Admin',
      reviewerNotes,
      taxonomy,
    }) {
      const idSet = new Set(questionIds);
      const all = readAll();
      const nowIso = new Date().toISOString();

      const nextList = all.map((q) => {
        if (!idSet.has(q.id)) return q;
        if (nextStatus === 'published') {
          const val = validateQuestionRecord(q, taxonomy);
          if (!val.canPublish) return q;
        }
        const nextVersion = q.version + 1;
        return {
          ...q,
          status: nextStatus,
          version: nextVersion,
          review: {
            ...q.review,
            reviewerNotes: reviewerNotes ?? q.review.reviewerNotes,
            publishedAt:
              nextStatus === 'published' ? nowIso : q.review.publishedAt,
          },
          versionHistory: [
            ...q.versionHistory,
            {
              version: nextVersion,
              timestamp: nowIso,
              actor,
              summary: `Bulk status update to ${nextStatus}.`,
              status: nextStatus,
            },
          ],
          updatedAt: nowIso,
        };
      });

      questionsStore.write(nextList);
      return nextList;
    },

    async deleteQuestion(questionId) {
      const next = readAll().filter((q) => q.id !== questionId);
      questionsStore.write(next);
    },

    async seedSampleQuestions(params) {
      const initialStatus = params?.initialStatus ?? 'published';
      const existing = readAll();
      const existingIds = new Set(existing.map((q) => q.id));
      const samples = buildOriginalSampleQuestions(initialStatus);

      const newSamples: QuestionRecord[] = [];
      let skippedCount = 0;

      for (const s of samples) {
        if (existingIds.has(s.id)) {
          skippedCount += 1;
        } else {
          newSamples.push(s);
        }
      }

      const combined = [...newSamples, ...existing];
      questionsStore.write(combined);

      return {
        addedCount: newSamples.length,
        skippedCount,
        questions: combined,
      };
    },

    async publishAllSampleQuestions(taxonomy) {
      const all = readAll();
      const nowIso = new Date().toISOString();
      const next = all.map((q) => {
        if (!q.source.isSampleData || q.status === 'published') return q;
        const val = validateQuestionRecord(q, taxonomy);
        if (!val.canPublish) return q;
        const nextVersion = q.version + 1;
        return {
          ...q,
          status: 'published' as const,
          version: nextVersion,
          review: {
            ...q.review,
            approvedAt: nowIso,
            publishedAt: nowIso,
          },
          versionHistory: [
            ...q.versionHistory,
            {
              version: nextVersion,
              timestamp: nowIso,
              actor: 'ZUSTUDY Admin',
              summary: 'Approved and published sample question.',
              status: 'published' as const,
            },
          ],
          updatedAt: nowIso,
        };
      });
      questionsStore.write(next);
      return next;
    },

    async getPublishedForPractice(taxonomy, filters) {
      const all = readAll();
      return getPublishedQuestionsForPractice(all, taxonomy, filters);
    },

    async clearAll() {
      questionsStore.write([]);
    },
  };
}
