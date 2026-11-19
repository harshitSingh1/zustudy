import { z } from 'zod';
import { studyPeriodSchema } from '@/lib/validation/onboarding';

export const planningHorizonPresetSchema = z.enum([
  'today',
  'tomorrow',
  'next_7_days',
  'next_14_days',
  'one_month',
  'custom',
]);

export const revisionFrequencyPreferenceSchema = z.enum([
  'low',
  'balanced',
  'high',
]);

export const plannerPreferencesSchema = z.object({
  userId: z.string().min(1),
  horizonPreset: planningHorizonPresetSchema,
  defaultDailyTargetMinutes: z.number().int().min(30).max(960),
  preferredSessionDurationMinutes: z.number().int().min(15).max(180),
  breakDurationMinutes: z.number().int().min(0).max(60),
  minimumGapMinutes: z.number().int().min(0).max(60),
  maxConsecutiveStudyMinutes: z.number().int().min(30).max(360),
  preferredPeriods: z.array(studyPeriodSchema),
  maxSubjectsPerDay: z.number().int().min(1).max(10),
  revisionFrequency: revisionFrequencyPreferenceSchema,
  includeNeedsRevisionTopics: z.boolean(),
  autoRefreshGeneratedInPreview: z.boolean(),
  protectManualSessions: z.boolean(),
  excludedSubjectIds: z.array(z.string().min(1)),
  updatedAt: z.string().min(1),
});
