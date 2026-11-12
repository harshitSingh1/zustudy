import type { SubjectColorKey, SubjectRecord } from '@/types/domain';

export type SubjectVisualArchetype =
  | 'quant'
  | 'reasoning'
  | 'english'
  | 'awareness'
  | 'professional'
  | 'speed_maths'
  | 'computer'
  | 'science'
  | 'general';

export interface SubjectVisualTheme {
  archetype: SubjectVisualArchetype;
  heroSurfaceClass: string;
  heroBorderClass: string;
  accentTextClass: string;
  accentSubtleBgClass: string;
  primaryButtonClass: string;
  progressBarClass: string;
  scheduleAccentClass: string;
  gradientStops: {
    start: string;
    mid: string;
    end: string;
  };
}

export function resolveSubjectArchetype(subject: SubjectRecord): SubjectVisualArchetype {
  const haystack = `${subject.subjectKey} ${subject.name}`.toLowerCase();

  if (
    haystack.includes('speed_maths') ||
    haystack.includes('speed math') ||
    haystack.includes('simplification') ||
    haystack.includes('vedic')
  ) {
    return 'speed_maths';
  }

  if (
    haystack.includes('professional') ||
    haystack.includes('specialist') ||
    haystack.includes('pedagogy') ||
    haystack.includes('teaching aptitude')
  ) {
    return 'professional';
  }

  if (
    haystack.includes('quant') ||
    haystack.includes('math') ||
    haystack.includes('arithmetic') ||
    haystack.includes('algebra') ||
    haystack.includes('calculus') ||
    haystack.includes('geometry') ||
    haystack.includes('statistics')
  ) {
    return 'quant';
  }

  if (
    haystack.includes('reason') ||
    haystack.includes('intelligence') ||
    haystack.includes('logic') ||
    haystack.includes('aptitude') ||
    haystack.includes('puzzle')
  ) {
    return 'reasoning';
  }

  if (
    haystack.includes('english') ||
    haystack.includes('hindi') ||
    haystack.includes('language') ||
    haystack.includes('verbal') ||
    haystack.includes('comprehension') ||
    haystack.includes('grammar') ||
    haystack.includes('literature')
  ) {
    return 'english';
  }

  if (
    haystack.includes('awareness') ||
    haystack.includes('general studies') ||
    haystack.includes('gk') ||
    haystack.includes('polity') ||
    haystack.includes('history') ||
    haystack.includes('geography') ||
    haystack.includes('econom') ||
    haystack.includes('current affairs')
  ) {
    return 'awareness';
  }

  if (
    haystack.includes('computer') ||
    haystack.includes('coding') ||
    haystack.includes('program') ||
    haystack.includes('data structure') ||
    haystack.includes('algorithm') ||
    haystack.includes('software') ||
    haystack.includes('it')
  ) {
    return 'computer';
  }

  if (
    haystack.includes('physic') ||
    haystack.includes('chemis') ||
    haystack.includes('biolog') ||
    haystack.includes('science') ||
    haystack.includes('electrodynamic') ||
    haystack.includes('mechanic')
  ) {
    return 'science';
  }

  return 'general';
}

export function resolveSubjectVisualTheme(subject: SubjectRecord): SubjectVisualTheme {
  const archetype = resolveSubjectArchetype(subject);
  const colorKey: SubjectColorKey = subject.colorKey;

  // 1. Quantitative Aptitude: Cyan / Blue
  if (archetype === 'quant' || (archetype === 'general' && colorKey === 'sky')) {
    return {
      archetype: archetype === 'general' ? 'quant' : archetype,
      heroSurfaceClass:
        'bg-gradient-to-br from-sky-50/90 via-white to-cyan-50/70 dark:from-[#0C192E] dark:via-[#111A2D] dark:to-[#0F243C]',
      heroBorderClass: 'border-sky-200/80 dark:border-sky-500/30',
      accentTextClass: 'text-sky-700 dark:text-sky-300',
      accentSubtleBgClass: 'bg-sky-500/10 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
      primaryButtonClass:
        'bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 shadow-sm',
      progressBarClass: 'bg-gradient-to-r from-sky-500 to-cyan-400',
      scheduleAccentClass: 'border-sky-300/70 bg-sky-500/5 dark:border-sky-500/30 dark:bg-sky-500/10',
      gradientStops: { start: '#0284C7', mid: '#38BDF8', end: '#06B6D4' },
    };
  }

  // 2. Verbal Reasoning: Violet
  if (archetype === 'reasoning' || (archetype === 'general' && colorKey === 'violet')) {
    return {
      archetype: archetype === 'general' ? 'reasoning' : archetype,
      heroSurfaceClass:
        'bg-gradient-to-br from-violet-50/90 via-white to-purple-50/70 dark:from-[#161233] dark:via-[#111A2D] dark:to-[#1F163E]',
      heroBorderClass: 'border-violet-200/80 dark:border-violet-500/30',
      accentTextClass: 'text-violet-700 dark:text-violet-300',
      accentSubtleBgClass:
        'bg-violet-500/10 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300',
      primaryButtonClass:
        'bg-violet-600 text-white hover:bg-violet-500 dark:bg-violet-500 dark:text-white dark:hover:bg-violet-400 shadow-sm',
      progressBarClass: 'bg-gradient-to-r from-violet-600 to-fuchsia-500',
      scheduleAccentClass:
        'border-violet-300/70 bg-violet-500/5 dark:border-violet-500/30 dark:bg-violet-500/10',
      gradientStops: { start: '#7C3AED', mid: '#8B5CF6', end: '#C084FC' },
    };
  }

  // 3. English: Rose / Pink
  if (archetype === 'english' || (archetype === 'general' && colorKey === 'rose')) {
    return {
      archetype: archetype === 'general' ? 'english' : archetype,
      heroSurfaceClass:
        'bg-gradient-to-br from-rose-50/90 via-white to-pink-50/70 dark:from-[#261224] dark:via-[#111A2D] dark:to-[#2C152B]',
      heroBorderClass: 'border-rose-200/80 dark:border-rose-500/30',
      accentTextClass: 'text-rose-700 dark:text-rose-300',
      accentSubtleBgClass:
        'bg-rose-500/10 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300',
      primaryButtonClass:
        'bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-500 dark:text-white dark:hover:bg-rose-400 shadow-sm',
      progressBarClass: 'bg-gradient-to-r from-rose-500 to-pink-500',
      scheduleAccentClass:
        'border-rose-300/70 bg-rose-500/5 dark:border-rose-500/30 dark:bg-rose-500/10',
      gradientStops: { start: '#E11D48', mid: '#F43F5E', end: '#FB7185' },
    };
  }

  // 4. General Awareness: Amber
  if (archetype === 'awareness' || (archetype === 'general' && colorKey === 'amber')) {
    return {
      archetype: archetype === 'general' ? 'awareness' : archetype,
      heroSurfaceClass:
        'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/60 dark:from-[#241A10] dark:via-[#111A2D] dark:to-[#291D12]',
      heroBorderClass: 'border-amber-200/80 dark:border-amber-500/30',
      accentTextClass: 'text-amber-700 dark:text-amber-300',
      accentSubtleBgClass:
        'bg-amber-500/10 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
      primaryButtonClass:
        'bg-amber-600 text-white hover:bg-amber-500 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 shadow-sm',
      progressBarClass: 'bg-gradient-to-r from-amber-500 to-yellow-400',
      scheduleAccentClass:
        'border-amber-300/70 bg-amber-500/5 dark:border-amber-500/30 dark:bg-amber-500/10',
      gradientStops: { start: '#D97706', mid: '#F59E0B', end: '#FBBF24' },
    };
  }

  // 5. Professional Knowledge: Teal / Emerald
  if (archetype === 'professional' || (archetype === 'general' && colorKey === 'mint')) {
    return {
      archetype: archetype === 'general' ? 'professional' : archetype,
      heroSurfaceClass:
        'bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/70 dark:from-[#0C2426] dark:via-[#111A2D] dark:to-[#0E292B]',
      heroBorderClass: 'border-teal-200/80 dark:border-teal-500/30',
      accentTextClass: 'text-teal-700 dark:text-teal-300',
      accentSubtleBgClass:
        'bg-teal-500/10 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300',
      primaryButtonClass:
        'bg-teal-600 text-white hover:bg-teal-500 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 shadow-sm',
      progressBarClass: 'bg-gradient-to-r from-teal-500 to-emerald-400',
      scheduleAccentClass:
        'border-teal-300/70 bg-teal-500/5 dark:border-teal-500/30 dark:bg-teal-500/10',
      gradientStops: { start: '#0D9488', mid: '#14B8A6', end: '#10B981' },
    };
  }

  // 6. Speed Maths: Orange
  if (archetype === 'speed_maths' || (archetype === 'general' && colorKey === 'pink')) {
    return {
      archetype: archetype === 'general' ? 'speed_maths' : archetype,
      heroSurfaceClass:
        'bg-gradient-to-br from-orange-50/90 via-white to-amber-50/70 dark:from-[#27150F] dark:via-[#111A2D] dark:to-[#2B1910]',
      heroBorderClass: 'border-orange-200/80 dark:border-orange-500/30',
      accentTextClass: 'text-orange-700 dark:text-orange-300',
      accentSubtleBgClass:
        'bg-orange-500/10 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300',
      primaryButtonClass:
        'bg-orange-600 text-white hover:bg-orange-500 dark:bg-orange-500 dark:text-slate-950 dark:hover:bg-orange-400 shadow-sm',
      progressBarClass: 'bg-gradient-to-r from-orange-500 to-amber-400',
      scheduleAccentClass:
        'border-orange-300/70 bg-orange-500/5 dark:border-orange-500/30 dark:bg-orange-500/10',
      gradientStops: { start: '#EA580C', mid: '#F97316', end: '#FB923C' },
    };
  }

  // 7. Computer Knowledge & Science: Indigo
  return {
    archetype: archetype === 'computer' ? 'computer' : 'science',
    heroSurfaceClass:
      'bg-gradient-to-br from-indigo-50/90 via-white to-sky-50/70 dark:from-[#121833] dark:via-[#111A2D] dark:to-[#132238]',
    heroBorderClass: 'border-indigo-200/80 dark:border-indigo-500/30',
    accentTextClass: 'text-indigo-700 dark:text-indigo-300',
    accentSubtleBgClass:
      'bg-indigo-500/10 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300',
    primaryButtonClass:
      'bg-indigo-600 text-white hover:bg-indigo-500 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400 shadow-sm',
    progressBarClass: 'bg-gradient-to-r from-indigo-500 to-sky-400',
    scheduleAccentClass:
      'border-indigo-300/70 bg-indigo-500/5 dark:border-indigo-500/30 dark:bg-indigo-500/10',
    gradientStops: { start: '#4F46E5', mid: '#6366F1', end: '#38BDF8' },
  };
}

interface SubjectHeroIllustrationProps {
  theme: SubjectVisualTheme;
  subjectId: string;
}

/**
 * Compact 3D-inspired layered geometric illustration tailored to the subject's archetype.
 */
export function SubjectHeroIllustration({
  theme,
  subjectId,
}: SubjectHeroIllustrationProps) {
  const gradId = `subj-hero-grad-${subjectId}`;
  const glowId = `subj-hero-glow-${subjectId}`;
  const { start, mid, end } = theme.gradientStops;

  return (
    <div
      data-testid="subject-hero-illustration"
      data-archetype={theme.archetype}
      aria-hidden="true"
      className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl border border-slate-900/15 bg-white/95 shadow-[3px_3px_0px_rgba(15,23,42,0.08)] transition-transform duration-200 hover:scale-[1.03] sm:size-20 dark:border-white/15 dark:bg-slate-900/90"
    >
      <svg
        viewBox="0 0 88 88"
        className="size-14 sm:size-16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="8" x2="80" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={start} />
            <stop offset="55%" stopColor={mid} />
            <stop offset="100%" stopColor={end} />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={mid} stopOpacity="0.26" />
            <stop offset="100%" stopColor={start} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="44" cy="44" r="38" fill={`url(#${glowId})`} />

        {theme.archetype === 'quant' && (
          <g>
            {/* Quantitative Aptitude: Coordinate Grid, Geometric Right Triangle, Sine/Parabolic Curve & Dimensional Symbols */}
            <rect
              x="14"
              y="14"
              width="60"
              height="60"
              rx="14"
              fill={mid}
              fillOpacity="0.1"
              stroke={`url(#${gradId})`}
              strokeWidth="1.6"
              strokeDasharray="3 3"
            />
            {/* Parabolic & Geometric Arc */}
            <path
              d="M18 62C28 60 34 26 48 24C58 22 64 38 70 18"
              stroke={`url(#${gradId})`}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Geometric Right Triangle with Angle Arc */}
            <polygon
              points="22,64 52,64 52,34"
              fill={`url(#${gradId})`}
              fillOpacity="0.22"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect x="46" y="58" width="6" height="6" stroke={start} strokeWidth="1.6" />
            {/* Dimensional Formula Badge (π / %) */}
            <rect
              x="44"
              y="14"
              width="28"
              height="22"
              rx="6"
              fill={`url(#${gradId})`}
            />
            <text
              x="58"
              y="29"
              textAnchor="middle"
              fill="white"
              fontSize="12"
              fontWeight="800"
              fontFamily="monospace"
            >
              ∑%
            </text>
            <circle cx="26" cy="28" r="9" fill={start} fillOpacity="0.18" />
            <text
              x="26"
              y="32"
              textAnchor="middle"
              fill={start}
              fontSize="12"
              fontWeight="800"
              fontFamily="serif"
            >
              π
            </text>
          </g>
        )}

        {theme.archetype === 'reasoning' && (
          <g>
            {/* Verbal Reasoning: Syllogism Venn Rings & Interconnected Logical Deduction Graph */}
            <circle
              cx="35"
              cy="38"
              r="16"
              fill={start}
              fillOpacity="0.15"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
            />
            <circle
              cx="53"
              cy="38"
              r="16"
              fill={end}
              fillOpacity="0.15"
              stroke={start}
              strokeWidth="2.2"
              strokeDasharray="4 2"
            />
            {/* Logical Deduction Pathways */}
            <path
              d="M24 64L36 52L52 52L64 64"
              stroke={`url(#${gradId})`}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M44 22V52"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="44" cy="38" r="5" fill={`url(#${gradId})`} />
            <circle cx="24" cy="64" r="4.5" fill={start} />
            <circle cx="64" cy="64" r="4.5" fill={end} />
            <circle cx="44" cy="18" r="4" fill={mid} />
          </g>
        )}

        {theme.archetype === 'english' && (
          <g>
            {/* English: Vocabulary Flashcards & Editorial Serif Typography "Aa" */}
            <rect
              x="16"
              y="22"
              width="38"
              height="46"
              rx="8"
              transform="rotate(-8 16 22)"
              fill={start}
              fillOpacity="0.2"
              stroke={start}
              strokeWidth="1.5"
            />
            <rect
              x="28"
              y="16"
              width="42"
              height="50"
              rx="9"
              fill={`url(#${gradId})`}
            />
            <text
              x="49"
              y="44"
              textAnchor="middle"
              fill="white"
              fontSize="20"
              fontWeight="800"
              fontFamily="Georgia, serif"
            >
              Aa
            </text>
            <path
              d="M36 53H62M36 59H54"
              stroke="white"
              strokeOpacity="0.85"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {theme.archetype === 'awareness' && (
          <g>
            {/* General Awareness: Knowledge-Map Meridian Globe & Compass Star */}
            <circle
              cx="44"
              cy="44"
              r="25"
              stroke={`url(#${gradId})`}
              strokeWidth="2.5"
              fill={mid}
              fillOpacity="0.14"
            />
            <ellipse
              cx="44"
              cy="44"
              rx="25"
              ry="11"
              transform="rotate(-22 44 44)"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
            />
            <ellipse
              cx="44"
              cy="44"
              rx="11"
              ry="25"
              stroke={start}
              strokeWidth="1.8"
              strokeDasharray="3 3"
            />
            <polygon points="44,23 49,41 44,38 39,41" fill={`url(#${gradId})`} />
            <polygon points="44,65 49,47 44,50 39,47" fill={start} fillOpacity="0.6" />
            <circle cx="64" cy="24" r="4" fill={end} />
          </g>
        )}

        {theme.archetype === 'professional' && (
          <g>
            {/* Professional Knowledge (IT Officer): 3D RDBMS Cylinder + Network Nodes + Code Brackets */}
            <ellipse
              cx="36"
              cy="26"
              rx="16"
              ry="6"
              fill={`url(#${gradId})`}
            />
            <path
              d="M20 26V52C20 55.3 27.2 58 36 58C44.8 58 52 55.3 52 52V26"
              fill={mid}
              fillOpacity="0.22"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
            />
            <path
              d="M20 39C20 42.3 27.2 45 36 45C44.8 45 52 42.3 52 39"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
            />
            {/* Code & Network Badge */}
            <rect
              x="44"
              y="44"
              width="28"
              height="22"
              rx="6"
              fill={`url(#${gradId})`}
            />
            <path
              d="M53 51L49 55L53 59M63 51L67 55L63 59M59 50L57 60"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {theme.archetype === 'speed_maths' && (
          <g>
            {/* Speed Maths: Rapid Calculation Tachometer Arc, Lightning Vector & Arithmetic Motion */}
            <path
              d="M18 54A26 26 0 1 1 70 54"
              stroke={`url(#${gradId})`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="6 4"
            />
            <polygon
              points="48,18 28,46 42,46 37,70 60,40 46,40"
              fill={`url(#${gradId})`}
            />
            <text
              x="22"
              y="30"
              fill={start}
              fontSize="12"
              fontWeight="800"
              fontFamily="monospace"
            >
              √x
            </text>
            <text
              x="62"
              y="66"
              fill={start}
              fontSize="13"
              fontWeight="800"
              fontFamily="monospace"
            >
              ×÷
            </text>
          </g>
        )}

        {theme.archetype === 'computer' && (
          <g>
            {/* Computer Knowledge: Silicon Microprocessor Core & Circuit Bus Pins */}
            <rect
              x="26"
              y="26"
              width="36"
              height="36"
              rx="8"
              fill={`url(#${gradId})`}
            />
            <rect
              x="34"
              y="34"
              width="20"
              height="20"
              rx="4"
              fill="white"
              fillOpacity="0.24"
              stroke="white"
              strokeWidth="1.5"
            />
            <path
              d="M35 14V26M44 14V26M53 14V26M35 62V74M44 62V74M53 62V74M14 35H26M14 44H26M14 53H26M62 35H74M62 44H74M62 53H74"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="35" cy="14" r="2.5" fill={start} />
            <circle cx="53" cy="74" r="2.5" fill={end} />
            <circle cx="74" cy="35" r="2.5" fill={mid} />
            <circle cx="14" cy="53" r="2.5" fill={mid} />
          </g>
        )}

        {(theme.archetype === 'science' || theme.archetype === 'general') && (
          <g>
            {/* Layered Atomic Orbitals & Isometric Diamond */}
            <ellipse
              cx="44"
              cy="44"
              rx="26"
              ry="11"
              transform="rotate(30 44 44)"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
            />
            <ellipse
              cx="44"
              cy="44"
              rx="26"
              ry="11"
              transform="rotate(-30 44 44)"
              stroke={start}
              strokeWidth="2.2"
            />
            <polygon
              points="44,31 55,44 44,57 33,44"
              fill={`url(#${gradId})`}
            />
            <circle cx="44" cy="44" r="3.5" fill="white" />
          </g>
        )}
      </svg>
    </div>
  );
}
