import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { createFreshSessionSeed } from '@/services/iq-arena/engine/seededRandom';
import {
  calculateGridRecallScore,
  generateGridRecallRound,
  type GridRecallRoundSpec,
  verifyGridRecallSelection,
} from '@/services/iq-arena/games/gridRecallEngine';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import type { Language } from '@/types/common';
import type { PersonalBestUpsertResult } from '@/types/iqArena';
import { getIqArenaCopy } from './iqArenaCopy';

interface GridRecallViewProps {
  language: Language;
  onBackToArena: () => void;
}

type GridPhase = 'memorize' | 'recall' | 'reveal_mistake' | 'results';

export const GridRecallView: React.FC<GridRecallViewProps> = ({
  language,
  onBackToArena,
}) => {
  const copy = getIqArenaCopy(language);
  const { getBestForGameMode, recordCompletedRun } = useIqArenaStore();

  const sessionSeedRef = useRef<number>(createFreshSessionSeed());
  const timerRef = useRef<number | null>(null);

  const [roundSpec, setRoundSpec] = useState<GridRecallRoundSpec>(() =>
    generateGridRecallRound({
      sessionSeed: sessionSeedRef.current,
      round: 1,
    }),
  );
  const [phase, setPhase] = useState<GridPhase>('memorize');
  const [selectedCells, setSelectedCells] = useState<number[]>([]);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [score, setScore] = useState(0);
  const [upsertResult, setUpsertResult] =
    useState<PersonalBestUpsertResult | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  // Run memorize timer whenever roundSpec changes
  useEffect(() => {
    clearTimer();
    setPhase('memorize');
    setSelectedCells([]);

    timerRef.current = window.setTimeout(() => {
      setPhase('recall');
    }, roundSpec.memorizeDurationMs);

    return () => clearTimer();
  }, [clearTimer, roundSpec]);

  const startNewGame = useCallback(() => {
    clearTimer();
    const freshSeed = createFreshSessionSeed();
    sessionSeedRef.current = freshSeed;
    setCompletedRounds(0);
    setScore(0);
    setUpsertResult(null);
    setRoundSpec(
      generateGridRecallRound({
        sessionSeed: freshSeed,
        round: 1,
      }),
    );
  }, [clearTimer]);

  const evaluateRecallAttempt = useCallback(
    async (chosenCells: number[]) => {
      const verification = verifyGridRecallSelection({
        targetCellIndices: roundSpec.targetCellIndices,
        selectedCellIndices: chosenCells,
      });

      if (verification.isPerfectRecall) {
        const nextCompleted = completedRounds + 1;
        const nextScore = calculateGridRecallScore(nextCompleted);
        setCompletedRounds(nextCompleted);
        setScore(nextScore);

        timerRef.current = window.setTimeout(() => {
          setRoundSpec(
            generateGridRecallRound({
              sessionSeed: sessionSeedRef.current,
              round: roundSpec.round + 1,
            }),
          );
        }, 380);
      } else {
        setPhase('reveal_mistake');
        const finalScore = calculateGridRecallScore(completedRounds);
        setScore(finalScore);

        timerRef.current = window.setTimeout(async () => {
          setPhase('results');
          const res = await recordCompletedRun({
            gameKey: 'grid_recall',
            modeKey: 'standard',
            configurationKey: 'overall',
            score: finalScore,
            streak: completedRounds,
            level: roundSpec.round,
          });
          setUpsertResult(res);
        }, 900);
      }
    },
    [completedRounds, recordCompletedRun, roundSpec],
  );

  const toggleCellSelection = (cellIndex: number) => {
    if (phase !== 'recall') return;

    setSelectedCells((prev) => {
      const exists = prev.includes(cellIndex);
      if (exists) {
        return prev.filter((idx) => idx !== cellIndex);
      }
      if (prev.length >= roundSpec.targetCount) {
        return prev;
      }
      const next = [...prev, cellIndex];
      if (next.length === roundSpec.targetCount) {
        // Automatically verify once the required number of cells is selected
        window.setTimeout(() => {
          void evaluateRecallAttempt(next);
        }, 120);
      }
      return next;
    });
  };

  const existingBest = getBestForGameMode('grid_recall', 'standard');

  if (phase === 'results') {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {upsertResult?.isNewBest ? (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <Sparkles className="h-4 w-4" />
            {copy.newPersonalBestBadge}
          </div>
        ) : (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            {copy.personalBestMatchedOrKept}
          </div>
        )}

        <h2 className="text-2xl font-black text-slate-900 dark:text-white">
          {copy.gridRecallTitle}
        </h2>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.roundLabel} Reached
            </p>
            <p className="mt-1 font-mono text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {roundSpec.round} ({roundSpec.gridSize}×{roundSpec.gridSize})
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.scoreLabel}
            </p>
            <p className="mt-1 font-mono text-3xl font-black text-slate-900 dark:text-white">
              {score}
            </p>
          </div>
        </div>

        {existingBest && (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            {copy.bestRoundLabel}:{' '}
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
            onClick={startNewGame}
            className="bg-blue-600 text-white hover:bg-blue-500 font-bold gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            {copy.playAgainBtn}
          </Button>
          <Button type="button" variant="outline" onClick={onBackToArena}>
            {copy.backToArenaBtn}
          </Button>
        </div>
      </div>
    );
  }

  const remainingToSelect = Math.max(
    0,
    roundSpec.targetCount - selectedCells.length,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBackToArena}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {copy.exitGameBtn}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={startNewGame}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {copy.restartGameBtn}
          </Button>
        </div>

        <div className="flex items-center gap-5">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {copy.roundLabel}
            </span>
            <span className="font-mono text-lg font-black tabular-nums text-emerald-600 dark:text-emerald-400">
              {roundSpec.round}{' '}
              <span className="text-xs font-semibold text-slate-400">
                ({roundSpec.gridSize}×{roundSpec.gridSize})
              </span>
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {copy.scoreLabel}
            </span>
            <span className="font-mono text-lg font-black tabular-nums text-slate-900 dark:text-white">
              {score}
            </span>
          </div>
        </div>
      </div>

      {/* Spatial Matrix Board */}
      <div className="rounded-3xl border border-slate-800 bg-slate-950 p-6 text-white shadow-xl sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-emerald-300">
            {phase === 'memorize'
              ? copy.memorizeGridMsg
              : copy.recallGridMsg}
          </p>
          <span className="font-mono text-xs font-bold text-slate-300">
            {phase === 'recall'
              ? `${remainingToSelect} ${copy.selectRemainingCellsMsg}`
              : `${roundSpec.targetCount} ★`}
          </span>
        </div>

        <div
          className={cn(
            'mx-auto grid max-w-md gap-2.5 sm:gap-3',
            roundSpec.gridSize === 3 && 'grid-cols-3',
            roundSpec.gridSize === 4 && 'grid-cols-4',
            roundSpec.gridSize === 5 && 'grid-cols-5',
            roundSpec.gridSize === 6 && 'grid-cols-6',
          )}
        >
          {Array.from({ length: roundSpec.totalCells }).map((_, cellIdx) => {
            // Strictly compute visual state per phase so target positions are NEVER leaked in DOM during 'recall'
            const isMemorizeTarget =
              phase === 'memorize' &&
              roundSpec.targetCellIndices.includes(cellIdx);
            const isPlayerSelected =
              phase === 'recall' && selectedCells.includes(cellIdx);
            const isRevealTarget =
              phase === 'reveal_mistake' &&
              roundSpec.targetCellIndices.includes(cellIdx);
            const isRevealWrongPick =
              phase === 'reveal_mistake' &&
              selectedCells.includes(cellIdx) &&
              !roundSpec.targetCellIndices.includes(cellIdx);

            return (
              <button
                key={cellIdx}
                type="button"
                disabled={phase !== 'recall'}
                onClick={() => toggleCellSelection(cellIdx)}
                aria-label={`Grid cell ${cellIdx + 1}`}
                className={cn(
                  'aspect-square flex items-center justify-center rounded-2xl border-2 transition-all duration-150 select-none',
                  isMemorizeTarget &&
                    'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_25px_rgba(52,211,153,0.85)] scale-[1.03]',
                  isPlayerSelected &&
                    'border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.75)]',
                  isRevealTarget &&
                    'border-emerald-300 bg-emerald-500 text-slate-950',
                  isRevealWrongPick &&
                    'border-rose-400 bg-rose-500 text-white',
                  !isMemorizeTarget &&
                    !isPlayerSelected &&
                    !isRevealTarget &&
                    !isRevealWrongPick &&
                    'border-slate-800 bg-slate-900/90 hover:border-slate-600',
                )}
              >
                {(isMemorizeTarget || isRevealTarget) && (
                  <Star className="h-5 w-5 fill-current" />
                )}
                {isPlayerSelected && <Check className="h-5 w-5 stroke-[3]" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
