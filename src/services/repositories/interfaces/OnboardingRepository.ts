import type { Id } from '@/types/common';
import type { OnboardingDraftRecord, StudentOnboardingProfile } from '@/types/onboarding';

export interface OnboardingRepository {
  getProfile(userId: Id): Promise<StudentOnboardingProfile | null>;
  saveProfile(profile: StudentOnboardingProfile): Promise<StudentOnboardingProfile>;
  getDraft(userId: Id): Promise<OnboardingDraftRecord | null>;
  saveDraft(draft: OnboardingDraftRecord): Promise<OnboardingDraftRecord>;
  clearDraft(userId: Id): Promise<void>;
  completeOnboarding(
    profile: StudentOnboardingProfile,
    options?: { allowOverwriteCompleted?: boolean },
  ): Promise<StudentOnboardingProfile>;
}
