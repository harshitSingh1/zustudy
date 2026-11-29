import type { StudentPersonalizationProfile } from '@/types/domain';

export const PRO_WELCOME_FRAME = 'frame_golden_elite' as const;

/** Only a confirmed membership for the same account may change the avatar. */
export function resolveProWelcomeProfile(
  profile: StudentPersonalizationProfile,
  membership: { userId: string; isPro: boolean; isHydrated: boolean },
): StudentPersonalizationProfile {
  if (!membership.isHydrated || membership.userId !== profile.userId) return profile;
  if (!membership.isPro) {
    return profile.avatar.frameId === PRO_WELCOME_FRAME
      ? { ...profile, avatar: { ...profile.avatar, frameId: 'frame_starter_ring' } }
      : profile;
  }
  if (profile.proWelcomeFrameApplied) return profile;
  return {
    ...profile,
    proWelcomeFrameApplied: true,
    avatar: { ...profile.avatar, frameId: PRO_WELCOME_FRAME },
  };
}
