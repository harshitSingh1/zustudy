import type { ConflictRecord, SyncCheckpoint, SyncOperation } from '@/types/sync';

export interface SyncRepository {
  getOutbox(): Promise<SyncOperation[]>;
  saveOutbox(operations: SyncOperation[]): Promise<SyncOperation[]>;
  appendOperation(operation: SyncOperation): Promise<SyncOperation[]>;
  getCheckpoint(): Promise<SyncCheckpoint>;
  saveCheckpoint(checkpoint: SyncCheckpoint): Promise<SyncCheckpoint>;
  getConflictRecords(): Promise<ConflictRecord[]>;
  saveConflictRecords(records: ConflictRecord[]): Promise<ConflictRecord[]>;
  clearAll(): Promise<void>;
}
