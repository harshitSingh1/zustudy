import React from 'react';
import { Award, Sparkles, Trophy, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useGamificationStore } from '@/store/useGamificationStore';

export const LevelUpCelebrationDialog: React.FC = () => {
  const { t, language } = useTranslation();
  const isHi = language === 'hi';
  const celebration = useGamificationStore((s) => s.pendingLevelUpCelebration);
  const celebrationsEnabled = useGamificationStore(
    (s) => s.profile.preferences.celebrationsEnabled,
  );
  const acknowledgeLevelUp = useGamificationStore((s) => s.acknowledgeLevelUp);

  if (!celebration || !celebrationsEnabled) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-up-modal-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-amber-300/60 bg-white p-6 shadow-2xl dark:border-amber-500/40 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => void acknowledgeLevelUp()}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          aria-label="Close level up celebration"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-500/30">
            <Trophy className="h-8 w-8" />
          </div>

          <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            {t('gamification.levelUpModal.congratulations')}
          </span>

          <h2
            id="level-up-modal-title"
            className="mt-2 text-2xl font-bold text-slate-900 dark:text-white"
          >
            {t('gamification.hub.levelLabel')} {celebration.newLevel}!
          </h2>

          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t('gamification.levelUpModal.reachedLevel')}{' '}
            <span className="font-semibold text-sky-600 dark:text-sky-400">
              {isHi ? celebration.newRank.nameHi : celebration.newRank.name}
            </span>
          </p>

          {celebration.newlyUnlockedRewards.length > 0 && (
            <div className="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                {t('gamification.levelUpModal.newRewardsUnlocked')}
              </p>
              <ul className="mt-2 space-y-2">
                {celebration.newlyUnlockedRewards.map((reward) => (
                  <li
                    key={reward.id}
                    className="flex items-center gap-2.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                  >
                    <Award className="h-4 w-4 shrink-0 text-amber-500" />
                    <span>{isHi ? reward.nameHi : reward.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={() => void acknowledgeLevelUp()}
            className="mt-6 w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
          >
            {t('gamification.levelUpModal.keepStudying')}
          </button>
        </div>
      </div>
    </div>
  );
};
