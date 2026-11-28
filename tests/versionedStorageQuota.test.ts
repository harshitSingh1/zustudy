import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createVersionedStore, setActiveStorageUserNamespace } from '@/services/storage/versionedStore';

describe('versioned storage quota recovery', () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveStorageUserNamespace('quota-test-user');
  });
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    setActiveStorageUserNamespace(null);
  });

  it('reads legacy JSON and writes a smaller lossless Knockout history', () => {
    const store = createVersionedStore('league.knockout_matches', 1, z.array(z.string()), { scope: 'user' });
    const data = Array.from({ length: 50 }, (_, i) => 'Question and explanation '.repeat(100) + i + ' हिन्दी');
    const legacy = JSON.stringify({ schemaVersion: 1, data });
    localStorage.setItem(store.getStorageKey(), legacy);
    expect(store.read()).toEqual(data);
    store.write(data);
    expect(localStorage.getItem(store.getStorageKey())!.length).toBeLessThan(legacy.length);
    expect(store.read()).toEqual(data);
  });

  it('recovers a critical write by compacting legacy history without deleting it', () => {
    const history = createVersionedStore('league.knockout_matches', 1, z.array(z.string()), { scope: 'user' });
    const profile = createVersionedStore('onboarding.profile', 1, z.string(), { scope: 'user' });
    const data = ['Repeated history '.repeat(2000)];
    localStorage.setItem(history.getStorageKey(), JSON.stringify({ schemaVersion: 1, data }));
    localStorage.setItem('unrelated', 'keep');
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === profile.getStorageKey() && !this.getItem(history.getStorageKey())?.startsWith('lz16:')) {
        throw new DOMException('Quota full', 'QuotaExceededError');
      }
      original.call(this, key, value);
    });
    profile.write('student profile');
    expect(profile.read()).toBe('student profile');
    expect(history.read()).toEqual(data);
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });

  it('does not report a blocked storage write as successful', () => {
    const profile = createVersionedStore('onboarding.profile', 1, z.string());
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    expect(() => profile.write('student')).toThrow('SecurityError');
  });
});
