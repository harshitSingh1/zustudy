import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_PREFIX, DEMO_USER_ID } from '@/lib/constants/app';
import { createLocalPreferenceRepository } from '@/services/repositories/local/localPreferenceRepository';
import { createVersionedStore } from '@/services/storage/versionedStore';
import { userPreferenceSchema } from '@/lib/validation/preferences';
import type { UserPreference } from '@/types/domain';

const preference: UserPreference = {
  userId: DEMO_USER_ID,
  interfaceLanguage: 'hi',
  practiceLanguage: 'en',
  theme: 'light',
  reducedMotion: 'system',
  sidebarCollapsed: false,
  dataSaver: false,
  updatedAt: '2025-01-01T00:00:00.000Z',
};

function createRepository() {
  const store = createVersionedStore('preferences', 1, userPreferenceSchema);
  return createLocalPreferenceRepository(store);
}

describe('local preference repository', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns null when nothing has been saved', async () => {
    expect(await createRepository().get(DEMO_USER_ID)).toBeNull();
  });

  it('round-trips a saved preference under the namespaced key', async () => {
    const repository = createRepository();
    await repository.save(preference);

    expect(await repository.get(DEMO_USER_ID)).toEqual(preference);
    expect(window.localStorage.getItem(`${STORAGE_PREFIX}preferences`)).not.toBeNull();
  });

  it('ignores corrupted stored data', async () => {
    window.localStorage.setItem(`${STORAGE_PREFIX}preferences`, '{not json');
    expect(await createRepository().get(DEMO_USER_ID)).toBeNull();
  });

  it('ignores data with an unexpected schema version', async () => {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}preferences`,
      JSON.stringify({ schemaVersion: 99, data: preference }),
    );
    expect(await createRepository().get(DEMO_USER_ID)).toBeNull();
  });
});
