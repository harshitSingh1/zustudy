/**
 * Pattern Forge Procedural Engine
 * Generates mathematical and logical sequence puzzles across all 9 required families:
 * 1. Arithmetic Sequences
 * 2. Geometric Sequences
 * 3. Increasing Differences
 * 4. Alternating Operations
 * 5. Squares
 * 6. Cubes
 * 7. Interleaved Sequences
 * 8. Missing Terms (interior or end term)
 * 9. Structured Transformations (e.g., ×a + b)
 *
 * Every puzzle has one unambiguous rule, exact integer answer, English & Hindi rule explanations,
 * and 4 distinct MCQ choices alongside direct numeric input support.
 */

import type { DifficultyStage } from '@/types/iqArena';
import { clampDifficultyStage } from '../engine/difficultyController';
import { createSeededRng, type SeededRng } from '../engine/seededRandom';

export type PatternFamilyKey =
  | 'arithmetic'
  | 'geometric'
  | 'increasing_differences'
  | 'alternating_operations'
  | 'squares'
  | 'cubes'
  | 'interleaved_sequences'
  | 'missing_terms'
  | 'structured_transformations';

export interface PatternForgePuzzle {
  id: string;
  family: PatternFamilyKey;
  stage: DifficultyStage;
  /** Sequence display items where exactly one item is '?' */
  displayTerms: string[];
  missingIndex: number;
  expectedAnswer: number;
  mcqOptions: number[];
  familyLabelEn: string;
  familyLabelHi: string;
  ruleExplanationEn: string;
  ruleExplanationHi: string;
}

function buildPatternMcqOptions(
  rng: SeededRng,
  expected: number,
  candidates: number[],
): number[] {
  const set = new Set<number>([expected]);
  const distractors: number[] = [];

  for (const c of rng.shuffle(candidates)) {
    if (distractors.length >= 3) break;
    const rounded = Math.round(c);
    if (Number.isFinite(rounded) && rounded > 0 && !set.has(rounded)) {
      set.add(rounded);
      distractors.push(rounded);
    }
  }

  const fallbackDeltas = [2, -2, 4, -4, 6, -6, 1, -1, 5, -5, 10, -10];
  for (const d of fallbackDeltas) {
    if (distractors.length >= 3) break;
    const cand = expected + d;
    if (cand > 0 && !set.has(cand)) {
      set.add(cand);
      distractors.push(cand);
    }
  }

  let step = 1;
  while (distractors.length < 3) {
    const cand = expected + step;
    if (!set.has(cand)) {
      set.add(cand);
      distractors.push(cand);
    }
    step += 1;
  }

  return rng.shuffle([expected, ...distractors.slice(0, 3)]);
}

export function generatePatternForgePuzzle(params: {
  sessionSeed: number;
  puzzleIndex: number;
  level: number;
  forcedFamily?: PatternFamilyKey;
}): PatternForgePuzzle {
  const stage = clampDifficultyStage(Math.ceil(params.level / 2));
  const derivedSeed =
    (params.sessionSeed ^
      Math.imul(params.puzzleIndex + 1, 2654435761) ^
      Math.imul(params.level + 1, 1597334677)) >>>
    0;
  const rng = createSeededRng(derivedSeed || 1);

  const familiesByStage: Record<DifficultyStage, PatternFamilyKey[]> = {
    1: ['arithmetic', 'squares', 'missing_terms'],
    2: ['arithmetic', 'geometric', 'increasing_differences', 'squares', 'missing_terms'],
    3: [
      'arithmetic',
      'geometric',
      'increasing_differences',
      'alternating_operations',
      'squares',
      'cubes',
      'missing_terms',
    ],
    4: [
      'geometric',
      'increasing_differences',
      'alternating_operations',
      'squares',
      'cubes',
      'interleaved_sequences',
      'structured_transformations',
    ],
    5: [
      'increasing_differences',
      'alternating_operations',
      'cubes',
      'interleaved_sequences',
      'missing_terms',
      'structured_transformations',
    ],
    6: [
      'arithmetic',
      'geometric',
      'increasing_differences',
      'alternating_operations',
      'squares',
      'cubes',
      'interleaved_sequences',
      'missing_terms',
      'structured_transformations',
    ],
  };

  const family =
    params.forcedFamily ?? rng.pick(familiesByStage[stage]);

  let terms: number[] = [];
  let missingIndex = 4;
  let familyLabelEn = 'Number Pattern';
  let familyLabelHi = 'संख्या पैटर्न';
  let ruleExplanationEn = '';
  let ruleExplanationHi = '';

  switch (family) {
    case 'arithmetic': {
      const start = rng.nextInt(3, 18 + stage * 5);
      const step = rng.nextInt(3, 6 + stage * 4);
      terms = [0, 1, 2, 3, 4].map((i) => start + i * step);
      missingIndex = 4;
      familyLabelEn = 'Arithmetic Sequence';
      familyLabelHi = 'समांतर श्रेणी';
      ruleExplanationEn = `Add +${step} to each term: ${terms[3]} + ${step} = ${terms[4]}.`;
      ruleExplanationHi = `प्रत्येक पद में +${step} जोड़ें: ${terms[3]} + ${step} = ${terms[4]}।`;
      break;
    }

    case 'geometric': {
      const ratio = stage <= 3 ? rng.pick([2, 3]) : rng.pick([2, 3, 4]);
      const start = rng.nextInt(2, ratio === 4 ? 4 : 7);
      terms = [0, 1, 2, 3, 4].map((i) => start * Math.pow(ratio, i));
      missingIndex = 4;
      familyLabelEn = 'Geometric Sequence';
      familyLabelHi = 'गुणोत्तर श्रेणी';
      ruleExplanationEn = `Multiply each term by ×${ratio}: ${terms[3]} × ${ratio} = ${terms[4]}.`;
      ruleExplanationHi = `प्रत्येक पद को ×${ratio} से गुणा करें: ${terms[3]} × ${ratio} = ${terms[4]}।`;
      break;
    }

    case 'increasing_differences': {
      const start = rng.nextInt(2, 15);
      const baseDiff = rng.nextInt(2, 5);
      const diffStep = rng.nextInt(2, 4 + Math.floor(stage / 2));
      terms = [start];
      for (let i = 0; i < 4; i += 1) {
        terms.push(terms[i] + baseDiff + i * diffStep);
      }
      missingIndex = 4;
      const lastDiff = baseDiff + 3 * diffStep;
      familyLabelEn = 'Increasing Differences';
      familyLabelHi = 'बढ़ता हुआ अंतर';
      ruleExplanationEn = `Differences increase by +${diffStep} (${baseDiff}, ${baseDiff + diffStep}, ${baseDiff + 2 * diffStep}, ${lastDiff}): ${terms[3]} + ${lastDiff} = ${terms[4]}.`;
      ruleExplanationHi = `अंतर +${diffStep} से बढ़ रहा है (${baseDiff}, ${baseDiff + diffStep}, ${baseDiff + 2 * diffStep}, ${lastDiff}): ${terms[3]} + ${lastDiff} = ${terms[4]}।`;
      break;
    }

    case 'alternating_operations': {
      const start = rng.nextInt(4, 14);
      const addVal = rng.nextInt(3, 8);
      const multVal = 2;
      // Pattern: +addVal, ×2, +addVal, ×2
      const t0 = start;
      const t1 = t0 + addVal;
      const t2 = t1 * multVal;
      const t3 = t2 + addVal;
      const t4 = t3 * multVal;
      terms = [t0, t1, t2, t3, t4];
      missingIndex = 4;
      familyLabelEn = 'Alternating Operations';
      familyLabelHi = 'एकांतर संक्रियाएँ';
      ruleExplanationEn = `Alternating rule (+${addVal}, ×${multVal}, +${addVal}, ×${multVal}): ${t3} × ${multVal} = ${t4}.`;
      ruleExplanationHi = `एकांतर नियम (+${addVal}, ×${multVal}, +${addVal}, ×${multVal}): ${t3} × ${multVal} = ${t4}।`;
      break;
    }

    case 'squares': {
      const startBase = rng.nextInt(2, 4 + stage);
      terms = [0, 1, 2, 3, 4].map((i) => (startBase + i) * (startBase + i));
      missingIndex = 4;
      const targetBase = startBase + 4;
      familyLabelEn = 'Perfect Squares';
      familyLabelHi = 'पूर्ण वर्ग अनुक्रम';
      ruleExplanationEn = `Consecutive squares (${startBase}², ${startBase + 1}², ${startBase + 2}², ${startBase + 3}², ${targetBase}²): ${targetBase}² = ${terms[4]}.`;
      ruleExplanationHi = `क्रमागत वर्ग (${startBase}², ${startBase + 1}², ${startBase + 2}², ${startBase + 3}², ${targetBase}²): ${targetBase}² = ${terms[4]}।`;
      break;
    }

    case 'cubes': {
      const startBase = rng.nextInt(1, 2 + Math.floor(stage / 2));
      terms = [0, 1, 2, 3, 4].map((i) => Math.pow(startBase + i, 3));
      missingIndex = 4;
      const targetBase = startBase + 4;
      familyLabelEn = 'Perfect Cubes';
      familyLabelHi = 'पूर्ण घन अनुक्रम';
      ruleExplanationEn = `Consecutive cubes (${startBase}³, ${startBase + 1}³, ${startBase + 2}³, ${startBase + 3}³, ${targetBase}³): ${targetBase}³ = ${terms[4]}.`;
      ruleExplanationHi = `क्रमागत घन (${startBase}³, ${startBase + 1}³, ${startBase + 2}³, ${startBase + 3}³, ${targetBase}³): ${targetBase}³ = ${terms[4]}।`;
      break;
    }

    case 'interleaved_sequences': {
      // 6 terms: odd positions (+stepA), even positions (+stepB), find 6th term (index 5)
      const startA = rng.nextInt(2, 10);
      const stepA = rng.nextInt(2, 5);
      const startB = rng.nextInt(15, 25);
      const stepB = rng.nextInt(3, 6);
      terms = [
        startA,
        startB,
        startA + stepA,
        startB + stepB,
        startA + stepA * 2,
        startB + stepB * 2,
      ];
      missingIndex = 5;
      familyLabelEn = 'Interleaved Sequence';
      familyLabelHi = 'अंतर्ग्रथित अनुक्रम';
      ruleExplanationEn = `Two interleaved sequences: odd positions (+${stepA}) and even positions (${startB}, ${startB + stepB}, ${startB + stepB * 2}) with +${stepB}.`;
      ruleExplanationHi = `दो एकांतर अनुक्रम: सम स्थानों पर +${stepB} (${startB}, ${startB + stepB}, ${startB + stepB * 2})।`;
      break;
    }

    case 'missing_terms': {
      const start = rng.nextInt(5, 20);
      const step = rng.nextInt(4, 9 + stage * 2);
      terms = [0, 1, 2, 3, 4].map((i) => start + i * step);
      // Missing interior term at index 2 or 3
      missingIndex = rng.pick([2, 3]);
      familyLabelEn = 'Missing Interior Term';
      familyLabelHi = 'लुप्त मध्य पद';
      ruleExplanationEn = `Constant step of +${step}: ${terms[missingIndex - 1]} + ${step} = ${terms[missingIndex]}.`;
      ruleExplanationHi = `+${step} का समान अंतर: ${terms[missingIndex - 1]} + ${step} = ${terms[missingIndex]}।`;
      break;
    }

    case 'structured_transformations': {
      // Rule: next = prev * 2 + c
      const start = rng.nextInt(2, 6);
      const c = rng.nextInt(1, 4);
      terms = [start];
      for (let i = 0; i < 4; i += 1) {
        terms.push(terms[i] * 2 + c);
      }
      missingIndex = 4;
      familyLabelEn = 'Structured Transformation';
      familyLabelHi = 'संरचित रूपांतरण';
      ruleExplanationEn = `Each term follows (×2 + ${c}): ${terms[3]} × 2 + ${c} = ${terms[4]}.`;
      ruleExplanationHi = `प्रत्येक पद (×2 + ${c}) नियम का पालन करता है: ${terms[3]} × 2 + ${c} = ${terms[4]}।`;
      break;
    }
  }

  const expectedAnswer = terms[missingIndex];
  const displayTerms = terms.map((val, idx) =>
    idx === missingIndex ? '?' : String(val),
  );

  const mcqOptions = buildPatternMcqOptions(rng, expectedAnswer, [
    expectedAnswer + 2,
    expectedAnswer - 2,
    expectedAnswer + 4,
    expectedAnswer - 4,
    expectedAnswer + 6,
    expectedAnswer + 10,
  ]);

  return {
    id: `pf_${derivedSeed}_${params.puzzleIndex}`,
    family,
    stage,
    displayTerms,
    missingIndex,
    expectedAnswer,
    mcqOptions,
    familyLabelEn,
    familyLabelHi,
    ruleExplanationEn,
    ruleExplanationHi,
  };
}

export function verifyPatternForgeAnswer(
  puzzle: PatternForgePuzzle,
  rawAnswer: string | number,
): boolean {
  const num =
    typeof rawAnswer === 'number'
      ? rawAnswer
      : Number(String(rawAnswer).trim());
  if (!Number.isFinite(num)) return false;
  return Math.round(num) === puzzle.expectedAnswer;
}
