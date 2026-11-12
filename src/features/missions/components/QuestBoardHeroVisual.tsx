import { motion, useReducedMotion } from 'framer-motion';

interface QuestBoardHeroVisualProps {
  completedCount: number;
  totalCount: number;
  currentLevel: number;
}

/**
 * 3D-inspired Fantasy RPG visual: Floating Magical Quest Compass & Ancient Adventure Portal.
 * Uses layered SVG perspective geometry, cyan/violet/emerald/gold accents, and subtle floating motion.
 */
export function QuestBoardHeroVisual({
  completedCount,
  totalCount,
  currentLevel,
}: QuestBoardHeroVisualProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeTotal = Math.max(1, totalCount);
  const ratio = Math.min(1, Math.max(0, completedCount / safeTotal));

  return (
    <div
      className="relative flex h-36 w-36 shrink-0 items-center justify-center select-none sm:h-40 sm:w-40"
      aria-hidden="true"
    >
      {/* Ambient multi-layered magical aura */}
      <div className="pointer-events-none absolute inset-2 rounded-full bg-gradient-to-tr from-sky-500/25 via-violet-500/25 to-amber-400/20 blur-2xl dark:from-sky-400/30 dark:via-violet-500/35 dark:to-emerald-400/25" />

      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : {
                y: [-4, 4, -4],
                rotateZ: [-1.5, 1.5, -1.5],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 5.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="relative h-full w-full"
      >
        <svg
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full drop-shadow-[0_12px_24px_rgba(124,58,237,0.28)]"
        >
          <defs>
            <linearGradient
              id="questPortalOuter"
              x1="20"
              y1="20"
              x2="180"
              y2="180"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>

            <linearGradient
              id="questGoldRim"
              x1="40"
              y1="30"
              x2="160"
              y2="170"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>

            <linearGradient
              id="questCrystalCore"
              x1="75"
              y1="55"
              x2="125"
              y2="145"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="45%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>

            <linearGradient
              id="questIslandBase"
              x1="50"
              y1="135"
              x2="150"
              y2="180"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>

            <radialGradient
              id="questCoreGlow"
              cx="50%"
              cy="46%"
              r="45%"
            >
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.55" />
              <stop offset="60%" stopColor="#8B5CF6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 3D Floating Pedestal Shadow */}
          <ellipse
            cx="100"
            cy="176"
            rx="52"
            ry="10"
            fill="url(#questPortalOuter)"
            opacity="0.28"
          />

          {/* Layered 3D Hexagonal Pedestal Base */}
          <polygon
            points="52,148 100,134 148,148 134,166 66,166"
            fill="url(#questIslandBase)"
            stroke="url(#questPortalOuter)"
            strokeWidth="2"
          />
          <polygon
            points="66,166 134,166 122,175 78,175"
            fill="#090D16"
            stroke="#38BDF8"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />

          {/* Magical Portal Glow Backdrop */}
          <circle cx="100" cy="92" r="64" fill="url(#questCoreGlow)" />

          {/* Outer Astrolabe Compass Ring */}
          <circle
            cx="100"
            cy="92"
            r="56"
            stroke="url(#questPortalOuter)"
            strokeWidth="3"
            strokeDasharray="10 6"
            opacity="0.85"
          />

          {/* Inner Golden RPG Ring */}
          <circle
            cx="100"
            cy="92"
            r="46"
            stroke="url(#questGoldRim)"
            strokeWidth="2.5"
            opacity="0.9"
          />

          {/* Active Quest Completion Arc */}
          <circle
            cx="100"
            cy="92"
            r="46"
            stroke="#10B981"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${Math.round(ratio * 289)} 289`}
            transform="rotate(-90 100 92)"
          />

          {/* Compass Cardinal Spikes (N / S / E / W) */}
          <polygon points="100,24 106,44 94,44" fill="url(#questGoldRim)" />
          <polygon points="100,160 106,140 94,140" fill="url(#questGoldRim)" />
          <polygon points="32,92 52,86 52,98" fill="url(#questGoldRim)" />
          <polygon points="168,92 148,86 148,98" fill="url(#questGoldRim)" />

          {/* 3D Faceted Magical Crystal Core */}
          <polygon
            points="100,48 124,88 100,132 76,88"
            fill="url(#questCrystalCore)"
            stroke="#E0F2FE"
            strokeWidth="1.5"
          />
          {/* Crystal Left Highlight Facet */}
          <polygon
            points="100,48 100,132 76,88"
            fill="#BAE6FD"
            fillOpacity="0.32"
          />
          {/* Crystal Top Crown Facet */}
          <polygon
            points="100,48 114,76 100,84 86,76"
            fill="#F0F9FF"
            fillOpacity="0.45"
          />

          {/* Floating Orbiting Rune Gems */}
          <g>
            <polygon
              points="46,52 52,60 46,68 40,60"
              fill="#10B981"
              stroke="#A7F3D0"
              strokeWidth="1"
            />
            <polygon
              points="154,52 160,60 154,68 148,60"
              fill="#F59E0B"
              stroke="#FDE68A"
              strokeWidth="1"
            />
            <polygon
              points="44,122 49,129 44,136 39,129"
              fill="#EC4899"
              stroke="#FBCFE8"
              strokeWidth="1"
            />
            <polygon
              points="156,122 161,129 156,136 151,129"
              fill="#38BDF8"
              stroke="#BAE6FD"
              strokeWidth="1"
            />
          </g>
        </svg>
      </motion.div>

      {/* Level Emblem Pill anchored at bottom of portal */}
      <div className=" absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-lg border-2 border-amber-400/80 bg-slate-900/95 px-2.5 py-0.5 text-[11px] font-black tracking-wider text-amber-300 uppercase shadow-[0_4px_12px_rgba(245,158,11,0.35)]">
        LV. {currentLevel}
      </div>
    </div>
  );
}
