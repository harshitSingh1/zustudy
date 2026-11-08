import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Palette, Sparkles, Trophy } from 'lucide-react';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useGamificationStore } from '@/store/useGamificationStore';

export const DashboardGamificationWidget: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const status = useGamificationStore((s) => s.status);
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);
  const profile = useGamificationStore((s) => s.profile);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );
  const ledger = useGamificationStore((s) => s.ledger);

  useEffect(() => {
    if (status === 'idle') {
      void hydrateAndSync();
    }
  }, [status, hydrateAndSync]);

  if (!profile.preferences.showDashboardXpWidget) {
    return null;
  }

  const nextCloseAchievement = evaluatedAchievements
    .filter((a) => !a.isUnlocked)
    .sort((a, b) => b.progressPercentage - a.progressPercentage)[0];

  const recentAchievements = evaluatedAchievements
    .filter((a) => a.isUnlocked)
    .slice(0, 3);

  const recentTransactions = ledger.slice(0, 3);

  return (
    <section
      aria-label="Gamification & Student Level Summary"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <Link to={ROUTES.gamificationAvatar} className="group relative">
            <StudentAvatarRenderer config={profile.avatar} size="md" />
            <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-sky-600 text-white shadow-xs transition group-hover:scale-110">
              <Palette className="h-3.5 w-3.5" />
            </span>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <Sparkles className="h-3 w-3" />
                {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel}
              </span>
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                {isHi ? levelSnapshot.rank.nameHi : levelSnapshot.rank.name}
              </span>
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
              {profile.displayName} • {levelSnapshot.totalXp.toLocaleString()}{' '}
              XP
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {levelSnapshot.isMaxLevel
                ? t('gamification.hub.maxLevelReached')
                : `${levelSnapshot.xpNeededForNextLevel} ${t('gamification.hub.xpToNextLevel')}`}
            </p>
          </div>
        </div>

        <div className="flex-1 lg:max-w-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>
              {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel}
            </span>
            <span>{levelSnapshot.progressPercentage}%</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-teal-500 to-amber-500 transition-all duration-500"
              style={{ width: `${levelSnapshot.progressPercentage}%` }}
            />
          </div>
          {nextCloseAchievement && (
            <p className="mt-1.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {t('gamification.hub.nextCloseAchievement')}:{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {isHi
                  ? nextCloseAchievement.definition.nameHi
                  : nextCloseAchievement.definition.name}
              </span>{' '}
              ({nextCloseAchievement.currentValue}/
              {nextCloseAchievement.targetValue})
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={ROUTES.gamification}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-sky-700"
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>{t('gamification.tabs.overview')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to={ROUTES.gamificationAchievements}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Award className="h-3.5 w-3.5 text-amber-500" />
            <span>
              {recentAchievements.length > 0
                ? `${evaluatedAchievements.filter((a) => a.isUnlocked).length} ${t('gamification.achievements.unlocked')}`
                : t('gamification.tabs.achievements')}
            </span>
          </Link>
        </div>
      </div>

      {recentTransactions.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <span className="font-semibold text-slate-500 dark:text-slate-400">
            {t('gamification.hub.recentXpFeed')}:
          </span>
          {recentTransactions.map((tx) => (
            <span
              key={tx.id}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                +{tx.totalXp} XP
              </span>
              <span className="max-w-[200px] truncate">
                {isHi ? tx.descriptionHi : tx.description}
              </span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
};
