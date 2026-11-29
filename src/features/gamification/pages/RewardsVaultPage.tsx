import { NewUnlockTag } from '@/features/gamification/components/NewUnlockTag';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  Lock,
  Palette,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { PageContainer } from '@/components/layout/PageContainer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { resolveStudentDisplayName } from '@/services/profile/profileCompletion';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import {
  RewardArtwork3D,
  VaultTreasureChest3D,
  getLocalizedRewardCopy,
} from '@/features/gamification/components/GamificationArtwork3D';
import type {
  AchievementRarity,
  EvaluatedRewardItem,
  RewardCategory,
  StudentAvatarConfig,
} from '@/types/domain';

type OwnershipFilter = 'all' | 'unlocked' | 'locked' | 'equipped';

const ALL_REWARD_CATEGORIES: RewardCategory[] = [
  'profile_title',
  'avatar_frame',
  'avatar_accessory',
  'profile_theme',
  'showcase_slot',
];

const RARITY_STYLES: Record<
  AchievementRarity,
  {
    border: string;
    text: string;
    glow: string;
    bar: string;
  }
> = {
  bronze: {
    border: 'border-amber-600/40 dark:border-amber-500/40',
    text: 'text-amber-800 dark:text-amber-300',
    glow: 'from-amber-500/20 via-orange-500/10 to-transparent',
    bar: 'from-amber-500 to-orange-500',
  },
  silver: {
    border: 'border-slate-400/50 dark:border-slate-500/50',
    text: 'text-slate-700 dark:text-slate-200',
    glow: 'from-slate-400/25 via-indigo-400/10 to-transparent',
    bar: 'from-slate-500 to-indigo-500',
  },
  gold: {
    border: 'border-yellow-500/50 dark:border-yellow-400/50',
    text: 'text-yellow-800 dark:text-yellow-300',
    glow: 'from-yellow-400/30 via-amber-500/15 to-transparent',
    bar: 'from-yellow-400 via-amber-500 to-orange-500',
  },
  diamond: {
    border: 'border-cyan-500/50 dark:border-cyan-400/50',
    text: 'text-cyan-800 dark:text-cyan-200',
    glow: 'from-cyan-400/35 via-sky-500/20 to-indigo-500/10',
    bar: 'from-cyan-400 via-sky-500 to-indigo-500',
  },
};

export const RewardsVaultPage: React.FC = () => {
  const { t, language } = useTranslation();
  const allEvaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const rewards = useMemo(
    () =>
      allEvaluatedRewards.filter(
        (r) => r.definition.category !== 'study_environment',
      ),
    [allEvaluatedRewards],
  );
  const achievements = useGamificationStore((s) => s.evaluatedAchievements);
  const levelProgress = useGamificationStore((s) => s.levelSnapshot);
  const profile = useGamificationStore((s) => s.profile);
  const equipReward = useGamificationStore((s) => s.equipReward);
  const onboardingProfile = useOnboardingStore((s) => s.profile);
  const authUser = useAuthStore((s) => s.user);

  const [selectedCategory, setSelectedCategory] = useState<
    'all' | RewardCategory
  >('all');
  const [ownershipFilter, setOwnershipFilter] =
    useState<OwnershipFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [previewRewardId, setPreviewRewardId] = useState<string>(() => {
    const firstEquipped = rewards.find((r) => r.isEquipped);
    return (
      firstEquipped?.definition.id ??
      rewards[0]?.definition.id ??
      'reward_title_dedicated_aspirant'
    );
  });

  const unlockedCount = useMemo(
    () => rewards.filter((r) => r.isUnlocked).length,
    [rewards],
  );
  const equippedCount = useMemo(
    () => rewards.filter((r) => r.isEquipped).length,
    [rewards],
  );

  const previewReward = useMemo(
    () =>
      rewards.find((r) => r.definition.id === previewRewardId) ?? rewards[0],
    [rewards, previewRewardId],
  );

  const getCategoryLabel = (category: RewardCategory) => {
    switch (category) {
      case 'profile_title':
        return t('gamification.rewards.catProfileTitles');
      case 'avatar_frame':
        return t('gamification.rewards.catAvatarFrames');
      case 'avatar_accessory':
        return t('gamification.rewards.catAvatarAccessories');
      case 'profile_theme':
        return t('gamification.rewards.catProfileThemes');
      case 'showcase_slot':
      default:
        return t('gamification.rewards.catShowcaseExpansion');
    }
  };

  const getRarityLabel = (rarity: AchievementRarity) => {
    switch (rarity) {
      case 'bronze':
        return t('gamification.rarity.bronze');
      case 'silver':
        return t('gamification.rarity.silver');
      case 'gold':
        return t('gamification.rarity.gold');
      case 'diamond':
        return t('gamification.rarity.diamond');
    }
  };

  // Compute real unlock progress for locked rewards
  const getRewardUnlockProgress = (reward: EvaluatedRewardItem) => {
    if (reward.isUnlocked) {
      return { percent: 100, currentLabel: '1 / 1' };
    }
    const rule = reward.definition.unlockRule;
    if (rule.kind === 'starter') {
      return { percent: 100, currentLabel: '1 / 1' };
    }
    if (rule.kind === 'xp_threshold') {
      const currentXp = Math.min(levelProgress.totalXp, rule.requiredXp);
      const pct = Math.min(
        100,
        Math.round((currentXp / rule.requiredXp) * 100),
      );
      return {
        percent: pct,
        currentLabel: `${currentXp} / ${rule.requiredXp} XP`,
      };
    }
    if (rule.kind === 'level_threshold') {
      const currentLvl = Math.min(
        levelProgress.currentLevel,
        rule.requiredLevel,
      );
      const pct = Math.min(
        100,
        Math.round((currentLvl / rule.requiredLevel) * 100),
      );
      return {
        percent: pct,
        currentLabel: `${t('gamification.common.levelShort')} ${currentLvl} / ${rule.requiredLevel}`,
      };
    }
    if (rule.kind === 'achievement') {
      const linkedAch = achievements.find(
        (a) => a.definition.id === rule.achievementId,
      );
      if (linkedAch) {
        return {
          percent: linkedAch.progressPercentage,
          currentLabel: `${linkedAch.currentValue} / ${linkedAch.targetValue}`,
        };
      }
    }
    return {
      percent: reward.progressPercentage,
      currentLabel: `${reward.progressPercentage}%`,
    };
  };

  const filteredRewards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rewards.filter((r) => {
      if (
        selectedCategory !== 'all' &&
        r.definition.category !== selectedCategory
      ) {
        return false;
      }
      if (ownershipFilter === 'unlocked' && !r.isUnlocked) return false;
      if (ownershipFilter === 'locked' && r.isUnlocked) return false;
      if (ownershipFilter === 'equipped' && !r.isEquipped) return false;

      if (!q) return true;
      const copy = getLocalizedRewardCopy(r.definition, language);
      return (
        copy.name.toLowerCase().includes(q) ||
        copy.description.toLowerCase().includes(q) ||
        copy.requirementLabel.toLowerCase().includes(q) ||
        r.definition.rarity.toLowerCase().includes(q)
      );
    });
  }, [rewards, selectedCategory, ownershipFilter, searchQuery, language]);

  // Construct temporary avatar config when previewing frames or accessories
  const previewAvatarConfig = useMemo<StudentAvatarConfig>(() => {
    const base = { ...profile.avatar };
    if (!previewReward) return base;
    if (previewReward.definition.category === 'avatar_frame') {
      return {
        ...base,
        frameId: previewReward.definition
          .assetKey as StudentAvatarConfig['frameId'],
      };
    }
    if (previewReward.definition.category === 'avatar_accessory') {
      return {
        ...base,
        accessory: previewReward.definition
          .assetKey as StudentAvatarConfig['accessory'],
      };
    }
    return base;
  }, [profile.avatar, previewReward]);

  const resolvedDisplayName = resolveStudentDisplayName({
    personalizationDisplayName: profile.displayName,
    onboardingDisplayName: onboardingProfile.displayName,
    onboardingFullName: onboardingProfile.fullName,
    authFullName: authUser?.fullName,
    fallback: t('gamification.profile.defaultScholarName'),
  });

  return (
    <PageContainer className="space-y-6 pb-12" data-testid="rewards-vault-page">
      <GamificationHeaderNav hideBanner />

      {/* 1. REWARDS VAULT HERO - 3D Treasure Chest + Earned-Only Promise */}
      <section
        data-testid="rewards-vault-hero"
        className="relative overflow-hidden rounded-3xl border-2 border-slate-900/15 dark:border-white/15 bg-gradient-to-br from-violet-50 via-fuchsia-50/70 to-amber-50/80 dark:from-slate-900 dark:via-violet-950/60 dark:to-slate-900 p-5 sm:p-7 shadow-[0_14px_36px_rgba(15,23,42,0.08)]"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-fuchsia-400/20 dark:bg-fuchsia-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-amber-400/20 dark:bg-amber-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <VaultTreasureChest3D className="shrink-0" />
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-violet-700 dark:text-violet-300">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>{t('gamification.rewards.earnedOnlyBadge')}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary">
                {t('gamification.rewards.title')}
              </h1>
              <p className="text-sm font-semibold text-text-primary/90">
                {t('gamification.rewards.subtitle')}
              </p>
              <p className="text-xs text-text-secondary max-w-2xl leading-relaxed">
                {t('gamification.rewards.earnedOnlyPromise')}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <Link
                  to={ROUTES.rewardsShop}
                  data-testid="vault-to-rewards-shop-link"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-500/25 dark:text-amber-200 transition-colors"
                >
                  <ZCoinIcon size={15} />
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{t('commerce.wallet.openShopCta')}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Concise Vault Inventory Counters */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-2xl border border-slate-900/10 dark:border-white/10 bg-white/90 dark:bg-slate-950/80 px-3.5 py-2.5 text-center shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                {t('gamification.rewards.totalRewardsStat')}
              </div>
              <div
                data-testid="vault-total-count"
                className="text-lg sm:text-xl font-black text-text-primary mt-0.5"
              >
                {rewards.length}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/15 px-3.5 py-2.5 text-center shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {t('gamification.rewards.unlockedStat')}
              </div>
              <div
                data-testid="vault-unlocked-count"
                className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5"
              >
                {unlockedCount} / {rewards.length}
              </div>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/15 px-3.5 py-2.5 text-center shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                {t('gamification.rewards.equippedStat')}
              </div>
              <div
                data-testid="vault-equipped-count"
                className="text-lg sm:text-xl font-black text-amber-800 dark:text-amber-300 mt-0.5"
              >
                {equippedCount}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE COSMETIC PREVIEW STUDIO */}
      {previewReward && (
        <section
          data-testid="rewards-preview-studio"
          className="rounded-3xl border-2 border-slate-900/15 dark:border-white/15 bg-surface p-5 sm:p-6 shadow-sm"
        >
          {(() => {
            const copy = getLocalizedRewardCopy(
              previewReward.definition,
              language,
            );
            const style = RARITY_STYLES[previewReward.definition.rarity];
            const progress = getRewardUnlockProgress(previewReward);
            const isPassiveShowcase =
              previewReward.definition.category === 'showcase_slot';

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Left: Live Contextual Preview Stage */}
                <div className="lg:col-span-5">
                  <div className="relative overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 bg-gradient-to-br from-slate-100 via-indigo-50/60 to-amber-50/50 dark:from-slate-950 dark:via-indigo-950/50 dark:to-slate-900 p-5 min-h-[210px] flex flex-col items-center justify-center text-center">
                    <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-lg bg-white/85 dark:bg-slate-900/85 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300 border border-border">
                      <Eye className="h-3 w-3" />
                      <span>{t('gamification.rewards.livePreviewTag')}</span>
                    </div>

                    {/* Category-specific interactive preview */}
                    {(previewReward.definition.category === 'avatar_frame' ||
                      previewReward.definition.category ===
                        'avatar_accessory') && (
                      <div
                        data-testid="preview-stage-avatar"
                        className="flex flex-col items-center gap-2.5 pt-4"
                      >
                        <StudentAvatarRenderer
                          config={previewAvatarConfig}
                          size="xl"
                        />
                        <span className="text-xs font-black text-text-primary">
                          {resolvedDisplayName}
                        </span>
                      </div>
                    )}

                    {previewReward.definition.category === 'profile_title' && (
                      <div
                        data-testid="preview-stage-title"
                        className="w-full max-w-xs rounded-2xl border-2 border-amber-500/40 bg-white/95 dark:bg-slate-900/95 p-4 shadow-md flex items-center gap-3.5 text-left mt-3"
                      >
                        <StudentAvatarRenderer
                          config={profile.avatar}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-black text-text-primary truncate">
                            {resolvedDisplayName}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 px-2.5 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span className="truncate">{copy.name}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {previewReward.definition.category === 'profile_theme' && (
                      <div
                        data-testid="preview-stage-theme"
                        className={`w-full rounded-2xl border-2 p-4 mt-4 text-left shadow-md ${
                          previewReward.definition.assetKey ===
                          'theme_grandmaster_gold'
                            ? 'border-amber-500/50 bg-gradient-to-r from-amber-100 via-yellow-100 to-orange-100 dark:from-amber-950/90 dark:via-yellow-900/60 dark:to-slate-900'
                            : previewReward.definition.assetKey ===
                                'theme_aurora_horizon'
                              ? 'border-cyan-500/50 bg-gradient-to-r from-emerald-100 via-cyan-100 to-indigo-100 dark:from-emerald-950/80 dark:via-cyan-950/70 dark:to-indigo-950/80'
                              : 'border-indigo-500/40 bg-gradient-to-r from-indigo-100 via-blue-50 to-slate-100 dark:from-indigo-950/80 dark:via-slate-900 dark:to-slate-950'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <StudentAvatarRenderer
                            config={profile.avatar}
                            size="md"
                          />
                          <div>
                            <div className="text-sm font-black text-text-primary">
                              {resolvedDisplayName}
                            </div>
                            <div className="text-xs font-bold text-text-secondary">
                              {copy.name}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {previewReward.definition.category === 'showcase_slot' && (
                      <div
                        data-testid="preview-stage-showcase"
                        className="w-full space-y-2.5 pt-4 text-center"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <div className="rounded-xl border border-border bg-white/90 dark:bg-slate-900 px-3 py-2 text-xs font-black text-text-secondary">
                            3 {t('gamification.badges.slotsUsed')}
                          </div>
                          <span className="text-sm font-black text-amber-500">
                            →
                          </span>
                          <div className="rounded-xl border-2 border-amber-500 bg-amber-500/15 px-3 py-2 text-xs font-black text-amber-800 dark:text-amber-300">
                            6 {t('gamification.badges.slotsUsed')}
                          </div>
                        </div>
                        <p className="text-[11px] font-semibold text-text-secondary max-w-xs mx-auto">
                          {t('gamification.rewards.showcaseExpansionExplain')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Selected Reward Details & Single Equip Action */}
                <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <RewardArtwork3D
                        reward={previewReward.definition}
                        isUnlocked={previewReward.isUnlocked}
                        size="lg"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-xs font-black uppercase tracking-wider ${style.text}`}
                          >
                            {getRarityLabel(previewReward.definition.rarity)}
                          </span>
                          <span className="text-text-secondary">•</span>
                          <span className="text-xs font-bold text-text-secondary">
                            {getCategoryLabel(
                              previewReward.definition.category,
                            )}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black text-text-primary mt-0.5">
                          {copy.name}
                        </h2>
                        <p className="text-xs sm:text-sm text-text-secondary mt-1">
                          {copy.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Requirement + Progress Bar */}
                  <div className="rounded-2xl border border-border bg-background/70 p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-text-secondary">
                        {t('gamification.rewards.requirementLabel')}{' '}
                        <strong className="text-text-primary">
                          {copy.requirementLabel}
                        </strong>
                      </span>
                      <span
                        className={
                          previewReward.isUnlocked
                            ? 'text-emerald-600 dark:text-emerald-400 font-black'
                            : style.text
                        }
                      >
                        {previewReward.isUnlocked
                          ? t('gamification.hub.unlockedLabel')
                          : `${progress.currentLabel} (${progress.percent}%)`}
                      </span>
                    </div>
                    {!previewReward.isUnlocked && (
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                          style={{ width: `${Math.max(4, progress.percent)}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Studio Action Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs font-semibold text-text-secondary">
                      {t('gamification.rewards.previewStudioSubtitle')}
                    </div>

                    <div className="flex items-center gap-2.5">
                      {isPassiveShowcase ? (
                        <Link
                          to={ROUTES.gamificationBadges}
                          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900/20 dark:border-amber-300 bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow-[3px_3px_0px_rgba(15,23,42,1)]"
                        >
                          <span>
                            {t('gamification.rewards.openShowcaseCta')}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      ) : previewReward.isUnlocked ? (
                        previewReward.isEquipped ? (
                          <div
                            data-testid="studio-equipped-indicator"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-black text-emerald-700 dark:text-emerald-300"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{t('gamification.rewards.equipped')}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              equipReward(previewReward.definition.id)
                            }
                            data-testid="studio-equip-button"
                            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900/20 dark:border-amber-300 bg-amber-400 hover:bg-amber-300 px-5 py-2 text-xs font-black text-slate-950 shadow-[3px_3px_0px_rgba(15,23,42,1)] transition-all"
                          >
                            <Check className="h-4 w-4" />
                            <span>{t('gamification.rewards.equip')}</span>
                          </button>
                        )
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-text-secondary">
                          <Lock className="h-3.5 w-3.5" />
                          <span>{t('gamification.rewards.locked')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* 3. CATEGORY TABS & OWNERSHIP FILTERS (All 6 Reward Categories Preserved) */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
          data-testid="reward-category-tabs"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            data-testid="reward-cat-all"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black whitespace-nowrap transition-all ${
              selectedCategory === 'all'
                ? 'bg-amber-400 text-slate-950 dark:bg-amber-400 dark:text-slate-950 shadow-sm border border-slate-900/20'
                : 'bg-background/70 text-text-secondary hover:text-text-primary border border-border'
            }`}
          >
            <span>{t('gamification.rewards.catAll')}</span>
            <span className="opacity-75"> ({rewards.length})</span>
          </button>

          {ALL_REWARD_CATEGORIES.map((catId) => {
            const active = selectedCategory === catId;
            const count = rewards.filter(
              (r) => r.definition.category === catId,
            ).length;
            return (
              <button
                key={catId}
                type="button"
                onClick={() => setSelectedCategory(catId)}
                data-testid={`reward-cat-${catId}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black whitespace-nowrap transition-all ${
                  active
                    ? 'bg-amber-400 text-slate-950 dark:bg-amber-400 dark:text-slate-950 shadow-sm border border-slate-900/20'
                    : 'bg-background/70 text-text-secondary hover:text-text-primary border border-border'
                }`}
              >
                <span>{getCategoryLabel(catId)}</span>
                <span className="opacity-75"> ({count})</span>
              </button>
            );
          })}
        </div>

        {/* Ownership Filter + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: t('gamification.rewards.ownershipAll') },
                {
                  id: 'unlocked',
                  label: t('gamification.rewards.ownershipUnlocked'),
                },
                {
                  id: 'locked',
                  label: t('gamification.rewards.ownershipLocked'),
                },
                {
                  id: 'equipped',
                  label: t('gamification.rewards.ownershipEquipped'),
                },
              ] as { id: OwnershipFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOwnershipFilter(tab.id)}
                data-testid={`reward-ownership-${tab.id}`}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  ownershipFilter === tab.id
                    ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 font-black'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('gamification.rewards.searchPlaceholder')}
              data-testid="rewards-search-input"
              className="w-full rounded-xl border border-border bg-background pl-9 pr-8 py-1.5 text-xs font-semibold text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. 22 COLLECTIBLE REWARD CARDS GRID */}
      <section data-testid="rewards-catalogue-grid">
        {filteredRewards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-10 text-center">
            <Palette className="mx-auto h-8 w-8 text-text-secondary opacity-50 mb-2" />
            <p className="text-sm font-bold text-text-primary">
              {t('gamification.achievements.emptyFilterTitle')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredRewards.map((reward) => {
              const copy = getLocalizedRewardCopy(reward.definition, language);
              const style = RARITY_STYLES[reward.definition.rarity];
              const progress = getRewardUnlockProgress(reward);
              const isSelected =
                previewReward?.definition.id === reward.definition.id;
              const isPassiveShowcase =
                reward.definition.category === 'showcase_slot';

              return (
                <motion.div
                  key={reward.definition.id}
                  whileHover={{ y: -3 }}
                  onClick={() => setPreviewRewardId(reward.definition.id)}
                  data-testid={`reward-card-${reward.definition.id}`}
                  className={`group relative cursor-pointer flex flex-col justify-between overflow-hidden rounded-2xl border-2 transition-all p-4 ${
                    isSelected
                      ? 'border-indigo-500 dark:border-indigo-400 bg-surface shadow-[0_0_24px_rgba(99,102,241,0.18)]'
                      : reward.isEquipped
                        ? 'border-emerald-500/60 dark:border-emerald-400/60 bg-surface'
                        : `${style.border} bg-surface/95`
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${style.glow}`}
                  />

                  <div>
                    <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider ${style.text}`}
                      >
                        {getRarityLabel(reward.definition.rarity)} •{' '}
                        {getCategoryLabel(reward.definition.category)}
                      </span>
                      {reward.isUnlocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-text-secondary">
                          <Lock className="h-3 w-3" />
                        </span>
                      )}
                    </div>

                    <div className="relative z-10 flex items-center gap-3.5">
                      <RewardArtwork3D
                        reward={reward.definition}
                        isUnlocked={reward.isUnlocked}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <NewUnlockTag itemId={`reward:${reward.definition.id}`} />
                        <h3 className="text-sm font-black text-text-primary line-clamp-1">
                          {copy.name}
                        </h3>
                        <p className="text-xs text-text-secondary line-clamp-2 mt-0.5 leading-snug">
                          {copy.description}
                        </p>
                      </div>
                    </div>

                    {/* Unlock Requirement & Progress */}
                    <div className="relative z-10 mt-3 pt-2.5 border-t border-border/60 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-text-secondary truncate">
                          {copy.requirementLabel}
                        </span>
                        {!reward.isUnlocked && (
                          <span className={`font-black shrink-0 ${style.text}`}>
                            {progress.percent}%
                          </span>
                        )}
                      </div>

                      {!reward.isUnlocked && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                            style={{
                              width: `${Math.max(4, progress.percent)}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Single Clear Contextual Action Footer */}
                  <div className="relative z-10 mt-3.5 pt-2.5 border-t border-border/60 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      <Eye className="h-3 w-3" />
                      <span>{t('gamification.rewards.previewAction')}</span>
                    </span>

                    {isPassiveShowcase ? (
                      <span
                        data-testid={`reward-passive-status-${reward.definition.id}`}
                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-black ${
                          reward.isUnlocked
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                            : 'bg-background text-text-secondary border border-border'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>
                          {reward.isUnlocked
                            ? t('gamification.rewards.passiveEntitlementActive')
                            : t('gamification.rewards.passiveEntitlementLocked')}
                        </span>
                      </span>
                    ) : reward.isUnlocked ? (
                      reward.isEquipped ? (
                        <span
                          data-testid={`reward-equipped-state-${reward.definition.id}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-black text-emerald-700 dark:text-emerald-300"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>{t('gamification.rewards.equipped')}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewRewardId(reward.definition.id);
                            equipReward(reward.definition.id);
                          }}
                          data-testid={`reward-equip-btn-${reward.definition.id}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1 text-xs font-black text-amber-800 dark:text-amber-200 transition-colors"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{t('gamification.rewards.equip')}</span>
                        </button>
                      )
                    ) : (
                      <span
                        data-testid={`reward-locked-state-${reward.definition.id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-text-secondary"
                      >
                        <Lock className="h-3 w-3" />
                        <span>{progress.currentLabel}</span>
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </PageContainer>
  );
};
