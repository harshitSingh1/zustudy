import { z } from 'zod';

export const iqArenaGameKeySchema = z.enum([
  'speed_math',
  'word_hunt',
  'pattern_forge',
  'grid_recall',
  'sequence_rush',
]);

export const iqArenaModeKeySchema = z.enum([
  'time_attack',
  'endless_survival',
  'standard',
]);

export const iqArenaPersonalBestRecordSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  gameKey: iqArenaGameKeySchema,
  modeKey: iqArenaModeKeySchema,
  configurationKey: z.string().min(1),
  bestScore: z.number().int().nonnegative(),
  bestStreak: z.number().int().nonnegative(),
  bestAccuracy: z.number().min(0).max(100).nullable().optional(),
  bestTimeMs: z.number().int().nonnegative().nullable().optional(),
  bestLevel: z.number().int().nonnegative().nullable().optional(),
  updatedAt: z.string().min(1),
});

export const iqArenaPersonalBestRecordListSchema = z.array(
  iqArenaPersonalBestRecordSchema,
);
