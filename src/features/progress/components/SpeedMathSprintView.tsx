import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Delete,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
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
  ALL_MAIN_SPEED_MATH_TOPIC_IDS,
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
    const hasDeselectedTopics =
      selectedMainTopics.length < ALL_MAIN_SPEED_MATH_TOPIC_IDS.length;

    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onBackToArena}
              className="gap-1.5 text-[15px]"
            >
              <ArrowLeft className="h-4 w-4" />
              {copy.backToArenaBtn}
            </Button>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {copy.speedMathTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {copy.speedMathSub}
              </p>
            </div>
          </div>

          <Button
            type="button"
            disabled={selectedMainTopics.length === 0}
            onClick={() => startFreshRun()}
            className="bg-cyan-600 text-white hover:bg-cyan-500 text-[15px] font-bold gap-2"
          >
            <Zap className="h-4 w-4" />
            {selectedSpeedMathMode === 'time_attack'
              ? copy.startTimeAttackBtn
              : copy.startEndlessSurvivalBtn}
          </Button>
        </div>

        {/* 10 Main Topics + Answer Format */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {copy.selectTopicsHeading}
            </h3>
            {hasDeselectedTopics && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetMainTopics}
                className="text-sm font-semibold"
              >
                {copy.resetTopicsBtn}
              </Button>
            )}
          </div>

          {selectedMainTopics.length === 0 && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-sm font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200"
            >
              {copy.selectAtLeastOneTopicWarning}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {SPEED_MATH_MAIN_TOPICS.map((topic) => {
              const isSelected = selectedMainTopics.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => toggleMainTopic(topic.id)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-3 text-left text-[15px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500',
                    isSelected
                      ? 'border-cyan-500 bg-gradient-to-br from-cyan-500/15 to-violet-500/15 text-slate-900 shadow-xs dark:border-cyan-400 dark:from-cyan-500/20 dark:to-violet-500/20 dark:text-white'
                      : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400',
                  )}
                >
                  <span className="leading-snug">
                    {getLocalizedMainTopicLabel(topic, language)}
                  </span>
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold',
                      isSelected
                        ? 'bg-cyan-600 text-white dark:bg-cyan-400 dark:text-slate-950'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
                    )}
                  >
                    {isSelected ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : topic.symbol}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <span className="text-[15px] font-bold text-slate-700 dark:text-slate-200">
              {copy.answerFormatLabel}
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setSelectedAnswerFormat('numeric')}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-bold transition-all',
                  selectedAnswerFormat === 'numeric'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300',
                )}
              >
                {copy.numericInputLabel}
              </button>
              <button
                type="button"
                onClick={() => setSelectedAnswerFormat('mcq')}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-bold transition-all',
                  selectedAnswerFormat === 'mcq'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300',
                )}
              >
                {copy.mcqInputLabel}
              </button>
            </div>
          </div>
        </div>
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
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col items-center text-center">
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
            {copy.speedMathTitle} ·{' '}
            {selectedSpeedMathMode === 'time_attack'
              ? copy.timeAttackLabel
              : copy.endlessSurvivalLabel}
          </h2>

          <div className="mt-6 grid w-full grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {copy.scoreLabel}
              </p>
              <p className="mt-1 font-mono text-3xl font-black tabular-nums text-cyan-600 dark:text-cyan-400">
                {score}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {copy.bestStreakLabel}
              </p>
              <p className="mt-1 font-mono text-3xl font-black tabular-nums text-amber-500">
                {maxStreakInRun}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {copy.accuracyLabel}
              </p>
              <p className="mt-1 font-mono text-3xl font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                {finalAcc}%
              </p>
            </div>
          </div>

          {existingModeBest && (
            <div className="mt-4 flex items-center justify-center gap-4 text-sm text-slate-500 dark:text-slate-400">
              <span>
                {copy.bestScoreLabel}:{' '}
                <strong className="font-mono text-slate-800 dark:text-slate-200">
                  {existingModeBest.bestScore}
                </strong>
              </span>
              <span>•</span>
              <span>
                {copy.bestStreakLabel}:{' '}
                <strong className="font-mono text-slate-800 dark:text-slate-200">
                  {existingModeBest.bestStreak}
                </strong>
              </span>
            </div>
          )}

          {selectedSpeedMathMode === 'endless_survival' &&
            lastSolvedQuestion && (
              <div className="mt-5 w-full rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 text-left dark:border-rose-900/50 dark:bg-rose-950/30">
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  {copy.explanationHeading}
                </p>
                <p className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">
                  {renderQuestionForLanguage(lastSolvedQuestion, language)}{' '}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {lastSolvedQuestion.expectedAnswer}
                  </span>
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {renderExplanationForLanguage(lastSolvedQuestion, language)}
                </p>
              </div>
            )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              onClick={() => startFreshRun()}
              className="bg-cyan-600 text-white hover:bg-cyan-500 text-[15px] font-bold gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.playAgainBtn}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setPhase('configure')}
              className="text-[15px]"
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
              className="text-[15px]"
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
              className="text-[15px]"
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
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Top HUD Bar */}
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
            onClick={() => startFreshRun()}
            className="gap-1.5 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            {copy.restartGameBtn}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setPhase('configure')}
            className="text-sm text-cyan-600 dark:text-cyan-400"
          >
            {copy.changeTopicsBtn}
          </Button>
        </div>

        <div className="flex items-center gap-4">
          {selectedSpeedMathMode === 'time_attack' ? (
            <div
              className={cn(
                'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-base font-black tabular-nums',
                remainingMs <= 15_000
                  ? 'border-rose-400 bg-rose-50 text-rose-600 dark:border-rose-500/50 dark:bg-rose-950/50 dark:text-rose-400'
                  : 'border-cyan-200 bg-cyan-50/70 text-cyan-700 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300',
              )}
            >
              <Timer className="h-4 w-4" />
              {formattedClock}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-violet-300/70 bg-violet-50/70 px-3 py-1.5 text-sm font-extrabold text-violet-800 dark:border-violet-500/40 dark:bg-violet-950/40 dark:text-violet-300">
              <InfinityIcon className="h-4 w-4" />
              {copy.endlessSurvivalLabel}
            </div>
          )}

          <div className="flex items-center gap-1 font-mono text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
            <Flame className="h-4 w-4 text-blue-500 fill-blue-500" />
            {streak}
          </div>

          <div className="text-right">
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              {copy.scoreLabel}
            </span>
            <span className="font-mono text-lg font-black tabular-nums text-slate-900 dark:text-white">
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
          'relative overflow-hidden rounded-3xl border bg-white p-6 shadow-lg transition-colors duration-200 dark:bg-slate-900 sm:p-8',
          flashFeedback === 'correct'
            ? 'border-emerald-400 ring-2 ring-emerald-400/30'
            : flashFeedback === 'wrong'
              ? 'border-rose-400 ring-2 ring-rose-400/30'
              : 'border-slate-200/90 dark:border-slate-800',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="rounded-lg bg-cyan-500/10 px-3 py-1 font-bold text-cyan-700 dark:text-cyan-300">
            {getLocalizedMainTopicLabel(currentMainTopic, language)}
          </span>

          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">
              {copy.accuracyLabel}: {currentAccuracy}%
            </span>
            {flashFeedback === 'correct' && (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                {copy.correctFeedback}
              </span>
            )}
            {flashFeedback === 'wrong' && (
              <span className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400">
                <XCircle className="h-4 w-4" />
                Try next
              </span>
            )}
          </div>
        </div>

        {/* Rendered Mathematical Expression */}
        <div className="my-8 flex min-h-[104px] items-center justify-center rounded-2xl bg-slate-50/90 px-6 py-8 text-center dark:bg-slate-950/70">
          <p
            data-testid="speed-math-question-prompt"
            className="font-mono text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl"
          >
            {currentQuestion
              ? renderQuestionForLanguage(currentQuestion, language)
              : '...'}
          </p>
        </div>

        {/* Answer Input Area: Numeric Input OR Multiple Choice */}
        {selectedAnswerFormat === 'mcq' && currentQuestion?.mcqOptions ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {currentQuestion.mcqOptions.map((optionText, idx) => (
              <button
                key={`${currentQuestion.id}_opt_${idx}`}
                type="button"
                onClick={() => handleAnswerSubmission(optionText)}
                className="group flex items-center justify-between rounded-2xl border-2 border-slate-200/90 bg-white px-5 py-4 text-left font-mono text-xl font-extrabold text-slate-900 shadow-xs transition-all hover:border-cyan-500 hover:bg-cyan-50/50 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-cyan-400 dark:hover:bg-cyan-950/30"
              >
                <span>{optionText}</span>
                <kbd className="rounded-md bg-slate-100 px-2 py-0.5 font-sans text-xs font-semibold text-slate-500 group-hover:bg-cyan-100 group-hover:text-cyan-700 dark:bg-slate-800 dark:text-slate-400">
                  {idx + 1}
                </kbd>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAnswerSubmission(userInput);
              }}
              className="flex items-center gap-2.5"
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
                className="flex-1 rounded-2xl border-2 border-slate-300 bg-white px-5 py-3.5 text-center font-mono text-2xl font-black tabular-nums text-slate-900 focus:border-cyan-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <Button
                type="submit"
                size="lg"
                className="h-14 rounded-2xl bg-cyan-600 px-6 text-[16px] font-bold text-white hover:bg-cyan-500"
              >
                {copy.submitAnswerBtn}
              </Button>
            </form>

            {/* Ergonomic Touch / Click Numeric Keypad */}
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
              {['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '/', '-'].map(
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
