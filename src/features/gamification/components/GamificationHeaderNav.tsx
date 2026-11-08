import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Award,
  Gift,
  Mountain,
  Palette,
  Shield,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils';
import { useGamificationStore } from '@/store/useGamificationStore';

export const GamificationHeaderNav: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);
  const profile = useGamificationStore((s) => s.profile);
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const analyticsSummary = useGamificationStore((s) => s.analyticsSummary);

  const equippedTitleReward = evaluatedRewards.find(
    (r) => r.definition.id === profile.equippedTitleId,
  );
  const equippedTitleLabel = equippedTitleReward
    ? isHi
      ? equippedTitleReward.definition.nameHi
      : equippedTitleReward.definition.name
    : isHi
      ? 'समर्पित अभ्यर्थी'
      : 'Dedicated Aspirant';

  const navItems = [
    {
      to: ROUTES.gamification,
      end: true,
      label: t('gamification.tabs.overview'),
      icon: Trophy,
    },
    {
      to: ROUTES.gamificationAchievements,
      label: t('gamification.tabs.achievements'),
      icon: Award,
    },
    {
      to: ROUTES.gamificationBadges,
      label: t('gamification.tabs.badges'),
      icon: Shield,
    },
    {
      to: ROUTES.gamificationRewards,
      label: t('gamification.tabs.rewards'),
      icon: Gift,
    },
    {
      to: ROUTES.gamificationAvatar,
      label: t('gamification.tabs.avatar'),
      icon: Palette,
    },
    {
      to: ROUTES.gamificationEnvironments,
      label: t('gamification.tabs.environments'),
      icon: Mountain,
    },
    {
      to: ROUTES.profile,
      label: t('gamification.tabs.profile'),
      icon: UserCheck,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-r from-sky-900 via-slate-900 to-teal-950 p-5 text-white shadow-sm dark:border-slate-800">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <StudentAvatarRenderer config={profile.avatar} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel}
                </span>
                <span className="rounded-full bg-sky-400/20 px-2.5 py-0.5 text-xs font-medium text-sky-200">
                  {isHi ? levelSnapshot.rank.nameHi : levelSnapshot.rank.name}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-200">
                  {equippedTitleLabel}
                </span>
              </div>
              <h1 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">
                {profile.displayName}
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                {isHi
                  ? levelSnapshot.rank.taglineHi
                  : levelSnapshot.rank.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-xl bg-white/10 p-3.5 backdrop-blur-sm sm:min-w-[300px]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-300">
                {levelSnapshot.totalXp.toLocaleString()} XP
              </span>
              <span className="text-slate-300">
                {levelSnapshot.isMaxLevel
                  ? t('gamification.hub.maxLevelReached')
                  : `${levelSnapshot.xpNeededForNextLevel} ${t('gamification.hub.xpToNextLevel')}`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-teal-400 to-amber-400 transition-all duration-500"
                style={{ width: `${levelSnapshot.progressPercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>
                {analyticsSummary?.unlockedAchievementsCount ?? 0}/
                {analyticsSummary?.totalAchievementsCount ?? 45}{' '}
                {t('gamification.tabs.achievements')}
              </span>
              <span>
                {analyticsSummary?.unlockedRewardsCount ?? 0}/
                {analyticsSummary?.totalRewardsCount ?? 21}{' '}
                {t('gamification.tabs.rewards')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <nav
        aria-label="Gamification sections"
        className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm',
                  isActive
                    ? 'bg-sky-600 text-white shadow-2xs dark:bg-sky-500'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
