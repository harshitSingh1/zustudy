import {
  getAuthenticatedSupabaseUserId,
  getSupabaseClient,
} from '@/lib/supabase/client';
import { readSupabaseConfig } from '@/lib/supabase/config';
import { translateSupabaseError } from '@/lib/supabase/errors';
import { syncRepository } from '@/services/repositories';
import { applySyncOperationToSupabase } from '@/services/repositories/supabase/supabaseEntityAdapter';
import {
  createSyncOperation,
  orderSyncOperationsByDependency,
} from '@/services/sync/syncQueue';
import type {
  ConflictRecord,
  SyncConnectionStatus,
  SyncEngineStatusSummary,
  SyncEntityType,
  SyncOperation,
  SyncOperationType,
} from '@/types/sync';

export interface ProcessOutboxResult {
  appliedCount: number;
  failedCount: number;
  remainingCount: number;
  skippedOwnershipMismatchCount?: number;
  connectionStatus: SyncConnectionStatus;
  errorMessage: string | null;
}

const MAX_SYNC_RETRIES = 5;
const SCHEMA_RETRY_RESET_KEY = 'zustudy.v1.sync.schema_fix_retry_reset_v2';

function isPlaceholderUserId(userId: string | null | undefined): boolean {
  if (!userId) return true;
  const trimmed = userId.trim();
  return !trimmed || trimmed === 'demo-user' || trimmed === 'demo-student';
}

export class SyncEngine {
  private lastLocalMutationAt: string | null = null;
  private isProcessing = false;
  private activeAuthenticatedUserId: string | null = null;
  private sessionEpoch = 0;
  private autoFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingFlushAfterCurrent = false;

  /**
   * Updates the active authenticated user context.
   * Incrementing `sessionEpoch` invalidates any in-flight sync batch if the user
   * signs out or switches accounts mid-sync.
   */
  setActiveAuthenticatedUser(userId: string | null): void {
    const normalized = isPlaceholderUserId(userId) ? null : userId!.trim();
    if (this.activeAuthenticatedUserId !== normalized) {
      this.sessionEpoch += 1;
      this.activeAuthenticatedUserId = normalized;
      if (this.autoFlushTimer) {
        clearTimeout(this.autoFlushTimer);
        this.autoFlushTimer = null;
      }
    }
  }

  getActiveAuthenticatedUser(): string | null {
    return this.activeAuthenticatedUserId;
  }

  private scheduleAutoFlush(): void {
    const config = readSupabaseConfig();
    if (!config.isConfigured || !getSupabaseClient()) return;
    if (isPlaceholderUserId(this.activeAuthenticatedUserId)) return;
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (!isOnline) return;

    if (this.isProcessing) {
      this.pendingFlushAfterCurrent = true;
      return;
    }

    if (this.autoFlushTimer) {
      clearTimeout(this.autoFlushTimer);
    }

    const scheduledEpoch = this.sessionEpoch;
    this.autoFlushTimer = setTimeout(() => {
      this.autoFlushTimer = null;
      if (
        this.sessionEpoch !== scheduledEpoch ||
        isPlaceholderUserId(this.activeAuthenticatedUserId)
      ) {
        return;
      }
      void this.processOutbox();
    }, 250);
  }

  private async ensureSchemaFixRetryReset(): Promise<SyncOperation[]> {
    const outbox = await syncRepository.getOutbox();
    if (outbox.length === 0) return outbox;

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const alreadyReset = window.localStorage.getItem(SCHEMA_RETRY_RESET_KEY);
        if (!alreadyReset) {
          let changed = false;
          const resetOutbox = outbox.map((op) => {
            if (op.status === 'failed' || op.retryCount > 0) {
              changed = true;
              return {
                ...op,
                status: 'pending' as const,
                retryCount: 0,
                lastError: undefined,
              };
            }
            return op;
          });
          window.localStorage.setItem(SCHEMA_RETRY_RESET_KEY, new Date().toISOString());
          if (changed) {
            await syncRepository.saveOutbox(resetOutbox);
            return resetOutbox;
          }
        }
      }
    } catch {
      // Non-fatal
    }
    return outbox;
  }

  async trackMutation(
    entityType: SyncEntityType,
    entityId: string,
    operationType: SyncOperationType,
    payload?: Record<string, unknown> | object | null,
    localVersion = 1,
    ownerUserId?: string | null,
  ): Promise<SyncOperation> {
    const effectiveOwner =
      ownerUserId !== undefined ? ownerUserId : this.activeAuthenticatedUserId;

    const op = createSyncOperation({
      entityType,
      entityId,
      operationType,
      payload: (payload as Record<string, unknown> | null | undefined) ?? null,
      localVersion,
      ownerUserId: isPlaceholderUserId(effectiveOwner) ? null : effectiveOwner,
    });

    await syncRepository.appendOperation(op);
    this.lastLocalMutationAt = op.timestamp;

    const outbox = await syncRepository.getOutbox();
    const currentCheckpoint = await syncRepository.getCheckpoint();
    await syncRepository.saveCheckpoint({
      ...currentCheckpoint,
      connectionStatus: outbox.length > 0 ? 'pending_changes' : 'local_only',
      pendingOperationCount: outbox.length,
    });

    this.scheduleAutoFlush();

    return op;
  }

  /**
   * Processes pending outbox operations against Supabase when an authenticated
   * session is present.
   * - Never deletes an outbox item before remote success is confirmed.
   * - Never uploads an operation tagged with User A's `ownerUserId` under User B's session.
   * - Aborts immediately if the session changes or expires mid-flight.
   * - Preserves failed items and increments retryCount for retryable errors.
   * - Stops immediately on AUTH_REQUIRED or PERMISSION_DENIED without infinite retries.
   */
  async processOutbox(options?: {
    authenticatedUserId?: string | null;
    executorOverride?: (op: SyncOperation, userId: string) => Promise<void>;
  }): Promise<ProcessOutboxResult> {
    if (this.isProcessing) {
      const outbox = await syncRepository.getOutbox();
      return {
        appliedCount: 0,
        failedCount: 0,
        remainingCount: outbox.length,
        skippedOwnershipMismatchCount: 0,
        connectionStatus: 'syncing',
        errorMessage: null,
      };
    }

    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const outbox = await this.ensureSchemaFixRetryReset();
    const checkpoint = await syncRepository.getCheckpoint();

    if (!isOnline) {
      await syncRepository.saveCheckpoint({
        ...checkpoint,
        connectionStatus: 'offline',
        pendingOperationCount: outbox.length,
      });
      return {
        appliedCount: 0,
        failedCount: 0,
        remainingCount: outbox.length,
        skippedOwnershipMismatchCount: 0,
        connectionStatus: 'offline',
        errorMessage: 'Device is offline. Changes remain queued locally.',
      };
    }

    const config = readSupabaseConfig();
    const client = getSupabaseClient();
    if (!config.isConfigured && !client && !options?.executorOverride) {
      await syncRepository.saveCheckpoint({
        ...checkpoint,
        backendConnected: false,
        connectionStatus: outbox.length > 0 ? 'pending_changes' : 'local_only',
        pendingOperationCount: outbox.length,
      });
      return {
        appliedCount: 0,
        failedCount: 0,
        remainingCount: outbox.length,
        skippedOwnershipMismatchCount: 0,
        connectionStatus: 'backend_not_configured',
        errorMessage: 'Supabase backend is not configured.',
      };
    }

    const authUserId =
      options?.authenticatedUserId !== undefined
        ? options.authenticatedUserId
        : (this.activeAuthenticatedUserId ??
          (await getAuthenticatedSupabaseUserId()));

    if (isPlaceholderUserId(authUserId)) {
      await syncRepository.saveCheckpoint({
        ...checkpoint,
        backendConnected: false,
        connectionStatus: 'waiting_for_auth',
        pendingOperationCount: outbox.length,
      });
      return {
        appliedCount: 0,
        failedCount: 0,
        remainingCount: outbox.length,
        skippedOwnershipMismatchCount: 0,
        connectionStatus: 'waiting_for_auth',
        errorMessage:
          'Waiting for authenticated Supabase session before uploading private records.',
      };
    }

    const verifiedUserId = authUserId!.trim();

    if (outbox.length === 0) {
      const nowIso = new Date().toISOString();
      await syncRepository.saveCheckpoint({
        ...checkpoint,
        backendConnected: true,
        connectionStatus: 'synced',
        lastSyncAttemptAt: nowIso,
        lastSuccessfulSyncAt: nowIso,
        pendingOperationCount: 0,
        failedOperationCount: 0,
        lastError: null,
      });
      return {
        appliedCount: 0,
        failedCount: 0,
        remainingCount: 0,
        skippedOwnershipMismatchCount: 0,
        connectionStatus: 'synced',
        errorMessage: null,
      };
    }

    this.isProcessing = true;
    const startEpoch = this.sessionEpoch;
    const attemptIso = new Date().toISOString();
    const ordered = orderSyncOperationsByDependency(outbox);
    const remaining: SyncOperation[] = [];
    let appliedCount = 0;
    let failedCount = 0;
    let skippedOwnershipMismatchCount = 0;
    let lastErrorMessage: string | null = null;
    let abortRemaining = false;

    const executeOp =
      options?.executorOverride ??
      ((op: SyncOperation, uid: string) => applySyncOperationToSupabase(op, uid));

    try {
      for (const op of ordered) {
        // Abort if account switched or signed out mid-batch
        if (abortRemaining || this.sessionEpoch !== startEpoch) {
          remaining.push(op);
          continue;
        }

        // Cross-account outbox protection: never upload User A's op under User B
        if (
          op.ownerUserId &&
          !isPlaceholderUserId(op.ownerUserId) &&
          op.ownerUserId !== verifiedUserId
        ) {
          skippedOwnershipMismatchCount += 1;
          remaining.push(op);
          continue;
        }

        if (op.retryCount >= MAX_SYNC_RETRIES && op.status === 'failed') {
          failedCount += 1;
          remaining.push(op);
          continue;
        }

        try {
          await executeOp(op, verifiedUserId);
          appliedCount += 1;
        } catch (err) {
          const translated = translateSupabaseError(err);
          failedCount += 1;
          lastErrorMessage = translated.message;

          remaining.push({
            ...op,
            ownerUserId: op.ownerUserId ?? verifiedUserId,
            status: 'failed',
            retryCount: op.retryCount + 1,
            lastError: translated.message,
          });

          // Do not continue hammering backend on auth or permission errors
          if (
            translated.category === 'AUTH_REQUIRED' ||
            translated.category === 'PERMISSION_DENIED'
          ) {
            abortRemaining = true;
          }
        }
      }

      if (skippedOwnershipMismatchCount > 0 && !lastErrorMessage) {
        lastErrorMessage = `${skippedOwnershipMismatchCount} queued operation(s) belong to another account and were held safely without uploading.`;
      }

      await syncRepository.saveOutbox(remaining);

      const finalStatus: SyncConnectionStatus =
        remaining.length === 0
          ? 'synced'
          : failedCount > 0
            ? 'sync_failed'
            : skippedOwnershipMismatchCount > 0
              ? 'conflict_attention'
              : 'pending_changes';

      await syncRepository.saveCheckpoint({
        backendConnected: appliedCount > 0 || remaining.length === 0,
        connectionStatus: finalStatus,
        lastSyncAttemptAt: attemptIso,
        lastSuccessfulSyncAt:
          appliedCount > 0 || remaining.length === 0
            ? new Date().toISOString()
            : checkpoint.lastSuccessfulSyncAt,
        pendingOperationCount: remaining.length,
        failedOperationCount: failedCount,
        lastError: lastErrorMessage,
      });

      return {
        appliedCount,
        failedCount,
        remainingCount: remaining.length,
        skippedOwnershipMismatchCount,
        connectionStatus: finalStatus,
        errorMessage: lastErrorMessage,
      };
    } finally {
      this.isProcessing = false;
      if (this.pendingFlushAfterCurrent) {
        this.pendingFlushAfterCurrent = false;
        this.scheduleAutoFlush();
      }
    }
  }

  async getStatusSummary(): Promise<SyncEngineStatusSummary> {
    const outbox = await syncRepository.getOutbox();
    const checkpoint = await syncRepository.getCheckpoint();
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const config = readSupabaseConfig();
    const authUserId =
      this.activeAuthenticatedUserId ?? (await getAuthenticatedSupabaseUserId());
    const isAuthenticated = !isPlaceholderUserId(authUserId);
    const failedCount = outbox.filter((o) => o.status === 'failed').length;

    let connectionStatus: SyncConnectionStatus = checkpoint.connectionStatus;
    if (!isOnline) {
      connectionStatus = outbox.length > 0 ? 'pending_changes' : 'local_only';
    } else if (outbox.length > 0 && connectionStatus === 'local_only') {
      connectionStatus = 'pending_changes';
    } else if (outbox.length === 0 && !checkpoint.backendConnected) {
      connectionStatus = 'local_only';
    }

    return {
      connectionStatus,
      backendConnected: checkpoint.backendConnected,
      isConfigured: config.isConfigured,
      isAuthenticated,
      pendingCount: outbox.length,
      failedCount,
      lastLocalMutationAt: this.lastLocalMutationAt,
      lastSyncAttemptAt: checkpoint.lastSyncAttemptAt,
      lastSuccessfulSyncAt: checkpoint.lastSuccessfulSyncAt,
      lastError: checkpoint.lastError,
      isOnline,
    };
  }

  async getOutbox(): Promise<SyncOperation[]> {
    return syncRepository.getOutbox();
  }

  async getConflicts(): Promise<ConflictRecord[]> {
    return syncRepository.getConflictRecords();
  }

  async clearOutbox(): Promise<void> {
    await syncRepository.saveOutbox([]);
    const checkpoint = await syncRepository.getCheckpoint();
    await syncRepository.saveCheckpoint({
      ...checkpoint,
      pendingOperationCount: 0,
      failedOperationCount: 0,
      lastError: null,
      connectionStatus: 'local_only',
    });
  }
}

export const syncEngine = new SyncEngine();
