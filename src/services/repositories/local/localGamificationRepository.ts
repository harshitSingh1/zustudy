import { DEMO_USER_ID } from '@/lib/constants/app';
import { getLatestAuthenticatedUserName } from '@/services/auth/authService';
import { createDefaultPersonalizationProfile } from '@/services/gamification/rewardEngine';
import {
  isValidRealName,
  resolveStudentDisplayName,
} from '@/services/profile/profileCompletion';
import type { GamificationRepository } from '@/services/repositories/interfaces/GamificationRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type {
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  UnlockedAchievementRecord,
  UnlockedRewardRecord,
  XpTransactionRecord,
} from '@/types/domain';

export interface LocalGamificationRepositoryDeps {
  ledgerStore: VersionedStore<XpTransactionRecord[]>;
  achievementsStore: VersionedStore<UnlockedAchievementRecord[]>;
  rewardsStore: VersionedStore<UnlockedRewardRecord[]>;
  profileStore: VersionedStore<StudentPersonalizationProfile>;
  onboardingProfileStore: VersionedStore<StudentOnboardingProfile>;
}

export function createLocalGamificationRepository(
  deps: LocalGamificationRepositoryDeps,
): GamificationRepository {
  return {
    async getLedger(userId = DEMO_USER_ID): Promise<XpTransactionRecord[]> {
      const stored = deps.ledgerStore.read();
      if (!stored) return [];
      const seen = new Set<string>();
      const deduplicated: XpTransactionRecord[] = [];
      for (const tx of stored) {
        if (!tx || !tx.eventId || seen.has(tx.eventId)) continue;
        if (userId && tx.userId && tx.userId !== userId) continue;
        seen.add(tx.eventId);
        deduplicated.push(tx);
      }
      return deduplicated;
    },

    async saveLedger(
      ledger: XpTransactionRecord[],
      userId = DEMO_USER_ID,
    ): Promise<XpTransactionRecord[]> {
      const seen = new Set<string>();
      const deduplicated: XpTransactionRecord[] = [];
      for (const tx of ledger) {
        if (!tx || !tx.eventId || seen.has(tx.eventId)) continue;
        seen.add(tx.eventId);
        deduplicated.push({ ...tx, userId: tx.userId || userId });
      }
      deps.ledgerStore.write(deduplicated);
      return deduplicated;
    },

    async getUnlockedAchievements(
      userId = DEMO_USER_ID,
    ): Promise<UnlockedAchievementRecord[]> {
      const stored = deps.achievementsStore.read();
      if (!stored) return [];
      const seen = new Set<string>();
      const deduplicated: UnlockedAchievementRecord[] = [];
      for (const item of stored) {
        if (!item || !item.achievementId || seen.has(item.achievementId)) {
          continue;
        }
        if (userId && item.userId && item.userId !== userId) continue;
        seen.add(item.achievementId);
        deduplicated.push(item);
      }
      return deduplicated;
    },

    async saveUnlockedAchievements(
      records: UnlockedAchievementRecord[],
      userId = DEMO_USER_ID,
    ): Promise<UnlockedAchievementRecord[]> {
      const seen = new Set<string>();
      const deduplicated: UnlockedAchievementRecord[] = [];
      for (const item of records) {
        if (!item || !item.achievementId || seen.has(item.achievementId)) {
          continue;
        }
        seen.add(item.achievementId);
        deduplicated.push({ ...item, userId: item.userId || userId });
      }
      deps.achievementsStore.write(deduplicated);
      return deduplicated;
    },

    async getUnlockedRewards(
      userId = DEMO_USER_ID,
    ): Promise<UnlockedRewardRecord[]> {
      const stored = deps.rewardsStore.read();
      if (!stored) return [];
      const seen = new Set<string>();
      const deduplicated: UnlockedRewardRecord[] = [];
      for (const item of stored) {
        if (!item || !item.rewardId || seen.has(item.rewardId)) continue;
        if (userId && item.userId && item.userId !== userId) continue;
        seen.add(item.rewardId);
        deduplicated.push(item);
      }
      return deduplicated;
    },

    async saveUnlockedRewards(
      records: UnlockedRewardRecord[],
      userId = DEMO_USER_ID,
    ): Promise<UnlockedRewardRecord[]> {
      const seen = new Set<string>();
      const deduplicated: UnlockedRewardRecord[] = [];
      for (const item of records) {
        if (!item || !item.rewardId || seen.has(item.rewardId)) continue;
        seen.add(item.rewardId);
        deduplicated.push({ ...item, userId: item.userId || userId });
      }
      deps.rewardsStore.write(deduplicated);
      return deduplicated;
    },

    async getPersonalizationProfile(
      userId = DEMO_USER_ID,
    ): Promise<StudentPersonalizationProfile> {
      const stored = deps.profileStore.read();
      const onboarding = deps.onboardingProfileStore.read();
      const latestAuthName = getLatestAuthenticatedUserName();

      const fallbackName = resolveStudentDisplayName({
        onboardingDisplayName: onboarding?.displayName,
        onboardingFullName: onboarding?.fullName,
        authFullName: latestAuthName,
        fallback: 'Student',
      });

      if (stored) {
        const effectiveDisplayName = isValidRealName(stored.displayName)
          ? stored.displayName.trim()
          : fallbackName;

        const next: StudentPersonalizationProfile = {
          ...createDefaultPersonalizationProfile(fallbackName),
          ...stored,
          displayName: effectiveDisplayName,
        };

        if (next.displayName !== stored.displayName) {
          deps.profileStore.write(next);
        }

        return next;
      }

      const initial = createDefaultPersonalizationProfile(fallbackName);
      initial.userId = userId;
      deps.profileStore.write(initial);
      return initial;
    },

    async savePersonalizationProfile(
      profile: StudentPersonalizationProfile,
    ): Promise<StudentPersonalizationProfile> {
      const next: StudentPersonalizationProfile = {
        ...profile,
        updatedAt: new Date().toISOString(),
      };
      deps.profileStore.write(next);
      return next;
    },

    async clearAll(): Promise<void> {
      deps.ledgerStore.clear();
      deps.achievementsStore.clear();
      deps.rewardsStore.clear();
      deps.profileStore.clear();
    },
  };
}
