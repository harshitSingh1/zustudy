import type { Id, Timestamp } from '@/types/common';

export type SyncOperationType =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'ARCHIVE'
  | 'RESTORE';

export type SyncEntityType =
  | 'profile'
  | 'subject'
  | 'timetable'
  | 'study_session'
  | 'goal'
  | 'mission'
  | 'quiz_attempt'
  | 'mistake'
  | 'saved_question'
  | 'revision_schedule'
  | 'xp_transaction'
  | 'gamification_profile'
  | 'daily_subject_story'
  | 'daily_subject_target'
  | 'study_activity_record'
  | 'module_snapshot'
  | 'notification_preference'
  | 'tour_state';

export type SyncOperationStatus =
  | 'pending'
  | 'in_flight'
  | 'failed'
  | 'applied';

export interface SyncOperation {
  id: Id;
  entityType: SyncEntityType;
  entityId: Id;
  operationType: SyncOperationType;
  localVersion: number;
  timestamp: Timestamp;
  idempotencyKey: string;
  payload?: Record<string, unknown> | null;
  status: SyncOperationStatus;
  retryCount: number;
  lastError?: string;
  ownerUserId?: string | null;
}

export type SyncConnectionStatus =
  | 'local_only'
  | 'backend_not_configured'
  | 'backend_not_connected'
  | 'waiting_for_auth'
  | 'offline'
  | 'pending_changes'
  | 'syncing'
  | 'synced'
  | 'sync_failed'
  | 'conflict_attention'
  | 'sync_unavailable';

export interface SyncCheckpoint {
  backendConnected: boolean;
  connectionStatus: SyncConnectionStatus;
  lastSyncAttemptAt: Timestamp | null;
  lastSuccessfulSyncAt: Timestamp | null;
  pendingOperationCount: number;
  failedOperationCount: number;
  lastError: string | null;
}

export type ConflictResolutionPolicy =
  | 'PRESERVE_LOCAL'
  | 'PRESERVE_REMOTE'
  | 'LAST_WRITE_WINS'
  | 'IMMUTABLE_LOG'
  | 'MERGE_SCHEDULES'
  | 'MANUAL_REVIEW';

export interface ConflictRecord {
  id: Id;
  entityType: SyncEntityType;
  entityId: Id;
  localVersion: number;
  remoteVersion: number;
  conflictType: string;
  resolutionPolicy: ConflictResolutionPolicy;
  resolvedAt: Timestamp;
  resolutionSummary: string;
}

export interface SyncEngineStatusSummary {
  connectionStatus: SyncConnectionStatus;
  backendConnected: boolean;
  isConfigured: boolean;
  isAuthenticated: boolean;
  pendingCount: number;
  failedCount: number;
  lastLocalMutationAt: Timestamp | null;
  lastSyncAttemptAt: Timestamp | null;
  lastSuccessfulSyncAt: Timestamp | null;
  lastError: string | null;
  isOnline: boolean;
}
