import { useEffect } from 'react';
import { motion, useReducedMotion, useSpring, useTransform, type Transition } from 'framer-motion';

export function AuthStudyUniverse() {
  const shouldReduceMotion = useReducedMotion();

  // Smooth springs for layered desktop parallax
  const springConfig = { damping: 25, stiffness: 120, mass: 0.5 };
  const smoothX = useSpring(0, springConfig);
  const smoothY = useSpring(0, springConfig);

  // Parallax shifts for different depth layers
  const bgParallaxX = useTransform(smoothX, [-1, 1], [-6, 6]);
  const bgParallaxY = useTransform(smoothY, [-1, 1], [-6, 6]);
  const midParallaxX = useTransform(smoothX, [-1, 1], [-12, 12]);
  const midParallaxY = useTransform(smoothY, [-1, 1], [-12, 12]);
  const fgParallaxX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const fgParallaxY = useTransform(smoothY, [-1, 1], [-18, 18]);

  useEffect(() => {
    if (shouldReduceMotion) return;

    function handleMouseMove(e: MouseEvent) {
      const { innerWidth, innerHeight } = window;
      if (!innerWidth || !innerHeight) return;
      // Normalize to [-1, 1]
      const nx = (e.clientX / innerWidth - 0.5) * 2;
      const ny = (e.clientY / innerHeight - 0.5) * 2;
      smoothX.set(nx);
      smoothY.set(ny);
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [shouldReduceMotion, smoothX, smoothY]);

  // Motion helpers that respect reduced motion
  const floatTransition = (duration: number, delay = 0): Transition =>
    shouldReduceMotion
      ? { duration: 0 }
      : {
          duration,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut',
          delay,
        };

  return (
    <div
      aria-hidden="true"
      className="relative flex w-full max-w-[520px] select-none items-center justify-center p-4 lg:p-6"
    >
      {/* Dynamic Ambient Glow Behind the Illustration */}
      <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
        <div className="size-[320px] rounded-full bg-primary/20 blur-[90px] transition-colors duration-standard dark:bg-primary/25" />
        <div className="absolute size-[280px] translate-x-12 translate-y-10 rounded-full bg-secondary/15 blur-[80px] transition-colors duration-standard dark:bg-secondary/20" />
        <div className="absolute size-[180px] -translate-x-14 -translate-y-12 rounded-full bg-achievement/10 blur-[60px] transition-colors duration-standard dark:bg-achievement/15" />
      </div>

      <svg
        viewBox="0 0 600 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full max-w-[480px] drop-shadow-2xl overflow-visible"
      >
        <defs>
          {/* Luminous Gradients */}
          <linearGradient id="bookCoverGrad" x1="120" y1="280" x2="480" y2="440" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="var(--secondary)" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="bookPageLeftGrad" x1="150" y1="240" x2="300" y2="380" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>

          <linearGradient id="bookPageRightGrad" x1="300" y1="240" x2="450" y2="380" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>

          <linearGradient id="bookPageDarkLeft" x1="150" y1="240" x2="300" y2="380" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="70%" stopColor="#151f36" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>

          <linearGradient id="bookPageDarkRight" x1="300" y1="240" x2="450" y2="380" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="60%" stopColor="#151f36" />
            <stop offset="100%" stopColor="#0b1120" />
          </linearGradient>

          <linearGradient id="ribbonGrad" x1="290" y1="280" x2="330" y2="420" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          <linearGradient id="bulbGlassGrad" x1="420" y1="120" x2="480" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#fbbf24" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.3" />
          </linearGradient>

          <linearGradient id="capGrad" x1="120" y1="120" x2="220" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>

          <linearGradient id="pencilGrad" x1="380" y1="380" x2="490" y2="490" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>

          <linearGradient id="pencilWoodGrad" x1="370" y1="470" x2="390" y2="490" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          <linearGradient id="clockRingGrad" x1="100" y1="360" x2="200" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.4" />
          </linearGradient>

          <linearGradient id="beamGrad" x1="300" y1="180" x2="300" y2="320" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.35" />
            <stop offset="70%" stopColor="var(--secondary)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="orbitGrad" x1="100" y1="200" x2="500" y2="400" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
            <stop offset="50%" stopColor="var(--secondary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.1" />
          </linearGradient>

          {/* Soft Glow Filters */}
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="bulbAura" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="16" result="glow" />
            <feComposite in="SourceGraphic" in2="glow" operator="over" />
          </filter>

          <filter id="dropShadow3D" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#0f172a" floodOpacity="0.25" />
          </filter>
        </defs>

        {/* ======================================================== */}
        {/* LAYER 0: Ambient Cosmic Orbital Rings & Background Beams  */}
        {/* ======================================================== */}
        <motion.g
          style={shouldReduceMotion ? undefined : { x: bgParallaxX, y: bgParallaxY }}
          className="opacity-80 dark:opacity-90"
        >
          {/* Luminous Knowledge Aura Column */}
          <path
            d="M260 310 L285 170 L315 170 L340 310 Z"
            fill="url(#beamGrad)"
            className="transition-opacity duration-standard"
          />

          {/* Major Orbit Ring 1 (Tilted -28deg) */}
          <ellipse
            cx="300"
            cy="300"
            rx="240"
            ry="95"
            transform="rotate(-28 300 300)"
            stroke="url(#orbitGrad)"
            strokeWidth="1.5"
            strokeDasharray="6 8"
          />

          {/* Major Orbit Ring 2 (Tilted +32deg) */}
          <ellipse
            cx="300"
            cy="300"
            rx="210"
            ry="80"
            transform="rotate(32 300 300)"
            stroke="url(#orbitGrad)"
            strokeWidth="1.25"
            strokeOpacity="0.6"
          />

          {/* Orbiting Satellite Node 1 */}
          <motion.circle
            cx="490"
            cy="210"
            r="4.5"
            fill="var(--primary)"
            filter="url(#softGlow)"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    x: [0, 8, -4, 0],
                    y: [0, -6, 4, 0],
                    scale: [1, 1.25, 0.9, 1],
                  }
            }
            transition={floatTransition(7)}
          />

          {/* Orbiting Satellite Node 2 */}
          <motion.circle
            cx="110"
            cy="380"
            r="3.5"
            fill="var(--secondary)"
            filter="url(#softGlow)"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    x: [0, -6, 5, 0],
                    y: [0, 5, -5, 0],
                    scale: [1, 1.3, 0.95, 1],
                  }
            }
            transition={floatTransition(6.2, 0.5)}
          />

          {/* Constellation Star Sparkles */}
          {[
            { cx: 120, cy: 190, r: 2, delay: 0 },
            { cx: 480, cy: 380, r: 2.5, delay: 1.2 },
            { cx: 200, cy: 90, r: 1.8, delay: 0.8 },
            { cx: 400, cy: 80, r: 2.2, delay: 1.6 },
            { cx: 160, cy: 460, r: 1.5, delay: 2.1 },
            { cx: 440, cy: 460, r: 2, delay: 0.4 },
          ].map((star, i) => (
            <motion.circle
              key={i}
              cx={star.cx}
              cy={star.cy}
              r={star.r}
              className="fill-primary/60 dark:fill-primary"
              animate={
                shouldReduceMotion
                  ? {}
                  : {
                      opacity: [0.3, 0.9, 0.3],
                      scale: [0.85, 1.3, 0.85],
                    }
              }
              transition={floatTransition(3.2 + i * 0.4, star.delay)}
            />
          ))}

          {/* 4-Point Sparkle Icon Stars */}
          <motion.path
            d="M480 140 Q480 155 495 155 Q480 155 480 170 Q480 155 465 155 Q480 155 480 140 Z"
            fill="var(--achievement)"
            className="opacity-80"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    scale: [0.8, 1.15, 0.8],
                    rotate: [0, 90, 180],
                    opacity: [0.5, 0.95, 0.5],
                  }
            }
            transition={floatTransition(5.5, 0.8)}
          />
          <motion.path
            d="M140 270 Q140 280 150 280 Q140 280 140 290 Q140 280 130 280 Q140 280 140 270 Z"
            fill="var(--primary)"
            className="opacity-75"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    scale: [0.75, 1.2, 0.75],
                    rotate: [0, -90, -180],
                    opacity: [0.4, 0.85, 0.4],
                  }
            }
            transition={floatTransition(4.8, 1.2)}
          />
        </motion.g>

        {/* ======================================================== */}
        {/* LAYER 1: Secondary Floating Educational Objects           */}
        {/* ======================================================== */}
        <motion.g style={shouldReduceMotion ? undefined : { x: fgParallaxX, y: fgParallaxY }}>
          {/* Object A: Graduation Cap (Top Left) */}
          <motion.g
          animate={
            shouldReduceMotion
              ? {}
              : {
                  y: [-6, 6, -6],
                  rotate: [-2, 3, -2],
                }
          }
          transition={floatTransition(5.2, 0.2)}
          style={{ transformOrigin: '190px 160px' }}
        >
          {/* Shadow */}
          <ellipse cx="190" cy="205" rx="42" ry="12" fill="#0f172a" fillOpacity="0.18" />

          {/* Cap Skull Base */}
          <path
            d="M165 160 C165 182 215 182 215 160 L210 145 L170 145 Z"
            fill="url(#capGrad)"
            stroke="var(--border-strong)"
            strokeWidth="1.2"
          />

          {/* Cap Top Rhombus Board */}
          <polygon
            points="190,122 245,142 190,162 135,142"
            fill="url(#capGrad)"
            stroke="var(--primary)"
            strokeWidth="1.5"
            filter="url(#dropShadow3D)"
          />

          {/* Cap Button on Top */}
          <circle cx="190" cy="142" r="3.5" fill="#fbbf24" />

          {/* Tassel String & Ribbon */}
          <path
            d="M190 142 Q160 148 152 172"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <polygon points="152,172 148,188 156,188" fill="#fbbf24" />
        </motion.g>

        {/* Object B: Glowing Idea Lightbulb (Top Right) */}
        <motion.g
          animate={
            shouldReduceMotion
              ? {}
              : {
                  y: [7, -7, 7],
                  scale: [0.98, 1.03, 0.98],
                }
          }
          transition={floatTransition(4.6, 0.6)}
          style={{ transformOrigin: '425px 165px' }}
        >
          {/* Ambient Filament Glow */}
          <circle
            cx="425"
            cy="160"
            r="42"
            fill="#fbbf24"
            fillOpacity="0.18"
            filter="url(#bulbAura)"
          />

          {/* Light Rays */}
          <g stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" opacity="0.65">
            <line x1="425" y1="104" x2="425" y2="92" />
            <line x1="465" y1="120" x2="475" y2="112" />
            <line x1="480" y1="160" x2="492" y2="160" />
            <line x1="385" y1="120" x2="375" y2="112" />
            <line x1="370" y1="160" x2="358" y2="160" />
          </g>

          {/* Bulb Glass Body */}
          <path
            d="M405 185 C394 175 390 162 390 150 C390 131 406 115 425 115 C444 115 460 131 460 150 C460 162 456 175 445 185 L445 198 L405 198 Z"
            fill="url(#bulbGlassGrad)"
            stroke="#f59e0b"
            strokeWidth="2"
            filter="url(#dropShadow3D)"
          />

          {/* Internal Filament Loop */}
          <path
            d="M415 185 L415 155 Q425 138 435 155 L435 185"
            fill="none"
            stroke="#fffbeb"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Screw Base & Terminal */}
          <rect x="410" y="198" width="30" height="4" rx="2" fill="#94a3b8" />
          <rect x="412" y="204" width="26" height="4" rx="2" fill="#64748b" />
          <path d="M416 210 Q425 215 434 210" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        </motion.g>

        {/* Object C: Minimalist Focus Clock / Time Compass (Bottom Left) */}
        <motion.g
          animate={
            shouldReduceMotion
              ? {}
              : {
                  y: [-5, 7, -5],
                  rotate: [1, -2, 1],
                }
          }
          transition={floatTransition(5.8, 1)}
          style={{ transformOrigin: '165px 405px' }}
        >
          {/* Drop shadow */}
          <ellipse cx="165" cy="445" rx="38" ry="12" fill="#0f172a" fillOpacity="0.16" />

          {/* Outer Ring */}
          <circle
            cx="165"
            cy="405"
            r="44"
            fill="var(--surface-elevated)"
            stroke="url(#clockRingGrad)"
            strokeWidth="3"
            filter="url(#dropShadow3D)"
          />

          {/* Inner Accent Ring */}
          <circle
            cx="165"
            cy="405"
            r="36"
            fill="none"
            stroke="var(--border)"
            strokeWidth="1.2"
            strokeDasharray="4 6"
          />

          {/* Clock Hour Markers */}
          <g stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round">
            <line x1="165" y1="371" x2="165" y2="376" />
            <line x1="165" y1="439" x2="165" y2="434" />
            <line x1="131" y1="405" x2="136" y2="405" />
            <line x1="199" y1="405" x2="194" y2="405" />
          </g>

          {/* Hour & Minute Hands (Set to Focus Golden Hour: 10:10) */}
          <line
            x1="165"
            y1="405"
            x2="152"
            y2="388"
            stroke="var(--primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="165"
            y1="405"
            x2="182"
            y2="394"
            stroke="var(--secondary)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Center Pivot Point */}
          <circle cx="165" cy="405" r="3.5" fill="#38bdf8" />
        </motion.g>

        {/* Object D: Dynamic Stylus / Drafting Pencil (Bottom Right) */}
        <motion.g
          animate={
            shouldReduceMotion
              ? {}
              : {
                  y: [6, -8, 6],
                  rotate: [-3, 2, -3],
                }
          }
          transition={floatTransition(5.4, 0.4)}
          style={{ transformOrigin: '440px 420px' }}
        >
          {/* Pencil Shadow */}
          <ellipse cx="430" cy="460" rx="36" ry="9" fill="#0f172a" fillOpacity="0.18" />

          {/* Stylus Shaft */}
          <g transform="rotate(-38 430 420)">
            {/* Hexagonal Shaft */}
            <rect x="390" y="410" width="95" height="15" rx="3" fill="url(#pencilGrad)" />
            {/* Top Eraser / Stylus Tip */}
            <rect x="485" y="410" width="10" height="15" rx="2" fill="#ec4899" />
            <rect x="477" y="409" width="8" height="17" rx="1.5" fill="#cbd5e1" />
            {/* Sharpened Wood Cone */}
            <polygon points="390,410 390,425 365,417.5" fill="url(#pencilWoodGrad)" />
            {/* Graphite Tip */}
            <polygon points="372,415 372,420 365,417.5" fill="#0f172a" />
          </g>
        </motion.g>
        </motion.g>

        {/* ======================================================== */}
        {/* LAYER 2: The Focal Centerpiece - 3D Open Book of Learning */}
        {/* ======================================================== */}
        <motion.g style={shouldReduceMotion ? undefined : { x: midParallaxX, y: midParallaxY }}>
          <motion.g
            animate={
              shouldReduceMotion
                ? {}
                : {
                    y: [-9, 7, -9],
                    rotateZ: [-0.6, 0.6, -0.6],
                  }
            }
            transition={floatTransition(4.8, 0)}
            style={{ transformOrigin: '300px 315px' }}
          >
            {/* Deep Ambient Under-Book Shadow */}
            <ellipse
              cx="300"
              cy="375"
              rx="160"
              ry="36"
              fill="#0f172a"
              fillOpacity="0.28"
              className="transition-opacity duration-standard dark:fillOpacity-45"
            />

            {/* Book Hardcover Base (Isometric dimensional spine & base) */}
            <path
              d="M130 330 C200 345 285 348 300 354 C315 348 400 345 470 330 L470 344 C400 360 315 362 300 368 C285 362 200 360 130 344 Z"
              fill="url(#bookCoverGrad)"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
            />

            {/* Book Page Stack Thickness (Side Profiles) */}
            <path
              d="M132 324 L130 338 C195 352 285 354 300 360 L300 346 C285 340 195 338 132 324 Z"
              fill="#e2e8f0"
              className="dark:fill-[#1e293b]"
            />
            <path
              d="M468 324 L470 338 C405 352 315 354 300 360 L300 346 C315 340 405 338 468 324 Z"
              fill="#cbd5e1"
              className="dark:fill-[#0f172a]"
            />

            {/* Left Open Page with Curved Volume */}
            <path
              d="M300 346 C280 340 195 336 135 320 C140 280 152 250 162 235 C220 252 285 258 300 268 Z"
              fill="url(#bookPageLeftGrad)"
              className="dark:fill-[url(#bookPageDarkLeft)]"
              stroke="var(--border)"
              strokeWidth="1.2"
              filter="url(#dropShadow3D)"
            />

            {/* Right Open Page with Curved Volume */}
            <path
              d="M300 346 C320 340 405 336 465 320 C460 280 448 250 438 235 C380 252 315 258 300 268 Z"
              fill="url(#bookPageRightGrad)"
              className="dark:fill-[url(#bookPageDarkRight)]"
              stroke="var(--border)"
              strokeWidth="1.2"
              filter="url(#dropShadow3D)"
            />

            {/* Center Book Spine Crease & Shadow */}
            <path
              d="M300 268 L300 346"
              stroke="var(--border-strong)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Stylized Visual Concept Rows (No text, pure abstract educational geometry) */}
            {/* Left Page Rows */}
            <g stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" opacity="0.45">
              <line x1="172" y1="262" x2="270" y2="280" />
              <line x1="168" y1="282" x2="265" y2="300" />
              <line x1="164" y1="302" x2="240" y2="317" />
            </g>

            {/* Right Page Rows & Concept Geometry */}
            <g stroke="var(--secondary)" strokeWidth="2.5" strokeLinecap="round" opacity="0.45">
              <line x1="330" y1="280" x2="428" y2="262" />
              <line x1="335" y1="300" x2="432" y2="282" />
              <line x1="360" y1="317" x2="436" y2="302" />
            </g>

            {/* Micro-Illustration on Open Page (Abstract Geometric Diamond) */}
            <polygon
              points="340,317 348,308 356,317 348,326"
              fill="var(--achievement)"
              opacity="0.75"
            />
            <circle cx="260" cy="317" r="4" fill="var(--primary)" opacity="0.65" />

            {/* Elegant Satin Bookmark Ribbon Falling from Spine */}
            <path
              d="M298 268 Q290 320 312 365 Q318 385 316 405 L306 398 L296 405 Q298 380 292 345 Z"
              fill="url(#ribbonGrad)"
              filter="url(#dropShadow3D)"
            />
          </motion.g>
        </motion.g>

        {/* ======================================================== */}
        {/* LAYER 3: Foreground Floating Sparks & Micro Particles     */}
        {/* ======================================================== */}
        <motion.g style={shouldReduceMotion ? undefined : { x: fgParallaxX, y: fgParallaxY }}>
          {/* Geometric Icosahedron Spark (Top Center) */}
          <motion.polygon
            points="300,120 312,132 306,148 294,148 288,132"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="1.8"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    rotate: [0, 180, 360],
                    y: [-4, 6, -4],
                  }
            }
            transition={floatTransition(8, 0.4)}
            style={{ transformOrigin: '300px 134px' }}
          />

          {/* Floating Diamond Accent 1 */}
          <motion.polygon
            points="480,290 488,298 480,306 472,298"
            fill="var(--secondary)"
            opacity="0.7"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    scale: [0.8, 1.25, 0.8],
                    y: [4, -6, 4],
                  }
            }
            transition={floatTransition(4.4, 0.9)}
          />

          {/* Floating Diamond Accent 2 */}
          <motion.polygon
            points="125,325 131,331 125,337 119,331"
            fill="var(--primary)"
            opacity="0.8"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    scale: [0.9, 1.3, 0.9],
                    y: [-5, 5, -5],
                  }
            }
            transition={floatTransition(5.1, 1.4)}
          />

          {/* Floating Ring Node */}
          <motion.circle
            cx="240"
            cy="445"
            r="7"
            fill="none"
            stroke="var(--secondary)"
            strokeWidth="2"
            opacity="0.6"
            animate={
              shouldReduceMotion
                ? {}
                : {
                    scale: [0.85, 1.2, 0.85],
                    opacity: [0.3, 0.75, 0.3],
                  }
            }
            transition={floatTransition(4.2, 0.7)}
          />
        </motion.g>
      </svg>
    </div>
  );
}

export default AuthStudyUniverse;
