import { NewUnlockTag } from '@/features/gamification/components/NewUnlockTag';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Gift,
  Lock,
  Pin,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  AchievementBadge3D,
  getLocalizedAchievementCopy,
} from '@/features/gamification/components/GamificationArtwork3D';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/lib/constants/routes';
import { QUEST_TIERS, questTier } from '@/services/gamification/questPresentation';
import { getLocalizedRewardCopy } from '@/features/gamification/components/GamificationArtwork3D';
import { REWARD_CATALOGUE } from '@/services/gamification/rewardEngine';
import { useGamificationStore } from '@/store/useGamificationStore';
import type {
  AchievementCategory,
  AchievementRarity,
  EvaluatedAchievementItem,
} from '@/types/domain';

const CATEGORIES: Array<AchievementCategory | 'all'> = [
  'all',
  'getting_started',
  'study_consistency',
  'focus_mastery',
  'practice_excellence',
  'revision_mastery',
  'subject_explorer',
  'goal_crusher',
  'streak_legends',
  'productivity_milestones',
  'special_milestones',
];

const RARITIES: Array<AchievementRarity | 'all'> = [
  'all',
  'bronze',
  'silver',
  'gold',
  'diamond',
];

const RARITY_STYLES: Record<
  AchievementRarity,
  {
    badge: string;
    cardUnlockedBorder: string;
    cardUnlockedBg: string;
    progressGradient: string;
  }
> = {
  bronze: {
    badge:
      'bg-amber-600/15 text-amber-800 border-amber-600/35 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/40',
    cardUnlockedBorder:
      'border-amber-500/50 dark:border-amber-500/45 shadow-[0_5px_0_rgba(217,119,6,0.18)]',
    cardUnlockedBg:
      'bg-gradient-to-br from-amber-50/85 via-surface to-orange-50/40 dark:from-amber-950/35 dark:via-slate-900 dark:to-orange-950/20',
    progressGradient: 'from-amber-500 to-orange-500',
  },
  silver: {
    badge:
      'bg-slate-500/15 text-slate-700 border-slate-400/45 dark:bg-slate-400/20 dark:text-slate-200 dark:border-slate-400/40',
    cardUnlockedBorder:
      'border-sky-400/55 dark:border-sky-400/45 shadow-[0_5px_0_rgba(56,189,248,0.18)]',
    cardUnlockedBg:
      'bg-gradient-to-br from-slate-50/90 via-surface to-sky-50/50 dark:from-slate-800/65 dark:via-slate-900 dark:to-sky-950/30',
    progressGradient: 'from-slate-400 via-sky-500 to-indigo-500',
  },
  gold: {
    badge:
      'bg-yellow-500/20 text-yellow-800 border-yellow-500/45 dark:bg-yellow-400/20 dark:text-yellow-200 dark:border-yellow-400/45',
    cardUnlockedBorder:
      'border-yellow-500/65 dark:border-yellow-400/55 shadow-[0_5px_0_rgba(234,179,8,0.24)]',
    cardUnlockedBg:
      'bg-gradient-to-br from-yellow-50/90 via-surface to-amber-50/60 dark:from-yellow-950/40 dark:via-slate-900 dark:to-amber-950/30',
    progressGradient: 'from-yellow-400 via-amber-500 to-orange-500',
  },
  diamond: {
    badge:
      'bg-cyan-500/20 text-cyan-800 border-cyan-500/45 dark:bg-cyan-400/20 dark:text-cyan-200 dark:border-cyan-400/45',
    cardUnlockedBorder:
      'border-cyan-400/70 dark:border-cyan-400/60 shadow-[0_5px_0_rgba(34,211,238,0.25)]',
    cardUnlockedBg:
      'bg-gradient-to-br from-cyan-50/90 via-surface to-violet-50/65 dark:from-cyan-950/40 dark:via-slate-900 dark:to-violet-950/35',
    progressGradient: 'from-cyan-400 via-indigo-500 to-fuchsia-500',
  },
};

export const AchievementsCollectionPage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const copyText = (en: string, hi: string, mix: string) => language === 'hi' ? hi : language === 'hinglish' ? mix : en;
  const level = useGamificationStore(s => s.levelSnapshot);
  const [searchParams, setSearchParams] = useSearchParams();

  const status = useGamificationStore((s) => s.status);
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );
  const profile = useGamificationStore((s) => s.profile);
  const toggleShowcaseAchievement = useGamificationStore(
    (s) => s.toggleShowcaseAchievement,
  );

  const questRoute = (definition: EvaluatedAchievementItem['definition']) => {
    if (definition.id === 'ach_organized_mind') return ROUTES.timetable;
    if (definition.id === 'ach_goal_setter') return ROUTES.missions;
    if (definition.id === 'ach_first_quiz') return ROUTES.practice;
    if (definition.id === 'ach_first_revision') return ROUTES.revision;
    if (definition.id === 'ach_first_step') return ROUTES.focus;
    switch (definition.category) {
      case 'focus_mastery': return ROUTES.focus;
      case 'practice_excellence': return ROUTES.practice;
      case 'revision_mastery': return ROUTES.revision;
      case 'subject_explorer': return ROUTES.subjects;
      case 'goal_crusher': return ROUTES.missions;
      case 'study_consistency':
      case 'streak_legends': return ROUTES.consistency;
      default: return ROUTES.dashboard;
    }
  };
  const [categoryFilter, setCategoryFilter] = useState<
    AchievementCategory | 'all'
  >('all');
  const [rarityFilter, setRarityFilter] = useState<AchievementRarity | 'all'>(
    'all',
  );
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'unlocked' | 'in_progress' | 'locked'
  >('all');
  const [sortBy, setSortBy] = useState<'closest' | 'recent' | 'xp' | 'catalog'>(
    'closest',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAchievementId, setSelectedAchievementId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (status === 'idle') {
      void hydrateAndSync();
    }
  }, [status, hydrateAndSync]);

  // Support deep-link ?highlight=<achievementId> from Overview Hub
  const highlightParam = searchParams.get('highlight');
  useEffect(() => {
    if (highlightParam && evaluatedAchievements.length > 0) {
      const exists = evaluatedAchievements.some(
        (item) => item.definition.id === highlightParam,
      );
      if (exists) {
        setSelectedAchievementId(highlightParam);
      }
    }
  }, [highlightParam, evaluatedAchievements]);

  const closeDetailModal = () => {
    setSelectedAchievementId(null);
    if (searchParams.has('highlight')) {
      const next = new URLSearchParams(searchParams);
      next.delete('highlight');
      setSearchParams(next, { replace: true });
    }
  };

  const selectedAchievement: EvaluatedAchievementItem | null = useMemo(() => {
    if (!selectedAchievementId) return null;
    return (
      evaluatedAchievements.find(
        (a) => a.definition.id === selectedAchievementId,
      ) ?? null
    );
  }, [selectedAchievementId, evaluatedAchievements]);

  const linkedCosmeticReward = useMemo(() => {
    if (!selectedAchievement) return null;
    return (
      REWARD_CATALOGUE.find(
        (r) =>
          r.unlockRule.kind === 'achievement' &&
          r.unlockRule.achievementId === selectedAchievement.definition.id,
      ) ?? null
    );
  }, [selectedAchievement]);

  const unlockedCount = useMemo(
    () => evaluatedAchievements.filter((a) => a.isUnlocked).length,
    [evaluatedAchievements],
  );
  const totalCount = evaluatedAchievements.length;
  const completionPct =
    totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = evaluatedAchievements.filter((item) => {
      if (
        categoryFilter !== 'all' &&
        item.definition.category !== categoryFilter
      ) {
        return false;
      }
      if (rarityFilter !== 'all' && item.definition.rarity !== rarityFilter) {
        return false;
      }
      if (statusFilter === 'unlocked' && !item.isUnlocked) {
        return false;
      }
      if (
        statusFilter === 'in_progress' &&
        (item.isUnlocked || item.currentValue <= 0)
      ) {
        return false;
      }
      if (statusFilter === 'locked' && item.isUnlocked) {
        return false;
      }
      if (q) {
        const hinglishCopy = getLocalizedAchievementCopy(
          item.definition,
          'hinglish',
        );
        const hay =
          `${item.definition.name} ${item.definition.nameHi} ${item.definition.description} ${item.definition.descriptionHi} ${hinglishCopy.description} ${item.definition.badgeTitle} ${item.definition.badgeTitleHi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const difficulty = QUEST_TIERS.indexOf(questTier(a.definition)) - QUEST_TIERS.indexOf(questTier(b.definition));
      if (difficulty) return difficulty;
      if (sortBy === 'closest') {
        if (a.isUnlocked !== b.isUnlocked) {
          return a.isUnlocked ? 1 : -1;
        }
        return b.progressPercentage - a.progressPercentage || a.definition.xpReward - b.definition.xpReward;
      }
      if (sortBy === 'recent') {
        if (a.isUnlocked !== b.isUnlocked) {
          return a.isUnlocked ? -1 : 1;
        }
        return (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? '');
      }
      if (sortBy === 'xp') {
        return b.definition.xpReward - a.definition.xpReward;
      }
      return 0;
    });
  }, [
    evaluatedAchievements,
    categoryFilter,
    rarityFilter,
    statusFilter,
    sortBy,
    searchQuery,
  ]);

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    rarityFilter !== 'all' ||
    statusFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    setCategoryFilter('all');
    setRarityFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
  };

  return (
    <PageContainer className="space-y-6 pb-10" data-testid="achievements-collection-page">
      {/* Keep all 5 core Achievements navigation tabs intact while avoiding duplicate top XP banner */}
      <GamificationHeaderNav hideBanner />

      <section className="relative overflow-hidden rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 p-5 text-white shadow-[0_8px_0_rgba(79,70,229,.22)] sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-violet-500/25 blur-3xl"/>
        <div className="relative grid gap-6 lg:grid-cols-[1fr_340px] lg:items-center">
          <div className="flex items-center gap-4">
            <AchievementBadge3D category="special_milestones" rarity="gold" iconName="Crown" isUnlocked size="lg" className="shrink-0"/>
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-[.2em] text-amber-300">{t('gamification.hub.levelLabel')} {level.currentLevel} · {isHi ? level.rank.nameHi : level.rank.name}</p>
              <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{copyText('Quest Hub','क्वेस्ट हब','Quest Hub')}</h1>
              <p className="mt-1 text-sm text-indigo-100">{copyText('Study. Earn XP. Unlock your next badge.','पढ़ें, XP कमाएँ और नया बैज पाएँ।','Padho, XP kamao, next badge unlock karo.')}</p>
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
            <div className="flex items-center justify-between gap-2"><strong className="text-2xl text-amber-300">{level.totalXp.toLocaleString()} XP</strong><span className="text-xs">{level.isMaxLevel ? t('gamification.hub.maxLevelReached') : `${level.xpNeededForNextLevel} ${t('gamification.hub.xpToNextLevel')}`}</span></div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300" style={{width: `${level.progressPercentage}%`}}/></div>
            <div className="mt-3 flex justify-between text-xs"><span>{unlockedCount}/{totalCount} {t('gamification.achievements.unlocked')}</span><span>{completionPct}%</span></div>
          </div>
        </div>
      </section>
      {(() => {
        const next = [...evaluatedAchievements].filter(a => !a.isUnlocked).sort((a,b) => QUEST_TIERS.indexOf(questTier(a.definition)) - QUEST_TIERS.indexOf(questTier(b.definition)) || b.progressPercentage - a.progressPercentage || a.definition.xpReward - b.definition.xpReward)[0];
        if (!next) return null;
        const copy = getLocalizedAchievementCopy(next.definition, language);
        return <section className="flex flex-wrap items-center gap-4 rounded-3xl border-2 border-amber-400/50 bg-gradient-to-br from-amber-50 to-orange-50 p-4 dark:from-amber-950/40 dark:to-slate-900 sm:p-5">
          <AchievementBadge3D category={next.definition.category} rarity={next.definition.rarity} iconName={next.definition.iconKey} isUnlocked={false} size="lg"/>
          <div className="min-w-0 flex-1"><p className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">{copyText('Your next quest','आपका अगला लक्ष्य','Tumhara next quest')}</p><h2 className="text-xl font-black">{copy.name}</h2><p className="text-sm text-foreground-soft">{copy.description}</p><p className="mt-2 text-xs font-bold text-amber-700 dark:text-amber-300">+{next.definition.xpReward} XP · {next.progressPercentage}%</p></div>
          <Link to={questRoute(next.definition)} className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 shadow-[0_3px_0_#b45309]">{copyText('Start quest','लक्ष्य शुरू करें','Quest shuru karo')}</Link>
        </section>;
      })()}
      <div className="flex flex-wrap gap-2">
        <Link to={ROUTES.gamificationBadges} className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-bold">{copyText('My badge showcase','मेरे बैज','Mere badges')}</Link>
        <Link to={ROUTES.gamificationRewards} className="rounded-xl border border-violet-400/40 bg-violet-500/10 px-4 py-2 text-sm font-bold text-violet-700 dark:text-violet-300">{copyText('Explore XP, level & Pro rewards','XP, स्तर और प्रो रिवॉर्ड्स','XP, level aur Pro rewards')}</Link>
      </div>

      {/* 2. COMPACT SEARCH & FILTER CONTROLS */}
      <section className="space-y-3 rounded-3xl border-2 border-slate-900/10 bg-surface p-4 shadow-card dark:border-slate-800">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
            <input
              type="text"
              data-testid="achievement-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('gamification.achievements.searchPlaceholder')}
              className="w-full rounded-xl border border-border bg-surface-elevated py-2 pr-9 pl-10 text-sm font-medium text-foreground placeholder:text-foreground-muted focus:border-indigo-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-foreground-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Dropdown Filters: Category, Rarity, Status, Sort */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(
                  e.target.value as AchievementCategory | 'all',
                )
              }
              className="rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-bold text-foreground"
            >
              <option value="all">
                {t('gamification.achievements.filterAll')}
              </option>
              {CATEGORIES.filter((c) => c !== 'all').map((cat) => (
                <option key={cat} value={cat}>
                  {t(`gamification.categories.${cat}`)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by rarity"
              value={rarityFilter}
              onChange={(e) =>
                setRarityFilter(e.target.value as AchievementRarity | 'all')
              }
              className="rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-bold text-foreground"
            >
              <option value="all">{t('gamification.rarity.all')}</option>
              {RARITIES.filter((r) => r !== 'all').map((rarity) => (
                <option key={rarity} value={rarity}>
                  {t(`gamification.rarity.${rarity}`)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as
                    | 'all'
                    | 'unlocked'
                    | 'in_progress'
                    | 'locked',
                )
              }
              className="rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-bold text-foreground"
            >
              <option value="all">
                {t('gamification.achievements.statusAll')}
              </option>
              <option value="unlocked">
                {t('gamification.achievements.statusUnlocked')}
              </option>
              <option value="in_progress">
                {t('gamification.achievements.statusInProgress')}
              </option>
              <option value="locked">
                {t('gamification.achievements.statusLocked')}
              </option>
            </select>

            <select
              aria-label="Sort achievements"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'closest' | 'recent' | 'xp' | 'catalog',
                )
              }
              className="rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-bold text-foreground"
            >
              <option value="closest">
                {t('gamification.achievements.sortClosest')}
              </option>
              <option value="recent">
                {t('gamification.achievements.sortRecent')}
              </option>
              <option value="xp">
                {t('gamification.achievements.sortXp')}
              </option>
              <option value="catalog">
                {t('gamification.achievements.sortCategory')}
              </option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface-elevated px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('gamification.achievements.resetFilters')}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Category Pills (All 10 Categories) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const isActive = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-all',
                  isActive
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'border border-border bg-surface-elevated/70 text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                )}
              >
                {cat === 'all'
                  ? t('gamification.achievements.filterAll')
                  : t(`gamification.categories.${cat}`)}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. 3D COLLECTIBLE ACHIEVEMENTS GRID */}
      {filteredAndSorted.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-border bg-surface p-10 text-center">
          <p className="text-sm font-bold text-foreground-soft">
            {t('gamification.achievements.emptyFiltered')}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('gamification.achievements.resetFilters')}
          </button>
        </div>
      ) : (
        <div className="space-y-7">
          {QUEST_TIERS.map((tier, index) => {
            const items = filteredAndSorted.filter(item => questTier(item.definition) === tier);
            if (!items.length) return null;
            return <section key={tier} data-testid={`quest-tier-${tier}`} className="space-y-3">
              <div className="flex items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 text-lg font-black text-white shadow-md">{index+1}</span><div className="min-w-0 flex-1"><h2 className="text-xl font-black">{tier === 'easy' ? copyText('Easy · Quick wins','आसान लक्ष्य','Easy · Quick wins') : tier === 'medium' ? copyText('Medium · Build momentum','मध्यम लक्ष्य','Medium · Momentum banao') : copyText('Hard · Master challenges','कठिन चुनौतियाँ','Hard · Master challenges')}</h2><p className="text-xs text-foreground-soft">{items.filter(a=>a.isUnlocked).length}/{items.length} {t('gamification.achievements.unlocked')}</p></div></div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const isPinned = (profile.showcaseAchievementIds ?? []).includes(
              item.definition.id,
            );
            const copy = getLocalizedAchievementCopy(
              item.definition,
              language,
            );
            const rarityStyle =
              RARITY_STYLES[item.definition.rarity] ?? RARITY_STYLES.bronze;
            const displayCurrent = item.isUnlocked
              ? item.definition.targetValue
              : Math.min(item.definition.targetValue, item.currentValue);

            return (
              <div
                key={item.definition.id}
                role="button"
                tabIndex={0}
                data-testid={`achievement-card-${item.definition.id}`}
                onClick={() => setSelectedAchievementId(item.definition.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedAchievementId(item.definition.id);
                  }
                }}
                className={cn(
                  'group relative flex cursor-pointer flex-col justify-between rounded-3xl border-2 p-4 text-left transition-all duration-200 hover:-translate-y-1',
                  item.isUnlocked
                    ? `${rarityStyle.cardUnlockedBorder} ${rarityStyle.cardUnlockedBg}`
                    : 'border-slate-900/10 bg-surface/90 opacity-90 hover:border-slate-400 hover:opacity-100 dark:border-slate-800',
                )}
              >
                <div>
                  {/* Top Row: 3D Collectible Badge + Title & Rarity */}
                  <div className="flex items-start gap-3.5">
                    <AchievementBadge3D
                      category={item.definition.category}
                      rarity={item.definition.rarity}
                      iconName={item.definition.iconKey}
                      isUnlocked={item.isUnlocked}
                      size="md"
                      className="shrink-0"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase',
                            rarityStyle.badge,
                          )}
                        >
                          {t(`gamification.rarity.${item.definition.rarity}`)}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
                          +{item.definition.xpReward} XP
                        </span>
                      </div>

                      <NewUnlockTag itemId={`achievement:${item.definition.id}`} />
                      <h3 className="mt-1.5 truncate text-base font-black text-foreground">
                        {copy.name}
                      </h3>

                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-foreground-muted">
                        <span>
                          {t(
                            `gamification.categories.${item.definition.category}`,
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Requirement Description */}
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-foreground-soft">
                    {copy.description}
                  </p>
                  {REWARD_CATALOGUE.filter(r => r.category !== 'study_environment' && r.unlockRule.kind === 'achievement' && r.unlockRule.achievementId === item.definition.id).map(r => <p key={r.id} className="mt-2 rounded-xl bg-violet-500/10 px-3 py-2 text-xs font-bold text-violet-700 dark:text-violet-300"><Gift className="mr-1 inline size-4"/> {getLocalizedRewardCopy(r, language).name}</p>)}
                </div>

                {/* Bottom Progress & Unlock Status / Pin Button */}
                <div className="mt-4 space-y-2.5 border-t border-border/70 pt-3">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-foreground-soft">
                        {displayCurrent} / {item.definition.targetValue}{' '}
                        {copy.targetUnit}
                      </span>
                      <span className="font-black text-foreground">
                        {item.progressPercentage}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700/80">
                      <div
                        className={cn(
                          'h-full rounded-full bg-gradient-to-r transition-all duration-500',
                          item.isUnlocked
                            ? 'from-emerald-500 via-teal-500 to-cyan-500'
                            : rarityStyle.progressGradient,
                        )}
                        style={{
                          width: `${Math.max(0, Math.min(100, item.progressPercentage))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {item.isUnlocked ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {t('gamification.achievements.unlockedOn')}{' '}
                            {item.unlockedAt
                              ? item.unlockedAt.slice(0, 10)
                              : ''}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void toggleShowcaseAchievement(item.definition.id);
                          }}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition',
                            isPinned
                              ? 'border-sky-500/40 bg-sky-500/15 text-sky-800 dark:text-sky-200'
                              : 'border-border bg-surface-elevated text-foreground-soft hover:border-sky-500/40 hover:text-foreground',
                          )}
                        >
                          <Pin className="h-3 w-3" />
                          {isPinned
                            ? t('gamification.achievements.pinnedToShowcase')
                            : t('gamification.achievements.pinToShowcase')}
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground-muted">
                          <Lock className="h-3.5 w-3.5" />
                          {item.currentValue > 0
                            ? t('gamification.achievements.inProgress')
                            : t('gamification.achievements.locked')}
                        </span>
                        <span className="truncate text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                          {copy.badgeTitle}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
              </div>
            </section>;
          })}
        </div>
      )}

      {/* 4. RESPONSIVE ACHIEVEMENT DETAIL MODAL / MOBILE BOTTOM SHEET */}
      {selectedAchievement && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="achievement-modal-title"
          data-testid="achievement-detail-modal"
          onClick={closeDetailModal}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-t-3xl border-2 border-slate-900/15 bg-surface p-6 shadow-2xl sm:rounded-3xl dark:border-slate-700"
          >
            <button
              type="button"
              aria-label="Close detail modal"
              onClick={closeDetailModal}
              className="absolute top-4 right-4 rounded-xl border border-border bg-surface-elevated p-2 text-foreground-soft transition hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            {(() => {
              const copy = getLocalizedAchievementCopy(
                selectedAchievement.definition,
                language,
              );
              const rarityStyle =
                RARITY_STYLES[selectedAchievement.definition.rarity] ??
                RARITY_STYLES.bronze;
              const isPinned = (profile.showcaseAchievementIds ?? []).includes(
                selectedAchievement.definition.id,
              );
              const displayCurrent = selectedAchievement.isUnlocked
                ? selectedAchievement.definition.targetValue
                : Math.min(
                    selectedAchievement.definition.targetValue,
                    selectedAchievement.currentValue,
                  );

              return (
                <div className="space-y-5">
                  {/* Large 3D Collectible Badge Header */}
                  <div className="flex flex-col items-center text-center">
                    <AchievementBadge3D
                      category={selectedAchievement.definition.category}
                      rarity={selectedAchievement.definition.rarity}
                      iconName={selectedAchievement.definition.iconKey}
                      isUnlocked={selectedAchievement.isUnlocked}
                      size="xl"
                    />

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-xs font-extrabold uppercase',
                          rarityStyle.badge,
                        )}
                      >
                        {t(
                          `gamification.rarity.${selectedAchievement.definition.rarity}`,
                        )}
                      </span>
                      <span className="rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs font-bold text-foreground-soft">
                        {t(
                          `gamification.categories.${selectedAchievement.definition.category}`,
                        )}
                      </span>
                      <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-black text-amber-800 dark:text-amber-300">
                        +{selectedAchievement.definition.xpReward} XP
                      </span>
                    </div>

                    <h2
                      id="achievement-modal-title"
                      className="mt-2 text-xl font-black text-foreground sm:text-2xl"
                    >
                      {copy.name}
                    </h2>

                    <div className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {t('gamification.achievements.badgeAwarded')}:{' '}
                        {copy.badgeTitle}
                      </span>
                    </div>
                  </div>

                  {/* How to Unlock & Current Progress */}
                  <div className="space-y-3 rounded-2xl border border-border bg-surface-elevated/70 p-4">
                    <div>
                      <div className="text-[11px] font-extrabold tracking-wider text-foreground-muted uppercase">
                        {t('gamification.achievements.modalHowToUnlock')}
                      </div>
                      <p className="mt-1 text-sm font-medium text-foreground">
                        {copy.description}
                      </p>
                    </div>

                    <div className="border-t border-border pt-3">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-foreground-soft">
                          {t('gamification.achievements.modalProgress')}
                        </span>
                        <span className="text-foreground">
                          {displayCurrent} /{' '}
                          {selectedAchievement.definition.targetValue}{' '}
                          {copy.targetUnit} (
                          {selectedAchievement.progressPercentage}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className={cn(
                            'h-full rounded-full bg-gradient-to-r transition-all duration-500',
                            selectedAchievement.isUnlocked
                              ? 'from-emerald-500 via-teal-500 to-cyan-500'
                              : rarityStyle.progressGradient,
                          )}
                          style={{
                            width: `${Math.max(selectedAchievement.currentValue > 0 ? 5 : 0, selectedAchievement.progressPercentage)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Linked Cosmetic Reward (if any) */}
                    {linkedCosmeticReward && (
                      <div className="flex items-center justify-between rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-3 py-2 text-xs">
                        <span className="flex items-center gap-1.5 font-bold text-fuchsia-800 dark:text-fuchsia-200">
                          <Gift className="h-4 w-4 shrink-0" />
                          {t('gamification.achievements.modalCosmeticReward')}:
                        </span>
                        <span className="font-black text-foreground">
                          {isHi
                            ? linkedCosmeticReward.nameHi
                            : linkedCosmeticReward.name}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Footer Status & Showcase Pin Action */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    {selectedAchievement.isUnlocked ? (
                      <>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {t('gamification.achievements.unlockedOn')}{' '}
                            {selectedAchievement.unlockedAt
                              ? selectedAchievement.unlockedAt.slice(0, 10)
                              : ''}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void toggleShowcaseAchievement(
                              selectedAchievement.definition.id,
                            )
                          }
                          className={cn(
                            'inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition',
                            isPinned
                              ? 'border-sky-500/40 bg-sky-500/15 text-sky-800 dark:text-sky-200'
                              : 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-500',
                          )}
                        >
                          <Pin className="h-3.5 w-3.5" />
                          {isPinned
                            ? t('gamification.achievements.unpinBadge')
                            : t('gamification.achievements.pinBadge')}
                        </button>
                      </>
                    ) : (
                      <div className="flex w-full items-center justify-between text-xs font-semibold text-foreground-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Lock className="h-4 w-4" />
                          {selectedAchievement.currentValue > 0
                            ? t('gamification.achievements.inProgress')
                            : t('gamification.achievements.locked')}
                        </span>
                        <span>
                          {selectedAchievement.definition.targetValue -
                            displayCurrent}{' '}
                          {copy.targetUnit} remaining
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </PageContainer>
  );
};
