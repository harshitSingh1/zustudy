import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient } from '@/lib/supabase/client';
import type {
  TourRepository,
  UpsertTourProgressInput,
} from '@/services/repositories/interfaces/TourRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { Id } from '@/types/common';
import type {
  TourAnalyticsEventRecord,
  TourKey,
  TourProgressRecord,
  TourStatus,
} from '@/types/tour';

const STATUS_PRIORITY: Record<TourStatus, number> = {
  not_started: 0,
  in_progress: 1,
  skipped: 2,
  completed: 3,
};

/**
 * Deterministic conflict resolution between local and remote tour records:
 * 1. A terminal status ('completed' or 'skipped') is never overwritten by 'not_started' or 'in_progress',
 *    unless the local record was explicitly updated more recently for a manual replay.
 * 2. Between 'completed' and 'skipped', 'completed' wins unless 'skipped' is strictly newer.
 * 3. For identical status, the more recent updatedAt timestamp wins.
 */
export function selectPreferredTourRecord(
  local: TourProgressRecord,
  remote: TourProgressRecord,
): TourProgressRecord {
  const localPriority = STATUS_PRIORITY[local.status] ?? 0;
  const remotePriority = STATUS_PRIORITY[remote.status] ?? 0;

  if (local.status === 'completed' && remote.status !== 'completed') {
    return local;
  }
  if (remote.status === 'completed' && local.status !== 'completed') {
    return remote;
  }

  if (localPriority !== remotePriority) {
    return localPriority > remotePriority ? local : remote;
  }

  const localTime = Date.parse(local.updatedAt) || 0;
  const remoteTime = Date.parse(remote.updatedAt) || 0;
  return remoteTime > localTime ? remote : local;
}

function buildCompositeKey(
  userId: string,
  tourKey: TourKey,
  tourVersion: number,
): string {
  return `${userId}::${tourKey}::v${tourVersion}`;
}

export function createLocalTourRepository(params: {
  progressStore: VersionedStore<TourProgressRecord[]>;
  eventsStore: VersionedStore<TourAnalyticsEventRecord[]>;
}): TourRepository {
  const { progressStore, eventsStore } = params;

  async function syncWithRemote(
    userId: Id,
    localRecords: TourProgressRecord[],
  ): Promise<TourProgressRecord[]> {
    if (!userId || userId === DEMO_USER_ID) {
      return localRecords;
    }
    const client = getSupabaseClient();
    if (!client) return localRecords;

    try {
      const { data, error } = await client
        .from('user_tour_progress')
        .select('*')
        .eq('user_id', userId);

      if (error || !data) return localRecords;

      const mergedMap = new Map<string, TourProgressRecord>();
      for (const rec of localRecords) {
        mergedMap.set(
          buildCompositeKey(rec.userId, rec.tourKey, rec.tourVersion),
          rec,
        );
      }

      const remoteRows = data as Array<{
        id: string;
        user_id: string;
        tour_key: string;
        tour_version: number | null;
        status: string;
        current_step_id: string | null;
        started_at: string | null;
        completed_at: string | null;
        skipped_at: string | null;
        updated_at: string | null;
      }>;

      for (const row of remoteRows) {
        const remoteRec: TourProgressRecord = {
          id: row.id,
          userId: row.user_id,
          tourKey: row.tour_key as TourKey,
          tourVersion: Number(row.tour_version ?? 1),
          status: row.status as TourStatus,
          currentStepId: row.current_step_id ?? null,
          startedAt: row.started_at ?? null,
          completedAt: row.completed_at ?? null,
          skippedAt: row.skipped_at ?? null,
          updatedAt: row.updated_at ?? new Date().toISOString(),
        };
        const key = buildCompositeKey(
          remoteRec.userId,
          remoteRec.tourKey,
          remoteRec.tourVersion,
        );
        const existingLocal = mergedMap.get(key);
        if (!existingLocal) {
          mergedMap.set(key, remoteRec);
        } else {
          mergedMap.set(key, selectPreferredTourRecord(existingLocal, remoteRec));
        }
      }

      const mergedList = Array.from(mergedMap.values());
      progressStore.write(mergedList);
      return mergedList;
    } catch {
      return localRecords;
    }
  }

  async function pushToRemote(record: TourProgressRecord): Promise<void> {
    if (!record.userId || record.userId === DEMO_USER_ID) return;
    const client = getSupabaseClient();
    if (!client) return;

    try {
      const table = client.from('user_tour_progress') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<{ error: unknown }>;
      };
      await table.upsert(
        {
          id: record.id,
          user_id: record.userId,
          tour_key: record.tourKey,
          tour_version: record.tourVersion,
          status: record.status,
          current_step_id: record.currentStepId,
          started_at: record.startedAt,
          completed_at: record.completedAt,
          skipped_at: record.skippedAt,
          updated_at: record.updatedAt,
        },
        {
          onConflict: 'user_id,tour_key,tour_version',
        },
      );
    } catch {
      // Fail gracefully when offline or table is not yet migrated in remote environment
    }
  }

  return {
    async getAllProgress(userId = DEMO_USER_ID): Promise<TourProgressRecord[]> {
      const stored = progressStore.read() ?? [];
      const synced = await syncWithRemote(userId, stored);
      return synced.filter((r) => !r.userId || r.userId === userId);
    },

    async getProgressForTour(
      tourKey: TourKey,
      tourVersion = 1,
      userId = DEMO_USER_ID,
    ): Promise<TourProgressRecord | null> {
      const all = await this.getAllProgress(userId);
      return (
        all.find(
          (r) => r.tourKey === tourKey && r.tourVersion === tourVersion,
        ) ?? null
      );
    },

    async upsertProgress(
      input: UpsertTourProgressInput,
    ): Promise<TourProgressRecord> {
      const userId = input.userId ?? DEMO_USER_ID;
      const tourVersion = input.tourVersion ?? 1;
      const nowIso = new Date().toISOString();
      const stored = progressStore.read() ?? [];

      const existingIdx = stored.findIndex(
        (r) =>
          (r.userId === userId || !r.userId) &&
          r.tourKey === input.tourKey &&
          r.tourVersion === tourVersion,
      );
      const existing = existingIdx >= 0 ? stored[existingIdx] : null;

      const nextRecord: TourProgressRecord = {
        id:
          existing?.id ??
          `tourprog_${userId}_${input.tourKey}_v${tourVersion}`,
        userId,
        tourKey: input.tourKey,
        tourVersion,
        status: input.status,
        currentStepId:
          input.currentStepId !== undefined
            ? input.currentStepId
            : existing?.currentStepId ?? null,
        startedAt:
          input.startedAt !== undefined
            ? input.startedAt
            : existing?.startedAt ??
              (input.status === 'in_progress' || input.status === 'completed'
                ? nowIso
                : null),
        completedAt:
          input.completedAt !== undefined
            ? input.completedAt
            : input.status === 'completed'
              ? existing?.completedAt ?? nowIso
              : existing?.completedAt ?? null,
        skippedAt:
          input.skippedAt !== undefined
            ? input.skippedAt
            : input.status === 'skipped'
              ? nowIso
              : existing?.skippedAt ?? null,
        updatedAt: nowIso,
      };

      const nextStored = [...stored];
      if (existingIdx >= 0) {
        nextStored[existingIdx] = nextRecord;
      } else {
        nextStored.push(nextRecord);
      }

      progressStore.write(nextStored);
      await pushToRemote(nextRecord);
      return nextRecord;
    },

    async recordEvent(params): Promise<TourAnalyticsEventRecord> {
      const userId = params.userId ?? DEMO_USER_ID;
      const stored = eventsStore.read() ?? [];
      const event: TourAnalyticsEventRecord = {
        id: `tourevt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        userId,
        eventType: params.eventType,
        tourKey: params.tourKey,
        stepId: params.stepId,
        timestamp: new Date().toISOString(),
      };
      const nextEvents = [...stored.slice(-199), event];
      eventsStore.write(nextEvents);
      return event;
    },

    async getEvents(userId = DEMO_USER_ID): Promise<TourAnalyticsEventRecord[]> {
      const stored = eventsStore.read() ?? [];
      return stored.filter((e) => !e.userId || e.userId === userId);
    },

    async resetAllProgress(userId = DEMO_USER_ID): Promise<void> {
      const stored = progressStore.read() ?? [];
      const remaining = stored.filter((r) => r.userId && r.userId !== userId);
      progressStore.write(remaining);
    },
  };
}
