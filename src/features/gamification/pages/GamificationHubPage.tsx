import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Gift,
  Info,
  Mountain,
  Palette,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils';
import { ALL_RANK_TIERS } from '@/services/gamification/levelEngine';
import { useGamificationStore } from '@/store/useGamificationStore';
import type { XpActivityCategory } from '@/types/domain';

const XP_CATEGORIES: XpActivityCategory[] = [
  'focus',
  'manual_study',
  'practice',
  'revision',
  'missions_goals',
  'streaks',
  'topics',
  'achievements',
];

export const GamificationHubPage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const levelSnapshot = useGamificationStore((s) => s.levelSnapshot);
  const evaluatedAchievements = useGamificationStore(
    (s) => s.evaluatedAchievements,
  );
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const ledger = useGamificationStore((s) => s.ledger);
  const analyticsSummary = useGamificationStore((s) => s.analyticsSummary);
  const getActiveEnvironment = useGamificationStore(
    (s) => s.getActiveEnvironment,
  );

  const [selectedLedgerCategory, setSelectedLedgerCategory] = useState<
    'all' | XpActivityCategory
  >('all');

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  const activeEnv = getActiveEnvironment();

  const unlockedAchievements = evaluatedAchievements.filter(
    (a) => a.isUnlocked,
  );
  const closeAchievements = evaluatedAchievements
    .filter((a) => !a.isUnlocked)
    .sort((a, b) => b.progressPercentage - a.progressPercentage)
    .slice(0, 4);

  const filteredLedger =
    selectedLedgerCategory === 'all'
      ? ledger.slice(0, 20)
      : ledger
          .filter((tx) => tx.category === selectedLedgerCategory)
          .slice(0, 20);

  return (
    <div className="space-y-6 pb-10">
      <GamificationHeaderNav />

      {/* Explicit XP Separation Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <p>{t('gamification.hub.xpSeparationNotice')}</p>
      </div>

      {/* Rank Roadmap & Next Close Milestones */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Shield className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span>{t('gamification.hub.rankLabel')} Roadmap (1–100)</span>
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('gamification.hub.levelLabel')} {levelSnapshot.currentLevel} /
              100
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {ALL_RANK_TIERS.map((tier) => {
              const isCurrent = tier.id === levelSnapshot.rank.id;
              const isUnlocked = levelSnapshot.currentLevel >= tier.minLevel;
              return (
                <div
                  key={tier.id}
                  className={cn(
                    'rounded-xl border p-3 transition',
                    isCurrent
                      ? 'border-sky-500 bg-sky-50/80 ring-1 ring-sky-500 dark:border-sky-400 dark:bg-sky-950/40'
                      : isUnlocked
                        ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-slate-200 bg-slate-50/60 opacity-65 dark:border-slate-800 dark:bg-slate-800/40',
                  )}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">
                      Lv {tier.minLevel}–{tier.maxLevel}
                    </span>
                    {isUnlocked && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
                    {isHi ? tier.nameHi : tier.name}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {isHi ? tier.taglineHi : tier.tagline}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Next Close Achievements */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Award className="h-4 w-4 text-amber-500" />
              <span>{t('gamification.hub.nextCloseAchievement')}</span>
            </h2>
            <Link
              to={ROUTES.gamificationAchievements}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
            >
              <span>{t('gamification.tabs.achievements')}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {closeAchievements.map((ach) => (
              <div
                key={ach.definition.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {isHi ? ach.definition.nameHi : ach.definition.name}
                  </p>
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                    +{ach.definition.xpReward} XP
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {isHi
                    ? ach.definition.descriptionHi
                    : ach.definition.description}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span>
                    {ach.currentValue} / {ach.targetValue}{' '}
                    {isHi
                      ? ach.definition.unitLabelHi
                      : ach.definition.unitLabel}
                  </span>
                  <span>{ach.progressPercentage}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-sky-600 transition-all dark:bg-sky-400"
                    style={{ width: `${ach.progressPercentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Personalization Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to={ROUTES.gamificationAvatar}
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-sky-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('gamification.avatar.title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('gamification.tabs.avatar')}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-600" />
        </Link>

        <Link
          to={ROUTES.gamificationEnvironments}
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Mountain className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isHi ? activeEnv.nameHi : activeEnv.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('gamification.hub.activeEnvironment')}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
        </Link>

        <Link
          to={ROUTES.gamificationRewards}
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {evaluatedRewards.filter((r) => r.isUnlocked).length} /{' '}
                {evaluatedRewards.length} {t('gamification.tabs.rewards')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {unlockedAchievements.length} {t('gamification.tabs.badges')}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-600" />
        </Link>
      </div>

      {/* XP Breakdown & Idempotent XP Transaction Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>{t('gamification.hub.xpByCategoryTitle')}</span>
          </h2>
          <div className="mt-4 space-y-2.5">
            {XP_CATEGORIES.map((category) => {
              const amount = analyticsSummary?.xpByCategory[category] ?? 0;
              const pct =
                levelSnapshot.totalXp > 0
                  ? Math.round((amount / levelSnapshot.totalXp) * 100)
                  : 0;
              return (
                <div key={category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {t(`gamification.xpCategories.${category}`)}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {amount.toLocaleString()} XP ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-sky-600 dark:bg-sky-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              <span>{t('gamification.hub.recentXpFeed')}</span>
            </h2>
            <select
              aria-label="Filter XP feed by category"
              value={selectedLedgerCategory}
              onChange={(e) =>
                setSelectedLedgerCategory(
                  e.target.value as 'all' | XpActivityCategory,
                )
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">{t('gamification.achievements.filterAll')}</option>
              {XP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`gamification.xpCategories.${cat}`)}
                </option>
              ))}
            </select>
          </div>

          {filteredLedger.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
              <Clock className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {t('gamification.hub.emptyXpFeed')}
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLedger.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {isHi ? tx.descriptionHi : tx.description}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t(`gamification.xpCategories.${tx.category}`)} •{' '}
                      {tx.localDateKey}
                      {tx.capAppliedNote ? ` • ${tx.capAppliedNote}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    +{tx.totalXp} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
