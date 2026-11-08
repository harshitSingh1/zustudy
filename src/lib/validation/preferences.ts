import { z } from 'zod';

export const userPreferenceSchema = z.object({
  userId: z.string().min(1),
  interfaceLanguage: z.enum(['en', 'hi', 'hinglish']),
  practiceLanguage: z.enum(['en', 'hi']),
  theme: z.enum(['light', 'dark']).default('light'),
  reducedMotion: z.enum(['system', 'on', 'off']),
  sidebarCollapsed: z.boolean(),
  dataSaver: z.boolean().optional().default(false),
  updatedAt: z.string(),
});
