import { NewUnlockTag } from '@/features/gamification/components/NewUnlockTag';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Lock,
  Pin,
  PinOff,
  Search,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useGamificationStore } from '@/store/useGamificationStore';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import {
  AchievementBadge3D,
  getLocalizedAchievementCopy,
} from '@/features/gamification/components/GamificationArtwork3D';
import type {
  AchievementCategory,
  AchievementRarity,
  EvaluatedAchievementItem,
} from '@/types/domain';

type RarityFilter = 'all' | AchievementRarity;

const RARITY_STYLES: Record<
  AchievementRarity,
  {
    border: string;
    bg: string;
    text: string;
    glow: string;
    pedestalTop: string;
    pedestalBase: string;
    bar: string;
  }
> = {
  bronze: {
    border: 'border-amber-600/40 dark:border-amber-500/40',
    bg: 'bg-amber-500/10 dark:bg-amber-500/15',
    text: 'text-amber-800 dark:text-amber-300',
    glow: 'from-amber-500/20 via-orange-500/10 to-transparent',
    pedestalTop:
      'from-amber-300/60 via-orange-400/50 to-amber-600/60 dark:from-amber-500/40 dark:via-orange-600/40 dark:to-amber-800/50',
    pedestalBase:
      'from-amber-200 to-amber-300 dark:from-amber-900/80 dark:to-slate-900',
    bar: 'from-amber-500 to-orange-500',
  },
  silver: {
    border: 'border-slate-400/50 dark:border-slate-500/50',
    bg: 'bg-slate-500/10 dark:bg-slate-400/15',
    text: 'text-slate-700 dark:text-slate-200',
    glow: 'from-slate-400/25 via-indigo-400/10 to-transparent',
    pedestalTop:
      'from-slate-200 via-slate-300 to-slate-400 dark:from-slate-600/60 dark:via-slate-700/60 dark:to-slate-800/70',
    pedestalBase:
      'from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900',
    bar: 'from-slate-500 to-indigo-500',
  },
  gold: {
    border: 'border-yellow-500/50 dark:border-yellow-400/50',
    bg: 'bg-yellow-500/15 dark:bg-yellow-500/20',
    text: 'text-yellow-800 dark:text-yellow-300',
    glow: 'from-yellow-400/30 via-amber-500/15 to-transparent',
    pedestalTop:
      'from-yellow-300/70 via-amber-400/60 to-orange-500/60 dark:from-yellow-500/45 dark:via-amber-500/40 dark:to-orange-600/45',
    pedestalBase:
      'from-yellow-200 to-amber-300 dark:from-amber-900/80 dark:to-slate-900',
    bar: 'from-yellow-400 via-amber-500 to-orange-500',
  },
  diamond: {
    border: 'border-cyan-500/50 dark:border-cyan-400/50',
    bg: 'bg-cyan-500/15 dark:bg-cyan-500/20',
    text: 'text-cyan-800 dark:text-cyan-200',
    glow: 'from-cyan-400/35 via-sky-500/20 to-indigo-500/10',
    pedestalTop:
      'from-cyan-300/70 via-sky-400/60 to-indigo-500/60 dark:from-cyan-500/45 dark:via-sky-500/40 dark:to-indigo-600/50',
    pedestalBase:
      'from-cyan-200 to-sky-300 dark:from-cyan-950/90 dark:to-slate-900',
    bar: 'from-cyan-400 via-sky-500 to-indigo-500',
  },
};

export const BadgesShowcasePage: React.FC = () => {
  const { t, language } = useTranslation();
  const achievements = useGamificationStore((s) => s.evaluatedAchievements);
  const rewards = useGamificationStore((s) => s.evaluatedRewards);
  const profile = useGamificationStore((s) => s.profile);
  const toggleShowcaseAchievement = useGamificationStore(
    (s) => s.toggleShowcaseAchievement,
  );

  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const hasExpandedShowcase = useMemo(
    () =>
      rewards.some(
        (r) => r.definition.id === 'reward_showcase_slot_6' && r.isUnlocked,
      ),
    [rewards],
  );

  const maxSlots = hasExpandedShowcase ? 6 : 3;

  const unlockedBadges = useMemo(
    () => achievements.filter((a) => a.isUnlocked),
    [achievements],
  );
  const lockedBadges = useMemo(
    () => achievements.filter((a) => !a.isUnlocked),
    [achievements],
  );

  const pinnedBadges = useMemo(() => {
    return profile.showcaseAchievementIds
      .slice(0, maxSlots)
      .map((id) =>
        achievements.find((a) => a.definition.id === id && a.isUnlocked),
      )
      .filter((a): a is EvaluatedAchievementItem => Boolean(a));
  }, [profile.showcaseAchievementIds, achievements, maxSlots]);

  const filterList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (list: EvaluatedAchievementItem[]) =>
      list.filter((item) => {
        if (rarityFilter !== 'all' && item.definition.rarity !== rarityFilter) {
          return false;
        }
        if (!q) return true;
        const copy = getLocalizedAchievementCopy(item.definition, language);
        return (
          copy.name.toLowerCase().includes(q) ||
          copy.badgeTitle.toLowerCase().includes(q) ||
          copy.description.toLowerCase().includes(q) ||
          item.definition.rarity.toLowerCase().includes(q)
        );
      });
  }, [rarityFilter, searchQuery, language]);

  const filteredUnlocked = useMemo(
    () => filterList(unlockedBadges),
    [filterList, unlockedBadges],
  );
  const filteredLocked = useMemo(
    () => filterList(lockedBadges),
    [filterList, lockedBadges],
  );

  const selectedBadge = useMemo(
    () =>
      selectedBadgeId
        ? (achievements.find((a) => a.definition.id === selectedBadgeId) ?? null)
        : null,
    [selectedBadgeId, achievements],
  );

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

  const getCategoryLabel = (category: AchievementCategory) => {
    switch (category) {
      case 'getting_started':
        return t('gamification.categories.getting_started');
      case 'study_consistency':
        return t('gamification.categories.study_consistency');
      case 'focus_mastery':
        return t('gamification.categories.focus_mastery');
      case 'practice_excellence':
        return t('gamification.categories.practice_excellence');
      case 'revision_mastery':
        return t('gamification.categories.revision_mastery');
      case 'subject_explorer':
        return t('gamification.categories.subject_explorer');
      case 'goal_crusher':
        return t('gamification.categories.goal_crusher');
      case 'streak_legends':
        return t('gamification.categories.streak_legends');
      case 'productivity_milestones':
        return t('gamification.categories.productivity_milestones');
      case 'special_milestones':
        return t('gamification.categories.special_milestones');
    }
  };

  const handleTogglePin = async (
    achievementId: string,
    e?: React.MouseEvent,
  ) => {
    if (e) {
      e.stopPropagation();
    }
    const isCurrentlyPinned =
      profile.showcaseAchievementIds.includes(achievementId);
    if (!isCurrentlyPinned && pinnedBadges.length >= maxSlots) {
      setToastMessage(
        t('gamification.badges.slotsFullNotice', { max: maxSlots }),
      );
      window.setTimeout(() => setToastMessage(null), 3200);
      return;
    }
    await toggleShowcaseAchievement(achievementId);
    setToastMessage(
      isCurrentlyPinned
        ? t('gamification.badges.unpinnedNotice')
        : t('gamification.badges.pinnedCelebration'),
    );
    window.setTimeout(() => setToastMessage(null), 2400);
  };

  const isShowcaseFull = pinnedBadges.length >= maxSlots;

  return (
    <PageContainer className="space-y-6 pb-12" data-testid="badges-showcase-page">
      <GamificationHeaderNav hideBanner />

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            className="fixed top-20 right-6 z-50 flex items-center gap-2.5 rounded-2xl border-2 border-slate-900/20 dark:border-white/20 bg-amber-400 dark:bg-amber-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-[4px_4px_0px_rgba(15,23,42,1)]"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. SHOWCASE HERO - 3D Collectible Pedestal Display */}
      <section
        data-testid="badges-showcase-hero"
        className="relative overflow-hidden rounded-3xl border-2 border-slate-900/15 dark:border-white/15 bg-gradient-to-br from-amber-50 via-orange-50/70 to-indigo-50/80 dark:from-slate-900 dark:via-indigo-950/60 dark:to-slate-900 p-5 sm:p-7 shadow-[0_14px_36px_rgba(15,23,42,0.08)]"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-400/20 dark:bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-slate-900/10 dark:border-white/10">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-700 dark:text-amber-300">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>{t('gamification.badges.showcaseTitle')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary">
              {t('gamification.badges.showcaseHeroTitle')}
            </h1>
            <p className="text-sm text-text-secondary max-w-xl">
              {t('gamification.badges.showcaseHeroSubtitle')}
            </p>
          </div>

          {/* Showcase Capacity & Unlock Status */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              data-testid="showcase-capacity-counter"
              className="flex items-center gap-3 rounded-2xl border-2 border-slate-900/15 dark:border-white/15 bg-white/90 dark:bg-slate-950/80 px-4 py-2.5 shadow-sm"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-black text-sm shadow-sm">
                <Pin className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                  {t('gamification.badges.slotsUsed')}
                </div>
                <div className="text-base font-black text-text-primary">
                  {t('gamification.badges.slotsDisplayed', {
                    count: pinnedBadges.length,
                    used: pinnedBadges.length,
                    max: maxSlots,
                  })}
                </div>
              </div>
            </div>

            {hasExpandedShowcase ? (
              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/15 px-3.5 py-2 text-xs font-black text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{t('gamification.badges.expansionUnlockedBadge')}</span>
              </div>
            ) : (
              <Link
                to={ROUTES.gamificationRewards}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 dark:bg-indigo-500/15 hover:bg-indigo-500/20 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{t('gamification.badges.expansionLockedHint')}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Full Showcase Notice when all slots are occupied */}
        {isShowcaseFull && (
          <div
            data-testid="showcase-full-notice"
            className="relative z-10 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/15 dark:bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-900 dark:text-amber-200"
          >
            <div className="flex items-center gap-2">
              <Pin className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {t('gamification.badges.slotsFullNotice', { max: maxSlots })}
              </span>
            </div>
          </div>
        )}

        {/* 3D Collectible Pedestal Grid */}
        <div
          data-testid="showcase-pedestals-grid"
          className={`relative z-10 mt-6 grid grid-cols-1 sm:grid-cols-3 ${
            maxSlots > 3 ? 'lg:grid-cols-6' : 'lg:grid-cols-3'
          } gap-4`}
        >
          {Array.from({ length: maxSlots }).map((_, index) => {
            const pinned = pinnedBadges[index];

            if (!pinned) {
              return (
                <div
                  key={`empty-pedestal-${index}`}
                  data-testid={`showcase-slot-empty-${index}`}
                  className="group relative flex flex-col items-center justify-between rounded-2xl border-2 border-dashed border-slate-400/40 dark:border-slate-600/50 bg-white/50 dark:bg-slate-950/40 p-4 min-h-[210px] text-center transition-all hover:border-amber-500/50"
                >
                  <div className="text-[10px] font-black uppercase tracking-widest text-text-secondary/70">
                    #{index + 1}
                  </div>
                  <div className="my-2 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/60 text-slate-400 dark:text-slate-500">
                    <Award className="h-7 w-7 opacity-60" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-text-primary">
                      {t('gamification.badges.emptyPedestalLabel', {
                        slot: index + 1,
                      })}
                    </p>
                    <p className="text-[11px] text-text-secondary leading-snug">
                      {t('gamification.badges.emptyPedestalSub')}
                    </p>
                  </div>
                  {/* 3D Pedestal Base */}
                  <div className="mt-3 w-full">
                    <div className="mx-auto h-2.5 w-4/5 rounded-t-lg bg-slate-200 dark:bg-slate-800 border-t border-x border-slate-300 dark:border-slate-700" />
                    <div className="mx-auto h-3 w-full rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-400/70 dark:from-slate-800 dark:to-slate-950 shadow-inner" />
                  </div>
                </div>
              );
            }

            const copy = getLocalizedAchievementCopy(
              pinned.definition,
              language,
            );
            const style = RARITY_STYLES[pinned.definition.rarity];

            return (
              <motion.div
                key={pinned.definition.id}
                layout
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -4 }}
                onClick={() => setSelectedBadgeId(pinned.definition.id)}
                data-testid={`showcase-slot-filled-${pinned.definition.id}`}
                className={`group relative cursor-pointer flex flex-col items-center justify-between overflow-hidden rounded-2xl border-2 ${style.border} bg-white/95 dark:bg-slate-900/95 p-4 min-h-[210px] text-center shadow-[0_10px_25px_rgba(15,23,42,0.08)] transition-all`}
              >
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${style.glow}`}
                />

                <div className="relative z-10 flex w-full items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider ${style.text}`}
                  >
                    {getRarityLabel(pinned.definition.rarity)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleTogglePin(pinned.definition.id, e)}
                    aria-label={t('gamification.badges.unpinAction')}
                    title={t('gamification.badges.unpinAction')}
                    data-testid={`showcase-unpin-${pinned.definition.id}`}
                    className="inline-flex items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 p-1.5 text-rose-600 dark:text-rose-300 transition-colors"
                  >
                    <PinOff className="h-3.5 w-3.5" />
                  </button>
                </div>

                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{
                    duration: 3.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="relative z-10 my-2"
                >
                  <AchievementBadge3D
                    category={pinned.definition.category}
                    rarity={pinned.definition.rarity}
                    iconName={pinned.definition.iconKey}
                    isUnlocked={true}
                    size="md"
                  />
                </motion.div>

                <div className="relative z-10 space-y-0.5">
                  <h3 className="text-sm font-black text-text-primary line-clamp-1">
                    {copy.badgeTitle}
                  </h3>
                  <p className="text-[11px] font-semibold text-text-secondary line-clamp-1">
                    {copy.name}
                  </p>
                </div>

                {/* 3D Trophy Pedestal Plinth */}
                <div className="relative z-10 mt-3 w-full">
                  <div
                    className={`mx-auto h-2.5 w-4/5 rounded-t-lg bg-gradient-to-r ${style.pedestalTop} border-t border-x border-white/40 dark:border-white/15`}
                  />
                  <div
                    className={`mx-auto h-3.5 w-full rounded-b-xl bg-gradient-to-b ${style.pedestalBase} border border-slate-900/10 dark:border-white/10 shadow-sm`}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 2. FILTER & SEARCH CONTROLS */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            ['all', 'bronze', 'silver', 'gold', 'diamond'] as RarityFilter[]
          ).map((rarity) => {
            const active = rarityFilter === rarity;
            const count =
              rarity === 'all'
                ? achievements.length
                : achievements.filter((a) => a.definition.rarity === rarity)
                    .length;

            return (
              <button
                key={rarity}
                type="button"
                onClick={() => setRarityFilter(rarity)}
                data-testid={`badge-rarity-filter-${rarity}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition-all ${
                  active
                    ? 'bg-amber-400 text-slate-950 dark:bg-amber-400 dark:text-slate-950 shadow-sm border border-slate-900/20'
                    : 'bg-background/70 text-text-secondary hover:text-text-primary border border-border'
                }`}
              >
                <span>
                  {rarity === 'all'
                    ? t('gamification.badges.filterAll')
                    : getRarityLabel(rarity)}
                </span>
                <span className="opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('gamification.badges.searchPlaceholder')}
            data-testid="badges-search-input"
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
      </section>

      {/* 3. EARNED BADGES GALLERY */}
      <section className="space-y-4" data-testid="earned-badges-gallery">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-text-primary flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              <span>{t('gamification.badges.unlockedGallery')}</span>
              <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                ({filteredUnlocked.length})
              </span>
            </h2>
            <p className="text-xs text-text-secondary">
              {t('gamification.badges.unlockedGallerySubtitle')}
            </p>
          </div>
        </div>

        {filteredUnlocked.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center">
            <Award className="mx-auto h-8 w-8 text-text-secondary opacity-50 mb-2" />
            <p className="text-sm font-bold text-text-primary">
              {t('gamification.badges.noUnlockedMatch')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredUnlocked.map((item) => {
              const copy = getLocalizedAchievementCopy(
                item.definition,
                language,
              );
              const style = RARITY_STYLES[item.definition.rarity];
              const isPinned = profile.showcaseAchievementIds.includes(
                item.definition.id,
              );

              return (
                <motion.div
                  key={item.definition.id}
                  whileHover={{ y: -3 }}
                  onClick={() => setSelectedBadgeId(item.definition.id)}
                  data-testid={`earned-badge-card-${item.definition.id}`}
                  className={`group relative cursor-pointer flex flex-col justify-between overflow-hidden rounded-2xl border-2 ${
                    isPinned
                      ? 'border-amber-500 dark:border-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.18)]'
                      : style.border
                  } bg-surface p-4 transition-all hover:shadow-md`}
                >
                  <div
                    className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${style.glow}`}
                  />

                  <div>
                    <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider ${style.text}`}
                      >
                        {getRarityLabel(item.definition.rarity)} •{' '}
                        {getCategoryLabel(item.definition.category)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>+{item.definition.xpReward} XP</span>
                      </span>
                    </div>

                    <div className="relative z-10 flex items-center gap-3.5">
                      <AchievementBadge3D
                        category={item.definition.category}
                        rarity={item.definition.rarity}
                        iconName={item.definition.iconKey}
                        isUnlocked={true}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          {t('gamification.badges.badgeTitleLabel')}
                        </div>
                        {item.isUnlocked && <NewUnlockTag itemId={`badge:${item.definition.id}`} />}
                        <h3 className="text-sm font-black text-text-primary truncate">
                          {copy.badgeTitle}
                        </h3>
                        <p className="text-xs font-semibold text-text-secondary truncate mt-0.5">
                          {copy.name}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Single Contextual Action Button */}
                  <div className="relative z-10 mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-text-secondary truncate">
                      {item.unlockedAt
                        ? t('gamification.badges.earnedOn', {
                            date: new Date(
                              item.unlockedAt,
                            ).toLocaleDateString(),
                          })
                        : t('gamification.hub.unlockedLabel')}
                    </span>

                    {isPinned ? (
                      <button
                        type="button"
                        onClick={(e) => handleTogglePin(item.definition.id, e)}
                        data-testid={`badge-pin-toggle-${item.definition.id}`}
                        aria-label={t('gamification.badges.unpinAction')}
                        title={t('gamification.badges.unpinAction')}
                        className="inline-flex items-center justify-center p-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 transition-colors shrink-0"
                      >
                        <PinOff className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleTogglePin(item.definition.id, e)}
                        disabled={isShowcaseFull}
                        data-testid={`badge-pin-toggle-${item.definition.id}`}
                        aria-label={
                          isShowcaseFull
                            ? t('gamification.badges.showcaseFull')
                            : t('gamification.badges.pinAction')
                        }
                        title={
                          isShowcaseFull
                            ? t('gamification.badges.showcaseFull')
                            : t('gamification.badges.pinAction')
                        }
                        className={`inline-flex items-center justify-center p-2 rounded-xl transition-all shrink-0 ${
                          isShowcaseFull
                            ? 'border border-border bg-background/60 text-text-secondary opacity-60 cursor-not-allowed'
                            : 'border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        <Pin className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. LOCKED BADGES GALLERY - Partially Revealed Collectible Artefacts */}
      <section className="space-y-4 pt-2" data-testid="locked-badges-gallery">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-text-primary flex items-center gap-2">
              <Lock className="h-5 w-5 text-slate-500 dark:text-slate-400" />
              <span>{t('gamification.badges.lockedGallery')}</span>
              <span className="text-xs font-black text-text-secondary">
                ({filteredLocked.length})
              </span>
            </h2>
            <p className="text-xs text-text-secondary">
              {t('gamification.badges.lockedGallerySubtitle')}
            </p>
          </div>
        </div>

        {filteredLocked.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-8 text-center">
            <p className="text-sm font-bold text-text-secondary">
              {t('gamification.achievements.emptyFilterTitle')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredLocked.map((item) => {
              const copy = getLocalizedAchievementCopy(
                item.definition,
                language,
              );
              const style = RARITY_STYLES[item.definition.rarity];

              return (
                <motion.div
                  key={item.definition.id}
                  whileHover={{ y: -2 }}
                  onClick={() => setSelectedBadgeId(item.definition.id)}
                  data-testid={`locked-badge-card-${item.definition.id}`}
                  className={`group relative cursor-pointer flex flex-col justify-between overflow-hidden rounded-2xl border ${style.border} bg-surface/85 dark:bg-slate-900/75 p-4 transition-all hover:bg-surface hover:shadow-md`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider ${style.text}`}
                      >
                        {getRarityLabel(item.definition.rarity)} •{' '}
                        {getCategoryLabel(item.definition.category)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-text-secondary">
                        <Lock className="h-3 w-3" />
                        <span>+{item.definition.xpReward} XP</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <AchievementBadge3D
                        category={item.definition.category}
                        rarity={item.definition.rarity}
                        iconName={item.definition.iconKey}
                        isUnlocked={false}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          {t('gamification.badges.badgeTitleLabel')}
                        </div>
                        <h3 className="text-sm font-black text-text-primary truncate">
                          {copy.badgeTitle}
                        </h3>
                        <p className="text-xs font-semibold text-text-secondary truncate">
                          {copy.name}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-text-secondary line-clamp-2 leading-relaxed">
                      {copy.description}
                    </p>
                  </div>

                  {/* Real Progress Bar & Percentage */}
                  <div className="mt-4 pt-3 border-t border-border/60 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-text-secondary">
                        {item.currentValue} / {item.targetValue}{' '}
                        {copy.targetUnit}
                      </span>
                      <span className={style.text}>
                        {item.progressPercentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${style.bar} transition-all duration-300`}
                        style={{
                          width: `${Math.max(4, item.progressPercentage)}%`,
                        }}
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. COMPACT BADGE DETAIL MODAL / BOTTOM SHEET */}
      <AnimatePresence>
        {selectedBadge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedBadgeId(null)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
            data-testid="badge-detail-modal"
          >
            {(() => {
              const copy = getLocalizedAchievementCopy(
                selectedBadge.definition,
                language,
              );
              const style = RARITY_STYLES[selectedBadge.definition.rarity];
              const isPinned = profile.showcaseAchievementIds.includes(
                selectedBadge.definition.id,
              );

              return (
                <motion.div
                  initial={{ y: 40, opacity: 0, scale: 0.96 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 40, opacity: 0, scale: 0.96 }}
                  onClick={(e) => e.stopPropagation()}
                  className={`relative w-full sm:max-w-md overflow-hidden rounded-t-3xl sm:rounded-3xl border-2 ${style.border} bg-surface p-6 shadow-2xl`}
                >
                  <div
                    className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${style.glow}`}
                  />

                  <button
                    type="button"
                    onClick={() => setSelectedBadgeId(null)}
                    aria-label={t('gamification.common.close')}
                    className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background/80 text-text-secondary hover:text-text-primary"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="relative z-10 flex flex-col items-center text-center">
                    <AchievementBadge3D
                      category={selectedBadge.definition.category}
                      rarity={selectedBadge.definition.rarity}
                      iconName={selectedBadge.definition.iconKey}
                      isUnlocked={selectedBadge.isUnlocked}
                      size="lg"
                    />

                    <div className="mt-3 inline-flex items-center gap-2">
                      <span
                        className={`text-xs font-black uppercase tracking-wider ${style.text}`}
                      >
                        {getRarityLabel(selectedBadge.definition.rarity)}
                      </span>
                      <span className="text-text-secondary">•</span>
                      <span className="inline-flex items-center gap-1 text-xs font-black text-amber-600 dark:text-amber-400">
                        <Zap className="h-3.5 w-3.5" />
                        <span>+{selectedBadge.definition.xpReward} XP</span>
                      </span>
                    </div>

                    <h3 className="mt-1.5 text-xl font-black text-text-primary">
                      {copy.badgeTitle}
                    </h3>
                    <p className="text-xs font-bold text-text-secondary">
                      {t('gamification.badges.linkedAchievement')}:{' '}
                      <span className="text-text-primary">{copy.name}</span>
                    </p>

                    <p className="mt-3 text-sm text-text-secondary leading-relaxed">
                      {copy.description}
                    </p>

                    {/* Progress or Unlock Timestamp */}
                    <div className="mt-4 w-full rounded-2xl border border-border bg-background/70 p-3.5 text-left">
                      {selectedBadge.isUnlocked ? (
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{t('gamification.hub.unlockedLabel')}</span>
                          </span>
                          {selectedBadge.unlockedAt && (
                            <span className="text-text-secondary">
                              {t('gamification.badges.earnedOn', {
                                date: new Date(
                                  selectedBadge.unlockedAt,
                                ).toLocaleDateString(),
                              })}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-text-secondary">
                              {selectedBadge.currentValue} /{' '}
                              {selectedBadge.targetValue} {copy.targetUnit}
                            </span>
                            <span className={style.text}>
                              {selectedBadge.progressPercentage}%
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                              style={{
                                width: `${Math.max(4, selectedBadge.progressPercentage)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Contextual Modal Actions */}
                    <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full">
                      {selectedBadge.isUnlocked && (
                        <button
                          type="button"
                          onClick={() =>
                            handleTogglePin(selectedBadge.definition.id)
                          }
                          disabled={!isPinned && isShowcaseFull}
                          data-testid="modal-badge-pin-toggle"
                          aria-label={
                            isPinned
                              ? t('gamification.badges.unpinAction')
                              : isShowcaseFull
                                ? t('gamification.badges.showcaseFull')
                                : t('gamification.badges.pinAction')
                          }
                          title={
                            isPinned
                              ? t('gamification.badges.unpinAction')
                              : isShowcaseFull
                                ? t('gamification.badges.showcaseFull')
                                : t('gamification.badges.pinAction')
                          }
                          className={`flex-1 inline-flex items-center justify-center p-3 rounded-xl transition-all ${
                            isPinned
                              ? 'border-2 border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-500/25'
                              : isShowcaseFull
                                ? 'border border-border bg-background text-text-secondary opacity-60 cursor-not-allowed'
                                : 'border-2 border-slate-900/20 dark:border-amber-300 bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-[3px_3px_0px_rgba(15,23,42,1)]'
                          }`}
                        >
                          {isPinned ? (
                            <PinOff className="h-4 w-4" />
                          ) : (
                            <Pin className="h-4 w-4" />
                          )}
                        </button>
                      )}

                      <Link
                        to={`${ROUTES.gamificationAchievements}?highlight=${selectedBadge.definition.id}`}
                        onClick={() => setSelectedBadgeId(null)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background hover:bg-surface px-4 py-2.5 text-xs font-black text-text-primary transition-colors"
                      >
                        <span>{t('gamification.badges.openInCollection')}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </PageContainer>
  );
};
