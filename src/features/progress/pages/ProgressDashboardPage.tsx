import React, { useEffect } from 'react';
import {
  Check,
  Lock,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProBadge } from '@/components/membership/ProBadge';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { canLaunchSpeedMathEndlessSurvival } from '@/services/membership/membershipGates';
import {
  ALL_MAIN_SPEED_MATH_TOPIC_IDS,
  getLocalizedMainTopicLabel,
  SPEED_MATH_MAIN_TOPICS,
} from '@/services/iq-arena/engine/topicRegistry';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import type { SpeedMathMode } from '@/types/iqArena';
import { GridRecallView } from '../components/GridRecallView';
import { IqArenaArtwork3D } from '../components/IqArenaArtwork3D';
import { getIqArenaCopy } from '../components/iqArenaCopy';
import { PatternForgeView } from '../components/PatternForgeView';
import { SpeedMathSprintView } from '../components/SpeedMathSprintView';
import { WordHuntView } from '../components/WordHuntView';

export const ProgressDashboardPage: React.FC = () => {
  const language = usePreferenceStore(
    (s) => s.preference.interfaceLanguage ?? 'en',
  );
  const copy = getIqArenaCopy(language);

  const {
    activeActivity,
    setActiveActivity,
    hydratePersonalBests,
    setSelectedSpeedMathMode,
    selectedAnswerFormat,
    setSelectedAnswerFormat,
    selectedMainTopics,
    toggleMainTopic,
    resetMainTopics,
    getBestForGameMode,
  } = useIqArenaStore();

  useEffect(() => {
    void hydratePersonalBests();
  }, [hydratePersonalBests]);

  const { t } = useTranslation();
  const effectiveTier = useMembershipStore((s) => s.entitlements.effectiveTier);
  const isProMember = useMembershipStore((s) => s.entitlements.isPro);
  const openProFeatureDialog = useMembershipStore((s) => s.openProFeatureDialog);
  const canPlayEndlessSurvival = canLaunchSpeedMathEndlessSurvival(effectiveTier);

  const timeAttackBest = getBestForGameMode('speed_math', 'time_attack');
  const endlessBest = getBestForGameMode('speed_math', 'endless_survival');
  const patternForgeBest = getBestForGameMode('pattern_forge', 'standard');
  const gridRecallBest = getBestForGameMode('grid_recall', 'standard');
  const wordHuntBest = getBestForGameMode('word_hunt', 'standard');

  const launchSpeedMathMode = (mode: SpeedMathMode) => {
    if (
      mode === 'endless_survival' &&
      !canLaunchSpeedMathEndlessSurvival(effectiveTier)
    ) {
      openProFeatureDialog('endless_survival');
      return;
    }
    if (selectedMainTopics.length === 0) return;
    setSelectedSpeedMathMode(mode);
    setActiveActivity('speed_math');
  };

  // Render active full-focus game view when selected
  if (activeActivity === 'speed_math') {
    return (
      <div
        data-testid="progress-dashboard-page"
        className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <SpeedMathSprintView
          language={language}
          onBackToArena={() => setActiveActivity('hub')}
        />
      </div>
    );
  }

  if (activeActivity === 'pattern_forge') {
    return (
      <div
        data-testid="progress-dashboard-page"
        className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <PatternForgeView
          language={language}
          onBackToArena={() => setActiveActivity('hub')}
        />
      </div>
    );
  }

  if (activeActivity === 'grid_recall') {
    return (
      <div
        data-testid="progress-dashboard-page"
        className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <GridRecallView
          language={language}
          onBackToArena={() => setActiveActivity('hub')}
        />
      </div>
    );
  }

  if (activeActivity === 'word_hunt') {
    return (
      <div
        data-testid="progress-dashboard-page"
        className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <WordHuntView
          language={language}
          onBackToArena={() => setActiveActivity('hub')}
        />
      </div>
    );
  }

  const hasDeselectedTopics =
    selectedMainTopics.length < ALL_MAIN_SPEED_MATH_TOPIC_IDS.length;

  return (
    <div
      data-testid="progress-dashboard-page"
      className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8"
    >

      {/* SECTION 1: SPEED MATH SPRINT */}
      <section
        aria-label={copy.speedMathTitle}
        data-testid="featured-speed-math-card"
        data-tour-target="iq-arena.speed-math"
        className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900/95 sm:p-8 space-y-6"
      >
        {/* Short Heading */}
        <div className="space-y-1">
          <h2 className="font-heading text-[22px] font-black tracking-tight text-slate-900 dark:text-white sm:text-[26px]">
            {copy.speedMathTitle}
          </h2>
          <p className="text-[15px] text-slate-600 dark:text-slate-300">
            {copy.speedMathSub}
          </p>
        </div>

        {/* Two Dedicated Side-by-Side Game-Mode Panels */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Panel 1: Time Attack */}
          <div
            role="button"
            tabIndex={0}
            data-testid="speed-math-panel-time-attack"
            onClick={() => launchSpeedMathMode('time_attack')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                launchSpeedMathMode('time_attack');
              }
            }}
            className={cn(
              'group flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all duration-200 cursor-pointer',
              'border-cyan-500/35 bg-gradient-to-b from-cyan-50/60 via-white to-violet-50/40 hover:border-cyan-500 hover:shadow-lg',
              'dark:border-cyan-500/30 dark:from-slate-900 dark:via-slate-900 dark:to-cyan-950/30 dark:hover:border-cyan-400',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500',
            )}
          >
            <div className="space-y-4">
              <IqArenaArtwork3D
                variant="speed_math_time_attack"
                className="h-36 w-full sm:h-40"
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-[20px] font-black text-slate-900 dark:text-white sm:text-[22px]">
                    {copy.timeAttackLabel}
                  </h3>
                  <span className="rounded-lg bg-cyan-500/15 px-3 py-1 font-mono text-[13px] font-bold text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200">
                    {copy.timeAttackLimitBadge}
                  </span>
                </div>

                <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {copy.timeAttackDesc}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3.5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between text-[14px]">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  {copy.bestScoreLabel}
                </span>
                {timeAttackBest ? (
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {timeAttackBest.bestScore} pts
                    {timeAttackBest.bestAccuracy != null
                      ? ` • ${Math.round(timeAttackBest.bestAccuracy)}%`
                      : ''}
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">
                    {copy.noRecordYet}
                  </span>
                )}
              </div>

              <Button
                type="button"
                disabled={selectedMainTopics.length === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  launchSpeedMathMode('time_attack');
                }}
                className="w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 py-3 text-[15px] font-bold text-white shadow-sm hover:from-cyan-500 hover:to-blue-500"
              >
                <Play className="h-4 w-4 fill-current" />
                {copy.startTimeAttackBtn}
              </Button>
            </div>
          </div>

          {/* Panel 2: Endless Survival */}
          <div
            role="button"
            tabIndex={0}
            data-testid="speed-math-panel-endless-survival"
            onClick={() => launchSpeedMathMode('endless_survival')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                launchSpeedMathMode('endless_survival');
              }
            }}
            className={cn(
              'group flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all duration-200 cursor-pointer',
              'border-violet-500/35 bg-gradient-to-b from-violet-50/60 via-white to-lime-50/30 hover:border-violet-500 hover:shadow-lg',
              'dark:border-violet-500/30 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 dark:hover:border-violet-400',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
            )}
          >
            <div className="space-y-4">
              <IqArenaArtwork3D
                variant="speed_math_endless_survival"
                className="h-36 w-full sm:h-40"
              />

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-[20px] font-black text-slate-900 dark:text-white sm:text-[22px]">
                      {copy.endlessSurvivalLabel}
                    </h3>
                    <ProBadge
                      size="xs"
                      variant={isProMember ? 'active' : 'default'}
                    />
                  </div>
                  <span className="rounded-lg bg-violet-500/15 px-3 py-1 font-mono text-[13px] font-bold text-violet-800 dark:bg-violet-400/15 dark:text-violet-200">
                    {copy.endlessSurvivalLimitBadge}
                  </span>
                </div>

                <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {copy.endlessSurvivalDesc}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3.5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between text-[14px]">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  {copy.bestStreakLabel}
                </span>
                {endlessBest ? (
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {endlessBest.bestStreak} streak
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">
                    {copy.noRecordYet}
                  </span>
                )}
              </div>

              <Button
                type="button"
                data-testid="start-endless-survival-btn"
                disabled={canPlayEndlessSurvival && selectedMainTopics.length === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  launchSpeedMathMode('endless_survival');
                }}
                className={cn(
                  'w-full gap-2 rounded-xl py-3 text-[15px] font-bold text-white shadow-sm',
                  canPlayEndlessSurvival
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600',
                )}
              >
                {canPlayEndlessSurvival ? (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    {copy.startEndlessSurvivalBtn}
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    {t('membership.cta.explorePro')}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Simplified 10-Topic Selector & Answer Format */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-950/50 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[16px] font-bold text-slate-900 dark:text-white">
              {copy.selectTopicsHeading}
            </h3>

            {hasDeselectedTopics && (
              <button
                type="button"
                data-testid="speed-math-reset-topics"
                onClick={resetMainTopics}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-[13px] font-bold text-cyan-800 hover:bg-cyan-500/20 dark:text-cyan-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.resetTopicsBtn}
              </button>
            )}
          </div>

          <div
            data-testid="speed-math-main-topics-grid"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
          >
            {SPEED_MATH_MAIN_TOPICS.map((topic) => {
              const isSelected = selectedMainTopics.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  data-testid={`speed-math-topic-${topic.id}`}
                  aria-pressed={isSelected}
                  onClick={() => toggleMainTopic(topic.id)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left text-[15px] font-bold transition-all duration-150',
                    'hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500',
                    isSelected
                      ? 'border-cyan-500 bg-gradient-to-br from-cyan-500/15 to-violet-500/15 text-slate-900 shadow-2xs dark:border-cyan-400 dark:from-cyan-500/20 dark:to-violet-500/20 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400',
                  )}
                >
                  <span className="leading-snug">
                    {getLocalizedMainTopicLabel(topic, language)}
                  </span>
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-extrabold',
                      isSelected
                        ? 'bg-cyan-600 text-white dark:bg-cyan-400 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
                    )}
                  >
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    ) : (
                      topic.symbol
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedMainTopics.length === 0 && (
            <p
              role="alert"
              className="text-[14px] font-semibold text-amber-600 dark:text-amber-400"
            >
              {copy.selectAtLeastOneTopicWarning}
            </p>
          )}

          {/* Answer Format Segmented Control */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <span className="text-[15px] font-bold text-slate-800 dark:text-slate-200">
              {copy.answerFormatLabel}
            </span>

            <div
              role="group"
              aria-label={copy.answerFormatLabel}
              className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                data-testid="format-toggle-numeric"
                onClick={() => setSelectedAnswerFormat('numeric')}
                className={cn(
                  'rounded-lg px-4 py-2 text-[14px] font-bold transition-all',
                  selectedAnswerFormat === 'numeric'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300',
                )}
              >
                {copy.numericInputLabel}
              </button>
              <button
                type="button"
                data-testid="format-toggle-mcq"
                onClick={() => setSelectedAnswerFormat('mcq')}
                className={cn(
                  'rounded-lg px-4 py-2 text-[14px] font-bold transition-all',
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
      </section>

      {/* SECTION 2: MORE GAMES (Pattern Forge, Grid Recall, Word Hunt) */}
      <section
        aria-label={copy.moreGamesHeading}
        data-tour-target="iq-arena.cognitive-games"
        className="space-y-4"
      >
        <h2 className="font-heading text-[22px] font-black text-slate-900 dark:text-white sm:text-[26px]">
          {copy.moreGamesHeading}
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {/* Card 1: Pattern Forge (Teal & Cyan identity) */}
          <article
            data-testid="game-card-pattern-forge"
            className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="space-y-4">
              <IqArenaArtwork3D
                variant="pattern_forge"
                className="h-36 w-full"
              />

              <div className="space-y-1.5">
                <h3 className="font-heading text-[20px] font-black text-slate-900 dark:text-white sm:text-[22px]">
                  {copy.patternForgeTitle}
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {copy.patternForgeDesc}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-2">
              <Button
                type="button"
                onClick={() => setActiveActivity('pattern_forge')}
                className="w-full gap-2 rounded-xl bg-teal-600 py-2.5 text-[15px] font-bold text-white hover:bg-teal-500"
              >
                <Play className="h-4 w-4 fill-current" />
                {copy.playGameBtn}
              </Button>
            </div>
          </article>

          {/* Card 2: Grid Recall (Amber & Lime identity) */}
          <article
            data-testid="game-card-grid-recall"
            className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="space-y-4">
              <IqArenaArtwork3D variant="grid_recall" className="h-36 w-full" />

              <div className="space-y-1.5">
                <h3 className="font-heading text-[20px] font-black text-slate-900 dark:text-white sm:text-[22px]">
                  {copy.gridRecallTitle}
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {copy.gridRecallDesc}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-2">
              <Button
                type="button"
                onClick={() => setActiveActivity('grid_recall')}
                className="w-full gap-2 rounded-xl bg-amber-600 py-2.5 text-[15px] font-bold text-white hover:bg-amber-500"
              >
                <Play className="h-4 w-4 fill-current" />
                {copy.playGameBtn}
              </Button>
            </div>
          </article>

          {/* Card 3: Word Hunt (Coral & Violet identity) */}
          <article
            data-testid="game-card-word-hunt"
            className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:col-span-2 lg:col-span-1"
          >
            <div className="space-y-4">
              <IqArenaArtwork3D variant="word_hunt" className="h-36 w-full" />

              <div className="space-y-1.5">
                <h3 className="font-heading text-[20px] font-black text-slate-900 dark:text-white sm:text-[22px]">
                  {copy.wordHuntTitle}
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {copy.wordHuntDesc}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-2">
              <Button
                type="button"
                onClick={() => setActiveActivity('word_hunt')}
                className="w-full gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-violet-600 py-2.5 text-[15px] font-bold text-white hover:from-rose-500 hover:to-violet-500"
              >
                <Play className="h-4 w-4 fill-current" />
                {copy.playGameBtn}
              </Button>
            </div>
          </article>
        </div>
      </section>

      {/* SECTION 3: MY BEST RECORDS (ONLY IN IQ ARENA) */}
      <section
        aria-label={copy.myBestSectionTitle}
        data-testid="iq-arena-my-best-section"
        data-tour-target="iq-arena.personal-bests"
        className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-heading text-[22px] font-black text-slate-900 dark:text-white sm:text-[25px]">
              {copy.myBestSectionTitle}
            </h2>
            <p className="text-[14px] text-slate-600 dark:text-slate-300">
              {copy.myBestSectionSub}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {/* 1. Speed Math: Time Attack */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="block text-[14px] font-bold text-slate-700 dark:text-slate-200">
              {copy.recordTimeAttackTitle}
            </span>
            {timeAttackBest ? (
              <div className="mt-1.5">
                <span className="block font-mono text-xl font-black tabular-nums text-cyan-600 dark:text-cyan-400">
                  {timeAttackBest.bestScore} pts
                </span>
                {timeAttackBest.bestAccuracy != null && (
                  <span className="mt-0.5 block text-[13px] font-medium text-slate-500 dark:text-slate-400">
                    {Math.round(timeAttackBest.bestAccuracy)}%{' '}
                    {copy.bestAccuracyLabel}
                  </span>
                )}
              </div>
            ) : (
              <span className="mt-2 block text-[14px] text-slate-500 dark:text-slate-400">
                {copy.noRecordYet}
              </span>
            )}
          </div>

          {/* 2. Speed Math: Endless Survival */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="block text-[14px] font-bold text-slate-700 dark:text-slate-200">
              {copy.recordEndlessTitle}
            </span>
            {endlessBest ? (
              <div className="mt-1.5">
                <span className="block font-mono text-xl font-black tabular-nums text-violet-600 dark:text-violet-400">
                  {endlessBest.bestStreak} streak
                </span>
              </div>
            ) : (
              <span className="mt-2 block text-[14px] text-slate-500 dark:text-slate-400">
                {copy.noRecordYet}
              </span>
            )}
          </div>

          {/* 3. Pattern Forge */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="block text-[14px] font-bold text-slate-700 dark:text-slate-200">
              {copy.recordPatternForgeTitle}
            </span>
            {patternForgeBest ? (
              <div className="mt-1.5">
                <span className="block font-mono text-xl font-black tabular-nums text-teal-600 dark:text-teal-400">
                  {patternForgeBest.bestStreak} streak
                </span>
              </div>
            ) : (
              <span className="mt-2 block text-[14px] text-slate-500 dark:text-slate-400">
                {copy.noRecordYet}
              </span>
            )}
          </div>

          {/* 4. Grid Recall */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="block text-[14px] font-bold text-slate-700 dark:text-slate-200">
              {copy.recordGridRecallTitle}
            </span>
            {gridRecallBest ? (
              <div className="mt-1.5">
                <span className="block font-mono text-xl font-black tabular-nums text-amber-600 dark:text-amber-400">
                  {copy.roundLabel} {gridRecallBest.bestLevel ?? 1}
                </span>
              </div>
            ) : (
              <span className="mt-2 block text-[14px] text-slate-500 dark:text-slate-400">
                {copy.noRecordYet}
              </span>
            )}
          </div>

          {/* 5. Word Hunt */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="block text-[14px] font-bold text-slate-700 dark:text-slate-200">
              {copy.recordWordHuntTitle}
            </span>
            {wordHuntBest ? (
              <div className="mt-1.5">
                <span className="block font-mono text-xl font-black tabular-nums text-rose-600 dark:text-rose-400">
                  {copy.levelLabel} {wordHuntBest.bestLevel ?? 1}
                </span>
              </div>
            ) : (
              <span className="mt-2 block text-[14px] text-slate-500 dark:text-slate-400">
                {copy.noRecordYet}
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
