import { create } from 'zustand';
import { syncEngine, type ProcessOutboxResult } from '@/services/sync/syncEngine';
import type {
  ConflictRecord,
  SyncConnectionStatus,
  SyncOperation,
} from '@/types/sync';

interface SyncStoreState {
  isInitialized: boolean;
  connectionStatus: SyncConnectionStatus;
  backendConnected: boolean;
  isConfigured: boolean;
  isAuthenticated: boolean;
  pendingCount: number;
  failedCount: number;
  outbox: SyncOperation[];
  conflicts: ConflictRecord[];
  lastLocalMutationAt: string | null;
  lastSyncAttemptAt: string | null;
  lastSuccessfulSyncAt: string | null;
  lastError: string | null;
  refreshSyncStatus: () => Promise<void>;
  triggerSync: () => Promise<ProcessOutboxResult>;
  clearOutbox: () => Promise<void>;
}

export const useSyncStore = create<SyncStoreState>((set, get) => ({
  isInitialized: false,
  connectionStatus: 'local_only',
  backendConnected: false,
  isConfigured: false,
  isAuthenticated: false,
  pendingCount: 0,
  failedCount: 0,
  outbox: [],
  conflicts: [],
  lastLocalMutationAt: null,
  lastSyncAttemptAt: null,
  lastSuccessfulSyncAt: null,
  lastError: null,

  refreshSyncStatus: async () => {
    const summary = await syncEngine.getStatusSummary();
    const outbox = await syncEngine.getOutbox();
    const conflicts = await syncEngine.getConflicts();

    set({
      isInitialized: true,
      connectionStatus: summary.connectionStatus,
      backendConnected: summary.backendConnected,
      isConfigured: summary.isConfigured,
      isAuthenticated: summary.isAuthenticated,
      pendingCount: summary.pendingCount,
      failedCount: summary.failedCount,
      outbox,
      conflicts,
      lastLocalMutationAt: summary.lastLocalMutationAt,
      lastSyncAttemptAt: summary.lastSyncAttemptAt,
      lastSuccessfulSyncAt: summary.lastSuccessfulSyncAt,
      lastError: summary.lastError,
    });
  },

  triggerSync: async () => {
    set({ connectionStatus: 'syncing' });
    const result = await syncEngine.processOutbox();
    await get().refreshSyncStatus();
    return result;
  },

  clearOutbox: async () => {
    await syncEngine.clearOutbox();
    set({
      pendingCount: 0,
      failedCount: 0,
      outbox: [],
      lastError: null,
      connectionStatus: 'local_only',
    });
  },
}));
