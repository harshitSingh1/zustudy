import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Delete,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  clampDifficultyStage,
  createInitialTopicAdaptiveState,
  type SessionAdaptiveStateMap,
  updateTopicAdaptiveDifficulty,
} from '@/services/iq-arena/engine/difficultyController';
import {
  renderExplanationForLanguage,
  renderQuestionForLanguage,
} from '@/services/iq-arena/engine/localizationRenderer';
import { createFreshSessionSeed } from '@/services/iq-arena/engine/seededRandom';
import {
  calculateSpeedMathAnswerScore,
  generateVerifiedMathQuestion,
  verifyStudentMathAnswer,
} from '@/services/iq-arena/engine/speedMathEngine';
import {
  buildSpeedMathConfigKey,
  getLocalizedMainTopicLabel,
  getMainTopicForInternalTopic,
  SPEED_MATH_MAIN_TOPICS,
} from '@/services/iq-arena/engine/topicRegistry';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import type { Language } from '@/types/common';
import type {
  GeneratedMathQuestion,
  PersonalBestUpsertResult,
  SpeedMathAnswerFormat,
  SpeedMathMode,
} from '@/types/iqArena';
import { getIqArenaCopy } from './iqArenaCopy';
import { SpeedMathConfigControls } from './SpeedMathConfigControls';

const TIME_ATTACK_DURATION_MS = 120_000; // 2 minutes fixed sprint

interface SpeedMathSprintViewProps {
  language: Language;
  initialOpenTopicSelector?: boolean;
  onBackToArena: () => void;
}

type SprintPhase = 'configure' | 'playing' | 'results';

export const SpeedMathSprintView: React.FC<SpeedMathSprintViewProps> = ({
  language,
  initialOpenTopicSelector = false,
  onBackToArena,
}) => {
  const copy = getIqArenaCopy(language);
  const {
    selectedSpeedMathMode,
    selectedAnswerFormat,
    selectedMainTopics,
    selectedTopics,
    setSelectedSpeedMathMode,
    setSelectedAnswerFormat,
    toggleMainTopic,
    resetMainTopics,
    clearTopics,
    getBestForGameMode,
    recordCompletedRun,
  } = useIqArenaStore();

  const [phase, setPhase] = useState<SprintPhase>(
    initialOpenTopicSelector || selectedMainTopics.length === 0
      ? 'configure'
      : 'playing',
  );

  // In-memory session state (never persisted to DB)
  const sessionSeedRef = useRef<number>(createFreshSessionSeed());
  const seenExpressionsRef = useRef<Set<string>>(new Set());
  const adaptiveMapRef = useRef<SessionAdaptiveStateMap>({});
  const questionIndexRef = useRef<number>(0);
  const runStartWallMsRef = useRef<number>(Date.now());
  const questionStartMsRef = useRef<number>(Date.now());
  const totalResponseMsRef = useRef<number>(0);
  const runFinalizedRef = useRef<boolean>(false);

  const [currentQuestion, setCurrentQuestion] =
    useState<GeneratedMathQuestion | null>(null);
  const [userInput, setUserInput] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreakInRun, setMaxStreakInRun] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [remainingMs, setRemainingMs] = useState(TIME_ATTACK_DURATION_MS);
  const [flashFeedback, setFlashFeedback] = useState<'correct' | 'wrong' | null>(
    null,
  );
  const [lastSolvedQuestion, setLastSolvedQuestion] =
    useState<GeneratedMathQuestion | null>(null);
  const [upsertResult, setUpsertResult] =
    useState<PersonalBestUpsertResult | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const spawnNextQuestion = useCallback(
    (
      seed: number,
      qIndex: number,
      topics: typeof selectedTopics,
      format: SpeedMathAnswerFormat,
      currentStreak: number,
    ) => {
      const baseStageFromStreak = clampDifficultyStage(
        1 + Math.floor(currentStreak / 4),
      );
      const nextQ = generateVerifiedMathQuestion({
        seed,
        questionIndex: qIndex,
        selectedTopics: topics,
        targetStage: baseStageFromStreak,
        answerFormat: format,
        seenExpressions: seenExpressionsRef.current,
      });

      const topicState = adaptiveMapRef.current[nextQ.topicId];
      if (topicState && topicState.currentStage !== nextQ.difficultyStage) {
        const adjustedQ = generateVerifiedMathQuestion({
          seed: seed ^ 0x9e3779b9,
          questionIndex: qIndex,
          selectedTopics: [nextQ.topicId],
          targetStage: topicState.currentStage,
          answerFormat: format,
          seenExpressions: seenExpressionsRef.current,
        });
        setCurrentQuestion(adjustedQ);
      } else {
        setCurrentQuestion(nextQ);
      }

      questionStartMsRef.current = Date.now();
      setUserInput('');
    },
    [],
  );

  const startFreshRun = useCallback(
    (overrideMode?: SpeedMathMode) => {
      if (overrideMode) {
        setSelectedSpeedMathMode(overrideMode);
      }
      if (selectedTopics.length === 0) {
        setPhase('configure');
        return;
      }

      const newSeed = createFreshSessionSeed();
      sessionSeedRef.current = newSeed;
      seenExpressionsRef.current = new Set();
      adaptiveMapRef.current = {};
      for (const t of selectedTopics) {
        adaptiveMapRef.current[t] = createInitialTopicAdaptiveState(1);
      }
      questionIndexRef.current = 0;
      runStartWallMsRef.current = Date.now();
      totalResponseMsRef.current = 0;
      runFinalizedRef.current = false;

      setScore(0);
      setStreak(0);
      setMaxStreakInRun(0);
      setCorrectCount(0);
      setAttemptedCount(0);
      setRemainingMs(TIME_ATTACK_DURATION_MS);
      setFlashFeedback(null);
      setLastSolvedQuestion(null);
      setUpsertResult(null);
      setPhase('playing');

      spawnNextQuestion(
        newSeed,
        0,
        selectedTopics,
        selectedAnswerFormat,
        0,
      );

      setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
    },
    [
      selectedAnswerFormat,
      selectedTopics,
      setSelectedSpeedMathMode,
      spawnNextQuestion,
    ],
  );

  useEffect(() => {
    if (phase === 'playing' && !currentQuestion && selectedTopics.length > 0) {
      startFreshRun();
    }
  }, [currentQuestion, phase, selectedTopics.length, startFreshRun]);

  const finalizeRun = useCallback(
    async (finalParams: {
      finalScore: number;
      finalStreak: number;
      finalCorrect: number;
      finalAttempted: number;
      finalTotalResponseMs: number;
      endingQuestion: GeneratedMathQuestion | null;
    }) => {
      if (runFinalizedRef.current) return;
      runFinalizedRef.current = true;

      const accuracy =
        finalParams.finalAttempted > 0
          ? (finalParams.finalCorrect / finalParams.finalAttempted) * 100
          : 0;
      const avgTimeMs =
        finalParams.finalCorrect > 0
          ? Math.round(
              finalParams.finalTotalResponseMs / finalParams.finalCorrect,
            )
          : null;

      const configKey = buildSpeedMathConfigKey(
        selectedTopics,
        selectedAnswerFormat,
      );

      setLastSolvedQuestion(finalParams.endingQuestion);
      setPhase('results');

      const res = await recordCompletedRun({
        gameKey: 'speed_math',
        modeKey: selectedSpeedMathMode,
        configurationKey: configKey,
        score: finalParams.finalScore,
        streak: finalParams.finalStreak,
        accuracy,
        timeMs: avgTimeMs,
        level: finalParams.endingQuestion?.difficultyStage ?? 1,
      });
      setUpsertResult(res);
    },
    [
      recordCompletedRun,
      selectedAnswerFormat,
      selectedSpeedMathMode,
      selectedTopics,
    ],
  );

  const liveRunSnapshotRef = useRef({
    score,
    maxStreakInRun,
    correctCount,
    attemptedCount,
    currentQuestion,
    finalizeRun,
  });
  liveRunSnapshotRef.current = {
    score,
    maxStreakInRun,
    correctCount,
    attemptedCount,
    currentQuestion,
    finalizeRun,
  };

  // Time Attack 2-minute total session countdown timer
  useEffect(() => {
    if (phase !== 'playing' || selectedSpeedMathMode !== 'time_attack') {
      return;
    }

    const tick = () => {
      const elapsed = Date.now() - runStartWallMsRef.current;
      const left = Math.max(0, TIME_ATTACK_DURATION_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        const snap = liveRunSnapshotRef.current;
        void snap.finalizeRun({
          finalScore: snap.score,
          finalStreak: snap.maxStreakInRun,
          finalCorrect: snap.correctCount,
          finalAttempted: snap.attemptedCount,
          finalTotalResponseMs: totalResponseMsRef.current,
          endingQuestion: snap.currentQuestion,
        });
      }
    };

    tick();
    const interval = window.setInterval(tick, 100);

    return () => window.clearInterval(interval);
  }, [phase, selectedSpeedMathMode]);

  const handleAnswerSubmission = useCallback(
    (rawSubmitted: string) => {
      if (phase !== 'playing' || !currentQuestion) return;
      const trimmed = rawSubmitted.trim();
      if (!trimmed) return;

      const elapsedMs = Math.max(120, Date.now() - questionStartMsRef.current);
      const isCorrect = verifyStudentMathAnswer(currentQuestion, trimmed);

      const nextAttempted = attemptedCount + 1;
      setAttemptedCount(nextAttempted);

      adaptiveMapRef.current[currentQuestion.topicId] =
        updateTopicAdaptiveDifficulty(
          adaptiveMapRef.current[currentQuestion.topicId],
          {
            isCorrect,
            responseTimeMs: elapsedMs,
          },
        );

      if (isCorrect) {
        const nextCorrect = correctCount + 1;
        const nextStreak = streak + 1;
        const nextMaxStreak = Math.max(maxStreakInRun, nextStreak);
        const points = calculateSpeedMathAnswerScore({
          isCorrect: true,
          stage: currentQuestion.difficultyStage,
          newStreak: nextStreak,
          responseTimeMs: elapsedMs,
        });
        const nextScore = score + points;
        totalResponseMsRef.current += elapsedMs;

        setCorrectCount(nextCorrect);
        setStreak(nextStreak);
        setMaxStreakInRun(nextMaxStreak);
        setScore(nextScore);
        setFlashFeedback('correct');
        setTimeout(() => setFlashFeedback(null), 260);

        questionIndexRef.current += 1;
        spawnNextQuestion(
          sessionSeedRef.current,
          questionIndexRef.current,
          selectedTopics,
          selectedAnswerFormat,
          nextStreak,
        );
        setTimeout(() => inputRef.current?.focus(), 20);
      } else {
        setFlashFeedback('wrong');
        setTimeout(() => setFlashFeedback(null), 320);

        if (selectedSpeedMathMode === 'endless_survival') {
          void finalizeRun({
            finalScore: score,
            finalStreak: maxStreakInRun,
            finalCorrect: correctCount,
            finalAttempted: nextAttempted,
            finalTotalResponseMs: totalResponseMsRef.current,
            endingQuestion: currentQuestion,
          });
          return;
        }

        setStreak(0);
        questionIndexRef.current += 1;
        spawnNextQuestion(
          sessionSeedRef.current,
          questionIndexRef.current,
          selectedTopics,
          selectedAnswerFormat,
          0,
        );
        setTimeout(() => inputRef.current?.focus(), 20);
      }
    },
    [
      attemptedCount,
      correctCount,
      currentQuestion,
      finalizeRun,
      maxStreakInRun,
      phase,
      score,
      selectedAnswerFormat,
      selectedSpeedMathMode,
      selectedTopics,
      spawnNextQuestion,
      streak,
    ],
  );

  // Keyboard shortcuts for MCQ options (1-4)
  useEffect(() => {
    if (
      phase !== 'playing' ||
      selectedAnswerFormat !== 'mcq' ||
      !currentQuestion?.mcqOptions
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = currentQuestion.mcqOptions?.[idx];
        if (opt !== undefined) {
          e.preventDefault();
          handleAnswerSubmission(opt);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestion, handleAnswerSubmission, phase, selectedAnswerFormat]);

  const formattedClock = useMemo(() => {
    const totalSec = Math.ceil(remainingMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [remainingMs]);

  const currentAccuracy =
    attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 100;

  const existingModeBest = getBestForGameMode(
    'speed_math',
    selectedSpeedMathMode,
  );

  // ---------------------------------------------------------------------------
  // PHASE 1: SIMPLIFIED 10-TOPIC CONFIGURATOR
  // ---------------------------------------------------------------------------
  if (phase === 'configure') {
    return (
      <div className="mx-auto max-w-4xl space-y-4 sm:space-y-5">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBackToArena}
              className="shrink-0 gap-1.5 text-xs sm:h-10 sm:px-3.5 sm:text-[15px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{copy.backToArenaBtn}</span>
              <span className="sm:hidden">{copy.exitGameBtn}</span>
            </Button>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                {selectedSpeedMathMode === 'time_attack'
                  ? copy.timeAttackLabel
                  : copy.endlessSurvivalLabel}
              </h2>
              <p className="truncate text-xs text-slate-600 sm:text-sm dark:text-slate-300">
                {copy.speedMathTitle} · {copy.speedMathSub}
              </p>
            </div>
          </div>

          <Button
            type="button"
            disabled={selectedMainTopics.length === 0}
            onClick={() => startFreshRun()}
            className="min-h-[44px] w-full gap-2 bg-cyan-600 text-sm font-bold text-white hover:bg-cyan-500 sm:w-auto sm:text-[15px]"
          >
            <Zap className="h-4 w-4" />
            {selectedSpeedMathMode === 'time_attack'
              ? copy.startTimeAttackBtn
              : copy.startEndlessSurvivalBtn}
          </Button>
        </div>

        {/* Answer Format (above) + Topics (below; multiselect dropdown on mobile) */}
        <SpeedMathConfigControls
          language={language}
          copy={copy}
          selectedAnswerFormat={selectedAnswerFormat}
          onChangeAnswerFormat={setSelectedAnswerFormat}
          selectedMainTopics={selectedMainTopics}
          onToggleMainTopic={toggleMainTopic}
          onResetMainTopics={resetMainTopics}
          onClearTopics={clearTopics}
          className="rounded-2xl bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6 dark:bg-slate-900"
        />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // PHASE 3: RUN RESULTS VIEW
  // ---------------------------------------------------------------------------
  if (phase === 'results') {
    const finalAcc =
      attemptedCount > 0
        ? Math.round((correctCount / attemptedCount) * 100)
        : 0;

    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xl sm:rounded-3xl sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center text-center">
          {upsertResult?.isNewBest ? (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-600 sm:text-sm dark:text-amber-400">
              <Sparkles className="h-4 w-4" />
              {copy.newPersonalBestBadge}
            </div>
          ) : (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 sm:text-sm dark:bg-slate-800 dark:text-slate-300">
              <Trophy className="h-4 w-4 text-amber-500" />
              {copy.personalBestMatchedOrKept}
            </div>
          )}

          <h2 className="text-xl font-black text-slate-900 sm:text-2xl dark:text-white">
            {copy.speedMathTitle} ·{' '}
            {selectedSpeedMathMode === 'time_attack'
              ? copy.timeAttackLabel
              : copy.endlessSurvivalLabel}
          </h2>

          <div className="mt-5 grid w-full grid-cols-3 gap-2 sm:mt-6 sm:gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 sm:rounded-2xl sm:p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="truncate text-xs font-semibold text-slate-500 sm:text-sm dark:text-slate-400">
                {copy.scoreLabel}
              </p>
              <p className="mt-1 font-mono text-2xl font-black tabular-nums text-cyan-600 sm:text-3xl dark:text-cyan-400">
                {score}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 sm:rounded-2xl sm:p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="truncate text-xs font-semibold text-slate-500 sm:text-sm dark:text-slate-400">
                {copy.bestStreakLabel}
              </p>
              <p className="mt-1 font-mono text-2xl font-black tabular-nums text-amber-500 sm:text-3xl">
                {maxStreakInRun}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 sm:rounded-2xl sm:p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="truncate text-xs font-semibold text-slate-500 sm:text-sm dark:text-slate-400">
                {copy.accuracyLabel}
              </p>
              <p className="mt-1 font-mono text-2xl font-black tabular-nums text-emerald-600 sm:text-3xl dark:text-emerald-400">
                {finalAcc}%
              </p>
            </div>
          </div>

          {existingModeBest && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:gap-4 sm:text-sm dark:text-slate-400">
              <span>
                {copy.bestScoreLabel}:{' '}
                <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {existingModeBest.bestScore}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {copy.bestStreakLabel}:{' '}
                <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {existingModeBest.bestStreak}
                </strong>
              </span>
            </div>
          )}

          {selectedSpeedMathMode === 'endless_survival' &&
            lastSolvedQuestion && (
              <div className="mt-4 w-full rounded-xl border border-rose-200/80 bg-rose-50/60 p-3.5 text-left sm:mt-5 sm:rounded-2xl sm:p-4 dark:border-rose-900/50 dark:bg-rose-950/30">
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  {copy.explanationHeading}
                </p>
                <p className="mt-1 break-words font-mono text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                  {renderQuestionForLanguage(lastSolvedQuestion, language)}{' '}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {lastSolvedQuestion.expectedAnswer}
                  </span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                  {renderExplanationForLanguage(lastSolvedQuestion, language)}
                </p>
              </div>
            )}

          <div className="mt-5 grid w-full grid-cols-1 gap-2.5 sm:mt-6 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
            <Button
              type="button"
              onClick={() => startFreshRun()}
              className="min-h-[44px] w-full gap-2 bg-cyan-600 text-sm font-bold text-white hover:bg-cyan-500 sm:w-auto sm:text-[15px]"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.playAgainBtn}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setPhase('configure')}
              className="min-h-[44px] w-full text-sm sm:w-auto sm:text-[15px]"
            >
              {copy.changeTopicsBtn}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                startFreshRun(
                  selectedSpeedMathMode === 'time_attack'
                    ? 'endless_survival'
                    : 'time_attack',
                )
              }
              className="min-h-[44px] w-full text-sm sm:w-auto sm:text-[15px]"
            >
              {copy.switchModeBtn} (
              {selectedSpeedMathMode === 'time_attack'
                ? copy.endlessSurvivalLabel
                : copy.timeAttackLabel}
              )
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={onBackToArena}
              className="min-h-[44px] w-full text-sm sm:w-auto sm:text-[15px]"
            >
              {copy.backToArenaBtn}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // PHASE 2: ACTIVE GAMEPLAY CANVAS
  // ---------------------------------------------------------------------------
  const currentMainTopic = currentQuestion
    ? getMainTopicForInternalTopic(currentQuestion.topicId)
    : SPEED_MATH_MAIN_TOPICS[0];

  const appendKeypadChar = (ch: string) => {
    setUserInput((prev) => `${prev}${ch}`);
    inputRef.current?.focus();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-3 sm:space-y-4">
      {/* Top HUD Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white/95 px-3 py-2.5 shadow-sm md:flex-row md:items-center md:justify-between md:px-4 md:py-3 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="grid grid-cols-3 gap-1.5 md:flex md:items-center md:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBackToArena}
            className="h-9 justify-center gap-1 px-2 text-xs whitespace-nowrap sm:px-3 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="truncate">{copy.exitGameBtn}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => startFreshRun()}
            className="h-9 justify-center gap-1 px-2 text-xs whitespace-nowrap sm:px-3 sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="truncate">{copy.restartGameBtn}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setPhase('configure')}
            className="h-9 justify-center gap-1 px-2 text-xs whitespace-nowrap text-cyan-600 sm:px-3 sm:text-sm dark:text-cyan-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 sm:hidden" />
            <span className="truncate sm:hidden">{copy.selectTopicsHeading}</span>
            <span className="hidden sm:inline">{copy.changeTopicsBtn}</span>
          </Button>
        </div>

        <div className="grid grid-cols-3 items-center gap-2 border-t border-slate-200/70 pt-2 md:flex md:items-center md:gap-4 md:border-t-0 md:pt-0 dark:border-slate-800">
          {selectedSpeedMathMode === 'time_attack' ? (
            <div
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-sm font-black tabular-nums sm:px-3 sm:text-base',
                remainingMs <= 15_000
                  ? 'border-rose-400 bg-rose-50 text-rose-600 dark:border-rose-500/50 dark:bg-rose-950/50 dark:text-rose-400'
                  : 'border-cyan-200 bg-cyan-50/70 text-cyan-700 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300',
              )}
            >
              <Timer className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              {formattedClock}
            </div>
          ) : (
            <div className="flex min-w-0 items-center justify-center gap-1 rounded-xl border border-violet-300/70 bg-violet-50/70 px-2 py-1.5 text-xs font-extrabold text-violet-800 sm:gap-1.5 sm:px-3 sm:text-sm dark:border-violet-500/40 dark:bg-violet-950/40 dark:text-violet-300">
              <InfinityIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">{copy.endlessSurvivalLabel}</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-1 font-mono text-sm font-bold tabular-nums text-amber-600 sm:text-base dark:text-amber-400">
            <Flame className="h-4 w-4 shrink-0 fill-blue-500 text-blue-500" />
            <span>{streak}</span>
          </div>

          <div className="text-right">
            <span className="block text-[11px] font-semibold leading-tight text-slate-500 sm:text-xs dark:text-slate-400">
              {copy.scoreLabel}
            </span>
            <span className="font-mono text-base font-black tabular-nums text-slate-900 sm:text-lg dark:text-white">
              {score}
            </span>
          </div>
        </div>
      </div>

      {/* Time Attack progress bar */}
      {selectedSpeedMathMode === 'time_attack' && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={cn(
              'h-full transition-all duration-150',
              remainingMs <= 15_000 ? 'bg-rose-500' : 'bg-cyan-500',
            )}
            style={{
              width: `${Math.max(0, Math.min(100, (remainingMs / TIME_ATTACK_DURATION_MS) * 100))}%`,
            }}
          />
        </div>
      )}

      {/* Main Question Arena Card */}
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border bg-white p-3.5 shadow-lg transition-colors duration-200 sm:rounded-3xl sm:p-8 dark:bg-slate-900',
          flashFeedback === 'correct'
            ? 'border-emerald-400 ring-2 ring-emerald-400/30'
            : flashFeedback === 'wrong'
              ? 'border-rose-400 ring-2 ring-rose-400/30'
              : 'border-slate-200/90 dark:border-slate-800',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="max-w-[60%] truncate rounded-lg bg-cyan-500/10 px-2.5 py-1 font-bold text-cyan-700 sm:max-w-none sm:px-3 dark:text-cyan-300">
            {getLocalizedMainTopicLabel(currentMainTopic, language)}
          </span>

          <div className="flex items-center gap-2 text-slate-500 sm:gap-3 dark:text-slate-400">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {copy.accuracyLabel}: {currentAccuracy}%
            </span>
            {flashFeedback === 'correct' && (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {copy.correctFeedback}
              </span>
            )}
            {flashFeedback === 'wrong' && (
              <span className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400">
                <XCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Try next
              </span>
            )}
          </div>
        </div>

        {/* Rendered Mathematical Expression */}
        <div className="my-4 flex min-h-[82px] items-center justify-center rounded-2xl bg-slate-50/90 px-3 py-5 text-center sm:my-8 sm:min-h-[104px] sm:px-6 sm:py-8 dark:bg-slate-950/70">
          <p
            data-testid="speed-math-question-prompt"
            className="max-w-full break-words font-mono text-2xl font-black tracking-tight text-slate-900 sm:text-4xl dark:text-white"
          >
            {currentQuestion
              ? renderQuestionForLanguage(currentQuestion, language)
              : '...'}
          </p>
        </div>

        {/* Answer Input Area: Numeric Input OR Multiple Choice */}
        {selectedAnswerFormat === 'mcq' && currentQuestion?.mcqOptions ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {currentQuestion.mcqOptions.map((optionText, idx) => (
              <button
                key={`${currentQuestion.id}_opt_${idx}`}
                type="button"
                onClick={() => handleAnswerSubmission(optionText)}
                className="group flex min-h-[54px] items-center justify-between gap-2 rounded-xl border-2 border-slate-200/90 bg-white px-3 py-3 text-left font-mono text-base font-extrabold text-slate-900 shadow-xs transition-all hover:border-cyan-500 hover:bg-cyan-50/50 active:scale-[0.98] sm:rounded-2xl sm:px-5 sm:py-4 sm:text-xl dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-cyan-400 dark:hover:bg-cyan-950/30"
              >
                <span className="min-w-0 flex-1 break-words text-center sm:text-left">
                  {optionText}
                </span>
                <kbd className="hidden rounded-md bg-slate-100 px-2 py-0.5 font-sans text-xs font-semibold text-slate-500 group-hover:bg-cyan-100 group-hover:text-cyan-700 sm:inline-block dark:bg-slate-800 dark:text-slate-400">
                  {idx + 1}
                </kbd>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAnswerSubmission(userInput);
              }}
              className="flex items-center gap-2 sm:gap-2.5"
            >
              <input
                ref={inputRef}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={
                  currentQuestion?.answerType === 'fraction'
                    ? 'e.g. 3/4'
                    : currentQuestion?.answerType === 'percentage'
                      ? 'e.g. 25 or 25%'
                      : 'Type answer...'
                }
                aria-label="Math answer input"
                className="h-12 min-w-0 flex-1 rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-center font-mono text-xl font-black tabular-nums text-slate-900 focus:border-cyan-600 focus:outline-none sm:h-14 sm:rounded-2xl sm:px-5 sm:py-3.5 sm:text-2xl dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <Button
                type="submit"
                size="lg"
                className="h-12 shrink-0 rounded-xl bg-cyan-600 px-4 text-sm font-bold text-white hover:bg-cyan-500 sm:h-14 sm:rounded-2xl sm:px-6 sm:text-[16px]"
              >
                {copy.submitAnswerBtn}
              </Button>
            </form>

            {/* Mobile Sequential 4-Column Numeric Keypad (< sm) */}
            <div
              data-testid="speed-math-mobile-keypad"
              className="grid grid-cols-4 gap-2 sm:hidden"
            >
              {['1', '2', '3'].map((keyChar) => (
                <button
                  key={`m-${keyChar}`}
                  type="button"
                  onClick={() => appendKeypadChar(keyChar)}
                  className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-lg font-bold text-slate-800 active:scale-95 active:bg-slate-200 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
                >
                  {keyChar}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUserInput((prev) => prev.slice(0, -1))}
                aria-label="Backspace"
                className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
              >
                <Delete className="h-5 w-5" />
              </button>

              {['4', '5', '6', '-'].map((keyChar) => (
                <button
                  key={`m-${keyChar}`}
                  type="button"
                  onClick={() => appendKeypadChar(keyChar)}
                  className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-lg font-bold text-slate-800 active:scale-95 active:bg-slate-200 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
                >
                  {keyChar}
                </button>
              ))}

              {['7', '8', '9', '/'].map((keyChar) => (
                <button
                  key={`m-${keyChar}`}
                  type="button"
                  onClick={() => appendKeypadChar(keyChar)}
                  className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-lg font-bold text-slate-800 active:scale-95 active:bg-slate-200 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
                >
                  {keyChar}
                </button>
              ))}

              <button
                type="button"
                onClick={() => appendKeypadChar('0')}
                className="col-span-2 flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-lg font-bold text-slate-800 active:scale-95 active:bg-slate-200 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => appendKeypadChar('.')}
                className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-lg font-bold text-slate-800 active:scale-95 active:bg-slate-200 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
              >
                .
              </button>
              <button
                type="button"
                onClick={() => setUserInput('')}
                aria-label={copy.clearInputBtn}
                className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs font-extrabold text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
              >
                {copy.clearInputBtn}
              </button>
            </div>

            {/* Desktop / Tablet Sequential Numeric Keypad (>= sm) */}
            <div
              data-testid="speed-math-desktop-keypad"
              className="hidden grid-cols-7 gap-2 sm:grid"
            >
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', '/', '-'].map(
                (keyChar) => (
                  <button
                    key={keyChar}
                    type="button"
                    onClick={() => appendKeypadChar(keyChar)}
                    className="flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-base font-bold text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    {keyChar}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => setUserInput((prev) => prev.slice(0, -1))}
                aria-label="Backspace"
                className="flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
              >
                <Delete className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
