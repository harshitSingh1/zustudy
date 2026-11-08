import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Sparkles, Trophy } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useGamificationStore } from '@/store/useGamificationStore';
import type { XpActivityCategory } from '@/types/domain';

const CATEGORIES: XpActivityCategory[] = [
  'focus',
  'manual_study',
  'practice',
  'revision',
  'missions_goals',
  'streaks',
  'topics',
  'achievements',
];

export const ProgressGamificationAnalyticsSection: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const status = useGamificationStore((s) => s.status);
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const analyticsSummary = useGamificationStore((s) => s.analyticsSummary);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);

  useEffect(() => {
    if (status === 'idle') {
      void hydrateAndSync();
    }
  }, [status, hydrateAndSync]);

  if (!analyticsSummary) {
    return null;
  }

  return (
    <section
      aria-label="Gamification & Milestone Analytics"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('gamification.hub.title')}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t('gamification.hub.xpSeparationNotice')}
          </p>
        </div>

        <Link
          to={ROUTES.gamification}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <span>{t('gamification.tabs.overview')}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t('gamification.hub.totalXpLabel')}
          </span>
          <p className="mt-1 flex items-center gap-1 text-xl font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-amber-500" />
            {analyticsSummary.totalXp.toLocaleString()} XP
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t('gamification.hub.rankLabel')}
          </span>
          <p className="mt-1 text-xl font-bold text-sky-600 dark:text-sky-400">
            {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel} •{' '}
            {isHi ? levelSnapshot.rank.nameHi : levelSnapshot.rank.name}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t('gamification.tabs.achievements')}
          </span>
          <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-slate-900 dark:text-white">
            <Award className="h-4 w-4 text-emerald-500" />
            {analyticsSummary.unlockedAchievementsCount}/
            {analyticsSummary.totalAchievementsCount} (
            {analyticsSummary.achievementCompletionPercentage}%)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t('gamification.tabs.rewards')}
          </span>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {analyticsSummary.unlockedRewardsCount}/
            {analyticsSummary.totalRewardsCount}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          {t('gamification.hub.xpByCategoryTitle')}
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {CATEGORIES.map((category) => {
            const amount = analyticsSummary.xpByCategory[category] ?? 0;
            const share =
              analyticsSummary.totalXp > 0
                ? Math.round((amount / analyticsSummary.totalXp) * 100)
                : 0;
            return (
              <div
                key={category}
                className="rounded-xl border border-slate-200/70 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {t(`gamification.xpCategories.${category}`)}
                  </span>
                  <span className="text-slate-400">{share}%</span>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {amount.toLocaleString()} XP
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
