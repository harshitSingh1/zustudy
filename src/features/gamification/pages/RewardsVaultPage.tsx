import React, { useEffect, useState } from 'react';
import { Check, Gift, Lock, Sparkles } from 'lucide-react';
import { notify } from '@/components/ui/notify';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { useGamificationStore } from '@/store/useGamificationStore';
import type { RewardCategory } from '@/types/domain';

const REWARD_CATEGORIES: RewardCategory[] = [
  'profile_title',
  'avatar_frame',
  'avatar_accessory',
  'profile_theme',
  'study_environment',
  'showcase_slot',
];

export const RewardsVaultPage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const equipReward = useGamificationStore((s) => s.equipReward);
  const unequipReward = useGamificationStore((s) => s.unequipReward);

  const [selectedCategory, setSelectedCategory] = useState<
    'all' | RewardCategory
  >('all');

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  const filteredRewards =
    selectedCategory === 'all'
      ? evaluatedRewards
      : evaluatedRewards.filter(
          (r) => r.definition.category === selectedCategory,
        );

  const handleEquipToggle = async (rewardId: string, isEquipped: boolean) => {
    if (isEquipped) {
      await unequipReward(rewardId);
      return;
    }
    const res = await equipReward(rewardId);
    if (!res.ok && res.error) {
      notify.error(res.error);
    } else {
      notify.success(t('gamification.rewards.equipped'));
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <GamificationHeaderNav />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Gift className="h-5 w-5 text-amber-500" />
              <span>{t('gamification.rewards.title')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('gamification.rewards.subtitle')}
            </p>
          </div>
        </div>

        {/* Category Filter */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition',
              selectedCategory === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            {t('gamification.achievements.filterAll')} (
            {evaluatedRewards.length})
          </button>
          {REWARD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition',
                selectedCategory === cat
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {t(`gamification.rewards.categories.${cat}`)}
            </button>
          ))}
        </div>

        {/* Rewards Grid */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRewards.map((item) => {
            const def = item.definition;
            return (
              <div
                key={def.id}
                className={cn(
                  'flex flex-col justify-between rounded-2xl border p-4 transition',
                  item.isUnlocked
                    ? 'border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900'
                    : 'border-slate-200 bg-slate-50/60 opacity-75 dark:border-slate-800 dark:bg-slate-800/40',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-600 uppercase dark:bg-slate-800 dark:text-slate-300">
                      {t(`gamification.rewards.categories.${def.category}`)}
                    </span>
                    {item.isUnlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="h-3.5 w-3.5" />
                        {t('gamification.achievements.unlocked')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Lock className="h-3.5 w-3.5" />
                        {t('gamification.achievements.locked')}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                    {isHi ? def.nameHi : def.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {isHi ? def.descriptionHi : def.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t('gamification.rewards.requirement')}:{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {isHi
                        ? def.unlockRequirementLabelHi
                        : def.unlockRequirementLabel}
                    </span>
                  </p>

                  {!item.isUnlocked && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-sky-600"
                        style={{ width: `${item.progressPercentage}%` }}
                      />
                    </div>
                  )}

                  {item.isUnlocked && def.category !== 'showcase_slot' && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleEquipToggle(def.id, item.isEquipped)
                      }
                      className={cn(
                        'mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition',
                        item.isEquipped
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-sky-600 text-white hover:bg-sky-700',
                      )}
                    >
                      {item.isEquipped && <Check className="h-3.5 w-3.5" />}
                      <span>
                        {item.isEquipped
                          ? t('gamification.rewards.equipped')
                          : t('gamification.rewards.equip')}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
