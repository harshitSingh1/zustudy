import { z } from 'zod';
import type { QuestionRecord, TaxonomyTopicRecord } from '@/types/domain';

export const mcqQuestionSchema = z.object({
  question_id: z.string().min(1), topic_code: z.string().regex(/^[A-Z]{2}-[A-Z]{2,4}-\d{3}$/),
  question_type: z.literal('single_correct_mcq'), difficulty: z.enum(['easy', 'medium', 'hard']),
  exam_codes: z.array(z.string().min(1)).min(1),
  question_en: z.string().trim().min(8), question_hi: z.string().trim().min(8),
  option_a_en: z.string().trim().min(1), option_a_hi: z.string().trim().min(1),
  option_b_en: z.string().trim().min(1), option_b_hi: z.string().trim().min(1),
  option_c_en: z.string().trim().min(1), option_c_hi: z.string().trim().min(1),
  option_d_en: z.string().trim().min(1), option_d_hi: z.string().trim().min(1),
  correct_option: z.enum(['A', 'B', 'C', 'D']),
  explanation_en: z.string().trim().min(15), explanation_hi: z.string().trim().min(15),
  status: z.enum(['draft', 'pending_review', 'approved', 'published']),
}).strict();

export const mcqTopicFileSchema = z.object({
  schemaVersion: z.literal(1), subject_id: z.string(), subject_name: z.string(),
  topic_id: z.string(), topic_code: z.string(), topic_name: z.string(),
  question_count: z.number().int().nonnegative(), questions: z.array(mcqQuestionSchema),
}).strict();

export type McqQuestion = z.infer<typeof mcqQuestionSchema>;
export type McqTopicFile = z.infer<typeof mcqTopicFileSchema>;

/** Same record shape as the existing authoring/import and practice repositories. */
export function mcqToQuestionRecord(q: McqQuestion, topic: TaxonomyTopicRecord): QuestionRecord {
  if (q.topic_code !== topic.topicCode) throw new Error('MCQ topic code mismatch.');
  const letters = ['a', 'b', 'c', 'd'] as const;
  const timestamp = '2026-11-13T00:00:00.000Z';
  return {
    id: q.question_id, topicCode: topic.topicCode, type: 'single_choice',
    statement: q.question_en, statementHi: q.question_hi, language: 'en',
    options: letters.map((letter) => ({ id: `opt_${letter}`, text: q[`option_${letter}_en`], textHi: q[`option_${letter}_hi`] })),
    answer: { kind: 'single_choice', correctOptionId: `opt_${q.correct_option.toLowerCase()}` },
    explanation: q.explanation_en, explanationHi: q.explanation_hi,
    subjectId: topic.subjectId, topicId: topic.id, subtopicId: null,
    examCodes: q.exam_codes, examCategoryIds: [...(topic.applicableExamIds ?? [])],
    difficulty: q.difficulty, marks: 1, negativeMarks: 0, estimatedSeconds: q.difficulty === 'hard' ? 120 : 60,
    tags: ['mcq-bank', 'bilingual', 'ai-authored'],
    source: { sourceType: 'original', sourceName: 'ZUSTUDY MCQ bank', licenseType: 'original_zustudy',
      isSampleData: false, redistributable: true, licenseNotes: 'Original AI-authored content. Publication does not imply human editorial review.' },
    status: q.status, review: {}, version: 1, versionHistory: [], authorName: 'ZUSTUDY (AI-assisted)',
    createdAt: timestamp, updatedAt: timestamp,
  };
}
