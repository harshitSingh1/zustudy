import { describe, expect, it } from 'vitest';
import { resolveProWelcomeProfile, PRO_WELCOME_FRAME } from '@/services/gamification/proWelcomeFrame';
import type { StudentPersonalizationProfile } from '@/types/domain';
const profile = (): StudentPersonalizationProfile => ({ userId: 'student-a', avatar: { frameId: 'frame_starter_ring' } } as StudentPersonalizationProfile);
const pro = { userId: 'student-a', isPro: true, isHydrated: true };
describe('Pro welcome avatar frame', () => {
  it('equips the existing Golden Elite reward once', () => {
    const result = resolveProWelcomeProfile(profile(), pro);
    expect(result.avatar.frameId).toBe(PRO_WELCOME_FRAME);
    expect(result.proWelcomeFrameApplied).toBe(true);
    expect(resolveProWelcomeProfile(result, pro)).toBe(result);
  });
  it('keeps the chosen replacement after refresh or renewal', () => {
    const result = resolveProWelcomeProfile(profile(), pro);
    const custom = { ...result, avatar: { ...result.avatar, frameId: 'frame_none' as const } };
    expect(resolveProWelcomeProfile(custom, pro)).toBe(custom);
  });
  it('does not equip for another account or before membership hydration', () => {
    const original = profile();
    expect(resolveProWelcomeProfile(original, { ...pro, userId: 'student-b' })).toBe(original);
    expect(resolveProWelcomeProfile(original, { ...pro, isHydrated: false })).toBe(original);
  });
  it('removes the membership frame when Pro expires', () => {
    const result = resolveProWelcomeProfile(profile(), pro);
    expect(resolveProWelcomeProfile(result, { ...pro, isPro: false }).avatar.frameId).toBe('frame_starter_ring');
  });
});
