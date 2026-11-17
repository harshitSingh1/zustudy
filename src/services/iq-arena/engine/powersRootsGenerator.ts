/**
 * Module 6: Powers and Roots Generator
 * Generates Squares (1-50), Cubes (1-30), Square Roots, Cube Roots,
 * Exponents, and Exact Integer Roots.
 */

import type { DifficultyStage } from '@/types/iqArena';
import type { RawGeneratedQuestionCandidate } from './operationGenerators';
import type { SeededRng } from './seededRandom';

export function generateSquaresCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const ranges: Record<DifficultyStage, [number, number]> = {
    1: [2, 10],
    2: [8, 16],
    3: [12, 25],
    4: [18, 35],
    5: [24, 45],
    6: [30, 50],
  };
  const [minBase, maxBase] = ranges[stage];
  const base = rng.nextInt(minBase, maxBase);
  const val = base * base;

  return {
    topicId: 'squares',
    difficultyStage: stage,
    expression: `${base}^2`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${base}² = ?`,
    renderingHi: `${base}² का मान क्या है?`,
    explanationEn: `${base}² = ${base} × ${base} = ${val}.`,
    explanationHi: `${base}² = ${base} × ${base} = ${val}।`,
    misconceptionCandidates: [
      (base + 1) * (base + 1),
      Math.max(1, (base - 1) * (base - 1)),
      val + 10,
      Math.max(1, val - 10),
      base * 2,
    ],
  };
}

export function generateCubesCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const ranges: Record<DifficultyStage, [number, number]> = {
    1: [2, 5],
    2: [3, 8],
    3: [5, 12],
    4: [8, 18],
    5: [12, 24],
    6: [16, 30],
  };
  const [minBase, maxBase] = ranges[stage];
  const base = rng.nextInt(minBase, maxBase);
  const val = base * base * base;

  return {
    topicId: 'cubes',
    difficultyStage: stage,
    expression: `${base}^3`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${base}³ = ?`,
    renderingHi: `${base}³ का मान क्या है?`,
    explanationEn: `${base}³ = ${base} × ${base} × ${base} = ${val}.`,
    explanationHi: `${base}³ = ${base} × ${base} × ${base} = ${val}।`,
    misconceptionCandidates: [
      (base + 1) ** 3,
      Math.max(1, (base - 1) ** 3),
      base * base,
      val + 100,
    ],
  };
}

export function generateSquareRootsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const ranges: Record<DifficultyStage, [number, number]> = {
    1: [2, 10],
    2: [6, 15],
    3: [11, 25],
    4: [16, 35],
    5: [22, 45],
    6: [28, 50],
  };
  const [minRoot, maxRoot] = ranges[stage];
  // Generate root first, then square it to produce the radicand
  const root = rng.nextInt(minRoot, maxRoot);
  const radicand = root * root;

  return {
    topicId: 'square_roots',
    difficultyStage: stage,
    expression: `sqrt(${radicand})`,
    numericValue: root,
    answerType: 'integer',
    renderingEn: `√${radicand} = ?`,
    renderingHi: `√${radicand} = ?`,
    explanationEn: `Since ${root} × ${root} = ${radicand}, √${radicand} = ${root}.`,
    explanationHi: `चूँकि ${root} × ${root} = ${radicand}, इसलिए √${radicand} = ${root}।`,
    misconceptionCandidates: [
      root + 1,
      Math.max(1, root - 1),
      root + 2,
      Math.max(1, root - 2),
      root + 10,
    ],
  };
}

export function generateCubeRootsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const ranges: Record<DifficultyStage, [number, number]> = {
    1: [2, 5],
    2: [3, 8],
    3: [5, 12],
    4: [8, 18],
    5: [11, 24],
    6: [15, 30],
  };
  const [minRoot, maxRoot] = ranges[stage];
  // Generate root first, then cube it to produce the radicand
  const root = rng.nextInt(minRoot, maxRoot);
  const radicand = root * root * root;

  return {
    topicId: 'cube_roots',
    difficultyStage: stage,
    expression: `cbrt(${radicand})`,
    numericValue: root,
    answerType: 'integer',
    renderingEn: `∛${radicand} = ?`,
    renderingHi: `∛${radicand} = ?`,
    explanationEn: `Since ${root}³ = ${radicand}, ∛${radicand} = ${root}.`,
    explanationHi: `चूँकि ${root}³ = ${radicand}, इसलिए ∛${radicand} = ${root}।`,
    misconceptionCandidates: [
      root + 1,
      Math.max(1, root - 1),
      root + 2,
      Math.max(1, root - 2),
      root + 3,
    ],
  };
}

const EXPONENT_POOL: {
  base: number;
  exp: number;
  minStage: DifficultyStage;
}[] = [
  { base: 2, exp: 3, minStage: 1 },
  { base: 2, exp: 4, minStage: 1 },
  { base: 2, exp: 5, minStage: 2 },
  { base: 3, exp: 3, minStage: 1 },
  { base: 3, exp: 4, minStage: 2 },
  { base: 4, exp: 3, minStage: 2 },
  { base: 5, exp: 3, minStage: 2 },
  { base: 2, exp: 6, minStage: 2 },
  { base: 2, exp: 7, minStage: 3 },
  { base: 2, exp: 8, minStage: 3 },
  { base: 2, exp: 9, minStage: 4 },
  { base: 2, exp: 10, minStage: 4 },
  { base: 3, exp: 5, minStage: 4 },
  { base: 4, exp: 4, minStage: 3 },
  { base: 5, exp: 4, minStage: 4 },
  { base: 6, exp: 3, minStage: 3 },
  { base: 7, exp: 3, minStage: 4 },
  { base: 8, exp: 3, minStage: 4 },
  { base: 9, exp: 3, minStage: 4 },
  { base: 11, exp: 3, minStage: 5 },
  { base: 12, exp: 3, minStage: 5 },
  { base: 3, exp: 6, minStage: 6 },
  { base: 4, exp: 5, minStage: 6 },
];

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

function toSuperscript(num: number): string {
  return String(num)
    .split('')
    .map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch)
    .join('');
}

export function generateExponentsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const eligible = EXPONENT_POOL.filter((item) => item.minStage <= stage);
  const picked = rng.pick(eligible.length > 0 ? eligible : EXPONENT_POOL.slice(0, 6));
  const val = Math.pow(picked.base, picked.exp);
  const sup = toSuperscript(picked.exp);

  return {
    topicId: 'exponents',
    difficultyStage: stage,
    expression: `${picked.base}^${picked.exp}`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${picked.base}${sup} = ?`,
    renderingHi: `${picked.base}${sup} का मान = ?`,
    explanationEn: `${picked.base}${sup} = ${val}.`,
    explanationHi: `${picked.base}${sup} = ${val}।`,
    misconceptionCandidates: [
      picked.base * picked.exp,
      Math.pow(picked.base, Math.max(2, picked.exp - 1)),
      Math.pow(picked.base, picked.exp + 1),
      val + picked.base,
    ],
  };
}

export function generateExactIntegerRootsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  if (stage <= 3) {
    // Combined square root + cube root with exact integer roots
    const sqRoot = rng.nextInt(3, 14);
    const cbRoot = rng.nextInt(2, 6);
    const sqRad = sqRoot * sqRoot;
    const cbRad = cbRoot * cbRoot * cbRoot;
    const val = sqRoot + cbRoot;

    return {
      topicId: 'exact_integer_roots',
      difficultyStage: stage,
      expression: `sqrt(${sqRad}) + cbrt(${cbRad})`,
      numericValue: val,
      answerType: 'integer',
      renderingEn: `√${sqRad} + ∛${cbRad} = ?`,
      renderingHi: `√${sqRad} + ∛${cbRad} = ?`,
      explanationEn: `√${sqRad} = ${sqRoot} and ∛${cbRad} = ${cbRoot}, so ${sqRoot} + ${cbRoot} = ${val}.`,
      explanationHi: `√${sqRad} = ${sqRoot} और ∛${cbRad} = ${cbRoot}, इसलिए ${sqRoot} + ${cbRoot} = ${val}।`,
      misconceptionCandidates: [
        val + 1,
        Math.max(1, val - 1),
        sqRoot * cbRoot,
        val + 2,
      ],
    };
  }

  // Higher order exact integer root (4th or 5th root) or product of exact roots
  const rootPool: { degree: 4 | 5; root: number }[] = [
    { degree: 4, root: 2 },
    { degree: 4, root: 3 },
    { degree: 4, root: 4 },
    { degree: 4, root: 5 },
    { degree: 4, root: 6 },
    { degree: 5, root: 2 },
    { degree: 5, root: 3 },
  ];
  const item = rng.pick(rootPool);
  const radicand = Math.pow(item.root, item.degree);
  const extraRoot = rng.nextInt(4, 15);
  const extraRad = extraRoot * extraRoot;
  const val = item.root + extraRoot;
  const rootPrefix = item.degree === 4 ? '⁴√' : '⁵√';

  return {
    topicId: 'exact_integer_roots',
    difficultyStage: stage,
    expression: `root${item.degree}(${radicand}) + sqrt(${extraRad})`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${rootPrefix}${radicand} + √${extraRad} = ?`,
    renderingHi: `${rootPrefix}${radicand} + √${extraRad} = ?`,
    explanationEn: `${rootPrefix}${radicand} = ${item.root} and √${extraRad} = ${extraRoot}, so ${item.root} + ${extraRoot} = ${val}.`,
    explanationHi: `${rootPrefix}${radicand} = ${item.root} और √${extraRad} = ${extraRoot}, इसलिए ${item.root} + ${extraRoot} = ${val}।`,
    misconceptionCandidates: [
      val + 1,
      Math.max(1, val - 1),
      item.root * extraRoot,
      val + 2,
    ],
  };
}
