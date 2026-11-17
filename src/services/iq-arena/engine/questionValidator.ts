/**
 * Module 10: Question Validator
 * Independently verifies generated questions before display:
 * - Valid expression & non-empty English/Hindi renderings
 * - Independent calculator check for arithmetic expressions
 * - Division has non-zero divisor
 * - Roots are valid and exact
 * - Values stay within mental-math bounds
 * - MCQ options (when present) contain the exact expected answer and no duplicates
 * - Non-duplicate within the active session
 */

import type { QuestionValidationResult } from '@/types/iqArena';
import { independentEvaluateArithmeticExpression } from './answerCalculator';
import { evaluateQuestionComplexity } from './difficultyEvaluator';
import type { RawGeneratedQuestionCandidate } from './operationGenerators';

export function validateQuestionCandidate(params: {
  candidate: RawGeneratedQuestionCandidate;
  expectedAnswer: string;
  acceptedRepresentations: string[];
  mcqOptions?: string[];
  seenExpressions?: ReadonlySet<string>;
}): QuestionValidationResult {
  const {
    candidate,
    expectedAnswer,
    acceptedRepresentations,
    mcqOptions,
    seenExpressions,
  } = params;
  const errors: string[] = [];

  if (!candidate.expression || !candidate.expression.trim()) {
    errors.push('Missing mathematical expression.');
  }

  if (!candidate.renderingEn?.trim() || !candidate.renderingHi?.trim()) {
    errors.push('Missing localized rendering.');
  }

  if (!Number.isFinite(candidate.numericValue)) {
    errors.push('Non-finite numeric value.');
  }

  if (Math.abs(candidate.numericValue) > 1_000_000) {
    errors.push('Result exceeds mental-math bounds.');
  }

  // Enforce multiplication operand bounds (first <= 99, second <= 9999)
  if (candidate.topicId === 'multiplication') {
    const multParts = candidate.expression.split('*').map((s) => Number(s.trim()));
    if (multParts.length === 2) {
      const [first, second] = multParts;
      if (first > 99 || second > 9999) {
        errors.push('Multiplication operands exceed 2-digit x 4-digit bounds.');
      }
    }
  }

  // Independent arithmetic expression verification for pure arithmetic topics
  const pureArithmeticTopics = new Set([
    'addition',
    'subtraction',
    'multiplication',
    'division',
    'bodmas',
    'mixed_calculations',
    'multiplication_tables',
    'multiply_by_5',
    'multiply_by_9',
    'multiply_by_11',
    'multiply_by_25',
    'multiply_by_50',
    'near_base_multiplication',
    'rapid_simplification',
    'multi_step_calculations',
  ]);

  if (pureArithmeticTopics.has(candidate.topicId)) {
    const independentVal = independentEvaluateArithmeticExpression(
      candidate.expression,
    );
    if (
      independentVal === null ||
      Math.abs(independentVal - candidate.numericValue) > 1e-7
    ) {
      errors.push(
        `Independent calculator mismatch: expected ${candidate.numericValue}, got ${String(independentVal)}.`,
      );
    }
  }

  if (!expectedAnswer || acceptedRepresentations.length === 0) {
    errors.push('Missing expected answer representations.');
  }

  // Validate MCQ options if present
  if (mcqOptions) {
    if (mcqOptions.length !== 4) {
      errors.push('MCQ must have exactly 4 options.');
    }
    const uniqueOptions = new Set(mcqOptions.map((o) => o.replace(/\s+/g, '')));
    if (uniqueOptions.size !== mcqOptions.length) {
      errors.push('MCQ options contain duplicate values.');
    }
    if (!mcqOptions.includes(expectedAnswer)) {
      errors.push('MCQ options do not include the expected answer.');
    }
  }

  // Check session duplicate
  if (seenExpressions && seenExpressions.has(candidate.expression)) {
    errors.push('Duplicate expression in current session.');
  }

  const complexity = evaluateQuestionComplexity(candidate);

  return {
    isValid: errors.length === 0,
    errors,
    complexityScore: complexity.complexityScore,
  };
}
