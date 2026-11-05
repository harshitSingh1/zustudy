import type { Id } from '@/types/common';
import type { UserPreference } from '@/types/domain';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { PreferenceRepository } from '@/services/repositories/interfaces/PreferenceRepository';

export function createLocalPreferenceRepository(store: VersionedStore<UserPreference>): PreferenceRepository {
  return {
    async get(userId: Id) {
      const stored = store.read();
      return stored && stored.userId === userId ? stored : null;
    },

    async save(preference) {
      store.write(preference);
      return preference;
    },
  };
}
