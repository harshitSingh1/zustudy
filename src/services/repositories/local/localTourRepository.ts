import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isTourUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

export function generateTourUuid(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const STATUS_PRIORITY: Record<TourStatus, number> = {
  not_started: 0,
  in_progress: 1,
  skipped: 2,
  completed: 3,
};

/**
 * Deterministic conflict resolution between local and remote tour records:
 * 1. Terminal statuses ('completed' or 'skipped') are NEVER downgraded to 'not_started' or 'in_progress'.
 * 2. 'completed' always takes precedence over 'skipped' so completion history is never lost.
 * 3. For identical status, the more recent updatedAt timestamp wins while preserving earliest completedAt.
 */
export function selectPreferredTourRecord(
  local: TourProgressRecord,
  remote: TourProgressRecord,
): TourProgressRecord {
  const localPriority = STATUS_PRIORITY[local.status] ?? 0;
  const remotePriority = STATUS_PRIORITY[remote.status] ?? 0;

  if (local.status === 'completed' && remote.status !== 'completed') {
    return {
      ...local,
      id: isTourUuid(remote.id) ? remote.id : local.id,
      completedAt: local.completedAt ?? remote.completedAt ?? local.updatedAt,
    };
  }
  if (remote.status === 'completed' && local.status !== 'completed') {
    return {
      ...remote,
      completedAt: remote.completedAt ?? local.completedAt ?? remote.updatedAt,
    };
  }

  if (localPriority !== remotePriority) {
    const preferred = localPriority > remotePriority ? local : remote;
    return {
      ...preferred,
      id: isTourUuid(remote.id) ? remote.id : preferred.id,
    };
  }

  const localTime = Date.parse(local.updatedAt) || 0;
  const remoteTime = Date.parse(remote.updatedAt) || 0;
  const winner = remoteTime >= localTime ? remote : local;
  return {
    ...winner,
    id: isTourUuid(remote.id) ? remote.id : winner.id,
    completedAt: winner.completedAt ?? remote.completedAt ?? local.completedAt ?? null,
    skippedAt: winner.skippedAt ?? remote.skippedAt ?? local.skippedAt ?? null,
  };
}

function buildCompositeKey(
  userId: string,
  tourKey: TourKey,
  tourVersion: number,
): string {
  return `${userId}::${tourKey}::v${tourVersion}`;
}

function normalizeRecordId(id: string | undefined): string {
  return isTourUuid(id) ? id : generateTourUuid();
}

export function createLocalTourRepository(params: {
  progressStore: VersionedStore<TourProgressRecord[]>;
  eventsStore: VersionedStore<TourAnalyticsEventRecord[]>;
}): TourRepository {
  const { progressStore, eventsStore } = params;

  async function pushToRemote(record: TourProgressRecord): Promise<boolean> {
    if (!isSupabaseConfigured()) return false;
    if (!record.userId || record.userId === DEMO_USER_ID || !isTourUuid(record.userId)) {
      return false;
    }
    const client = getSupabaseClient();
    if (!client || typeof client.from !== 'function') return false;

    const validId = normalizeRecordId(record.id);

    try {
      const table = client.from('user_tour_progress') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<{ error: unknown }>;
      };
      const { error } = await table.upsert(
        {
          id: validId,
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
      if (error) {
        console.warn('[tour] Failed persisting user_tour_progress to Supabase:', error);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('[tour] Unexpected error persisting user_tour_progress to Supabase:', err);
      return false;
    }
  }

  async function syncWithRemote(
    userId: Id,
    localRecords: TourProgressRecord[],
  ): Promise<TourProgressRecord[]> {
    if (
      !isSupabaseConfigured() ||
      !userId ||
      userId === DEMO_USER_ID ||
      !isTourUuid(userId)
    ) {
      return localRecords;
    }
    const client = getSupabaseClient();
    if (!client || typeof client.from !== 'function') return localRecords;

    try {
      const { data, error } = await client
        .from('user_tour_progress')
        .select('*')
        .eq('user_id', userId);

      if (error) {
        console.warn('[tour] Failed reading user_tour_progress from Supabase:', error);
        return localRecords;
      }

      const mergedMap = new Map<string, TourProgressRecord>();
      const remoteKeyMap = new Map<string, TourProgressRecord>();

      for (const rec of localRecords) {
        if (rec.userId && rec.userId !== userId && rec.userId !== DEMO_USER_ID) {
          continue;
        }
        const normalizedLocal: TourProgressRecord = {
          ...rec,
          id: normalizeRecordId(rec.id),
          userId,
        };
        mergedMap.set(
          buildCompositeKey(userId, normalizedLocal.tourKey, normalizedLocal.tourVersion),
          normalizedLocal,
        );
      }

      const remoteRows = (data ?? []) as Array<{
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
          id: normalizeRecordId(row.id),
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
        remoteKeyMap.set(key, remoteRec);
        const existingLocal = mergedMap.get(key);
        if (!existingLocal) {
          mergedMap.set(key, remoteRec);
        } else {
          mergedMap.set(key, selectPreferredTourRecord(existingLocal, remoteRec));
        }
      }

      // Push any locally-completed or skipped records that are missing or behind on Supabase
      for (const [key, mergedRec] of mergedMap.entries()) {
        const remoteRec = remoteKeyMap.get(key);
        const localPriority = STATUS_PRIORITY[mergedRec.status] ?? 0;
        const remotePriority = remoteRec ? (STATUS_PRIORITY[remoteRec.status] ?? 0) : -1;
        if (
          (!remoteRec && (mergedRec.status === 'completed' || mergedRec.status === 'skipped')) ||
          localPriority > remotePriority
        ) {
          void pushToRemote(mergedRec);
        }
      }

      const mergedList = Array.from(mergedMap.values());
      progressStore.write(mergedList);
      return mergedList;
    } catch (err) {
      console.warn('[tour] Unexpected error hydrating user_tour_progress from Supabase:', err);
      return localRecords;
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

      // Never downgrade an already-terminal ('completed' or 'skipped') record to 'in_progress' or 'not_started'
      let resolvedStatus: TourStatus = input.status;
      if (existing) {
        if (existing.status === 'completed') {
          resolvedStatus = 'completed';
        } else if (
          existing.status === 'skipped' &&
          (input.status === 'not_started' || input.status === 'in_progress')
        ) {
          resolvedStatus = 'skipped';
        }
      }

      const nextRecord: TourProgressRecord = {
        id: normalizeRecordId(existing?.id),
        userId,
        tourKey: input.tourKey,
        tourVersion,
        status: resolvedStatus,
        currentStepId:
          input.currentStepId !== undefined
            ? input.currentStepId
            : existing?.currentStepId ?? null,
        startedAt:
          input.startedAt !== undefined
            ? input.startedAt
            : existing?.startedAt ??
              (resolvedStatus === 'in_progress' || resolvedStatus === 'completed'
                ? nowIso
                : null),
        completedAt:
          input.completedAt !== undefined
            ? input.completedAt
            : resolvedStatus === 'completed'
              ? existing?.completedAt ?? nowIso
              : existing?.completedAt ?? null,
        skippedAt:
          input.skippedAt !== undefined
            ? input.skippedAt
            : resolvedStatus === 'skipped'
              ? existing?.skippedAt ?? nowIso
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
