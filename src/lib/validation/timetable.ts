import { z } from 'zod';
import { subjectColorSchema, subjectPrioritySchema } from '@/lib/validation/onboarding';

export const localDatePattern = /^\d{4}-\d{2}-\d{2}$/;
export const timeOfDayPattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const timetableSessionStatusSchema = z.enum([
  'planned',
  'in_progress',
  'completed',
  'missed',
  'skipped',
]);

export const timetableSessionTypeSchema = z.enum([
  'study',
  'revision',
  'practice',
  'mock_test',
  'college_work',
  'other',
]);

export const recurrenceFrequencySchema = z.enum([
  'none',
  'daily',
  'weekdays',
  'weekly',
  'custom_weekdays',
  'monthly',
]);

export const recurrenceEndTypeSchema = z.enum([
  'never',
  'until_date',
  'after_occurrences',
]);

export const recurrenceRuleSchema = z.object({
  frequency: recurrenceFrequencySchema,
  interval: z.number().int().min(1).max(365),
  daysOfWeek: z.array(z.number().int().min(1).max(7)).optional(),
  endType: recurrenceEndTypeSchema.optional(),
  untilDate: z.string().regex(localDatePattern).optional(),
  maxOccurrences: z.number().int().min(1).max(365).optional(),
});

export const sessionGenerationSourceSchema = z.enum([
  'manual',
  'generated',
  'optimized',
  'recovered',
]);

export const timetableOccurrenceOverrideSchema = z.object({
  originalDate: z.string().regex(localDatePattern),
  targetDate: z.string().regex(localDatePattern).optional(),
  title: z.string().max(120).optional(),
  subjectId: z.string().min(1).optional(),
  subjectName: z.string().min(1).max(80).optional(),
  iconKey: z.string().min(1).max(40).optional(),
  colorKey: subjectColorSchema.optional(),
  topicId: z.string().max(120).optional(),
  topicTitle: z.string().max(120).optional(),
  description: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  startTime: z.string().regex(timeOfDayPattern).optional(),
  endTime: z.string().regex(timeOfDayPattern).optional(),
  plannedMinutes: z.number().int().min(5).max(1440).optional(),
  breakMinutes: z.number().int().min(0).max(120).optional(),
  priority: subjectPrioritySchema.optional(),
  sessionType: timetableSessionTypeSchema.optional(),
  tags: z.array(z.string().max(40)).optional(),
  status: timetableSessionStatusSchema.optional(),
  generationSource: sessionGenerationSourceSchema.optional(),
  generationBatchId: z.string().max(120).optional(),
  explanation: z.string().max(600).optional(),
  reasonKeys: z.array(z.string().max(80)).optional(),
  isLocked: z.boolean().optional(),
  recoveredFromSessionId: z.string().max(120).optional(),
  recoveredFromDate: z.string().regex(localDatePattern).optional(),
  recoveryResolvedBySessionId: z.string().max(120).optional(),
  recoveryDismissed: z.boolean().optional(),
  updatedAt: z.string().min(1).optional(),
});

export const timetableSessionBlockSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  date: z.string().regex(localDatePattern),
  title: z.string().max(120).optional(),
  subjectId: z.string().min(1),
  subjectName: z.string().min(1).max(80),
  iconKey: z.string().min(1).max(40),
  colorKey: subjectColorSchema,
  topicId: z.string().max(120).optional(),
  topicTitle: z.string().max(120).optional(),
  description: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  startTime: z.string().regex(timeOfDayPattern),
  endTime: z.string().regex(timeOfDayPattern),
  plannedMinutes: z.number().int().min(5).max(1440),
  breakMinutes: z.number().int().min(0).max(120).optional(),
  priority: subjectPrioritySchema.optional(),
  sessionType: timetableSessionTypeSchema.optional(),
  tags: z.array(z.string().max(40)).optional(),
  status: timetableSessionStatusSchema,
  recurrence: recurrenceRuleSchema.optional(),
  excludedDates: z.array(z.string().regex(localDatePattern)).optional(),
  overrides: z.record(z.string(), timetableOccurrenceOverrideSchema).optional(),
  seriesId: z.string().optional(),
  occurrenceDate: z.string().regex(localDatePattern).optional(),
  isRecurringOccurrence: z.boolean().optional(),
  occurrenceIndex: z.number().int().min(0).optional(),
  generationSource: sessionGenerationSourceSchema.optional(),
  generationBatchId: z.string().max(120).optional(),
  explanation: z.string().max(600).optional(),
  reasonKeys: z.array(z.string().max(80)).optional(),
  isLocked: z.boolean().optional(),
  recoveredFromSessionId: z.string().max(120).optional(),
  recoveredFromDate: z.string().regex(localDatePattern).optional(),
  recoveryResolvedBySessionId: z.string().max(120).optional(),
  recoveryDismissed: z.boolean().optional(),
  timezone: z.string().max(80).optional(),
  source: z.enum(['demo', 'user']),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const timetableSessionBlockListSchema = z.array(timetableSessionBlockSchema);
