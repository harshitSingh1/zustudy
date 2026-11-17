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
  manualCompletionCreditMinutes: z.number().int().min(0).max(1440).optional(),
  completedAt: z.string().min(1).optional(),
  updatedAt: z.string().min(1).optional(),
});

const rawTimetableSessionBlockSchema = z.object({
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
  manualCompletionCreditMinutes: z.number().int().min(0).max(1440).optional(),
  completedAt: z.string().min(1).optional(),
  timezone: z.string().max(80).optional(),
  source: z.enum(['demo', 'user']),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

function normalizeTimeString(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (timeOfDayPattern.test(trimmed)) return trimmed;
  const withSeconds = /^([01]\d|2[0-3]):([0-5]\d):[0-5]\d$/.exec(trimmed);
  if (withSeconds) {
    return `${withSeconds[1]}:${withSeconds[2]}`;
  }
  return fallback;
}

function normalizeRawTimetableBlock(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return raw;
  }
  const obj = { ...(raw as Record<string, unknown>) };

  // Strip null values from optional properties so .optional() never fails on JSONB nulls
  for (const [k, v] of Object.entries(obj)) {
    if (v === null) {
      delete obj[k];
    }
  }

  const startTime = normalizeTimeString(obj.startTime, '09:00');
  const endTime = normalizeTimeString(obj.endTime, '10:00');
  obj.startTime = startTime;
  obj.endTime = endTime;

  const rawPlanned = Number(obj.plannedMinutes);
  obj.plannedMinutes = Number.isFinite(rawPlanned)
    ? Math.max(5, Math.min(1440, Math.round(rawPlanned)))
    : 60;

  if (obj.status === 'cancelled') {
    obj.status = 'skipped';
  } else if (obj.status === 'rescheduled' || !obj.status) {
    obj.status = 'planned';
  }

  if (typeof obj.userId !== 'string' || !obj.userId.trim()) {
    obj.userId = 'demo-student';
  }

  const rawSubjectId =
    typeof obj.subjectId === 'string' && obj.subjectId.trim()
      ? obj.subjectId.trim()
      : 'sub_quant';
  obj.subjectId = rawSubjectId;

  if (typeof obj.subjectName !== 'string' || !obj.subjectName.trim()) {
    obj.subjectName =
      typeof obj.title === 'string' && obj.title.trim()
        ? obj.title.trim().slice(0, 80)
        : 'Study Session';
  } else {
    obj.subjectName = obj.subjectName.trim().slice(0, 80);
  }

  if (typeof obj.iconKey !== 'string' || !obj.iconKey.trim()) {
    obj.iconKey = 'book-open';
  }

  const validColors = new Set(['sky', 'mint', 'amber', 'pink', 'violet', 'rose']);
  if (typeof obj.colorKey !== 'string' || !validColors.has(obj.colorKey)) {
    obj.colorKey = 'sky';
  }

  if (Array.isArray(obj.overrides) || typeof obj.overrides !== 'object') {
    delete obj.overrides;
  }

  if (obj.excludedDates && !Array.isArray(obj.excludedDates)) {
    delete obj.excludedDates;
  }

  if (obj.recurrence && typeof obj.recurrence === 'object' && !Array.isArray(obj.recurrence)) {
    const rec = { ...(obj.recurrence as Record<string, unknown>) };
    for (const [rk, rv] of Object.entries(rec)) {
      if (rv === null) delete rec[rk];
    }
    if (typeof rec.interval !== 'number' || !Number.isFinite(rec.interval) || rec.interval < 1) {
      rec.interval = 1;
    }
    obj.recurrence = rec;
  } else {
    delete obj.recurrence;
  }

  if (obj.source !== 'demo' && obj.source !== 'user') {
    obj.source = 'user';
  }

  const nowIso = new Date().toISOString();
  if (typeof obj.updatedAt !== 'string' || !obj.updatedAt.trim()) {
    obj.updatedAt = typeof obj.createdAt === 'string' && obj.createdAt.trim() ? obj.createdAt : nowIso;
  }
  if (typeof obj.createdAt !== 'string' || !obj.createdAt.trim()) {
    obj.createdAt = obj.updatedAt;
  }

  return obj;
}

export const timetableSessionBlockSchema = z.preprocess(
  normalizeRawTimetableBlock,
  rawTimetableSessionBlockSchema,
);

export const timetableSessionBlockListSchema = z.array(timetableSessionBlockSchema);
