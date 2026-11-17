/**
 * Module 7: BODMAS Expression Generator
 * Builds structured expression trees with known evaluation order, parentheses,
 * and zero division-by-zero.
 */

import type { DifficultyStage } from '@/types/iqArena';
import type { RawGeneratedQuestionCandidate } from './operationGenerators';
import type { SeededRng } from './seededRandom';

export function generateBodmasCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  if (stage <= 2) {
    // Form: a + b * c or (a + b) * c
    const a = rng.nextInt(4, 18);
    const b = rng.nextInt(2, 9);
    const c = rng.nextInt(2, 8);
    if (rng.chance(0.5)) {
      const val = a + b * c;
      return {
        topicId: 'bodmas',
        difficultyStage: stage,
        expression: `${a} + ${b} * ${c}`,
        numericValue: val,
        answerType: 'integer',
        renderingEn: `${a} + ${b} × ${c} = ?`,
        renderingHi: `${a} + ${b} × ${c} = ?`,
        explanationEn: `Multiply first: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${val}.`,
        explanationHi: `पहले गुणा करें: ${b} × ${c} = ${b * c}, फिर ${a} + ${b * c} = ${val}।`,
        misconceptionCandidates: [
          (a + b) * c,
          val + b,
          Math.max(1, val - b),
          val + 10,
        ],
      };
    }

    const val = (a + b) * c;
    return {
      topicId: 'bodmas',
      difficultyStage: stage,
      expression: `(${a} + ${b}) * ${c}`,
      numericValue: val,
      answerType: 'integer',
      renderingEn: `(${a} + ${b}) × ${c} = ?`,
      renderingHi: `(${a} + ${b}) × ${c} = ?`,
      explanationEn: `Brackets first: ${a} + ${b} = ${a + b}, then ${a + b} × ${c} = ${val}.`,
      explanationHi: `पहले कोष्ठक हल करें: ${a} + ${b} = ${a + b}, फिर ${a + b} × ${c} = ${val}।`,
      misconceptionCandidates: [
        a + b * c,
        val + c,
        Math.max(1, val - c),
        val + 10,
      ],
    };
  }

  if (stage <= 4) {
    // Form: (dividend / divisor) + b * c - d
    const divisor = rng.nextInt(2, 9);
    const quotient = rng.nextInt(3, 14);
    const dividend = divisor * quotient;
    const b = rng.nextInt(3, 12);
    const c = rng.nextInt(2, 9);
    const d = rng.nextInt(2, Math.min(20, quotient + b * c - 1));
    const val = quotient + b * c - d;

    return {
      topicId: 'bodmas',
      difficultyStage: stage,
      expression: `${dividend} / ${divisor} + ${b} * ${c} - ${d}`,
      numericValue: val,
      answerType: 'integer',
      renderingEn: `${dividend} ÷ ${divisor} + ${b} × ${c} − ${d} = ?`,
      renderingHi: `${dividend} ÷ ${divisor} + ${b} × ${c} − ${d} = ?`,
      explanationEn: `Divide & multiply first: ${dividend} ÷ ${divisor} = ${quotient} and ${b} × ${c} = ${b * c}. Then ${quotient} + ${b * c} − ${d} = ${val}.`,
      explanationHi: `पहले भाग और गुणा करें: ${dividend} ÷ ${divisor} = ${quotient} और ${b} × ${c} = ${b * c}। फिर ${quotient} + ${b * c} − ${d} = ${val}।`,
      misconceptionCandidates: [
        (quotient + b) * c - d,
        val + d * 2,
        val + 10,
        val - 2,
      ],
    };
  }

  // Stage 5-6: Nested bracket & division/multiplication expression
  const divisor = rng.nextInt(3, 12);
  const quotient = rng.nextInt(4, 16);
  const sub = rng.nextInt(4, 18);
  const bracketLeft = divisor * quotient + sub;
  const mult = rng.nextInt(2, 8);
  const tail = rng.nextInt(5, 30);
  const val = quotient * mult + tail;

  return {
    topicId: 'bodmas',
    difficultyStage: stage,
    expression: `((${bracketLeft} - ${sub}) / ${divisor}) * ${mult} + ${tail}`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `((${bracketLeft} − ${sub}) ÷ ${divisor}) × ${mult} + ${tail} = ?`,
    renderingHi: `((${bracketLeft} − ${sub}) ÷ ${divisor}) × ${mult} + ${tail} = ?`,
    explanationEn: `Inner bracket: ${bracketLeft} − ${sub} = ${divisor * quotient}. Divide by ${divisor} to get ${quotient}. Multiply by ${mult} (= ${quotient * mult}) and add ${tail} = ${val}.`,
    explanationHi: `आंतरिक कोष्ठक: ${bracketLeft} − ${sub} = ${divisor * quotient}। ${divisor} से भाग देने पर ${quotient}। ${mult} से गुणा (= ${quotient * mult}) कर ${tail} जोड़ें = ${val}।`,
    misconceptionCandidates: [
      quotient * (mult + tail),
      val + mult,
      val - mult,
      val + 10,
    ],
  };
}
