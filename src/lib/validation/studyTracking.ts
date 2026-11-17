import { z } from 'zod';
import { localDatePattern } from '@/lib/validation/timetable';

export const subjectTargetSourceSchema = z.enum([
  'provisional',
  'planner',
  'manual_override',
]);

export const studyActivitySourceSchema = z.enum([
  'focus_mode',
  'subject_engagement',
  'practice',
  'revision',
  'manual_plan_completion',
  'manual_log',
]);

export const studyActivityRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  subjectId: z.string().min(1).optional(),
  topicId: z.string().min(1).optional(),
  timetableBlockId: z.string().min(1).optional(),
  sourceType: studyActivitySourceSchema,
  localDate: z.string().regex(localDatePattern),
  startedAt: z.string().min(1),
  endedAt: z.string().min(1),
  durationMs: z.number().int().min(0),
  activeSeconds: z.number().int().min(0),
  idempotencyKey: z.string().min(1),
  tabId: z.string().max(120).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  source: z.enum(['demo', 'user']),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const studyActivityRecordListSchema = z.array(studyActivityRecordSchema);

export const dailySubjectTargetSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  localDate: z.string().regex(localDatePattern),
  subjectId: z.string().min(1),
  targetMinutes: z.number().int().min(0).max(960),
  targetSource: subjectTargetSourceSchema,
  planBatchId: z.string().max(120).optional(),
  source: z.enum(['demo', 'user']),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const dailySubjectTargetListSchema = z.array(dailySubjectTargetSchema);
