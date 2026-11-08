import type { z } from 'zod';
import { STORAGE_PREFIX } from '@/lib/constants/app';
import { RepositoryError } from '@/services/repositories/errors';

export interface VersionedStore<T> {
  read(): T | null;
  write(value: T): void;
  clear(): void;
}

interface StoredEnvelope {
  schemaVersion: number;
  data: unknown;
}

export function createVersionedStore<T>(
  key: string,
  schemaVersion: number,
  schema: z.ZodType<T>,
): VersionedStore<T> {
  const storageKey = `${STORAGE_PREFIX}${key}`;

  return {
    read() {
      let raw: string | null;
      try {
        raw = window.localStorage.getItem(storageKey);
      } catch {
        return null;
      }
      if (raw === null) {
        return null;
      }

      let envelope: StoredEnvelope;
      try {
        envelope = JSON.parse(raw) as StoredEnvelope;
      } catch {
        return null;
      }
      if (typeof envelope !== 'object' || envelope === null || envelope.schemaVersion !== schemaVersion) {
        return null;
      }

      const parsed = schema.safeParse(envelope.data);
      return parsed.success ? parsed.data : null;
    },

    write(value) {
      const envelope: StoredEnvelope = { schemaVersion, data: value };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(envelope));
      } catch {
        throw new RepositoryError('storage', `Could not write ${storageKey}`);
      }
    },

    clear() {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage removal errors in restricted environments
      }
    },
  };
}
