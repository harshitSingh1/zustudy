import type { z } from 'zod';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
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

// Losslessly compact large histories and question caches.
const COMPACT_PREFIX = 'lz16:';
const KNOCKOUT_HISTORY_KEY = 'league.knockout_matches';
const COMPACT_KEYS = [KNOCKOUT_HISTORY_KEY, 'practice.attempts', 'questionBank.questions'];

function isQuotaError(error: unknown): boolean {
  return error instanceof Error &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
}

function compactEnvelope(raw: string): string {
  if (raw.startsWith(COMPACT_PREFIX) || raw.length < 1024) return raw;
  const compact = COMPACT_PREFIX + compressToUTF16(raw);
  return compact.length < raw.length ? compact : raw;
}

// Reclaim space losslessly, including history from previous signed-in
// accounts on this origin. Never remove keys or touch drafts/outbox/auth data.
function compactExistingLargeStores(): void {
  const storage = window.localStorage;
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX) &&
        COMPACT_KEYS.some((name) => key === STORAGE_PREFIX + name ||
         (key.startsWith(STORAGE_PREFIX + 'u.') && key.endsWith('.' + name)))) {
      keys.push(key);
    }
  }
  for (const key of keys) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    const compact = compactEnvelope(raw);
    if (compact !== raw) storage.setItem(key, compact);
  }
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
        const decoded = raw.startsWith(COMPACT_PREFIX)
          ? decompressFromUTF16(raw.slice(COMPACT_PREFIX.length))
          : raw;
        if (!decoded) return null;
        envelope = JSON.parse(decoded) as StoredEnvelope;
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
      const raw = JSON.stringify(envelope);
      const encoded = COMPACT_KEYS.includes(key) ? compactEnvelope(raw) : raw;
      try {
        window.localStorage.setItem(storageKey, encoded);
      } catch (error) {
        let finalError: unknown = error;
        if (isQuotaError(error)) {
          try {
            compactExistingLargeStores();
            window.localStorage.setItem(storageKey, encoded);
            return;
          } catch (retryError) {
            finalError = retryError;
          }
        }
        const reason = finalError instanceof Error ? finalError.name : 'UnknownError';
        throw new RepositoryError('storage', `Could not write ${key} (${reason})`);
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
