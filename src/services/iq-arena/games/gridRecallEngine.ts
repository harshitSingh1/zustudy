/**
 * Grid Recall Procedural Engine
 * Visual-spatial memory matrix where cells briefly illuminate on a grid (3x3 up to 6x6)
 * and the player reconstructs the illuminated cell positions from memory.
 *
 * Security & Integrity:
 * - Target cell indices live strictly inside engine memory/state and are NEVER rendered
 *   as data-* or class attributes on DOM cells during the recall phase.
 */

import { createSeededRng } from '../engine/seededRandom';

export interface GridRecallRoundSpec {
  round: number;
  gridSize: 3 | 4 | 5 | 6;
  totalCells: number;
  targetCount: number;
  /** Sorted array of 0-based cell indices (0 .. totalCells - 1) */
  targetCellIndices: number[];
  memorizeDurationMs: number;
}

export function getGridDimensionForRound(round: number): 3 | 4 | 5 | 6 {
  if (round <= 2) return 3; // 3x3
  if (round <= 5) return 4; // 4x4
  if (round <= 8) return 5; // 5x5
  return 6; // 6x6
}

export function generateGridRecallRound(params: {
  sessionSeed: number;
  round: number;
}): GridRecallRoundSpec {
  const round = Math.max(1, Math.round(params.round));
  const gridSize = getGridDimensionForRound(round);
  const totalCells = gridSize * gridSize;

  // Target count starts at 3 on Round 1 and scales up smoothly
  const targetCount = Math.min(
    Math.floor(totalCells * 0.55),
    3 + Math.floor((round - 1) * 0.85),
  );

  const derivedSeed =
    (params.sessionSeed ^ Math.imul(round, 3266489917)) >>> 0;
  const rng = createSeededRng(derivedSeed || 1);

  const allIndices = Array.from({ length: totalCells }, (_, idx) => idx);
  const shuffled = rng.shuffle(allIndices);
  const targetCellIndices = shuffled
    .slice(0, targetCount)
    .sort((a, b) => a - b);

  // Memorization time decreases slightly as rounds increase, bounded to stay fair
  const memorizeDurationMs = Math.max(950, 1750 - (round - 1) * 70);

  return {
    round,
    gridSize,
    totalCells,
    targetCount,
    targetCellIndices,
    memorizeDurationMs,
  };
}

export interface GridRecallVerificationResult {
  correctSelectedCount: number;
  wrongSelectedCount: number;
  missedTargetCount: number;
  isPerfectRecall: boolean;
}

export function verifyGridRecallSelection(params: {
  targetCellIndices: readonly number[];
  selectedCellIndices: readonly number[];
}): GridRecallVerificationResult {
  const targetSet = new Set(params.targetCellIndices);
  const selectedSet = new Set(params.selectedCellIndices);

  let correctSelectedCount = 0;
  let wrongSelectedCount = 0;

  for (const idx of selectedSet) {
    if (targetSet.has(idx)) {
      correctSelectedCount += 1;
    } else {
      wrongSelectedCount += 1;
    }
  }

  const missedTargetCount = Math.max(
    0,
    targetSet.size - correctSelectedCount,
  );
  const isPerfectRecall =
    correctSelectedCount === targetSet.size && wrongSelectedCount === 0;

  return {
    correctSelectedCount,
    wrongSelectedCount,
    missedTargetCount,
    isPerfectRecall,
  };
}

export function calculateGridRecallScore(completedRounds: number): number {
  let total = 0;
  for (let r = 1; r <= completedRounds; r += 1) {
    const dim = getGridDimensionForRound(r);
    total += dim * 10 + (r - 1) * 8;
  }
  return total;
}
