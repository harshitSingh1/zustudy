import { DEMO_USER_ID } from '@/lib/constants/app';
import type { Id } from '@/types/common';
import type { OnboardingDraftRecord, StudentOnboardingProfile } from '@/types/onboarding';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { OnboardingRepository } from '@/services/repositories/interfaces/OnboardingRepository';
import { RepositoryError } from '@/services/repositories/errors';
import {
  onboardingDraftRecordSchema,
  studentOnboardingProfileSchema,
} from '@/lib/validation/onboarding';

export function createLocalOnboardingRepository(
  profileStore: VersionedStore<StudentOnboardingProfile>,
  draftStore: VersionedStore<OnboardingDraftRecord>,
): OnboardingRepository {
  return {
    async getProfile(userId: Id) {
      const stored = profileStore.read();
      if (!stored) return null;
      if (stored.userId === userId) return stored;
      if (userId === DEMO_USER_ID && !stored.userId.startsWith('usr-student-')) {
        return stored;
      }
      return null;
    },

    async saveProfile(profile: StudentOnboardingProfile) {
      const parsed = studentOnboardingProfileSchema.safeParse(profile);
      if (!parsed.success) {
        throw new RepositoryError(
          'validation',
          parsed.error.issues[0]?.message ?? 'onboarding.validation.profileInvalid',
        );
      }
      profileStore.write(parsed.data);
      return parsed.data;
    },

    async getDraft(userId: Id) {
      const stored = draftStore.read();
      if (!stored) return null;
      if (stored.userId === userId) return stored;
      if (userId === DEMO_USER_ID && !stored.userId.startsWith('usr-student-')) {
        return stored;
      }
      return null;
    },

    async saveDraft(draft: OnboardingDraftRecord) {
      const parsed = onboardingDraftRecordSchema.safeParse(draft);
      if (!parsed.success) {
        throw new RepositoryError(
          'validation',
          parsed.error.issues[0]?.message ?? 'onboarding.validation.draftInvalid',
        );
      }
      draftStore.write(parsed.data);
      return parsed.data;
    },

    async clearDraft(userId: Id) {
      const stored = draftStore.read();
      if (!stored || stored.userId === userId) {
        draftStore.clear();
      }
    },

    async completeOnboarding(profile: StudentOnboardingProfile, options) {
      const existing = profileStore.read();
      if (
        existing &&
        existing.userId === profile.userId &&
        existing.onboardingCompleted &&
        !options?.allowOverwriteCompleted
      ) {
        // Prevent duplicate accidental completion writes from overwriting the original completion timestamp
        draftStore.clear();
        return existing;
      }

      const now = new Date().toISOString();
      const completedProfile: StudentOnboardingProfile = {
        ...profile,
        onboardingCompleted: true,
        onboardingCompletedAt: existing?.onboardingCompletedAt ?? profile.onboardingCompletedAt ?? now,
        updatedAt: now,
      };

      const parsed = studentOnboardingProfileSchema.safeParse(completedProfile);
      if (!parsed.success) {
        throw new RepositoryError(
          'validation',
          parsed.error.issues[0]?.message ?? 'onboarding.validation.profileInvalid',
        );
      }

      profileStore.write(parsed.data);
      draftStore.clear();
      return parsed.data;
    },
  };
}
