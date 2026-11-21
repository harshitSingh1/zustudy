import type { Id, IsoDateTime } from '@/types/common';

export type IqArenaGameKey =
  | 'speed_math'
  | 'word_hunt'
  | 'pattern_forge'
  | 'grid_recall'
  | 'sequence_rush';

export type IqArenaModeKey =
  | 'time_attack'
  | 'endless_survival'
  | 'standard';

export type SpeedMathMode = 'time_attack' | 'endless_survival';

export type SpeedMathAnswerFormat = 'numeric' | 'mcq';

export type DifficultyStage = 1 | 2 | 3 | 4 | 5 | 6;

export type SpeedMathTopicGroupKey =
  | 'basic_operations'
  | 'order_of_operations'
  | 'fractions_percentages'
  | 'powers_roots'
  | 'multiplication_shortcuts'
  | 'advanced_mental';

/**
 * The 10 student-facing main Speed Math topics.
 * Each maps to its full set of internal procedural subtopic generators.
 */
export type SpeedMathMainTopicId =
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'bodmas'
  | 'squares_cubes'
  | 'multiplication_tables'
  | 'roots_exponents'
  | 'fractions'
  | 'percentages';

export interface SpeedMathMainTopicDefinition {
  id: SpeedMathMainTopicId;
  labelEn: string;
  labelHi: string;
  labelHinglish: string;
  symbol: string;
  internalTopics: readonly SpeedMathTopicId[];
}

export type SpeedMathTopicId =
  // Group 1: Basic Operations
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  // Group 2: Order of Operations
  | 'bodmas'
  | 'mixed_calculations'
  // Group 3: Fractions and Percentages
  | 'simple_fractions'
  | 'fraction_to_percentage'
  | 'percentage_of_number'
  | 'percentage_to_fraction'
  // Group 4: Powers and Roots
  | 'squares'
  | 'cubes'
  | 'square_roots'
  | 'cube_roots'
  | 'exponents'
  | 'exact_integer_roots'
  // Group 5: Multiplication Shortcuts
  | 'multiplication_tables'
  | 'multiply_by_5'
  | 'multiply_by_9'
  | 'multiply_by_11'
  | 'multiply_by_25'
  | 'multiply_by_50'
  | 'near_base_multiplication'
  // Group 6: Advanced Mental Arithmetic
  | 'number_patterns'
  | 'rapid_simplification'
  | 'percentage_splits'
  | 'multi_step_calculations';

export type ExpectedAnswerType =
  | 'integer'
  | 'decimal'
  | 'fraction'
  | 'percentage';

export interface SpeedMathTopicDefinition {
  id: SpeedMathTopicId;
  groupKey: SpeedMathTopicGroupKey;
  labelEn: string;
  labelHi: string;
  labelHinglish: string;
  shortTag: string;
  minStage: DifficultyStage;
  maxStage: DifficultyStage;
}

export interface QuestionValidationResult {
  isValid: boolean;
  errors: string[];
  complexityScore: number;
}

export interface GeneratedMathQuestion {
  id: string;
  topicId: SpeedMathTopicId;
  difficultyStage: DifficultyStage;
  expression: string;
  expectedAnswer: string;
  numericValue: number;
  acceptedRepresentations: string[];
  answerType: ExpectedAnswerType;
  renderingEn: string;
  renderingHi: string;
  explanationEn: string;
  explanationHi: string;
  mcqOptions?: string[];
  seed: number;
  algorithmVersion: string;
  validationResult: QuestionValidationResult;
}

export interface IqArenaPersonalBestRecord {
  id: Id;
  userId: Id;
  gameKey: IqArenaGameKey;
  modeKey: IqArenaModeKey;
  configurationKey: string;
  bestScore: number;
  bestStreak: number;
  bestAccuracy?: number | null;
  bestTimeMs?: number | null;
  bestLevel?: number | null;
  attemptsCount?: number;
  lastScore?: number | null;
  lastAccuracy?: number | null;
  lastTimeMs?: number | null;
  lastPlayedAt?: IsoDateTime | null;
  updatedAt: IsoDateTime;
}

export interface PersonalBestCandidateInput {
  gameKey: IqArenaGameKey;
  modeKey: IqArenaModeKey;
  configurationKey: string;
  score: number;
  streak: number;
  accuracy?: number | null;
  timeMs?: number | null;
  level?: number | null;
}

export interface PersonalBestUpsertResult {
  record: IqArenaPersonalBestRecord;
  isNewBest: boolean;
  previousRecord: IqArenaPersonalBestRecord | null;
  xpAwarded: number;
}
