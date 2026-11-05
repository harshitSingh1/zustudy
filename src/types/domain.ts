import type { Id, IsoDateTime, Language, ReducedMotionPreference } from '@/types/common';

export interface UserPreference {
  userId: Id;
  interfaceLanguage: Language;
  practiceLanguage: Language;
  reducedMotion: ReducedMotionPreference;
  sidebarCollapsed: boolean;
  updatedAt: IsoDateTime;
}
