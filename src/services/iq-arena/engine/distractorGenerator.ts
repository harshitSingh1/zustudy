/**
 * Module 12: Distractor Generator
 * Generates 3 plausible misconception-based distractors for Multiple Choice (MCQ) mode,
 * shuffles the 4 options deterministically, and guarantees no duplicate or equivalent options.
 */

import { formatCleanNumber, simplifyFraction } from './answerCalculator';
import type { RawGeneratedQuestionCandidate } from './operationGenerators';
import type { SeededRng } from './seededRandom';

function formatOptionValue(
  candidate: RawGeneratedQuestionCandidate,
  rawNumeric: number,
): string {
  if (candidate.answerType === 'percentage') {
    return `${formatCleanNumber(rawNumeric)}%`;
  }
  if (candidate.answerType === 'fraction' && candidate.reducedFraction) {
    const den = candidate.reducedFraction.denominator;
    const approxNum = Math.max(1, Math.round(rawNumeric * den));
    const simp = simplifyFraction(approxNum, den);
    return simp.formatted;
  }
  if (candidate.answerType === 'integer') {
    return String(Math.round(rawNumeric));
  }
  return formatCleanNumber(rawNumeric);
}

export function generateMcqOptionsForCandidate(
  rng: SeededRng,
  candidate: RawGeneratedQuestionCandidate,
  expectedAnswer: string,
): string[] {
  const usedFormatted = new Set<string>([expectedAnswer.replace(/\s+/g, '')]);
  const usedNumeric = new Set<string>([
    candidate.numericValue.toFixed(5),
  ]);
  const distractors: string[] = [];

  const tryAddDistractor = (val: number, customFormatted?: string): boolean => {
    if (!Number.isFinite(val)) return false;
    // Prevent negative distractors when the expected answer is non-negative
    if (candidate.numericValue >= 0 && val < 0) return false;
    const numKey = val.toFixed(5);
    if (usedNumeric.has(numKey)) return false;

    const formatted = (
      customFormatted ?? formatOptionValue(candidate, val)
    ).trim();
    const normKey = formatted.replace(/\s+/g, '');
    if (!formatted || usedFormatted.has(normKey)) return false;

    usedNumeric.add(numKey);
    usedFormatted.add(normKey);
    distractors.push(formatted);
    return true;
  };

  // 1. Try misconception candidates supplied by the topic generator
  const shuffledMisconceptions = rng.shuffle(candidate.misconceptionCandidates);
  for (const miscVal of shuffledMisconceptions) {
    if (distractors.length >= 3) break;
    if (candidate.answerType === 'fraction' && candidate.reducedFraction) {
      const den = candidate.reducedFraction.denominator;
      const num = candidate.reducedFraction.numerator;
      const deltas: [number, number][] = [
        [num + 1, den],
        [Math.max(1, num - 1), den],
        [num, den + 1],
        [num + 2, den],
        [num + 1, den + 1],
      ];
      for (const [n, d] of deltas) {
        if (distractors.length >= 3) break;
        const s = simplifyFraction(n, d);
        tryAddDistractor(s.value, s.formatted);
      }
    } else {
      tryAddDistractor(miscVal);
    }
  }

  // 2. Deterministic offsets if fewer than 3 distractors were produced
  const baseOffsets =
    candidate.answerType === 'decimal'
      ? [0.25, -0.25, 0.5, -0.5, 1, -1, 1.5, 2]
      : [1, -1, 2, -2, 5, -5, 10, -10, 3, -3, 4, 8, 12];

  for (const offset of baseOffsets) {
    if (distractors.length >= 3) break;
    const candidateVal = candidate.numericValue + offset;
    tryAddDistractor(candidateVal);
  }

  // 3. Final safety sequential fallback
  let step = 1;
  while (distractors.length < 3 && step <= 50) {
    tryAddDistractor(candidate.numericValue + step);
    step += 1;
  }

  const allOptions = [expectedAnswer, ...distractors.slice(0, 3)];
  return rng.shuffle(allOptions);
}
