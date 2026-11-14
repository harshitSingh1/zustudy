import { z } from 'zod';
import type { DailySubjectStoryRecord } from '@/types/dailyStory';

export const dailySubjectStoryRecordSchema: z.ZodType<DailySubjectStoryRecord> = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  dateKey: z.string().min(8),
  subjectId: z.string().min(1),
  canonicalSubjectKey: z.string().min(1),
  questionId: z.string().min(1),
  topicId: z.string().min(1),
  topicCode: z.string().min(1),
  selectedOptionId: z.string().nullable(),
  correctOptionId: z.string().nullable(),
  isCorrect: z.boolean().nullable(),
  xpAwarded: z.number().int().min(0),
  assignedAt: z.string().min(1),
  answeredAt: z.string().nullable(),
  quizAttemptId: z.string().nullable(),
  updatedAt: z.string().min(1),
});

export const dailySubjectStoryRecordListSchema: z.ZodType<DailySubjectStoryRecord[]> =
  z.array(dailySubjectStoryRecordSchema);
