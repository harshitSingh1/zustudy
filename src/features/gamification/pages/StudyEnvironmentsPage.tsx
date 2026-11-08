import React, { useEffect, useState } from 'react';
import { Check, Eye, Lock, Mountain } from 'lucide-react';
import { notify } from '@/components/ui/notify';
import { AmbientSoundController } from '@/features/gamification/components/AmbientSoundController';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import {
  isEnvironmentUnlocked,
  VIRTUAL_STUDY_ENVIRONMENTS,
} from '@/services/gamification/rewardEngine';
import { useGamificationStore } from '@/store/useGamificationStore';
import type { VirtualStudyEnvironmentDefinition } from '@/types/domain';

export const StudyEnvironmentsPage: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const equippedEnvironmentId = useGamificationStore(
    (s) => s.profile.equippedEnvironmentId,
  );
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const equipStudyEnvironment = useGamificationStore(
    (s) => s.equipStudyEnvironment,
  );
  const getActiveEnvironment = useGamificationStore(
    (s) => s.getActiveEnvironment,
  );

  const [previewEnv, setPreviewEnv] =
    useState<VirtualStudyEnvironmentDefinition>(getActiveEnvironment());

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  const handleApply = async (env: VirtualStudyEnvironmentDefinition) => {
    const res = await equipStudyEnvironment(env.id);
    if (!res.ok) {
      notify.error(res.error ?? 'Locked environment');
      return;
    }
    setPreviewEnv(env);
    notify.success(t('gamification.environments.currentlyApplied'));
  };

  return (
    <div className="space-y-6 pb-10">
      <GamificationHeaderNav />

      {/* Atmospheric Live Preview */}
      <div
        className={cn(
          'rounded-2xl border p-6 shadow-sm transition-all duration-300',
          previewEnv.lightSurfaceClass,
          previewEnv.darkSurfaceClass,
        )}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
                  previewEnv.accentBadgeClass,
                )}
              >
                <Mountain className="h-3.5 w-3.5" />
                {isHi ? previewEnv.nameHi : previewEnv.name}
              </span>
              {previewEnv.atmosphereTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white/60 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
            <h2 className="mt-2 text-xl font-bold">
              {isHi ? previewEnv.subtitleHi : previewEnv.subtitle}
            </h2>
            <p className="mt-1 max-w-2xl text-xs opacity-85 sm:text-sm">
              {isHi ? previewEnv.descriptionHi : previewEnv.description}
            </p>
          </div>

          <AmbientSoundController
            defaultPreset={previewEnv.ambientSoundPreset}
          />
        </div>
      </div>

      {/* Environments Catalogue */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('gamification.environments.title')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('gamification.environments.subtitle')}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {VIRTUAL_STUDY_ENVIRONMENTS.map((env) => {
            const isUnlocked = isEnvironmentUnlocked(env.id, evaluatedRewards);
            const isEquipped = equippedEnvironmentId === env.id;

            return (
              <div
                key={env.id}
                className={cn(
                  'flex flex-col justify-between rounded-2xl border p-5 transition',
                  env.lightSurfaceClass,
                  env.darkSurfaceClass,
                  isEquipped && 'ring-2 ring-sky-500',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-bold',
                        env.accentBadgeClass,
                      )}
                    >
                      {isHi ? env.nameHi : env.name}
                    </span>
                    {isUnlocked ? (
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        {t('gamification.achievements.unlocked')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <Lock className="h-3.5 w-3.5" />
                        {t('gamification.achievements.locked')}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm font-semibold">
                    {isHi ? env.subtitleHi : env.subtitle}
                  </p>
                  <p className="mt-1 text-xs opacity-80">
                    {isHi ? env.descriptionHi : env.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-300/50 pt-3 dark:border-slate-700/50">
                  <span className="text-[11px] font-medium opacity-80">
                    {isHi
                      ? env.unlockRequirementLabelHi
                      : env.unlockRequirementLabel}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewEnv(env)}
                      className="inline-flex items-center gap-1 rounded-xl bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs hover:bg-white dark:bg-slate-800/80 dark:text-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>

                    {isUnlocked && (
                      <button
                        type="button"
                        onClick={() => void handleApply(env)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition',
                          isEquipped
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-sky-600 hover:bg-sky-700',
                        )}
                      >
                        {isEquipped && <Check className="h-3.5 w-3.5" />}
                        <span>
                          {isEquipped
                            ? t('gamification.environments.currentlyApplied')
                            : t('gamification.environments.applyEnvironment')}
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
    </div>
  );
};
