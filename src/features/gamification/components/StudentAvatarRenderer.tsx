import React from 'react';
import { cn } from '@/lib/utils';
import type {
  AvatarAccessoryStyle,
  AvatarBackgroundStyle,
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

interface StudentAvatarRendererProps {
  config: StudentAvatarConfig;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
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
};

const SKIN_FILLS: Record<
  AvatarSkinTone,
  { base: string; shadow: string; cheek: string }
> = {
  warm_ivory: { base: '#FDE7D4', shadow: '#EBCAB0', cheek: '#F5B5A2' },
  soft_peach: { base: '#F9D4B8', shadow: '#E2B493', cheek: '#F09E8C' },
  golden_sand: { base: '#EAC096', shadow: '#CCA074', cheek: '#DF917B' },
  amber_bronze: { base: '#C68B59', shadow: '#A66F40', cheek: '#B86B52' },
  rich_umber: { base: '#8D5524', shadow: '#6E3F16', cheek: '#7E3F28' },
  deep_espresso: { base: '#5C3821', shadow: '#422513', cheek: '#52291E' },
};

const HAIR_FILLS: Record<AvatarHairColor, string> = {
  jet_black: '#18181B',
  espresso_brown: '#3E2723',
  chestnut: '#6D4C41',
  auburn: '#9A3412',
  silver_slate: '#64748B',
  midnight_indigo: '#1E3A8A',
};

const OUTFIT_FILLS: Record<
  AvatarOutfitColor,
  { primary: string; accent: string }
> = {
  cobalt: { primary: '#0284C7', accent: '#38BDF8' },
  emerald: { primary: '#059669', accent: '#34D399' },
  amber: { primary: '#D97706', accent: '#FBBF24' },
  slate: { primary: '#334155', accent: '#94A3B8' },
  crimson: { primary: '#DC2626', accent: '#F87171' },
  teal: { primary: '#0D9488', accent: '#2DD4BF' },
};

const BG_GRADIENTS: Record<AvatarBackgroundStyle, [string, string]> = {
  warm_paper: ['#FEF3C7', '#FDE68A'],
  sky_breeze: ['#E0F2FE', '#BAE6FD'],
  mint_meadow: ['#D1FAE5', '#A7F3D0'],
  sunset_amber: ['#FFEDD5', '#FDBA74'],
  starlight_navy: ['#1E293B', '#0F172A'],
  aurora_emerald: ['#064E3B', '#047857'],
  grandmaster_gold: ['#78350F', '#D97706'],
};

const FRAME_STYLES: Record<
  AvatarFrameId,
  { stroke: string; dash?: string; glow?: boolean; outerStroke?: string }
> = {
  frame_none: { stroke: 'transparent' },
  frame_starter_ring: { stroke: '#94A3B8' },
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
        <path
          d="M35 44 C35 28, 85 28, 85 44 C85 36, 35 36, 35 44 Z"
          fill={fill}
        />
      );
    case 'short_neat':
      return (
        <path
          d="M32 48 C30 25, 90 25, 88 48 C84 36, 70 33, 60 33 C48 33, 36 37, 32 48 Z"
          fill={fill}
        />
      );
    case 'wavy_part':
      return (
        <g fill={fill}>
          <path d="M30 52 C28 24, 92 24, 90 52 C85 37, 68 32, 52 35 C42 37, 34 42, 30 52 Z" />
          <path d="M30 46 Q45 26 72 32 Q86 35 89 48 Q75 34 52 36 Q38 38 30 46 Z" />
        </g>
      );
    case 'curly_crown':
      return (
        <g fill={fill}>
          <circle cx="40" cy="34" r="10" />
          <circle cx="53" cy="29" r="11" />
          <circle cx="67" cy="29" r="11" />
          <circle cx="80" cy="34" r="10" />
          <circle cx="33" cy="43" r="8" />
          <circle cx="87" cy="43" r="8" />
        </g>
      );
    case 'long_flowing':
      return (
        <g fill={fill}>
          <path d="M28 46 C28 22, 92 22, 92 46 L95 86 C86 86, 84 68, 84 54 C80 36, 40 36, 36 54 C36 68, 34 86, 25 86 Z" />
        </g>
      );
    case 'bun_focus':
      return (
        <g fill={fill}>
          <circle cx="60" cy="20" r="10" />
          <path d="M32 48 C31 26, 89 26, 88 48 C83 36, 37 36, 32 48 Z" />
        </g>
      );
  }
}

function renderOutfit(
  style: AvatarOutfitStyle,
  colors: { primary: string; accent: string },
) {
  switch (style) {
    case 'hoodie':
      return (
        <g>
          <path
            d="M24 114 C26 86, 94 86, 96 114 Z"
            fill={colors.primary}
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
            y2="110"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="66"
            y1="98"
            x2="66"
            y2="110"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
    case 'academic_blazer':
      return (
        <g>
          <path
            d="M24 114 C26 86, 94 86, 96 114 Z"
            fill={colors.primary}
          />
          <polygon points="48,88 60,112 72,88" fill="#F8FAFC" />
          <polygon points="57,92 63,92 61,112 59,112" fill={colors.accent} />
        </g>
      );
    case 'kurta_vest':
      return (
        <g>
          <path
            d="M24 114 C26 86, 94 86, 96 114 Z"
            fill={colors.primary}
          />
          <path
            d="M46 87 L60 98 L74 87 L74 114 L46 114 Z"
            fill={colors.accent}
            opacity="0.35"
          />
          <line
            x1="60"
            y1="94"
            x2="60"
            y2="112"
            stroke="#FEF3C7"
            strokeWidth="2.5"
          />
        </g>
      );
    case 'varsity_jacket':
      return (
        <g>
          <path
            d="M24 114 C26 86, 94 86, 96 114 Z"
            fill={colors.primary}
          />
          <path d="M24 114 C25 96, 36 90, 42 89 L42 114 Z" fill="#F8FAFC" />
          <path d="M96 114 C95 96, 84 90, 78 89 L78 114 Z" fill="#F8FAFC" />
          <circle cx="60" cy="101" r="2" fill="#F8FAFC" />
          <circle cx="60" cy="108" r="2" fill="#F8FAFC" />
        </g>
      );
    case 'crewneck':
    default:
      return (
        <g>
          <path
            d="M24 114 C26 86, 94 86, 96 114 Z"
            fill={colors.primary}
          />
          <path
            d="M46 89 Q60 99 74 89"
            fill="none"
            stroke={colors.accent}
            strokeWidth="4"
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
      <g stroke={stroke} strokeWidth="2.2" fill="rgba(255,255,255,0.18)">
        <circle cx="48" cy="55" r="7.5" />
        <circle cx="72" cy="55" r="7.5" />
        <line x1="55.5" y1="55" x2="64.5" y2="55" />
      </g>
    );
  }

  return (
    <g stroke={stroke} strokeWidth="2.2" fill="rgba(56,189,248,0.15)">
      <rect x="40" y="49" width="16" height="11" rx="2.5" />
      <rect x="64" y="49" width="16" height="11" rx="2.5" />
      <line x1="56" y1="54" x2="64" y2="54" />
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
            d="M31 56 C31 25, 89 25, 89 56"
            fill="none"
            stroke="#0284C7"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect x="26" y="48" width="7" height="16" rx="3.5" fill="#0F172A" />
          <rect x="87" y="48" width="7" height="16" rx="3.5" fill="#0F172A" />
        </g>
      );
    case 'scholar_cap':
      return (
        <g>
          <polygon points="60,14 24,28 60,40 96,28" fill="#1E293B" />
          <rect x="42" y="34" width="36" height="6" rx="2" fill="#334155" />
          <path
            d="M84 31 L88 47"
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      );
    case 'laurel_crown':
      return (
        <g stroke="#10B981" strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M35 38 Q46 24 58 26" />
          <path d="M85 38 Q74 24 62 26" />
          <circle cx="60" cy="25" r="2.5" fill="#F59E0B" stroke="none" />
        </g>
      );
    case 'warm_beanie':
      return (
        <g>
          <path
            d="M32 42 C34 20, 86 20, 88 42 Z"
            fill="#D97706"
          />
          <rect x="30" y="38" width="60" height="7" rx="3.5" fill="#B45309" />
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
          <rect x="0" y="0" width="5" height="14" rx="2" fill="#F59E0B" />
          <polygon points="2.5,-4 0,0 5,0" fill="#FEF3C7" />
        </g>
      );
    case 'star_pin':
      return (
        <circle
          cx="75"
          cy="99"
          r="5"
          fill="#FBBF24"
          stroke="#FEF3C7"
          strokeWidth="1.5"
        />
      );
    case 'compass_badge':
      return (
        <g transform="translate(75, 99)">
          <circle r="6" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1.5" />
          <polygon points="0,-4 2,0 0,4 -2,0" fill="#FEF3C7" />
        </g>
      );
    case 'owl_emblem':
      return (
        <g transform="translate(75, 99)">
          <circle r="6.5" fill="#7C2D12" stroke="#FBBF24" strokeWidth="1.8" />
          <circle cx="-2" cy="-1" r="1.3" fill="#FEF3C7" />
          <circle cx="2" cy="-1" r="1.3" fill="#FEF3C7" />
        </g>
      );
    case 'grandmaster_crest':
      return (
        <g transform="translate(75, 99)">
          <polygon
            points="0,-8 7,-2 4,7 -4,7 -7,-2"
            fill="#F59E0B"
            stroke="#FEF3C7"
            strokeWidth="1.5"
          />
          <circle r="2.5" fill="#38BDF8" />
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
          <clipPath id={`${gradId}-clip`}>
            <circle cx="60" cy="60" r="56" />
          </clipPath>
        </defs>

        <circle cx="60" cy="60" r="56" fill={`url(#${gradId})`} />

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
          {renderOutfit(config.outfitStyle, outfit)}

          {/* Ears */}
          <circle cx="33" cy="58" r="6" fill={skin.shadow} />
          <circle cx="87" cy="58" r="6" fill={skin.shadow} />

          {/* Head */}
          <rect x="35" y="32" width="50" height="50" rx="24" fill={skin.base} />

          {/* Subtle cheeks */}
          <circle cx="44" cy="63" r="4" fill={skin.cheek} opacity="0.45" />
          <circle cx="76" cy="63" r="4" fill={skin.cheek} opacity="0.45" />

          {/* Eyes & Brows */}
          <circle cx="48" cy="55" r="2.6" fill="#0F172A" />
          <circle cx="72" cy="55" r="2.6" fill="#0F172A" />
          <circle cx="49" cy="54" r="0.9" fill="#FFFFFF" />
          <circle cx="73" cy="54" r="0.9" fill="#FFFFFF" />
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

          {/* Friendly expression */}
          <path
            d="M53 68 Q60 73 67 68"
            stroke="#7C2D12"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />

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
