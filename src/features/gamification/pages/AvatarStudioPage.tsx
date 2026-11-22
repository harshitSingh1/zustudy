import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  ExternalLink,
  Frame,
  Glasses,
  Lock,
  RotateCcw,
  Scissors,
  Shirt,
  Sparkles,
  User,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { ProBadge } from '@/components/membership/ProBadge';
import { notify } from '@/components/ui/notify';
import { GamificationHeaderNav } from '@/features/gamification/components/GamificationHeaderNav';
import {
  BG_GRADIENTS,
  FRAME_STYLES,
  HAIR_FILLS,
  OUTFIT_FILLS,
  SKIN_FILLS,
  StudentAvatarRenderer,
} from '@/features/gamification/components/StudentAvatarRenderer';
import { getLocalizedRewardCopy } from '@/features/gamification/components/GamificationArtwork3D';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils';
import {
  createDefaultAvatarConfig,
  hasProAvatarCosmeticsInConfig,
  isAvatarItemUnlocked,
  isProAvatarCosmeticOption,
  REWARD_CATALOGUE,
} from '@/services/gamification/rewardEngine';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import type { StudentAvatarConfig } from '@/types/domain';

type StudioGroupId =
  | 'character'
  | 'appearance'
  | 'outfit'
  | 'accessories'
  | 'frame_bg';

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
  'pro_cyber_fade',
  'pro_royal_waves',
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
  'pro_commander_coat',
  'pro_astronaut_suit',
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
  'cosmic_aura',
  'starlight_particles',
  'royal_scholar_brooch',
];
const BACKGROUNDS: StudentAvatarConfig['backgroundStyle'][] = [
  'warm_paper',
  'sky_breeze',
  'mint_meadow',
  'sunset_amber',
  'starlight_navy',
  'aurora_emerald',
  'grandmaster_gold',
  'cosmic_odyssey',
  'neon_synthwave',
];
const FRAMES: StudentAvatarConfig['frameId'][] = [
  'frame_none',
  'frame_starter_ring',
  'frame_explorer_compass',
  'frame_scholar_laurel',
  'frame_master_crest',
  'frame_grandmaster_halo',
  'frame_cosmic_nebula',
  'frame_diamond_prism',
  'frame_neon_cyber',
  'frame_golden_elite',
];

function isSameAvatarConfig(
  a: StudentAvatarConfig,
  b: StudentAvatarConfig,
): boolean {
  return (
    a.baseStyle === b.baseStyle &&
    a.skinTone === b.skinTone &&
    a.hairStyle === b.hairStyle &&
    a.hairColor === b.hairColor &&
    a.outfitStyle === b.outfitStyle &&
    a.outfitColor === b.outfitColor &&
    a.glasses === b.glasses &&
    a.headwear === b.headwear &&
    a.accessory === b.accessory &&
    a.backgroundStyle === b.backgroundStyle &&
    a.frameId === b.frameId
  );
}

/** Miniature SVG preview for hairstyles */
const HairThumbnailSvg: React.FC<{
  style: StudentAvatarConfig['hairStyle'];
  color: string;
}> = ({ style, color }) => (
  <svg viewBox="0 0 64 48" className="h-9 w-11 shrink-0" aria-hidden="true">
    <circle cx="32" cy="30" r="13" fill="#EAC096" opacity="0.55" />
    {style === 'buzz_clean' && (
      <path d="M18 26 C18 14, 46 14, 46 26 C46 20, 18 20, 18 26 Z" fill={color} />
    )}
    {style === 'short_neat' && (
      <path
        d="M16 28 C15 12, 49 12, 48 28 C45 19, 37 17, 32 17 C26 17, 19 20, 16 28 Z"
        fill={color}
      />
    )}
    {style === 'wavy_part' && (
      <path
        d="M15 30 C14 11, 50 11, 49 30 C46 20, 36 16, 27 18 C21 20, 17 23, 15 30 Z"
        fill={color}
      />
    )}
    {style === 'curly_crown' && (
      <g fill={color}>
        <circle cx="21" cy="18" r="6" />
        <circle cx="28" cy="15" r="7" />
        <circle cx="36" cy="15" r="7" />
        <circle cx="43" cy="18" r="6" />
        <circle cx="17" cy="24" r="5" />
        <circle cx="47" cy="24" r="5" />
      </g>
    )}
    {style === 'long_flowing' && (
      <path
        d="M14 26 C14 10, 50 10, 50 26 L52 44 C46 44, 45 34, 45 27 C42 18, 22 18, 19 27 C19 34, 18 44, 12 44 Z"
        fill={color}
      />
    )}
    {style === 'bun_focus' && (
      <g fill={color}>
        <circle cx="32" cy="9" r="6.5" />
        <path d="M16 28 C15 13, 49 13, 48 28 C44 19, 20 19, 16 28 Z" />
      </g>
    )}
    {style === 'pro_cyber_fade' && (
      <path
        d="M17 26 C16 11, 34 7, 48 21 C44 17, 23 17, 17 26 Z"
        fill={color}
      />
    )}
    {style === 'pro_royal_waves' && (
      <path
        d="M14 29 C13 11, 51 11, 50 29 C46 18, 36 16, 32 17 C28 16, 18 18, 14 29 Z"
        fill={color}
      />
    )}
  </svg>
);

/** Miniature SVG preview for outfits */
const OutfitThumbnailSvg: React.FC<{
  style: StudentAvatarConfig['outfitStyle'];
  colors: { primary: string; accent: string; deep: string };
}> = ({ style, colors }) => (
  <svg viewBox="0 0 64 44" className="h-9 w-11 shrink-0" aria-hidden="true">
    {style === 'hoodie' && (
      <g>
        <path d="M10 40 C12 16, 52 16, 54 40 Z" fill={colors.primary} />
        <path
          d="M22 18 L32 30 L42 18"
          fill="none"
          stroke={colors.accent}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line x1="28" y1="26" x2="28" y2="36" stroke="#FFF" strokeWidth="1.8" />
        <line x1="36" y1="26" x2="36" y2="36" stroke="#FFF" strokeWidth="1.8" />
      </g>
    )}
    {style === 'academic_blazer' && (
      <g>
        <path d="M10 40 C12 16, 52 16, 54 40 Z" fill={colors.primary} />
        <polygon points="24,17 32,38 40,17" fill="#F8FAFC" />
        <polygon points="30,20 34,20 33,38 31,38" fill={colors.accent} />
      </g>
    )}
    {style === 'kurta_vest' && (
      <g>
        <path d="M10 40 C12 16, 52 16, 54 40 Z" fill={colors.primary} />
        <path
          d="M22 17 L32 26 L42 17 L42 40 L22 40 Z"
          fill={colors.accent}
          opacity="0.4"
        />
        <line x1="32" y1="24" x2="32" y2="38" stroke="#FEF3C7" strokeWidth="2" />
      </g>
    )}
    {style === 'varsity_jacket' && (
      <g>
        <path d="M10 40 C12 16, 52 16, 54 40 Z" fill={colors.primary} />
        <path d="M10 40 C12 24, 18 19, 23 18 L23 40 Z" fill="#F8FAFC" />
        <path d="M54 40 C52 24, 46 19, 41 18 L41 40 Z" fill="#F8FAFC" />
        <circle cx="32" cy="28" r="1.8" fill="#F8FAFC" />
        <circle cx="32" cy="34" r="1.8" fill="#F8FAFC" />
      </g>
    )}
    {(style === 'crewneck' ||
      style === 'pro_commander_coat' ||
      style === 'pro_astronaut_suit') && (
      <g>
        <path d="M10 40 C12 16, 52 16, 54 40 Z" fill={colors.primary} />
        <path
          d="M22 18 Q32 26 42 18"
          fill="none"
          stroke={colors.accent}
          strokeWidth="3.5"
        />
      </g>
    )}
  </svg>
);

export const AvatarStudioPage: React.FC = () => {
  const { t, language } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const savedAvatar = useGamificationStore((s) => s.profile.avatar);
  const evaluatedRewards = useGamificationStore((s) => s.evaluatedRewards);
  const saveAvatarCustomization = useGamificationStore(
    (s) => s.saveAvatarCustomization,
  );
  const resetAvatarToDefault = useGamificationStore(
    (s) => s.resetAvatarToDefault,
  );
  const effectiveTier = useMembershipStore((s) => s.effectiveTier);
  const openProDialog = useMembershipStore((s) => s.openProDialog);
  const isProUser = effectiveTier === 'pro';

  const [draft, setDraft] = useState<StudentAvatarConfig>(savedAvatar);
  const [expandedGroup, setExpandedGroup] =
    useState<StudioGroupId>('character');
  const [isSaving, setIsSaving] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    void hydrateAndSync();
  }, [hydrateAndSync]);

  useEffect(() => {
    setDraft(savedAvatar);
  }, [savedAvatar]);

  const hasUnsavedChanges = useMemo(
    () => !isSameAvatarConfig(draft, savedAvatar),
    [draft, savedAvatar],
  );

  const isPreviewingProCosmetic = useMemo(
    () => !isProUser && hasProAvatarCosmeticsInConfig(draft),
    [isProUser, draft],
  );

  const resetProPreviewItems = () => {
    setDraft((prev) => ({
      ...prev,
      hairStyle: isProAvatarCosmeticOption('hairStyle', prev.hairStyle)
        ? savedAvatar.hairStyle
        : prev.hairStyle,
      outfitStyle: isProAvatarCosmeticOption('outfitStyle', prev.outfitStyle)
        ? savedAvatar.outfitStyle
        : prev.outfitStyle,
      accessory: isProAvatarCosmeticOption('accessory', prev.accessory)
        ? savedAvatar.accessory
        : prev.accessory,
      backgroundStyle: isProAvatarCosmeticOption(
        'backgroundStyle',
        prev.backgroundStyle,
      )
        ? savedAvatar.backgroundStyle
        : prev.backgroundStyle,
      frameId: isProAvatarCosmeticOption('frameId', prev.frameId)
        ? savedAvatar.frameId
        : prev.frameId,
    }));
  };

  const isDefaultStarterLook = useMemo(
    () => isSameAvatarConfig(draft, createDefaultAvatarConfig()),
    [draft],
  );

  const getOptionLabel = <K extends keyof StudentAvatarConfig>(
    field: K,
    val: StudentAvatarConfig[K],
  ): string => {
    return t(`gamification.avatar.opt.${String(field)}.${String(val)}`);
  };

  const getLockedRewardRequirement = (assetKey: string): string => {
    const rewardDef = REWARD_CATALOGUE.find((r) => r.assetKey === assetKey);
    if (!rewardDef) return t('gamification.avatar.lockedItemWarning');
    const copy = getLocalizedRewardCopy(rewardDef, language);
    return copy.requirementLabel;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await saveAvatarCustomization(draft);
      if (!res.ok) {
        notify.error(res.error ?? t('gamification.avatar.lockedItemWarning'));
        return;
      }
      if (res.pendingSync) {
        notify.info(
          'Avatar saved on this device. Cloud sync is still pending; check your connection before switching browsers.',
        );
      } else {
        notify.success(t('gamification.avatar.savedNotice'));
      }
    } finally {
      setIsSaving(false);
    }
  };

  const executeResetToDefault = async () => {
    setShowResetConfirm(false);
    const def = await resetAvatarToDefault();
    setDraft(def);
    notify.success(t('gamification.avatar.resetNotice'));
  };

  const handleResetClick = () => {
    if (hasUnsavedChanges || !isDefaultStarterLook) {
      setShowResetConfirm(true);
      return;
    }
    void executeResetToDefault();
  };

  const stageBgColors =
    BG_GRADIENTS[draft.backgroundStyle] ?? BG_GRADIENTS.sky_breeze;
  const activeHairHex = HAIR_FILLS[draft.hairColor] ?? HAIR_FILLS.jet_black;
  const activeOutfitColors =
    OUTFIT_FILLS[draft.outfitColor] ?? OUTFIT_FILLS.cobalt;

  const toggleGroup = (groupId: StudioGroupId) => {
    setExpandedGroup(groupId);
  };

  return (
    <PageContainer className="space-y-6 pb-12" data-testid="avatar-studio-page">
      <GamificationHeaderNav hideBanner />

      {/* 1. AVATAR STUDIO HEADER */}
      <header
        data-testid="avatar-studio-header"
        className="relative overflow-hidden rounded-3xl border-2 border-slate-900/15 dark:border-white/15 bg-gradient-to-br from-sky-50 via-indigo-50/70 to-violet-50/80 dark:from-[#111A2D] dark:via-indigo-950/50 dark:to-[#151F36] p-5 sm:p-6 shadow-[0_12px_32px_rgba(15,23,42,0.06)]"
      >
        <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-sky-400/20 dark:bg-sky-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-violet-400/20 dark:bg-violet-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-sky-700 dark:text-sky-300">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>{t('gamification.avatar.livePreview')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary">
              {t('gamification.avatar.title')}
            </h1>
            <p className="text-sm text-text-secondary">
              {t('gamification.avatar.subtitle')}
            </p>
          </div>

          {/* Essential Header Actions: Save Avatar + Reset to Default */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              data-testid="avatar-save-status-badge"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black',
                hasUnsavedChanges
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {hasUnsavedChanges
                  ? t('gamification.avatar.unsavedChangesBadge')
                  : t('gamification.avatar.allChangesSavedBadge')}
              </span>
            </span>

            <button
              type="button"
              onClick={handleResetClick}
              data-testid="avatar-reset-button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-background px-3.5 py-2 text-xs font-bold text-text-primary transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t('gamification.avatar.resetDefault')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving}
              data-testid="avatar-save-button"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900/20 dark:border-amber-300 bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-black text-slate-950 shadow-[3px_3px_0px_rgba(15,23,42,1)] transition-all disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              <span>
                {isSaving
                  ? t('gamification.avatar.savingAvatar')
                  : t('gamification.avatar.saveAvatar')}
              </span>
            </button>
          </div>
        </div>

        {/* Inline Reset Confirmation Bar */}
        <AnimatePresence>
          {showResetConfirm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              data-testid="avatar-reset-confirm-dialog"
              className="relative z-10 mt-4 overflow-hidden rounded-2xl border-2 border-amber-500/50 bg-white/95 dark:bg-[#111A2D] p-4 shadow-md"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-black text-text-primary">
                    {t('gamification.avatar.resetConfirmTitle')}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {t('gamification.avatar.resetConfirmDesc')}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    data-testid="avatar-reset-cancel-btn"
                    className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-bold text-text-secondary hover:text-text-primary"
                  >
                    {t('gamification.avatar.resetConfirmCancel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void executeResetToDefault()}
                    data-testid="avatar-reset-confirm-btn"
                    className="rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-xs font-black text-white shadow-xs"
                  >
                    {t('gamification.avatar.resetConfirmYes')}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. TWO-PANEL STUDIO WORKSPACE (LEFT: LIVE STAGE, RIGHT: COLLAPSIBLE CUSTOMIZATION) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: LIVE CHARACTER PREVIEW STAGE */}
        <section
          data-testid="avatar-live-preview-stage"
          className="lg:col-span-5 lg:sticky lg:top-6 rounded-3xl border-2 border-slate-900/15 dark:border-white/15 bg-surface p-6 shadow-sm flex flex-col items-center text-center"
        >
          {/* Interactive 3D-Style Character Pedestal Stage */}
          <div
            className="relative w-full overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 p-6 sm:p-8 flex flex-col items-center justify-center min-h-[320px] transition-colors duration-300"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${stageBgColors[0]} 0%, ${stageBgColors[1]} 100%)`,
            }}
          >
            {/* Subtle Ambient Geometric Stage Rings */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,rgba(255,255,255,0.45),transparent_65%)]" />
            <div className="pointer-events-none absolute bottom-5 h-7 w-48 rounded-full bg-slate-950/20 blur-md" />
            <div className="pointer-events-none absolute bottom-4 h-4 w-44 rounded-full border-2 border-white/50 bg-white/25 backdrop-blur-xs" />

            {/* Floating / Breathing Character with Hover Tilt */}
            <motion.div
              key={`${draft.baseStyle}-${draft.outfitStyle}-${draft.hairStyle}-${draft.frameId}-${draft.accessory}`}
              initial={
                prefersReducedMotion ? false : { scale: 0.96, opacity: 0.9 }
              }
              animate={
                prefersReducedMotion
                  ? { scale: 1, opacity: 1 }
                  : { scale: 1, opacity: 1, y: [0, -5, 0] }
              }
              transition={{
                scale: { duration: 0.2 },
                y: {
                  duration: 3.8,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
              }}
              whileHover={
                prefersReducedMotion
                  ? undefined
                  : { scale: 1.03, rotate: -1.5 }
              }
              className="relative z-10 my-2"
            >
              <StudentAvatarRenderer
                config={draft}
                size="2xl"
                className="shadow-2xl ring-4 ring-white/40 dark:ring-slate-900/40"
              />
            </motion.div>
          </div>

          {/* Active Loadout Summary Chips */}
          <div className="mt-5 w-full space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-text-primary">
                {getOptionLabel('baseStyle', draft.baseStyle)}
              </span>
              <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-text-primary">
                {getOptionLabel('hairStyle', draft.hairStyle)}
              </span>
              <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold text-text-primary">
                {getOptionLabel('outfitStyle', draft.outfitStyle)}
              </span>
              {draft.accessory !== 'none' && (
                <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-black text-amber-800 dark:text-amber-300">
                  {getOptionLabel('accessory', draft.accessory)}
                </span>
              )}
              {draft.frameId !== 'frame_none' && (
                <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-black text-sky-800 dark:text-sky-300">
                  {getOptionLabel('frameId', draft.frameId)}
                </span>
              )}
            </div>

            {hasUnsavedChanges && (
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setDraft(savedAvatar)}
                  data-testid="avatar-revert-unsaved-btn"
                  className="text-xs font-bold text-text-secondary hover:text-text-primary underline underline-offset-4"
                >
                  {t('gamification.avatar.discardChangesAction')}
                </button>
              </div>
            )}

            {isPreviewingProCosmetic && (
              <div
                data-testid="avatar-pro-preview-banner"
                className="mt-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-900 dark:text-amber-200">
                    {t('membership.avatar.previewNoticeTitle')}
                  </span>
                  <ProBadge size="sm" />
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-amber-900/85 dark:text-amber-100/85">
                  {t('membership.avatar.previewNoticeDesc')}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="avatar-pro-explore-btn"
                    onClick={() => openProDialog('pro_cosmetics')}
                    className="rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-black text-slate-950 hover:bg-amber-400 transition-colors"
                  >
                    {t('membership.cta.explorePro')}
                  </button>
                  <button
                    type="button"
                    data-testid="avatar-pro-reset-preview-btn"
                    onClick={resetProPreviewItems}
                    className="rounded-xl border border-amber-500/40 bg-surface px-2.5 py-1.5 text-[11px] font-bold text-text-primary hover:bg-background transition-colors"
                  >
                    {t('membership.avatar.resetProPreview')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: 5 COLLAPSIBLE CUSTOMIZATION GROUPS */}
        <section
          data-testid="avatar-customization-groups"
          className="lg:col-span-7 space-y-3.5"
        >
          {/* GROUP 1: CHARACTER (Character Base + Skin Tone) */}
          <div
            data-testid="avatar-group-character"
            className="overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 bg-surface shadow-2xs"
          >
            <button
              type="button"
              onClick={() => toggleGroup('character')}
              aria-expanded={expandedGroup === 'character'}
              data-testid="avatar-group-trigger-character"
              className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-background/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-text-primary">
                    {t('gamification.avatar.groupCharacter')}
                  </h2>
                  <p className="text-xs text-text-secondary">
                    {t('gamification.avatar.groupCharacterSub')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-block rounded-lg bg-background px-2.5 py-1 text-xs font-bold text-text-secondary border border-border">
                  {getOptionLabel('baseStyle', draft.baseStyle)} •{' '}
                  {getOptionLabel('skinTone', draft.skinTone)}
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-text-secondary transition-transform duration-200',
                    expandedGroup === 'character' && 'rotate-180',
                  )}
                />
              </div>
            </button>

            {expandedGroup === 'character' && (
              <div className="border-t border-border p-4 sm:p-5 space-y-6 bg-background/40">
                {/* A. Character Base */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.baseStyle')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {BASE_STYLES.map((style) => {
                      const isSelected = draft.baseStyle === style;
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, baseStyle: style }))
                          }
                          data-testid={`avatar-opt-baseStyle-${style}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'group flex flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center transition-all',
                            isSelected
                              ? 'border-sky-500 bg-sky-500/10 dark:bg-sky-500/15 shadow-xs'
                              : 'border-border bg-surface hover:border-slate-400/60',
                          )}
                        >
                          <StudentAvatarRenderer
                            config={{
                              ...draft,
                              baseStyle: style,
                              frameId: 'frame_none',
                            }}
                            size="md"
                          />
                          <div>
                            <div className="text-xs font-black text-text-primary">
                              {getOptionLabel('baseStyle', style)}
                            </div>
                            <div className="text-[10px] text-text-secondary line-clamp-1 mt-0.5">
                              {t(
                                `gamification.avatar.opt.baseStyleDesc.${style}`,
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* B. Skin Tone */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.skinTone')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {SKIN_TONES.map((tone) => {
                      const isSelected = draft.skinTone === tone;
                      const fill = SKIN_FILLS[tone];
                      return (
                        <button
                          key={tone}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, skinTone: tone }))
                          }
                          data-testid={`avatar-opt-skinTone-${tone}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all',
                            isSelected
                              ? 'border-sky-500 bg-sky-500/10 dark:bg-sky-500/15 font-black'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold',
                          )}
                        >
                          <span
                            className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-900/20 shadow-inner"
                            style={{
                              background: `radial-gradient(circle at 35% 30%, ${fill.highlight}, ${fill.base} 60%, ${fill.shadow} 100%)`,
                            }}
                          />
                          <span className="text-xs text-text-primary truncate">
                            {getOptionLabel('skinTone', tone)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* GROUP 2: APPEARANCE (Hair Style + Hair Color) */}
          <div
            data-testid="avatar-group-appearance"
            className="overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 bg-surface shadow-2xs"
          >
            <button
              type="button"
              onClick={() => toggleGroup('appearance')}
              aria-expanded={expandedGroup === 'appearance'}
              data-testid="avatar-group-trigger-appearance"
              className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-background/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
                  <Scissors className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-text-primary">
                    {t('gamification.avatar.groupAppearance')}
                  </h2>
                  <p className="text-xs text-text-secondary">
                    {t('gamification.avatar.groupAppearanceSub')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-block rounded-lg bg-background px-2.5 py-1 text-xs font-bold text-text-secondary border border-border">
                  {getOptionLabel('hairStyle', draft.hairStyle)} •{' '}
                  {getOptionLabel('hairColor', draft.hairColor)}
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-text-secondary transition-transform duration-200',
                    expandedGroup === 'appearance' && 'rotate-180',
                  )}
                />
              </div>
            </button>

            {expandedGroup === 'appearance' && (
              <div className="border-t border-border p-4 sm:p-5 space-y-6 bg-background/40">
                {/* C. Hair Style */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.hairStyle')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {HAIR_STYLES.map((style) => {
                      const isSelected = draft.hairStyle === style;
                      const isProOpt = isProAvatarCosmeticOption(
                        'hairStyle',
                        style,
                      );
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, hairStyle: style }))
                          }
                          data-testid={`avatar-opt-hairStyle-${style}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border-2 p-2.5 text-left transition-all',
                            isSelected
                              ? 'border-violet-500 bg-violet-500/10 dark:bg-violet-500/15 font-black'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold',
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <HairThumbnailSvg
                              style={style}
                              color={activeHairHex}
                            />
                            <span className="text-xs text-text-primary truncate">
                              {getOptionLabel('hairStyle', style)}
                            </span>
                          </div>
                          {isProOpt && <ProBadge size="sm" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* D. Hair Color */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.hairColor')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {HAIR_COLORS.map((color) => {
                      const isSelected = draft.hairColor === color;
                      const hex = HAIR_FILLS[color];
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, hairColor: color }))
                          }
                          data-testid={`avatar-opt-hairColor-${color}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all',
                            isSelected
                              ? 'border-violet-500 bg-violet-500/10 dark:bg-violet-500/15 font-black'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold',
                          )}
                        >
                          <span
                            className="h-6 w-6 shrink-0 rounded-full border-2 border-white/30 shadow-xs"
                            style={{ backgroundColor: hex }}
                          />
                          <span className="text-xs text-text-primary truncate">
                            {getOptionLabel('hairColor', color)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* GROUP 3: OUTFIT (Study Outfit + Outfit Accent) */}
          <div
            data-testid="avatar-group-outfit"
            className="overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 bg-surface shadow-2xs"
          >
            <button
              type="button"
              onClick={() => toggleGroup('outfit')}
              aria-expanded={expandedGroup === 'outfit'}
              data-testid="avatar-group-trigger-outfit"
              className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-background/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <Shirt className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-text-primary">
                    {t('gamification.avatar.groupOutfit')}
                  </h2>
                  <p className="text-xs text-text-secondary">
                    {t('gamification.avatar.groupOutfitSub')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-block rounded-lg bg-background px-2.5 py-1 text-xs font-bold text-text-secondary border border-border">
                  {getOptionLabel('outfitStyle', draft.outfitStyle)} •{' '}
                  {getOptionLabel('outfitColor', draft.outfitColor)}
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-text-secondary transition-transform duration-200',
                    expandedGroup === 'outfit' && 'rotate-180',
                  )}
                />
              </div>
            </button>

            {expandedGroup === 'outfit' && (
              <div className="border-t border-border p-4 sm:p-5 space-y-6 bg-background/40">
                {/* E. Study Outfit */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.outfitStyle')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {OUTFIT_STYLES.map((style) => {
                      const isSelected = draft.outfitStyle === style;
                      const isProOpt = isProAvatarCosmeticOption(
                        'outfitStyle',
                        style,
                      );
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              outfitStyle: style,
                            }))
                          }
                          data-testid={`avatar-opt-outfitStyle-${style}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border-2 p-2.5 text-left transition-all',
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15 font-black'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold',
                          )}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <OutfitThumbnailSvg
                              style={style}
                              colors={activeOutfitColors}
                            />
                            <span className="text-xs text-text-primary truncate">
                              {getOptionLabel('outfitStyle', style)}
                            </span>
                          </div>
                          {isProOpt && <ProBadge size="sm" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* F. Outfit Accent */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.outfitColor')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {OUTFIT_COLORS.map((color) => {
                      const isSelected = draft.outfitColor === color;
                      const fill = OUTFIT_FILLS[color];
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              outfitColor: color,
                            }))
                          }
                          data-testid={`avatar-opt-outfitColor-${color}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all',
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15 font-black'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold',
                          )}
                        >
                          <span
                            className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-900/15 shadow-xs"
                            style={{
                              background: `linear-gradient(135deg, ${fill.primary} 55%, ${fill.accent} 100%)`,
                            }}
                          />
                          <span className="text-xs text-text-primary truncate">
                            {getOptionLabel('outfitColor', color)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* GROUP 4: ACCESSORIES (Eyewear, Headwear & Audio, Unlocked Emblem / Pin) */}
          <div
            data-testid="avatar-group-accessories"
            className="overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 bg-surface shadow-2xs"
          >
            <button
              type="button"
              onClick={() => toggleGroup('accessories')}
              aria-expanded={expandedGroup === 'accessories'}
              data-testid="avatar-group-trigger-accessories"
              className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-background/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <Glasses className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-text-primary">
                    {t('gamification.avatar.groupAccessories')}
                  </h2>
                  <p className="text-xs text-text-secondary">
                    {t('gamification.avatar.groupAccessoriesSub')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-text-secondary transition-transform duration-200',
                    expandedGroup === 'accessories' && 'rotate-180',
                  )}
                />
              </div>
            </button>

            {expandedGroup === 'accessories' && (
              <div className="border-t border-border p-4 sm:p-5 space-y-6 bg-background/40">
                {/* G. Eyewear */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.glasses')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {GLASSES.map((opt) => {
                      const isSelected = draft.glasses === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, glasses: opt }))
                          }
                          data-testid={`avatar-opt-glasses-${opt}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-xs transition-all',
                            isSelected
                              ? 'border-amber-500 bg-amber-500/15 font-black text-text-primary'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold text-text-primary',
                          )}
                        >
                          <span className="truncate">
                            {getOptionLabel('glasses', opt)}
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* H. Headwear & Audio */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.headwear')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {HEADWEAR.map((opt) => {
                      const isSelected = draft.headwear === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, headwear: opt }))
                          }
                          data-testid={`avatar-opt-headwear-${opt}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-xs transition-all',
                            isSelected
                              ? 'border-amber-500 bg-amber-500/15 font-black text-text-primary'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold text-text-primary',
                          )}
                        >
                          <span className="truncate">
                            {getOptionLabel('headwear', opt)}
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* I. Unlocked Emblem / Pin (Progression Cosmetics) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                      {t('gamification.avatar.accessory')}
                    </label>
                    <Link
                      to={ROUTES.gamificationRewards}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <span>{t('gamification.avatar.viewInVaultLink')}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ACCESSORIES.map((opt) => {
                      const isProOpt = isProAvatarCosmeticOption(
                        'accessory',
                        opt,
                      );
                      const isUnlocked = isAvatarItemUnlocked(
                        opt,
                        evaluatedRewards,
                      );
                      const canPreviewOrEquip = isUnlocked || isProOpt;
                      const isSelected = draft.accessory === opt;
                      const reqLabel = !isUnlocked
                        ? getLockedRewardRequirement(opt)
                        : null;

                      return (
                        <button
                          key={opt}
                          type="button"
                          title={reqLabel ?? getOptionLabel('accessory', opt)}
                          onClick={() => {
                            if (!canPreviewOrEquip) {
                              notify.error(
                                `${t('gamification.avatar.lockedItemWarning')} (${reqLabel})`,
                              );
                              return;
                            }
                            setDraft((prev) => ({ ...prev, accessory: opt }));
                          }}
                          data-testid={`avatar-opt-accessory-${opt}`}
                          aria-pressed={isSelected}
                          aria-disabled={!canPreviewOrEquip}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border-2 p-3 text-left transition-all',
                            isSelected
                              ? 'border-amber-500 bg-amber-500/15 font-black text-text-primary'
                              : canPreviewOrEquip
                                ? 'border-border bg-surface hover:border-slate-400/60 font-semibold text-text-primary'
                                : 'border-border/70 bg-surface/50 text-text-secondary opacity-70 cursor-not-allowed',
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                              {!isUnlocked && (
                                <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                              )}
                              <span className="truncate">
                                {getOptionLabel('accessory', opt)}
                              </span>
                            </div>
                            {!isUnlocked && reqLabel && (
                              <p className="text-[10px] text-text-secondary truncate mt-0.5">
                                {isProOpt
                                  ? t('membership.avatar.clickToPreview')
                                  : reqLabel}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isProOpt && <ProBadge size="sm" />}
                            {isSelected && (
                              <Check className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* GROUP 5: BACKGROUND & FRAME (Backdrop Palette + Rank & Achievement Frame) */}
          <div
            data-testid="avatar-group-frame_bg"
            className="overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 bg-surface shadow-2xs"
          >
            <button
              type="button"
              onClick={() => toggleGroup('frame_bg')}
              aria-expanded={expandedGroup === 'frame_bg'}
              data-testid="avatar-group-trigger-frame_bg"
              className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-background/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
                  <Frame className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-text-primary">
                    {t('gamification.avatar.groupFrameBg')}
                  </h2>
                  <p className="text-xs text-text-secondary">
                    {t('gamification.avatar.groupFrameBgSub')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-block rounded-lg bg-background px-2.5 py-1 text-xs font-bold text-text-secondary border border-border">
                  {getOptionLabel('backgroundStyle', draft.backgroundStyle)} •{' '}
                  {getOptionLabel('frameId', draft.frameId)}
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-text-secondary transition-transform duration-200',
                    expandedGroup === 'frame_bg' && 'rotate-180',
                  )}
                />
              </div>
            </button>

            {expandedGroup === 'frame_bg' && (
              <div className="border-t border-border p-4 sm:p-5 space-y-6 bg-background/40">
                {/* J. Backdrop Palette */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                    {t('gamification.avatar.background')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {BACKGROUNDS.map((bgKey) => {
                      const isSelected = draft.backgroundStyle === bgKey;
                      const isProOpt = isProAvatarCosmeticOption(
                        'backgroundStyle',
                        bgKey,
                      );
                      const grad = BG_GRADIENTS[bgKey];
                      return (
                        <button
                          key={bgKey}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              backgroundStyle: bgKey,
                            }))
                          }
                          data-testid={`avatar-opt-backgroundStyle-${bgKey}`}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left transition-all',
                            isSelected
                              ? 'border-cyan-500 bg-cyan-500/10 dark:bg-cyan-500/15 font-black'
                              : 'border-border bg-surface hover:border-slate-400/60 font-semibold',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-6 w-6 shrink-0 rounded-lg border border-slate-900/20 shadow-xs"
                              style={{
                                background: `linear-gradient(135deg, ${grad[0]} 0%, ${grad[1]} 100%)`,
                              }}
                            />
                            <span className="text-xs text-text-primary truncate">
                              {getOptionLabel('backgroundStyle', bgKey)}
                            </span>
                          </div>
                          {isProOpt && <ProBadge size="sm" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* K. Rank & Achievement Frame */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-black uppercase tracking-wider text-text-secondary">
                      {t('gamification.avatar.frame')}
                    </label>
                    <Link
                      to={ROUTES.gamificationRewards}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <span>{t('gamification.avatar.viewInVaultLink')}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {FRAMES.map((frameKey) => {
                      const isProOpt = isProAvatarCosmeticOption(
                        'frameId',
                        frameKey,
                      );
                      const isUnlocked = isAvatarItemUnlocked(
                        frameKey,
                        evaluatedRewards,
                      );
                      const canPreviewOrEquip = isUnlocked || isProOpt;
                      const isSelected = draft.frameId === frameKey;
                      const frameStyle = FRAME_STYLES[frameKey];
                      const reqLabel = !isUnlocked
                        ? getLockedRewardRequirement(frameKey)
                        : null;

                      return (
                        <button
                          key={frameKey}
                          type="button"
                          title={reqLabel ?? getOptionLabel('frameId', frameKey)}
                          onClick={() => {
                            if (!canPreviewOrEquip) {
                              notify.error(
                                `${t('gamification.avatar.lockedItemWarning')} (${reqLabel})`,
                              );
                              return;
                            }
                            setDraft((prev) => ({
                              ...prev,
                              frameId: frameKey,
                            }));
                          }}
                          data-testid={`avatar-opt-frameId-${frameKey}`}
                          aria-pressed={isSelected}
                          aria-disabled={!canPreviewOrEquip}
                          className={cn(
                            'flex items-center justify-between gap-3 rounded-xl border-2 p-3 text-left transition-all',
                            isSelected
                              ? 'border-cyan-500 bg-cyan-500/15 font-black text-text-primary'
                              : canPreviewOrEquip
                                ? 'border-border bg-surface hover:border-slate-400/60 font-semibold text-text-primary'
                                : 'border-border/70 bg-surface/50 text-text-secondary opacity-70 cursor-not-allowed',
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background"
                              style={{
                                border:
                                  frameKey === 'frame_none'
                                    ? '2px dashed #94A3B8'
                                    : `3px solid ${frameStyle.stroke}`,
                                boxShadow: frameStyle.outerStroke
                                  ? `0 0 0 2px ${frameStyle.outerStroke}`
                                  : undefined,
                              }}
                            >
                              {!isUnlocked ? (
                                <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                              ) : (
                                <Crown className="h-3.5 w-3.5 opacity-65" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-text-primary truncate">
                                {getOptionLabel('frameId', frameKey)}
                              </div>
                              {!isUnlocked && reqLabel && (
                                <div className="text-[10px] text-text-secondary truncate mt-0.5">
                                  {isProOpt
                                    ? t('membership.avatar.clickToPreview')
                                    : reqLabel}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isProOpt && <ProBadge size="sm" />}
                            {isSelected && (
                              <Check className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </PageContainer>
  );
};
