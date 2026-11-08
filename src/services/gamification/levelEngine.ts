import type {
  LevelProgressionSnapshot,
  LevelUpCelebrationPayload,
  RankTierDefinition,
  RewardItemDefinition,
} from '@/types/domain';

export const MAX_GAMIFICATION_LEVEL = 100;

export const ALL_RANK_TIERS: RankTierDefinition[] = [
  {
    id: 'beginner',
    minLevel: 1,
    maxLevel: 4,
    name: 'Beginner',
    nameHi: 'शुरुआती (Beginner)',
    tagline: 'Starting your structured study journey',
    taglineHi: 'अपनी व्यवस्थित अध्ययन यात्रा की शुरुआत',
    accentColor: 'slate',
  },
  {
    id: 'explorer',
    minLevel: 5,
    maxLevel: 9,
    name: 'Explorer',
    nameHi: 'खोजकर्ता (Explorer)',
    tagline: 'Building daily habits across subjects',
    taglineHi: 'विषयों में दैनिक आदतों का निर्माण',
    accentColor: 'sky',
  },
  {
    id: 'learner',
    minLevel: 10,
    maxLevel: 19,
    name: 'Learner',
    nameHi: 'शिक्षार्थी (Learner)',
    tagline: 'Consistent focus and active recall',
    taglineHi: 'निरंतर फ़ोकस और सक्रिय रिवीजन',
    accentColor: 'teal',
  },
  {
    id: 'achiever',
    minLevel: 20,
    maxLevel: 29,
    name: 'Achiever',
    nameHi: 'साधक (Achiever)',
    tagline: 'Turning planned timetables into real mastery',
    taglineHi: 'योजनाबद्ध समय-सारणी को वास्तविक दक्षता में बदलना',
    accentColor: 'emerald',
  },
  {
    id: 'scholar',
    minLevel: 30,
    maxLevel: 39,
    name: 'Scholar',
    nameHi: 'विद्वान (Scholar)',
    tagline: 'Deep conceptual clarity and disciplined practice',
    taglineHi: 'गहरी वैचारिक स्पष्टता और अनुशासित अभ्यास',
    accentColor: 'indigo',
  },
  {
    id: 'expert',
    minLevel: 40,
    maxLevel: 49,
    name: 'Expert',
    nameHi: 'विशेषज्ञ (Expert)',
    tagline: 'High-accuracy problem solver',
    taglineHi: 'उच्च सटीकता के साथ प्रश्न हल करने वाले',
    accentColor: 'blue',
  },
  {
    id: 'master',
    minLevel: 50,
    maxLevel: 59,
    name: 'Master',
    nameHi: 'मास्टर (Master)',
    tagline: 'Relentless consistency and mistake mastery',
    taglineHi: 'अटूट निरंतरता और गलतियों पर पूर्ण नियंत्रण',
    accentColor: 'amber',
  },
  {
    id: 'champion',
    minLevel: 60,
    maxLevel: 74,
    name: 'Champion',
    nameHi: 'चैंपियन (Champion)',
    tagline: 'Top-tier exam readiness and stamina',
    taglineHi: 'शीर्ष-स्तरीय परीक्षा तैयारी और सहनशक्ति',
    accentColor: 'orange',
  },
  {
    id: 'elite_scholar',
    minLevel: 75,
    maxLevel: 89,
    name: 'Elite Scholar',
    nameHi: 'विशिष्ट विद्वान (Elite Scholar)',
    tagline: 'Extraordinary dedication across every subject',
    taglineHi: 'प्रत्येक विषय में असाधारण समर्पण',
    accentColor: 'rose',
  },
  {
    id: 'legend',
    minLevel: 90,
    maxLevel: 99,
    name: 'Legend',
    nameHi: 'किंवदंती (Legend)',
    tagline: 'Peak academic discipline and precision',
    taglineHi: 'शिखर शैक्षणिक अनुशासन और सटीकता',
    accentColor: 'amber',
  },
  {
    id: 'zustudy_grandmaster',
    minLevel: 100,
    maxLevel: 100,
    name: 'ZUSTUDY Grandmaster',
    nameHi: 'ZUSTUDY ग्रैंडमास्टर',
    tagline: 'Pinnacle of study mastery and lifelong learning',
    taglineHi: 'अध्ययन दक्षता और निरंतर सीखने का सर्वोच्च शिखर',
    accentColor: 'amber',
  },
];

/**
 * Deterministic cumulative XP threshold required to reach `level` (1..100).
 * - Level 1: 0 XP
 * - Level 2: 100 XP
 * - Level 3: 220 XP
 * - Level 4: 360 XP
 * - Level 5: 520 XP
 * Formula: For level L > 1, incremental XP from L-1 to L is `80 + 20 * (L - 1)`.
 */
export function getCumulativeXpForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_GAMIFICATION_LEVEL, Math.floor(level)));
  if (clamped <= 1) {
    return 0;
  }
  const steps = clamped - 1;
  // Sum_{k=1..steps} (80 + 20 * k) = 80 * steps + 20 * (steps * (steps + 1)) / 2
  return 80 * steps + 10 * steps * (steps + 1);
}

export function getRankForLevel(level: number): RankTierDefinition {
  const clamped = Math.max(1, Math.min(MAX_GAMIFICATION_LEVEL, Math.floor(level)));
  const matched = ALL_RANK_TIERS.find(
    (tier) => clamped >= tier.minLevel && clamped <= tier.maxLevel,
  );
  return matched ?? ALL_RANK_TIERS[0]!;
}

export function getNextRankForLevel(level: number): RankTierDefinition | null {
  const currentRank = getRankForLevel(level);
  const idx = ALL_RANK_TIERS.findIndex((r) => r.id === currentRank.id);
  if (idx === -1 || idx + 1 >= ALL_RANK_TIERS.length) {
    return null;
  }
  return ALL_RANK_TIERS[idx + 1] ?? null;
}

export function computeLevelFromTotalXp(totalXp: number): number {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let currentLevel = 1;
  for (let lvl = 2; lvl <= MAX_GAMIFICATION_LEVEL; lvl++) {
    if (safeXp >= getCumulativeXpForLevel(lvl)) {
      currentLevel = lvl;
    } else {
      break;
    }
  }
  return currentLevel;
}

export function computeLevelProgressionSnapshot(
  totalXp: number,
): LevelProgressionSnapshot {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const currentLevel = computeLevelFromTotalXp(safeXp);
  const isMaxLevel = currentLevel >= MAX_GAMIFICATION_LEVEL;
  const currentLevelStartXp = getCumulativeXpForLevel(currentLevel);
  const nextLevelRequiredXp = isMaxLevel
    ? currentLevelStartXp
    : getCumulativeXpForLevel(currentLevel + 1);

  const levelSpan = Math.max(1, nextLevelRequiredXp - currentLevelStartXp);
  const xpIntoCurrentLevel = Math.max(0, safeXp - currentLevelStartXp);
  const xpNeededForNextLevel = isMaxLevel
    ? 0
    : Math.max(0, nextLevelRequiredXp - safeXp);

  const progressPercentage = isMaxLevel
    ? 100
    : Math.min(100, Math.round((xpIntoCurrentLevel / levelSpan) * 100));

  return {
    currentLevel,
    maxLevel: MAX_GAMIFICATION_LEVEL,
    totalXp: safeXp,
    currentLevelStartXp,
    nextLevelRequiredXp,
    xpIntoCurrentLevel,
    xpNeededForNextLevel,
    progressPercentage,
    isMaxLevel,
    rank: getRankForLevel(currentLevel),
    nextRank: getNextRankForLevel(currentLevel),
  };
}

export function computePendingLevelUpCelebration(params: {
  totalXp: number;
  acknowledgedLevelUpLevel: number;
  newlyUnlockedRewards: RewardItemDefinition[];
}): LevelUpCelebrationPayload | null {
  const snapshot = computeLevelProgressionSnapshot(params.totalXp);
  const ackLevel = Math.max(1, Math.floor(params.acknowledgedLevelUpLevel || 1));
  if (snapshot.currentLevel <= ackLevel) {
    return null;
  }
  return {
    previousLevel: ackLevel,
    newLevel: snapshot.currentLevel,
    newRank: snapshot.rank,
    totalXp: snapshot.totalXp,
    newlyUnlockedRewards: params.newlyUnlockedRewards,
  };
}
