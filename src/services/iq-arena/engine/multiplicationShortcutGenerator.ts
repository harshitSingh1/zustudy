/**
 * Module 8: Multiplication Shortcut Generator
 * Generates values specifically suited to mental shortcuts:
 * Tables, ×5, ×9, ×11, ×25, ×50, and Near-Base Multiplication (around 10, 100, 1000).
 */

import type { DifficultyStage } from '@/types/iqArena';
import type { RawGeneratedQuestionCandidate } from './operationGenerators';
import type { SeededRng } from './seededRandom';

export function generateMultiplicationTablesCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const maxTable = stage === 1 ? 10 : stage === 2 ? 15 : stage === 3 ? 20 : stage === 4 ? 25 : 30;
  const a = rng.nextInt(Math.max(2, maxTable - 10), maxTable);
  const b = rng.nextInt(3, 12);
  const val = a * b;

  return {
    topicId: 'multiplication_tables',
    difficultyStage: stage,
    expression: `${a} * ${b}`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${a} × ${b} = ?`,
    renderingHi: `${a} × ${b} = ?`,
    explanationEn: `From the table of ${a}: ${a} × ${b} = ${val}.`,
    explanationHi: `${a} के पहाड़े से: ${a} × ${b} = ${val}।`,
    misconceptionCandidates: [
      val + a,
      Math.max(1, val - a),
      val + b,
      Math.max(1, val - b),
      val + 10,
    ],
  };
}

export function generateMultiplyBy5Candidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const n =
    stage <= 2
      ? rng.nextInt(6, 28) * 2
      : stage <= 4
        ? rng.nextInt(15, 95)
        : rng.nextInt(42, 240);
  const val = n * 5;

  return {
    topicId: 'multiply_by_5',
    difficultyStage: stage,
    expression: `${n} * 5`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${n} × 5 = ?`,
    renderingHi: `${n} × 5 = ?`,
    explanationEn: `Shortcut (×10 ÷ 2): (${n} × 10) ÷ 2 = ${n * 10} ÷ 2 = ${val}.`,
    explanationHi: `शॉर्टकट (×10 ÷ 2): (${n} × 10) ÷ 2 = ${n * 10} ÷ 2 = ${val}।`,
    misconceptionCandidates: [
      val + 5,
      Math.max(5, val - 5),
      val + 10,
      Math.max(5, val - 10),
    ],
  };
}

export function generateMultiplyBy9Candidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const n =
    stage <= 2
      ? rng.nextInt(6, 25)
      : stage <= 4
        ? rng.nextInt(18, 65)
        : rng.nextInt(45, 140);
  const val = n * 9;

  return {
    topicId: 'multiply_by_9',
    difficultyStage: stage,
    expression: `${n} * 9`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${n} × 9 = ?`,
    renderingHi: `${n} × 9 = ?`,
    explanationEn: `Shortcut (×10 − n): ${n} × 10 − ${n} = ${n * 10} − ${n} = ${val}.`,
    explanationHi: `शॉर्टकट (×10 − n): ${n} × 10 − ${n} = ${n * 10} − ${n} = ${val}।`,
    misconceptionCandidates: [
      n * 10 - 9,
      val + 9,
      Math.max(9, val - 9),
      val + 10,
    ],
  };
}

export function generateMultiplyBy11Candidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const n =
    stage <= 2
      ? rng.nextInt(11, 44)
      : stage <= 4
        ? rng.nextInt(25, 89)
        : rng.nextInt(65, 235);
  const val = n * 11;

  return {
    topicId: 'multiply_by_11',
    difficultyStage: stage,
    expression: `${n} * 11`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${n} × 11 = ?`,
    renderingHi: `${n} × 11 = ?`,
    explanationEn: `Shortcut (×10 + n): ${n} × 10 + ${n} = ${n * 10} + ${n} = ${val}.`,
    explanationHi: `शॉर्टकट (×10 + n): ${n} × 10 + ${n} = ${n * 10} + ${n} = ${val}।`,
    misconceptionCandidates: [
      val - 10,
      val + 10,
      val + 11,
      Math.max(11, val - 11),
    ],
  };
}

export function generateMultiplyBy25Candidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const n =
    stage <= 3
      ? rng.nextInt(3, 18) * 4
      : stage <= 5
        ? rng.nextInt(12, 64) * 2
        : rng.nextInt(25, 99);
  const val = n * 25;

  return {
    topicId: 'multiply_by_25',
    difficultyStage: stage,
    expression: `${n} * 25`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${n} × 25 = ?`,
    renderingHi: `${n} × 25 = ?`,
    explanationEn: `Shortcut (÷4 × 100): (${n} ÷ 4) × 100 = ${val}.`,
    explanationHi: `शॉर्टकट (÷4 × 100): (${n} ÷ 4) × 100 = ${val}।`,
    misconceptionCandidates: [
      val + 25,
      Math.max(25, val - 25),
      val + 50,
      val + 100,
    ],
  };
}

export function generateMultiplyBy50Candidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const n =
    stage <= 3
      ? rng.nextInt(4, 28) * 2
      : stage <= 5
        ? rng.nextInt(19, 85)
        : rng.nextInt(55, 165);
  const val = n * 50;

  return {
    topicId: 'multiply_by_50',
    difficultyStage: stage,
    expression: `${n} * 50`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${n} × 50 = ?`,
    renderingHi: `${n} × 50 = ?`,
    explanationEn: `Shortcut (÷2 × 100): (${n} ÷ 2) × 100 = ${val}.`,
    explanationHi: `शॉर्टकट (÷2 × 100): (${n} ÷ 2) × 100 = ${val}।`,
    misconceptionCandidates: [
      val + 50,
      Math.max(50, val - 50),
      val + 100,
      Math.max(50, val - 100),
    ],
  };
}

export function generateNearBaseMultiplicationCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  let nearBase = 99;
  let other = 15;
  let base = 100;

  if (stage <= 3) {
    base = 100;
    const offset = rng.pick([-2, -1, 1, 2]);
    nearBase = base + offset;
    other = rng.nextInt(12, 35);
  } else if (stage <= 5) {
    base = 100;
    const offset = rng.pick([-3, -2, -1, 1, 2, 3]);
    nearBase = base + offset;
    other = rng.nextInt(24, 75);
  } else {
    base = 1000;
    const offset = rng.pick([-2, -1, 1, 2]);
    nearBase = base + offset;
    other = rng.nextInt(11, 35);
  }

  // Keep first operand <= 99 and second operand <= 9999
  const op1 = Math.min(nearBase, other);
  const op2 = Math.max(nearBase, other);
  const val = op1 * op2;
  const diff = nearBase - base;
  const diffSign = diff >= 0 ? `+ ${diff}` : `− ${Math.abs(diff)}`;

  return {
    topicId: 'near_base_multiplication',
    difficultyStage: stage,
    expression: `${op1} * ${op2}`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${op1} × ${op2} = ?`,
    renderingHi: `${op1} × ${op2} = ?`,
    explanationEn: `Near-base (${base} ${diffSign}) × ${other} = ${base * other} ${diff >= 0 ? '+' : '−'} ${Math.abs(diff * other)} = ${val}.`,
    explanationHi: `आधार के निकट (${base} ${diffSign}) × ${other} = ${base * other} ${diff >= 0 ? '+' : '−'} ${Math.abs(diff * other)} = ${val}।`,
    misconceptionCandidates: [
      base * other - diff * other,
      val + other,
      Math.max(10, val - other),
      val + 10,
    ],
  };
}
