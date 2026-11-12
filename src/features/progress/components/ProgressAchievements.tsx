import React, { useEffect } from 'react';
import { Award, ChevronRight, Sparkles, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { useTranslation } from '@/hooks/useTranslation';
import { useGamificationStore } from '@/store/useGamificationStore';

interface ProgressAchievementsProps {
  onOpenAchievements: () => void;
}

export const ProgressAchievements: React.FC<ProgressAchievementsProps> = ({
  onOpenAchievements,
}) => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';

  const status = useGamificationStore((s) => s.status);
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );

  useEffect(() => {
    if (status === 'idle') {
      void hydrateAndSync();
    }
  }, [status, hydrateAndSync]);

  const currentLevel = levelSnapshot?.currentLevel ?? 1;
  const totalXp = levelSnapshot?.totalXp ?? 0;
  const xpNeeded = levelSnapshot?.xpNeededForNextLevel ?? 100;
  const progressPercentage = levelSnapshot?.progressPercentage ?? 0;
  const isMaxLevel = levelSnapshot?.isMaxLevel ?? false;

  const rankTitle = isHi
    ? levelSnapshot?.rank?.nameHi ?? levelSnapshot?.rank?.name ?? 'Novice Scholar'
    : levelSnapshot?.rank?.name ?? 'Novice Scholar';

  // Show at most 2 recently unlocked badges + 1 upcoming milestone = max 3 items in main view
  const unlockedBadges = (evaluatedAchievements || [])
    .filter((a) => a.isUnlocked)
    .sort((a, b) => {
      const ta = a.unlockedAt ? new Date(a.unlockedAt).getTime() : 0;
      const tb = b.unlockedAt ? new Date(b.unlockedAt).getTime() : 0;
      return tb - ta;
    });

  const recentUnlockedBadges = unlockedBadges.slice(0, 2);
  const nextMilestone = (evaluatedAchievements || [])
    .filter((a) => !a.isUnlocked)
    .sort((a, b) => b.progressPercentage - a.progressPercentage)[0];

  return (
    <section
      data-testid="progress-achievements-section"
      className="flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Trophy className="size-5 text-amber-500" aria-hidden="true" />
            <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
              {t('progress.achievements.title')}
            </h2>
          </div>
          <p className="text-xs font-medium text-foreground-soft sm:text-sm">
            {t('progress.achievements.subtitle')}
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenAchievements}
          className="gap-1 self-start text-xs font-bold text-primary hover:underline sm:self-auto"
        >
          {t('progress.achievements.viewAll')}
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* 1. Current Level & Rank */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-surface to-transparent p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <Sparkles className="size-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-bold tracking-wider uppercase text-amber-600 dark:text-amber-400">
                {t('progress.achievements.levelBadge').replace(
                  '{level}',
                  String(currentLevel),
                )}
              </span>
              <span className="font-heading text-base font-black text-foreground">
                {rankTitle}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-foreground-subtle numeric-tabular">
                {totalXp} XP
              </span>
              <span className="font-bold text-foreground numeric-tabular">
                {!isMaxLevel
                  ? t('progress.achievements.xpToNext')
                      .replace('{xp}', String(xpNeeded))
                      .replace('{nextLevel}', String(currentLevel + 1))
                  : t('progress.achievements.maxLevel').replace(
                      '{xp}',
                      String(totalXp),
                    )}
              </span>
            </div>
            <ProgressBar
              value={progressPercentage}
              max={100}
              size="sm"
              tone="warning"
              label="Level XP progress"
              valueText={`${progressPercentage}%`}
            />
          </div>
        </div>

        {/* 2. Recently Unlocked Badges Preview (Max 2 badges) */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4">
          <span className="text-xs font-bold tracking-wider uppercase text-foreground-subtle">
            {t('progress.achievements.recentUnlocked')}
          </span>

          {recentUnlockedBadges.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {recentUnlockedBadges.map((badge) => (
                <div
                  key={badge.definition.id}
                  className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 shadow-2xs"
                >
                  <Award className="size-4 shrink-0 text-primary" />
                  <span className="text-xs font-bold text-foreground">
                    {isHi
                      ? badge.definition.nameHi || badge.definition.name
                      : badge.definition.name}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs font-medium text-foreground-soft">
              {t('progress.achievements.noBadgesYet')}
            </p>
          )}
        </div>

        {/* 3. One Upcoming Milestone */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4">
          <span className="text-xs font-bold tracking-wider uppercase text-foreground-subtle">
            {t('progress.achievements.nextMilestone')}
          </span>

          {nextMilestone ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-foreground">
                  {isHi
                    ? nextMilestone.definition.nameHi || nextMilestone.definition.name
                    : nextMilestone.definition.name}
                </span>
                <span className="shrink-0 text-xs font-black text-primary numeric-tabular">
                  {nextMilestone.progressPercentage}%
                </span>
              </div>
              <ProgressBar
                value={nextMilestone.progressPercentage}
                max={100}
                size="sm"
                tone="primary"
                label="Next milestone progress"
                valueText={`${nextMilestone.progressPercentage}%`}
              />
            </div>
          ) : (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {t('progress.achievements.allMilestonesDone')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
