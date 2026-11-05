import { z } from 'zod';

export const userPreferenceSchema = z.object({
  userId: z.string().min(1),
  interfaceLanguage: z.enum(['en', 'hi']),
  practiceLanguage: z.enum(['en', 'hi']),
  reducedMotion: z.enum(['system', 'on', 'off']),
  sidebarCollapsed: z.boolean(),
  updatedAt: z.string(),
});
