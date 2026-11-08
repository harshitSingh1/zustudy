import type {
  Id,
  MissionHorizon,
  MissionInstance,
  MissionLifecycleStatus,
} from '@/types/domain';

export interface MissionRepository {
  getAllMissions(userId: Id): Promise<MissionInstance[]>;
  getMissionsForPeriod(
    userId: Id,
    horizon: MissionHorizon,
    periodKey: string,
  ): Promise<MissionInstance[]>;
  saveMissions(userId: Id, missions: MissionInstance[]): Promise<MissionInstance[]>;
  updateMissionStatus(
    userId: Id,
    missionId: Id,
    status: MissionLifecycleStatus,
  ): Promise<MissionInstance | null>;
  clearMissions(userId: Id): Promise<void>;
}
