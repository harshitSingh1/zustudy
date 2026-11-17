import { z } from 'zod';

export const syncOperationTypeSchema = z.enum([
  'CREATE',
  'UPDATE',
  'DELETE',
  'ARCHIVE',
  'RESTORE',
]);

export const syncEntityTypeSchema = z.enum([
  'profile',
  'subject',
  'timetable',
  'study_session',
  'goal',
  'mission',
  'quiz_attempt',
  'mistake',
  'saved_question',
  'revision_schedule',
  'xp_transaction',
  'gamification_profile',
  'daily_subject_story',
  'daily_subject_target',
  'study_activity_record',
  'notification_preference',
  'tour_state',
]);

export const syncOperationStatusSchema = z.enum([
  'pending',
  'in_flight',
  'failed',
  'applied',
]);

export const syncOperationSchema = z.object({
  id: z.string(),
  entityType: syncEntityTypeSchema,
  entityId: z.string(),
  operationType: syncOperationTypeSchema,
  localVersion: z.number().int().nonnegative(),
  timestamp: z.string(),
  idempotencyKey: z.string(),
  payload: z.record(z.string(), z.unknown()).nullable().optional(),
  status: syncOperationStatusSchema,
  retryCount: z.number().int().nonnegative(),
  lastError: z.string().optional(),
  ownerUserId: z.string().nullable().optional(),
});

export const syncOperationListSchema = z.array(syncOperationSchema);

export const syncConnectionStatusSchema = z.enum([
  'local_only',
  'backend_not_configured',
  'backend_not_connected',
  'waiting_for_auth',
  'offline',
  'pending_changes',
  'syncing',
  'synced',
  'sync_failed',
  'conflict_attention',
  'sync_unavailable',
]);

export const syncCheckpointSchema = z.object({
  backendConnected: z.boolean().default(false),
  connectionStatus: syncConnectionStatusSchema,
  lastSyncAttemptAt: z.string().nullable(),
  lastSuccessfulSyncAt: z.string().nullable(),
  pendingOperationCount: z.number().int().nonnegative(),
  failedOperationCount: z.number().int().nonnegative(),
  lastError: z.string().nullable(),
});

export const conflictResolutionPolicySchema = z.enum([
  'PRESERVE_LOCAL',
  'PRESERVE_REMOTE',
  'LAST_WRITE_WINS',
  'IMMUTABLE_LOG',
  'MERGE_SCHEDULES',
  'MANUAL_REVIEW',
]);

export const conflictRecordSchema = z.object({
  id: z.string(),
  entityType: syncEntityTypeSchema,
  entityId: z.string(),
  localVersion: z.number().int().nonnegative(),
  remoteVersion: z.number().int().nonnegative(),
  conflictType: z.string(),
  resolutionPolicy: conflictResolutionPolicySchema,
  resolvedAt: z.string(),
  resolutionSummary: z.string(),
});

export const conflictRecordListSchema = z.array(conflictRecordSchema);
