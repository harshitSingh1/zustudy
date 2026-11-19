import React, { useId } from 'react';
import type { ZCoinRewardCatalogItem } from '@/services/commerce/commerceTypes';
import { cn } from '@/lib/utils/cn';

export interface CosmeticArtworkPreviewProps {
  item: ZCoinRewardCatalogItem;
  className?: string;
}

/**
 * Bespoke layered SVG collectible artwork for every Z-Coins Rewards Shop item.
 * Zero generic icons, emojis, or flat placeholder circles.
 */
export const CosmeticArtworkPreview: React.FC<CosmeticArtworkPreviewProps> = ({
  item,
  className,
}) => {
  const id = useId();

  // 1. ZUSTUDY Pro Passes (1M, 3M, 12M)
  if (item.category === 'pro_membership') {
    const isAnnual = item.linkedPlanCode === 'pro_annual';
    const isQuarterly = item.linkedPlanCode === 'pro_quarterly';
    const durationText = isAnnual
      ? '12 MONTHS'
      : isQuarterly
        ? '3 MONTHS'
        : '1 MONTH';

    return (
      <div
        className={cn(
          'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border',
          isAnnual
            ? 'border-cyan-400/45 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#083344]'
            : isQuarterly
              ? 'border-violet-400/45 bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#4C1D95]'
              : 'border-amber-400/40 bg-gradient-to-br from-[#1E1B4B] via-[#2E1065] to-[#451A03]',
          className,
        )}
      >
        <svg viewBox="0 0 220 112" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id={`${id}-shield`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isAnnual ? '#22D3EE' : '#A78BFA'} />
              <stop offset="100%" stopColor={isAnnual ? '#4F46E5' : '#EC4899'} />
            </linearGradient>
          </defs>
          {/* Ambient radial glow & grid */}
          <circle cx="62" cy="56" r="44" fill={isAnnual ? '#22D3EE' : '#F59E0B'} opacity="0.14" />
          <path d="M0 88 L220 34" stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="1" />
          <path d="M0 104 L220 50" stroke="#FFFFFF" strokeOpacity="0.05" strokeWidth="1" />

          {/* Dimensional Pro Crest Shield */}
          <g transform="translate(30, 18)">
            <path
              d="M32 2L60 14V38C60 56 47 68 32 74C17 68 4 56 4 38V14L32 2Z"
              fill={`url(#${id}-shield)`}
              stroke={`url(#${id}-gold)`}
              strokeWidth="2.5"
            />
            <path
              d="M32 9L53 18V37C53 51 43 60 32 65C21 60 11 51 11 37V18L32 9Z"
              fill="#0B1026"
              fillOpacity="0.72"
            />
            {/* Crown inside crest */}
            <path
              d="M19 45L21.5 29L27.5 35.5L32 25L36.5 35.5L42.5 29L45 45H19Z"
              fill={`url(#${id}-gold)`}
              stroke="#FEF9C3"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <rect x="20.5" y="47.5" width="23" height="3.2" rx="1.6" fill="#FEF3C7" />
          </g>

          {/* Typography block inside card */}
          <text
            x="108"
            y="43"
            fill="#FDE68A"
            fontSize="10"
            fontWeight="800"
            letterSpacing="1.8"
          >
            ZUSTUDY PRO
          </text>
          <text
            x="108"
            y="67"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="900"
            letterSpacing="-0.3"
          >
            {durationText}
          </text>
          <text x="108" y="84" fill="#CBD5E1" fontSize="9.5" fontWeight="600">
            Full Calendar-Month Pass
          </text>
        </svg>
      </div>
    );
  }

  // 2. Editorial Community Profile Theme
  if (item.assetKey === 'theme_community_scholar') {
    return (
      <div
        className={cn(
          'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-orange-500/35 bg-gradient-to-br from-[#FFF7ED] via-[#FFEDD5] to-[#F5E6D3] dark:from-[#1C1412] dark:via-[#2A1812] dark:to-[#18151F]',
          className,
        )}
      >
        <svg viewBox="0 0 220 112" className="h-full w-full" aria-hidden="true">
          {/* Editorial scholarly gridlines */}
          <path d="M24 0V112M56 0V112M88 0V112M120 0V112M152 0V112M184 0V112" stroke="#EA580C" strokeOpacity="0.1" strokeWidth="1" />
          <path d="M0 28H220M0 56H220M0 84H220" stroke="#EA580C" strokeOpacity="0.1" strokeWidth="1" />
          {/* Mini profile card mockup */}
          <rect x="24" y="16" width="172" height="80" rx="12" fill="#FFFFFF" fillOpacity="0.9" stroke="#EA580C" strokeOpacity="0.45" strokeWidth="1.4" />
          <rect x="24" y="16" width="172" height="24" rx="12" fill="#C2410C" />
          <rect x="24" y="28" width="172" height="12" fill="#C2410C" />
          <circle cx="48" cy="40" r="13" fill="#FED7AA" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx="48" cy="38" r="5" fill="#9A3412" />
          <path d="M39 49C41 44 55 44 57 49" fill="#9A3412" />
          <rect x="68" y="45" width="76" height="7" rx="3.5" fill="#7C2D12" />
          <rect x="68" y="57" width="48" height="5" rx="2.5" fill="#EA580C" opacity="0.55" />
          {/* Swatches */}
          <rect x="36" y="72" width="44" height="14" rx="4" fill="#EA580C" opacity="0.22" />
          <rect x="86" y="72" width="44" height="14" rx="4" fill="#D97706" opacity="0.22" />
          <rect x="136" y="72" width="48" height="14" rx="4" fill="#78716C" opacity="0.2" />
        </svg>
      </div>
    );
  }

  // 3. Celestial Midnight Profile Theme
  if (item.assetKey === 'theme_pro_celestial' || item.category === 'profile_theme') {
    return (
      <div
        className={cn(
          'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-indigo-400/40 bg-gradient-to-br from-[#070B1A] via-[#1E1B4B] to-[#311068]',
          className,
        )}
      >
        <svg viewBox="0 0 220 112" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id={`${id}-neb`} cx="30%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#070B1A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="220" height="112" fill={`url(#${id}-neb)`} />
          {/* Constellation lines & golden stars */}
          <path d="M20 26L54 18L88 32L134 16L176 28L200 16" stroke="#FDE68A" strokeOpacity="0.35" strokeWidth="1" fill="none" />
          <circle cx="20" cy="26" r="2.2" fill="#FEF08A" />
          <circle cx="54" cy="18" r="1.8" fill="#BAE6FD" />
          <circle cx="88" cy="32" r="2.4" fill="#FDE68A" />
          <circle cx="134" cy="16" r="2" fill="#C4B5FD" />
          <circle cx="176" cy="28" r="2.3" fill="#FEF08A" />
          {/* Mini midnight scholar card */}
          <rect x="28" y="34" width="164" height="64" rx="11" fill="#10172E" fillOpacity="0.92" stroke="#818CF8" strokeOpacity="0.55" strokeWidth="1.4" />
          <circle cx="52" cy="60" r="13" fill="#312E81" stroke="#FBBF24" strokeWidth="2" />
          <rect x="74" y="50" width="84" height="7" rx="3.5" fill="#F8FAFC" />
          <rect x="74" y="63" width="54" height="5" rx="2.5" fill="#818CF8" />
          <rect x="74" y="75" width="96" height="10" rx="4" fill="#4F46E5" fillOpacity="0.35" stroke="#6366F1" strokeOpacity="0.5" />
        </svg>
      </div>
    );
  }

  // 4. Avatar Frames (Cosmic, Diamond, Golden Elite)
  if (item.category === 'avatar_frame') {
    if (item.assetKey === 'frame_diamond_prism') {
      return (
        <div
          className={cn(
            'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-cyan-400/40 bg-gradient-to-br from-[#071324] via-[#0B2239] to-[#0E2F44]',
            className,
          )}
        >
          <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}-dia`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#CFFAFE" />
                <stop offset="50%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>
            <circle cx="90" cy="56" r="46" fill="#22D3EE" opacity="0.12" />
            {/* Octagonal crystalline prism frame */}
            <polygon
              points="90,11 122,24 135,56 122,88 90,101 58,88 45,56 58,24"
              fill="none"
              stroke={`url(#${id}-dia)`}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <circle cx="90" cy="56" r="36" fill="#0B132B" stroke="#67E8F9" strokeWidth="2.2" />
            {/* Faceted diamond gems at cardinal points */}
            <polygon points="90,5 97,14 90,22 83,14" fill="#A5F3FC" stroke="#083344" strokeWidth="1.2" />
            <polygon points="90,90 97,98 90,107 83,98" fill="#22D3EE" stroke="#083344" strokeWidth="1.2" />
            <polygon points="39,56 47,50 53,56 47,62" fill="#67E8F9" />
            <polygon points="141,56 133,50 127,56 133,62" fill="#67E8F9" />
            {/* Center scholar silhouette */}
            <circle cx="90" cy="50" r="11" fill="#1E293B" stroke="#38BDF8" strokeOpacity="0.45" />
            <path d="M72 78C75 66 105 66 108 78" fill="#1E293B" />
          </svg>
        </div>
      );
    }

    if (item.assetKey === 'frame_golden_elite') {
      return (
        <div
          className={cn(
            'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-amber-400/45 bg-gradient-to-br from-[#1C1408] via-[#2A1D0A] to-[#111528]',
            className,
          )}
        >
          <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}-goldf`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <circle cx="90" cy="56" r="46" fill="#F59E0B" opacity="0.14" />
            {/* Outer brushed gold double ring */}
            <circle cx="90" cy="56" r="41" fill="none" stroke={`url(#${id}-goldf)`} strokeWidth="5.2" />
            <circle cx="90" cy="56" r="35" fill="#0F172A" stroke="#FEF08A" strokeOpacity="0.6" strokeWidth="1.3" />
            {/* Laurel leaf accents left & right */}
            <path d="M46 66C42 54 45 40 54 30" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M134 66C138 54 135 40 126 30" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Apex crown crest */}
            <path d="M79 16L82.5 8L90 13L97.5 8L101 16H79Z" fill="#FEF08A" stroke="#78350F" strokeWidth="1.2" strokeLinejoin="round" />
            {/* Center scholar silhouette */}
            <circle cx="90" cy="50" r="11" fill="#1E293B" stroke="#FBBF24" strokeOpacity="0.45" />
            <path d="M72 78C75 66 105 66 108 78" fill="#1E293B" />
          </svg>
        </div>
      );
    }

    // Cosmic Frame
    return (
      <div
        className={cn(
          'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-violet-400/40 bg-gradient-to-br from-[#0F0B2A] via-[#1E1650] to-[#111827]',
          className,
        )}
      >
        <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-cos`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C4B5FD" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          <ellipse cx="90" cy="56" rx="58" ry="20" transform="rotate(-18 90 56)" fill="none" stroke="#A78BFA" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="5 4" />
          <circle cx="90" cy="56" r="40" fill="none" stroke={`url(#${id}-cos)`} strokeWidth="4.6" />
          <circle cx="90" cy="56" r="34.5" fill="#0B1026" stroke="#DDD6FE" strokeOpacity="0.4" strokeWidth="1.2" />
          {/* Orbiting constellation nodes */}
          <circle cx="46" cy="36" r="3.4" fill="#F472B6" />
          <circle cx="136" cy="40" r="3.2" fill="#38BDF8" />
          <circle cx="90" cy="14" r="4" fill="#FEF08A" />
          <circle cx="128" cy="84" r="2.8" fill="#C4B5FD" />
          {/* Silhouette */}
          <circle cx="90" cy="50" r="11" fill="#1E293B" stroke="#A78BFA" strokeOpacity="0.45" />
          <path d="M72 78C75 66 105 66 108 78" fill="#1E293B" />
        </svg>
      </div>
    );
  }

  // 5. Avatar Auras (Scholar Aura & Cosmic Aura)
  if (item.category === 'avatar_aura') {
    const isCosmic = item.assetKey === 'cosmic_aura';
    return (
      <div
        className={cn(
          'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border',
          isCosmic
            ? 'border-purple-400/45 bg-gradient-to-br from-[#0B0622] via-[#220B4E] to-[#0F172A]'
            : 'border-amber-400/40 bg-gradient-to-br from-[#0E172A] via-[#1B254B] to-[#261D0B]',
          className,
        )}
      >
        <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id={`${id}-aura`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isCosmic ? '#A855F7' : '#FBBF24'} stopOpacity="0.65" />
              <stop offset="55%" stopColor={isCosmic ? '#38BDF8' : '#38BDF8'} stopOpacity="0.22" />
              <stop offset="100%" stopColor="#070B1A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="90" cy="56" r="50" fill={`url(#${id}-aura)`} />
          <circle
            cx="90"
            cy="56"
            r="38"
            fill="none"
            stroke={isCosmic ? '#C084FC' : '#FDE68A'}
            strokeWidth="2.2"
            strokeDasharray={isCosmic ? '8 5' : '4 4'}
          />
          <circle
            cx="90"
            cy="56"
            r="28"
            fill="#0F172A"
            stroke={isCosmic ? '#38BDF8' : '#F59E0B'}
            strokeWidth="1.8"
          />
          {/* Silhouette */}
          <circle cx="90" cy="50" r="8.5" fill="#334155" />
          <path d="M76 72C79 62 101 62 104 72" fill="#334155" />
          {/* Energy sparks */}
          <path d="M46 28L48 22L50 28L56 30L50 32L48 38L46 32L40 30Z" fill={isCosmic ? '#F472B6' : '#FEF08A'} />
          <path d="M134 72L135.5 67L137 72L142 73.5L137 75L135.5 80L134 75L129 73.5Z" fill="#38BDF8" />
        </svg>
      </div>
    );
  }

  // 6. Decorations & Particle Effects
  if (item.category === 'decoration_effect') {
    const isParticles = item.assetKey === 'effect_starlight_spark';
    return (
      <div
        className={cn(
          'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-indigo-400/35 bg-gradient-to-br from-[#0A1026] via-[#172145] to-[#1D1540]',
          className,
        )}
      >
        {isParticles ? (
          <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
            <path d="M30 82C60 36 120 36 150 82" stroke="#818CF8" strokeOpacity="0.4" strokeWidth="1.6" fill="none" strokeDasharray="3 4" />
            <path d="M42 28L45 18L48 28L58 31L48 34L45 44L42 34L32 31Z" fill="#FEF08A" />
            <path d="M90 20L93.5 9L97 20L108 23.5L97 27L93.5 38L90 27L79 23.5Z" fill="#38BDF8" />
            <path d="M132 42L134.5 34L137 42L145 44.5L137 47L134.5 55L132 47L124 44.5Z" fill="#F472B6" />
            <circle cx="62" cy="72" r="3" fill="#C4B5FD" />
            <circle cx="114" cy="78" r="2.6" fill="#FDE68A" />
            <circle cx="90" cy="64" r="14" fill="#1E293B" stroke="#818CF8" strokeWidth="1.6" />
          </svg>
        ) : (
          <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
            {/* Exclusive Geometric Laurel Ribbon & Seal */}
            <path d="M52 82C38 64 40 38 60 24" stroke="#FBBF24" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <path d="M128 82C142 64 140 38 120 24" stroke="#FBBF24" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            {/* Ribbon tails */}
            <path d="M74 74L64 100L77 93L84 102L90 78Z" fill="#4F46E5" stroke="#C7D2FE" strokeWidth="1" />
            <path d="M106 74L116 100L103 93L96 102L90 78Z" fill="#7C3AED" stroke="#DDD6FE" strokeWidth="1" />
            {/* Central Scholar Medallion */}
            <circle cx="90" cy="52" r="24" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.5" />
            <circle cx="90" cy="52" r="17" fill="#1E1B4B" />
            <polygon points="90,39 94,48 103,49 96,55 98,64 90,59 82,64 84,55 77,49 86,48" fill="#FEF08A" />
          </svg>
        )}
      </div>
    );
  }

  // 7. Outfits & Accessories (Scholar Commander Coat & Royal Scholar Insignia)
  const isBrooch = item.assetKey === 'royal_scholar_brooch';
  return (
    <div
      className={cn(
        'relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-amber-400/35 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#271C3B]',
        className,
      )}
    >
      {isBrooch ? (
        <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-gem`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E879F9" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
          </defs>
          <circle cx="90" cy="56" r="40" fill="#A855F7" opacity="0.16" />
          {/* Ornate gold brooch wings */}
          <path d="M52 56L70 44L74 56L70 68Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
          <path d="M128 56L110 44L106 56L110 68Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
          {/* Amethyst crest diamond */}
          <polygon points="90,20 114,56 90,92 66,56" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.2" />
          <polygon points="90,28 106,56 90,84 74,56" fill={`url(#${id}-gem)`} />
          <polygon points="90,38 98,56 90,74 82,56" fill="#F5D0FE" opacity="0.55" />
        </svg>
      ) : (
        <svg viewBox="0 0 180 112" className="h-full w-full" aria-hidden="true">
          {/* Tailored Scholar Commander Coat */}
          <path
            d="M44 106L54 44C57 34 67 28 78 26L90 48L102 26C113 28 123 34 126 44L136 106H44Z"
            fill="#1E293B"
            stroke="#6366F1"
            strokeWidth="2"
          />
          {/* Structured gold shoulder epaulets */}
          <rect x="48" y="34" width="18" height="7" rx="3.5" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
          <rect x="114" y="34" width="18" height="7" rx="3.5" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
          {/* Crisp collar & lapels */}
          <polygon points="78,26 90,48 72,62 66,34" fill="#312E81" stroke="#FBBF24" strokeWidth="1.2" />
          <polygon points="102,26 90,48 108,62 114,34" fill="#312E81" stroke="#FBBF24" strokeWidth="1.2" />
          {/* Inner shirt & tie */}
          <polygon points="82,26 98,26 90,52" fill="#F8FAFC" />
          <polygon points="87,32 93,32 94,60 90,66 86,60" fill="#4F46E5" />
          {/* Brass crest buttons */}
          <circle cx="81" cy="76" r="3" fill="#FDE68A" />
          <circle cx="99" cy="76" r="3" fill="#FDE68A" />
          <circle cx="81" cy="90" r="3" fill="#FDE68A" />
          <circle cx="99" cy="90" r="3" fill="#FDE68A" />
        </svg>
      )}
    </div>
  );
};
