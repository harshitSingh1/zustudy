import { createSeededRng } from '@/services/practice/questionSelector';
import {
  calculateKnockoutQuestionScore,
  getLeagueTierDefinition,
  getLeagueTierName,
  LEAGUE_TIER_DEFINITIONS,
} from '@/services/league/leagueRatingEngine';
import type { QuizQuestionSnapshot } from '@/types/domain';
import type {
  KnockoutAnswerRecord,
  LeagueTierName,
  VirtualOpponentRecord,
  VirtualOpponentSkillProfile,
} from '@/types/league';

/**
 * 100 unique Indian first names for Virtual Opponent identity generation.
 */
export const VIRTUAL_OPPONENT_FIRST_NAMES: readonly string[] = [
  'Aarav',
  'Vivaan',
  'Aditya',
  'Vihaan',
  'Arjun',
  'Sai',
  'Reyansh',
  'Ayaan',
  'Krishna',
  'Ishaan',
  'Shaurya',
  'Atharv',
  'Dhruv',
  'Kabir',
  'Ritvik',
  'Aarush',
  'Kian',
  'Darsh',
  'Veer',
  'Harshit',
  'Rohan',
  'Kartik',
  'Pranav',
  'Yash',
  'Rudra',
  'Ananya',
  'Diya',
  'Saanvi',
  'Aadhya',
  'Kiara',
  'Pari',
  'Myra',
  'Riya',
  'Ira',
  'Ahana',
  'Navya',
  'Avni',
  'Prisha',
  'Kavya',
  'Shreya',
  'Neha',
  'Pooja',
  'Sneha',
  'Tanvi',
  'Meera',
  'Nikhil',
  'Siddharth',
  'Abhishek',
  'Gaurav',
  'Mayank',
  'Nishant',
  'Ravi',
  'Devansh',
  'Ansh',
  'Anshuman',
  'Manav',
  'Ayush',
  'Shivam',
  'Omkar',
  'Vedant',
  'Parth',
  'Samarth',
  'Lakshya',
  'Advik',
  'Arnav',
  'Harsh',
  'Varun',
  'Mohit',
  'Sahil',
  'Raj',
  'Neeraj',
  'Kunal',
  'Aman',
  'Rahul',
  'Sachin',
  'Aniket',
  'Ritesh',
  'Aditi',
  'Anushka',
  'Ishita',
  'Akshara',
  'Muskan',
  'Simran',
  'Shivani',
  'Swati',
  'Palak',
  'Kriti',
  'Sakshi',
  'Charu',
  'Priya',
  'Radhika',
  'Anjali',
  'Nandini',
  'Divya',
  'Shailja',
  'Chhavi',
  'Vaishnavi',
  'Khushi',
  'Shalini',
  'Trisha',
] as const;

/**
 * 100 unique Indian surnames for Virtual Opponent identity generation.
 */
export const VIRTUAL_OPPONENT_SURNAMES: readonly string[] = [
  'Sharma',
  'Verma',
  'Gupta',
  'Mehta',
  'Singh',
  'Patel',
  'Kumar',
  'Joshi',
  'Mishra',
  'Pandey',
  'Tiwari',
  'Chauhan',
  'Yadav',
  'Rathore',
  'Nair',
  'Reddy',
  'Iyer',
  'Menon',
  'Kulkarni',
  'Deshmukh',
  'Chatterjee',
  'Banerjee',
  'Mukherjee',
  'Das',
  'Bose',
  'Kapoor',
  'Malhotra',
  'Khanna',
  'Bhatia',
  'Chopra',
  'Arora',
  'Sethi',
  'Saxena',
  'Srivastava',
  'Agarwal',
  'Bansal',
  'Garg',
  'Mittal',
  'Jain',
  'Choudhary',
  'Thakur',
  'Rajput',
  'Bhardwaj',
  'Dwivedi',
  'Tripathi',
  'Pathak',
  'Shukla',
  'Upadhyay',
  'Goswami',
  'Rawat',
  'Mahajan',
  'Sood',
  'Grover',
  'Sandhu',
  'Bedi',
  'Ahluwalia',
  'Chawla',
  'Puri',
  'Sarin',
  'Bajaj',
  'Tandon',
  'Narang',
  'Batra',
  'Gill',
  'Brar',
  'Toor',
  'Dutta',
  'Sahu',
  'Malik',
  'Chaudhary',
  'Kashyap',
  'Tyagi',
  'Tomar',
  'Singhal',
  'Goel',
  'Lal',
  'Pal',
  'Prasad',
  'Sinha',
  'Srivastav',
  'Shah',
  'Desai',
  'Trivedi',
  'Modi',
  'Pandya',
  'Bhatt',
  'Dave',
  'Thakkar',
  'Vyas',
  'Pillai',
  'Krishnan',
  'Subramanian',
  'Raman',
  'Acharya',
  'Hegde',
  'Shetty',
  'Bhat',
  'Nayak',
  'Naik',
  'Patil',
] as const;

/**
 * Realistic, calibrated performance profiles for all 10 League Tiers.
 * Lower tiers take plausible beginner thinking times (11.5–21.5s), skip frequently,
 * make realistic arithmetic mistakes, and naturally leave several questions unanswered in 2 minutes.
 */
export const TIER_SKILL_PROFILES: Readonly<
  Record<LeagueTierName, VirtualOpponentSkillProfile>
> = {
  Beginner: {
    baseAccuracy: 0.36,
    easyAccuracyBonus: 0.08,
    hardAccuracyPenalty: 0.14,
    minResponseTimeMs: 11500,
    maxResponseTimeMs: 21500,
    skipProbability: 0.22,
    stallProbability: 0.25,
    historyAdaptationWeight: 0.04,
  },
  Novice: {
    baseAccuracy: 0.44,
    easyAccuracyBonus: 0.09,
    hardAccuracyPenalty: 0.14,
    minResponseTimeMs: 9800,
    maxResponseTimeMs: 18500,
    skipProbability: 0.17,
    stallProbability: 0.2,
    historyAdaptationWeight: 0.04,
  },
  Learner: {
    baseAccuracy: 0.52,
    easyAccuracyBonus: 0.1,
    hardAccuracyPenalty: 0.14,
    minResponseTimeMs: 8500,
    maxResponseTimeMs: 16200,
    skipProbability: 0.14,
    stallProbability: 0.16,
    historyAdaptationWeight: 0.05,
  },
  Intermediate: {
    baseAccuracy: 0.6,
    easyAccuracyBonus: 0.1,
    hardAccuracyPenalty: 0.13,
    minResponseTimeMs: 7200,
    maxResponseTimeMs: 13800,
    skipProbability: 0.1,
    stallProbability: 0.12,
    historyAdaptationWeight: 0.05,
  },
  Advanced: {
    baseAccuracy: 0.67,
    easyAccuracyBonus: 0.09,
    hardAccuracyPenalty: 0.12,
    minResponseTimeMs: 6000,
    maxResponseTimeMs: 11800,
    skipProbability: 0.08,
    stallProbability: 0.1,
    historyAdaptationWeight: 0.05,
  },
  Skilled: {
    baseAccuracy: 0.74,
    easyAccuracyBonus: 0.08,
    hardAccuracyPenalty: 0.1,
    minResponseTimeMs: 5000,
    maxResponseTimeMs: 10000,
    skipProbability: 0.06,
    stallProbability: 0.08,
    historyAdaptationWeight: 0.05,
  },
  Expert: {
    baseAccuracy: 0.8,
    easyAccuracyBonus: 0.07,
    hardAccuracyPenalty: 0.09,
    minResponseTimeMs: 4200,
    maxResponseTimeMs: 8600,
    skipProbability: 0.04,
    stallProbability: 0.06,
    historyAdaptationWeight: 0.04,
  },
  Professional: {
    baseAccuracy: 0.85,
    easyAccuracyBonus: 0.06,
    hardAccuracyPenalty: 0.08,
    minResponseTimeMs: 3600,
    maxResponseTimeMs: 7400,
    skipProbability: 0.03,
    stallProbability: 0.04,
    historyAdaptationWeight: 0.04,
  },
  Master: {
    baseAccuracy: 0.89,
    easyAccuracyBonus: 0.05,
    hardAccuracyPenalty: 0.06,
    minResponseTimeMs: 3000,
    maxResponseTimeMs: 6400,
    skipProbability: 0.02,
    stallProbability: 0.03,
    historyAdaptationWeight: 0.03,
  },
  Elite: {
    baseAccuracy: 0.93,
    easyAccuracyBonus: 0.04,
    hardAccuracyPenalty: 0.05,
    minResponseTimeMs: 2500,
    maxResponseTimeMs: 5400,
    skipProbability: 0.015,
    stallProbability: 0.02,
    historyAdaptationWeight: 0.03,
  },
};

export interface HistoricalMatchPerformanceSignal {
  matchesPlayed: number;
  recentAverageAttempted: number;
  recentAverageAccuracy: number; // 0..1
}

/**
 * Normalizes a display name into a clean lowercase alphanumeric base for a Student ID.
 */
export function normalizeStudentIdBase(displayName?: string | null): string {
  const cleaned = (displayName ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (cleaned.length >= 3) {
    return cleaned.slice(0, 20);
  }
  return 'zustudystudent';
}

/**
 * Generates a globally unique permanent Student ID from a student's display name.
 */
export function generatePermanentStudentId(params: {
  displayName?: string | null;
  existingStudentIds: ReadonlySet<string>;
  seed?: string;
}): string {
  const base = normalizeStudentIdBase(params.displayName);
  const rng = params.seed
    ? createSeededRng(params.seed)
    : () => Math.random();

  for (let attempt = 0; attempt < 500; attempt += 1) {
    const min = attempt < 100 ? 100 : 1000;
    const max = attempt < 100 ? 999 : 9999;
    const suffix = Math.floor(rng() * (max - min + 1)) + min;
    const candidate = `${base}${suffix}`;
    if (!params.existingStudentIds.has(candidate)) {
      return candidate;
    }
  }

  return `${base}${Date.now().toString().slice(-5)}`;
}

/**
 * Builds the default persistent pool of 60 calibrated Virtual Opponents spanning all 10 League Tiers.
 */
export function buildDefaultVirtualOpponentsPool(): VirtualOpponentRecord[] {
  const rng = createSeededRng('zustudy-virtual-opponents-v3');
  const usedStudentIds = new Set<string>();
  const opponents: VirtualOpponentRecord[] = [];
  const createdAt = '2026-01-15T08:00:00.000Z';

  LEAGUE_TIER_DEFINITIONS.forEach((tierDef, tierIdx) => {
    const minR = tierDef.minRating;
    const maxR = tierDef.maxRating ?? 2450;

    for (let i = 0; i < 6; i += 1) {
      const firstIdx =
        (tierIdx * 7 + i * 11) % VIRTUAL_OPPONENT_FIRST_NAMES.length;
      const lastIdx =
        (tierIdx * 13 + i * 17 + 5) % VIRTUAL_OPPONENT_SURNAMES.length;
      const firstName = VIRTUAL_OPPONENT_FIRST_NAMES[firstIdx]!;
      const lastName = VIRTUAL_OPPONENT_SURNAMES[lastIdx]!;
      let suffix = Math.floor(rng() * 900) + 100;
      let studentId = `${firstName}${lastName}${suffix}`.toLowerCase();
      // Always 3-4 digits, and never repeat a Student ID within the pool.
      while (usedStudentIds.has(studentId)) {
        suffix = Math.floor(rng() * 9000) + 1000;
        studentId = `${firstName}${lastName}${suffix}`.toLowerCase();
      }
      usedStudentIds.add(studentId);

      const fraction = (i + 0.5) / 6;
      const rating = Math.round(minR + (maxR - minR) * fraction);
      const resolvedTier = getLeagueTierName(rating);

      opponents.push({
        id: `vopp_${tierDef.tier.toLowerCase()}_${i + 1}`,
        studentId,
        displayIdentity: `${firstName} ${lastName} ${suffix}`,
        rating,
        tier: resolvedTier,
        skillProfile: { ...TIER_SKILL_PROFILES[resolvedTier] },
        isActive: true,
        createdAt,
      });
    }
  });

  return opponents;
}

/**
 * Selects a calibrated Virtual Opponent matched closely to the student's current rating and tier.
 */
export function selectCalibratedVirtualOpponent(params: {
  playerRating: number;
  playerTier: LeagueTierName;
  pool: readonly VirtualOpponentRecord[];
  ratingSpreadTolerance?: number;
  excludeOpponentIds?: ReadonlySet<string>;
  seed?: string;
}): VirtualOpponentRecord {
  // Fresh fictional identity for each local/demo match. Production uses the
  // authoritative SQL generator and the match's persisted identity instead.
  const rng = params.seed ? createSeededRng(params.seed) : Math.random;
  const min = Math.max(0, Math.floor(params.playerRating) - 150);
  const max = Math.max(min, Math.floor(params.playerRating) + 150);
  const rating = min + Math.floor(rng() * (max - min + 1));
  const tier = getLeagueTierName(rating);
  const calibration = params.pool.find(v => v.tier === tier && v.isActive && !v.id.startsWith('generated_'));
  for (let attempt = 0; attempt < 100; attempt++) {
    const first = VIRTUAL_OPPONENT_FIRST_NAMES[Math.floor(rng() * 50)]!;
    const last = VIRTUAL_OPPONENT_SURNAMES[Math.floor(rng() * 50)]!;
    const suffix = 1000 + Math.floor(rng() * 9000);
    const studentId = `${first}${last}${suffix}`.toLowerCase();
    const id = `generated_${studentId}`;
    if (params.excludeOpponentIds?.has(id) || params.pool.some(v => v.studentId === studentId)) continue;
    return { id, studentId, displayIdentity: `${first} ${last} ${suffix}`, rating, tier,
      skillProfile: { ...(calibration?.skillProfile ?? TIER_SKILL_PROFILES[tier]) }, isActive: true, createdAt: new Date().toISOString() };
  }
  throw new Error('Unable to generate a unique practice opponent');
}

/**
 * Generates a realistic, natural-variance answer schedule for a Practice Opponent
 * over the 2-minute (120,000ms) Speed Maths 1v1 match.
 *
 * Depends on:
 * - Current League Rating (sub-tier standing nudges speed/accuracy subtly)
 * - Current League Tier (tier skill profile)
 * - Question difficulty (easy/medium/hard timing & accuracy)
 * - Historical match performance (recent accuracy signal without forcing win/loss)
 * - Natural response speed variation + occasional thinking stalls
 * - Realistic skip probability and mistakes
 * - Running out of time cleanly before attempting all 15 questions
 */
export function generateVirtualOpponentMatchSchedule(params: {
  matchId: string;
  opponent: VirtualOpponentRecord;
  questions: readonly QuizQuestionSnapshot[];
  startedAtMs: number;
  matchDurationMs?: number;
  tierProfileOverride?: Partial<VirtualOpponentSkillProfile>;
  historicalSignal?: HistoricalMatchPerformanceSignal;
  seed?: string;
}): KnockoutAnswerRecord[] {
  const {
    matchId,
    opponent,
    questions,
    startedAtMs,
    matchDurationMs = 120_000,
    tierProfileOverride,
    historicalSignal,
  } = params;

  const rng = createSeededRng(
    params.seed ?? `${matchId}:${opponent.id}:${startedAtMs}`,
  );
  const tierDefault = TIER_SKILL_PROFILES[opponent.tier];
  const skill: VirtualOpponentSkillProfile = {
    ...tierDefault,
    ...opponent.skillProfile,
    ...tierProfileOverride,
  };

  // Sub-tier rating position factor (0..1 within the opponent's tier)
  const tierDef = getLeagueTierDefinition(opponent.rating);
  const span = Math.max(100, (tierDef.maxRating ?? tierDef.minRating + 400) - tierDef.minRating);
  const subTierPos = Math.max(
    0,
    Math.min(1, (opponent.rating - tierDef.minRating) / span),
  );
  const ratingAccuracyNudge = (subTierPos - 0.5) * 0.05; // ±2.5%
  const ratingSpeedMultiplier = 1.04 - subTierPos * 0.08; // 0.96x..1.04x

  // Small, bounded calibration nudge from historical match performance (never forces outcome)
  const historyWeight = skill.historyAdaptationWeight ?? 0.04;
  const historyDelta =
    historicalSignal && historicalSignal.matchesPlayed >= 2
      ? (historicalSignal.recentAverageAccuracy - 0.6) * historyWeight
      : 0;

  const scheduledAnswers: KnockoutAnswerRecord[] = [];
  let cumulativeElapsedMs = 0;

  for (let idx = 0; idx < questions.length; idx += 1) {
    const q = questions[idx]!;

    // Difficulty timing multiplier
    const difficultyTimeMultiplier =
      q.difficulty === 'easy'
        ? 0.92
        : q.difficulty === 'hard'
          ? 1.38
          : 1.08;

    const lengthFactor = Math.min(1.2, Math.max(0.92, q.statement.length / 68));
    // Triangular distribution (mean of 2 uniform draws) for realistic central tendency + variation
    const triangularDraw = (rng() + rng()) / 2;
    const minT = Math.max(1800, skill.minResponseTimeMs);
    const maxT = Math.max(minT + 800, skill.maxResponseTimeMs);
    const sampledBaseMs = minT + triangularDraw * (maxT - minT);

    // Occasional thinking hesitation / mental arithmetic stall (higher on hard questions)
    const stallChance =
      (skill.stallProbability ?? 0.1) *
      (q.difficulty === 'hard' ? 1.5 : q.difficulty === 'easy' ? 0.6 : 1.0);
    const stallExtraMs = rng() < stallChance ? 2400 + rng() * 3200 : 0;

    const responseTimeMs = Math.max(
      1800,
      Math.round(
        sampledBaseMs *
          difficultyTimeMultiplier *
          lengthFactor *
          ratingSpeedMultiplier +
          stallExtraMs,
      ),
    );

    if (cumulativeElapsedMs + responseTimeMs > matchDurationMs) {
      // Opponent runs out of time before completing this question - left unanswered
      break;
    }

    cumulativeElapsedMs += responseTimeMs;
    const submittedAtMs = startedAtMs + cumulativeElapsedMs;

    // Skip decision (higher chance on hard questions, slight fatigue later in round)
    const fatigueFactor = idx >= 10 ? 1.15 : 1.0;
    const skipThreshold = Math.min(
      0.55,
      (q.difficulty === 'hard'
        ? skill.skipProbability * 1.55
        : q.difficulty === 'easy'
          ? skill.skipProbability * 0.65
          : skill.skipProbability) * fatigueFactor,
    );

    const isSkipped = rng() < skipThreshold;

    let selectedOptionId: string | null = null;
    let isCorrect = false;

    const correctOptionId =
      q.answerSnapshot.kind === 'single_choice'
        ? q.answerSnapshot.correctOptionId
        : q.options[0]?.id ?? 'opt_a';

    if (!isSkipped) {
      let targetAccuracy =
        skill.baseAccuracy + ratingAccuracyNudge + historyDelta;
      if (q.difficulty === 'easy') {
        targetAccuracy += skill.easyAccuracyBonus;
      } else if (q.difficulty === 'hard') {
        targetAccuracy -= skill.hardAccuracyPenalty;
      }
      // Never grant deterministic 100% knowledge
      targetAccuracy = Math.max(0.2, Math.min(0.95, targetAccuracy));

      isCorrect = rng() < targetAccuracy;
      if (isCorrect) {
        selectedOptionId = correctOptionId;
      } else {
        const wrongOptions = q.options.filter((o) => o.id !== correctOptionId);
        const pickedWrong =
          wrongOptions[Math.floor(rng() * wrongOptions.length)] ?? q.options[0];
        selectedOptionId = pickedWrong?.id ?? 'opt_b';
      }
    }

    const scoreParts = calculateKnockoutQuestionScore({
      isCorrect,
      isSkipped,
      responseTimeMs,
    });

    scheduledAnswers.push({
      id: `ka_vopp_${matchId}_${idx}`,
      matchId,
      participantId: opponent.id,
      isVirtual: true,
      questionId: q.questionId,
      questionIndex: idx,
      selectedOptionId,
      isCorrect,
      responseTimeMs,
      basePoints: scoreParts.basePoints,
      speedBonus: scoreParts.speedBonus,
      pointsAwarded: scoreParts.pointsAwarded,
      submittedAt: new Date(submittedAtMs).toISOString(),
      submittedAtMs,
    });
  }

  return scheduledAnswers;
}
