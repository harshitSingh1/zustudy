import type { ConsistencyRepository } from '@/services/repositories/interfaces/ConsistencyRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { getActiveStorageUserNamespace } from '@/services/storage/versionedStore';
import type {
  ComebackModeState,
  ConsistencyPreferences,
  MotivationalNotificationItem,
  StudentOnboardingProfile,
} from '@/types/domain';

export function createDefaultConsistencyPreferences(
  userId: string,
  profile?: StudentOnboardingProfile | null,
): ConsistencyPreferences {
  const availableDays =
    profile?.availability?.availableDays &&
    profile.availability.availableDays.length > 0
      ? [...profile.availability.availableDays].sort((a, b) => a - b)
      : [1, 2, 3, 4, 5, 6, 7];

  const allWeekdays = [1, 2, 3, 4, 5, 6, 7];
  const restDays = allWeekdays.filter((d) => !availableDays.includes(d));

  return {
    userId,
    thresholdMode: 'unconfigured',
    customThresholdMinutes: 25,
    preferredStudyDays: availableDays,
    restDays,
    comebackTriggerMissedDays: 3,
    dismissedRecommendationIds: [],
    notifiedEventKeys: [],
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultComebackModeState(
  userId: string,
): ComebackModeState {
  return {
    userId,
    status: 'inactive',
    activatedAtDate: null,
    dismissedForDate: null,
    durationEligibleDays: 3,
    targetReductionRatio: 0.5,
    comebackDailyTargetMinutes: 30,
    normalDailyTargetSnapshotMinutes: 60,
    eligibleDatesInWindow: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Durable outbox sync is only enabled for the active authenticated UUID.
 * Guest/local-only preferences remain in the local namespace.
 */
async function queueConsistencySnapshot(
  userId: string,
  moduleKey: 'consistency.preferences' | 'consistency.comeback',
  payload: Record<string, unknown>,
): Promise<void> {
  if (getActiveStorageUserNamespace() !== userId) return;
  try {
    const { syncEngine } = await import('@/services/sync/syncEngine');
    await syncEngine.trackMutation(
      'module_snapshot',
      moduleKey,
      'UPDATE',
      payload,
      1,
      userId,
    );
  } catch {
    // Local data remains available. A later reconciliation can retry it.
  }
}

export function createLocalConsistencyRepository(params: {
  preferencesStore: VersionedStore<ConsistencyPreferences>;
  comebackStore: VersionedStore<ComebackModeState>;
  notificationsStore: VersionedStore<MotivationalNotificationItem[]>;
  onboardingProfileStore: VersionedStore<StudentOnboardingProfile>;
}): ConsistencyRepository {
  const {
    preferencesStore,
    comebackStore,
    notificationsStore,
    onboardingProfileStore,
  } = params;

  return {
    async getPreferences(userId) {
      const stored = preferencesStore.read();
      if (stored && stored.userId === userId) {
        return stored;
      }
      const profile = onboardingProfileStore.read();
      const defaults = createDefaultConsistencyPreferences(userId, profile);
      preferencesStore.write(defaults);
      return defaults;
    },

    async savePreferences(userId, patch) {
      const current = await this.getPreferences(userId);
      const preferredStudyDays =
        patch.preferredStudyDays !== undefined
          ? [...new Set(patch.preferredStudyDays)]
              .filter((d) => d >= 1 && d <= 7)
              .sort((a, b) => a - b)
          : current.preferredStudyDays;

      const restDays =
        patch.restDays !== undefined
          ? [...new Set(patch.restDays)]
              .filter((d) => d >= 1 && d <= 7)
              .sort((a, b) => a - b)
          : [1, 2, 3, 4, 5, 6, 7].filter(
              (d) => !preferredStudyDays.includes(d),
            );

      const updated: ConsistencyPreferences = {
        ...current,
        ...patch,
        userId,
        preferredStudyDays,
        restDays,
        customThresholdMinutes: Math.max(
          5,
          Math.min(
            480,
            Math.round(
              patch.customThresholdMinutes ?? current.customThresholdMinutes,
            ),
          ),
        ),
        comebackTriggerMissedDays: Math.max(
          1,
          Math.min(
            14,
            Math.round(
              patch.comebackTriggerMissedDays ??
                current.comebackTriggerMissedDays,
            ),
          ),
        ),
        updatedAt: new Date().toISOString(),
      };
      preferencesStore.write(updated);
      await queueConsistencySnapshot(userId, 'consistency.preferences', updated as unknown as Record<string, unknown>);
      return updated;
    },

    async getComebackState(userId) {
      const stored = comebackStore.read();
      if (stored && stored.userId === userId) {
        return stored;
      }
      const defaults = createDefaultComebackModeState(userId);
      comebackStore.write(defaults);
      return defaults;
    },

    async saveComebackState(userId, state) {
      const updated: ComebackModeState = {
        ...state,
        userId,
        updatedAt: new Date().toISOString(),
      };
      comebackStore.write(updated);
      await queueConsistencySnapshot(userId, 'consistency.comeback', updated as unknown as Record<string, unknown>);
      return updated;
    },

    async getNotifications() {
      return notificationsStore.read() ?? [];
    },

    async saveNotifications(_userId, items) {
      const trimmed = items.slice(0, 30);
      notificationsStore.write(trimmed);
      return trimmed;
    },

    async resetAll(userId) {
      const profile = onboardingProfileStore.read();
      preferencesStore.write(
        createDefaultConsistencyPreferences(userId, profile),
      );
      comebackStore.write(createDefaultComebackModeState(userId));
      notificationsStore.write([]);
    },
  };
}
