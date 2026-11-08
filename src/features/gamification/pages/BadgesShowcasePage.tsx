import React, { useEffect } from 'react';
import { Award, Lock, Pin, Shield } from 'lucide-react';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { useGamificationStore } from '@/store/useGamificationStore';

export const BadgesShowcasePage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const showcaseIds = useGamificationStore(
    (s) => s.profile.showcaseAchievementIds,
  );
  const toggleShowcaseAchievement = useGamificationStore(
    (s) => s.toggleShowcaseAchievement,
  );

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  const hasExpandedShowcase = evaluatedRewards.some(
    (r) => r.definition.id === 'reward_showcase_slot_6' && r.isUnlocked,
  );
  const maxSlots = hasExpandedShowcase ? 6 : 3;

  const pinnedBadges = evaluatedAchievements.filter((a) =>
    showcaseIds.includes(a.definition.id),
  );
  const unlockedBadges = evaluatedAchievements.filter((a) => a.isUnlocked);
  const lockedBadges = evaluatedAchievements.filter((a) => !a.isUnlocked);

  return (
    <div className="space-y-6 pb-10">
      <GamificationHeaderNav />

      {/* Active Profile Showcase */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Pin className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span>{t('gamification.profile.showcaseTitle')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('gamification.badges.subtitle')} ({pinnedBadges.length}/
              {maxSlots})
            </p>
          </div>
        </div>

        {pinnedBadges.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {t('gamification.profile.emptyShowcase')}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {pinnedBadges.map((item) => (
              <div
                key={item.definition.id}
                className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/30"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-600 dark:text-amber-300">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {isHi
                        ? item.definition.badgeTitleHi
                        : item.definition.badgeTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isHi ? item.definition.nameHi : item.definition.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void toggleShowcaseAchievement(item.definition.id)
                  }
                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300"
                >
                  Unpin
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Earned Badges */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {t('gamification.badges.earnedBadges')} ({unlockedBadges.length})
        </h2>

        {unlockedBadges.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {t('gamification.badges.noBadgesYet')}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unlockedBadges.map((item) => {
              const isPinned = showcaseIds.includes(item.definition.id);
              return (
                <div
                  key={item.definition.id}
                  className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/30 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {isHi
                          ? item.definition.badgeTitleHi
                          : item.definition.badgeTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isHi ? item.definition.nameHi : item.definition.name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleShowcaseAchievement(item.definition.id)
                    }
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition',
                      isPinned
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-200/70 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200',
                    )}
                  >
                    {isPinned
                      ? t('gamification.achievements.pinnedToShowcase')
                      : t('gamification.achievements.pinToShowcase')}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Locked Badges */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {t('gamification.badges.lockedBadges')} ({lockedBadges.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lockedBadges.map((item) => (
            <div
              key={item.definition.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 opacity-75 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isHi
                      ? item.definition.badgeTitleHi
                      : item.definition.badgeTitle}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isHi
                      ? item.definition.descriptionHi
                      : item.definition.description}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {item.progressPercentage}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
