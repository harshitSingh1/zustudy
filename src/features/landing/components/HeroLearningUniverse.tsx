import type { MouseEvent } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useTranslation } from '@/hooks/useTranslation';

const PARTICLES = [
  { id: 'p1', cx: 88, cy: 112, r: 2.5, delay: 0, duration: 4.4 },
  { id: 'p2', cx: 515, cy: 96, r: 3, delay: 0.7, duration: 5.1 },
  { id: 'p3', cx: 540, cy: 256, r: 2.2, delay: 1.3, duration: 4.8 },
  { id: 'p4', cx: 68, cy: 294, r: 2.8, delay: 0.4, duration: 5.3 },
  { id: 'p5', cx: 148, cy: 446, r: 2.4, delay: 1.1, duration: 4.6 },
  { id: 'p6', cx: 476, cy: 432, r: 3.1, delay: 1.8, duration: 5.5 },
  { id: 'p7', cx: 300, cy: 62, r: 2.2, delay: 0.9, duration: 4.2 },
  { id: 'p8', cx: 224, cy: 158, r: 1.9, delay: 1.5, duration: 4.9 },
  { id: 'p9', cx: 388, cy: 162, r: 2.1, delay: 0.3, duration: 4.7 },
  { id: 'p10', cx: 296, cy: 478, r: 2.5, delay: 1.2, duration: 5.0 },
] as const;

export function HeroLearningUniverse() {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springX = useSpring(pointerX, { stiffness: 65, damping: 20, mass: 0.8 });
  const springY = useSpring(pointerY, { stiffness: 65, damping: 20, mass: 0.8 });

  const bgShiftX = useTransform(springX, [-0.5, 0.5], [10, -10]);
  const bgShiftY = useTransform(springY, [-0.5, 0.5], [10, -10]);

  const midShiftX = useTransform(springX, [-0.5, 0.5], [-12, 12]);
  const midShiftY = useTransform(springY, [-0.5, 0.5], [-12, 12]);

  const fgShiftX = useTransform(springX, [-0.5, 0.5], [-22, 22]);
  const fgShiftY = useTransform(springY, [-0.5, 0.5], [-22, 22]);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(x);
    pointerY.set(y);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const floatAnim = (yOffset: number, duration: number, delay = 0, rotateOffset = 0) =>
    prefersReducedMotion
      ? undefined
      : {
          y: [0, -yOffset, 0],
          rotate: rotateOffset ? [0, rotateOffset, 0] : undefined,
          transition: {
            duration,
            delay,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      role="img"
      aria-label={t('landing.hero.universeAria')}
      data-testid="hero-learning-universe"
      className="relative mx-auto hidden aspect-square w-full max-w-[540px] select-none items-center justify-center lg:flex"
    >
      {/* Ambient Deep Radial Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-primary/25 via-secondary/20 to-accent/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-16 rounded-full bg-gradient-to-bl from-accent/20 via-primary/15 to-warning/15 blur-2xl"
      />

      <svg
        viewBox="0 0 600 560"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 hidden h-full w-full overflow-visible drop-shadow-[0_24px_48px_rgba(37,99,235,0.16)] lg:block"
      >
        <defs>
          {/* Core Gradients */}
          <radialGradient id="zu-core-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.48" />
            <stop offset="45%" stopColor="#818CF8" stopOpacity="0.22" />
            <stop offset="78%" stopColor="#38BDF8" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="zu-orbit-ring-1" x1="60" y1="140" x2="540" y2="430" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#818CF8" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.6" />
          </linearGradient>

          <linearGradient id="zu-orbit-ring-2" x1="90" y1="420" x2="510" y2="130" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.5" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.55" />
          </linearGradient>

          {/* 3D Book Gradients */}
          <linearGradient id="zu-book-cover-left" x1="150" y1="260" x2="300" y2="395" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>

          <linearGradient id="zu-book-cover-right" x1="300" y1="260" x2="450" y2="395" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="45%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>

          <linearGradient id="zu-book-page-left" x1="168" y1="240" x2="300" y2="365" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="72%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>

          <linearGradient id="zu-book-page-right" x1="300" y1="240" x2="432" y2="365" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DBEAFE" />
            <stop offset="28%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          <linearGradient id="zu-page-glow" x1="300" y1="150" x2="300" y2="345" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="55%" stopColor="#60A5FA" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.52" />
          </linearGradient>

          {/* Floating Objects Gradients */}
          <linearGradient id="zu-cap-top" x1="230" y1="68" x2="370" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#312E81" />
            <stop offset="50%" stopColor="#4338CA" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>

          <linearGradient id="zu-bulb-glow" x1="430" y1="90" x2="495" y2="170" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>

          <linearGradient id="zu-clock-face" x1="78" y1="150" x2="164" y2="236" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>

          <linearGradient id="zu-Clock-ring" x1="72" y1="144" x2="170" y2="242" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>

          <linearGradient id="zu-mini-book-1" x1="70" y1="330" x2="168" y2="412" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>

          <linearGradient id="zu-mini-book-2" x1="438" y1="320" x2="538" y2="410" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>

          <linearGradient id="zu-mini-book-3" x1="175" y1="425" x2="262" y2="495" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#BE123C" />
          </linearGradient>

          <linearGradient id="zu-pencil-body" x1="415" y1="215" x2="520" y2="305" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>

          <linearGradient id="zu-polyhedron" x1="145" y1="82" x2="215" y2="152" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>

          <filter id="zu-soft-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="12" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="zu-card-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#0F172A" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* ================= BACKGROUND PARALLAX LAYER ================= */}
        <motion.g style={prefersReducedMotion ? undefined : { x: bgShiftX, y: bgShiftY }}>
          {/* Luminous Central Sphere */}
          <circle cx="300" cy="285" r="225" fill="url(#zu-core-aura)" />

          {/* Perspective Grid Halo */}
          <ellipse
            cx="300"
            cy="390"
            rx="215"
            ry="58"
            stroke="url(#zu-orbit-ring-1)"
            strokeWidth="1.2"
            strokeDasharray="5 8"
            opacity="0.45"
          />
          <ellipse
            cx="300"
            cy="390"
            rx="155"
            ry="38"
            stroke="url(#zu-orbit-ring-2)"
            strokeWidth="1.2"
            opacity="0.35"
          />

          {/* Outer Tilted Orbital Rings */}
          <g transform="rotate(-16 300 280)">
            <ellipse
              cx="300"
              cy="280"
              rx="252"
              ry="96"
              stroke="url(#zu-orbit-ring-1)"
              strokeWidth="1.75"
              strokeDasharray="10 10"
              opacity="0.65"
            />
            {/* Orbiting Node 1 */}
            <circle cx="52" cy="264" r="5.5" fill="#38BDF8" />
            <circle cx="52" cy="264" r="11" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="2" />
            {/* Orbiting Node 2 */}
            <circle cx="548" cy="296" r="5" fill="#F59E0B" />
            <circle cx="548" cy="296" r="10" stroke="#F59E0B" strokeOpacity="0.35" strokeWidth="2" />
          </g>

          <g transform="rotate(22 300 275)">
            <ellipse
              cx="300"
              cy="275"
              rx="236"
              ry="84"
              stroke="url(#zu-orbit-ring-2)"
              strokeWidth="1.5"
              opacity="0.5"
            />
            <circle cx="82" cy="242" r="4.5" fill="#A855F7" />
            <circle cx="518" cy="308" r="4.5" fill="#10B981" />
          </g>

          {/* Curved Knowledge Flow Paths Connecting Central Book to Satellites */}
          <path
            d="M300 285 C 230 220, 175 205, 130 194"
            stroke="url(#zu-orbit-ring-1)"
            strokeWidth="1.75"
            strokeDasharray="4 6"
            opacity="0.7"
          />
          <path
            d="M300 285 C 365 215, 420 180, 464 140"
            stroke="url(#zu-orbit-ring-1)"
            strokeWidth="1.75"
            strokeDasharray="4 6"
            opacity="0.7"
          />
          <path
            d="M300 285 C 300 210, 300 160, 300 112"
            stroke="url(#zu-orbit-ring-2)"
            strokeWidth="1.75"
            strokeDasharray="4 6"
            opacity="0.65"
          />
          <path
            d="M250 325 C 190 345, 155 360, 122 372"
            stroke="url(#zu-orbit-ring-2)"
            strokeWidth="1.5"
            strokeDasharray="4 6"
            opacity="0.6"
          />
          <path
            d="M350 325 C 410 345, 450 355, 486 368"
            stroke="url(#zu-orbit-ring-1)"
            strokeWidth="1.5"
            strokeDasharray="4 6"
            opacity="0.6"
          />

          {/* Ambient Particles */}
          {PARTICLES.map((p) => (
            <motion.circle
              key={p.id}
              cx={p.cx}
              cy={p.cy}
              r={p.r}
              fill="#60A5FA"
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      opacity: [0.25, 0.9, 0.25],
                      scale: [0.85, 1.25, 0.85],
                    }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: p.duration,
                      delay: p.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
            />
          ))}
        </motion.g>

        {/* ================= MIDGROUND PARALLAX LAYER (CENTRAL 3D OPEN BOOK & BEAM) ================= */}
        <motion.g style={prefersReducedMotion ? undefined : { x: midShiftX, y: midShiftY }}>
          <motion.g animate={floatAnim(8, 6.2, 0)}>
            {/* Volumetric Light Beam Rising from Open Book */}
            <path
              d="M178 278 L235 128 L365 128 L422 278 Z"
              fill="url(#zu-page-glow)"
              opacity="0.72"
            />

            {/* Floating Holographic Knowledge Arcs Above Book */}
            <path
              d="M228 242 Q300 198 372 242"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="6 6"
              opacity="0.85"
            />
            <path
              d="M248 214 Q300 176 352 214"
              stroke="#F59E0B"
              strokeWidth="1.75"
              strokeLinecap="round"
              opacity="0.75"
            />

            {/* Book Pedestal Shadow */}
            <ellipse cx="300" cy="396" rx="132" ry="24" fill="#0F172A" opacity="0.32" />

            {/* 3D Open Book Base & Hardcover */}
            <g filter="url(#zu-card-shadow)">
              {/* Left Cover */}
              <path
                d="M144 294 L298 334 L298 372 L138 326 C134 324 134 300 144 294 Z"
                fill="url(#zu-book-cover-left)"
                stroke="#60A5FA"
                strokeWidth="1.2"
              />
              {/* Right Cover */}
              <path
                d="M456 294 L302 334 L302 372 L462 326 C466 324 466 300 456 294 Z"
                fill="url(#zu-book-cover-right)"
                stroke="#818CF8"
                strokeWidth="1.2"
              />

              {/* Central Spine */}
              <path
                d="M292 332 Q300 344 308 332 L310 374 Q300 384 290 374 Z"
                fill="#1E3A8A"
                stroke="#93C5FD"
                strokeWidth="1.2"
              />

              {/* Stacked Pages Thickness Left */}
              <path
                d="M150 280 L298 322 L298 346 L146 304 Z"
                fill="#BFDBFE"
                stroke="#93C5FD"
                strokeWidth="1"
              />
              {/* Stacked Pages Thickness Right */}
              <path
                d="M450 280 L302 322 L302 346 L454 304 Z"
                fill="#C7D2FE"
                stroke="#93C5FD"
                strokeWidth="1"
              />

              {/* Top Curved Left Page */}
              <path
                d="M156 256 C204 246, 258 264, 299 306 L299 334 C256 296, 202 282, 150 290 Z"
                fill="url(#zu-book-page-left)"
                stroke="#93C5FD"
                strokeWidth="1.4"
              />

              {/* Top Curved Right Page */}
              <path
                d="M444 256 C396 246, 342 264, 301 306 L301 334 C344 296, 398 282, 450 290 Z"
                fill="url(#zu-book-page-right)"
                stroke="#93C5FD"
                strokeWidth="1.4"
              />

              {/* Upper Lifted Leaf Left (Dynamic Page Turn) */}
              <path
                d="M168 236 C214 224, 262 246, 299 294 C260 264, 212 252, 162 264 Z"
                fill="url(#zu-book-page-left)"
                stroke="#60A5FA"
                strokeWidth="1.2"
              />

              {/* Upper Lifted Leaf Right */}
              <path
                d="M432 236 C386 224, 338 246, 301 294 C340 264, 388 252, 438 264 Z"
                fill="url(#zu-book-page-right)"
                stroke="#60A5FA"
                strokeWidth="1.2"
              />

              {/* Visual Diagrams Etched on Left Page (Geometry + Study Waves) */}
              <polygon
                points="204,264 224,252 232,274"
                fill="#3B82F6"
                fillOpacity="0.22"
                stroke="#2563EB"
                strokeWidth="1.5"
              />
              <line x1="242" y1="266" x2="278" y2="284" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" />
              <line x1="238" y1="278" x2="272" y2="295" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
              <circle cx="194" cy="276" r="3.5" fill="#F59E0B" />

              {/* Visual Diagrams Etched on Right Page (Analytics Curve + Nodes) */}
              <path
                d="M324 292 Q348 266 372 276 T412 258"
                stroke="#4F46E5"
                strokeWidth="2.2"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="324" cy="292" r="3" fill="#4F46E5" />
              <circle cx="368" cy="275" r="3" fill="#06B6D4" />
              <circle cx="412" cy="258" r="3.5" fill="#10B981" />

              {/* Golden Bookmark Ribbon */}
              <path
                d="M299 334 C296 364, 308 386, 322 414 L334 408 L338 422 C316 396, 304 368, 302 334 Z"
                fill="#F59E0B"
              />
            </g>

            {/* Glowing Knowledge Core Floating Directly Above Book Spine */}
            <g filter="url(#zu-soft-glow)">
              <circle cx="300" cy="236" r="14" fill="#38BDF8" fillOpacity="0.3" />
              <polygon
                points="300,214 314,236 300,258 286,236"
                fill="#E0F2FE"
                stroke="#38BDF8"
                strokeWidth="2"
              />
              <polygon
                points="300,220 308,236 300,252 292,236"
                fill="#38BDF8"
              />
            </g>
          </motion.g>
        </motion.g>

        {/* ================= FOREGROUND PARALLAX LAYER (FLOATING EDUCATIONAL OBJECTS) ================= */}
        <motion.g style={prefersReducedMotion ? undefined : { x: fgShiftX, y: fgShiftY }}>
          {/* 1. Academic Graduation Cap (Top Center-Left Crown) */}
          <motion.g
            animate={floatAnim(11, 5.4, 0.2, -2)}
            filter="url(#zu-card-shadow)"
          >
            {/* Mortarboard Diamond Top */}
            <polygon
              points="300,56 376,88 300,120 224,88"
              fill="url(#zu-cap-top)"
              stroke="#818CF8"
              strokeWidth="1.8"
            />
            {/* Inner Rim Highlight */}
            <polygon
              points="300,63 360,88 300,113 240,88"
              fill="none"
              stroke="#A5B4FC"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            {/* Cap Skull Cap Base */}
            <path
              d="M262 104 L262 128 C262 140, 338 140, 338 128 L338 104 L300 120 Z"
              fill="#1E1B4B"
              stroke="#6366F1"
              strokeWidth="1.5"
            />
            {/* Golden Button & Tassel */}
            <circle cx="300" cy="88" r="5" fill="#FBBF24" />
            <path
              d="M300 88 Q336 96 352 132"
              stroke="#FBBF24"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
            <polygon points="348,130 356,130 359,144 345,144" fill="#F59E0B" />
          </motion.g>

          {/* 2. Glowing Lightbulb of Insight (Top Right) */}
          <motion.g
            animate={floatAnim(13, 4.8, 0.6, 3)}
            filter="url(#zu-card-shadow)"
          >
            {/* Outer Radiance Halo */}
            <circle cx="468" cy="132" r="44" fill="#F59E0B" fillOpacity="0.18" />
            <circle
              cx="468"
              cy="132"
              r="34"
              stroke="#FBBF24"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="4 5"
            />
            {/* Light Rays */}
            <line x1="468" y1="74" x2="468" y2="84" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="510" y1="92" x2="502" y2="100" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="524" y1="132" x2="514" y2="132" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="426" y1="92" x2="434" y2="100" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />

            {/* Bulb Glass Sphere */}
            <path
              d="M444 126 C444 108, 492 108, 492 126 C492 140, 482 146, 480 158 L456 158 C454 146, 444 140, 444 126 Z"
              fill="url(#zu-bulb-glow)"
              stroke="#FEF08A"
              strokeWidth="1.6"
            />
            {/* Filament Spark */}
            <path
              d="M460 136 L465 124 L471 136 L476 124"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Bulb Screw Base */}
            <rect x="456" y="158" width="24" height="6" rx="3" fill="#94A3B8" />
            <rect x="459" y="165" width="18" height="5" rx="2.5" fill="#64748B" />
            <path d="M463 170 C463 176, 473 176, 473 170 Z" fill="#475569" />
          </motion.g>

          {/* 3. Focused Study Clock / Pomodoro Timer (Upper Left) */}
          <motion.g
            animate={floatAnim(10, 5.7, 0.4, -3)}
            filter="url(#zu-card-shadow)"
          >
            {/* Top Stopwatch Crown */}
            <rect x="113" y="132" width="16" height="8" rx="3" fill="#38BDF8" />
            <line x1="121" y1="140" x2="121" y2="148" stroke="#38BDF8" strokeWidth="3" />
            <line x1="152" y1="152" x2="160" y2="144" stroke="#6366F1" strokeWidth="3.5" strokeLinecap="round" />

            {/* Clock Outer Casing */}
            <circle
              cx="121"
              cy="192"
              r="44"
              fill="url(#zu-clock-face)"
              stroke="url(#zu-Clock-ring)"
              strokeWidth="4"
            />
            {/* Pomodoro Focus Arc (75% session ring) */}
            <path
              d="M121 156 A36 36 0 1 1 85 192"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            {/* Hour Tick Marks */}
            <line x1="121" y1="162" x2="121" y2="167" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
            <line x1="151" y1="192" x2="146" y2="192" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
            <line x1="121" y1="222" x2="121" y2="217" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
            <line x1="91" y1="192" x2="96" y2="192" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
            {/* Clock Hands */}
            <line x1="121" y1="192" x2="121" y2="171" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <line x1="121" y1="192" x2="138" y2="200" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="121" cy="192" r="4" fill="#38BDF8" />
          </motion.g>

          {/* 4. Precision Stylus / Study Pencil (Mid Right) */}
          <motion.g
            animate={floatAnim(12, 5.1, 0.9, 4)}
            filter="url(#zu-card-shadow)"
          >
            <g transform="rotate(-32 472 262)">
              {/* Pencil Body */}
              <rect
                x="418"
                y="252"
                width="96"
                height="18"
                rx="4"
                fill="url(#zu-pencil-body)"
                stroke="#93C5FD"
                strokeWidth="1.2"
              />
              {/* Metallic Ferrule & Eraser */}
              <rect x="508" y="252" width="10" height="18" fill="#E2E8F0" />
              <rect x="518" y="252" width="12" height="18" rx="4" fill="#F43F5E" />
              {/* Grip Ring */}
              <line x1="436" y1="252" x2="436" y2="270" stroke="#BAE6FD" strokeWidth="2" />
              {/* Cone Tip */}
              <polygon points="418,252 396,261 418,270" fill="#FDE68A" />
              <polygon points="403,258 396,261 403,264" fill="#38BDF8" />
            </g>
            {/* Glowing Ink Trail Curve */}
            <path
              d="M412 296 Q392 312 418 322"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="3 5"
              fill="none"
            />
          </motion.g>

          {/* 5. Floating Tilted Emerald Notebook (Bottom Left) */}
          <motion.g
            animate={floatAnim(9, 6.0, 0.5, -3)}
            filter="url(#zu-card-shadow)"
          >
            <g transform="rotate(-14 118 372)">
              {/* Back Cover */}
              <rect
                x="74"
                y="336"
                width="88"
                height="68"
                rx="10"
                fill="#065F46"
              />
              {/* Page Edge */}
              <rect
                x="78"
                y="331"
                width="84"
                height="66"
                rx="8"
                fill="#ECFDF5"
              />
              {/* Front Cover */}
              <rect
                x="72"
                y="326"
                width="86"
                height="66"
                rx="10"
                fill="url(#zu-mini-book-1)"
                stroke="#6EE7B7"
                strokeWidth="1.5"
              />
              {/* Notebook Spine & Subject Symbol */}
              <line x1="86" y1="326" x2="86" y2="392" stroke="#A7F3D0" strokeWidth="2" />
              <circle cx="120" cy="358" r="14" fill="#047857" stroke="#A7F3D0" strokeWidth="1.5" />
              <path
                d="M114 358 L118 363 L127 353"
                stroke="#ECFDF5"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </motion.g>

          {/* 6. Floating Tilted Violet Hardcover Book (Bottom Right) */}
          <motion.g
            animate={floatAnim(11, 5.6, 1.1, 3)}
            filter="url(#zu-card-shadow)"
          >
            <g transform="rotate(15 486 368)">
              {/* Book Thickness */}
              <rect x="442" y="340" width="90" height="64" rx="10" fill="#4C1D95" />
              <rect x="440" y="334" width="88" height="62" rx="8" fill="#F5F3FF" />
              {/* Top Cover */}
              <rect
                x="444"
                y="328"
                width="88"
                height="62"
                rx="10"
                fill="url(#zu-mini-book-2)"
                stroke="#C4B5FD"
                strokeWidth="1.5"
              />
              {/* Geometric Emblem on Cover */}
              <polygon
                points="488,344 504,358 488,372 472,358"
                fill="#5B21B6"
                stroke="#DDD6FE"
                strokeWidth="1.5"
              />
              <circle cx="488" cy="358" r="4" fill="#FBBF24" />
            </g>
          </motion.g>

          {/* 7. Floating Coral Revision Pocket Book (Lower Left-Center) */}
          <motion.g
            animate={floatAnim(8, 4.9, 1.4, 2)}
            filter="url(#zu-card-shadow)"
          >
            <g transform="rotate(8 218 456)">
              <rect x="180" y="434" width="74" height="48" rx="8" fill="#881337" />
              <rect x="178" y="429" width="74" height="46" rx="7" fill="#FFE4E6" />
              <rect
                x="182"
                y="424"
                width="74"
                height="46"
                rx="8"
                fill="url(#zu-mini-book-3)"
                stroke="#FDA4AF"
                strokeWidth="1.4"
              />
              <line x1="196" y1="440" x2="238" y2="440" stroke="#FFE4E6" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="196" y1="450" x2="226" y2="450" stroke="#FECDD3" strokeWidth="2" strokeLinecap="round" />
            </g>
          </motion.g>

          {/* 8. 3D Crystalline Polyhedron / Science & Math Prism (Upper Left-Center) */}
          <motion.g
            animate={floatAnim(10, 5.2, 0.8, -4)}
            filter="url(#zu-card-shadow)"
          >
            <polygon
              points="182,84 212,106 198,140 164,136 156,104"
              fill="url(#zu-polyhedron)"
              fillOpacity="0.88"
              stroke="#BAE6FD"
              strokeWidth="1.6"
            />
            <polyline
              points="182,84 186,114 212,106"
              stroke="#E0F2FE"
              strokeWidth="1.4"
              fill="none"
            />
            <polyline
              points="156,104 186,114 198,140"
              stroke="#E0F2FE"
              strokeWidth="1.4"
              fill="none"
            />
            <line x1="186" y1="114" x2="164" y2="136" stroke="#bae6fd" strokeWidth="1.2" />
          </motion.g>

          {/* 9. Atomic / Orbital Compass Node (Lower Right-Center) */}
          <motion.g
            animate={floatAnim(9, 5.3, 0.3, 5)}
            filter="url(#zu-card-shadow)"
          >
            <circle
              cx="388"
              cy="448"
              r="28"
              fill="#0F172A"
              fillOpacity="0.85"
              stroke="#38BDF8"
              strokeWidth="1.8"
            />
            <ellipse
              cx="388"
              cy="448"
              rx="20"
              ry="8"
              transform="rotate(30 388 448)"
              stroke="#38BDF8"
              strokeWidth="1.5"
            />
            <ellipse
              cx="388"
              cy="448"
              rx="20"
              ry="8"
              transform="rotate(-30 388 448)"
              stroke="#A855F7"
              strokeWidth="1.5"
            />
            <circle cx="388" cy="448" r="4.5" fill="#FBBF24" />
          </motion.g>
        </motion.g>
      </svg>
    </div>
  );
}
