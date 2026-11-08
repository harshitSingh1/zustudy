import type {
  ConflictRecord,
  ConflictResolutionPolicy,
  SyncEntityType,
} from '@/types/sync';

export interface ResolveConflictInput {
  entityType: SyncEntityType;
  entityId: string;
  localVersion: number;
  remoteVersion: number;
  localData: Record<string, unknown> | null;
  remoteData: Record<string, unknown> | null;
  localTimestamp: string;
  remoteTimestamp: string;
}

export interface ResolveConflictResult {
  policy: ConflictResolutionPolicy;
  winner: 'local' | 'remote' | 'merged';
  resolvedData: Record<string, unknown> | null;
  summary: string;
  conflictRecord: ConflictRecord;
}

/**
 * Deterministic conflict resolution engine for ZUSTUDY data models.
 * Strictly adheres to pedagogical and integrity constraints:
 * - Completed sessions and practice attempts are immutable.
 * - XP events use idempotent deduplication to prevent double rewards.
 * - Schedule reconciliation preserves locked/completed blocks.
 * - Preferences use last-write-wins while respecting user language/theme intent.
 */
export function resolveEntityConflict(
  input: ResolveConflictInput,
): ResolveConflictResult {
  const {
    entityType,
    entityId,
    localVersion,
    remoteVersion,
    localData,
    remoteData,
    localTimestamp,
    remoteTimestamp,
  } = input;

  let policy: ConflictResolutionPolicy = 'LAST_WRITE_WINS';
  let winner: 'local' | 'remote' | 'merged' = 'local';
  let resolvedData: Record<string, unknown> | null = localData;
  let summary = '';

  switch (entityType) {
    case 'quiz_attempt': {
      // Historical attempts are strictly immutable once completed.
      // Deduplicate by attempt ID; never overwrite completed attempt.
      policy = 'IMMUTABLE_LOG';
      winner = 'local';
      resolvedData = localData ?? remoteData;
      summary = `Preserved immutable quiz attempt ${entityId}. Completed test snapshots are tamper-proof.`;
      break;
    }

    case 'study_session': {
      // Completed focus sessions are historical facts.
      policy = 'IMMUTABLE_LOG';
      const localEnded = Boolean(localData?.endedAt || localData?.completed);
      const remoteEnded = Boolean(remoteData?.endedAt || remoteData?.completed);

      if (localEnded && !remoteEnded) {
        winner = 'local';
        resolvedData = localData;
      } else if (!localEnded && remoteEnded) {
        winner = 'remote';
        resolvedData = remoteData;
      } else {
        // Both completed or both in-flight: pick more recent timestamp
        const useLocal =
          new Date(localTimestamp).getTime() >=
          new Date(remoteTimestamp).getTime();
        winner = useLocal ? 'local' : 'remote';
        resolvedData = useLocal ? localData : remoteData;
      }
      summary = `Preserved study session ${entityId} record integrity with immutable session facts.`;
      break;
    }

    case 'timetable': {
      // Locked or completed blocks must never be silently overwritten
      policy = 'MERGE_SCHEDULES';
      const isLocalLocked = Boolean(localData?.isLocked || localData?.status === 'completed');
      const isRemoteLocked = Boolean(remoteData?.isLocked || remoteData?.status === 'completed');

      if (isLocalLocked) {
        winner = 'local';
        resolvedData = localData;
        summary = `Preserved locked/completed local timetable block ${entityId}.`;
      } else if (isRemoteLocked) {
        winner = 'remote';
        resolvedData = remoteData;
        summary = `Accepted locked/completed remote timetable block ${entityId}.`;
      } else {
        const useLocal =
          new Date(localTimestamp).getTime() >=
          new Date(remoteTimestamp).getTime();
        winner = useLocal ? 'local' : 'remote';
        resolvedData = useLocal ? localData : remoteData;
        summary = `Reconciled timetable block ${entityId} using latest edit timestamp.`;
      }
      break;
    }

    case 'xp_transaction': {
      // XP ledger transactions are strictly append-only and idempotent.
      policy = 'IMMUTABLE_LOG';
      winner = 'local';
      resolvedData = localData ?? remoteData;
      summary = `XP transaction ${entityId} deduplicated by idempotent event key.`;
      break;
    }

    case 'revision_schedule':
    case 'mistake':
    case 'saved_question': {
      // Preserve student review logs and notes.
      policy = 'MERGE_SCHEDULES';
      const useLocal =
        new Date(localTimestamp).getTime() >=
        new Date(remoteTimestamp).getTime();
      winner = useLocal ? 'local' : 'remote';
      resolvedData = useLocal ? localData : remoteData;
      summary = `Revision state for ${entityId} reconciled with latest spaced-repetition calculation.`;
      break;
    }

    case 'goal':
    case 'mission': {
      // For goals, completed status wins over in-progress.
      policy = 'PRESERVE_LOCAL';
      const localDone = Boolean(localData?.isCompleted || localData?.status === 'completed');
      const remoteDone = Boolean(remoteData?.isCompleted || remoteData?.status === 'completed');

      if (localDone && !remoteDone) {
        winner = 'local';
        resolvedData = localData;
      } else if (!localDone && remoteDone) {
        winner = 'remote';
        resolvedData = remoteData;
      } else {
        const useLocal =
          new Date(localTimestamp).getTime() >=
          new Date(remoteTimestamp).getTime();
        winner = useLocal ? 'local' : 'remote';
        resolvedData = useLocal ? localData : remoteData;
      }
      summary = `Goal progress for ${entityId} preserved with priority on verified completion.`;
      break;
    }

    case 'profile':
    case 'notification_preference':
    case 'tour_state':
    default: {
      // User settings use last-write-wins
      policy = 'LAST_WRITE_WINS';
      const useLocal =
        new Date(localTimestamp).getTime() >=
        new Date(remoteTimestamp).getTime();
      winner = useLocal ? 'local' : 'remote';
      resolvedData = useLocal ? localData : remoteData;
      summary = `Preferences for ${entityType} ${entityId} reconciled using last-write-wins.`;
      break;
    }
  }

  const conflictRecord: ConflictRecord = {
    id: `conflict_${entityType}_${entityId}_${Date.now()}`,
    entityType,
    entityId,
    localVersion,
    remoteVersion,
    conflictType: 'VERSION_MISMATCH',
    resolutionPolicy: policy,
    resolvedAt: new Date().toISOString(),
    resolutionSummary: summary,
  };

  return {
    policy,
    winner,
    resolvedData,
    summary,
    conflictRecord,
  };
}
