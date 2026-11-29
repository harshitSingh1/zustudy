import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_CATALOGUE } from '@/services/gamification/achievementEngine';
import { questTier, rewardThreshold } from '@/services/gamification/questPresentation';
import type { RewardItemDefinition } from '@/types/domain';
describe('quest presentation', () => {
  it('places first steps before mastery challenges', () => {
    expect(questTier(ACHIEVEMENT_CATALOGUE.find(a=>a.id==='ach_first_step')!)).toBe('easy');
    expect(questTier(ACHIEVEMENT_CATALOGUE.find(a=>a.id==='ach_focus_champion')!)).toBe('hard');
  });
  it('orders XP and level milestones on the same XP scale and keeps Pro separate', () => {
    const threshold = (unlockRule: RewardItemDefinition['unlockRule']) => rewardThreshold({unlockRule} as RewardItemDefinition);
    expect(threshold({kind:'starter'})).toBe(0);
    expect(threshold({kind:'xp_threshold',requiredXp:100})).toBeLessThan(threshold({kind:'level_threshold',requiredLevel:5}));
    expect(threshold({kind:'achievement',achievementId:'a'})).toBeLessThan(threshold({kind:'pro'}));
  });
});
