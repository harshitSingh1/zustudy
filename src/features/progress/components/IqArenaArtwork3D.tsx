import React from 'react';
import { cn } from '@/lib/utils';

export type IqArenaArtworkVariant =
  | 'speed_math_time_attack'
  | 'speed_math_endless_survival'
  | 'pattern_forge'
  | 'grid_recall'
  | 'word_hunt';

interface IqArenaArtwork3DProps {
  variant: IqArenaArtworkVariant;
  className?: string;
}

/**
 * Pure, locally rendered inline SVG vector illustrations for IQ Arena.
 * Zero raster images, zero external network requests, instant rendering.
 */
export const IqArenaArtwork3D: React.FC<IqArenaArtwork3DProps> = ({
  variant,
  className,
}) => {
  if (variant === 'speed_math_time_attack') {
    return (
      <div
        aria-hidden="true"
        data-testid="vector-art-time-attack"
        className={cn(
          'relative overflow-hidden rounded-2xl select-none pointer-events-none',
          'bg-gradient-to-br from-slate-950 via-indigo-950 to-cyan-950 border border-cyan-400/25 shadow-inner',
          className,
        )}
      >
        <svg
          viewBox="0 0 360 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="ta-bg-glow" x1="0" y1="0" x2="360" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#6366F1" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.28" />
            </linearGradient>
            <linearGradient id="ta-ring-grad" x1="120" y1="20" x2="240" y2="140" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
            <linearGradient id="ta-bolt-grad" x1="165" y1="35" x2="205" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#C084FC" />
            </linearGradient>
          </defs>

          <rect width="360" height="160" fill="url(#ta-bg-glow)" />

          {/* Speed trails */}
          <path
            d="M18 44H88M10 80H72M24 116H96"
            stroke="#22D3EE"
            strokeWidth="3"
            strokeLinecap="round"
            strokeOpacity="0.55"
            className="motion-safe:animate-pulse"
          />
          <path
            d="M268 42H340M284 80H348M262 118H332"
            stroke="#A855F7"
            strokeWidth="3"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />

          {/* Floating math tiles left */}
          <g transform="translate(34, 24)">
            <rect width="42" height="32" rx="9" fill="#0F172A" stroke="#22D3EE" strokeOpacity="0.55" strokeWidth="1.5" />
            <text x="21" y="22" textAnchor="middle" fill="#67E8F9" fontSize="18" fontWeight="800" fontFamily="monospace">
              +7
            </text>
          </g>
          <g transform="translate(26, 98)">
            <rect width="44" height="32" rx="9" fill="#0F172A" stroke="#818CF8" strokeOpacity="0.55" strokeWidth="1.5" />
            <text x="22" y="22" textAnchor="middle" fill="#C7D2FE" fontSize="18" fontWeight="800" fontFamily="monospace">
              ×9
            </text>
          </g>

          {/* Floating math tiles right */}
          <g transform="translate(282, 24)">
            <rect width="46" height="32" rx="9" fill="#0F172A" stroke="#C084FC" strokeOpacity="0.55" strokeWidth="1.5" />
            <text x="23" y="22" textAnchor="middle" fill="#E9D5FF" fontSize="17" fontWeight="800" fontFamily="monospace">
              ÷4
            </text>
          </g>
          <g transform="translate(286, 98)">
            <rect width="46" height="32" rx="9" fill="#0F172A" stroke="#22D3EE" strokeOpacity="0.55" strokeWidth="1.5" />
            <text x="23" y="22" textAnchor="middle" fill="#67E8F9" fontSize="16" fontWeight="800" fontFamily="monospace">
              =84
            </text>
          </g>

          {/* Stylized Stopwatch Crown & Plunger */}
          <rect x="171" y="10" width="18" height="8" rx="3" fill="#38BDF8" />
          <rect x="176" y="18" width="8" height="8" fill="#67E8F9" />
          <path d="M216 28L226 18" stroke="#C084FC" strokeWidth="4" strokeLinecap="round" />

          {/* Stopwatch Outer & Inner Dial */}
          <circle
            cx="180"
            cy="84"
            r="56"
            fill="#090D16"
            stroke="url(#ta-ring-grad)"
            strokeWidth="5"
          />
          <circle
            cx="180"
            cy="84"
            r="46"
            stroke="#22D3EE"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="6 6"
          />

          {/* Clock ticks */}
          <path
            d="M180 34V40M180 128V134M130 84H136M224 84H230"
            stroke="#67E8F9"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Electric Lightning Bolt inside Stopwatch */}
          <path
            d="M187 46L160 85H181L173 122L204 79H182L187 46Z"
            fill="url(#ta-bolt-grad)"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'speed_math_endless_survival') {
    return (
      <div
        aria-hidden="true"
        data-testid="vector-art-endless-survival"
        className={cn(
          'relative overflow-hidden rounded-2xl select-none pointer-events-none',
          'bg-gradient-to-br from-slate-950 via-purple-950 to-indigo-950 border border-violet-400/25 shadow-inner',
          className,
        )}
      >
        <svg
          viewBox="0 0 360 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="es-bg-glow" x1="0" y1="0" x2="360" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.24" />
              <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#84CC16" stopOpacity="0.20" />
            </linearGradient>
            <linearGradient id="es-shield-grad" x1="130" y1="18" x2="230" y2="142" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="55%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#84CC16" />
            </linearGradient>
            <linearGradient id="es-infinity-grad" x1="132" y1="68" x2="228" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A3E635" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#C084FC" />
            </linearGradient>
          </defs>

          <rect width="360" height="160" fill="url(#es-bg-glow)" />

          {/* Ascending streak progression bars */}
          <g opacity="0.75">
            <rect x="28" y="96" width="10" height="34" rx="5" fill="#6366F1" />
            <rect x="44" y="80" width="10" height="50" rx="5" fill="#8B5CF6" />
            <rect x="60" y="62" width="10" height="68" rx="5" fill="#38BDF8" />
            <rect x="76" y="42" width="10" height="88" rx="5" fill="#A3E635" className="motion-safe:animate-pulse" />
          </g>

          {/* Floating mathematical symbols */}
          <g transform="translate(274, 24)">
            <rect width="50" height="32" rx="9" fill="#0F172A" stroke="#A3E635" strokeOpacity="0.6" strokeWidth="1.5" />
            <text x="25" y="22" textAnchor="middle" fill="#Bef264" fontSize="16" fontWeight="800" fontFamily="monospace">
              √144
            </text>
          </g>
          <g transform="translate(280, 96)">
            <rect width="46" height="32" rx="9" fill="#0F172A" stroke="#C084FC" strokeOpacity="0.6" strokeWidth="1.5" />
            <text x="23" y="22" textAnchor="middle" fill="#E9D5FF" fontSize="17" fontWeight="800" fontFamily="monospace">
              15²
            </text>
          </g>
          <g transform="translate(28, 20)">
            <rect width="44" height="30" rx="8" fill="#0F172A" stroke="#60A5FA" strokeOpacity="0.55" strokeWidth="1.5" />
            <text x="22" y="20" textAnchor="middle" fill="#93C5FD" fontSize="16" fontWeight="800" fontFamily="monospace">
              25%
            </text>
          </g>

          {/* Protective Shield Emblem */}
          <path
            d="M180 18L234 38V78C234 112 210 135 180 146C150 135 126 112 126 78V38L180 18Z"
            fill="#090D16"
            stroke="url(#es-shield-grad)"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path
            d="M180 28L224 44V77C224 105 204 125 180 135C156 125 136 105 136 77V44L180 28Z"
            stroke="#A855F7"
            strokeOpacity="0.3"
            strokeWidth="1.5"
          />

          {/* Infinity Symbol inside Shield */}
          <path
            d="M156 66C145 66 138 73 138 82C138 91 145 98 156 98C168 98 175 66 204 66C215 66 222 73 222 82C222 91 215 98 204 98C192 98 185 66 156 66Z"
            stroke="url(#es-infinity-grad)"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (variant === 'pattern_forge') {
    return (
      <div
        aria-hidden="true"
        data-testid="vector-art-pattern-forge"
        className={cn(
          'relative overflow-hidden rounded-2xl select-none pointer-events-none',
          'bg-gradient-to-br from-slate-950 via-teal-950 to-cyan-950 border border-teal-400/25 shadow-inner',
          className,
        )}
      >
        <svg
          viewBox="0 0 320 140"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="pf-line-grad" x1="30" y1="70" x2="290" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14B8A6" />
              <stop offset="60%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>

          {/* Subtle geometric constellation grid */}
          <circle cx="52" cy="26" r="2.5" fill="#2DD4BF" fillOpacity="0.5" />
          <circle cx="160" cy="18" r="2.5" fill="#22D3EE" fillOpacity="0.5" />
          <circle cx="268" cy="28" r="2.5" fill="#38BDF8" fillOpacity="0.5" />
          <path
            d="M52 26L160 18L268 28"
            stroke="#2DD4BF"
            strokeOpacity="0.28"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Connecting rule arcs */}
          <path
            d="M56 52C72 30 96 30 112 52"
            stroke="#2DD4BF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <text x="84" y="34" textAnchor="middle" fill="#5EEAD4" fontSize="11" fontWeight="700" fontFamily="monospace">
            ×3
          </text>

          <path
            d="M128 52C144 30 168 30 184 52"
            stroke="#22D3EE"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <text x="156" y="34" textAnchor="middle" fill="#67E8F9" fontSize="11" fontWeight="700" fontFamily="monospace">
            ×3
          </text>

          <path
            d="M200 52C216 30 240 30 256 52"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <text x="228" y="34" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="700" fontFamily="monospace">
            ×3
          </text>

          {/* Horizontal spine */}
          <line x1="48" y1="82" x2="272" y2="82" stroke="url(#pf-line-grad)" strokeWidth="3" />

          {/* Sequence Node 1: 2 */}
          <g transform="translate(24, 56)">
            <rect width="52" height="52" rx="14" fill="#0F172A" stroke="#14B8A6" strokeWidth="2.5" />
            <text x="26" y="33" textAnchor="middle" fill="#CCFBF1" fontSize="20" fontWeight="800" fontFamily="monospace">
              2
            </text>
          </g>

          {/* Sequence Node 2: 6 */}
          <g transform="translate(96, 56)">
            <rect width="52" height="52" rx="14" fill="#0F172A" stroke="#06B6D4" strokeWidth="2.5" />
            <text x="26" y="33" textAnchor="middle" fill="#CFFAFE" fontSize="20" fontWeight="800" fontFamily="monospace">
              6
            </text>
          </g>

          {/* Sequence Node 3: 18 */}
          <g transform="translate(168, 56)">
            <rect width="52" height="52" rx="14" fill="#0F172A" stroke="#0EA5E9" strokeWidth="2.5" />
            <text x="26" y="33" textAnchor="middle" fill="#E0F2FE" fontSize="19" fontWeight="800" fontFamily="monospace">
              18
            </text>
          </g>

          {/* Sequence Node 4: Glowing Missing Tile (?) */}
          <g transform="translate(240, 56)">
            <rect
              width="56"
              height="52"
              rx="14"
              fill="#042F2E"
              stroke="#2DD4BF"
              strokeWidth="3"
              className="motion-safe:animate-pulse"
            />
            <text x="28" y="34" textAnchor="middle" fill="#5EEAD4" fontSize="24" fontWeight="900" fontFamily="monospace">
              ?
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (variant === 'grid_recall') {
    const activeCells = new Set([1, 4, 6, 11, 14]);
    return (
      <div
        aria-hidden="true"
        data-testid="vector-art-grid-recall"
        className={cn(
          'relative overflow-hidden rounded-2xl select-none pointer-events-none',
          'bg-gradient-to-br from-slate-950 via-stone-950 to-emerald-950 border border-amber-400/25 shadow-inner',
          className,
        )}
      >
        <svg
          viewBox="0 0 320 140"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="gr-cell-lit" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#84CC16" />
            </linearGradient>
          </defs>

          {/* Decorative corner brackets */}
          <path d="M84 22H72V34" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M236 22H248V34" stroke="#A3E635" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M84 118H72V106" stroke="#A3E635" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M236 118H248V106" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />

          {/* 4x4 Spatial Memory Matrix */}
          <g transform="translate(106, 16)">
            {Array.from({ length: 16 }).map((_, idx) => {
              const row = Math.floor(idx / 4);
              const col = idx % 4;
              const x = col * 28;
              const y = row * 28;
              const isLit = activeCells.has(idx);

              return (
                <g key={idx} transform={`translate(${x}, ${y})`}>
                  <rect
                    width="23"
                    height="23"
                    rx="6"
                    fill={isLit ? 'url(#gr-cell-lit)' : '#0F172A'}
                    stroke={isLit ? '#FEF08A' : '#334155'}
                    strokeWidth={isLit ? '1.8' : '1.2'}
                  />
                  {isLit && (
                    <circle cx="11.5" cy="11.5" r="3.2" fill="#090D16" />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    );
  }

  // variant === 'word_hunt'
  return (
    <div
      aria-hidden="true"
      data-testid="vector-art-word-hunt"
      className={cn(
        'relative overflow-hidden rounded-2xl select-none pointer-events-none',
        'bg-gradient-to-br from-slate-950 via-violet-950 to-rose-950 border border-rose-400/25 shadow-inner',
        className,
      )}
    >
      <svg
        viewBox="0 0 320 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="wh-pill-grad" x1="58" y1="42" x2="206" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="50%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>

        {/* Decorative Word Tags on left/right */}
        <g transform="translate(18, 24)">
          <rect width="46" height="22" rx="6" fill="#1E1B4B" stroke="#A3E635" strokeWidth="1.4" />
          <text x="23" y="15" textAnchor="middle" fill="#BEF264" fontSize="10" fontWeight="800" fontFamily="monospace">
            MIND✓
          </text>
        </g>
        <g transform="translate(18, 92)">
          <rect width="46" height="22" rx="6" fill="#1E1B4B" stroke="#FB7185" strokeWidth="1.4" />
          <text x="23" y="15" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontWeight="800" fontFamily="monospace">
            SPARK
          </text>
        </g>

        {/* 4x3 Compact Letter Grid */}
        <g transform="translate(82, 20)">
          {/* Highlighted connected word capsule across top row (M - I - N - D) */}
          <rect
            x="2"
            y="2"
            width="140"
            height="30"
            rx="15"
            fill="url(#wh-pill-grad)"
            fillOpacity="0.28"
            stroke="url(#wh-pill-grad)"
            strokeWidth="2.2"
          />

          {[
            ['M', 'I', 'N', 'D'],
            ['S', 'P', 'A', 'R'],
            ['L', 'O', 'G', 'K'],
          ].map((rowLetters, rIdx) =>
            rowLetters.map((letter, cIdx) => {
              const x = cIdx * 36;
              const y = rIdx * 34;
              const isHighlighted = rIdx === 0;
              return (
                <g key={`${rIdx}-${cIdx}`} transform={`translate(${x}, ${y})`}>
                  <rect
                    x="4"
                    y="4"
                    width="26"
                    height="26"
                    rx="7"
                    fill={isHighlighted ? '#FB7185' : '#0F172A'}
                    fillOpacity={isHighlighted ? '0.25' : '0.9'}
                    stroke={isHighlighted ? '#FDE047' : '#475569'}
                    strokeWidth="1.4"
                  />
                  <text
                    x="17"
                    y="22"
                    textAnchor="middle"
                    fill={isHighlighted ? '#FEF08A' : '#E2E8F0'}
                    fontSize="14"
                    fontWeight="800"
                    fontFamily="monospace"
                  >
                    {letter}
                  </text>
                </g>
              );
            }),
          )}
        </g>

        {/* Stylized Magnifying Glass */}
        <g transform="translate(230, 56)">
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="#0F172A"
            fillOpacity="0.75"
            stroke="#FBBF24"
            strokeWidth="4"
          />
          <path
            d="M39 39L56 56"
            stroke="#FB7185"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <text
            x="24"
            y="29"
            textAnchor="middle"
            fill="#A3E635"
            fontSize="15"
            fontWeight="900"
            fontFamily="monospace"
          >
            A–Z
          </text>
        </g>
      </svg>
    </div>
  );
};
