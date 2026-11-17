/**
 * Module 4: Operation Generators
 * Dedicated generators for Addition, Subtraction, Multiplication, Division,
 * Mixed Calculations, Number Patterns, Rapid Simplification, and Multi-Step Calculations.
 */

import type { DifficultyStage, ExpectedAnswerType, SpeedMathTopicId } from '@/types/iqArena';
import type { SeededRng } from './seededRandom';

export interface RawGeneratedQuestionCandidate {
  topicId: SpeedMathTopicId;
  difficultyStage: DifficultyStage;
  expression: string;
  numericValue: number;
  answerType: ExpectedAnswerType;
  reducedFraction?: { numerator: number; denominator: number };
  renderingEn: string;
  renderingHi: string;
  explanationEn: string;
  explanationHi: string;
  misconceptionCandidates: number[];
}

export function generateAdditionCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  let a = 0;
  let b = 0;
  let c = 0;

  if (stage === 1) {
    a = rng.nextInt(2, 9);
    b = rng.nextInt(2, 9);
  } else if (stage === 2) {
    a = rng.nextInt(12, 68);
    b = rng.nextInt(11, 59);
  } else if (stage === 3) {
    a = rng.nextInt(115, 480);
    b = rng.nextInt(45, 390);
  } else if (stage === 4) {
    a = rng.nextInt(240, 780);
    b = rng.nextInt(165, 690);
  } else if (stage === 5) {
    a = rng.nextInt(120, 490);
    b = rng.nextInt(130, 460);
    c = rng.nextInt(45, 250);
  } else {
    a = rng.nextInt(350, 890);
    b = rng.nextInt(240, 760);
    c = rng.nextInt(110, 480);
  }

  const expr = c > 0 ? `${a} + ${b} + ${c}` : `${a} + ${b}`;
  const val = a + b + c;
  return {
    topicId: 'addition',
    difficultyStage: stage,
    expression: expr,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${expr} = ?`,
    renderingHi: `${expr} = ?`,
    explanationEn:
      c > 0
        ? `Add step-by-step: ${a} + ${b} = ${a + b}, then ${a + b} + ${c} = ${val}.`
        : `${a} + ${b} = ${val}.`,
    explanationHi:
      c > 0
        ? `क्रमशः जोड़ें: ${a} + ${b} = ${a + b}, फिर ${a + b} + ${c} = ${val}।`
        : `${a} + ${b} = ${val}।`,
    misconceptionCandidates: [
      val + 10,
      val - 10,
      val + 1,
      val - 1,
      val + 2,
    ],
  };
}

export function generateSubtractionCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  let a = 0;
  let b = 0;

  if (stage === 1) {
    b = rng.nextInt(1, 8);
    a = rng.nextInt(b + 1, 15);
  } else if (stage === 2) {
    b = rng.nextInt(12, 48);
    a = rng.nextInt(b + 8, 98);
  } else if (stage === 3) {
    // Borrowing across tens/hundreds
    b = rng.nextInt(48, 285);
    a = rng.nextInt(b + 35, 650);
  } else if (stage === 4) {
    b = rng.nextInt(165, 580);
    a = rng.nextInt(b + 75, 980);
  } else if (stage === 5) {
    b = rng.nextInt(350, 890);
    a = rng.nextInt(b + 120, 1500);
  } else {
    // Stage 6 allows explicit signed subtraction or 1000-complement mental subtraction
    if (rng.chance(0.35)) {
      a = rng.nextInt(45, 180);
      b = rng.nextInt(a + 12, a + 95);
    } else {
      b = rng.nextInt(425, 1450);
      a = rng.nextInt(b + 185, 2400);
    }
  }

  const expr = `${a} - ${b}`;
  const val = a - b;
  return {
    topicId: 'subtraction',
    difficultyStage: stage,
    expression: expr,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${a} − ${b} = ?`,
    renderingHi: `${a} − ${b} = ?`,
    explanationEn: `${a} − ${b} = ${val}.`,
    explanationHi: `${a} − ${b} = ${val}।`,
    misconceptionCandidates: [
      val + 10,
      val - 10,
      val + 2,
      val - 2,
      b - a,
    ],
  };
}

/**
 * Multiplication strictly respects:
 * - First operand: max 2 digits (<= 99)
 * - Second operand: max 4 digits (<= 9999)
 * - Uses mentally feasible factor combinations (friendly multiples, round bases, halving/doubling)
 * - Never generates unreasonable combinations like 7899 * 89.
 */
export function generateMultiplicationCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  let op1 = 2; // <= 99
  let op2 = 2; // <= 9999
  let hintEn = '';
  let hintHi = '';

  if (stage === 1) {
    op1 = rng.nextInt(2, 9);
    op2 = rng.nextInt(2, 9);
    hintEn = `Recall table of ${op1}: ${op1} × ${op2} = ${op1 * op2}.`;
    hintHi = `${op1} का पहाड़ा: ${op1} × ${op2} = ${op1 * op2}।`;
  } else if (stage === 2) {
    op1 = rng.nextInt(3, 9);
    op2 = rng.nextInt(11, 25);
    hintEn = `Split ${op2} into ${Math.floor(op2 / 10) * 10} + ${op2 % 10}: ${op1} × ${op2} = ${op1 * op2}.`;
    hintHi = `${op2} को ${Math.floor(op2 / 10) * 10} + ${op2 % 10} में बाँटें: ${op1} × ${op2} = ${op1 * op2}।`;
  } else if (stage === 3) {
    const friendlyPairs: [number, number][] = [
      [12, rng.nextInt(11, 25)],
      [15, rng.nextInt(12, 24)],
      [25, rng.nextInt(12, 36)],
      [14, rng.nextInt(11, 16)],
      [16, rng.nextInt(11, 15)],
    ];
    [op1, op2] = rng.pick(friendlyPairs);
    hintEn = `Use factor splitting: ${op1} × ${op2} = ${op1 * op2}.`;
    hintHi = `गुणनखंड विधि से: ${op1} × ${op2} = ${op1 * op2}।`;
  } else if (stage === 4) {
    const friendlyAdvanced: [number, number][] = [
      [25, rng.nextInt(6, 24) * 4],
      [50, rng.nextInt(12, 48)],
      [99, rng.nextInt(12, 45)],
      [16, 125],
      [24, 125],
      [32, 125],
      [15, rng.nextInt(11, 30) * 2],
    ];
    [op1, op2] = rng.pick(friendlyAdvanced);
    hintEn = `Mental shortcut: ${op1} × ${op2} = ${op1 * op2}.`;
    hintHi = `मानसिक शॉर्टकट: ${op1} × ${op2} = ${op1 * op2}।`;
  } else if (stage === 5) {
    const expertPairs: [number, number][] = [
      [25, rng.nextInt(11, 39) * 4],
      [48, 125],
      [64, 125],
      [75, rng.nextInt(4, 16) * 4],
      [98, rng.nextInt(12, 35)],
      [99, rng.nextInt(25, 75)],
      [12, rng.nextInt(101, 112)],
    ];
    [op1, op2] = rng.pick(expertPairs);
    hintEn = `Use base/factor decomposition: ${op1} × ${op2} = ${op1 * op2}.`;
    hintHi = `आधार/गुणनखंड विभाजन से: ${op1} × ${op2} = ${op1 * op2}।`;
  } else {
    const masterPairs: [number, number][] = [
      [16, rng.pick([125, 250, 375, 625])],
      [24, rng.pick([125, 250])],
      [32, rng.pick([125, 250])],
      [25, rng.nextInt(21, 60) * 4],
      [75, rng.nextInt(12, 32) * 4],
      [99, rng.nextInt(35, 95)],
      [15, rng.nextInt(21, 50) * 2],
    ];
    [op1, op2] = rng.pick(masterPairs);
    hintEn = `Factor & base strategy: ${op1} × ${op2} = ${op1 * op2}.`;
    hintHi = `गुणनखंड और आधार विधि: ${op1} × ${op2} = ${op1 * op2}।`;
  }

  // Enforce strict constraint: first operand <= 99, second operand <= 9999
  op1 = Math.min(99, Math.max(2, op1));
  op2 = Math.min(9999, Math.max(2, op2));

  const val = op1 * op2;
  const expr = `${op1} * ${op2}`;

  return {
    topicId: 'multiplication',
    difficultyStage: stage,
    expression: expr,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${op1} × ${op2} = ?`,
    renderingHi: `${op1} × ${op2} = ?`,
    explanationEn: hintEn || `${op1} × ${op2} = ${val}.`,
    explanationHi: hintHi || `${op1} × ${op2} = ${val}।`,
    misconceptionCandidates: [
      val + op1,
      val - op1,
      val + op2,
      val - op2,
      val + 10,
      val - 10,
    ],
  };
}

export function generateDivisionCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  let divisor = 2;
  let quotient = 2;

  if (stage === 1) {
    divisor = rng.nextInt(2, 9);
    quotient = rng.nextInt(2, 9);
  } else if (stage === 2) {
    divisor = rng.nextInt(3, 12);
    quotient = rng.nextInt(6, 15);
  } else if (stage === 3) {
    divisor = rng.nextInt(4, 15);
    quotient = rng.nextInt(11, 25);
  } else if (stage === 4) {
    divisor = rng.nextInt(6, 18);
    quotient = rng.nextInt(14, 35);
  } else if (stage === 5) {
    divisor = rng.pick([4, 5, 8, 12, 15, 16, 20, 25]);
    quotient = rng.nextInt(16, 48);
  } else {
    // Stage 6 allows exact integer or clean terminating .5 / .25 division
    if (rng.chance(0.4)) {
      divisor = rng.pick([2, 4, 5, 8]);
      const intPart = rng.nextInt(12, 45);
      const rem = divisor === 4 ? rng.pick([1, 2, 3]) : 1;
      const dividend = intPart * divisor + rem;
      const val = dividend / divisor;
      return {
        topicId: 'division',
        difficultyStage: stage,
        expression: `${dividend} / ${divisor}`,
        numericValue: val,
        answerType: 'decimal',
        renderingEn: `${dividend} ÷ ${divisor} = ?`,
        renderingHi: `${dividend} ÷ ${divisor} = ?`,
        explanationEn: `${dividend} ÷ ${divisor} = ${intPart} + ${rem}/${divisor} = ${val}.`,
        explanationHi: `${dividend} ÷ ${divisor} = ${intPart} + ${rem}/${divisor} = ${val}।`,
        misconceptionCandidates: [
          val + 0.5,
          val - 0.5,
          val + 1,
          Math.max(0.25, val - 1),
        ],
      };
    }
    divisor = rng.pick([12, 15, 16, 18, 24, 25]);
    quotient = rng.nextInt(22, 65);
  }

  const dividend = divisor * quotient;
  return {
    topicId: 'division',
    difficultyStage: stage,
    expression: `${dividend} / ${divisor}`,
    numericValue: quotient,
    answerType: 'integer',
    renderingEn: `${dividend} ÷ ${divisor} = ?`,
    renderingHi: `${dividend} ÷ ${divisor} = ?`,
    explanationEn: `Since ${divisor} × ${quotient} = ${dividend}, ${dividend} ÷ ${divisor} = ${quotient}.`,
    explanationHi: `चूँकि ${divisor} × ${quotient} = ${dividend}, इसलिए ${dividend} ÷ ${divisor} = ${quotient}।`,
    misconceptionCandidates: [
      quotient + 1,
      Math.max(1, quotient - 1),
      quotient + 2,
      quotient + 10,
      Math.max(1, quotient - 2),
    ],
  };
}

export function generateMixedCalculationsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const a = rng.nextInt(stage * 4, stage * 18 + 10);
  const b = rng.nextInt(2, stage * 3 + 4);
  const c = rng.nextInt(2, stage + 5);
  const d = rng.nextInt(3, stage * 8 + 8);

  if (stage <= 2) {
    const val = a + b - c;
    const expr = `${a} + ${b} - ${c}`;
    return {
      topicId: 'mixed_calculations',
      difficultyStage: stage,
      expression: expr,
      numericValue: val,
      answerType: 'integer',
      renderingEn: `${a} + ${b} − ${c} = ?`,
      renderingHi: `${a} + ${b} − ${c} = ?`,
      explanationEn: `${a} + ${b} = ${a + b}, and ${a + b} − ${c} = ${val}.`,
      explanationHi: `${a} + ${b} = ${a + b}, और ${a + b} − ${c} = ${val}।`,
      misconceptionCandidates: [val + 2, val - 2, a - b + c, val + 10],
    };
  }

  const prod = b * c;
  const val = a + prod - d;
  const expr = `${a} + ${b} * ${c} - ${d}`;
  return {
    topicId: 'mixed_calculations',
    difficultyStage: stage,
    expression: expr,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${a} + ${b} × ${c} − ${d} = ?`,
    renderingHi: `${a} + ${b} × ${c} − ${d} = ?`,
    explanationEn: `First multiply ${b} × ${c} = ${prod}, then ${a} + ${prod} − ${d} = ${val}.`,
    explanationHi: `पहले गुणा करें ${b} × ${c} = ${prod}, फिर ${a} + ${prod} − ${d} = ${val}।`,
    misconceptionCandidates: [
      (a + b) * c - d,
      val + 10,
      val - 10,
      val + b,
    ],
  };
}

export function generateNumberPatternsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  if (stage <= 2) {
    const start = rng.nextInt(2, 15);
    const step = rng.nextInt(2, 7 + stage * 2);
    const t1 = start;
    const t2 = start + step;
    const t3 = start + step * 2;
    const t4 = start + step * 3;
    const nextVal = start + step * 4;
    return {
      topicId: 'number_patterns',
      difficultyStage: stage,
      expression: `${t4} + ${step}`,
      numericValue: nextVal,
      answerType: 'integer',
      renderingEn: `Next in pattern: ${t1}, ${t2}, ${t3}, ${t4}, ?`,
      renderingHi: `पैटर्न में अगली संख्या: ${t1}, ${t2}, ${t3}, ${t4}, ?`,
      explanationEn: `Constant difference of +${step}: ${t4} + ${step} = ${nextVal}.`,
      explanationHi: `+${step} का समान अंतर: ${t4} + ${step} = ${nextVal}।`,
      misconceptionCandidates: [
        nextVal + step,
        nextVal - 1,
        nextVal + 1,
        nextVal + 2,
      ],
    };
  }

  // Increasing differences or consecutive arithmetic sum
  const base = rng.nextInt(3, 18);
  const d0 = rng.nextInt(2, 5);
  const inc = rng.nextInt(2, 4);
  const n1 = base;
  const n2 = n1 + d0;
  const n3 = n2 + d0 + inc;
  const n4 = n3 + d0 + inc * 2;
  const nextDiff = d0 + inc * 3;
  const nextVal = n4 + nextDiff;

  return {
    topicId: 'number_patterns',
    difficultyStage: stage,
    expression: `${n4} + ${nextDiff}`,
    numericValue: nextVal,
    answerType: 'integer',
    renderingEn: `Next in pattern: ${n1}, ${n2}, ${n3}, ${n4}, ?`,
    renderingHi: `पैटर्न में अगली संख्या: ${n1}, ${n2}, ${n3}, ${n4}, ?`,
    explanationEn: `Differences increase by +${inc} (${d0}, ${d0 + inc}, ${d0 + inc * 2}, ${nextDiff}): ${n4} + ${nextDiff} = ${nextVal}.`,
    explanationHi: `अंतर +${inc} से बढ़ रहा है (${d0}, ${d0 + inc}, ${d0 + inc * 2}, ${nextDiff}): ${n4} + ${nextDiff} = ${nextVal}।`,
    misconceptionCandidates: [
      n4 + d0 + inc * 2,
      nextVal + inc,
      nextVal - inc,
      nextVal + 2,
    ],
  };
}

export function generateRapidSimplificationCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  // Distributive mental identity: k * a + k * b = k * (a + b) where a + b is a round multiple of 10 or 100
  const targetSum = stage <= 3 ? rng.pick([10, 20, 50, 100]) : rng.pick([100, 200]);
  const a = rng.nextInt(Math.floor(targetSum * 0.2), Math.floor(targetSum * 0.8));
  const b = targetSum - a;
  const k = rng.nextInt(3, 6 + stage * 4);
  const val = k * targetSum;
  const expr = `${k} * ${a} + ${k} * ${b}`;

  return {
    topicId: 'rapid_simplification',
    difficultyStage: stage,
    expression: expr,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${k} × ${a} + ${k} × ${b} = ?`,
    renderingHi: `${k} × ${a} + ${k} × ${b} = ?`,
    explanationEn: `Factor out ${k}: ${k} × (${a} + ${b}) = ${k} × ${targetSum} = ${val}.`,
    explanationHi: `${k} उभयनिष्ठ लें: ${k} × (${a} + ${b}) = ${k} × ${targetSum} = ${val}।`,
    misconceptionCandidates: [
      val + k,
      val - k,
      val + 100,
      Math.max(10, val - 100),
    ],
  };
}

export function generateMultiStepCalculationsCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const divisor = rng.nextInt(2, 5 + stage);
  const quotient = rng.nextInt(4, 10 + stage * 3);
  const mult = rng.nextInt(2, 4 + stage);
  const addend = rng.nextInt(5, 15 + stage * 5);

  const startNum = divisor * quotient;
  const val = quotient * mult + addend;
  const expr = `(${startNum} / ${divisor}) * ${mult} + ${addend}`;

  return {
    topicId: 'multi_step_calculations',
    difficultyStage: stage,
    expression: expr,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `(${startNum} ÷ ${divisor}) × ${mult} + ${addend} = ?`,
    renderingHi: `(${startNum} ÷ ${divisor}) × ${mult} + ${addend} = ?`,
    explanationEn: `Step 1: ${startNum} ÷ ${divisor} = ${quotient}. Step 2: ${quotient} × ${mult} = ${quotient * mult}. Step 3: ${quotient * mult} + ${addend} = ${val}.`,
    explanationHi: `चरण 1: ${startNum} ÷ ${divisor} = ${quotient}। चरण 2: ${quotient} × ${mult} = ${quotient * mult}। चरण 3: ${quotient * mult} + ${addend} = ${val}।`,
    misconceptionCandidates: [
      quotient * (mult + addend),
      val + mult,
      val - mult,
      val + 10,
    ],
  };
}
