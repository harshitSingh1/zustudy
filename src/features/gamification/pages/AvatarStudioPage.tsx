import React, { useEffect, useState } from 'react';
import { Check, Lock, Palette, RotateCcw } from 'lucide-react';
import { notify } from '@/components/ui/notify';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';
import { isAvatarItemUnlocked } from '@/services/gamification/rewardEngine';
import { useGamificationStore } from '@/store/useGamificationStore';
import type { StudentAvatarConfig } from '@/types/domain';

const BASE_STYLES: StudentAvatarConfig['baseStyle'][] = [
  'scholar',
  'innovator',
  'explorer',
  'classic',
];
const SKIN_TONES: StudentAvatarConfig['skinTone'][] = [
  'warm_ivory',
  'soft_peach',
  'golden_sand',
  'amber_bronze',
  'rich_umber',
  'deep_espresso',
];
const HAIR_STYLES: StudentAvatarConfig['hairStyle'][] = [
  'short_neat',
  'wavy_part',
  'curly_crown',
  'long_flowing',
  'bun_focus',
  'buzz_clean',
];
const HAIR_COLORS: StudentAvatarConfig['hairColor'][] = [
  'jet_black',
  'espresso_brown',
  'chestnut',
  'auburn',
  'silver_slate',
  'midnight_indigo',
];
const OUTFIT_STYLES: StudentAvatarConfig['outfitStyle'][] = [
  'hoodie',
  'academic_blazer',
  'kurta_vest',
  'crewneck',
  'varsity_jacket',
];
const OUTFIT_COLORS: StudentAvatarConfig['outfitColor'][] = [
  'cobalt',
  'emerald',
  'amber',
  'slate',
  'crimson',
  'teal',
];
const GLASSES: StudentAvatarConfig['glasses'][] = [
  'none',
  'round_frames',
  'rectangular_pro',
  'blue_light_shield',
  'scholar_gold',
];
const HEADWEAR: StudentAvatarConfig['headwear'][] = [
  'none',
  'focus_headphones',
  'scholar_cap',
  'laurel_crown',
  'warm_beanie',
];
const ACCESSORIES: StudentAvatarConfig['accessory'][] = [
  'none',
  'fountain_pen',
  'star_pin',
  'compass_badge',
  'owl_emblem',
  'grandmaster_crest',
];
const BACKGROUNDS: StudentAvatarConfig['backgroundStyle'][] = [
  'warm_paper',
  'sky_breeze',
  'mint_meadow',
  'sunset_amber',
  'starlight_navy',
  'aurora_emerald',
  'grandmaster_gold',
];
const FRAMES: StudentAvatarConfig['frameId'][] = [
  'frame_none',
  'frame_starter_ring',
  'frame_explorer_compass',
  'frame_scholar_laurel',
  'frame_master_crest',
  'frame_grandmaster_halo',
];

function formatOptionLabel(val: string): string {
  return val
    .replace(/^frame_/, '')
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export const AvatarStudioPage: React.FC = () => {
  const { t } = useTranslation();
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const savedAvatar = useGamificationStore((s) => s.profile.avatar);
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const saveAvatarCustomization = useGamificationStore(
    (s) => s.saveAvatarCustomization,
  );
  const resetAvatarToDefault = useGamificationStore(
    (s) => s.resetAvatarToDefault,
  );

  const [draft, setDraft] = useState<StudentAvatarConfig>(savedAvatar);

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  useEffect(() => {
    setDraft(savedAvatar);
  }, [savedAvatar]);

  const handleSave = async () => {
    const res = await saveAvatarCustomization(draft);
    if (!res.ok) {
      notify.error(res.error ?? t('gamification.avatar.lockedItemWarning'));
      return;
    }
    notify.success(t('gamification.avatar.savedNotice'));
  };

  const handleReset = async () => {
    const def = await resetAvatarToDefault();
    setDraft(def);
    notify.success(t('gamification.avatar.savedNotice'));
  };

  const renderOptionGroup = <K extends keyof StudentAvatarConfig>(
    label: string,
    field: K,
    options: StudentAvatarConfig[K][],
    checkLock = false,
  ) => (
    <div className="space-y-2">
      <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
        {label}
      </h3>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const isUnlocked = checkLock
            ? isAvatarItemUnlocked(String(opt), evaluatedRewards)
            : true;
          const isSelected = draft[field] === opt;
          return (
            <button
              key={String(opt)}
              type="button"
              onClick={() => {
                if (!isUnlocked) {
                  notify.error(t('gamification.avatar.lockedItemWarning'));
                  return;
                }
                setDraft((prev) => ({ ...prev, [field]: opt }));
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                isSelected
                  ? 'border-sky-600 bg-sky-600 text-white shadow-2xs'
                  : isUnlocked
                    ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-900',
              )}
            >
              {!isUnlocked && <Lock className="h-3 w-3" />}
              <span>{formatOptionLabel(String(opt))}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-10">
      <GamificationHeaderNav />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Live Preview Panel */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
              <Palette className="h-3.5 w-3.5" />
              {t('gamification.avatar.livePreview')}
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
              {t('gamification.avatar.title')}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('gamification.avatar.subtitle')}
            </p>
          </div>

          <div className="my-8 flex items-center justify-center">
            <StudentAvatarRenderer config={draft} size="xl" />
          </div>

          <div className="flex w-full flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void handleSave()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
            >
              <Check className="h-4 w-4" />
              <span>{t('gamification.avatar.saveAvatar')}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleReset()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t('gamification.avatar.resetDefault')}</span>
            </button>
          </div>
        </div>

        {/* Customization Controls */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          {renderOptionGroup(
            t('gamification.avatar.baseStyle'),
            'baseStyle',
            BASE_STYLES,
          )}
          {renderOptionGroup(
            t('gamification.avatar.skinTone'),
            'skinTone',
            SKIN_TONES,
          )}
          {renderOptionGroup(
            t('gamification.avatar.hairStyle'),
            'hairStyle',
            HAIR_STYLES,
          )}
          {renderOptionGroup(
            t('gamification.avatar.hairColor'),
            'hairColor',
            HAIR_COLORS,
          )}
          {renderOptionGroup(
            t('gamification.avatar.outfitStyle'),
            'outfitStyle',
            OUTFIT_STYLES,
          )}
          {renderOptionGroup(
            t('gamification.avatar.outfitColor'),
            'outfitColor',
            OUTFIT_COLORS,
          )}
          {renderOptionGroup(
            t('gamification.avatar.glasses'),
            'glasses',
            GLASSES,
          )}
          {renderOptionGroup(
            t('gamification.avatar.headwear'),
            'headwear',
            HEADWEAR,
          )}
          {renderOptionGroup(
            t('gamification.avatar.accessory'),
            'accessory',
            ACCESSORIES,
            true,
          )}
          {renderOptionGroup(
            t('gamification.avatar.background'),
            'backgroundStyle',
            BACKGROUNDS,
          )}
          {renderOptionGroup(
            t('gamification.avatar.frame'),
            'frameId',
            FRAMES,
            true,
          )}
        </div>
      </div>
    </div>
  );
};
