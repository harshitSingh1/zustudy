import React, { useEffect } from 'react';
import {
  Lock,
  Play,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProBadge } from '@/components/membership/ProBadge';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { canLaunchSpeedMathEndlessSurvival } from '@/services/membership/membershipGates';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import type { SpeedMathMode } from '@/types/iqArena';
import { GridRecallView } from '../components/GridRecallView';
import { IqArenaArtwork3D } from '../components/IqArenaArtwork3D';
import { getIqArenaCopy } from '../components/iqArenaCopy';
import { PatternForgeView } from '../components/PatternForgeView';
import {
  AnswerFormatRadioGroup,
  SpeedMathConfigControls,
} from '../components/SpeedMathConfigControls';
import { SpeedMathSprintView } from '../components/SpeedMathSprintView';
import { WordHuntView } from '../components/WordHuntView';
import { MemoryArt } from '../memory-math/MemoryArt';
import { memoryCopy } from '../memory-math/copy';

const MemoryMath = React.lazy(() => import('../memory-math/MemoryMath'));

export const ProgressDashboardPage: React.FC = () => {
  const language = usePreferenceStore(
    (s) => s.preference.interfaceLanguage ?? 'en',
  );
  const copy = getIqArenaCopy(language);
  const memory = memoryCopy(language);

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
    clearTopics,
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
  if (activeActivity === 'memory_math') {
    return (
      <div data-testid="progress-dashboard-page" className="mx-auto w-full max-w-4xl px-3 py-4 sm:px-6">
        <React.Suspense fallback={<p role="status">{memory.title}…</p>}>
          <MemoryMath language={language} onBack={() => setActiveActivity('hub')} />
        </React.Suspense>
      </div>
    );
  }

  if (activeActivity === 'speed_math') {
    return (
      <div
        data-testid="progress-dashboard-page"
        className="mx-auto w-full max-w-6xl px-2.5 py-3 sm:px-6 sm:py-6 lg:px-8"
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

  return (
    <div
      data-testid="progress-dashboard-page"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 py-4 sm:gap-8 sm:px-6 sm:py-6 lg:px-8"
    >

      {/* SECTION 1: SPEED MATH SPRINT */}
      <section
        aria-label={copy.speedMathTitle}
        data-testid="featured-speed-math-card"
        data-tour-target="iq-arena.speed-math"
        className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-md sm:space-y-6 sm:rounded-3xl sm:p-8 dark:border-slate-800 dark:bg-slate-900/95"
      >
        {/* Short Heading */}
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-black tracking-tight text-slate-900 sm:text-[26px] dark:text-white">
            {copy.speedMathTitle}
          </h2>
          <p className="text-sm text-slate-600 sm:text-[15px] dark:text-slate-300">
            {copy.speedMathSub}
          </p>
        </div>

        {/* Two Dedicated Side-by-Side Game-Mode Panels */}
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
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
              'group flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all duration-200 cursor-pointer sm:p-5',
              'border-cyan-500/35 bg-gradient-to-b from-cyan-50/60 via-white to-violet-50/40 hover:border-cyan-500 hover:shadow-lg',
              'dark:border-cyan-500/30 dark:from-slate-900 dark:via-slate-900 dark:to-cyan-950/30 dark:hover:border-cyan-400',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500',
            )}
          >
            <div className="space-y-3 sm:space-y-4">
              <IqArenaArtwork3D
                variant="speed_math_time_attack"
                className="h-28 w-full sm:h-40"
              />

              <div className="space-y-1.5 sm:space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-lg font-black text-slate-900 sm:text-[22px] dark:text-white">
                    {copy.timeAttackLabel}
                  </h3>
                  <span className="rounded-lg bg-cyan-500/15 px-2.5 py-1 font-mono text-xs font-bold text-cyan-800 sm:px-3 sm:text-[13px] dark:bg-cyan-400/15 dark:text-cyan-200">
                    {copy.timeAttackLimitBadge}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
                  {copy.timeAttackDesc}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-3.5 sm:mt-5 sm:space-y-3.5 sm:pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs sm:text-[14px]">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  {copy.bestScoreLabel}
                </span>
                {timeAttackBest ? (
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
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
                data-testid="start-time-attack-btn"
                disabled={selectedMainTopics.length === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  launchSpeedMathMode('time_attack');
                }}
                className="min-h-[44px] w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 py-2.5 text-sm font-bold text-white shadow-sm hover:from-cyan-500 hover:to-blue-500 sm:py-3 sm:text-[15px]"
              >
                <Play className="h-4 w-4 fill-current" />
                {copy.startTimeAttackBtn}
              </Button>

              <AnswerFormatRadioGroup
                name="iq-arena-time-attack-format"
                label={copy.answerFormatLabel}
                numericLabel={copy.numericInputLabel}
                mcqLabel={copy.mcqInputLabel}
                value={selectedAnswerFormat}
                onChange={setSelectedAnswerFormat}
                accent="cyan"
                testIdPrefix="time-attack-format"
              />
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
              'group flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all duration-200 cursor-pointer sm:p-5',
              'border-violet-500/35 bg-gradient-to-b from-violet-50/60 via-white to-lime-50/30 hover:border-violet-500 hover:shadow-lg',
              'dark:border-violet-500/30 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 dark:hover:border-violet-400',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
            )}
          >
            <div className="space-y-3 sm:space-y-4">
              <IqArenaArtwork3D
                variant="speed_math_endless_survival"
                className="h-28 w-full sm:h-40"
              />

              <div className="space-y-1.5 sm:space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-lg font-black text-slate-900 sm:text-[22px] dark:text-white">
                      {copy.endlessSurvivalLabel}
                    </h3>
                    <ProBadge
                      size="xs"
                      variant={isProMember ? 'active' : 'default'}
                    />
                  </div>
                  <span className="rounded-lg bg-violet-500/15 px-2.5 py-1 font-mono text-xs font-bold text-violet-800 sm:px-3 sm:text-[13px] dark:bg-violet-400/15 dark:text-violet-200">
                    {copy.endlessSurvivalLimitBadge}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
                  {copy.endlessSurvivalDesc}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-3.5 sm:mt-5 sm:space-y-3.5 sm:pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs sm:text-[14px]">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  {copy.bestStreakLabel}
                </span>
                {endlessBest ? (
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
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
                  'min-h-[44px] w-full gap-2 rounded-xl py-2.5 text-sm font-bold text-white shadow-sm sm:py-3 sm:text-[15px]',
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

              <AnswerFormatRadioGroup
                name="iq-arena-endless-survival-format"
                label={copy.answerFormatLabel}
                numericLabel={copy.numericInputLabel}
                mcqLabel={copy.mcqInputLabel}
                value={selectedAnswerFormat}
                onChange={setSelectedAnswerFormat}
                accent="violet"
                testIdPrefix="endless-survival-format"
              />
            </div>
          </div>
        </div>

        {/* Topics (multiselect dropdown on mobile; desktop grid) */}
        <SpeedMathConfigControls
          language={language}
          copy={copy}
          selectedAnswerFormat={selectedAnswerFormat}
          onChangeAnswerFormat={setSelectedAnswerFormat}
          selectedMainTopics={selectedMainTopics}
          onToggleMainTopic={toggleMainTopic}
          onResetMainTopics={resetMainTopics}
          onClearTopics={clearTopics}
          hideAnswerFormat
        />
      </section>

      {/* SECTION 2: MORE GAMES */}
      <section
        aria-label={copy.moreGamesHeading}
        data-tour-target="iq-arena.cognitive-games"
        className="@container space-y-4"
      >
        <h2 className="font-heading text-[22px] font-black text-slate-900 dark:text-white sm:text-[26px]">
          {copy.moreGamesHeading}
        </h2>

        <div className="grid grid-cols-1 gap-5 @min-[500px]:grid-cols-2 @min-[1000px]:grid-cols-4">
          <article
            data-testid="game-card-memory-math"
            className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="space-y-4">
              <div className="h-36 overflow-hidden rounded-2xl bg-linear-to-br from-slate-950 via-indigo-950 to-violet-950">
                <MemoryArt />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-heading text-[20px] font-black text-slate-900 dark:text-white sm:text-[22px]">
                  {memory.title}
                </h3>
                <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {memory.description}
                </p>
              </div>
            </div>
            <div className="mt-5 pt-2">
              <Button
                type="button"
                onClick={() => setActiveActivity('memory_math')}
                className="w-full gap-2 rounded-xl bg-indigo-600 py-2.5 text-[15px] font-bold text-white hover:bg-indigo-500"
              >
                <Play className="h-4 w-4 fill-current" />
                {copy.playGameBtn}
              </Button>
            </div>
          </article>

          {/* Card 2: Pattern Forge (Teal & Cyan identity) */}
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

          {/* Card 3: Grid Recall (Amber & Lime identity) */}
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

          {/* Card 4: Word Hunt (Coral & Violet identity) */}
          <article
            data-testid="game-card-word-hunt"
            className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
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
