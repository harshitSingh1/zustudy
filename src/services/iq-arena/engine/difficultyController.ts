/**
 * Module 3: Difficulty Controller
 * Implements the 6 progressive stages and in-memory per-topic adaptive difficulty.
 */

import type { DifficultyStage, SpeedMathTopicId } from '@/types/iqArena';
import type { Language } from '@/types/common';

export interface DifficultyStageMeta {
  stage: DifficultyStage;
  nameEn: string;
  nameHi: string;
  nameHinglish: string;
  targetResponseMs: number;
}

export const DIFFICULTY_STAGES: Record<DifficultyStage, DifficultyStageMeta> = {
  1: {
    stage: 1,
    nameEn: 'Foundation',
    nameHi: 'आधार (Foundation)',
    nameHinglish: 'Foundation',
    targetResponseMs: 5500,
  },
  2: {
    stage: 2,
    nameEn: 'Developing',
    nameHi: 'विकासशील (Developing)',
    nameHinglish: 'Developing',
    targetResponseMs: 6500,
  },
  3: {
    stage: 3,
    nameEn: 'Intermediate',
    nameHi: 'मध्यम (Intermediate)',
    nameHinglish: 'Intermediate',
    targetResponseMs: 7500,
  },
  4: {
    stage: 4,
    nameEn: 'Advanced',
    nameHi: 'उन्नत (Advanced)',
    nameHinglish: 'Advanced',
    targetResponseMs: 9000,
  },
  5: {
    stage: 5,
    nameEn: 'Expert',
    nameHi: 'विशेषज्ञ (Expert)',
    nameHinglish: 'Expert',
    targetResponseMs: 10500,
  },
  6: {
    stage: 6,
    nameEn: 'Master',
    nameHi: 'मास्टर (Master)',
    nameHinglish: 'Master',
    targetResponseMs: 12000,
  },
};

export function getLocalizedStageName(
  stage: DifficultyStage,
  language: Language,
): string {
  const meta = DIFFICULTY_STAGES[stage] ?? DIFFICULTY_STAGES[1];
  if (language === 'hi') return meta.nameHi;
  if (language === 'hinglish') return meta.nameHinglish;
  return meta.nameEn;
}

export function clampDifficultyStage(value: number): DifficultyStage {
  const clamped = Math.min(6, Math.max(1, Math.round(value)));
  return clamped as DifficultyStage;
}

export interface TopicAdaptiveState {
  currentStage: DifficultyStage;
  consecutiveCorrect: number;
  consecutiveFastCorrect: number;
  consecutiveWrong: number;
}

export type SessionAdaptiveStateMap = Partial<
  Record<SpeedMathTopicId, TopicAdaptiveState>
>;

export function createInitialTopicAdaptiveState(
  initialStage: DifficultyStage = 1,
): TopicAdaptiveState {
  return {
    currentStage: initialStage,
    consecutiveCorrect: 0,
    consecutiveFastCorrect: 0,
    consecutiveWrong: 0,
  };
}

/**
 * Updates the in-memory difficulty for a specific topic based on accuracy and response speed.
 * Never skips multiple stages at once.
 */
export function updateTopicAdaptiveDifficulty(
  prevState: TopicAdaptiveState | undefined,
  params: {
    isCorrect: boolean;
    responseTimeMs: number;
  },
): TopicAdaptiveState {
  const state = prevState ?? createInitialTopicAdaptiveState(1);
  const stageMeta = DIFFICULTY_STAGES[state.currentStage];
  const isFast = params.responseTimeMs <= stageMeta.targetResponseMs;

  if (params.isCorrect) {
    const nextCorrect = state.consecutiveCorrect + 1;
    const nextFast = isFast ? state.consecutiveFastCorrect + 1 : 0;

    // Advance when fast & consistently accurate (2 fast in a row) or 3 correct in a row
    if (nextFast >= 2 || nextCorrect >= 3) {
      return {
        currentStage: clampDifficultyStage(state.currentStage + 1),
        consecutiveCorrect: 0,
        consecutiveFastCorrect: 0,
        consecutiveWrong: 0,
      };
    }

    return {
      currentStage: state.currentStage,
      consecutiveCorrect: nextCorrect,
      consecutiveFastCorrect: nextFast,
      consecutiveWrong: 0,
    };
  }

  // Incorrect answer
  const nextWrong = state.consecutiveWrong + 1;
  // Reduce difficulty after repeated mistakes (2 in a row) or if a fast guess failed at high stage
  if (nextWrong >= 2) {
    return {
      currentStage: clampDifficultyStage(state.currentStage - 1),
      consecutiveCorrect: 0,
      consecutiveFastCorrect: 0,
      consecutiveWrong: 0,
    };
  }

  return {
    currentStage: state.currentStage,
    consecutiveCorrect: 0,
    consecutiveFastCorrect: 0,
    consecutiveWrong: nextWrong,
  };
}
