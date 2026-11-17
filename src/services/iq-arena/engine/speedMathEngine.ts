/**
 * Speed Math Engine Orchestrator
 * Coordinates all 13 modules of the Mathematical Procedural Generation Engine:
 * 1. Topic Registry
 * 2. Seeded Random Number Generator
 * 3. Difficulty Controller
 * 4. Operation Generators
 * 5. Fraction & Percentage Generator
 * 6. Powers & Roots Generator
 * 7. BODMAS Expression Generator
 * 8. Multiplication Shortcut Generator
 * 9. Answer Calculator & Equivalence Normalizer
 * 10. Question Validator
 * 11. Difficulty Evaluator
 * 12. Distractor Generator
 * 13. Localization Renderer
 */

import type {
  DifficultyStage,
  GeneratedMathQuestion,
  SpeedMathAnswerFormat,
  SpeedMathTopicId,
} from '@/types/iqArena';
import {
  buildAcceptedRepresentations,
  verifyStudentMathAnswer,
} from './answerCalculator';
import { generateBodmasCandidate } from './bodmasGenerator';
import {
  clampDifficultyStage,
  DIFFICULTY_STAGES,
} from './difficultyController';
import { generateMcqOptionsForCandidate } from './distractorGenerator';
import {
  generateFractionToPercentageCandidate,
  generatePercentageOfNumberCandidate,
  generatePercentageSplitsCandidate,
  generatePercentageToFractionCandidate,
  generateSimpleFractionsCandidate,
} from './fractionPercentageGenerator';
import {
  generateMultiplicationTablesCandidate,
  generateMultiplyBy11Candidate,
  generateMultiplyBy25Candidate,
  generateMultiplyBy50Candidate,
  generateMultiplyBy5Candidate,
  generateMultiplyBy9Candidate,
  generateNearBaseMultiplicationCandidate,
} from './multiplicationShortcutGenerator';
import {
  generateAdditionCandidate,
  generateDivisionCandidate,
  generateMixedCalculationsCandidate,
  generateMultiStepCalculationsCandidate,
  generateMultiplicationCandidate,
  generateNumberPatternsCandidate,
  generateRapidSimplificationCandidate,
  generateSubtractionCandidate,
  type RawGeneratedQuestionCandidate,
} from './operationGenerators';
import {
  generateCubeRootsCandidate,
  generateCubesCandidate,
  generateExactIntegerRootsCandidate,
  generateExponentsCandidate,
  generateSquareRootsCandidate,
  generateSquaresCandidate,
} from './powersRootsGenerator';
import { validateQuestionCandidate } from './questionValidator';
import { createSeededRng, type SeededRng } from './seededRandom';
import {
  DEFAULT_SELECTED_SPEED_MATH_TOPICS,
  getSpeedMathTopicDefinition,
} from './topicRegistry';

export const SPEED_MATH_ALGORITHM_VERSION = '1.0.0';
const MAX_GENERATION_ATTEMPTS = 5;

function dispatchTopicGenerator(
  rng: SeededRng,
  topicId: SpeedMathTopicId,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  switch (topicId) {
    case 'addition':
      return generateAdditionCandidate(rng, stage);
    case 'subtraction':
      return generateSubtractionCandidate(rng, stage);
    case 'multiplication':
      return generateMultiplicationCandidate(rng, stage);
    case 'division':
      return generateDivisionCandidate(rng, stage);
    case 'bodmas':
      return generateBodmasCandidate(rng, stage);
    case 'mixed_calculations':
      return generateMixedCalculationsCandidate(rng, stage);
    case 'simple_fractions':
      return generateSimpleFractionsCandidate(rng, stage);
    case 'fraction_to_percentage':
      return generateFractionToPercentageCandidate(rng, stage);
    case 'percentage_of_number':
      return generatePercentageOfNumberCandidate(rng, stage);
    case 'percentage_to_fraction':
      return generatePercentageToFractionCandidate(rng, stage);
    case 'squares':
      return generateSquaresCandidate(rng, stage);
    case 'cubes':
      return generateCubesCandidate(rng, stage);
    case 'square_roots':
      return generateSquareRootsCandidate(rng, stage);
    case 'cube_roots':
      return generateCubeRootsCandidate(rng, stage);
    case 'exponents':
      return generateExponentsCandidate(rng, stage);
    case 'exact_integer_roots':
      return generateExactIntegerRootsCandidate(rng, stage);
    case 'multiplication_tables':
      return generateMultiplicationTablesCandidate(rng, stage);
    case 'multiply_by_5':
      return generateMultiplyBy5Candidate(rng, stage);
    case 'multiply_by_9':
      return generateMultiplyBy9Candidate(rng, stage);
    case 'multiply_by_11':
      return generateMultiplyBy11Candidate(rng, stage);
    case 'multiply_by_25':
      return generateMultiplyBy25Candidate(rng, stage);
    case 'multiply_by_50':
      return generateMultiplyBy50Candidate(rng, stage);
    case 'near_base_multiplication':
      return generateNearBaseMultiplicationCandidate(rng, stage);
    case 'number_patterns':
      return generateNumberPatternsCandidate(rng, stage);
    case 'rapid_simplification':
      return generateRapidSimplificationCandidate(rng, stage);
    case 'percentage_splits':
      return generatePercentageSplitsCandidate(rng, stage);
    case 'multi_step_calculations':
      return generateMultiStepCalculationsCandidate(rng, stage);
    default:
      return generateAdditionCandidate(rng, stage);
  }
}

function buildSafeFallbackCandidate(
  rng: SeededRng,
  stage: DifficultyStage,
): RawGeneratedQuestionCandidate {
  const a = rng.nextInt(10, 35 + stage * 12);
  const b = rng.nextInt(8, 25 + stage * 10);
  const val = a + b;
  return {
    topicId: 'addition',
    difficultyStage: stage,
    expression: `${a} + ${b}`,
    numericValue: val,
    answerType: 'integer',
    renderingEn: `${a} + ${b} = ?`,
    renderingHi: `${a} + ${b} = ?`,
    explanationEn: `${a} + ${b} = ${val}.`,
    explanationHi: `${a} + ${b} = ${val}।`,
    misconceptionCandidates: [val + 10, val - 10, val + 1, val - 1],
  };
}

export interface GenerateMathQuestionOptions {
  seed: number;
  questionIndex: number;
  selectedTopics: readonly SpeedMathTopicId[];
  targetStage: DifficultyStage;
  answerFormat: SpeedMathAnswerFormat;
  seenExpressions?: Set<string>;
}

/**
 * Generates a single verified, mathematically accurate question.
 * Retries up to 5 times if validation or duplicate checks fail,
 * and falls back to a guaranteed valid Foundation arithmetic template.
 */
export function generateVerifiedMathQuestion(
  options: GenerateMathQuestionOptions,
): GeneratedMathQuestion {
  const activeTopics =
    options.selectedTopics.length > 0
      ? options.selectedTopics
      : DEFAULT_SELECTED_SPEED_MATH_TOPICS;

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const derivedSeed =
      (options.seed ^
        Math.imul(options.questionIndex + 1, 2654435761) ^
        Math.imul(attempt + 1, 2246822519)) >>>
      0;
    const rng = createSeededRng(derivedSeed || 1);

    // Choose topic evenly/randomly across selected topics
    const topicId = rng.pick(activeTopics);
    const topicDef = getSpeedMathTopicDefinition(topicId);
    const effectiveStage = clampDifficultyStage(
      Math.max(
        topicDef.minStage,
        Math.min(topicDef.maxStage, options.targetStage),
      ),
    );

    const candidate = dispatchTopicGenerator(rng, topicId, effectiveStage);
    const { expectedAnswer, accepted } = buildAcceptedRepresentations({
      numericValue: candidate.numericValue,
      answerType: candidate.answerType,
      reducedFraction: candidate.reducedFraction,
    });

    const mcqOptions =
      options.answerFormat === 'mcq'
        ? generateMcqOptionsForCandidate(rng, candidate, expectedAnswer)
        : undefined;

    const validationResult = validateQuestionCandidate({
      candidate,
      expectedAnswer,
      acceptedRepresentations: accepted,
      mcqOptions,
      seenExpressions: options.seenExpressions,
    });

    if (validationResult.isValid) {
      options.seenExpressions?.add(candidate.expression);
      return {
        id: `sm_${derivedSeed}_${options.questionIndex}_${attempt}`,
        topicId: candidate.topicId,
        difficultyStage: candidate.difficultyStage,
        expression: candidate.expression,
        expectedAnswer,
        numericValue: candidate.numericValue,
        acceptedRepresentations: accepted,
        answerType: candidate.answerType,
        renderingEn: candidate.renderingEn,
        renderingHi: candidate.renderingHi,
        explanationEn: candidate.explanationEn,
        explanationHi: candidate.explanationHi,
        mcqOptions,
        seed: derivedSeed,
        algorithmVersion: SPEED_MATH_ALGORITHM_VERSION,
        validationResult,
      };
    }
  }

  // Safe fallback if all 5 attempts collided or failed
  const fallbackSeed =
    (options.seed ^ Math.imul(options.questionIndex + 999, 3266489917)) >>> 0;
  const fallbackRng = createSeededRng(fallbackSeed || 7);
  const fallbackCandidate = buildSafeFallbackCandidate(
    fallbackRng,
    options.targetStage,
  );
  const { expectedAnswer, accepted } = buildAcceptedRepresentations({
    numericValue: fallbackCandidate.numericValue,
    answerType: fallbackCandidate.answerType,
  });
  const mcqOptions =
    options.answerFormat === 'mcq'
      ? generateMcqOptionsForCandidate(
          fallbackRng,
          fallbackCandidate,
          expectedAnswer,
        )
      : undefined;
  const validationResult = validateQuestionCandidate({
    candidate: fallbackCandidate,
    expectedAnswer,
    acceptedRepresentations: accepted,
    mcqOptions,
  });
  options.seenExpressions?.add(fallbackCandidate.expression);

  return {
    id: `sm_fallback_${fallbackSeed}_${options.questionIndex}`,
    topicId: fallbackCandidate.topicId,
    difficultyStage: fallbackCandidate.difficultyStage,
    expression: fallbackCandidate.expression,
    expectedAnswer,
    numericValue: fallbackCandidate.numericValue,
    acceptedRepresentations: accepted,
    answerType: fallbackCandidate.answerType,
    renderingEn: fallbackCandidate.renderingEn,
    renderingHi: fallbackCandidate.renderingHi,
    explanationEn: fallbackCandidate.explanationEn,
    explanationHi: fallbackCandidate.explanationHi,
    mcqOptions,
    seed: fallbackSeed,
    algorithmVersion: SPEED_MATH_ALGORITHM_VERSION,
    validationResult,
  };
}

/**
 * Deterministic scoring formula for Speed Math Sprint:
 * Combines base stage points, streak multiplier, and response speed bonus.
 */
export function calculateSpeedMathAnswerScore(params: {
  isCorrect: boolean;
  stage: DifficultyStage;
  newStreak: number;
  responseTimeMs: number;
}): number {
  if (!params.isCorrect) return 0;

  const basePoints = 10 + (params.stage - 1) * 4;
  const targetMs = DIFFICULTY_STAGES[params.stage].targetResponseMs;
  const speedRatio = Math.max(
    0,
    Math.min(1, (targetMs - params.responseTimeMs) / targetMs),
  );
  const speedBonus = Math.round(speedRatio * 8);
  const streakBonus = Math.min(20, Math.floor(params.newStreak / 3) * 3);

  return basePoints + speedBonus + streakBonus;
}

export { verifyStudentMathAnswer };
