import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Lock,
  Pin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { useGamificationStore } from '@/store/useGamificationStore';
import type {
  AchievementCategory,
  EvaluatedAchievementItem,
} from '@/types/domain';

const CATEGORIES: AchievementCategory[] = [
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

const RARITY_STYLES: Record<
  EvaluatedAchievementItem['definition']['rarity'],
  string
> = {
  bronze:
    'bg-amber-100/80 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800',
  silver:
    'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  gold: 'bg-yellow-100 text-yellow-900 border-yellow-400 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-700',
  diamond:
    'bg-sky-100 text-sky-900 border-sky-400 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700',
};

export const AchievementsCollectionPage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );
  const showcaseIds = useGamificationStore(
    (s) => s.profile.showcaseAchievementIds,
  );
  const toggleShowcaseAchievement = useGamificationStore(
    (s) => s.toggleShowcaseAchievement,
  );

  const [categoryFilter, setCategoryFilter] = useState<
    'all' | AchievementCategory
  >('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'unlocked' | 'in_progress' | 'locked'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'closest' | 'recent' | 'xp' | 'catalog'>(
    'closest',
  );
  const [selectedItem, setSelectedItem] =
    useState<EvaluatedAchievementItem | null>(null);

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = evaluatedAchievements.filter((item) => {
      if (
        categoryFilter !== 'all' &&
        item.definition.category !== categoryFilter
      ) {
        return false;
      }
      if (statusFilter === 'unlocked' && !item.isUnlocked) return false;
      if (
        statusFilter === 'in_progress' &&
        (item.isUnlocked || item.currentValue <= 0)
      ) {
        return false;
      }
      if (
        statusFilter === 'locked' &&
        (item.isUnlocked || item.currentValue > 0)
      ) {
        return false;
      }
      if (query) {
        const hay =
          `${item.definition.name} ${item.definition.nameHi} ${item.definition.description} ${item.definition.descriptionHi} ${item.definition.badgeTitle}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'recent') {
        if (a.isUnlocked && b.isUnlocked) {
          return (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? '');
        }
        if (a.isUnlocked !== b.isUnlocked) return a.isUnlocked ? -1 : 1;
      }
      if (sortBy === 'xp') {
        return b.definition.xpReward - a.definition.xpReward;
      }
      if (sortBy === 'closest') {
        if (a.isUnlocked !== b.isUnlocked) return a.isUnlocked ? 1 : -1;
        return b.progressPercentage - a.progressPercentage;
      }
      return 0;
    });
  }, [
    evaluatedAchievements,
    categoryFilter,
    statusFilter,
    searchQuery,
    sortBy,
  ]);

  return (
    <div className="space-y-6 pb-10">
      <GamificationHeaderNav />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('gamification.achievements.title')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('gamification.achievements.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('gamification.achievements.searchPlaceholder')}
                className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-sky-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as typeof statusFilter)
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">{t('gamification.achievements.filterAll')}</option>
              <option value="unlocked">
                {t('gamification.achievements.filterUnlocked')}
              </option>
              <option value="in_progress">
                {t('gamification.achievements.filterInProgress')}
              </option>
              <option value="locked">
                {t('gamification.achievements.filterLocked')}
              </option>
            </select>

            <select
              aria-label="Sort achievements"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition',
              categoryFilter === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            {t('gamification.achievements.filterAll')} (
            {evaluatedAchievements.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition',
                categoryFilter === cat
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {t(`gamification.categories.${cat}`)}
            </button>
          ))}
        </div>

        {/* Achievements Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const isPinned = showcaseIds.includes(item.definition.id);
            return (
              <div
                key={item.definition.id}
                onClick={() => setSelectedItem(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
                className={cn(
                  'group relative flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition',
                  item.isUnlocked
                    ? 'border-emerald-300/80 bg-gradient-to-br from-white to-emerald-50/30 shadow-2xs hover:border-emerald-400 dark:border-emerald-900/70 dark:from-slate-900 dark:to-emerald-950/20'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40',
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase',
                        RARITY_STYLES[item.definition.rarity],
                      )}
                    >
                      {t(`gamification.rarity.${item.definition.rarity}`)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        +{item.definition.xpReward} XP
                      </span>
                      {item.isUnlocked ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Lock className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                    {isHi ? item.definition.nameHi : item.definition.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {isHi
                      ? item.definition.descriptionHi
                      : item.definition.description}
                  </p>
                </div>

                <div className="mt-4 pt-2">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    <span>
                      {item.currentValue} / {item.targetValue}{' '}
                      {isHi
                        ? item.definition.unitLabelHi
                        : item.definition.unitLabel}
                    </span>
                    <span>{item.progressPercentage}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        item.isUnlocked ? 'bg-emerald-500' : 'bg-sky-600',
                      )}
                      style={{ width: `${item.progressPercentage}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {item.isUnlocked && item.unlockedAt
                        ? `${t('gamification.achievements.unlockedOn')} ${item.unlockedAt.slice(0, 10)}`
                        : t(`gamification.categories.${item.definition.category}`)}
                    </span>
                    {item.isUnlocked && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleShowcaseAchievement(item.definition.id);
                        }}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition',
                          isPinned
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-200/80 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200',
                        )}
                      >
                        <Pin className="h-3 w-3" />
                        <span>
                          {isPinned
                            ? t('gamification.achievements.pinnedToShowcase')
                            : t('gamification.achievements.pinToShowcase')}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievement Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <span
                  className={cn(
                    'inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase',
                    RARITY_STYLES[selectedItem.definition.rarity],
                  )}
                >
                  {t(`gamification.rarity.${selectedItem.definition.rarity}`)}
                </span>
                <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {isHi
                    ? selectedItem.definition.nameHi
                    : selectedItem.definition.name}
                </h3>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              {isHi
                ? selectedItem.definition.descriptionHi
                : selectedItem.definition.description}
            </p>

            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/60">
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {t('gamification.achievements.badgeAwarded')}:
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {isHi
                    ? selectedItem.definition.badgeTitleHi
                    : selectedItem.definition.badgeTitle}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {t('gamification.achievements.xpReward')}:
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                  <Sparkles className="h-3.5 w-3.5" />+
                  {selectedItem.definition.xpReward} XP
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {t('gamification.achievements.progressLabel')}:
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {selectedItem.currentValue} / {selectedItem.targetValue}{' '}
                  {isHi
                    ? selectedItem.definition.unitLabelHi
                    : selectedItem.definition.unitLabel}{' '}
                  ({selectedItem.progressPercentage}%)
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              {selectedItem.isUnlocked && (
                <button
                  type="button"
                  onClick={() =>
                    void toggleShowcaseAchievement(selectedItem.definition.id)
                  }
                  className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  {showcaseIds.includes(selectedItem.definition.id)
                    ? t('gamification.achievements.pinnedToShowcase')
                    : t('gamification.achievements.pinToShowcase')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
