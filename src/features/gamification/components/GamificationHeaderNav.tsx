import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Award,
  Gift,
  Palette,
  Shield,
  ShoppingBag,
  Trophy,
  Zap,
} from 'lucide-react';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { ProfileCompletionAvatar } from '@/components/profile/ProfileCompletionAvatar';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils';
import {
  calculateAcademicProfileCompletion,
  resolveStudentDisplayName,
} from '@/services/profile/profileCompletion';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export interface GamificationHeaderNavProps {
  hideBanner?: boolean;
}

export const GamificationHeaderNav: React.FC<GamificationHeaderNavProps> = ({
  hideBanner = false,
}) => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);
  const profile = useGamificationStore((s) => s.profile);
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const analyticsSummary = useGamificationStore((s) => s.analyticsSummary);
  const onboardingProfile = useOnboardingStore((s) => s.profile);
  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const authUser = useAuthStore((s) => s.user);
  const coinBalance = useCommerceStore((s) => s.wallet.balance);

  const resolvedDisplayName = resolveStudentDisplayName({
    personalizationDisplayName: profile.displayName,
    onboardingDisplayName: onboardingProfile.displayName,
    onboardingFullName: onboardingProfile.fullName,
    authFullName: authUser?.fullName,
    fallback: t('shell.profile.demoName'),
  });

  const completionSummary = calculateAcademicProfileCompletion(
    onboardingProfile,
    completedSteps,
  );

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
  ];

  return (
    <div className="space-y-4">
      {!hideBanner && (
        <div
          data-testid="gamification-header-banner"
          className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-r from-sky-50 via-surface to-violet-50 p-5 text-foreground shadow-card dark:border-slate-800 dark:from-sky-950 dark:via-slate-900 dark:to-teal-950 dark:text-white"
        >
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <ProfileCompletionAvatar
                config={profile.avatar}
                completionPercent={completionSummary.percent}
                size="lg"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-300">
                    <Zap className="h-3.5 w-3.5" />
                    {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel}
                  </span>
                  <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-medium text-sky-800 dark:bg-sky-400/20 dark:text-sky-200">
                    {isHi ? levelSnapshot.rank.nameHi : levelSnapshot.rank.name}
                  </span>
                  <span className="rounded-full border border-border bg-surface/80 px-2.5 py-0.5 text-xs text-foreground-soft dark:border-white/10 dark:bg-white/10 dark:text-slate-200">
                    {equippedTitleLabel}
                  </span>
                </div>
                <h1 className="mt-1.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl dark:text-white">
                  {resolvedDisplayName}
                </h1>
                <p className="text-xs text-foreground-soft sm:text-sm dark:text-slate-300">
                  {isHi
                    ? levelSnapshot.rank.taglineHi
                    : levelSnapshot.rank.tagline}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface/85 p-3.5 backdrop-blur-sm sm:min-w-[300px] dark:border-white/10 dark:bg-white/10">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  {levelSnapshot.totalXp.toLocaleString()} XP
                </span>
                <span className="text-foreground-soft dark:text-slate-300">
                  {levelSnapshot.isMaxLevel
                    ? t('gamification.hub.maxLevelReached')
                    : `${levelSnapshot.xpNeededForNextLevel} ${t('gamification.hub.xpToNextLevel')}`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 via-teal-500 to-amber-500 transition-all duration-500"
                  style={{ width: `${levelSnapshot.progressPercentage}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-foreground-soft dark:text-slate-300">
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
      )}

      <nav
        aria-label="Gamification sections"
        data-testid="gamification-subnav"
        className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-border bg-surface p-1.5 shadow-card"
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
                    : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <div className="ml-auto flex items-center gap-1.5 pl-2">
          <NavLink
            to={ROUTES.wallet}
            data-testid="gamification-nav-wallet"
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors',
                isActive
                  ? 'border-amber-500 bg-amber-500/20 text-amber-900 dark:text-amber-200'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300',
              )
            }
          >
            <ZCoinIcon size={15} />
            <span className="font-mono">{coinBalance.toLocaleString()}</span>
          </NavLink>
          <NavLink
            to={ROUTES.rewardsShop}
            data-testid="gamification-nav-rewards-shop"
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors',
                isActive
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface-elevated text-foreground-soft hover:text-foreground',
              )
            }
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            <span>{t('nav.rewardsShop')}</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
};
