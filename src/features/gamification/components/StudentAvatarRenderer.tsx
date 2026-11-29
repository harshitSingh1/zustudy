import React from 'react';
import { cn } from '@/lib/utils';
import type {
  AvatarAccessoryStyle,
  AvatarBackgroundStyle,
  AvatarBaseStyle,
  AvatarFrameId,
  AvatarGlassesStyle,
  AvatarHairColor,
  AvatarHairStyle,
  AvatarHeadwearStyle,
  AvatarOutfitColor,
  AvatarOutfitStyle,
  AvatarSkinTone,
  StudentAvatarConfig,
} from '@/types/domain';

export interface StudentAvatarRendererProps {
  config: StudentAvatarConfig;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  previewEffect?: 'effect_starlight_spark' | 'decor_laurel_ribbon' | null;
  profileThemePreview?: 'theme_community_scholar' | 'theme_pro_celestial' | null;
}

const SIZE_CLASSES: Record<
  NonNullable<StudentAvatarRendererProps['size']>,
  string
> = {
  xs: 'h-8 w-8',
  sm: 'h-10 w-10',
  md: 'h-14 w-14',
  lg: 'h-24 w-24',
  xl: 'h-36 w-36',
  '2xl': 'h-48 w-48 sm:h-56 sm:w-56',
};

export const SKIN_FILLS: Record<
  AvatarSkinTone,
  { base: string; shadow: string; cheek: string; highlight: string }
> = {
  warm_ivory: {
    base: '#FDE7D4',
    shadow: '#EBCAB0',
    cheek: '#F5B5A2',
    highlight: '#FFF5EB',
  },
  soft_peach: {
    base: '#F9D4B8',
    shadow: '#E2B493',
    cheek: '#F09E8C',
    highlight: '#FDE8D7',
  },
  golden_sand: {
    base: '#EAC096',
    shadow: '#CCA074',
    cheek: '#DF917B',
    highlight: '#F5D6B5',
  },
  amber_bronze: {
    base: '#C68B59',
    shadow: '#A66F40',
    cheek: '#B86B52',
    highlight: '#DBA374',
  },
  rich_umber: {
    base: '#8D5524',
    shadow: '#6E3F16',
    cheek: '#7E3F28',
    highlight: '#A66A38',
  },
  deep_espresso: {
    base: '#5C3821',
    shadow: '#422513',
    cheek: '#52291E',
    highlight: '#754B30',
  },
};

export const HAIR_FILLS: Record<AvatarHairColor, string> = {
  jet_black: '#18181B',
  espresso_brown: '#3E2723',
  chestnut: '#6D4C41',
  auburn: '#9A3412',
  silver_slate: '#64748B',
  midnight_indigo: '#1E3A8A',
};

export const OUTFIT_FILLS: Record<
  AvatarOutfitColor,
  { primary: string; accent: string; deep: string }
> = {
  cobalt: { primary: '#0284C7', accent: '#38BDF8', deep: '#0369A1' },
  emerald: { primary: '#059669', accent: '#34D399', deep: '#047857' },
  amber: { primary: '#D97706', accent: '#FBBF24', deep: '#B45309' },
  slate: { primary: '#334155', accent: '#94A3B8', deep: '#1E293B' },
  crimson: { primary: '#DC2626', accent: '#F87171', deep: '#B91C1C' },
  teal: { primary: '#0D9488', accent: '#2DD4BF', deep: '#0F766E' },
};

export const BG_GRADIENTS: Record<AvatarBackgroundStyle, [string, string]> = {
  warm_paper: ['#FEF3C7', '#FDE68A'],
  sky_breeze: ['#E0F2FE', '#BAE6FD'],
  mint_meadow: ['#D1FAE5', '#A7F3D0'],
  sunset_amber: ['#FFEDD5', '#FDBA74'],
  starlight_navy: ['#1E293B', '#0F172A'],
  aurora_emerald: ['#064E3B', '#047857'],
  grandmaster_gold: ['#78350F', '#D97706'],
  cosmic_odyssey: ['#312E81', '#090D16'],
  neon_synthwave: ['#4C1D95', '#0E7490'],
};

export const FRAME_STYLES: Record<
  AvatarFrameId,
  { stroke: string; dash?: string; glow?: boolean; outerStroke?: string }
> = {
  frame_none: { stroke: 'transparent' },
  frame_starter_ring: { stroke: '#94A3B8', outerStroke: '#CBD5E1' },
  frame_explorer_compass: { stroke: '#0EA5E9', outerStroke: '#38BDF8' },
  frame_scholar_laurel: { stroke: '#10B981', outerStroke: '#6EE7B7' },
  frame_master_crest: {
    stroke: '#F59E0B',
    outerStroke: '#FDE68A',
    glow: true,
  },
  frame_grandmaster_halo: {
    stroke: '#38BDF8',
    outerStroke: '#F59E0B',
    dash: '6 3',
    glow: true,
  },
  frame_cosmic_nebula: {
    stroke: '#A855F7',
    outerStroke: '#F472B6',
    dash: '5 3',
    glow: true,
  },
  frame_diamond_prism: {
    stroke: '#22D3EE',
    outerStroke: '#A5F3FC',
    glow: true,
  },
  frame_neon_cyber: {
    stroke: '#EC4899',
    outerStroke: '#06B6D4',
    dash: '8 4',
    glow: true,
  },
  frame_golden_elite: {
    stroke: '#F59E0B',
    outerStroke: '#FEF08A',
    glow: true,
  },
};

function renderHair(style: AvatarHairStyle, fill: string) {
  switch (style) {
    case 'buzz_clean':
      return (
        <g>
          <path
            d="M35 44 C35 27, 85 27, 85 44 C85 35, 35 35, 35 44 Z"
            fill={fill}
          />
          <path
            d="M42 33 Q60 29 78 33"
            stroke="#FFFFFF"
            strokeOpacity="0.18"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'short_neat':
      return (
        <g>
          <path
            d="M32 48 C30 24, 90 24, 88 48 C84 35, 70 32, 60 32 C48 32, 36 36, 32 48 Z"
            fill={fill}
          />
          <path
            d="M40 31 Q60 26 78 32"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'wavy_part':
      return (
        <g fill={fill}>
          <path d="M30 52 C28 24, 92 24, 90 52 C85 37, 68 32, 52 35 C42 37, 34 42, 30 52 Z" />
          <path d="M30 46 Q45 25 72 31 Q86 34 89 48 Q75 34 52 36 Q38 38 30 46 Z" />
          <path
            d="M38 33 Q55 27 74 33"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'curly_crown':
      return (
        <g fill={fill}>
          <circle cx="40" cy="34" r="10" />
          <circle cx="53" cy="29" r="11.5" />
          <circle cx="67" cy="29" r="11.5" />
          <circle cx="80" cy="34" r="10" />
          <circle cx="33" cy="43" r="8" />
          <circle cx="87" cy="43" r="8" />
          <circle cx="53" cy="27" r="4" fill="#FFFFFF" opacity="0.14" />
          <circle cx="67" cy="27" r="4" fill="#FFFFFF" opacity="0.14" />
        </g>
      );
    case 'long_flowing':
      return (
        <g fill={fill}>
          <path d="M28 46 C28 22, 92 22, 92 46 L95 86 C86 86, 84 68, 84 54 C80 36, 40 36, 36 54 C36 68, 34 86, 25 86 Z" />
          <path
            d="M38 30 Q60 24 82 30"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'bun_focus':
      return (
        <g fill={fill}>
          <circle cx="60" cy="19" r="10.5" />
          <path
            d="M52 22 Q60 18 68 22"
            stroke="#F59E0B"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M32 48 C31 26, 89 26, 88 48 C83 36, 37 36, 32 48 Z" />
        </g>
      );
    case 'pro_cyber_fade':
      return (
        <g>
          <path
            d="M33 46 C31 22, 62 15, 87 38 C80 31, 44 31, 33 46 Z"
            fill={fill}
          />
          <path
            d="M44 25 Q63 18 82 32"
            stroke="#38BDF8"
            strokeOpacity="0.65"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'pro_royal_waves':
      return (
        <g fill={fill}>
          <path d="M27 50 C25 21, 95 21, 93 50 C88 33, 72 29, 60 31 C48 29, 32 33, 27 50 Z" />
          <path
            d="M36 29 Q60 21 84 29"
            stroke="#FBBF24"
            strokeOpacity="0.55"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
  }
}

function renderOutfit(
  style: AvatarOutfitStyle,
  colors: { primary: string; accent: string; deep: string },
  baseStyle: AvatarBaseStyle,
) {
  const baseCollarTrim =
    baseStyle === 'scholar' ? (
      <circle cx="60" cy="96" r="2.3" fill="#FDE68A" />
    ) : baseStyle === 'innovator' ? (
      <path
        d="M49 95 L60 101 L71 95"
        fill="none"
        stroke="#38BDF8"
        strokeWidth="1.6"
        strokeDasharray="3 2"
      />
    ) : baseStyle === 'explorer' ? (
      <polygon points="60,93 63,97 60,101 57,97" fill="#34D399" />
    ) : null;

  switch (style) {
    case 'hoodie':
      return (
        <g>
          <path
            d="M22 116 C25 85, 95 85, 98 116 Z"
            fill={colors.primary}
          />
          <path
            d="M34 90 Q60 105 86 90"
            fill={colors.deep}
            opacity="0.45"
          />
          <path
            d="M44 88 L60 104 L76 88"
            fill="none"
            stroke={colors.accent}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <line
            x1="54"
            y1="98"
            x2="54"
            y2="111"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line
            x1="66"
            y1="98"
            x2="66"
            y2="111"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {baseCollarTrim}
        </g>
      );
    case 'academic_blazer':
      return (
        <g>
          <path
            d="M22 116 C25 85, 95 85, 98 116 Z"
            fill={colors.primary}
          />
          <polygon points="47,87 60,113 73,87" fill="#F8FAFC" />
          <polygon points="42,88 54,114 48,114 38,92" fill={colors.deep} />
          <polygon points="78,88 66,114 72,114 82,92" fill={colors.deep} />
          <polygon points="57,92 63,92 61.5,113 58.5,113" fill={colors.accent} />
          {baseCollarTrim}
        </g>
      );
    case 'kurta_vest':
      return (
        <g>
          <path
            d="M22 116 C25 85, 95 85, 98 116 Z"
            fill={colors.primary}
          />
          <path
            d="M44 87 L60 98 L76 87 L76 116 L44 116 Z"
            fill={colors.accent}
            opacity="0.38"
          />
          <path
            d="M48 87 L60 96 L72 87"
            fill="none"
            stroke="#FEF3C7"
            strokeWidth="2"
          />
          <line
            x1="60"
            y1="95"
            x2="60"
            y2="114"
            stroke="#FEF3C7"
            strokeWidth="2.4"
          />
          <circle cx="60" cy="101" r="1.5" fill="#FEF3C7" />
          <circle cx="60" cy="107" r="1.5" fill="#FEF3C7" />
          {baseCollarTrim}
        </g>
      );
    case 'varsity_jacket':
      return (
        <g>
          <path
            d="M22 116 C25 85, 95 85, 98 116 Z"
            fill={colors.primary}
          />
          <path d="M22 116 C24 95, 36 89, 43 88 L43 116 Z" fill="#F8FAFC" />
          <path d="M98 116 C96 95, 84 89, 77 88 L77 116 Z" fill="#F8FAFC" />
          <path
            d="M46 88 Q60 97 74 88"
            fill="none"
            stroke={colors.accent}
            strokeWidth="3.5"
          />
          <circle cx="60" cy="101" r="2.2" fill="#F8FAFC" />
          <circle cx="60" cy="108" r="2.2" fill="#F8FAFC" />
          {baseCollarTrim}
        </g>
      );
    case 'pro_commander_coat':
      return (
        <g>
          <path
            d="M22 116 C25 85, 95 85, 98 116 Z"
            fill={colors.deep}
          />
          <polygon points="44,86 60,115 76,86" fill={colors.primary} />
          <path
            d="M38 89 L52 115 M82 89 L68 115"
            stroke="#FBBF24"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="48" cy="100" r="2" fill="#FDE68A" />
          <circle cx="72" cy="100" r="2" fill="#FDE68A" />
          {baseCollarTrim}
        </g>
      );
    case 'pro_astronaut_suit':
      return (
        <g>
          <path
            d="M22 116 C25 85, 95 85, 98 116 Z"
            fill="#F8FAFC"
          />
          <path
            d="M36 90 Q60 102 84 90"
            fill="none"
            stroke={colors.primary}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect
            x="49"
            y="99"
            width="22"
            height="12"
            rx="3"
            fill={colors.deep}
            stroke="#38BDF8"
            strokeWidth="1.5"
          />
          {baseCollarTrim}
        </g>
      );
    case 'crewneck':
    default:
      return (
        <g>
          <path
            d="M22 116 C25 85, 95 85, 98 116 Z"
            fill={colors.primary}
          />
          <path
            d="M45 89 Q60 99 75 89"
            fill="none"
            stroke={colors.accent}
            strokeWidth="4.2"
          />
          {baseCollarTrim}
        </g>
      );
  }
}

function renderBaseExpression(
  baseStyle: AvatarBaseStyle,
  hairFill: string,
  skinShadow: string,
) {
  switch (baseStyle) {
    case 'scholar':
      return (
        <g>
          {/* Eyes with calm scholarly focus & sclera depth */}
          <ellipse cx="48" cy="55" rx="4.2" ry="3.6" fill="#FFFFFF" opacity="0.92" />
          <ellipse cx="72" cy="55" rx="4.2" ry="3.6" fill="#FFFFFF" opacity="0.92" />
          <circle cx="48" cy="55" r="2.8" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.8" fill="#0F172A" />
          <circle cx="49.1" cy="53.9" r="1.15" fill="#FFFFFF" />
          <circle cx="73.1" cy="53.9" r="1.15" fill="#FFFFFF" />
          <circle cx="46.9" cy="56.1" r="0.55" fill="#38BDF8" />
          <circle cx="70.9" cy="56.1" r="0.55" fill="#38BDF8" />
          {/* Nose bridge */}
          <path
            d="M60 54.5 L58.8 61 L61.6 61.5"
            stroke={skinShadow}
            strokeWidth="1.7"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Thoughtful arched brows */}
          <path
            d="M42.5 47.5 Q48 44.5 53.5 47.5"
            stroke={hairFill}
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M66.5 47.5 Q72 44.5 77.5 47.5"
            stroke={hairFill}
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          {/* Composed warm smile */}
          <path
            d="M53.5 68 Q60 72.8 66.5 68"
            stroke="#7C2D12"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'innovator':
      return (
        <g>
          {/* Sharp focused eyes with dual spark glints */}
          <ellipse cx="48" cy="55" rx="4.3" ry="3.5" fill="#FFFFFF" opacity="0.92" />
          <ellipse cx="72" cy="55" rx="4.3" ry="3.5" fill="#FFFFFF" opacity="0.92" />
          <circle cx="48" cy="55" r="2.9" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.9" fill="#0F172A" />
          <circle cx="49.2" cy="53.8" r="1.2" fill="#FFFFFF" />
          <circle cx="73.2" cy="53.8" r="1.2" fill="#FFFFFF" />
          <circle cx="46.8" cy="56.2" r="0.65" fill="#38BDF8" />
          <circle cx="70.8" cy="56.2" r="0.65" fill="#38BDF8" />
          <path
            d="M60 54.5 L58.8 61 L61.6 61.5"
            stroke={skinShadow}
            strokeWidth="1.7"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Confident angled brows */}
          <path
            d="M42 48.5 L53.5 46.6"
            stroke={hairFill}
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M78 48.5 L66.5 46.6"
            stroke={hairFill}
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          {/* Confident smirk-smile */}
          <path
            d="M53 68.5 Q60.5 73.2 68 67"
            stroke="#7C2D12"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'explorer':
      return (
        <g>
          {/* Bright curious eyes */}
          <ellipse cx="48" cy="55" rx="4.4" ry="3.8" fill="#FFFFFF" opacity="0.92" />
          <ellipse cx="72" cy="55" rx="4.4" ry="3.8" fill="#FFFFFF" opacity="0.92" />
          <circle cx="48" cy="55" r="3" fill="#0F172A" />
          <circle cx="72" cy="55" r="3" fill="#0F172A" />
          <circle cx="49.2" cy="53.8" r="1.2" fill="#FFFFFF" />
          <circle cx="73.2" cy="53.8" r="1.2" fill="#FFFFFF" />
          <circle cx="46.8" cy="56.2" r="0.6" fill="#34D399" />
          <circle cx="70.8" cy="56.2" r="0.6" fill="#34D399" />
          <path
            d="M60 54.5 L59 60.8 L61.6 61.2"
            stroke={skinShadow}
            strokeWidth="1.7"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Expressive raised brows */}
          <path
            d="M42.5 47 Q48 43.8 53.5 47.2"
            stroke={hairFill}
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M66.5 47.2 Q72 43.8 77.5 47"
            stroke={hairFill}
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          {/* Spirited wide grin */}
          <path
            d="M52 67.5 Q60 74.8 68 67.5"
            stroke="#7C2D12"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'classic':
    default:
      return (
        <g>
          <ellipse cx="48" cy="55" rx="4.1" ry="3.5" fill="#FFFFFF" opacity="0.92" />
          <ellipse cx="72" cy="55" rx="4.1" ry="3.5" fill="#FFFFFF" opacity="0.92" />
          <circle cx="48" cy="55" r="2.7" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.7" fill="#0F172A" />
          <circle cx="49.1" cy="53.9" r="1.1" fill="#FFFFFF" />
          <circle cx="73.1" cy="53.9" r="1.1" fill="#FFFFFF" />
          <path
            d="M60 54.5 L59.1 61 L61.3 61.2"
            stroke={skinShadow}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M43 48 Q48 45.5 53 48"
            stroke={hairFill}
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M67 48 Q72 45.5 77 48"
            stroke={hairFill}
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M53 68 Q60 73.2 67 68"
            stroke="#7C2D12"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
  }
}

function renderGlasses(glasses: AvatarGlassesStyle) {
  if (glasses === 'none') return null;
  const stroke =
    glasses === 'scholar_gold'
      ? '#F59E0B'
      : glasses === 'blue_light_shield'
        ? '#0284C7'
        : '#1E293B';

  if (glasses === 'round_frames' || glasses === 'scholar_gold') {
    return (
      <g stroke={stroke} strokeWidth="2.3" fill="rgba(255,255,255,0.18)">
        <circle cx="48" cy="55" r="7.5" />
        <circle cx="72" cy="55" r="7.5" />
        <line x1="55.5" y1="55" x2="64.5" y2="55" />
        <line x1="35" y1="54" x2="40.5" y2="55" />
        <line x1="79.5" y1="55" x2="85" y2="54" />
        <line x1="44" y1="51" x2="47" y2="49" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.7" />
        <line x1="68" y1="51" x2="71" y2="49" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.7" />
      </g>
    );
  }

  return (
    <g
      stroke={stroke}
      strokeWidth="2.3"
      fill={
        glasses === 'blue_light_shield'
          ? 'rgba(56,189,248,0.22)'
          : 'rgba(255,255,255,0.15)'
      }
    >
      <rect x="40" y="49" width="16" height="11" rx="2.5" />
      <rect x="64" y="49" width="16" height="11" rx="2.5" />
      <line x1="56" y1="54" x2="64" y2="54" />
      <line x1="35" y1="53" x2="40" y2="54" />
      <line x1="80" y1="54" x2="85" y2="53" />
      <line x1="42.5" y1="51.5" x2="46.5" y2="51.5" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.75" />
      <line x1="66.5" y1="51.5" x2="70.5" y2="51.5" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.75" />
    </g>
  );
}

function renderHeadwear(headwear: AvatarHeadwearStyle) {
  switch (headwear) {
    case 'none':
      return null;
    case 'focus_headphones':
      return (
        <g>
          <path
            d="M31 56 C31 24, 89 24, 89 56"
            fill="none"
            stroke="#0284C7"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect x="25.5" y="48" width="7.5" height="16" rx="3.5" fill="#0F172A" />
          <rect x="87" y="48" width="7.5" height="16" rx="3.5" fill="#0F172A" />
          <rect x="27" y="51" width="2.5" height="10" rx="1" fill="#38BDF8" />
          <rect x="90.5" y="51" width="2.5" height="10" rx="1" fill="#38BDF8" />
        </g>
      );
    case 'scholar_cap':
      return (
        <g>
          <polygon points="60,13 23,27 60,39 97,27" fill="#1E293B" />
          <polygon points="60,15 28,27 60,37 92,27" fill="#334155" />
          <rect x="42" y="33" width="36" height="6" rx="2" fill="#0F172A" />
          <path
            d="M84 30 L88 47"
            stroke="#F59E0B"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="88" cy="48" r="2.4" fill="#FBBF24" />
        </g>
      );
    case 'laurel_crown':
      return (
        <g stroke="#10B981" strokeWidth="2.6" fill="none" strokeLinecap="round">
          <path d="M35 38 Q46 24 58 26" />
          <path d="M85 38 Q74 24 62 26" />
          <circle cx="60" cy="25" r="3" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
        </g>
      );
    case 'warm_beanie':
      return (
        <g>
          <path d="M32 42 C34 19, 86 19, 88 42 Z" fill="#D97706" />
          <rect x="30" y="37" width="60" height="7.5" rx="3.5" fill="#B45309" />
          <circle cx="60" cy="20" r="4.5" fill="#FBBF24" />
        </g>
      );
  }
}

export function renderAccessory(accessory: AvatarAccessoryStyle) {
  switch (accessory) {
    case 'none':
      return null;
    case 'fountain_pen':
      return (
        <g transform="translate(73, 94)">
          <rect x="0" y="0" width="5.5" height="14" rx="2" fill="#F59E0B" />
          <polygon points="2.75,-4.5 0,0 5.5,0" fill="#FEF3C7" />
        </g>
      );
    case 'star_pin':
      return (
        <g transform="translate(75, 99)">
          <path d="M0 -7 2 -2 7 -2 3 1 4 6 0 3 -4 6 -3 1 -7 -2 -2 -2Z" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1"/><path d="M0 -7V0L-7 -2 -2 -2Z" fill="#FFF7D6"/>
        </g>
      );
    case 'compass_badge':
      return (
        <g transform="translate(75, 99)">
          <circle r="6.2" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1.6" />
          <polygon points="0,-4.2 2.2,0 0,4.2 -2.2,0" fill="#FEF3C7" />
        </g>
      );
    case 'owl_emblem':
      return (
        <g transform="translate(75, 99)">
          <path d="M-6 -6 -3 -4 Q0 -6 3 -4L6 -6 5 3Q0 9 -5 3Z" fill="#7C2D12" stroke="#FBBF24" strokeWidth="1.2"/>
          <circle cx="-2" cy="-1" r="1.4" fill="#FEF3C7" />
          <circle cx="2" cy="-1" r="1.4" fill="#FEF3C7" />
          <polygon points="0,0.5 -1.5,3 1.5,3" fill="#F59E0B" />
        </g>
      );
    case 'grandmaster_crest':
      return (
        <g transform="translate(75, 99)">
          <polygon
            points="0,-8 7,-2 4,7 -4,7 -7,-2"
            fill="#F59E0B"
            stroke="#FEF3C7"
            strokeWidth="1.6"
          />
          <path d="M-4 -2 -2 0 0 -4 2 0 4 -2 3 3H-3Z" fill="#1E293B" stroke="#FEF3C7" strokeWidth=".5"/>
        </g>
      );
    case 'cosmic_aura':
      return (
        <g>
          <circle
            cx="60"
            cy="55"
            r="38"
            fill="none"
            stroke="#A855F7"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            opacity="0.85"
          />
          <circle cx="24" cy="40" r="2.5" fill="#F472B6" />
          <circle cx="96" cy="40" r="2.5" fill="#38BDF8" />
        </g>
      );
    case 'starlight_particles':
      return (
        <g>
          <circle cx="26" cy="34" r="2.4" fill="#FDE047" />
          <circle cx="94" cy="32" r="2.6" fill="#38BDF8" />
          <circle cx="24" cy="72" r="2" fill="#A855F7" />
          <circle cx="95" cy="70" r="2.2" fill="#FDE047" />
        </g>
      );
    case 'royal_scholar_brooch':
      return (
        <g transform="translate(75, 99)">
          <path d="M0 -9 2 -5 6 -6 6 -2 9 0 6 2 6 6 2 5 0 9 -2 5 -6 6 -6 2 -9 0 -6 -2 -6 -6 -2 -5Z" fill="#FBBF24" stroke="#FEF3C7" strokeWidth=".7"/><circle r="5" fill="#7C3AED"/><path d="M0 -4 4 -1 2 4 -2 4 -4 -1Z" fill="#E11D48"/><path d="M0 -4 0 0 -4 -1Z" fill="#FDA4AF"/>
        </g>
      );
  }
}

function renderCollectibleFrameOrnaments(frameId: AvatarFrameId) {
  switch (frameId) {
    case 'frame_explorer_compass':
      return (
        <g>
          <polygon points="60,1 63,7 60,11 57,7" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
          <polygon points="60,119 63,113 60,109 57,113" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
          <polygon points="1,60 7,57 11,60 7,63" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
          <polygon points="119,60 113,57 109,60 113,63" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
        </g>
      );
    case 'frame_scholar_laurel':
      return (
        <g>
          <circle cx="60" cy="4" r="3.5" fill="#34D399" stroke="#064E3B" strokeWidth="1.2" />
          <circle cx="22" cy="18" r="2.5" fill="#6EE7B7" />
          <circle cx="98" cy="18" r="2.5" fill="#6EE7B7" />
          <circle cx="60" cy="116" r="3" fill="#10B981" />
        </g>
      );
    case 'frame_master_crest':
      return (
        <g>
          <polygon
            points="60,1 66,8 60,13 54,8"
            fill="#FBBF24"
            stroke="#78350F"
            strokeWidth="1.4"
          />
          <circle cx="14" cy="30" r="2.8" fill="#FDE68A" stroke="#78350F" strokeWidth="1" />
          <circle cx="106" cy="30" r="2.8" fill="#FDE68A" stroke="#78350F" strokeWidth="1" />
          <polygon points="60,118 64,112 56,112" fill="#F59E0B" />
        </g>
      );
    case 'frame_cosmic_nebula':
      return (
        <g>
          <ellipse
            cx="60"
            cy="60"
            rx="56"
            ry="20"
            transform="rotate(-22 60 60)"
            fill="none"
            stroke="#C4B5FD"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.7"
          />
          <circle cx="60" cy="4" r="3.8" fill="#FEF08A" stroke="#312E81" strokeWidth="1.2" />
          <circle cx="15" cy="26" r="3" fill="#F472B6" stroke="#1E1B4B" strokeWidth="1" />
          <circle cx="105" cy="26" r="3" fill="#38BDF8" stroke="#1E1B4B" strokeWidth="1" />
          <circle cx="104" cy="94" r="2.6" fill="#C4B5FD" stroke="#1E1B4B" strokeWidth="1" />
        </g>
      );
    case 'frame_diamond_prism':
      return (
        <g>
          <polygon
            points="60,0 66,8 60,15 54,8"
            fill="#A5F3FC"
            stroke="#083344"
            strokeWidth="1.3"
          />
          <polygon
            points="60,120 65,112 60,106 55,112"
            fill="#22D3EE"
            stroke="#083344"
            strokeWidth="1.2"
          />
          <polygon points="2,60 9,55 14,60 9,65" fill="#67E8F9" stroke="#083344" strokeWidth="1" />
          <polygon points="118,60 111,55 106,60 111,65" fill="#67E8F9" stroke="#083344" strokeWidth="1" />
        </g>
      );
    case 'frame_golden_elite':
      return (
        <g>
          <path
            d="M50 11L53 3L60 8L67 3L70 11H50Z"
            fill="#FEF08A"
            stroke="#78350F"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M12 72C7 60 8 44 16 32" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M108 72C113 60 112 44 104 32" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M35 104 Q60 112 85 104 L80 115 Q60 120 40 115Z" fill="#78350F" stroke="#FEF08A" strokeWidth="1.5" />
          <path d="M40 106 Q60 113 80 106" stroke="#FBBF24" strokeWidth="1.4" fill="none" />
          <text x="60" y="115" textAnchor="middle" fontSize="9" fontWeight="900" letterSpacing="1" fill="#FEF3C7">PRO</text>
        </g>
      );
    case 'frame_grandmaster_halo':
    case 'frame_neon_cyber':
      return (
        <g>
          <polygon
            points="60,0 67,8 60,14 53,8"
            fill="#22D3EE"
            stroke="#0F172A"
            strokeWidth="1.4"
          />
          <circle cx="60" cy="7" r="2" fill="#FEF08A" />
          <circle cx="16" cy="24" r="3" fill="#F472B6" stroke="#0F172A" strokeWidth="1" />
          <circle cx="104" cy="24" r="3" fill="#F472B6" stroke="#0F172A" strokeWidth="1" />
          <circle cx="16" cy="96" r="2.6" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
          <circle cx="104" cy="96" r="2.6" fill="#38BDF8" stroke="#0F172A" strokeWidth="1" />
          <polygon
            points="60,119 65,112 60,107 55,112"
            fill="#FBBF24"
            stroke="#0F172A"
            strokeWidth="1.2"
          />
        </g>
      );
    default:
      return null;
  }
}

export function renderAvatarFrame(frameId: AvatarFrameId, metalPaint: string) {
  const frame = FRAME_STYLES[frameId] ?? FRAME_STYLES.frame_starter_ring;
  return (<>{frameId !== 'frame_none' && (
          <>
            <circle
              cx="60"
              cy="60"
              r="56"
              fill="none"
              stroke={metalPaint}
              strokeWidth="4.2"
              strokeDasharray={frame.dash}
            />
            {frame.outerStroke && (
              <circle
                cx="60"
                cy="60"
                r="58.5"
                fill="none"
                stroke={frame.outerStroke}
                strokeWidth="2"
              />
            )}
            <circle cx="60" cy="60" r="53.5" fill="none" stroke="#fff" strokeWidth=".65" opacity=".55"/>
            <path d="M14 32 A54 54 0 0 1 89 14" fill="none" stroke="#fff" strokeWidth="1.1" opacity=".6" strokeLinecap="round"/>
            {renderCollectibleFrameOrnaments(frameId)}
          </>
        )}</>);
}

export const StudentAvatarRenderer: React.FC<StudentAvatarRendererProps> = ({
  config,
  size = 'md',
  className,
  previewEffect = null,
  profileThemePreview = null,
}) => {
  const skin = SKIN_FILLS[config.skinTone] ?? SKIN_FILLS.golden_sand;
  const hairFill = HAIR_FILLS[config.hairColor] ?? HAIR_FILLS.jet_black;
  const outfit = OUTFIT_FILLS[config.outfitColor] ?? OUTFIT_FILLS.cobalt;
  const bg: [string, string] =
    profileThemePreview === 'theme_community_scholar'
      ? ['#FFEDD5', '#EA580C']
      : profileThemePreview === 'theme_pro_celestial'
        ? ['#1E1B4B', '#070B1A']
        : (BG_GRADIENTS[config.backgroundStyle] ?? BG_GRADIENTS.sky_breeze);
  const frame = FRAME_STYLES[config.frameId] ?? FRAME_STYLES.frame_starter_ring;
  const gradId = `avatar-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const paint = (name: string) => `url(#${gradId}-${name})`;
  const detailed = size === 'lg' || size === 'xl' || size === '2xl';

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full select-none',
        SIZE_CLASSES[size],
        frame.glow && 'shadow-md shadow-amber-500/25',
        className,
      )}
      aria-label="Student customized avatar"
    >
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full overflow-hidden rounded-full"
        role="img"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bg[0]} />
            <stop offset="48%" stopColor={bg[1]} />
            <stop offset="100%" stopColor={bg[1]} />
          </linearGradient>
          <radialGradient
            id={`${gradId}-glow`}
            cx="50%"
            cy="38%"
            r="55%"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${gradId}-skin`} cx="34%" cy="23%" r="82%">
            <stop stopColor={skin.highlight}/><stop offset=".4" stopColor={skin.base}/><stop offset=".79" stopColor={skin.base}/><stop offset="1" stopColor={skin.shadow}/>
          </radialGradient>
          <linearGradient id={`${gradId}-neck`} x1="0" y1="0" x2="0.8" y2="1"><stop stopColor={skin.shadow}/><stop offset=".7" stopColor={skin.base}/><stop offset="1" stopColor={skin.highlight}/></linearGradient>
          <radialGradient id={`${gradId}-blush`}><stop stopColor={skin.cheek} stopOpacity=".5"/><stop offset="1" stopColor={skin.cheek} stopOpacity="0"/></radialGradient>
          <linearGradient id={`${gradId}-hair`} x1="0" y1="0" x2=".65" y2="1"><stop stopColor={hairFill}/><stop offset=".28" stopColor={hairFill}/><stop offset=".47" stopColor={hairFill}/><stop offset="1" stopColor="#090b14"/></linearGradient>
          <linearGradient id={`${gradId}-cloth`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={outfit.accent}/><stop offset=".38" stopColor={outfit.primary}/><stop offset="1" stopColor={outfit.deep}/></linearGradient>
          <linearGradient id={`${gradId}-fold`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".22"/><stop offset=".45" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#071020" stopOpacity=".25"/></linearGradient>
          <linearGradient id={`${gradId}-metal`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={frame.outerStroke??frame.stroke}/><stop offset=".23" stopColor="#fff"/><stop offset=".38" stopColor={frame.stroke}/><stop offset=".72" stopColor={frame.stroke}/><stop offset="1" stopColor={frame.outerStroke??frame.stroke}/></linearGradient>
          <radialGradient id={`${gradId}-vignette`}><stop offset=".5" stopColor="#10152b" stopOpacity="0"/><stop offset="1" stopColor="#10152b" stopOpacity=".24"/></radialGradient>
          <linearGradient id={`${gradId}-shine`}><stop stopColor="#fff" stopOpacity=".5"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
          <clipPath id={`${gradId}-face`}><path d="M35 48 Q35 29 60 31 Q85 29 85 48 L84 61 Q82 75 68 81 Q60 85 52 81 Q38 75 36 61Z"/></clipPath>
          <clipPath id={`${gradId}-clip`}>
            <circle cx="60" cy="60" r="56" />
          </clipPath>
        </defs>

        <circle cx="60" cy="60" r="56" fill={`url(#${gradId})`} />
        <circle cx="60" cy="60" r="56" fill={`url(#${gradId}-glow)`} />

        <g clipPath={`url(#${gradId}-clip)`}>
          <circle cx="60" cy="60" r="56" fill={paint('vignette')}/>
          {detailed && <g fill="none" stroke="#fff" opacity=".17"><circle cx="60" cy="53" r="43" strokeWidth=".7"/><circle cx="60" cy="53" r="48" strokeWidth=".5"/><path d="M8 83 Q60 20 112 83" strokeWidth=".7"/><path d="M13 96 Q60 42 107 96" strokeWidth=".7"/></g>}
          <ellipse cx="63" cy="110" rx="41" ry="11" fill="#0f172a" opacity=".14"/>
          {/* Subtle Halo / Aura Ring behind head for high-rank frames */}
          {(config.frameId === 'frame_grandmaster_halo' ||
            config.frameId === 'frame_master_crest') && (
            <circle
              cx="60"
              cy="56"
              r="36"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="1.6"
              strokeDasharray="4 3"
              opacity="0.55"
            />
          )}

          {/* Neck & Shoulders Outfit */}
          {config.hairStyle==='long_flowing' && <path d="M30 44 Q60 22 90 44 L94 91 Q60 102 26 91Z" fill={paint('hair')}/>}
          <path d="M51 73 L69 73 L70 86 Q65 94 60 94 Q55 94 50 86Z" fill={paint('neck')}/>
          {renderOutfit(config.outfitStyle, {...outfit, primary:paint('cloth')}, config.baseStyle)}
          <path d="M22 116 C25 85 95 85 98 116Z" fill={paint('fold')} pointerEvents="none"/>
          {detailed && <g fill="none" strokeLinecap="round"><path d="M29 112 Q32 101 39 96 M91 112 Q88 101 81 96" stroke="#071020" opacity=".2" strokeWidth="1.4"/><path d="M25 113 Q28 101 35 96 M84 95 Q92 101 95 113" stroke="#fff" opacity=".23" strokeWidth=".8"/></g>}

          {/* Sculpted face silhouette, soft shadow, ears and cheek lighting */}
          {[33,87].map((x,i)=><g key={x}><ellipse cx={x} cy="58" rx="5.8" ry="8" fill={paint('skin')}/><path d={i===0?'M33 54 Q29 57 33 62':'M87 54 Q91 57 87 62'} fill="none" stroke={skin.shadow} strokeWidth="1.4" strokeLinecap="round"/></g>)}
          <path d="M35 48 Q35 29 60 31 Q85 29 85 48 L84 61 Q82 75 68 81 Q60 85 52 81 Q38 75 36 61Z" fill={paint('skin')}/>
          <g clipPath={`url(#${gradId}-face)`}>
            <ellipse cx="45" cy="63" rx="10" ry="7" fill={paint('blush')}/><ellipse cx="75" cy="63" rx="10" ry="7" fill={paint('blush')}/>
            <path d="M38 43 Q39 67 51 77 M79 40 Q87 65 72 79" stroke={skin.shadow} strokeWidth="3" fill="none" opacity=".15" strokeLinecap="round"/>
            <path d="M43 41 Q54 34 66 38" stroke={skin.highlight} strokeWidth="2" fill="none" opacity=".45" strokeLinecap="round"/>
            <path d="M56 61 Q60 64 64 61" stroke={skin.shadow} strokeWidth="1" opacity=".5" fill="none" strokeLinecap="round"/>
            <ellipse cx="60" cy="74.5" rx="7" ry="2" fill={skin.highlight} opacity=".3"/>
          </g>
          {/* Base Archetype Expression (Eyes, Brows, Smile) */}
          {renderBaseExpression(config.baseStyle, hairFill, skin.shadow)}

          {/* Hair */}
          {renderHair(config.hairStyle, paint('hair'))}
          {detailed && config.hairStyle!=='buzz_clean' && config.hairStyle!=='curly_crown' && <g fill="none" strokeLinecap="round" pointerEvents="none"><path d="M39 34 Q50 28 64 31 M43 36 Q56 30 72 33 M64 30 Q77 30 83 38" stroke="#fff" strokeWidth=".7" opacity=".18"/></g>}

          {/* Glasses */}
          {renderGlasses(config.glasses)}

          {/* Headwear */}
          {renderHeadwear(config.headwear)}

          {/* Accessory */}
          {renderAccessory(config.accessory)}

          {/* Optional live preview decoration / particle overlay */}
          {previewEffect === 'effect_starlight_spark' && (
            <g>
              <path d="M22 30L24 23L26 30L33 32L26 34L24 41L22 34L15 32Z" fill="#FEF08A" />
              <path d="M94 26L96 20L98 26L104 28L98 30L96 36L94 30L88 28Z" fill="#38BDF8" />
              <path d="M24 84L25.5 79L27 84L32 85.5L27 87L25.5 92L24 87L19 85.5Z" fill="#F472B6" />
              <circle cx="96" cy="82" r="2.6" fill="#C4B5FD" />
            </g>
          )}
          {previewEffect === 'decor_laurel_ribbon' && (
            <g>
              <path d="M24 94C17 82 17 66 24 54" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <path d="M96 94C103 82 103 66 96 54" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <circle cx="60" cy="103" r="6.5" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.5" />
              <circle cx="60" cy="103" r="3" fill="#1E1B4B" />
            </g>
          )}
        </g>

        {/* Avatar Frame Ring & Ornaments */}
        {renderAvatarFrame(config.frameId, paint('metal'))}
      </svg>
    </div>
  );
};

