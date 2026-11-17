import type {
  LeagueTierDefinition,
  LeagueTierName,
  LeagueTierProgress,
} from '@/types/league';

export const INITIAL_LEAGUE_RATING = 400;
export const INITIAL_LEAGUE_TIER: LeagueTierName = 'Learner';
export const KNOCKOUT_MAX_POINTS_PER_QUESTION = 115; // 100 base + 15 very fast bonus
export const KNOCKOUT_BASE_CORRECT_POINTS = 100;
export const KNOCKOUT_VERY_FAST_BONUS_POINTS = 15; // <= 3000ms
export const KNOCKOUT_FAST_BONUS_POINTS = 10; // > 3000ms && <= 6000ms
export const KNOCKOUT_INCORRECT_PENALTY_POINTS = -25;
export const KNOCKOUT_UNANSWERED_POINTS = 0;

export const LEAGUE_TIER_DEFINITIONS: readonly LeagueTierDefinition[] = [
  {
    tier: 'Beginner',
    minRating: 0,
    maxRating: 200,
    colorHex: '#64748B',
    accentGradient: 'from-slate-500 to-slate-600',
    badgeTextClass: 'text-slate-600 dark:text-slate-300',
  },
  {
    tier: 'Novice',
    minRating: 201,
    maxRating: 399,
    colorHex: '#0EA5E9',
    accentGradient: 'from-sky-500 to-cyan-500',
    badgeTextClass: 'text-sky-600 dark:text-sky-300',
  },
  {
    tier: 'Learner',
    minRating: 400,
    maxRating: 599,
    colorHex: '#10B981',
    accentGradient: 'from-emerald-500 to-teal-500',
    badgeTextClass: 'text-emerald-600 dark:text-emerald-300',
  },
  {
    tier: 'Intermediate',
    minRating: 600,
    maxRating: 799,
    colorHex: '#3B82F6',
    accentGradient: 'from-blue-500 to-indigo-500',
    badgeTextClass: 'text-blue-600 dark:text-blue-300',
  },
  {
    tier: 'Advanced',
    minRating: 800,
    maxRating: 999,
    colorHex: '#6366F1',
    accentGradient: 'from-indigo-500 to-violet-500',
    badgeTextClass: 'text-indigo-600 dark:text-indigo-300',
  },
  {
    tier: 'Skilled',
    minRating: 1000,
    maxRating: 1249,
    colorHex: '#8B5CF6',
    accentGradient: 'from-violet-500 to-purple-600',
    badgeTextClass: 'text-violet-600 dark:text-violet-300',
  },
  {
    tier: 'Expert',
    minRating: 1250,
    maxRating: 1499,
    colorHex: '#EC4899',
    accentGradient: 'from-pink-500 to-rose-500',
    badgeTextClass: 'text-pink-600 dark:text-pink-300',
  },
  {
    tier: 'Professional',
    minRating: 1500,
    maxRating: 1799,
    colorHex: '#F97316',
    accentGradient: 'from-orange-500 to-amber-500',
    badgeTextClass: 'text-orange-600 dark:text-orange-300',
  },
  {
    tier: 'Master',
    minRating: 1800,
    maxRating: 2099,
    colorHex: '#EAB308',
    accentGradient: 'from-amber-400 to-yellow-500',
    badgeTextClass: 'text-amber-600 dark:text-amber-300',
  },
  {
    tier: 'Elite',
    minRating: 2100,
    maxRating: null,
    colorHex: '#EF4444',
    accentGradient: 'from-rose-500 via-amber-500 to-yellow-400',
    badgeTextClass: 'text-rose-600 dark:text-rose-300',
  },
] as const;

export function getLeagueTierDefinition(rating: number): LeagueTierDefinition {
  const clamped = Math.max(0, Math.round(rating));
  for (let i = LEAGUE_TIER_DEFINITIONS.length - 1; i >= 0; i -= 1) {
    const def = LEAGUE_TIER_DEFINITIONS[i]!;
    if (clamped >= def.minRating) {
      return def;
    }
  }
  return LEAGUE_TIER_DEFINITIONS[0]!;
}

export function getLeagueTierName(rating: number): LeagueTierName {
  return getLeagueTierDefinition(rating).tier;
}

export function getLeagueTierProgress(rating: number): LeagueTierProgress {
  const safeRating = Math.max(0, Math.round(rating));
  const currentTier = getLeagueTierDefinition(safeRating);
  const currentIdx = LEAGUE_TIER_DEFINITIONS.findIndex(
    (d) => d.tier === currentTier.tier,
  );
  const nextTier =
    currentIdx >= 0 && currentIdx < LEAGUE_TIER_DEFINITIONS.length - 1
      ? LEAGUE_TIER_DEFINITIONS[currentIdx + 1]!
      : null;

  if (!nextTier || currentTier.maxRating === null) {
    return {
      currentTier,
      nextTier: null,
      rating: safeRating,
      pointsIntoTier: safeRating - currentTier.minRating,
      pointsNeededForNextTier: 0,
      progressPercentage: 100,
    };
  }

  const tierSpan = Math.max(1, nextTier.minRating - currentTier.minRating);
  const pointsIntoTier = Math.max(0, safeRating - currentTier.minRating);
  const pointsNeededForNextTier = Math.max(0, nextTier.minRating - safeRating);
  const progressPercentage = Math.min(
    100,
    Math.max(0, Math.round((pointsIntoTier / tierSpan) * 100)),
  );

  return {
    currentTier,
    nextTier,
    rating: safeRating,
    pointsIntoTier,
    pointsNeededForNextTier,
    progressPercentage,
  };
}

/**
 * Calculates Elo-style League Rating delta and updated rating after a 1v1 Knockout match.
 * K-factor = 32. Minimum rating floor = 0.
 */
export function calculateEloRatingChange(params: {
  playerRating: number;
  opponentRating: number;
  outcome: 'win' | 'loss' | 'draw';
}): {
  previousRating: number;
  newRating: number;
  changeAmount: number;
  previousTier: LeagueTierName;
  newTier: LeagueTierName;
} {
  const previousRating = Math.max(0, Math.round(params.playerRating));
  const opponentRating = Math.max(0, Math.round(params.opponentRating));
  const expectedScore =
    1 / (1 + Math.pow(10, (opponentRating - previousRating) / 400));

  const actualScore =
    params.outcome === 'win' ? 1 : params.outcome === 'draw' ? 0.5 : 0;

  const kFactor = 32;
  let rawDelta = Math.round(kFactor * (actualScore - expectedScore));

  if (params.outcome === 'win' && rawDelta < 8) {
    rawDelta = 8;
  } else if (params.outcome === 'loss' && rawDelta > -8) {
    rawDelta = -8;
  }

  const newRating = Math.max(0, previousRating + rawDelta);
  const changeAmount = newRating - previousRating;

  return {
    previousRating,
    newRating,
    changeAmount,
    previousTier: getLeagueTierName(previousRating),
    newTier: getLeagueTierName(newRating),
  };
}

/**
 * Authoritative 1v1 Knockout question scoring:
 * - Correct answer: +100
 * - Very fast bonus (answered within 3.0s = 3000ms): +15
 * - Fast bonus (answered within 6.0s = 6000ms, > 3000ms): +10
 * - Speed bonuses are mutually exclusive (a very fast answer receives +15, NOT +15 and +10)
 * - Incorrect answer: -25
 * - Unanswered / skipped question: 0
 */
export function calculateKnockoutQuestionScore(params: {
  isCorrect: boolean;
  isSkipped: boolean;
  responseTimeMs: number;
}): {
  basePoints: number;
  speedBonus: number;
  pointsAwarded: number;
} {
  if (params.isSkipped) {
    return {
      basePoints: KNOCKOUT_UNANSWERED_POINTS,
      speedBonus: 0,
      pointsAwarded: KNOCKOUT_UNANSWERED_POINTS,
    };
  }

  if (!params.isCorrect) {
    return {
      basePoints: KNOCKOUT_INCORRECT_PENALTY_POINTS,
      speedBonus: 0,
      pointsAwarded: KNOCKOUT_INCORRECT_PENALTY_POINTS,
    };
  }

  const safeTimeMs = Math.max(0, params.responseTimeMs);
  let speedBonus = 0;
  if (safeTimeMs <= 3000) {
    speedBonus = KNOCKOUT_VERY_FAST_BONUS_POINTS;
  } else if (safeTimeMs <= 6000) {
    speedBonus = KNOCKOUT_FAST_BONUS_POINTS;
  }

  return {
    basePoints: KNOCKOUT_BASE_CORRECT_POINTS,
    speedBonus,
    pointsAwarded: KNOCKOUT_BASE_CORRECT_POINTS + speedBonus,
  };
}

/**
 * Checks whether either participant in a 1v1 Knockout match has achieved a
 * mathematically unbeatable lead.
 *
 * A participant is mathematically unbeatable ONLY when:
 * 1. That participant has finished all questions OR their current score already strictly exceeds
 *    the trailing participant's current score + (trailing participant's remaining questions * 115),
 *    AND the leading participant has no remaining questions that could reduce their score below
 *    that threshold (or the match ends immediately upon achieving the unbeatable lead).
 * 2. Specifically, to ensure no premature termination while a comeback or tie is mathematically
 *    possible, we require:
 *    - Leader has answered at least 1 question
 *    - Leader's current score > Trailer's current score + (Trailer's remaining unanswered questions * 115)
 */
export function checkMathematicalEarlyKnockout(params: {
  playerOneScore: number;
  playerOneAnsweredCount: number;
  playerTwoScore: number;
  playerTwoAnsweredCount: number;
  totalQuestions: number;
}): {
  isEarlyKnockout: boolean;
  winnerSlot: 'playerOne' | 'playerTwo' | null;
} {
  const {
    playerOneScore,
    playerOneAnsweredCount,
    playerTwoScore,
    playerTwoAnsweredCount,
    totalQuestions,
  } = params;

  const p1Remaining = Math.max(0, totalQuestions - playerOneAnsweredCount);
  const p2Remaining = Math.max(0, totalQuestions - playerTwoAnsweredCount);

  // If both have answered all questions, that's 'all_answered', not 'early_knockout'
  if (p1Remaining === 0 && p2Remaining === 0) {
    return { isEarlyKnockout: false, winnerSlot: null };
  }

  const p2MaxPossibleScore =
    playerTwoScore + p2Remaining * KNOCKOUT_MAX_POINTS_PER_QUESTION;
  const p1MaxPossibleScore =
    playerOneScore + p1Remaining * KNOCKOUT_MAX_POINTS_PER_QUESTION;

  // Player One's current score strictly beats the maximum score Player Two could ever reach
  if (playerOneAnsweredCount > 0 && playerOneScore > p2MaxPossibleScore) {
    return { isEarlyKnockout: true, winnerSlot: 'playerOne' };
  }

  // Player Two's current score strictly beats the maximum score Player One could ever reach
  if (playerTwoAnsweredCount > 0 && playerTwoScore > p1MaxPossibleScore) {
    return { isEarlyKnockout: true, winnerSlot: 'playerTwo' };
  }

  return { isEarlyKnockout: false, winnerSlot: null };
}
