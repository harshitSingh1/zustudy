import type { SyncRepository } from '@/services/repositories/interfaces/SyncRepository';
import { coalesceSyncOperations } from '@/services/sync/syncQueue';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { ConflictRecord, SyncCheckpoint, SyncOperation } from '@/types/sync';

export function createDefaultSyncCheckpoint(): SyncCheckpoint {
  return {
    backendConnected: false,
    connectionStatus: 'local_only',
    lastSyncAttemptAt: null,
    lastSuccessfulSyncAt: null,
    pendingOperationCount: 0,
    failedOperationCount: 0,
    lastError: null,
  };
}

export interface LocalSyncRepositoryDeps {
  outboxStore: VersionedStore<SyncOperation[]>;
  checkpointStore: VersionedStore<SyncCheckpoint>;
  conflictsStore: VersionedStore<ConflictRecord[]>;
}

export function createLocalSyncRepository(
  deps: LocalSyncRepositoryDeps,
): SyncRepository {
  return {
    async getOutbox(): Promise<SyncOperation[]> {
      const stored = deps.outboxStore.read();
      return stored ?? [];
    },

    async saveOutbox(operations: SyncOperation[]): Promise<SyncOperation[]> {
      const trimmed = operations.slice(0, 500);
      deps.outboxStore.write(trimmed);
      return trimmed;
    },

    async appendOperation(operation: SyncOperation): Promise<SyncOperation[]> {
      const current = deps.outboxStore.read() ?? [];
      const updated = coalesceSyncOperations(current, operation);
      const trimmed = updated.slice(0, 500);
      deps.outboxStore.write(trimmed);
      return trimmed;
    },

    async getCheckpoint(): Promise<SyncCheckpoint> {
      const stored = deps.checkpointStore.read();
      if (!stored) {
        const defaults = createDefaultSyncCheckpoint();
        deps.checkpointStore.write(defaults);
        return defaults;
      }
      return {
        ...createDefaultSyncCheckpoint(),
        ...stored,
      };
    },

    async saveCheckpoint(checkpoint: SyncCheckpoint): Promise<SyncCheckpoint> {
      const sanitized: SyncCheckpoint = {
        ...createDefaultSyncCheckpoint(),
        ...checkpoint,
      };
      deps.checkpointStore.write(sanitized);
      return sanitized;
    },

    async getConflictRecords(): Promise<ConflictRecord[]> {
      const stored = deps.conflictsStore.read();
      return stored ?? [];
    },

    async saveConflictRecords(records: ConflictRecord[]): Promise<ConflictRecord[]> {
      const trimmed = records.slice(0, 50);
      deps.conflictsStore.write(trimmed);
      return trimmed;
    },

    async clearAll(): Promise<void> {
      deps.outboxStore.clear();
      deps.checkpointStore.clear();
      deps.conflictsStore.clear();
    },
  };
}
