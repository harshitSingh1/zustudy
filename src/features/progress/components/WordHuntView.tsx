import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { createFreshSessionSeed } from '@/services/iq-arena/engine/seededRandom';
import {
  buildStraightLineCellPath,
  calculateWordHuntScore,
  generateWordHuntPuzzle,
  type WordHuntPuzzle,
  verifyWordHuntSelection,
} from '@/services/iq-arena/games/wordHuntEngine';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import type { Language } from '@/types/common';
import type { PersonalBestUpsertResult } from '@/types/iqArena';
import { getIqArenaCopy } from './iqArenaCopy';

interface WordHuntViewProps {
  language: Language;
  onBackToArena: () => void;
}

type WordHuntPhase = 'playing' | 'level_cleared' | 'results';

export const WordHuntView: React.FC<WordHuntViewProps> = ({
  language,
  onBackToArena,
}) => {
  const copy = getIqArenaCopy(language);
  const { getBestForGameMode, recordCompletedRun } = useIqArenaStore();

  const sessionSeedRef = useRef<number>(createFreshSessionSeed());
  const levelStartMsRef = useRef<number>(Date.now());

  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [totalWordsFound, setTotalWordsFound] = useState(0);
  const [phase, setPhase] = useState<WordHuntPhase>('playing');

  const [puzzle, setPuzzle] = useState<WordHuntPuzzle>(() =>
    generateWordHuntPuzzle({
      sessionSeed: sessionSeedRef.current,
      level: 1,
      language,
    }),
  );

  const [foundWordIds, setFoundWordIds] = useState<Set<string>>(new Set());
  const [foundCellIndices, setFoundCellIndices] = useState<Set<number>>(
    new Set(),
  );

  // Interactive selection state (supports both drag and tap-start -> tap-end)
  const [anchorCellIndex, setAnchorCellIndex] = useState<number | null>(null);
  const [hoverCellIndex, setHoverCellIndex] = useState<number | null>(null);
  const [isPointerDragging, setIsPointerDragging] = useState(false);

  const [upsertResult, setUpsertResult] =
    useState<PersonalBestUpsertResult | null>(null);

  // Regenerate if global language switches while on level 1
  useEffect(() => {
    const nextPuzzle = generateWordHuntPuzzle({
      sessionSeed: sessionSeedRef.current,
      level,
      language,
    });
    setPuzzle(nextPuzzle);
    setFoundWordIds(new Set());
    setFoundCellIndices(new Set());
    setAnchorCellIndex(null);
    setHoverCellIndex(null);
    levelStartMsRef.current = Date.now();
  }, [language, level]);

  const activePreviewPath = useMemo(() => {
    if (anchorCellIndex === null) return [];
    const targetEnd = hoverCellIndex ?? anchorCellIndex;
    return (
      buildStraightLineCellPath(
        puzzle.gridSize,
        anchorCellIndex,
        targetEnd,
      ) ?? [anchorCellIndex]
    );
  }, [anchorCellIndex, hoverCellIndex, puzzle.gridSize]);

  const activePreviewSet = useMemo(
    () => new Set(activePreviewPath),
    [activePreviewPath],
  );

  const commitPathSelection = useCallback(
    async (path: number[]) => {
      if (path.length < 2) return false;
      const matched = verifyWordHuntSelection({
        puzzle,
        selectedCellIndices: path,
        alreadyFoundWordIds: foundWordIds,
      });

      if (!matched) {
        return false;
      }

      const nextFoundWords = new Set(foundWordIds);
      nextFoundWords.add(matched.id);

      const nextFoundCells = new Set(foundCellIndices);
      for (const idx of path) {
        nextFoundCells.add(idx);
      }

      setFoundWordIds(nextFoundWords);
      setFoundCellIndices(nextFoundCells);
      setAnchorCellIndex(null);
      setHoverCellIndex(null);
      setIsPointerDragging(false);

      const nextTotalWords = totalWordsFound + 1;
      setTotalWordsFound(nextTotalWords);

      // Check if all target words in this puzzle have been found
      if (nextFoundWords.size >= puzzle.targetWords.length) {
        const elapsedSeconds = Math.max(
          1,
          Math.round((Date.now() - levelStartMsRef.current) / 1000),
        );
        const levelGain = calculateWordHuntScore({
          completedLevel: puzzle.level,
          wordsFoundCount: puzzle.targetWords.length,
          elapsedSeconds,
        });
        const updatedScore = score + levelGain;
        setScore(updatedScore);
        setPhase('level_cleared');

        const res = await recordCompletedRun({
          gameKey: 'word_hunt',
          modeKey: 'standard',
          configurationKey: 'overall',
          score: updatedScore,
          streak: nextTotalWords,
          level: puzzle.level,
        });
        setUpsertResult(res);
      } else {
        setScore((prev) => prev + 20);
      }

      return true;
    },
    [
      foundCellIndices,
      foundWordIds,
      puzzle,
      recordCompletedRun,
      score,
      totalWordsFound,
    ],
  );

  const handleCellPointerDown = (cellIdx: number) => {
    if (phase !== 'playing') return;

    // If user already tapped a start cell and now taps an end cell, try completing that line first
    if (anchorCellIndex !== null && anchorCellIndex !== cellIdx) {
      const candidatePath = buildStraightLineCellPath(
        puzzle.gridSize,
        anchorCellIndex,
        cellIdx,
      );
      if (candidatePath && candidatePath.length >= 2) {
        void commitPathSelection(candidatePath).then((matched) => {
          if (!matched) {
            setAnchorCellIndex(cellIdx);
            setHoverCellIndex(cellIdx);
            setIsPointerDragging(true);
          }
        });
        return;
      }
    }

    setAnchorCellIndex(cellIdx);
    setHoverCellIndex(cellIdx);
    setIsPointerDragging(true);
  };

  const handleCellPointerEnter = (cellIdx: number) => {
    if (!isPointerDragging || anchorCellIndex === null) return;
    setHoverCellIndex(cellIdx);
  };

  const handlePointerUpGlobal = useCallback(() => {
    if (!isPointerDragging) return;
    setIsPointerDragging(false);

    if (
      anchorCellIndex !== null &&
      hoverCellIndex !== null &&
      anchorCellIndex !== hoverCellIndex
    ) {
      const candidatePath = buildStraightLineCellPath(
        puzzle.gridSize,
        anchorCellIndex,
        hoverCellIndex,
      );
      if (candidatePath && candidatePath.length >= 2) {
        void commitPathSelection(candidatePath).then((matched) => {
          if (!matched) {
            setAnchorCellIndex(null);
            setHoverCellIndex(null);
          }
        });
      } else {
        setAnchorCellIndex(null);
        setHoverCellIndex(null);
      }
    }
  }, [
    anchorCellIndex,
    commitPathSelection,
    hoverCellIndex,
    isPointerDragging,
    puzzle.gridSize,
  ]);

  useEffect(() => {
    window.addEventListener('pointerup', handlePointerUpGlobal);
    return () => window.removeEventListener('pointerup', handlePointerUpGlobal);
  }, [handlePointerUpGlobal]);

  const startFreshRun = () => {
    sessionSeedRef.current = createFreshSessionSeed();
    setScore(0);
    setTotalWordsFound(0);
    setUpsertResult(null);
    setPhase('playing');
    if (level === 1) {
      const freshPuzzle = generateWordHuntPuzzle({
        sessionSeed: sessionSeedRef.current,
        level: 1,
        language,
      });
      setPuzzle(freshPuzzle);
      setFoundWordIds(new Set());
      setFoundCellIndices(new Set());
      setAnchorCellIndex(null);
      setHoverCellIndex(null);
      levelStartMsRef.current = Date.now();
    } else {
      setLevel(1);
    }
  };

  const advanceToNextLevel = () => {
    setPhase('playing');
    setLevel((prev) => prev + 1);
  };

  const finishAndShowSummary = async () => {
    if (score > 0 || totalWordsFound > 0) {
      const res = await recordCompletedRun({
        gameKey: 'word_hunt',
        modeKey: 'standard',
        configurationKey: 'overall',
        score,
        streak: totalWordsFound,
        level,
      });
      setUpsertResult(res);
    }
    setPhase('results');
  };

  const existingBest = getBestForGameMode('word_hunt', 'standard');

  if (phase === 'results') {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {upsertResult?.isNewBest ? (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1 text-sm font-extrabold text-amber-600 dark:text-amber-400">
            <Sparkles className="h-4 w-4" />
            {copy.newPersonalBestBadge}
          </div>
        ) : (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Trophy className="h-4 w-4 text-amber-500" />
            {copy.personalBestMatchedOrKept}
          </div>
        )}

        <h2 className="text-2xl font-black text-slate-900 dark:text-white">
          {copy.wordHuntTitle}
        </h2>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {copy.levelLabel}
            </p>
            <p className="mt-1 font-mono text-3xl font-black text-violet-600 dark:text-violet-400">
              {level}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {copy.scoreLabel}
            </p>
            <p className="mt-1 font-mono text-3xl font-black text-slate-900 dark:text-white">
              {score}
            </p>
          </div>
        </div>

        {existingBest && (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            {copy.bestLevelLabel}:{' '}
            <strong className="font-mono text-slate-800 dark:text-slate-200">
              {existingBest.bestLevel ?? 1}
            </strong>{' '}
            • {copy.bestScoreLabel}:{' '}
            <strong className="font-mono text-slate-800 dark:text-slate-200">
              {existingBest.bestScore}
            </strong>
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            onClick={startFreshRun}
            className="bg-violet-600 text-white hover:bg-violet-500 text-[15px] font-bold gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            {copy.playAgainBtn}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onBackToArena}
            className="text-[15px]"
          >
            {copy.backToArenaBtn}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBackToArena}
            className="gap-1.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            {copy.exitGameBtn}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={startFreshRun}
            className="gap-1.5 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            {copy.restartGameBtn}
          </Button>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.levelLabel}
            </span>
            <span className="font-mono text-lg font-black tabular-nums text-violet-600 dark:text-violet-400">
              {level}
            </span>
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.wordsFoundLabel}
            </span>
            <span className="font-mono text-lg font-black tabular-nums text-rose-600 dark:text-rose-400">
              {foundWordIds.size} / {puzzle.targetWords.length}
            </span>
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.scoreLabel}
            </span>
            <span className="font-mono text-lg font-black tabular-nums text-slate-900 dark:text-white">
              {score}
            </span>
          </div>
        </div>
      </div>

      {/* Main Word Hunt Board */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left/Center: Letter/Akshara Grid */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-7">
          <p className="mb-4 text-sm font-medium text-slate-600 dark:text-slate-300">
            {copy.wordHuntInstructionMsg}
          </p>

          <div
            data-testid="word-hunt-grid"
            className="mx-auto grid max-w-md gap-2 select-none touch-none"
            style={{
              gridTemplateColumns: `repeat(${puzzle.gridSize}, minmax(0, 1fr))`,
            }}
          >
            {puzzle.cells.map((unitText, cellIdx) => {
              const isInActivePreview = activePreviewSet.has(cellIdx);
              const isInFoundWord = foundCellIndices.has(cellIdx);

              return (
                <button
                  key={cellIdx}
                  type="button"
                  onPointerDown={() => handleCellPointerDown(cellIdx)}
                  onPointerEnter={() => handleCellPointerEnter(cellIdx)}
                  className={cn(
                    'aspect-square flex items-center justify-center rounded-xl border-2 font-bold transition-all duration-100',
                    puzzle.isHindi ? 'text-base sm:text-lg' : 'font-mono text-lg sm:text-xl',
                    isInActivePreview
                      ? 'border-rose-500 bg-rose-500 text-white shadow-md scale-[1.04]'
                      : isInFoundWord
                        ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-violet-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100',
                  )}
                >
                  {unitText}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Target Words to Find */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-5">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {copy.wordHuntTitle}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {copy.wordHuntDesc}
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              {puzzle.targetWords.map((target) => {
                const isFound = foundWordIds.has(target.id);
                return (
                  <div
                    key={target.id}
                    data-testid={`word-hunt-target-${target.word}`}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[15px] font-bold transition-all',
                      isFound
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 line-through dark:border-emerald-400/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-800/70 dark:text-white',
                    )}
                  >
                    {isFound && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{target.word}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {phase === 'level_cleared' ? (
            <div className="mt-6 space-y-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <p className="text-base font-extrabold text-emerald-800 dark:text-emerald-200">
                {copy.correctFeedback} {copy.levelLabel} {level} Complete!
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  onClick={advanceToNextLevel}
                  className="bg-emerald-600 text-white hover:bg-emerald-500 text-[15px] font-bold"
                >
                  {copy.nextLevelBtn}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void finishAndShowSummary()}
                  className="text-[15px]"
                >
                  {copy.finishRunBtn}
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => void finishAndShowSummary()}
                className="w-full text-[15px] font-semibold"
              >
                {copy.finishRunBtn}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
