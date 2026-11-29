import { RewardItemArtwork } from '@/features/gamification/components/RewardItemArtwork';
import { ActualRewardPreview } from '@/features/gamification/components/ActualRewardPreview';
import { rewardThreshold } from '@/services/gamification/questPresentation';
import { NewUnlockTag } from '@/features/gamification/components/NewUnlockTag';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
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
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import {
  VaultTreasureChest3D,
  getLocalizedRewardCopy,
} from '@/features/gamification/components/GamificationArtwork3D';
import type {
  AchievementRarity,
  EvaluatedRewardItem,
  RewardCategory,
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

  const [selectedCategory, setSelectedCategory] = useState<
    'all' | RewardCategory
  >('all');
  const [ownershipFilter, setOwnershipFilter] =
    useState<OwnershipFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewExpanded, setPreviewExpanded] = useState(true);
  const selectReward = (id: string) => { setPreviewRewardId(id); setPreviewExpanded(true); };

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
    }).sort((a,b) => rewardThreshold(a.definition) - rewardThreshold(b.definition));
  }, [rewards, selectedCategory, ownershipFilter, searchQuery, language]);

  useEffect(() => {
    if (filteredRewards.length && !filteredRewards.some(r => r.definition.id === previewRewardId)) {
      setPreviewRewardId(filteredRewards[0]!.definition.id);
    }
  }, [filteredRewards, previewRewardId]);

  return (
    <PageContainer maxWidth="wide" className="space-y-5 pb-12" data-testid="rewards-vault-page">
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

      <div className="space-y-4">
      {previewReward && (() => {
        const copy = getLocalizedRewardCopy(previewReward.definition, language);
        const progress = getRewardUnlockProgress(previewReward);
        const hi = language === 'hi';
        return <section data-testid="rewards-preview-studio" className="sticky top-14 z-20 rounded-2xl border-2 border-indigo-400/40 bg-surface p-3 shadow-lg sm:top-16 lg:top-[72px] lg:p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300"><Eye className="size-4"/> {t('gamification.rewards.livePreviewTag')}</p>
            <button type="button" aria-expanded={previewExpanded} onClick={()=>setPreviewExpanded(v=>!v)} className="rounded-lg border border-border px-2 py-1 text-xs font-bold">{previewExpanded ? (hi ? 'छोटा करें' : 'Minimize') : (hi ? 'प्रीव्यू खोलें' : 'Expand preview')}</button>
          </div>
          {previewExpanded ? <div className="mt-2 grid grid-cols-[minmax(80px,1fr)_minmax(0,2fr)] items-center gap-3 lg:grid-cols-[minmax(160px,1fr)_minmax(0,2fr)_auto] lg:gap-5">
            <div data-testid="live-reward-appearance" className="flex min-w-0 items-center justify-center rounded-xl border border-border/60 bg-gradient-to-br from-indigo-500/10 via-surface to-violet-500/10 p-2 lg:min-h-28">
              <ActualRewardPreview reward={previewReward.definition} avatar={profile.avatar} name={copy.name} large/>
            </div>
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-black uppercase tracking-wide text-foreground-soft">{getCategoryLabel(previewReward.definition.category)}</span>{previewReward.definition.unlockRule.kind === 'pro' && <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">PRO</span>}</div><h2 className="mt-1 break-words text-base font-black lg:text-xl">{copy.name}</h2><p className="hidden text-xs text-foreground-soft sm:block">{copy.description}</p><p className="mt-1 text-xs font-bold text-foreground-soft">{copy.requirementLabel}</p>{!previewReward.isUnlocked && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-indigo-500" style={{width:`${Math.max(0,Math.min(100,progress.percent))}%`}}/></div>}</div>
            <div className="col-span-2 flex items-center justify-end gap-2 lg:col-span-1">
            {previewReward.definition.category === 'showcase_slot' ? <Link to={ROUTES.gamificationBadges} className="inline-flex rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">{t('gamification.rewards.openShowcaseCta')}</Link> : previewReward.isEquipped ? <span data-testid="studio-equipped-indicator" className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="size-4"/>{t('gamification.rewards.equipped')}</span> : previewReward.isUnlocked ? <button type="button" data-testid="studio-equip-button" onClick={() => void equipReward(previewReward.definition.id)} className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-950">{t('gamification.rewards.equip')}</button> : <span className="inline-flex items-center gap-1 text-xs font-bold"><Lock className="size-3"/>{progress.currentLabel}</span>}
            </div>
          </div> : <p className="mt-1 truncate text-xs font-bold">{copy.name}</p>}
        </section>;
      })()}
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
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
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
                  onClick={() => selectReward(reward.definition.id)}
                  data-testid={`reward-card-${reward.definition.id}`}
                  className={`group relative cursor-pointer flex flex-col justify-between overflow-hidden rounded-2xl border-2 transition-all p-3 sm:p-4 ${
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

                    <div className="relative z-10 flex flex-col gap-3">
                      <button type="button" aria-label={`${t('gamification.rewards.previewAction')}: ${copy.name}`} onClick={() => selectReward(reward.definition.id)} className="flex min-h-36 w-full items-center justify-center rounded-xl border border-border/60 bg-gradient-to-br from-background via-surface to-indigo-500/5 p-3">
                        <RewardItemArtwork reward={reward.definition} name={copy.name}/>
                      </button>
                      <div className="min-w-0 flex-1">
                        {reward.definition.unlockRule.kind === 'pro' && <span className="mr-2 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">PRO</span>}
                        <NewUnlockTag itemId={`reward:${reward.definition.id}`} />
                        <h3 className="text-sm font-black text-text-primary">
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
                        <span className="font-semibold text-text-secondary">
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
                              width: `${Math.max(0, Math.min(100, progress.percent))}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Single Clear Contextual Action Footer */}
                  <div className="relative z-10 mt-3.5 pt-2.5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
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
                            selectReward(reward.definition.id);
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
      </div>
    </PageContainer>
  );
};
