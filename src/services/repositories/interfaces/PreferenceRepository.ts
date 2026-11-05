import type { Id } from '@/types/common';
import type { UserPreference } from '@/types/domain';

export interface PreferenceRepository {
  get(userId: Id): Promise<UserPreference | null>;
  save(preference: UserPreference): Promise<UserPreference>;
}
