import { createSeededRng } from '@/services/practice/questionSelector';
import {
  leagueQuestionBankService,
  leagueQuestionToSnapshot,
} from '@/services/league/leagueQuestionBankService';
import type { QuizQuestionSnapshot } from '@/types/domain';
import type { LeagueQuestionBankId } from '@/types/league';

/**
 * STRICT ISOLATION GUARANTEE:
 * 1v1 Knockout, Weekly League, and Biweekly League NEVER read from `content/mcqs/`,
 * Subject MCQs, topic practice questions, or `questionRepository`.
 * All competitive questions come exclusively from their respective independent League Question Banks.
 */

function shuffleDeterministic<T>(
  items: readonly T[],
  rng: () => number,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Loads 15 published Speed Maths questions exclusively from the independent `knockout_1v1` bank.
 * Both participants receive the exact same ordered list of 15 `QuizQuestionSnapshot` items.
 */
export async function loadSpeedMathsQuestionsForKnockout(params: {
  count?: number;
  seed?: string;
}): Promise<QuizQuestionSnapshot[]> {
  const count = params.count ?? 15;
  const rng = createSeededRng(params.seed ?? `knockout-${Date.now()}`);

  const publishedPool = leagueQuestionBankService.getBankQuestions({
    bankId: 'knockout_1v1',
    status: 'published',
  });

  if (publishedPool.length < count) {
    throw new Error(
      `1v1 Knockout requires at least ${count} published questions in the independent 1v1 Knockout Question Bank (found ${publishedPool.length}).`,
    );
  }

  const easy = shuffleDeterministic(
    publishedPool.filter((q) => q.difficulty === 'easy'),
    rng,
  );
  const medium = shuffleDeterministic(
    publishedPool.filter((q) => q.difficulty === 'medium'),
    rng,
  );
  const hard = shuffleDeterministic(
    publishedPool.filter((q) => q.difficulty === 'hard'),
    rng,
  );

  // Balanced Speed Maths progression weighted beginner-friendly: 7 easy -> 6 medium -> 2 hard
  const picked = [
    ...easy.slice(0, 7),
    ...medium.slice(0, 6),
    ...hard.slice(0, 2),
  ];

  const pickedIds = new Set(picked.map((q) => q.questionId));
  if (picked.length < count) {
    for (const q of shuffleDeterministic(publishedPool, rng)) {
      if (picked.length >= count) break;
      if (!pickedIds.has(q.questionId)) {
        picked.push(q);
        pickedIds.add(q.questionId);
      }
    }
  }

  return picked.slice(0, count).map(leagueQuestionToSnapshot);
}

/**
 * Loads an exact set of 40 published MCQs exclusively from the independent
 * `weekly_league` or `biweekly_league` question bank.
 */
export async function loadBalancedLeagueQuestionSet(params: {
  bankId?: 'weekly_league' | 'biweekly_league';
  questionIds?: readonly string[];
  excludeQuestionIds?: ReadonlySet<string>;
  count?: number;
  seed: string;
}): Promise<{
  snapshots: QuizQuestionSnapshot[];
  difficultyDistribution: { easy: number; medium: number; hard: number };
}> {
  const bankId: LeagueQuestionBankId = params.bankId ?? 'weekly_league';
  const count = params.count ?? 40;
  const rng = createSeededRng(params.seed);

  const bankQuestions = leagueQuestionBankService.getBankQuestions({
    bankId,
  });

  // If explicit questionIds are provided (e.g., from a scheduled batch), preserve that exact set
  if (params.questionIds && params.questionIds.length > 0) {
    const byId = new Map(bankQuestions.map((q) => [q.questionId, q]));
    const exact = params.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    if (exact.length !== count) {
      throw new Error(
        `Scheduled batch for ${bankId} requires ${count} valid questions, found ${exact.length}.`,
      );
    }
    return {
      snapshots: exact.map(leagueQuestionToSnapshot),
      difficultyDistribution: {
        easy: exact.filter((q) => q.difficulty === 'easy').length,
        medium: exact.filter((q) => q.difficulty === 'medium').length,
        hard: exact.filter((q) => q.difficulty === 'hard').length,
      },
    };
  }

  const publishedUnused = bankQuestions.filter(
    (q) =>
      q.status === 'published' &&
      !params.excludeQuestionIds?.has(q.questionId),
  );

  if (publishedUnused.length < count) {
    throw new Error(
      `Insufficient new questions in ${bankId} (found ${publishedUnused.length}, requires ${count}).`,
    );
  }

  const easyTarget = Math.round(count * 0.3); // 12 for 40
  const mediumTarget = Math.round(count * 0.5); // 20 for 40
  const hardTarget = Math.max(0, count - easyTarget - mediumTarget); // 8 for 40

  const easyPool = shuffleDeterministic(
    publishedUnused.filter((q) => q.difficulty === 'easy'),
    rng,
  );
  const mediumPool = shuffleDeterministic(
    publishedUnused.filter((q) => q.difficulty === 'medium'),
    rng,
  );
  const hardPool = shuffleDeterministic(
    publishedUnused.filter((q) => q.difficulty === 'hard'),
    rng,
  );

  const picked = [
    ...easyPool.slice(0, easyTarget),
    ...mediumPool.slice(0, mediumTarget),
    ...hardPool.slice(0, hardTarget),
  ];

  const pickedIds = new Set(picked.map((q) => q.questionId));
  if (picked.length < count) {
    for (const q of shuffleDeterministic(publishedUnused, rng)) {
      if (picked.length >= count) break;
      if (!pickedIds.has(q.questionId)) {
        picked.push(q);
        pickedIds.add(q.questionId);
      }
    }
  }

  const finalSelection = picked.slice(0, count);
  return {
    snapshots: finalSelection.map(leagueQuestionToSnapshot),
    difficultyDistribution: {
      easy: finalSelection.filter((q) => q.difficulty === 'easy').length,
      medium: finalSelection.filter((q) => q.difficulty === 'medium').length,
      hard: finalSelection.filter((q) => q.difficulty === 'hard').length,
    },
  };
}
