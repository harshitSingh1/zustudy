import { z } from 'zod';
import { subjectTargetSourceSchema } from '@/lib/validation/studyTracking';

const optionalDateYmdSchema = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => {
      if (!val || val.length === 0) return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
      const parsed = new Date(`${val}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime());
    },
    { message: 'subjects.validation.invalidDate' },
  );

export const subjectCategorySchema = z.enum([
  'competitive',
  'college',
  'school',
  'personal',
  'custom',
]);

export const subjectPrioritySchema = z.enum(['low', 'medium', 'high']);

export const subjectDifficultySchema = z.enum(['easy', 'medium', 'hard']);

export const subjectColorSchema = z.enum([
  'sky',
  'mint',
  'amber',
  'pink',
  'violet',
  'rose',
]);

export const topicStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'completed',
  'needs_revision',
]);

export const subjectFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'subjects.validation.nameRequired')
    .max(80, 'subjects.validation.nameMax'),
  description: z
    .string()
    .trim()
    .max(240, 'subjects.validation.descriptionMax')
    .optional(),
  category: subjectCategorySchema,
  iconKey: z.string().trim().min(1),
  colorKey: subjectColorSchema,
  priority: subjectPrioritySchema,
  difficulty: subjectDifficultySchema,
  dailyTargetMinutes: z
    .number({ message: 'subjects.validation.targetRange' })
    .int('subjects.validation.targetRange')
    .min(10, 'subjects.validation.targetRange')
    .max(600, 'subjects.validation.targetRange'),
  examIds: z.array(z.string()).default([]),
  targetCompletionDate: optionalDateYmdSchema,
  isActive: z.boolean().default(true),
});

export const topicFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'subjects.topics.validation.nameRequired')
    .max(100, 'subjects.topics.validation.nameMax'),
  description: z
    .string()
    .trim()
    .max(240, 'subjects.topics.validation.descriptionMax')
    .optional(),
  notes: z
    .string()
    .trim()
    .max(500, 'subjects.topics.validation.notesMax')
    .optional(),
  status: topicStatusSchema.default('not_started'),
  priority: subjectPrioritySchema,
  difficulty: subjectDifficultySchema,
  estimatedMinutes: z
    .number({ message: 'subjects.topics.validation.durationRange' })
    .int('subjects.topics.validation.durationRange')
    .min(5, 'subjects.topics.validation.durationRange')
    .max(600, 'subjects.topics.validation.durationRange'),
  targetCompletionDate: optionalDateYmdSchema,
});

export const subjectRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  subjectKey: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  description: z.string().max(240).optional(),
  category: subjectCategorySchema,
  iconKey: z.string().min(1),
  colorKey: subjectColorSchema,
  priority: subjectPrioritySchema,
  difficulty: subjectDifficultySchema,
  dailyTargetMinutes: z.number().int().min(5).max(720),
  targetSource: subjectTargetSourceSchema.optional(),
  examIds: z.array(z.string()),
  targetCompletionDate: z.string().optional(),
  isActive: z.boolean(),
  isCustom: z.boolean(),
  displayOrder: z.number().int().min(0),
  source: z.enum(['demo', 'user']),
  createdAt: z.string().min(10),
  updatedAt: z.string().min(10),
});

export const topicRecordSchema = z.object({
  id: z.string().min(1),
  topicCode: z.string().max(60).optional(),
  userId: z.string().min(1),
  subjectId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  nameHi: z.string().max(120).optional(),
  chapterName: z.string().max(160).optional(),
  chapterNameHi: z.string().max(160).optional(),
  description: z.string().max(240).optional(),
  notes: z.string().max(500).optional(),
  status: topicStatusSchema,
  priority: subjectPrioritySchema,
  difficulty: subjectDifficultySchema,
  estimatedMinutes: z.number().int().min(5).max(600),
  targetCompletionDate: z.string().optional(),
  completedAt: z.string().optional(),
  order: z.number().int().min(0),
  isDeprecatedHistorical: z.boolean().optional(),
  source: z.enum(['demo', 'user']),
  createdAt: z.string().min(10),
  updatedAt: z.string().min(10),
});

export const subjectRecordListSchema = z.array(subjectRecordSchema);
export const topicRecordListSchema = z.array(topicRecordSchema);
