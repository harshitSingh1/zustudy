import { DEMO_USER_ID } from '@/lib/constants/app';
import { getSupabaseClient } from '@/lib/supabase/client';
import type { IqArenaRepository } from '@/services/repositories/interfaces/IqArenaRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { Id } from '@/types/common';
import type {
  IqArenaGameKey,
  IqArenaModeKey,
  IqArenaPersonalBestRecord,
  PersonalBestCandidateInput,
  PersonalBestUpsertResult,
} from '@/types/iqArena';

/**
 * Deterministic comparison rule to decide whether a newly completed run beats
 * an existing personal best record:
 * - Speed Math Time Attack: highest score -> highest accuracy -> lowest avg time ms
 * - Speed Math Endless Survival: highest streak -> highest score
 * - Sequence Rush: highest round (bestLevel) -> highest score
 * - Pattern Forge: highest streak -> highest level -> highest score
 * - Grid Recall: highest round (bestLevel) -> highest score
 */
export function isCandidateBetterPersonalBest(
  candidate: PersonalBestCandidateInput,
  existing: IqArenaPersonalBestRecord | null,
): boolean {
  if (!existing) {
    return (
      candidate.score > 0 ||
      candidate.streak > 0 ||
      (candidate.level ?? 0) > 0
    );
  }

  if (
    candidate.gameKey === 'speed_math' &&
    candidate.modeKey === 'time_attack'
  ) {
    if (candidate.score !== existing.bestScore) {
      return candidate.score > existing.bestScore;
    }
    const candAcc = candidate.accuracy ?? 0;
    const existAcc = existing.bestAccuracy ?? 0;
    if (Math.abs(candAcc - existAcc) > 0.01) {
      return candAcc > existAcc;
    }
    if (
      candidate.timeMs != null &&
      existing.bestTimeMs != null &&
      candidate.timeMs > 0 &&
      existing.bestTimeMs > 0
    ) {
      return candidate.timeMs < existing.bestTimeMs;
    }
    return false;
  }

  if (
    candidate.gameKey === 'speed_math' &&
    candidate.modeKey === 'endless_survival'
  ) {
    if (candidate.streak !== existing.bestStreak) {
      return candidate.streak > existing.bestStreak;
    }
    return candidate.score > existing.bestScore;
  }

  if (
    candidate.gameKey === 'word_hunt' ||
    candidate.gameKey === 'grid_recall' ||
    candidate.gameKey === 'sequence_rush'
  ) {
    const candLevel = candidate.level ?? 0;
    const existLevel = existing.bestLevel ?? 0;
    if (candLevel !== existLevel) {
      return candLevel > existLevel;
    }
    if (candidate.score !== existing.bestScore) {
      return candidate.score > existing.bestScore;
    }
    return candidate.streak > existing.bestStreak;
  }

  if (candidate.gameKey === 'pattern_forge') {
    if (candidate.streak !== existing.bestStreak) {
      return candidate.streak > existing.bestStreak;
    }
    const candLevel = candidate.level ?? 0;
    const existLevel = existing.bestLevel ?? 0;
    if (candLevel !== existLevel) {
      return candLevel > existLevel;
    }
    return candidate.score > existing.bestScore;
  }

  return candidate.score > existing.bestScore;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | null | undefined): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function generateUuid(): string {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function buildRecordCompositeKey(params: {
  userId: string;
  gameKey: IqArenaGameKey;
  modeKey: IqArenaModeKey;
  configurationKey: string;
}): string {
  return `${params.userId}::${params.gameKey}::${params.modeKey}::${params.configurationKey}`;
}

export function createLocalIqArenaRepository(
  personalBestsStore: VersionedStore<IqArenaPersonalBestRecord[]>,
): IqArenaRepository {
  async function syncRemotePersonalBests(
    userId: Id,
    localRecords: IqArenaPersonalBestRecord[],
  ): Promise<IqArenaPersonalBestRecord[]> {
    if (!userId || userId === DEMO_USER_ID) {
      return localRecords;
    }
    const client = getSupabaseClient();
    if (!client) return localRecords;

    try {
      const { data, error } = await client
        .from('iq_arena_personal_bests')
        .select('*')
        .eq('user_id', userId);

      if (error || !data) return localRecords;

      const mergedMap = new Map<string, IqArenaPersonalBestRecord>();
      for (const rec of localRecords) {
        mergedMap.set(
          buildRecordCompositeKey({
            userId: rec.userId,
            gameKey: rec.gameKey,
            modeKey: rec.modeKey,
            configurationKey: rec.configurationKey,
          }),
          rec,
        );
      }

      const remoteRows = data as Array<{
        id: string;
        user_id: string;
        game_key: IqArenaPersonalBestRecord['gameKey'];
        mode_key: IqArenaPersonalBestRecord['modeKey'];
        configuration_key: string;
        best_score: number;
        best_streak: number;
        best_accuracy: number | null;
        best_time_ms: number | null;
        best_level: number | null;
        updated_at: string;
      }>;

      const remoteCompositeKeys = new Map<string, IqArenaPersonalBestRecord>();

      for (const row of remoteRows) {
        const remoteRecord: IqArenaPersonalBestRecord = {
          id: row.id,
          userId: row.user_id,
          gameKey: row.game_key,
          modeKey: row.mode_key,
          configurationKey: row.configuration_key,
          bestScore: row.best_score,
          bestStreak: row.best_streak,
          bestAccuracy: row.best_accuracy ?? undefined,
          bestTimeMs: row.best_time_ms ?? undefined,
          bestLevel: row.best_level ?? undefined,
          updatedAt: row.updated_at,
        };
        const key = buildRecordCompositeKey({
          userId: remoteRecord.userId,
          gameKey: remoteRecord.gameKey,
          modeKey: remoteRecord.modeKey,
          configurationKey: remoteRecord.configurationKey,
        });
        remoteCompositeKeys.set(key, remoteRecord);
        const existingLocal = mergedMap.get(key) ?? null;
        if (
          !existingLocal ||
          isCandidateBetterPersonalBest(
            {
              gameKey: remoteRecord.gameKey,
              modeKey: remoteRecord.modeKey,
              configurationKey: remoteRecord.configurationKey,
              score: remoteRecord.bestScore,
              streak: remoteRecord.bestStreak,
              accuracy: remoteRecord.bestAccuracy,
              timeMs: remoteRecord.bestTimeMs,
              level: remoteRecord.bestLevel,
            },
            existingLocal,
          )
        ) {
          mergedMap.set(key, remoteRecord);
        }
      }

      // Push any local records that are strictly better than or absent from remote
      const normalizedMerged: IqArenaPersonalBestRecord[] = [];
      for (const [key, rec] of mergedMap.entries()) {
        if (rec.userId !== userId) continue;
        const normalizedRec: IqArenaPersonalBestRecord = isValidUuid(rec.id)
          ? rec
          : { ...rec, id: generateUuid() };
        normalizedMerged.push(normalizedRec);
        const remoteRec = remoteCompositeKeys.get(key) ?? null;
        if (
          !remoteRec ||
          isCandidateBetterPersonalBest(
            {
              gameKey: normalizedRec.gameKey,
              modeKey: normalizedRec.modeKey,
              configurationKey: normalizedRec.configurationKey,
              score: normalizedRec.bestScore,
              streak: normalizedRec.bestStreak,
              accuracy: normalizedRec.bestAccuracy,
              timeMs: normalizedRec.bestTimeMs,
              level: normalizedRec.bestLevel,
            },
            remoteRec,
          )
        ) {
          await upsertRemotePersonalBest(normalizedRec);
        }
      }

      personalBestsStore.write(normalizedMerged);
      return normalizedMerged;
    } catch {
      return localRecords;
    }
  }

  async function upsertRemotePersonalBest(
    record: IqArenaPersonalBestRecord,
  ): Promise<void> {
    if (!record.userId || record.userId === DEMO_USER_ID) return;
    const client = getSupabaseClient();
    if (!client) return;

    const validId = isValidUuid(record.id) ? record.id : generateUuid();

    try {
      const table = client.from('iq_arena_personal_bests') as unknown as {
        upsert: (
          row: Record<string, unknown>,
          opts: { onConflict: string },
        ) => Promise<{ error: { message?: string; code?: string } | null }>;
      };
      const { error } = await table.upsert(
        {
          id: validId,
          user_id: record.userId,
          game_key: record.gameKey,
          mode_key: record.modeKey,
          configuration_key: record.configurationKey,
          best_score: record.bestScore,
          best_streak: record.bestStreak,
          best_accuracy: record.bestAccuracy ?? null,
          best_time_ms: record.bestTimeMs ?? null,
          best_level: record.bestLevel ?? null,
          updated_at: record.updatedAt,
        },
        {
          onConflict: 'user_id,game_key,mode_key,configuration_key',
        },
      );
      if (error) {
        console.warn(
          '[iqArena] Remote personal best sync warning:',
          error.code || error.message || 'unknown_error',
        );
      }
    } catch {
      // Fail gracefully when offline or table not yet migrated in remote environment
    }
  }

  return {
    async getPersonalBests(
      userId = DEMO_USER_ID,
    ): Promise<IqArenaPersonalBestRecord[]> {
      const stored = personalBestsStore.read() ?? [];
      const ownedLocal = stored.filter((r) =>
        userId === DEMO_USER_ID ? !r.userId || r.userId === DEMO_USER_ID : r.userId === userId,
      );
      const synced = await syncRemotePersonalBests(userId, ownedLocal);
      return synced.filter((r) =>
        userId === DEMO_USER_ID ? !r.userId || r.userId === DEMO_USER_ID : r.userId === userId,
      );
    },

    async getPersonalBestForMode(params): Promise<IqArenaPersonalBestRecord | null> {
      const userId = params.userId ?? DEMO_USER_ID;
      const all = await this.getPersonalBests(userId);
      const matches = all.filter(
        (r) =>
          r.gameKey === params.gameKey &&
          r.modeKey === params.modeKey &&
          (params.configurationKey === undefined ||
            r.configurationKey === params.configurationKey),
      );
      if (matches.length === 0) return null;

      // Return the best across matching records using our deterministic comparator
      let best = matches[0];
      for (let i = 1; i < matches.length; i += 1) {
        const candidate = matches[i];
        if (
          isCandidateBetterPersonalBest(
            {
              gameKey: candidate.gameKey,
              modeKey: candidate.modeKey,
              configurationKey: candidate.configurationKey,
              score: candidate.bestScore,
              streak: candidate.bestStreak,
              accuracy: candidate.bestAccuracy,
              timeMs: candidate.bestTimeMs,
              level: candidate.bestLevel,
            },
            best,
          )
        ) {
          best = candidate;
        }
      }
      return best;
    },

    async evaluateAndUpsertPersonalBest(
      candidate: PersonalBestCandidateInput,
      userId = DEMO_USER_ID,
    ): Promise<PersonalBestUpsertResult> {
      const stored = personalBestsStore.read() ?? [];
      const configKey = candidate.configurationKey || 'default';
      const existingIndex = stored.findIndex(
        (r) =>
          (r.userId === userId || !r.userId) &&
          r.gameKey === candidate.gameKey &&
          r.modeKey === candidate.modeKey &&
          r.configurationKey === configKey,
      );

      const existingRecord =
        existingIndex >= 0 ? stored[existingIndex] : null;

      // Also check overall mode personal best (across any configuration) for user display
      const overallExistingIndex = stored.findIndex(
        (r) =>
          (r.userId === userId || !r.userId) &&
          r.gameKey === candidate.gameKey &&
          r.modeKey === candidate.modeKey &&
          r.configurationKey === 'overall',
      );
      const overallExistingRecord =
        overallExistingIndex >= 0 ? stored[overallExistingIndex] : null;

      const beatsSpecificConfig = isCandidateBetterPersonalBest(
        candidate,
        existingRecord,
      );
      const beatsOverallMode = isCandidateBetterPersonalBest(
        candidate,
        overallExistingRecord,
      );

      const nowIso = new Date().toISOString();
      const nextStored = [...stored];
      let savedRecord: IqArenaPersonalBestRecord;

      if (beatsSpecificConfig) {
        savedRecord = {
          id: isValidUuid(existingRecord?.id)
            ? (existingRecord!.id as string)
            : generateUuid(),
          userId,
          gameKey: candidate.gameKey,
          modeKey: candidate.modeKey,
          configurationKey: configKey,
          bestScore: Math.max(0, Math.round(candidate.score)),
          bestStreak: Math.max(0, Math.round(candidate.streak)),
          bestAccuracy:
            candidate.accuracy != null
              ? Number(candidate.accuracy.toFixed(2))
              : null,
          bestTimeMs:
            candidate.timeMs != null ? Math.round(candidate.timeMs) : null,
          bestLevel:
            candidate.level != null ? Math.round(candidate.level) : null,
          updatedAt: nowIso,
        };

        if (existingIndex >= 0) {
          nextStored[existingIndex] = savedRecord;
        } else {
          nextStored.push(savedRecord);
        }
        await upsertRemotePersonalBest(savedRecord);
      } else {
        savedRecord = existingRecord ?? {
          id: generateUuid(),
          userId,
          gameKey: candidate.gameKey,
          modeKey: candidate.modeKey,
          configurationKey: configKey,
          bestScore: Math.max(0, Math.round(candidate.score)),
          bestStreak: Math.max(0, Math.round(candidate.streak)),
          bestAccuracy: candidate.accuracy ?? null,
          bestTimeMs: candidate.timeMs ?? null,
          bestLevel: candidate.level ?? null,
          updatedAt: nowIso,
        };
      }

      if (beatsOverallMode && configKey !== 'overall') {
        const overallRecord: IqArenaPersonalBestRecord = {
          id: isValidUuid(overallExistingRecord?.id)
            ? (overallExistingRecord!.id as string)
            : generateUuid(),
          userId,
          gameKey: candidate.gameKey,
          modeKey: candidate.modeKey,
          configurationKey: 'overall',
          bestScore: Math.max(0, Math.round(candidate.score)),
          bestStreak: Math.max(0, Math.round(candidate.streak)),
          bestAccuracy:
            candidate.accuracy != null
              ? Number(candidate.accuracy.toFixed(2))
              : null,
          bestTimeMs:
            candidate.timeMs != null ? Math.round(candidate.timeMs) : null,
          bestLevel:
            candidate.level != null ? Math.round(candidate.level) : null,
          updatedAt: nowIso,
        };
        if (overallExistingIndex >= 0) {
          nextStored[overallExistingIndex] = overallRecord;
        } else {
          nextStored.push(overallRecord);
        }
        await upsertRemotePersonalBest(overallRecord);
      }

      if (beatsSpecificConfig || beatsOverallMode) {
        personalBestsStore.write(nextStored);
      }

      const isNewBest = beatsSpecificConfig || beatsOverallMode;
      const xpAwarded = isNewBest
        ? 25
        : candidate.score > 0 || candidate.streak > 0 || (candidate.level ?? 0) > 0
          ? 10
          : 0;

      return {
        record: savedRecord,
        isNewBest,
        previousRecord: existingRecord,
        xpAwarded,
      };
    },

    async clearAll(): Promise<void> {
      personalBestsStore.clear();
    },
  };
}
