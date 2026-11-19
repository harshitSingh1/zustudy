import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Flame,
  Gift,
  Layers,
  Lock,
  Palette,
  RefreshCw,
  Shield,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { ProfileCompletionAvatar } from '@/components/profile/ProfileCompletionAvatar';
import {
  AchievementBadge3D,
  getLocalizedAchievementCopy,
  getLocalizedRankCopy,
  RankEmblem3D,
} from '@/features/gamification/components/GamificationArtwork3D';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import {
  ALL_RANK_TIERS,
  getCumulativeXpForLevel,
} from '@/services/gamification/levelEngine';
import {
  calculateAcademicProfileCompletion,
  resolveStudentDisplayName,
} from '@/services/profile/profileCompletion';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { RankTierId, XpActivityCategory } from '@/types/domain';

interface CategoryVisualConfig {
  key: XpActivityCategory;
  labelKey: string;
  barClass: string;
  pillClass: string;
  dotClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const XP_CATEGORY_CONFIGS: CategoryVisualConfig[] = [
  {
    key: 'focus',
    labelKey: 'gamification.xpCategories.focus',
    barClass: 'bg-cyan-500',
    pillClass:
      'bg-cyan-500/15 text-cyan-800 border-cyan-500/30 dark:bg-cyan-400/15 dark:text-cyan-200 dark:border-cyan-400/30',
    dotClass: 'bg-cyan-500',
    icon: Timer,
  },
  {
    key: 'practice',
    labelKey: 'gamification.xpCategories.practice',
    barClass: 'bg-violet-500',
    pillClass:
      'bg-violet-500/15 text-violet-800 border-violet-500/30 dark:bg-violet-400/15 dark:text-violet-200 dark:border-violet-400/30',
    dotClass: 'bg-violet-500',
    icon: Target,
  },
  {
    key: 'revision',
    labelKey: 'gamification.xpCategories.revision',
    barClass: 'bg-emerald-500',
    pillClass:
      'bg-emerald-500/15 text-emerald-800 border-emerald-500/30 dark:bg-emerald-400/15 dark:text-emerald-200 dark:border-emerald-400/30',
    dotClass: 'bg-emerald-500',
    icon: Brain,
  },
  {
    key: 'achievements',
    labelKey: 'gamification.xpCategories.achievements',
    barClass: 'bg-amber-500',
    pillClass:
      'bg-amber-500/20 text-amber-900 border-amber-500/40 dark:bg-amber-400/20 dark:text-amber-200 dark:border-amber-400/35',
    dotClass: 'bg-amber-500',
    icon: Trophy,
  },
  {
    key: 'missions_goals',
    labelKey: 'gamification.xpCategories.missions_goals',
    barClass: 'bg-fuchsia-500',
    pillClass:
      'bg-fuchsia-500/15 text-fuchsia-800 border-fuchsia-500/30 dark:bg-fuchsia-400/15 dark:text-fuchsia-200 dark:border-fuchsia-400/30',
    dotClass: 'bg-fuchsia-500',
    icon: Award,
  },
  {
    key: 'streaks',
    labelKey: 'gamification.xpCategories.streaks',
    barClass: 'bg-orange-500',
    pillClass:
      'bg-orange-500/15 text-orange-800 border-orange-500/30 dark:bg-orange-400/15 dark:text-orange-200 dark:border-orange-400/30',
    dotClass: 'bg-orange-500',
    icon: Flame,
  },
  {
    key: 'topics',
    labelKey: 'gamification.xpCategories.topics',
    barClass: 'bg-indigo-500',
    pillClass:
      'bg-indigo-500/15 text-indigo-800 border-indigo-500/30 dark:bg-indigo-400/15 dark:text-indigo-200 dark:border-indigo-400/30',
    dotClass: 'bg-indigo-500',
    icon: Layers,
  },
  {
    key: 'manual_study',
    labelKey: 'gamification.xpCategories.manual_study',
    barClass: 'bg-teal-500',
    pillClass:
      'bg-teal-500/15 text-teal-800 border-teal-500/30 dark:bg-teal-400/15 dark:text-teal-200 dark:border-teal-400/30',
    dotClass: 'bg-teal-500',
    icon: BookOpen,
  },
];

const RARITY_BADGE_STYLES: Record<string, string> = {
  bronze:
    'bg-amber-600/15 text-amber-800 border-amber-600/30 dark:bg-amber-500/15 dark:text-amber-200',
  silver:
    'bg-slate-500/15 text-slate-700 border-slate-400/40 dark:bg-slate-400/15 dark:text-slate-200',
  gold: 'bg-yellow-500/20 text-yellow-800 border-yellow-500/40 dark:bg-yellow-400/20 dark:text-yellow-200',
  diamond:
    'bg-cyan-500/20 text-cyan-800 border-cyan-500/40 dark:bg-cyan-400/20 dark:text-cyan-200',
};

export const GamificationHubPage: React.FC = () => {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const isHi = language === 'hi';

  const status = useGamificationStore((s) => s.status);
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const ledger = useGamificationStore((s) => s.ledger);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const profile = useGamificationStore((s) => s.profile);
  const analyticsSummary = useGamificationStore((s) => s.analyticsSummary);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);

  const onboardingProfile = useOnboardingStore((s) => s.profile);
  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const authUser = useAuthStore((s) => s.user);

  const [ledgerCategoryFilter, setLedgerCategoryFilter] = useState<
    XpActivityCategory | 'all'
  >('all');
  const [showAllLedger, setShowAllLedger] = useState(false);
  const [inspectedRankId, setInspectedRankId] = useState<RankTierId | null>(
    null,
  );
  const [activeXpCategory, setActiveXpCategory] =
    useState<XpActivityCategory | null>(null);

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  const isSyncing = status === 'loading';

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

  const currentRankCopy = getLocalizedRankCopy(levelSnapshot.rank, language);

  // Closest 3 incomplete achievements
  const closestAchievements = useMemo(() => {
    return evaluatedAchievements
      .filter((a) => !a.isUnlocked)
      .sort((a, b) => {
        if (b.progressPercentage !== a.progressPercentage) {
          return b.progressPercentage - a.progressPercentage;
        }
        return a.definition.xpReward - b.definition.xpReward;
      })
      .slice(0, 3);
  }, [evaluatedAchievements]);

  // Pinned badges
  const pinnedAchievements = useMemo(() => {
    return (profile.showcaseAchievementIds ?? [])
      .map((id) =>
        evaluatedAchievements.find(
          (a) => a.definition.id === id && a.isUnlocked,
        ),
      )
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
  }, [profile.showcaseAchievementIds, evaluatedAchievements]);

  const maxShowcaseSlots = useMemo(() => {
    const hasExpandedShowcase = evaluatedRewards.some(
      (r) => r.definition.id === 'reward_showcase_slot_6' && r.isUnlocked,
    );
    return hasExpandedShowcase ? 6 : 3;
  }, [evaluatedRewards]);

  const activeCosmeticRewards = useMemo(
    () =>
      evaluatedRewards.filter(
        (r) => r.definition.category !== 'study_environment',
      ),
    [evaluatedRewards],
  );
  const unlockedCosmeticRewardsCount = useMemo(
    () => activeCosmeticRewards.filter((r) => r.isUnlocked).length,
    [activeCosmeticRewards],
  );

  const filteredLedger = useMemo(() => {
    const items =
      ledgerCategoryFilter === 'all'
        ? ledger
        : ledger.filter((tx) => tx.category === ledgerCategoryFilter);
    return items;
  }, [ledger, ledgerCategoryFilter]);

  const visibleLedger = useMemo(() => {
    return showAllLedger ? filteredLedger : filteredLedger.slice(0, 6);
  }, [filteredLedger, showAllLedger]);

  const inspectedRank = useMemo(() => {
    const targetId = inspectedRankId ?? levelSnapshot.rank.id;
    return (
      ALL_RANK_TIERS.find((r) => r.id === targetId) ?? levelSnapshot.rank
    );
  }, [inspectedRankId, levelSnapshot.rank]);

  const inspectedRankCopy = getLocalizedRankCopy(inspectedRank, language);
  const inspectedRankMinXp = getCumulativeXpForLevel(inspectedRank.minLevel);
  const inspectedRankState: 'earned' | 'current' | 'locked' =
    levelSnapshot.currentLevel > inspectedRank.maxLevel
      ? 'earned'
      : levelSnapshot.currentLevel >= inspectedRank.minLevel
        ? 'current'
        : 'locked';

  const totalXpForBreakdown = Math.max(1, analyticsSummary?.totalXp ?? 0);
  const currentLevelSpanXp = Math.max(
    1,
    levelSnapshot.nextLevelRequiredXp - levelSnapshot.currentLevelStartXp,
  );

  return (
    <PageContainer className="space-y-6 pb-10" data-testid="gamification-hub-page">
      {/* Keep all 5 core Achievements navigation tabs intact while avoiding duplicate top XP banner */}
      <div data-tour-target="gamification.nav">
        <GamificationHeaderNav hideBanner />
      </div>

      {/* 1. MAIN PROGRESSION HERO */}
      <section
        data-testid="gamification-header-banner"
        data-tour-target="gamification.xp-level"
        className="relative overflow-hidden rounded-3xl border-2 border-slate-900/15 bg-gradient-to-br from-indigo-50 via-white to-amber-50/80 p-5 shadow-[0_8px_0_rgba(15,23,42,0.08)] sm:p-6 dark:border-slate-700/80 dark:from-indigo-950/90 dark:via-slate-900 dark:to-purple-950/80"
      >
        {/* Subtle Decorative Hypercolor Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-gradient-to-br from-amber-400/25 via-fuchsia-500/15 to-cyan-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-gradient-to-tr from-sky-400/20 via-indigo-500/15 to-emerald-400/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: 3D Rank Emblem + Student Identity */}
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="relative flex items-center">
              <RankEmblem3D
                rankId={levelSnapshot.rank.id}
                size="xl"
                state="current"
                levelNumber={levelSnapshot.currentLevel}
              />
              <Link
                to={ROUTES.gamificationAvatar}
                title={t('gamification.tabs.avatar')}
                className="group -ml-5 mt-12 shrink-0 rounded-full ring-2 ring-white transition-transform hover:scale-105 dark:ring-slate-900"
              >
                <ProfileCompletionAvatar
                  config={profile.avatar}
                  completionPercent={completionSummary.percent}
                  size="md"
                />
              </Link>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900/15 bg-amber-400 px-3 py-1 text-xs font-black tracking-wide text-amber-950 uppercase shadow-[0_2px_0_rgba(15,23,42,0.2)]">
                  <Zap className="h-3.5 w-3.5 fill-amber-950" />
                  {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-extrabold text-indigo-900 dark:bg-indigo-400/20 dark:text-indigo-200">
                  <Shield className="h-3.5 w-3.5" />
                  {currentRankCopy.name}
                </span>

                <span className="inline-flex items-center gap-1 rounded-xl border border-border bg-white/80 px-2.5 py-1 text-xs font-semibold text-foreground-soft dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  {equippedTitleLabel}
                </span>
              </div>

              <div>
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl dark:text-white">
                  {resolvedDisplayName}
                </h1>
                <p className="mt-0.5 text-xs font-medium text-foreground-soft sm:text-sm dark:text-slate-300">
                  {currentRankCopy.tagline}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Single Authoritative XP Progress Bar + Quick Milestone Pills */}
          <div className="flex w-full flex-col gap-3 rounded-2xl border-2 border-slate-900/10 bg-white/90 p-4 backdrop-blur-md lg:max-w-md dark:border-slate-700/80 dark:bg-slate-800/85">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold tracking-wider text-foreground-muted uppercase">
                  {t('gamification.hub.totalXpLabel')}
                </span>
                <div
                  data-testid="gamification-total-xp"
                  className="text-2xl font-black text-amber-600 dark:text-amber-400"
                >
                  {levelSnapshot.totalXp.toLocaleString()} XP
                </div>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-800 dark:bg-sky-400/20 dark:text-sky-200">
                  {levelSnapshot.isMaxLevel
                    ? t('gamification.hub.maxLevelReached')
                    : `${levelSnapshot.xpNeededForNextLevel.toLocaleString()} ${t('gamification.hub.xpToNextLevel')}`}
                </span>
              </div>
            </div>

            {/* Single Animated RPG XP Progress Bar */}
            <div className="space-y-1">
              <div className="h-3.5 w-full overflow-hidden rounded-full border border-slate-900/15 bg-slate-200/90 p-0.5 dark:border-slate-700 dark:bg-slate-700/70">
                <div
                  data-testid="gamification-level-progress-bar"
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-amber-500 transition-all duration-700"
                  style={{
                    width: `${Math.max(4, levelSnapshot.progressPercentage)}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground-soft dark:text-slate-300">
                <span>
                  {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel} (
                  {levelSnapshot.xpIntoCurrentLevel.toLocaleString()} /{' '}
                  {currentLevelSpanXp.toLocaleString()} XP)
                </span>
                <span>{levelSnapshot.progressPercentage}%</span>
              </div>
            </div>

            {/* Compact Milestone Counters + Sync */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <Link
                to={ROUTES.gamificationAchievements}
                className="group rounded-xl border border-border bg-surface-elevated/70 px-2.5 py-2 text-center transition hover:border-amber-500/50 hover:bg-amber-500/10"
              >
                <div
                  data-testid="gamification-unlocked-achievements-count"
                  className="text-sm font-black text-foreground group-hover:text-amber-700 dark:text-white dark:group-hover:text-amber-300"
                >
                  {analyticsSummary?.unlockedAchievementsCount ?? 0}/
                  {analyticsSummary?.totalAchievementsCount ?? 45}
                </div>
                <div className="truncate text-[10px] font-semibold text-foreground-muted">
                  {t('gamification.tabs.achievements')}
                </div>
              </Link>

              <Link
                to={ROUTES.gamificationRewards}
                className="group rounded-xl border border-border bg-surface-elevated/70 px-2.5 py-2 text-center transition hover:border-violet-500/50 hover:bg-violet-500/10"
              >
                <div
                  data-testid="gamification-unlocked-rewards-count"
                  className="text-sm font-black text-foreground group-hover:text-violet-700 dark:text-white dark:group-hover:text-violet-300"
                >
                  {unlockedCosmeticRewardsCount}/
                  {activeCosmeticRewards.length || 18}
                </div>
                <div className="truncate text-[10px] font-semibold text-foreground-muted">
                  {t('gamification.tabs.rewards')}
                </div>
              </Link>

              <button
                type="button"
                onClick={() => void hydrateAndSync()}
                disabled={isSyncing}
                className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface-elevated/70 px-2.5 py-2 text-center transition hover:border-sky-500/50 hover:bg-sky-500/10 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 text-sky-600 dark:text-sky-400 ${
                    isSyncing ? 'animate-spin' : ''
                  }`}
                />
                <span className="mt-0.5 truncate text-[10px] font-semibold text-foreground-soft">
                  {t('gamification.hub.syncButton')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. RANK PROGRESSION ROADMAP (LEVELS 1–100) */}
      <section
        data-testid="rank-progression-roadmap"
        data-tour-target="gamification.roadmap"
        className="rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card dark:border-slate-800"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black tracking-tight text-foreground">
              <Compass className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              {t('gamification.hub.rankRoadmapTitle')}
            </h2>
            <p className="text-xs text-foreground-soft">
              {t('gamification.hub.rankRoadmapSubtitle')}
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
            <Trophy className="h-3.5 w-3.5" />
            {currentRankCopy.name} • {t('gamification.hub.levelLabel')}{' '}
            {levelSnapshot.currentLevel}/100
          </span>
        </div>

        {/* Horizontal Scrollable 11-Rank RPG Track */}
        <div className="relative mt-4 overflow-x-auto pb-3 pt-1">
          <div className="flex min-w-max items-stretch gap-3">
            {ALL_RANK_TIERS.map((tier, idx) => {
              const tierState: 'earned' | 'current' | 'locked' =
                levelSnapshot.currentLevel > tier.maxLevel
                  ? 'earned'
                  : levelSnapshot.currentLevel >= tier.minLevel
                    ? 'current'
                    : 'locked';
              const copy = getLocalizedRankCopy(tier, language);
              const isSelected = inspectedRank.id === tier.id;
              const minXp = getCumulativeXpForLevel(tier.minLevel);

              return (
                <React.Fragment key={tier.id}>
                  <button
                    type="button"
                    data-testid={`rank-node-${tier.id}`}
                    onClick={() => setInspectedRankId(tier.id)}
                    onMouseEnter={() => setInspectedRankId(tier.id)}
                    className={`group relative flex w-36 shrink-0 flex-col items-center rounded-2xl border-2 p-3 text-center transition-all ${
                      tierState === 'current'
                        ? 'border-amber-500 bg-gradient-to-b from-amber-500/15 via-surface to-indigo-500/10 shadow-[0_4px_0_rgba(245,158,11,0.35)]'
                        : tierState === 'earned'
                          ? 'border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500'
                          : 'border-border bg-surface-elevated/40 opacity-80 hover:opacity-100'
                    } ${
                      isSelected
                        ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900'
                        : ''
                    }`}
                  >
                    {/* Status Chip */}
                    <span
                      className={`mb-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        tierState === 'current'
                          ? 'bg-amber-500 text-amber-950'
                          : tierState === 'earned'
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-500/15 text-foreground-muted'
                      }`}
                    >
                      {tierState === 'current' ? (
                        <>
                          <Sparkles className="h-2.5 w-2.5" />
                          {t('gamification.hub.rankCurrent')}
                        </>
                      ) : tierState === 'earned' ? (
                        <>
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          {t('gamification.hub.rankEarned')}
                        </>
                      ) : (
                        <>
                          <Lock className="h-2.5 w-2.5" />
                          Lv.{tier.minLevel}+
                        </>
                      )}
                    </span>

                    <RankEmblem3D
                      rankId={tier.id}
                      size="md"
                      state={tierState}
                    />

                    <div className="mt-2 line-clamp-1 text-xs font-black text-foreground">
                      {copy.name}
                    </div>
                    <div className="text-[11px] font-semibold text-foreground-muted">
                      Lv. {tier.minLevel}–{tier.maxLevel}
                    </div>
                    <div className="mt-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      {minXp.toLocaleString()} XP
                    </div>
                  </button>

                  {idx < ALL_RANK_TIERS.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="flex items-center justify-center"
                    >
                      <div
                        className={`h-1 w-4 rounded-full ${
                          levelSnapshot.currentLevel > tier.maxLevel
                            ? 'bg-gradient-to-r from-emerald-500 to-amber-500'
                            : 'bg-border'
                        }`}
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Interactive Rank Spotlight Bar */}
        <div className="mt-2 flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/60 p-3.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <RankEmblem3D
              rankId={inspectedRank.id}
              size="sm"
              state={inspectedRankState}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black text-foreground">
                  {inspectedRankCopy.name}
                </span>
                <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                  {t('gamification.hub.rankLevelsRange', {
                    min: inspectedRank.minLevel,
                    max: inspectedRank.maxLevel,
                  })}
                </span>
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  {t('gamification.hub.rankRequiresXp', {
                    xp: inspectedRankMinXp.toLocaleString(),
                  })}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-foreground-soft">
                {inspectedRankCopy.tagline}
              </p>
            </div>
          </div>

          <div className="text-xs font-bold text-foreground-muted">
            {inspectedRankState === 'earned'
              ? `✓ ${t('gamification.hub.rankEarned')}`
              : inspectedRankState === 'current'
                ? `★ ${t('gamification.hub.rankCurrent')}`
                : `${Math.max(0, inspectedRankMinXp - levelSnapshot.totalXp).toLocaleString()} XP ${t('gamification.hub.xpToNextLevel')}`}
          </div>
        </div>
      </section>

      {/* 3. NEXT CLOSE MILESTONE + STUDENT PROGRESSION OVERVIEW */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 Cols: Next Close Milestone (Up to 3 Closest Achievements) */}
        <section
          data-testid="next-close-milestones"
          className="flex flex-col justify-between rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card lg:col-span-7 dark:border-slate-800"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
                  <Target className="h-5 w-5 text-amber-500" />
                  {t('gamification.hub.nextCloseAchievement')}
                </h2>
                <p className="text-xs text-foreground-soft">
                  {t('gamification.hub.nextUnlockablesTitle')}
                </p>
              </div>
              <Link
                to={ROUTES.gamificationAchievements}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface-elevated px-3 py-1.5 text-xs font-bold text-sky-600 transition hover:border-sky-500/40 hover:bg-sky-500/10 dark:text-sky-400"
              >
                {t('gamification.hub.viewAllAchievements')}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {closestAchievements.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center text-sm font-bold text-emerald-800 dark:text-emerald-200">
                {t('gamification.hub.allCompletedMilestones')}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {closestAchievements.map((item) => {
                  const copy = getLocalizedAchievementCopy(
                    item.definition,
                    language,
                  );
                  return (
                    <button
                      key={item.definition.id}
                      type="button"
                      data-testid={`close-milestone-${item.definition.id}`}
                      onClick={() =>
                        navigate(
                          `${ROUTES.gamificationAchievements}?highlight=${item.definition.id}`,
                        )
                      }
                      className="group flex w-full items-center gap-4 rounded-2xl border-2 border-slate-900/10 bg-surface-elevated/60 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-amber-500/50 hover:bg-surface-elevated hover:shadow-md dark:border-slate-800"
                    >
                      <AchievementBadge3D
                        category={item.definition.category}
                        rarity={item.definition.rarity}
                        iconName={item.definition.iconKey}
                        isUnlocked={false}
                        size="md"
                        className="shrink-0"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-black text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-400">
                              {copy.name}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                RARITY_BADGE_STYLES[item.definition.rarity] ??
                                RARITY_BADGE_STYLES.bronze
                              }`}
                            >
                              {t(
                                `gamification.rarity.${item.definition.rarity}`,
                              )}
                            </span>
                          </div>

                          <span className="shrink-0 rounded-lg bg-amber-500/15 px-2.5 py-0.5 text-xs font-black text-amber-700 dark:text-amber-300">
                            +{item.definition.xpReward} XP
                          </span>
                        </div>

                        <p className="mt-0.5 line-clamp-1 text-xs text-foreground-soft">
                          {copy.description}
                        </p>

                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 transition-all duration-500"
                              style={{
                                width: `${Math.max(5, item.progressPercentage)}%`,
                              }}
                            />
                          </div>
                          <span className="shrink-0 text-xs font-extrabold text-foreground">
                            {item.currentValue} / {item.definition.targetValue}{' '}
                            <span className="font-normal text-foreground-muted">
                              ({item.progressPercentage}%)
                            </span>
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right 5 Cols: Student Progression Overview (Avatar Studio + Pinned Showcase) */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Avatar Studio Card */}
          <div className="flex flex-col justify-between gap-3 rounded-3xl border-2 border-slate-900/10 bg-surface p-4 shadow-card sm:flex-row sm:items-center dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              <ProfileCompletionAvatar
                config={profile.avatar}
                completionPercent={completionSummary.percent}
                size="md"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
                  {t('gamification.tabs.avatar')}
                </div>
                <div className="truncate text-sm font-black text-foreground">
                  {resolvedDisplayName}
                </div>
                <div className="truncate text-[11px] text-foreground-muted">
                  {equippedTitleLabel}
                </div>
              </div>
            </div>
            <Link
              to={ROUTES.gamificationAvatar}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
            >
              <Palette className="h-3.5 w-3.5" />
              {t('gamification.hub.customizeAvatarCta')}
            </Link>
          </div>

          {/* Pinned Badge Showcase + Rewards Vault Summary */}
          <div className="flex flex-1 flex-col justify-between rounded-3xl border-2 border-slate-900/10 bg-surface p-4 shadow-card dark:border-slate-800">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-black text-foreground">
                  <Shield className="h-4 w-4 text-violet-500" />
                  {t('gamification.hub.featuredBadgesTitle')} (
                  {pinnedAchievements.length}/{maxShowcaseSlots})
                </h3>
                <Link
                  to={ROUTES.gamificationBadges}
                  className="text-xs font-bold text-sky-600 hover:underline dark:text-sky-400"
                >
                  {t('gamification.tabs.badges')}
                </Link>
              </div>

              {pinnedAchievements.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-border p-3 text-xs text-foreground-muted">
                  {t('gamification.hub.noPinnedBadges', {
                    max: maxShowcaseSlots,
                  })}
                </p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {pinnedAchievements.map((ach) => {
                    const copy = getLocalizedAchievementCopy(
                      ach.definition,
                      language,
                    );
                    return (
                      <Link
                        key={ach.definition.id}
                        to={`${ROUTES.gamificationAchievements}?highlight=${ach.definition.id}`}
                        className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 transition hover:bg-amber-500/20"
                      >
                        <AchievementBadge3D
                          category={ach.definition.category}
                          rarity={ach.definition.rarity}
                          iconName={ach.definition.iconKey}
                          isUnlocked={true}
                          size="sm"
                        />
                        <div className="text-left">
                          <div className="text-xs font-bold text-foreground">
                            {copy.badgeTitle}
                          </div>
                          <div className="text-[10px] text-foreground-muted">
                            {copy.name}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground-soft">
                <Gift className="h-4 w-4 text-fuchsia-500" />
                <span>
                  {unlockedCosmeticRewardsCount} /{' '}
                  {activeCosmeticRewards.length || 18}{' '}
                  {t('gamification.hub.rewardsUnlocked')}
                </span>
              </div>
              <Link
                to={ROUTES.gamificationRewards}
                className="inline-flex items-center gap-1 text-xs font-bold text-fuchsia-600 hover:underline dark:text-fuchsia-400"
              >
                {t('gamification.hub.viewAllRewards')}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 4. COMPACT XP BREAKDOWN BY STUDY ACTIVITY (STACKED BAR + ICON LEGEND) */}
      <section
        data-testid="xp-breakdown-section"
        className="rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card dark:border-slate-800"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
            <Zap className="h-5 w-5 text-amber-500" />
            {t('gamification.hub.xpByCategoryTitle')}
          </h2>
          <span className="text-xs font-bold text-foreground-soft">
            {(analyticsSummary?.totalXp ?? 0).toLocaleString()} XP Total
          </span>
        </div>

        {/* Stacked Multi-Segment XP Bar */}
        <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full border border-slate-900/15 bg-surface-elevated p-0.5 dark:border-slate-700">
          {XP_CATEGORY_CONFIGS.map((cat) => {
            const catXp = analyticsSummary?.xpByCategory?.[cat.key] ?? 0;
            const pct = Math.round((catXp / totalXpForBreakdown) * 100);
            if (catXp <= 0) return null;
            return (
              <div
                key={cat.key}
                title={`${t(cat.labelKey)}: ${catXp.toLocaleString()} XP (${pct}%)`}
                onMouseEnter={() => setActiveXpCategory(cat.key)}
                onClick={() =>
                  setActiveXpCategory(
                    activeXpCategory === cat.key ? null : cat.key,
                  )
                }
                className={`${cat.barClass} h-full cursor-pointer transition-all duration-300 first:rounded-l-full last:rounded-r-full hover:opacity-90`}
                style={{ width: `${Math.max(3, pct)}%` }}
              />
            );
          })}
        </div>

        {/* 8-Category Interactive Icon Legend Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {XP_CATEGORY_CONFIGS.map((cat) => {
            const Icon = cat.icon;
            const catXp = analyticsSummary?.xpByCategory?.[cat.key] ?? 0;
            const pct =
              (analyticsSummary?.totalXp ?? 0) > 0
                ? Math.round((catXp / totalXpForBreakdown) * 100)
                : 0;
            const isHighlighted = activeXpCategory === cat.key;

            return (
              <button
                key={cat.key}
                type="button"
                data-testid={`xp-category-card-${cat.key}`}
                onClick={() => {
                  setActiveXpCategory(isHighlighted ? null : cat.key);
                  setLedgerCategoryFilter(cat.key);
                }}
                className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 text-left transition ${
                  isHighlighted
                    ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500'
                    : 'border-border bg-surface-elevated/50 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${cat.pillClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-foreground">
                      {t(cat.labelKey)}
                    </div>
                    <div className="text-[11px] font-semibold text-foreground-muted">
                      {pct}%
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right text-xs font-black text-foreground">
                  {catXp.toLocaleString()}
                  <span className="ml-0.5 text-[10px] font-semibold text-foreground-muted">
                    XP
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-foreground-muted">
          {t('gamification.hub.xpSeparationNotice')}
        </p>
      </section>

      {/* 5. RECENT XP LEDGER (COLOR-CODED & PAGINATED) */}
      <section
        data-testid="recent-xp-ledger"
        className="rounded-3xl border-2 border-slate-900/10 bg-surface p-5 shadow-card dark:border-slate-800"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-foreground">
              <Clock className="h-5 w-5 text-sky-500" />
              {t('gamification.hub.recentXpFeed')}
            </h2>
            <p className="text-xs text-foreground-soft">
              {t('gamification.hub.recentActivitySubtitle')}
            </p>
          </div>

          <select
            aria-label="Filter XP ledger by category"
            value={ledgerCategoryFilter}
            onChange={(e) =>
              setLedgerCategoryFilter(
                e.target.value as XpActivityCategory | 'all',
              )
            }
            className="rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-bold text-foreground"
          >
            <option value="all">{t('gamification.achievements.filterAll')}</option>
            {XP_CATEGORY_CONFIGS.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {t(cat.labelKey)}
              </option>
            ))}
          </select>
        </div>

        {filteredLedger.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-foreground-soft">
            {t('gamification.hub.emptyXpFeed')}
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {visibleLedger.map((tx) => {
              const catMeta =
                XP_CATEGORY_CONFIGS.find((c) => c.key === tx.category) ??
                XP_CATEGORY_CONFIGS[0];
              const CatIcon = catMeta.icon;

              return (
                <div
                  key={tx.id}
                  data-testid="xp-ledger-item"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/60 px-3.5 py-2.5 transition hover:bg-surface-elevated"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${catMeta.pillClass}`}
                    >
                      <CatIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground sm:text-sm">
                        {isHi ? (tx.descriptionHi ?? tx.description) : tx.description}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-foreground-muted">
                        <span className="font-semibold">
                          {t(catMeta.labelKey)}
                        </span>
                        <span>•</span>
                        <span>{tx.localDateKey}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-xl border px-3 py-1 text-xs font-black ${catMeta.pillClass}`}
                  >
                    +{tx.totalXp} XP
                  </span>
                </div>
              );
            })}

            {filteredLedger.length > 6 && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  data-testid="toggle-ledger-expand"
                  onClick={() => setShowAllLedger((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-4 py-2 text-xs font-bold text-foreground transition hover:border-sky-500/40 hover:bg-sky-500/10"
                >
                  {showAllLedger ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      {t('gamification.hub.showLessLedger')}
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      {t('gamification.hub.showMoreLedger', {
                        count: filteredLedger.length - 6,
                      })}
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </PageContainer>
  );
};
