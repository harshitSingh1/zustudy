/**
 * Module 5: Fraction and Percentage Generator
 * Generates Simple Fractions, Fraction-to-Percentage, Percentage of a Number,
 * Percentage-to-Fraction, and Percentage Splits.
 */

import type { DifficultyStage } from '@/types/iqArena';
import { formatCleanNumber, simplifyFraction } from './answerCalculator';
import type { RawGeneratedQuestionCandidate } from './operationGenerators';
import type { SeededRng } from './seededRandom';

export function generateSimpleFractionsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  if (stage <= 2) {
    // Simplify a fraction or add fractions with same denominator
    const den = rng.pick([4, 6, 8, 9, 10, 12]);
    const n1 = rng.nextInt(1, den - 1);
    const n2 = rng.nextInt(1, den - 1);
    const totalNum = n1 + n2;
    const simplified = simplifyFraction(totalNum, den);

    return {
      topicId: 'simple_fractions',
      difficultyStage: stage,
      expression: `${n1}/${den} + ${n2}/${den}`,
      numericValue: simplified.value,
      answerType: 'fraction',
      reducedFraction: {
        numerator: simplified.numerator,
        denominator: simplified.denominator,
      },
      renderingEn: `${n1}/${den} + ${n2}/${den} = ? (simplest form)`,
      renderingHi: `${n1}/${den} + ${n2}/${den} = ? (सरलतम रूप)`,
      explanationEn: `${n1}/${den} + ${n2}/${den} = ${totalNum}/${den} = ${simplified.formatted}.`,
      explanationHi: `${n1}/${den} + ${n2}/${den} = ${totalNum}/${den} = ${simplified.formatted}।`,
      misconceptionCandidates: [
        (n1 + n2) / (den + den),
        simplified.value + 1 / den,
        Math.max(0.1, simplified.value - 1 / den),
      ],
    };
  }

  // Different friendly denominators
  const pairs: [number, number][] = [
    [2, 4],
    [2, 3],
    [3, 6],
    [4, 8],
    [3, 4],
    [2, 5],
    [5, 10],
    [3, 9],
  ];
  const [d1, d2] = rng.pick(pairs);
  const n1 = rng.nextInt(1, d1 - 1);
  const n2 = rng.nextInt(1, d2 - 1);
  const rawNum = n1 * d2 + n2 * d1;
  const rawDen = d1 * d2;
  const simplified = simplifyFraction(rawNum, rawDen);

  return {
    topicId: 'simple_fractions',
    difficultyStage: stage,
    expression: `${n1}/${d1} + ${n2}/${d2}`,
    numericValue: simplified.value,
    answerType: 'fraction',
    reducedFraction: {
      numerator: simplified.numerator,
      denominator: simplified.denominator,
    },
    renderingEn: `${n1}/${d1} + ${n2}/${d2} = ? (simplest form)`,
    renderingHi: `${n1}/${d1} + ${n2}/${d2} = ? (सरलतम रूप)`,
    explanationEn: `Common denominator gives (${n1 * d2} + ${n2 * d1})/${rawDen} = ${simplified.formatted}.`,
    explanationHi: `समान हर लेने पर (${n1 * d2} + ${n2 * d1})/${rawDen} = ${simplified.formatted}।`,
    misconceptionCandidates: [
      (n1 + n2) / (d1 + d2),
      (simplified.numerator + 1) / simplified.denominator,
      Math.max(1, simplified.numerator - 1) / simplified.denominator,
    ],
  };
}

const FRACTION_TO_PERCENT_POOL: {
  num: number;
  den: number;
  pct: number;
  minStage: DifficultyStage;
}[] = [
  { num: 1, den: 2, pct: 50, minStage: 1 },
  { num: 1, den: 4, pct: 25, minStage: 1 },
  { num: 3, den: 4, pct: 75, minStage: 1 },
  { num: 1, den: 5, pct: 20, minStage: 1 },
  { num: 2, den: 5, pct: 40, minStage: 2 },
  { num: 3, den: 5, pct: 60, minStage: 2 },
  { num: 4, den: 5, pct: 80, minStage: 2 },
  { num: 1, den: 10, pct: 10, minStage: 1 },
  { num: 3, den: 10, pct: 30, minStage: 2 },
  { num: 7, den: 10, pct: 70, minStage: 2 },
  { num: 9, den: 10, pct: 90, minStage: 2 },
  { num: 1, den: 8, pct: 12.5, minStage: 3 },
  { num: 3, den: 8, pct: 37.5, minStage: 3 },
  { num: 5, den: 8, pct: 62.5, minStage: 3 },
  { num: 7, den: 8, pct: 87.5, minStage: 4 },
  { num: 1, den: 20, pct: 5, minStage: 2 },
  { num: 3, den: 20, pct: 15, minStage: 3 },
  { num: 7, den: 20, pct: 35, minStage: 3 },
  { num: 9, den: 20, pct: 45, minStage: 3 },
  { num: 11, den: 20, pct: 55, minStage: 4 },
  { num: 13, den: 20, pct: 65, minStage: 4 },
  { num: 17, den: 20, pct: 85, minStage: 4 },
  { num: 19, den: 20, pct: 95, minStage: 4 },
  { num: 1, den: 25, pct: 4, minStage: 3 },
  { num: 2, den: 25, pct: 8, minStage: 3 },
  { num: 3, den: 25, pct: 12, minStage: 3 },
  { num: 4, den: 25, pct: 16, minStage: 4 },
  { num: 6, den: 25, pct: 24, minStage: 4 },
  { num: 7, den: 25, pct: 28, minStage: 4 },
  { num: 9, den: 25, pct: 36, minStage: 4 },
  { num: 11, den: 25, pct: 44, minStage: 5 },
  { num: 12, den: 25, pct: 48, minStage: 5 },
  { num: 1, den: 16, pct: 6.25, minStage: 5 },
  { num: 3, den: 16, pct: 18.75, minStage: 6 },
];

export function generateFractionToPercentageCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const eligible = FRACTION_TO_PERCENT_POOL.filter((item) => item.minStage <= stage);
  const picked = rng.pick(
    eligible.length > 0 ? eligible : FRACTION_TO_PERCENT_POOL.slice(0, 6),
  );
  // Optionally scale numerator & denominator by a small factor at higher stages
  const scale = stage >= 4 && rng.chance(0.45) ? rng.nextInt(2, 3) : 1;
  const num = picked.num * scale;
  const den = picked.den * scale;
  const cleanPct = formatCleanNumber(picked.pct);

  return {
    topicId: 'fraction_to_percentage',
    difficultyStage: stage,
    expression: `(${num}/${den}) * 100%`,
    numericValue: picked.pct,
    answerType: 'percentage',
    renderingEn: `Convert ${num}/${den} to %`,
    renderingHi: `${num}/${den} को प्रतिशत (%) में बदलें`,
    explanationEn: `(${num} ÷ ${den}) × 100 = ${cleanPct}%.`,
    explanationHi: `(${num} ÷ ${den}) × 100 = ${cleanPct}%।`,
    misconceptionCandidates: [
      picked.pct + 5,
      Math.max(2, picked.pct - 5),
      100 - picked.pct,
      picked.pct + 10,
    ],
  };
}

export function generatePercentageToFractionCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const eligible = FRACTION_TO_PERCENT_POOL.filter((item) => item.minStage <= stage);
  const picked = rng.pick(
    eligible.length > 0 ? eligible : FRACTION_TO_PERCENT_POOL.slice(0, 6),
  );
  const simplified = simplifyFraction(picked.num, picked.den);
  const cleanPct = formatCleanNumber(picked.pct);

  return {
    topicId: 'percentage_to_fraction',
    difficultyStage: stage,
    expression: `${cleanPct}% as fraction`,
    numericValue: simplified.value,
    answerType: 'fraction',
    reducedFraction: {
      numerator: simplified.numerator,
      denominator: simplified.denominator,
    },
    renderingEn: `${cleanPct}% as a fraction in simplest form = ?`,
    renderingHi: `${cleanPct}% को सरलतम भिन्न के रूप में लिखें = ?`,
    explanationEn: `${cleanPct}% = ${cleanPct}/100 = ${simplified.formatted}.`,
    explanationHi: `${cleanPct}% = ${cleanPct}/100 = ${simplified.formatted}।`,
    misconceptionCandidates: [
      (simplified.numerator + 1) / simplified.denominator,
      simplified.numerator / (simplified.denominator + 1),
      1 - simplified.value,
    ],
  };
}

export function generatePercentageOfNumberCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  // Always construct percentage and base so the result is an exact integer (or clean terminating decimal at Stage 5-6)
  const templates: {
    pct: number;
    baseStep: number;
    minMult: number;
    maxMult: number;
    minStage: DifficultyStage;
  }[] = [
    { pct: 10, baseStep: 10, minMult: 2, maxMult: 25, minStage: 1 },
    { pct: 20, baseStep: 5, minMult: 3, maxMult: 30, minStage: 1 },
    { pct: 25, baseStep: 4, minMult: 4, maxMult: 40, minStage: 1 },
    { pct: 50, baseStep: 2, minMult: 6, maxMult: 60, minStage: 1 },
    { pct: 75, baseStep: 4, minMult: 4, maxMult: 45, minStage: 2 },
    { pct: 40, baseStep: 5, minMult: 5, maxMult: 50, minStage: 2 },
    { pct: 60, baseStep: 5, minMult: 5, maxMult: 50, minStage: 2 },
    { pct: 15, baseStep: 20, minMult: 2, maxMult: 24, minStage: 3 },
    { pct: 30, baseStep: 10, minMult: 4, maxMult: 36, minStage: 2 },
    { pct: 35, baseStep: 20, minMult: 2, maxMult: 20, minStage: 3 },
    { pct: 12.5, baseStep: 8, minMult: 3, maxMult: 40, minStage: 3 },
    { pct: 37.5, baseStep: 8, minMult: 3, maxMult: 32, minStage: 4 },
    { pct: 62.5, baseStep: 8, minMult: 3, maxMult: 32, minStage: 4 },
    { pct: 87.5, baseStep: 8, minMult: 3, maxMult: 28, minStage: 5 },
    { pct: 5, baseStep: 20, minMult: 3, maxMult: 35, minStage: 2 },
  ];

  const eligible = templates.filter((t) => t.minStage <= stage);
  const chosen = rng.pick(eligible.length > 0 ? eligible : templates.slice(0, 4));
  const mult = rng.nextInt(
    chosen.minMult,
    Math.min(chosen.maxMult, chosen.minMult + stage * 6),
  );
  const baseNumber = chosen.baseStep * mult;
  const val = (chosen.pct * baseNumber) / 100;
  const cleanPct = formatCleanNumber(chosen.pct);

  return {
    topicId: 'percentage_of_number',
    difficultyStage: stage,
    expression: `${cleanPct}% of ${baseNumber}`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${cleanPct}% of ${baseNumber} = ?`,
    renderingHi: `${baseNumber} का ${cleanPct}% = ?`,
    explanationEn: `${cleanPct}% of ${baseNumber} = (${cleanPct}/100) × ${baseNumber} = ${val}.`,
    explanationHi: `${baseNumber} का ${cleanPct}% = (${cleanPct}/100) × ${baseNumber} = ${val}।`,
    misconceptionCandidates: [
      val + mult,
      Math.max(1, val - mult),
      baseNumber - val,
      val + 10,
    ],
  };
}

export function generatePercentageSplitsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  // Split percentages such as 11%, 19%, 21%, 49%, 51%, 99% of round numbers
  const splitChoices: { pct: number; splitText: string; baseUnit: number }[] = [
    { pct: 11, splitText: '10% + 1%', baseUnit: 100 },
    { pct: 21, splitText: '20% + 1%', baseUnit: 100 },
    { pct: 19, splitText: '20% − 1%', baseUnit: 100 },
    { pct: 49, splitText: '50% − 1%', baseUnit: 100 },
    { pct: 51, splitText: '50% + 1%', baseUnit: 100 },
    { pct: 15, splitText: '10% + 5%', baseUnit: 20 },
    { pct: 45, splitText: '50% − 5%', baseUnit: 20 },
    { pct: 95, splitText: '100% − 5%', baseUnit: 20 },
  ];

  const choice = rng.pick(splitChoices);
  const k = rng.nextInt(2, 3 + stage * 2);
  const baseNumber = choice.baseUnit * k;
  const val = (choice.pct * baseNumber) / 100;

  return {
    topicId: 'percentage_splits',
    difficultyStage: stage,
    expression: `${choice.pct}% of ${baseNumber}`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${choice.pct}% of ${baseNumber} = ?`,
    renderingHi: `${baseNumber} का ${choice.pct}% = ?`,
    explanationEn: `Split ${choice.pct}% into (${choice.splitText}) of ${baseNumber} = ${val}.`,
    explanationHi: `${choice.pct}% को (${choice.splitText}) में बाँटें: ${baseNumber} का ${choice.pct}% = ${val}।`,
    misconceptionCandidates: [
      val + k,
      Math.max(1, val - k),
      val + k * 2,
      val + 10,
    ],
  };
}
