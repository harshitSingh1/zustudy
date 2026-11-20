import type { z } from 'zod';
import { DEMO_USER_ID, STORAGE_PREFIX } from '@/lib/constants/app';
import { RepositoryError } from '@/services/repositories/errors';

export type VersionedStoreScope = 'global' | 'user';

export interface VersionedStoreOptions {
  scope?: VersionedStoreScope;
}

export interface VersionedStore<T> {
  read(): T | null;
  write(value: T): void;
  clear(): void;
  getStorageKey(): string;
}

interface StoredEnvelope {
  schemaVersion: number;
  data: unknown;
}

const PLACEHOLDER_USER_IDS = new Set<string>([
  DEMO_USER_ID,
  'demo-user',
  'local-student',
]);

let activeStorageUserNamespace: string | null = null;

function normalizeNamespaceUserId(userId: string | null | undefined): string | null {
  if (!userId) return null;
  const trimmed = userId.trim();
  if (!trimmed || PLACEHOLDER_USER_IDS.has(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Sets the active authenticated user namespace for all `scope: 'user'` stores.
 * Passing `null` or a demo alias switches back to the unauthenticated local workspace.
 */
export function setActiveStorageUserNamespace(userId: string | null): void {
  activeStorageUserNamespace = normalizeNamespaceUserId(userId);
}

export function getActiveStorageUserNamespace(): string | null {
  return activeStorageUserNamespace;
}

export function buildScopedStorageKey(
  key: string,
  scope: VersionedStoreScope = 'global',
  explicitUserId?: string | null,
): string {
  if (scope === 'user') {
    const effectiveUid =
      explicitUserId !== undefined
        ? normalizeNamespaceUserId(explicitUserId)
        : activeStorageUserNamespace;
    if (effectiveUid) {
      return `${STORAGE_PREFIX}u.${effectiveUid}.${key}`;
    }
  }
  return `${STORAGE_PREFIX}${key}`;
}

export function createVersionedStore<T>(
  key: string,
  schemaVersion: number,
  schema: z.ZodType<T>,
  options?: VersionedStoreOptions,
): VersionedStore<T> {
  const scope: VersionedStoreScope = options?.scope ?? 'global';
  const resolveStorageKey = () => buildScopedStorageKey(key, scope);

  return {
    getStorageKey() {
      return resolveStorageKey();
    },

    read() {
      const storageKey = resolveStorageKey();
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
      if (
        typeof envelope !== 'object' ||
        envelope === null ||
        envelope.schemaVersion !== schemaVersion
      ) {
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
      const storageKey = resolveStorageKey();
      const envelope: StoredEnvelope = { schemaVersion, data: value };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(envelope));
      } catch {
        throw new RepositoryError('storage', `Could not write ${storageKey}`);
      }
    },

    clear() {
      const storageKey = resolveStorageKey();
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage removal errors in restricted environments
      }
    },
  };
}
