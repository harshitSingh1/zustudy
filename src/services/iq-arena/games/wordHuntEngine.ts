/**
 * Word Hunt Procedural Engine
 * Generates fresh word-search puzzles in English and Hindi across 7 internal themes:
 * - General vocabulary
 * - Nature
 * - Science
 * - Mathematics
 * - Everyday words
 * - Technology
 * - Indian knowledge
 *
 * Strictly handles Devanagari akshara (grapheme cluster) units so Hindi characters,
 * matras, or conjuncts are never split across cells.
 */

import type { Language } from '@/types/common';
import { createSeededRng, type SeededRng } from '../engine/seededRandom';

export type WordHuntThemeKey =
  | 'general'
  | 'nature'
  | 'science'
  | 'mathematics'
  | 'everyday'
  | 'technology'
  | 'indian_knowledge';

export type WordHuntDifficultyTier =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'expert';

export interface VocabularyEntry {
  word: string;
  /** Pre-verified single-cell units (English uppercase letters or Hindi akshara clusters) */
  units: readonly string[];
  theme: WordHuntThemeKey;
}

/**
 * Segments a string into indivisible visual grid units (Devanagari aksharas or ASCII letters).
 * Keeps base consonants, virama conjuncts, vowel matras, anusvara, chandrabindu, and visarga together.
 */
export function segmentWordIntoGridUnits(word: string, isHindi: boolean): string[] {
  const trimmed = word.trim();
  if (!trimmed) return [];

  if (!isHindi) {
    return trimmed
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .split('');
  }

  // Use Intl.Segmenter when available in the runtime
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('hi', { granularity: 'grapheme' });
    const segments: string[] = [];
    for (const item of segmenter.segment(trimmed)) {
      const seg = item.segment.trim();
      if (seg) segments.push(seg);
    }
    if (segments.length > 0) return segments;
  }

  // Deterministic regex fallback for Devanagari akshara clusters
  const devanagariExtending =
    /[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962\u0963]/;
  const virama = '\u094D';
  const chars = Array.from(trimmed);
  const clusters: string[] = [];

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === ' ') continue;
    if (clusters.length === 0) {
      clusters.push(ch);
      continue;
    }
    const prevCluster = clusters[clusters.length - 1];
    const prevLastChar = prevCluster[prevCluster.length - 1];
    if (devanagariExtending.test(ch) || prevLastChar === virama) {
      clusters[clusters.length - 1] = prevCluster + ch;
    } else {
      clusters.push(ch);
    }
  }

  return clusters;
}

const ENGLISH_WORD_BANK: readonly VocabularyEntry[] = [
  // General vocabulary
  { word: 'FOCUS', units: ['F', 'O', 'C', 'U', 'S'], theme: 'general' },
  { word: 'LOGIC', units: ['L', 'O', 'G', 'I', 'C'], theme: 'general' },
  { word: 'SMART', units: ['S', 'M', 'A', 'R', 'T'], theme: 'general' },
  { word: 'SHARP', units: ['S', 'H', 'A', 'R', 'P'], theme: 'general' },
  { word: 'THINK', units: ['T', 'H', 'I', 'N', 'K'], theme: 'general' },
  { word: 'WISDOM', units: ['W', 'I', 'S', 'D', 'O', 'M'], theme: 'general' },
  { word: 'GENIUS', units: ['G', 'E', 'N', 'I', 'U', 'S'], theme: 'general' },
  { word: 'SKILL', units: ['S', 'K', 'I', 'L', 'L'], theme: 'general' },
  { word: 'MIND', units: ['M', 'I', 'N', 'D'], theme: 'general' },
  { word: 'GOAL', units: ['G', 'O', 'A', 'L'], theme: 'general' },

  // Nature
  { word: 'RIVER', units: ['R', 'I', 'V', 'E', 'R'], theme: 'nature' },
  { word: 'FOREST', units: ['F', 'O', 'R', 'E', 'S', 'T'], theme: 'nature' },
  { word: 'OCEAN', units: ['O', 'C', 'E', 'A', 'N'], theme: 'nature' },
  { word: 'CLOUD', units: ['C', 'L', 'O', 'U', 'D'], theme: 'nature' },
  { word: 'BREEZE', units: ['B', 'R', 'E', 'E', 'Z', 'E'], theme: 'nature' },
  { word: 'VALLEY', units: ['V', 'A', 'L', 'L', 'E', 'Y'], theme: 'nature' },
  { word: 'TREE', units: ['T', 'R', 'E', 'E'], theme: 'nature' },
  { word: 'RAIN', units: ['R', 'A', 'I', 'N'], theme: 'nature' },
  { word: 'STAR', units: ['S', 'T', 'A', 'R'], theme: 'nature' },

  // Science
  { word: 'ATOM', units: ['A', 'T', 'O', 'M'], theme: 'science' },
  { word: 'ENERGY', units: ['E', 'N', 'E', 'R', 'G', 'Y'], theme: 'science' },
  { word: 'FORCE', units: ['F', 'O', 'R', 'C', 'E'], theme: 'science' },
  { word: 'OPTICS', units: ['O', 'P', 'T', 'I', 'C', 'S'], theme: 'science' },
  { word: 'ORBIT', units: ['O', 'R', 'B', 'I', 'T'], theme: 'science' },
  { word: 'PHOTON', units: ['P', 'H', 'O', 'T', 'O', 'N'], theme: 'science' },
  { word: 'PROTON', units: ['P', 'R', 'O', 'T', 'O', 'N'], theme: 'science' },
  { word: 'MAGNET', units: ['M', 'A', 'G', 'N', 'E', 'T'], theme: 'science' },
  { word: 'CELL', units: ['C', 'E', 'L', 'L'], theme: 'science' },
  { word: 'WAVE', units: ['W', 'A', 'V', 'E'], theme: 'science' },

  // Mathematics
  { word: 'PRIME', units: ['P', 'R', 'I', 'M', 'E'], theme: 'mathematics' },
  { word: 'RATIO', units: ['R', 'A', 'T', 'I', 'O'], theme: 'mathematics' },
  { word: 'ANGLE', units: ['A', 'N', 'G', 'L', 'E'], theme: 'mathematics' },
  { word: 'VECTOR', units: ['V', 'E', 'C', 'T', 'O', 'R'], theme: 'mathematics' },
  { word: 'MATRIX', units: ['M', 'A', 'T', 'R', 'I', 'X'], theme: 'mathematics' },
  { word: 'FACTOR', units: ['F', 'A', 'C', 'T', 'O', 'R'], theme: 'mathematics' },
  { word: 'RADIUS', units: ['R', 'A', 'D', 'I', 'U', 'S'], theme: 'mathematics' },
  { word: 'CUBE', units: ['C', 'U', 'B', 'E'], theme: 'mathematics' },
  { word: 'ROOT', units: ['R', 'O', 'O', 'T'], theme: 'mathematics' },
  { word: 'AREA', units: ['A', 'R', 'E', 'A'], theme: 'mathematics' },

  // Everyday words
  { word: 'BOOK', units: ['B', 'O', 'O', 'K'], theme: 'everyday' },
  { word: 'CLOCK', units: ['C', 'L', 'O', 'C', 'K'], theme: 'everyday' },
  { word: 'LIGHT', units: ['L', 'I', 'G', 'H', 'T'], theme: 'everyday' },
  { word: 'SPARK', units: ['S', 'P', 'A', 'R', 'K'], theme: 'everyday' },
  { word: 'SPEED', units: ['S', 'P', 'E', 'E', 'D'], theme: 'everyday' },
  { word: 'HABIT', units: ['H', 'A', 'B', 'I', 'T'], theme: 'everyday' },
  { word: 'QUEST', units: ['Q', 'U', 'E', 'S', 'T'], theme: 'everyday' },
  { word: 'NOTES', units: ['N', 'O', 'T', 'E', 'S'], theme: 'everyday' },

  // Technology
  { word: 'PIXEL', units: ['P', 'I', 'X', 'E', 'L'], theme: 'technology' },
  { word: 'BINARY', units: ['B', 'I', 'N', 'A', 'R', 'Y'], theme: 'technology' },
  { word: 'CLOUD', units: ['C', 'L', 'O', 'U', 'D'], theme: 'technology' },
  { word: 'SERVER', units: ['S', 'E', 'R', 'V', 'E', 'R'], theme: 'technology' },
  { word: 'SIGNAL', units: ['S', 'I', 'G', 'N', 'A', 'L'], theme: 'technology' },
  { word: 'SENSOR', units: ['S', 'E', 'N', 'S', 'O', 'R'], theme: 'technology' },
  { word: 'DATA', units: ['D', 'A', 'T', 'A'], theme: 'technology' },
  { word: 'CODE', units: ['C', 'O', 'D', 'E'], theme: 'technology' },

  // Indian knowledge
  { word: 'BHARAT', units: ['B', 'H', 'A', 'R', 'A', 'T'], theme: 'indian_knowledge' },
  { word: 'GANGA', units: ['G', 'A', 'N', 'G', 'A'], theme: 'indian_knowledge' },
  { word: 'YOGA', units: ['Y', 'O', 'G', 'A'], theme: 'indian_knowledge' },
  { word: 'VEDA', units: ['V', 'E', 'D', 'A'], theme: 'indian_knowledge' },
  { word: 'ASHOKA', units: ['A', 'S', 'H', 'O', 'K', 'A'], theme: 'indian_knowledge' },
  { word: 'KAVERI', units: ['K', 'A', 'V', 'E', 'R', 'I'], theme: 'indian_knowledge' },
  { word: 'HIMALA', units: ['H', 'I', 'M', 'A', 'L', 'A'], theme: 'indian_knowledge' },
  { word: 'LOTUS', units: ['L', 'O', 'T', 'U', 'S'], theme: 'indian_knowledge' },
] as const;

/**
 * Curated Hindi vocabulary with pre-verified single-akshara grapheme units.
 * No character, matra, or conjunct is ever split across cells.
 */
const HINDI_WORD_BANK: readonly VocabularyEntry[] = [
  // General vocabulary
  { word: 'ज्ञान', units: ['ज्ञा', 'न'], theme: 'general' },
  { word: 'लक्ष्य', units: ['ल', 'क्ष्य'], theme: 'general' },
  { word: 'सफलता', units: ['स', 'फ', 'ल', 'ता'], theme: 'general' },
  { word: 'विचार', units: ['वि', 'चा', 'र'], theme: 'general' },
  { word: 'बुद्धि', units: ['बु', 'द्धि'], theme: 'general' },
  { word: 'साहस', units: ['सा', 'ह', 'स'], theme: 'general' },
  { word: 'एकाग्र', units: ['ए', 'का', 'ग्र'], theme: 'general' },
  { word: 'मेहनत', units: ['मे', 'ह', 'न', 'त'], theme: 'general' },
  { word: 'कौशल', units: ['कौ', 'श', 'ल'], theme: 'general' },

  // Nature
  { word: 'नदी', units: ['न', 'दी'], theme: 'nature' },
  { word: 'पर्वत', units: ['प', 'र्व', 'त'], theme: 'nature' },
  { word: 'सागर', units: ['सा', 'ग', 'र'], theme: 'nature' },
  { word: 'बादल', units: ['बा', 'द', 'ल'], theme: 'nature' },
  { word: 'पवन', units: ['प', 'व', 'न'], theme: 'nature' },
  { word: 'वनस्पति', units: ['व', 'न', 'स्प', 'ति'], theme: 'nature' },
  { word: 'आकाश', units: ['आ', 'का', 'श'], theme: 'nature' },
  { word: 'किरण', units: ['कि', 'र', 'ण'], theme: 'nature' },
  { word: 'धरती', units: ['ध', 'र', 'ती'], theme: 'nature' },

  // Science
  { word: 'विज्ञान', units: ['वि', 'ज्ञा', 'न'], theme: 'science' },
  { word: 'ऊर्जा', units: ['ऊ', 'र्जा'], theme: 'science' },
  { word: 'परमाणु', units: ['प', 'र', 'मा', 'णु'], theme: 'science' },
  { word: 'प्रकाश', units: ['प्र', 'का', 'श'], theme: 'science' },
  { word: 'गति', units: ['ग', 'ति'], theme: 'science' },
  { word: 'चुंबक', units: ['चुं', 'ब', 'क'], theme: 'science' },
  { word: 'तरंग', units: ['त', 'रं', 'ग'], theme: 'science' },
  { word: 'अणु', units: ['अ', 'णु'], theme: 'science' },

  // Mathematics
  { word: 'गणित', units: ['ग', 'णि', 'त'], theme: 'mathematics' },
  { word: 'संख्या', units: ['सं', 'ख्या'], theme: 'mathematics' },
  { word: 'अनुपात', units: ['अ', 'नु', 'पा', 'त'], theme: 'mathematics' },
  { word: 'त्रिज्या', units: ['त्रि', 'ज्या'], theme: 'mathematics' },
  { word: 'कोण', units: ['को', 'ण'], theme: 'mathematics' },
  { word: 'वर्ग', units: ['व', 'र्ग'], theme: 'mathematics' },
  { word: 'भिन्न', units: ['भि', 'न्न'], theme: 'mathematics' },
  { word: 'सूत्र', units: ['सू', 'त्र'], theme: 'mathematics' },

  // Everyday words
  { word: 'पुस्तक', units: ['पु', 'स्त', 'क'], theme: 'everyday' },
  { word: 'समय', units: ['स', 'म', 'य'], theme: 'everyday' },
  { word: 'अभ्यास', units: ['अ', 'भ्या', 'स'], theme: 'everyday' },
  { word: 'नियम', units: ['नि', 'य', 'म'], theme: 'everyday' },
  { word: 'प्रगति', units: ['प्र', 'ग', 'ति'], theme: 'everyday' },
  { word: 'शिक्षा', units: ['शि', 'क्षा'], theme: 'everyday' },

  // Technology
  { word: 'सूचना', units: ['सू', 'च', 'ना'], theme: 'technology' },
  { word: 'प्रणाली', units: ['प्र', 'णा', 'ली'], theme: 'technology' },
  { word: 'संकेत', units: ['सं', 'के', 'त'], theme: 'technology' },
  { word: 'तकनीक', units: ['त', 'क', 'नी', 'क'], theme: 'technology' },
  { word: 'यंत्र', units: ['यं', 'त्र'], theme: 'technology' },

  // Indian knowledge
  { word: 'भारत', units: ['भा', 'र', 'त'], theme: 'indian_knowledge' },
  { word: 'हिमालय', units: ['हि', 'मा', 'ल', 'य'], theme: 'indian_knowledge' },
  { word: 'गंगा', units: ['गं', 'गा'], theme: 'indian_knowledge' },
  { word: 'कावेरी', units: ['का', 'वे', 'री'], theme: 'indian_knowledge' },
  { word: 'नालंदा', units: ['ना', 'लं', 'दा'], theme: 'indian_knowledge' },
  { word: 'आर्यभट', units: ['आ', 'र्य', 'भ', 'ट'], theme: 'indian_knowledge' },
  { word: 'योग', units: ['यो', 'ग'], theme: 'indian_knowledge' },
  { word: 'कमल', units: ['क', 'म', 'ल'], theme: 'indian_knowledge' },
] as const;

const ENGLISH_FILLER_UNITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const HINDI_FILLER_UNITS = [
  'क',
  'ख',
  'ग',
  'च',
  'ज',
  'त',
  'द',
  'न',
  'प',
  'ब',
  'भ',
  'म',
  'य',
  'र',
  'ल',
  'व',
  'श',
  'स',
  'ह',
  'का',
  'कि',
  'ता',
  'ना',
  'मा',
  'रा',
  'सा',
  'वि',
  'प्र',
  'सु',
  'नि',
];

export interface PlacedWordTarget {
  id: string;
  word: string;
  units: readonly string[];
  theme: WordHuntThemeKey;
  /** Ordered cell indices (row * gridSize + col) where the word was placed */
  cellIndices: number[];
}

export interface WordHuntPuzzle {
  id: string;
  level: number;
  tier: WordHuntDifficultyTier;
  gridSize: number;
  /** Flat array of length gridSize * gridSize containing single-cell units */
  cells: string[];
  targetWords: PlacedWordTarget[];
  isHindi: boolean;
}

type DirectionDelta = readonly [number, number];

const FORWARD_HV_DIRECTIONS: readonly DirectionDelta[] = [
  [0, 1], // Right
  [1, 0], // Down
];

const FORWARD_HVD_DIRECTIONS: readonly DirectionDelta[] = [
  [0, 1], // Right
  [1, 0], // Down
  [1, 1], // Down-Right
  [-1, 1], // Up-Right
];

const ADVANCED_DIRECTIONS: readonly DirectionDelta[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [-1, 1],
  [0, -1], // Left
  [-1, 0], // Up
];

const ALL_EIGHT_DIRECTIONS: readonly DirectionDelta[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [-1, 1],
  [0, -1],
  [-1, 0],
  [-1, -1],
  [1, -1],
];

export function getWordHuntTierForLevel(level: number): {
  tier: WordHuntDifficultyTier;
  gridSize: number;
  targetWordCount: number;
  maxUnitLength: number;
  directions: readonly DirectionDelta[];
} {
  if (level <= 2) {
    return {
      tier: 'beginner',
      gridSize: 6,
      targetWordCount: 4,
      maxUnitLength: 5,
      directions: FORWARD_HV_DIRECTIONS,
    };
  }
  if (level <= 4) {
    return {
      tier: 'intermediate',
      gridSize: 7,
      targetWordCount: 5,
      maxUnitLength: 6,
      directions: FORWARD_HVD_DIRECTIONS,
    };
  }
  if (level <= 6) {
    return {
      tier: 'advanced',
      gridSize: 8,
      targetWordCount: 6,
      maxUnitLength: 7,
      directions: ADVANCED_DIRECTIONS,
    };
  }
  return {
    tier: 'expert',
    gridSize: 9,
    targetWordCount: 7,
    maxUnitLength: 8,
    directions: ALL_EIGHT_DIRECTIONS,
  };
}

function tryPlaceWordOnGrid(params: {
  rng: SeededRng;
  grid: (string | null)[];
  gridSize: number;
  entry: VocabularyEntry;
  directions: readonly DirectionDelta[];
}): number[] | null {
  const { rng, grid, gridSize, entry, directions } = params;
  const units = entry.units;
  const len = units.length;
  if (len === 0 || len > gridSize) return null;

  const shuffledDirs = rng.shuffle(directions);
  const allStartIndices = rng.shuffle(
    Array.from({ length: gridSize * gridSize }, (_, idx) => idx),
  );

  for (const startIdx of allStartIndices) {
    const startRow = Math.floor(startIdx / gridSize);
    const startCol = startIdx % gridSize;

    for (const [dRow, dCol] of shuffledDirs) {
      const endRow = startRow + dRow * (len - 1);
      const endCol = startCol + dCol * (len - 1);
      if (
        endRow < 0 ||
        endRow >= gridSize ||
        endCol < 0 ||
        endCol >= gridSize
      ) {
        continue;
      }

      const candidateIndices: number[] = [];
      let conflict = false;

      for (let step = 0; step < len; step += 1) {
        const r = startRow + dRow * step;
        const c = startCol + dCol * step;
        const cellIdx = r * gridSize + c;
        const existingUnit = grid[cellIdx];
        if (existingUnit !== null && existingUnit !== units[step]) {
          conflict = true;
          break;
        }
        candidateIndices.push(cellIdx);
      }

      if (!conflict) {
        for (let step = 0; step < len; step += 1) {
          grid[candidateIndices[step]] = units[step];
        }
        return candidateIndices;
      }
    }
  }

  return null;
}

export function generateWordHuntPuzzle(params: {
  sessionSeed: number;
  level: number;
  language: Language;
}): WordHuntPuzzle {
  const level = Math.max(1, Math.round(params.level));
  const isHindi = params.language === 'hi';
  const config = getWordHuntTierForLevel(level);
  const { tier, gridSize, targetWordCount, maxUnitLength, directions } = config;

  const derivedSeed =
    (params.sessionSeed ^
      Math.imul(level, 2654435761) ^
      (isHindi ? 0x9e3779b9 : 0x85ebca6b)) >>>
    0;
  const rng = createSeededRng(derivedSeed || 1);

  const sourceBank = isHindi ? HINDI_WORD_BANK : ENGLISH_WORD_BANK;
  const eligible = sourceBank.filter(
    (entry) =>
      entry.units.length >= 2 &&
      entry.units.length <= Math.min(gridSize, maxUnitLength),
  );

  // Deduplicate by word string and sort longest-first among a shuffled subset for reliable placement
  const uniqueMap = new Map<string, VocabularyEntry>();
  for (const item of rng.shuffle(eligible)) {
    if (!uniqueMap.has(item.word)) {
      uniqueMap.set(item.word, item);
    }
  }
  const candidatePool = Array.from(uniqueMap.values());

  const grid: (string | null)[] = Array.from(
    { length: gridSize * gridSize },
    () => null,
  );
  const placedWords: PlacedWordTarget[] = [];
  const usedWordSet = new Set<string>();

  for (const entry of candidatePool) {
    if (placedWords.length >= targetWordCount) break;
    if (usedWordSet.has(entry.word)) continue;

    const placedCellIndices = tryPlaceWordOnGrid({
      rng,
      grid,
      gridSize,
      entry,
      directions,
    });

    if (placedCellIndices) {
      usedWordSet.add(entry.word);
      placedWords.push({
        id: `wh_${derivedSeed}_${placedWords.length}`,
        word: entry.word,
        units: entry.units,
        theme: entry.theme,
        cellIndices: placedCellIndices,
      });
    }
  }

  // Fill remaining empty cells with valid single-cell units
  const fillerPool = isHindi ? HINDI_FILLER_UNITS : ENGLISH_FILLER_UNITS;
  const filledCells: string[] = grid.map(
    (cell) => cell ?? rng.pick(fillerPool),
  );

  return {
    id: `wh_puzzle_${derivedSeed}_${level}`,
    level,
    tier,
    gridSize,
    cells: filledCells,
    targetWords: placedWords,
    isHindi,
  };
}

/**
 * Computes a straight-line path of cell indices from startCellIndex to endCellIndex
 * if and only if they lie on the same row, column, or 45-degree diagonal.
 * Returns null if the two cells do not form a valid straight line.
 */
export function buildStraightLineCellPath(
  gridSize: number,
  startCellIndex: number,
  endCellIndex: number,
): number[] | null {
  if (
    startCellIndex < 0 ||
    endCellIndex < 0 ||
    startCellIndex >= gridSize * gridSize ||
    endCellIndex >= gridSize * gridSize
  ) {
    return null;
  }

  const r1 = Math.floor(startCellIndex / gridSize);
  const c1 = startCellIndex % gridSize;
  const r2 = Math.floor(endCellIndex / gridSize);
  const c2 = endCellIndex % gridSize;

  const dRow = r2 - r1;
  const dCol = c2 - c1;

  if (dRow === 0 && dCol === 0) {
    return [startCellIndex];
  }

  const absRow = Math.abs(dRow);
  const absCol = Math.abs(dCol);

  // Must be horizontal, vertical, or exact 45-degree diagonal
  if (dRow !== 0 && dCol !== 0 && absRow !== absCol) {
    return null;
  }

  const steps = Math.max(absRow, absCol);
  const stepRow = Math.sign(dRow);
  const stepCol = Math.sign(dCol);

  const path: number[] = [];
  for (let s = 0; s <= steps; s += 1) {
    const r = r1 + stepRow * s;
    const c = c1 + stepCol * s;
    path.push(r * gridSize + c);
  }
  return path;
}

/**
 * Validates whether a selected straight-line cell path matches any unfound target word
 * in the puzzle (supporting both forward and reverse drag selection).
 */
export function verifyWordHuntSelection(params: {
  puzzle: WordHuntPuzzle;
  selectedCellIndices: readonly number[];
  alreadyFoundWordIds: ReadonlySet<string>;
}): PlacedWordTarget | null {
  const { puzzle, selectedCellIndices, alreadyFoundWordIds } = params;
  if (selectedCellIndices.length < 2) return null;

  const firstIdx = selectedCellIndices[0];
  const lastIdx = selectedCellIndices[selectedCellIndices.length - 1];
  const canonicalLine = buildStraightLineCellPath(
    puzzle.gridSize,
    firstIdx,
    lastIdx,
  );
  if (!canonicalLine || canonicalLine.length !== selectedCellIndices.length) {
    return null;
  }

  // Verify the user's path matches the straight line
  for (let i = 0; i < canonicalLine.length; i += 1) {
    if (canonicalLine[i] !== selectedCellIndices[i]) {
      return null;
    }
  }

  const selectedUnitsForward = canonicalLine.map((idx) => puzzle.cells[idx]);
  const selectedUnitsReverse = [...selectedUnitsForward].reverse();

  for (const target of puzzle.targetWords) {
    if (alreadyFoundWordIds.has(target.id)) continue;
    if (target.units.length !== canonicalLine.length) continue;

    const matchesForward = target.units.every(
      (u, idx) => u === selectedUnitsForward[idx],
    );
    const matchesReverse = target.units.every(
      (u, idx) => u === selectedUnitsReverse[idx],
    );

    if (matchesForward || matchesReverse) {
      return target;
    }
  }

  return null;
}

export function calculateWordHuntScore(params: {
  completedLevel: number;
  wordsFoundCount: number;
  elapsedSeconds: number;
}): number {
  const base = params.wordsFoundCount * 20 + params.completedLevel * 35;
  const speedBonus = Math.max(0, Math.round((90 - params.elapsedSeconds) * 0.6));
  return base + speedBonus;
}
