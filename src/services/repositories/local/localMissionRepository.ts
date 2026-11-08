import type { MissionRepository } from '@/services/repositories/interfaces/MissionRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type {
  MissionHorizon,
  MissionInstance,
  MissionLifecycleStatus,
} from '@/types/domain';

export function createLocalMissionRepository(
  missionsStore: VersionedStore<MissionInstance[]>,
): MissionRepository {
  return {
    async getAllMissions(userId) {
      const all = missionsStore.read() ?? [];
      return all.filter((m) => m.userId === userId);
    },

    async getMissionsForPeriod(
      userId,
      horizon: MissionHorizon,
      periodKey: string,
    ) {
      const all = missionsStore.read() ?? [];
      return all.filter(
        (m) =>
          m.userId === userId &&
          m.horizon === horizon &&
          m.periodKey === periodKey,
      );
    },

    async saveMissions(userId, missions) {
      const all = missionsStore.read() ?? [];
      const otherUsers = all.filter((m) => m.userId !== userId);
      const currentUserExisting = all.filter((m) => m.userId === userId);

      const byId = new Map<string, MissionInstance>();
      for (const m of currentUserExisting) {
        byId.set(m.id, m);
      }
      for (const m of missions) {
        byId.set(m.id, m);
      }

      const merged = Array.from(byId.values());
      missionsStore.write([...otherUsers, ...merged]);
      return merged;
    },

    async updateMissionStatus(
      userId,
      missionId,
      status: MissionLifecycleStatus,
    ) {
      const all = missionsStore.read() ?? [];
      const idx = all.findIndex(
        (m) => m.userId === userId && m.id === missionId,
      );
      if (idx < 0) return null;

      const now = new Date().toISOString();
      const existing = all[idx];
      const updated: MissionInstance = {
        ...existing,
        status,
        completedAt:
          status === 'completed'
            ? existing.completedAt ?? now
            : existing.completedAt,
        updatedAt: now,
      };

      const next = [...all];
      next[idx] = updated;
      missionsStore.write(next);
      return updated;
    },

    async clearMissions(userId) {
      const all = missionsStore.read() ?? [];
      missionsStore.write(all.filter((m) => m.userId !== userId));
    },
  };
}
