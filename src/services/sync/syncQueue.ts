import type { SyncEntityType, SyncOperation, SyncOperationType } from '@/types/sync';

export interface EnqueueOperationOptions {
  entityType: SyncEntityType;
  entityId: string;
  operationType: SyncOperationType;
  payload?: Record<string, unknown> | null;
  localVersion?: number;
  ownerUserId?: string | null;
}

const ENTITY_DEPENDENCY_PRIORITY: Record<SyncEntityType, number> = {
  profile: 1,
  subject: 2,
  timetable: 3,
  study_session: 4,
  goal: 5,
  mission: 6,
  quiz_attempt: 7,
  mistake: 8,
  saved_question: 9,
  revision_schedule: 10,
  xp_transaction: 11,
  gamification_profile: 12,
  daily_subject_story: 13,
  notification_preference: 14,
  tour_state: 15,
};

/**
 * Orders outbox operations so parent entities (e.g. profile, subject, quiz_attempt)
 * are synchronized before child/dependent entities (e.g. timetable, study_session, mistake).
 * Within the same entity priority, preserves chronological creation order.
 */
export function orderSyncOperationsByDependency(
  operations: SyncOperation[],
): SyncOperation[] {
  return [...operations].sort((a, b) => {
    const prioA = ENTITY_DEPENDENCY_PRIORITY[a.entityType] ?? 99;
    const prioB = ENTITY_DEPENDENCY_PRIORITY[b.entityType] ?? 99;
    if (prioA !== prioB) {
      return prioA - prioB;
    }
    return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
  });
}

/**
 * Computes bounded exponential backoff in milliseconds for retryable sync errors.
 */
export function computeRetryBackoffMs(
  retryCount: number,
  baseDelayMs = 1000,
  maxDelayMs = 30000,
): number {
  const exp = Math.min(retryCount, 6);
  const raw = baseDelayMs * Math.pow(2, exp);
  return Math.min(maxDelayMs, raw);
}

/**
 * Coalesces repeated updates on the same entity to keep the outbox lightweight:
 * - CREATE followed by UPDATE => CREATE with updated payload
 * - UPDATE followed by UPDATE => single latest UPDATE
 * - CREATE followed by DELETE => remove operation entirely
 * - UPDATE followed by DELETE => DELETE
 */
export function coalesceSyncOperations(
  existing: SyncOperation[],
  newOp: SyncOperation,
): SyncOperation[] {
  const result: SyncOperation[] = [];
  let merged = false;

  for (const op of existing) {
    const sameOwner =
      (op.ownerUserId ?? null) === (newOp.ownerUserId ?? null);
    if (
      sameOwner &&
      op.entityType === newOp.entityType &&
      op.entityId === newOp.entityId
    ) {
      if (op.operationType === 'CREATE' && newOp.operationType === 'UPDATE') {
        result.push({
          ...op,
          timestamp: newOp.timestamp,
          localVersion: Math.max(op.localVersion, newOp.localVersion),
          payload: {
            ...(op.payload || {}),
            ...(newOp.payload || {}),
          },
          status: 'pending',
          lastError: undefined,
        });
        merged = true;
      } else if (op.operationType === 'CREATE' && newOp.operationType === 'DELETE') {
        // Entity created and deleted locally before ever reaching a remote server
        merged = true;
      } else if (op.operationType === 'UPDATE' && newOp.operationType === 'UPDATE') {
        result.push({
          ...newOp,
          localVersion: Math.max(op.localVersion + 1, newOp.localVersion),
          status: 'pending',
          lastError: undefined,
        });
        merged = true;
      } else if (op.operationType === 'UPDATE' && newOp.operationType === 'DELETE') {
        result.push(newOp);
        merged = true;
      } else {
        result.push(newOp);
        merged = true;
      }
    } else {
      result.push(op);
    }
  }

  if (!merged) {
    result.push(newOp);
  }

  return result;
}

export function createSyncOperation(
  options: EnqueueOperationOptions,
): SyncOperation {
  const now = new Date().toISOString();
  const id = `op_${options.entityType}_${options.entityId}_${Date.now()}`;
  const idempotencyKey = `idem_${options.entityType}_${options.entityId}_${options.operationType}_${now}`;

  return {
    id,
    entityType: options.entityType,
    entityId: options.entityId,
    operationType: options.operationType,
    localVersion: options.localVersion ?? 1,
    timestamp: now,
    idempotencyKey,
    payload: options.payload ?? null,
    status: 'pending',
    retryCount: 0,
    ownerUserId: options.ownerUserId ?? null,
  };
}
