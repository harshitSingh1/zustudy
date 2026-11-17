import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { createFreshSessionSeed } from '@/services/iq-arena/engine/seededRandom';
import {
  generatePatternForgePuzzle,
  type PatternForgePuzzle,
  verifyPatternForgeAnswer,
} from '@/services/iq-arena/games/patternForgeEngine';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import type { Language } from '@/types/common';
import type { PersonalBestUpsertResult } from '@/types/iqArena';
import { getIqArenaCopy } from './iqArenaCopy';

interface PatternForgeViewProps {
  language: Language;
  onBackToArena: () => void;
}

type PatternPhase = 'playing' | 'results';

export const PatternForgeView: React.FC<PatternForgeViewProps> = ({
  language,
  onBackToArena,
}) => {
  const copy = getIqArenaCopy(language);
  const { getBestForGameMode, recordCompletedRun } = useIqArenaStore();

  const sessionSeedRef = useRef<number>(createFreshSessionSeed());
  const puzzleIndexRef = useRef<number>(0);

  const [phase, setPhase] = useState<PatternPhase>('playing');
  const [answerMode, setAnswerMode] = useState<'mcq' | 'numeric'>('mcq');
  const [numericText, setNumericText] = useState('');
  const [streak, setStreak] = useState(0);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [flashCorrect, setFlashCorrect] = useState(false);
  const [puzzle, setPuzzle] = useState<PatternForgePuzzle>(() =>
    generatePatternForgePuzzle({
      sessionSeed: sessionSeedRef.current,
      puzzleIndex: 0,
      level: 1,
    }),
  );
  const [upsertResult, setUpsertResult] =
    useState<PersonalBestUpsertResult | null>(null);

  const startNewRun = useCallback(() => {
    const newSeed = createFreshSessionSeed();
    sessionSeedRef.current = newSeed;
    puzzleIndexRef.current = 0;
    setStreak(0);
    setLevel(1);
    setScore(0);
    setNumericText('');
    setFlashCorrect(false);
    setUpsertResult(null);
    setPhase('playing');
    setPuzzle(
      generatePatternForgePuzzle({
        sessionSeed: newSeed,
        puzzleIndex: 0,
        level: 1,
      }),
    );
  }, []);

  const submitAnswer = useCallback(
    async (value: string | number) => {
      if (phase !== 'playing') return;
      const isCorrect = verifyPatternForgeAnswer(puzzle, value);

      if (isCorrect) {
        const nextStreak = streak + 1;
        const nextLevel = 1 + Math.floor(nextStreak / 2);
        const gained = 20 + puzzle.stage * 5 + Math.min(25, nextStreak * 2);
        const nextScore = score + gained;

        setStreak(nextStreak);
        setLevel(nextLevel);
        setScore(nextScore);
        setNumericText('');
        setFlashCorrect(true);
        window.setTimeout(() => setFlashCorrect(false), 260);

        puzzleIndexRef.current += 1;
        const nextPuzzle = generatePatternForgePuzzle({
          sessionSeed: sessionSeedRef.current,
          puzzleIndex: puzzleIndexRef.current,
          level: nextLevel,
        });
        setPuzzle(nextPuzzle);
      } else {
        setPhase('results');
        const res = await recordCompletedRun({
          gameKey: 'pattern_forge',
          modeKey: 'standard',
          configurationKey: 'overall',
          score,
          streak,
          level,
        });
        setUpsertResult(res);
      }
    },
    [level, phase, puzzle, recordCompletedRun, score, streak],
  );

  // Keyboard shortcuts 1-4 when in MCQ mode
  useEffect(() => {
    if (phase !== 'playing' || answerMode !== 'mcq') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const opt = puzzle.mcqOptions[Number(e.key) - 1];
        if (opt !== undefined) {
          e.preventDefault();
          void submitAnswer(opt);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answerMode, phase, puzzle.mcqOptions, submitAnswer]);

  const existingBest = getBestForGameMode('pattern_forge', 'standard');

  if (phase === 'results') {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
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
          {copy.patternForgeTitle}
        </h2>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.bestStreakLabel}
            </p>
            <p className="mt-1 font-mono text-3xl font-black text-indigo-600 dark:text-indigo-400">
              {streak}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.levelLabel}
            </p>
            <p className="mt-1 font-mono text-3xl font-black text-amber-500">
              {level}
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

        {/* Rule Explanation of the last puzzle */}
        <div className="mt-5 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 text-left dark:border-indigo-900/50 dark:bg-indigo-950/30">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {copy.explanationHeading} •{' '}
            {language === 'hi' ? puzzle.familyLabelHi : puzzle.familyLabelEn}
          </p>
          <p className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">
            {puzzle.displayTerms.join(' , ')} →{' '}
            <span className="text-emerald-600 dark:text-emerald-400">
              {puzzle.expectedAnswer}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {language === 'hi'
              ? puzzle.ruleExplanationHi
              : puzzle.ruleExplanationEn}
          </p>
        </div>

        {existingBest && (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            {copy.bestStreakLabel}:{' '}
            <strong className="font-mono text-slate-800 dark:text-slate-200">
              {existingBest.bestStreak}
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
            onClick={startNewRun}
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

  return (
    <div className="mx-auto max-w-3xl space-y-4">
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
            onClick={startNewRun}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {copy.restartGameBtn}
          </Button>
          <div className="ml-1 flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setAnswerMode('mcq')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                answerMode === 'mcq'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400',
              )}
            >
              MCQ
            </button>
            <button
              type="button"
              onClick={() => setAnswerMode('numeric')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                answerMode === 'numeric'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400',
              )}
            >
              {copy.numericInputLabel}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-1 font-mono text-sm font-bold text-amber-600 dark:text-amber-400">
            <Flame className="h-4 w-4 text-blue-500 fill-blue-500" />
            {streak}
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {copy.levelLabel}
            </span>
            <span className="font-mono text-lg font-black tabular-nums text-indigo-600 dark:text-indigo-400">
              {level}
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

      {/* Puzzle Canvas */}
      <div
        className={cn(
          'rounded-3xl border bg-white p-6 shadow-lg transition-colors dark:bg-slate-900 sm:p-8',
          flashCorrect
            ? 'border-emerald-400 ring-2 ring-emerald-400/30'
            : 'border-slate-200/90 dark:border-slate-800',
        )}
      >
        <div className="flex items-center justify-between text-xs">
          <span className="rounded-md bg-indigo-500/10 px-2.5 py-1 font-bold text-indigo-700 dark:text-indigo-300">
            {language === 'hi' ? puzzle.familyLabelHi : puzzle.familyLabelEn}
          </span>
          {flashCorrect && (
            <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {copy.correctFeedback}
            </span>
          )}
        </div>

        {/* Sequence Tiles */}
        <div className="my-8 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
          {puzzle.displayTerms.map((term, idx) => {
            const isMissing = term === '?';
            return (
              <div
                key={idx}
                className={cn(
                  'flex h-16 min-w-[64px] items-center justify-center rounded-2xl border-2 px-4 font-mono text-2xl font-black tabular-nums shadow-xs sm:h-20 sm:min-w-[78px] sm:text-3xl',
                  isMissing
                    ? 'border-amber-400 bg-amber-50 text-amber-600 dark:border-amber-400/80 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-white',
                )}
              >
                {term}
              </div>
            );
          })}
        </div>

        {/* Answer Controls */}
        {answerMode === 'mcq' ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {puzzle.mcqOptions.map((opt, idx) => (
              <button
                key={`${puzzle.id}_opt_${idx}`}
                type="button"
                onClick={() => void submitAnswer(opt)}
                className="group flex items-center justify-between rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 font-mono text-xl font-black text-slate-900 transition-all hover:border-indigo-500 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-indigo-400 dark:hover:bg-indigo-950/30"
              >
                <span>{opt}</span>
                <kbd className="rounded-md bg-slate-100 px-2 py-0.5 font-sans text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {idx + 1}
                </kbd>
              </button>
            ))}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (numericText.trim()) {
                void submitAnswer(numericText);
              }
            }}
            className="flex items-center gap-3"
          >
            <input
              type="number"
              value={numericText}
              onChange={(e) => setNumericText(e.target.value)}
              placeholder="Enter missing term..."
              className="flex-1 rounded-2xl border-2 border-slate-300 bg-white px-5 py-3.5 text-center font-mono text-2xl font-black text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <Button
              type="submit"
              size="lg"
              className="h-14 rounded-2xl bg-indigo-600 px-6 text-base font-bold text-white hover:bg-indigo-500"
            >
              {copy.submitAnswerBtn}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
