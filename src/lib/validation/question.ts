import { z } from 'zod';
import {
  subjectCategorySchema,
  subjectColorSchema,
} from '@/lib/validation/subjects';
import type {
  TaxonomySubjectRecord,
  TaxonomyTopicRecord,
} from '@/types/questionTaxonomy';

export const competitiveExamCategorySchema = z.enum([
  'ssc',
  'banking',
  'railway',
  'state_govt',
  'police',
  'defence',
  'teaching',
  'civil_services',
  'other',
]);

export const questionTypeSchema = z.enum([
  'single_choice',
  'multiple_select',
  'true_false',
  'numerical',
  'fill_blank',
  'short_answer',
]);

export const questionDifficultySchema = z.enum(['easy', 'medium', 'hard']);

export const questionStatusSchema = z.enum([
  'draft',
  'pending_review',
  'approved',
  'published',
  'rejected',
  'archived',
]);

export const questionLanguageSchema = z.enum(['en', 'hi']);

export const questionLicenseTypeSchema = z.enum([
  'original_zustudy',
  'public_domain',
  'cc_by',
  'cc_by_sa',
  'licensed_partner',
  'internal_sample',
]);

export const questionSourceTypeSchema = z.enum([
  'original',
  'sample',
  'csv_import',
  'json_import',
  'partner_feed',
]);

export const taxonomySubjectRecordSchema = z.object({
  id: z.string().min(1),
  subjectCode: z.string().max(16).optional(),
  slug: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  nameHi: z.string().trim().max(100).optional(),
  category: subjectCategorySchema,
  colorKey: subjectColorSchema,
  iconKey: z.string().min(1),
  description: z.string().max(300).optional(),
  mappedStudentSubjectKeys: z.array(z.string()),
  displayOrder: z.number().int().min(0),
  isActive: z.boolean(),
  isArchived: z.boolean(),
  createdAt: z.string().min(10),
  updatedAt: z.string().min(10),
});

export const taxonomyTopicRecordSchema = z.object({
  id: z.string().min(1),
  topicCode: z.string().min(1).max(60),
  subjectId: z.string().min(1),
  parentTopicId: z.string().min(1).nullable(),
  chapterName: z.string().max(160).optional(),
  chapterNameHi: z.string().max(160).optional(),
  slug: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  nameHi: z.string().trim().max(120).optional(),
  description: z.string().max(300).optional(),
  applicableExamIds: z.array(z.string()).optional(),
  applicableExamStreams: z.array(z.string()).optional(),
  difficulty: questionDifficultySchema.optional(),
  learningContent: z.unknown().optional(),
  displayOrder: z.number().int().min(0),
  isActive: z.boolean(),
  isArchived: z.boolean(),
  createdAt: z.string().min(10),
  updatedAt: z.string().min(10),
});

export const taxonomyExamRecordSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  nameHi: z.string().trim().max(120).optional(),
  category: competitiveExamCategorySchema,
  description: z.string().max(300).optional(),
  subjectIds: z.array(z.string()),
  displayOrder: z.number().int().min(0),
  isActive: z.boolean(),
  isArchived: z.boolean(),
  createdAt: z.string().min(10),
  updatedAt: z.string().min(10),
});

export const taxonomySubjectListSchema = z.array(
  taxonomySubjectRecordSchema,
) as unknown as z.ZodType<TaxonomySubjectRecord[]>;
export const taxonomyTopicListSchema = z.array(
  taxonomyTopicRecordSchema,
) as unknown as z.ZodType<TaxonomyTopicRecord[]>;
export const taxonomyExamListSchema = z.array(taxonomyExamRecordSchema);

export const questionOptionSchema = z.object({
  id: z.string().trim().min(1),
  text: z.string().trim().min(1).max(1000),
  textHi: z.string().trim().max(1000).optional(),
  explanation: z.string().max(1000).optional(),
  explanationHi: z.string().max(1000).optional(),
  mediaUrl: z.string().max(500).optional(),
});

export const structuredQuestionAnswerSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('single_choice'),
    correctOptionId: z.string().trim().min(1),
  }),
  z.object({
    kind: z.literal('multiple_select'),
    correctOptionIds: z.array(z.string().trim().min(1)).min(1),
  }),
  z.object({
    kind: z.literal('true_false'),
    correctBoolean: z.boolean(),
  }),
  z.object({
    kind: z.literal('numerical'),
    value: z.number().finite(),
    tolerance: z.number().min(0).finite().optional(),
    unit: z.string().max(40).optional(),
  }),
  z.object({
    kind: z.literal('fill_blank'),
    acceptedAnswers: z.array(z.string().trim().min(1)).min(1),
    caseSensitive: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('short_answer'),
    expectedAnswerGuide: z.string().trim().min(2).max(2500),
    keyPoints: z.array(z.string().trim().min(1)).optional(),
    requiresManualReview: z.boolean(),
  }),
]);

export const questionSourceMetadataSchema = z.object({
  sourceType: questionSourceTypeSchema,
  sourceName: z.string().trim().min(1).max(160),
  sourceUrl: z.string().max(500).optional(),
  licenseType: questionLicenseTypeSchema,
  licenseNotes: z.string().max(500).optional(),
  isSampleData: z.boolean(),
  redistributable: z.boolean(),
  importBatchId: z.string().optional(),
});

export const questionReviewMetadataSchema = z.object({
  submittedAt: z.string().optional(),
  submittedBy: z.string().optional(),
  reviewedAt: z.string().optional(),
  reviewedBy: z.string().optional(),
  reviewerNotes: z.string().max(1000).optional(),
  rejectionReason: z.string().max(1000).optional(),
  approvedAt: z.string().optional(),
  publishedAt: z.string().optional(),
});

export const questionVersionEntrySchema = z.object({
  version: z.number().int().min(1),
  timestamp: z.string().min(10),
  actor: z.string().min(1),
  summary: z.string().min(1).max(400),
  status: questionStatusSchema,
  previousStatement: z.string().optional(),
});

export const questionRecordSchema = z
  .object({
    id: z.string().trim().min(1),
    type: questionTypeSchema,
    statement: z.string().trim().min(5).max(5000),
    statementHi: z.string().trim().max(5000).optional(),
    language: questionLanguageSchema,
    options: z.array(questionOptionSchema),
    answer: structuredQuestionAnswerSchema,
    explanation: z.string().trim().min(3).max(5000),
    explanationHi: z.string().trim().max(5000).optional(),
    solutionSteps: z.string().max(4000).optional(),
    solutionStepsHi: z.string().max(4000).optional(),
    latexExpression: z.string().max(1000).optional(),
    mediaUrl: z.string().max(500).optional(),
    mediaAlt: z.string().max(250).optional(),
    needsAdminImageReview: z.boolean().optional(),
    subjectId: z.string().trim().min(1),
    topicId: z.string().trim().min(1),
    topicCode: z.string().max(60).optional(),
    subtopicId: z.string().min(1).nullable().optional(),
    examCategoryIds: z.array(z.string().min(1)),
    examCodes: z.array(z.string().min(1)).optional(),
    examName: z.string().max(120).optional(),
    examYear: z.number().int().min(1980).max(2040).nullable().optional(),
    difficulty: questionDifficultySchema,
    marks: z.number().positive().max(100),
    negativeMarks: z.number().min(0).max(100),
    estimatedSeconds: z.number().int().min(5).max(3600),
    tags: z.array(z.string().trim().min(1).max(60)),
    source: questionSourceMetadataSchema,
    review: questionReviewMetadataSchema,
    status: questionStatusSchema,
    version: z.number().int().min(1),
    versionHistory: z.array(questionVersionEntrySchema),
    authorName: z.string().trim().min(1).max(120),
    createdAt: z.string().min(10),
    updatedAt: z.string().min(10),
  })
  .superRefine((q, ctx) => {
    if (q.type !== q.answer.kind) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['answer'],
        message: 'questionBank.validation.answerKindMismatch',
      });
      return;
    }

    const optionIdSet = new Set<string>();
    for (const opt of q.options) {
      if (optionIdSet.has(opt.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options'],
          message: 'questionBank.validation.duplicateOptionId',
        });
      }
      optionIdSet.add(opt.id);
    }

    if (q.type === 'single_choice') {
      if (q.options.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options'],
          message: 'questionBank.validation.minOptionsRequired',
        });
      }
      if (
        q.answer.kind === 'single_choice' &&
        !optionIdSet.has(q.answer.correctOptionId)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['answer'],
          message: 'questionBank.validation.invalidCorrectOptionId',
        });
      }
    }

    if (q.type === 'multiple_select') {
      if (q.options.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options'],
          message: 'questionBank.validation.minOptionsRequired',
        });
      }
      if (q.answer.kind === 'multiple_select') {
        const uniqueIds = new Set(q.answer.correctOptionIds);
        if (uniqueIds.size === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['answer'],
            message: 'questionBank.validation.minCorrectOptionsRequired',
          });
        }
        for (const id of uniqueIds) {
          if (!optionIdSet.has(id)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['answer'],
              message: 'questionBank.validation.invalidCorrectOptionId',
            });
          }
        }
      }
    }

    if (q.negativeMarks > q.marks) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['negativeMarks'],
        message: 'questionBank.validation.negativeMarksExceedMarks',
      });
    }
  });

export const questionRecordListSchema = z.array(questionRecordSchema);
