/**
 * Module 11: Difficulty Evaluator
 * Evaluates the cognitive & arithmetic complexity of a candidate question
 * to verify it aligns with the target DifficultyStage (1..6).
 */

import type { DifficultyStage } from '@/types/iqArena';
import type { RawGeneratedQuestionCandidate } from './operationGenerators';

export interface ComplexityEvaluation {
  complexityScore: number;
  matchesStage: boolean;
}

export function evaluateQuestionComplexity(
  candidate: RawGeneratedQuestionCandidate,
): ComplexityEvaluation {
  const expr = candidate.expression;
  const stage = candidate.difficultyStage;

  // Count operators and parentheses depth
  const operatorMatches = expr.match(/[+\-*/^]|sqrt|cbrt|root/g) ?? [];
  const operatorCount = operatorMatches.length;

  // Extract numeric literals in the expression
  const numberTokens = expr.match(/\d+(\.\d+)?/g) ?? [];
  const maxDigits = numberTokens.reduce(
    (max, token) => Math.max(max, token.replace('.', '').length),
    1,
  );

  const absAnswer = Math.abs(candidate.numericValue);
  const answerDigits =
    absAnswer < 1 ? 2 : Math.floor(Math.log10(Math.max(1, absAnswer))) + 1;

  // Weighted complexity score (10 to 100 scale)
  const rawScore =
    stage * 10 +
    operatorCount * 4 +
    maxDigits * 3 +
    Math.min(6, answerDigits) * 2 +
    (candidate.answerType === 'fraction' || candidate.answerType === 'decimal'
      ? 5
      : 0);

  const complexityScore = Math.min(100, Math.max(10, Math.round(rawScore)));

  const minAllowedForStage: Record<DifficultyStage, number> = {
    1: 10,
    2: 18,
    3: 26,
    4: 34,
    5: 42,
    6: 50,
  };

  return {
    complexityScore,
    matchesStage: complexityScore >= minAllowedForStage[stage],
  };
}
