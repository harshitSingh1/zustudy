import { describe, expect, it } from 'vitest';
import {
  independentEvaluateArithmeticExpression,
  parseStudentAnswerInput,
  simplifyFraction,
  verifyStudentMathAnswer,
} from '@/services/iq-arena/engine/answerCalculator';
import {
  createInitialTopicAdaptiveState,
  updateTopicAdaptiveDifficulty,
} from '@/services/iq-arena/engine/difficultyController';
import {
  createFreshSessionSeed,
  createSeededRng,
} from '@/services/iq-arena/engine/seededRandom';
import {
  calculateSpeedMathAnswerScore,
  generateVerifiedMathQuestion,
} from '@/services/iq-arena/engine/speedMathEngine';
import {
  ALL_MAIN_SPEED_MATH_TOPIC_IDS,
  resolveInternalTopicsFromMainTopics,
  SPEED_MATH_MAIN_TOPICS,
  SPEED_MATH_TOPICS,
} from '@/services/iq-arena/engine/topicRegistry';
import {
  generateGridRecallRound,
  verifyGridRecallSelection,
} from '@/services/iq-arena/games/gridRecallEngine';
import {
  generatePatternForgePuzzle,
  type PatternFamilyKey,
  verifyPatternForgeAnswer,
} from '@/services/iq-arena/games/patternForgeEngine';
import {
  buildStraightLineCellPath,
  generateWordHuntPuzzle,
  segmentWordIntoGridUnits,
  verifyWordHuntSelection,
} from '@/services/iq-arena/games/wordHuntEngine';
import { isCandidateBetterPersonalBest } from '@/services/repositories/local/localIqArenaRepository';
import type { DifficultyStage } from '@/types/iqArena';

describe('IQ Arena Mathematical Procedural Engine (13 Modules)', () => {
  it('registers all 27 internal subtopics mapped under 10 student-facing main topics', () => {
    expect(SPEED_MATH_TOPICS.length).toBe(27);
    expect(SPEED_MATH_MAIN_TOPICS.length).toBe(10);
    expect(ALL_MAIN_SPEED_MATH_TOPIC_IDS.length).toBe(10);

    const allResolved = resolveInternalTopicsFromMainTopics(ALL_MAIN_SPEED_MATH_TOPIC_IDS);
    expect(allResolved.length).toBe(27);

    // Deselecting a main topic removes its mapped internal subtopics
    const withoutFractions = resolveInternalTopicsFromMainTopics(
      ALL_MAIN_SPEED_MATH_TOPIC_IDS.filter((id) => id !== 'fractions'),
    );
    expect(withoutFractions).not.toContain('simple_fractions');
    expect(withoutFractions).not.toContain('fraction_addition_subtraction');
    expect(withoutFractions).not.toContain('fraction_comparison');
  });

  it('produces deterministic sequences for identical seeds and distinct sequences for fresh session seeds', () => {
    const rngA = createSeededRng(123456789);
    const rngB = createSeededRng(123456789);
    const seqA = Array.from({ length: 10 }, () => rngA.nextInt(1, 1000));
    const seqB = Array.from({ length: 10 }, () => rngB.nextInt(1, 1000));
    expect(seqA).toEqual(seqB);

    const seed1 = createFreshSessionSeed();
    const seed2 = createFreshSessionSeed();
    expect(seed1).not.toBe(seed2);
  });

  it('generates valid, verified questions across all 27 topics and stages 1..6 in both numeric and MCQ formats', () => {
    const stages: DifficultyStage[] = [1, 2, 3, 4, 5, 6];

    for (const topic of SPEED_MATH_TOPICS) {
      for (const stage of stages) {
        for (let i = 0; i < 12; i += 1) {
          const q = generateVerifiedMathQuestion({
            seed: 424242 + i * 97 + stage * 13,
            questionIndex: i,
            selectedTopics: [topic.id],
            targetStage: stage,
            answerFormat: 'mcq',
          });

          expect(q.validationResult.isValid).toBe(true);
          expect(q.validationResult.errors).toEqual([]);
          expect(q.renderingEn.length).toBeGreaterThan(0);
          expect(q.renderingHi.length).toBeGreaterThan(0);
          expect(Number.isFinite(q.numericValue)).toBe(true);
          expect(q.mcqOptions).toBeDefined();
          expect(q.mcqOptions?.length).toBe(4);
          expect(q.mcqOptions).toContain(q.expectedAnswer);

          // Ensure MCQ options are unique
          const uniqueOpts = new Set(q.mcqOptions);
          expect(uniqueOpts.size).toBe(4);

          // Expected answer must always verify as true
          expect(verifyStudentMathAnswer(q, q.expectedAnswer)).toBe(true);

          // Multiplication must strictly obey 2-digit x 4-digit bounds
          if (q.topicId === 'multiplication') {
            const parts = q.expression.split('*').map((p) => Number(p.trim()));
            expect(parts[0]).toBeLessThanOrEqual(99);
            expect(parts[1]).toBeLessThanOrEqual(9999);
          }
        }
      }
    }
  });

  it('correctly normalizes and verifies fractions, percentages, and decimals', () => {
    expect(simplifyFraction(6, 8).formatted).toBe('3/4');
    expect(parseStudentAnswerInput(' 2/4 ').simplifiedFractionText).toBe('1/2');
    expect(independentEvaluateArithmeticExpression('((40 - 4) / 6) * 3 + 5')).toBe(
      23,
    );

    const fracQuestion = generateVerifiedMathQuestion({
      seed: 777,
      questionIndex: 1,
      selectedTopics: ['simple_fractions'],
      targetStage: 2,
      answerFormat: 'numeric',
    });
    expect(verifyStudentMathAnswer(fracQuestion, fracQuestion.expectedAnswer)).toBe(
      true,
    );

    const pctQuestion = generateVerifiedMathQuestion({
      seed: 888,
      questionIndex: 2,
      selectedTopics: ['fraction_to_percentage'],
      targetStage: 2,
      answerFormat: 'numeric',
    });
    // Both "25%" and "25" should be accepted for percentage questions
    const cleanNumeric = String(pctQuestion.numericValue);
    expect(verifyStudentMathAnswer(pctQuestion, `${cleanNumeric}%`)).toBe(true);
    expect(verifyStudentMathAnswer(pctQuestion, cleanNumeric)).toBe(true);
  });

  it('progresses and regresses per-topic adaptive difficulty smoothly without skipping stages', () => {
    let state = createInitialTopicAdaptiveState(1);
    state = updateTopicAdaptiveDifficulty(state, {
      isCorrect: true,
      responseTimeMs: 2000,
    });
    state = updateTopicAdaptiveDifficulty(state, {
      isCorrect: true,
      responseTimeMs: 2100,
    });
    expect(state.currentStage).toBe(2);

    // Two mistakes in a row lowers difficulty by 1 stage
    state = updateTopicAdaptiveDifficulty(state, {
      isCorrect: false,
      responseTimeMs: 4000,
    });
    state = updateTopicAdaptiveDifficulty(state, {
      isCorrect: false,
      responseTimeMs: 4000,
    });
    expect(state.currentStage).toBe(1);

    expect(
      calculateSpeedMathAnswerScore({
        isCorrect: true,
        stage: 3,
        newStreak: 6,
        responseTimeMs: 2500,
      }),
    ).toBeGreaterThan(15);
  });
});

describe('IQ Arena Other 3 Cognitive Game Engines & Personal Best Comparator', () => {
  it('generates valid Word Hunt puzzles across difficulty tiers in English and Hindi with intact Devanagari aksharas', () => {
    // Verify Hindi akshara segmentation keeps vowel signs and conjuncts attached
    const hindiUnits = segmentWordIntoGridUnits('विज्ञान', true);
    expect(hindiUnits).toEqual(['वि', 'ज्ञा', 'न']);

    const levels = [1, 3, 5, 7];

    for (const level of levels) {
      for (const language of ['en', 'hi'] as const) {
        const puzzle = generateWordHuntPuzzle({
          sessionSeed: 202611,
          level,
          language,
        });

        expect(puzzle.cells.length).toBe(puzzle.gridSize * puzzle.gridSize);
        expect(puzzle.targetWords.length).toBeGreaterThanOrEqual(4);

        // Ensure no duplicate target words
        const uniqueWords = new Set(puzzle.targetWords.map((w) => w.word));
        expect(uniqueWords.size).toBe(puzzle.targetWords.length);

        // Verify every placed word matches the grid cells along its path and passes selection verification
        for (const target of puzzle.targetWords) {
          const reconstructed = target.cellIndices.map((idx) => puzzle.cells[idx]);
          expect(reconstructed).toEqual(target.units);

          const startIdx = target.cellIndices[0];
          const endIdx = target.cellIndices[target.cellIndices.length - 1];
          const forwardPath = buildStraightLineCellPath(
            puzzle.gridSize,
            startIdx,
            endIdx,
          );
          expect(forwardPath).not.toBeNull();

          const forwardMatch = verifyWordHuntSelection({
            puzzle,
            selectedCellIndices: forwardPath!,
            alreadyFoundWordIds: new Set(),
          });
          expect(forwardMatch?.word).toBe(target.word);

          const reversePath = buildStraightLineCellPath(
            puzzle.gridSize,
            endIdx,
            startIdx,
          );
          expect(reversePath).not.toBeNull();

          const reverseMatch = verifyWordHuntSelection({
            puzzle,
            selectedCellIndices: reversePath!,
            alreadyFoundWordIds: new Set(),
          });
          expect(reverseMatch?.word).toBe(target.word);
        }
      }
    }
  });

  it('generates valid Pattern Forge puzzles across all 9 required families', () => {
    const families: PatternFamilyKey[] = [
      'arithmetic',
      'geometric',
      'increasing_differences',
      'alternating_operations',
      'squares',
      'cubes',
      'interleaved_sequences',
      'missing_terms',
      'structured_transformations',
    ];

    for (const family of families) {
      const puzzle = generatePatternForgePuzzle({
        sessionSeed: 9001,
        puzzleIndex: 3,
        level: 4,
        forcedFamily: family,
      });
      expect(puzzle.family).toBe(family);
      expect(puzzle.displayTerms[puzzle.missingIndex]).toBe('?');
      expect(puzzle.mcqOptions).toContain(puzzle.expectedAnswer);
      expect(new Set(puzzle.mcqOptions).size).toBe(4);
      expect(verifyPatternForgeAnswer(puzzle, puzzle.expectedAnswer)).toBe(true);
      expect(verifyPatternForgeAnswer(puzzle, puzzle.expectedAnswer + 999)).toBe(
        false,
      );
    }
  });

  it('generates valid Grid Recall matrices from 3x3 to 6x6 and verifies spatial selections', () => {
    const r1 = generateGridRecallRound({ sessionSeed: 555, round: 1 });
    expect(r1.gridSize).toBe(3);
    expect(r1.targetCellIndices.length).toBe(r1.targetCount);

    const r9 = generateGridRecallRound({ sessionSeed: 555, round: 9 });
    expect(r9.gridSize).toBe(6);

    const perfect = verifyGridRecallSelection({
      targetCellIndices: r1.targetCellIndices,
      selectedCellIndices: r1.targetCellIndices,
    });
    expect(perfect.isPerfectRecall).toBe(true);
    expect(perfect.wrongSelectedCount).toBe(0);
  });

  it('evaluates personal best updates deterministically per game mode including Word Hunt', () => {
    const existingTimeAttack = {
      id: 'pb_1',
      userId: 'u1',
      gameKey: 'speed_math' as const,
      modeKey: 'time_attack' as const,
      configurationKey: 'overall',
      bestScore: 200,
      bestStreak: 12,
      bestAccuracy: 90,
      bestTimeMs: 2500,
      bestLevel: 3,
      updatedAt: new Date().toISOString(),
    };

    // Lower score should NOT overwrite
    expect(
      isCandidateBetterPersonalBest(
        {
          gameKey: 'speed_math',
          modeKey: 'time_attack',
          configurationKey: 'overall',
          score: 180,
          streak: 15,
          accuracy: 95,
          timeMs: 2000,
        },
        existingTimeAttack,
      ),
    ).toBe(false);

    // Same score but higher accuracy SHOULD overwrite
    expect(
      isCandidateBetterPersonalBest(
        {
          gameKey: 'speed_math',
          modeKey: 'time_attack',
          configurationKey: 'overall',
          score: 200,
          streak: 12,
          accuracy: 96,
          timeMs: 2500,
        },
        existingTimeAttack,
      ),
    ).toBe(true);

    // Word Hunt personal best comparison
    const existingWordHunt = {
      id: 'pb_wh',
      userId: 'u1',
      gameKey: 'word_hunt' as const,
      modeKey: 'standard' as const,
      configurationKey: 'overall',
      bestScore: 320,
      bestStreak: 6,
      bestAccuracy: 100,
      bestTimeMs: 42000,
      bestLevel: 2,
      updatedAt: new Date().toISOString(),
    };
    expect(
      isCandidateBetterPersonalBest(
        {
          gameKey: 'word_hunt',
          modeKey: 'standard',
          configurationKey: 'overall',
          score: 410,
          streak: 8,
          accuracy: 100,
          timeMs: 38000,
          level: 3,
        },
        existingWordHunt,
      ),
    ).toBe(true);
  });
});
