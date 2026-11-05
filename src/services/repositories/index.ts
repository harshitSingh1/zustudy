import { createVersionedStore, type VersionedStore } from '@/services/storage/versionedStore';
import { createLocalPreferenceRepository } from '@/services/repositories/local/localPreferenceRepository';
import type { PreferenceRepository } from '@/services/repositories/interfaces/PreferenceRepository';
import { userPreferenceSchema } from '@/lib/validation/preferences';
import type { UserPreference } from '@/types/domain';

const preferenceStore: VersionedStore<UserPreference> = createVersionedStore(
  'preferences',
  1,
  userPreferenceSchema,
);

export const preferenceRepository: PreferenceRepository = createLocalPreferenceRepository(preferenceStore);
