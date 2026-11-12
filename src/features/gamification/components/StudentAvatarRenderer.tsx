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
          {/* Eyes with calm scholarly focus */}
          <circle cx="48" cy="55" r="2.7" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.7" fill="#0F172A" />
          <circle cx="49" cy="54" r="1" fill="#FFFFFF" />
          <circle cx="73" cy="54" r="1" fill="#FFFFFF" />
          {/* Nose bridge */}
          <path
            d="M60 55 L59 61 L61.5 61.5"
            stroke={skinShadow}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Thoughtful arched brows */}
          <path
            d="M42.5 47.5 Q48 44.5 53.5 47.5"
            stroke={hairFill}
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M66.5 47.5 Q72 44.5 77.5 47.5"
            stroke={hairFill}
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          {/* Composed warm smile */}
          <path
            d="M53.5 68 Q60 72.5 66.5 68"
            stroke="#7C2D12"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'innovator':
      return (
        <g>
          {/* Sharp focused eyes with dual spark glints */}
          <circle cx="48" cy="55" r="2.8" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.8" fill="#0F172A" />
          <circle cx="49.2" cy="53.8" r="1.1" fill="#FFFFFF" />
          <circle cx="73.2" cy="53.8" r="1.1" fill="#FFFFFF" />
          <circle cx="46.8" cy="56.2" r="0.6" fill="#38BDF8" />
          <circle cx="70.8" cy="56.2" r="0.6" fill="#38BDF8" />
          <path
            d="M60 55 L59 61 L61.5 61.5"
            stroke={skinShadow}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Confident angled brows */}
          <path
            d="M42 48.5 L53.5 46.8"
            stroke={hairFill}
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M78 48.5 L66.5 46.8"
            stroke={hairFill}
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          {/* Confident smirk-smile */}
          <path
            d="M53 68.5 Q60.5 73 68 67"
            stroke="#7C2D12"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    case 'explorer':
      return (
        <g>
          {/* Bright curious eyes */}
          <circle cx="48" cy="55" r="2.9" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.9" fill="#0F172A" />
          <circle cx="49.2" cy="53.8" r="1.15" fill="#FFFFFF" />
          <circle cx="73.2" cy="53.8" r="1.15" fill="#FFFFFF" />
          <path
            d="M60 55 L59.2 60.8 L61.5 61.2"
            stroke={skinShadow}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Expressive raised brows */}
          <path
            d="M42.5 47 Q48 43.8 53.5 47.2"
            stroke={hairFill}
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M66.5 47.2 Q72 43.8 77.5 47"
            stroke={hairFill}
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          {/* Spirited wide grin */}
          <path
            d="M52 67.5 Q60 74.5 68 67.5"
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
          <circle cx="48" cy="55" r="2.6" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.6" fill="#0F172A" />
          <circle cx="49" cy="54" r="0.95" fill="#FFFFFF" />
          <circle cx="73" cy="54" r="0.95" fill="#FFFFFF" />
          <path
            d="M60 55 L59.2 61 L61.2 61.2"
            stroke={skinShadow}
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M43 48 Q48 45.5 53 48"
            stroke={hairFill}
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M67 48 Q72 45.5 77 48"
            stroke={hairFill}
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M53 68 Q60 73 67 68"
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
          <circle cx="88" cy="48" r="2.2" fill="#FBBF24" />
        </g>
      );
    case 'laurel_crown':
      return (
        <g stroke="#10B981" strokeWidth="2.6" fill="none" strokeLinecap="round">
          <path d="M35 38 Q46 24 58 26" />
          <path d="M85 38 Q74 24 62 26" />
          <circle cx="60" cy="25" r="2.8" fill="#F59E0B" stroke="none" />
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

function renderAccessory(accessory: AvatarAccessoryStyle) {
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
          <circle
            cx="0"
            cy="0"
            r="5.5"
            fill="#FBBF24"
            stroke="#FEF3C7"
            strokeWidth="1.6"
          />
          <circle cx="0" cy="0" r="2" fill="#FFFBEB" />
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
          <circle r="6.5" fill="#7C2D12" stroke="#FBBF24" strokeWidth="1.8" />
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
          <circle r="2.8" fill="#38BDF8" />
        </g>
      );
  }
}

export const StudentAvatarRenderer: React.FC<StudentAvatarRendererProps> = ({
  config,
  size = 'md',
  className,
}) => {
  const skin = SKIN_FILLS[config.skinTone] ?? SKIN_FILLS.golden_sand;
  const hairFill = HAIR_FILLS[config.hairColor] ?? HAIR_FILLS.jet_black;
  const outfit = OUTFIT_FILLS[config.outfitColor] ?? OUTFIT_FILLS.cobalt;
  const bg = BG_GRADIENTS[config.backgroundStyle] ?? BG_GRADIENTS.sky_breeze;
  const frame = FRAME_STYLES[config.frameId] ?? FRAME_STYLES.frame_starter_ring;
  const gradId = React.useId();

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
            <stop offset="100%" stopColor={bg[1]} />
          </linearGradient>
          <radialGradient
            id={`${gradId}-glow`}
            cx="50%"
            cy="38%"
            r="55%"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${gradId}-clip`}>
            <circle cx="60" cy="60" r="56" />
          </clipPath>
        </defs>

        <circle cx="60" cy="60" r="56" fill={`url(#${gradId})`} />
        <circle cx="60" cy="60" r="56" fill={`url(#${gradId}-glow)`} />

        <g clipPath={`url(#${gradId}-clip)`}>
          {/* Neck & Shoulders Outfit */}
          <rect
            x="52"
            y="74"
            width="16"
            height="18"
            rx="6"
            fill={skin.shadow}
          />
          {renderOutfit(config.outfitStyle, outfit, config.baseStyle)}

          {/* Ears */}
          <circle cx="33" cy="58" r="6" fill={skin.shadow} />
          <circle cx="87" cy="58" r="6" fill={skin.shadow} />

          {/* Head */}
          <rect x="35" y="32" width="50" height="50" rx="24" fill={skin.base} />
          {/* Soft 3D forehead highlight */}
          <ellipse
            cx="60"
            cy="41"
            rx="16"
            ry="6"
            fill={skin.highlight}
            opacity="0.35"
          />

          {/* Subtle cheeks */}
          <circle cx="44" cy="63" r="4" fill={skin.cheek} opacity="0.45" />
          <circle cx="76" cy="63" r="4" fill={skin.cheek} opacity="0.45" />

          {/* Base Archetype Expression (Eyes, Brows, Smile) */}
          {renderBaseExpression(config.baseStyle, hairFill, skin.shadow)}

          {/* Hair */}
          {renderHair(config.hairStyle, hairFill)}

          {/* Glasses */}
          {renderGlasses(config.glasses)}

          {/* Headwear */}
          {renderHeadwear(config.headwear)}

          {/* Accessory */}
          {renderAccessory(config.accessory)}
        </g>

        {/* Avatar Frame Ring */}
        {config.frameId !== 'frame_none' && (
          <>
            <circle
              cx="60"
              cy="60"
              r="56"
              fill="none"
              stroke={frame.stroke}
              strokeWidth="4"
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
          </>
        )}
      </svg>
    </div>
  );
};
