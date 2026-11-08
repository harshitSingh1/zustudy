import type {
  StudentPersonalizationProfile,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  XpTransactionRecord,
} from '@/types/domain';

export interface GamificationRepository {
  getLedger(userId?: string): Promise<XpTransactionRecord[]>;
  saveLedger(
    ledger: XpTransactionRecord[],
    userId?: string,
  ): Promise<XpTransactionRecord[]>;

  getUnlockedAchievements(
    userId?: string,
  ): Promise<UnlockedAchievementRecord[]>;
  saveUnlockedAchievements(
    records: UnlockedAchievementRecord[],
    userId?: string,
  ): Promise<UnlockedAchievementRecord[]>;

  getUnlockedRewards(userId?: string): Promise<UnlockedRewardRecord[]>;
  saveUnlockedRewards(
    records: UnlockedRewardRecord[],
    userId?: string,
  ): Promise<UnlockedRewardRecord[]>;

  getPersonalizationProfile(
    userId?: string,
  ): Promise<StudentPersonalizationProfile>;
  savePersonalizationProfile(
    profile: StudentPersonalizationProfile,
  ): Promise<StudentPersonalizationProfile>;

  clearAll(userId?: string): Promise<void>;
}
