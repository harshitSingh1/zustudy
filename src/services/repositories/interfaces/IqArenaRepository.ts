import type { Id } from '@/types/common';
import type {
  IqArenaGameKey,
  IqArenaModeKey,
  IqArenaPersonalBestRecord,
  PersonalBestCandidateInput,
  PersonalBestUpsertResult,
} from '@/types/iqArena';

export interface IqArenaRepository {
  getPersonalBests(userId?: Id): Promise<IqArenaPersonalBestRecord[]>;
  getPersonalBestForMode(params: {
    userId?: Id;
    gameKey: IqArenaGameKey;
    modeKey: IqArenaModeKey;
    configurationKey?: string;
  }): Promise<IqArenaPersonalBestRecord | null>;
  evaluateAndUpsertPersonalBest(
    candidate: PersonalBestCandidateInput,
    userId?: Id,
  ): Promise<PersonalBestUpsertResult>;
  clearAll(): Promise<void>;
}
