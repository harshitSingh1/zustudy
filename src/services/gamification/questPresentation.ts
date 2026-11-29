import type { AchievementDefinition, RewardItemDefinition } from '@/types/domain';
import { getCumulativeXpForLevel } from './levelEngine';
export const QUEST_TIERS = ['easy','medium','hard'] as const;
export type QuestTier = typeof QUEST_TIERS[number];
// Presentation only: never changes XP, unlock requirements or actual eligibility.
export function questTier(definition: AchievementDefinition): QuestTier {
  return definition.rarity === 'bronze' ? 'easy' : definition.rarity === 'silver' ? 'medium' : 'hard';
}
export function rewardThreshold(definition: RewardItemDefinition): number {
  const rule = definition.unlockRule;
  switch (rule.kind) {
    case 'starter': return 0;
    case 'xp_threshold': return rule.requiredXp;
    case 'level_threshold': return getCumulativeXpForLevel(rule.requiredLevel);
    case 'achievement': return Number.MAX_SAFE_INTEGER - 1;
    case 'pro': return Number.MAX_SAFE_INTEGER;
  }
}
