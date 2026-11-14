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
      if (parsed.success) {
        return parsed.data;
      }

      const maybeElementSchema = (
        schema as unknown as { element?: z.ZodTypeAny }
      ).element;
      if (Array.isArray(envelope.data) && maybeElementSchema) {
        const validItems: unknown[] = [];
        for (const item of envelope.data) {
          const itemParsed = maybeElementSchema.safeParse(item);
          if (itemParsed.success) {
            validItems.push(itemParsed.data);
          }
        }
        return validItems as unknown as T;
      }

      return null;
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
