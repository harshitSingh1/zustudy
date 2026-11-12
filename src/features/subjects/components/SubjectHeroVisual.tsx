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
      aria-hidden="true"
      className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl border border-white/60 bg-white/80 shadow-sm transition-transform duration-200 hover:scale-[1.03] sm:size-20 dark:border-white/10 dark:bg-slate-900/80"
    >
      <svg
        viewBox="0 0 80 80"
        className="size-14 sm:size-16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="8" x2="72" y2="72" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={start} />
            <stop offset="55%" stopColor={mid} />
            <stop offset="100%" stopColor={end} />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={mid} stopOpacity="0.28" />
            <stop offset="100%" stopColor={start} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="40" cy="40" r="34" fill={`url(#${glowId})`} />

        {theme.archetype === 'quant' && (
          <g>
            {/* Isometric 3D Prism & Coordinate Grid */}
            <polygon
              points="40,12 64,26 40,40 16,26"
              fill={`url(#${gradId})`}
              fillOpacity="0.9"
            />
            <polygon
              points="16,26 40,40 40,66 16,52"
              fill={start}
              fillOpacity="0.75"
            />
            <polygon
              points="64,26 40,40 40,66 64,52"
              fill={end}
              fillOpacity="0.55"
            />
            <path
              d="M24 22L40 31L56 22"
              stroke="white"
              strokeOpacity="0.65"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="40" cy="40" r="3" fill="white" />
          </g>
        )}

        {theme.archetype === 'reasoning' && (
          <g>
            {/* Interconnected 3D Logic Nodes & Isometric Cube */}
            <polygon
              points="40,14 62,27 62,53 40,66 18,53 18,27"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
              fill={mid}
              fillOpacity="0.14"
            />
            <path
              d="M40 14V40M40 40L62 53M40 40L18 53M18 27L62 27"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="40" cy="14" r="4" fill={start} />
            <circle cx="62" cy="27" r="4" fill={mid} />
            <circle cx="18" cy="27" r="4" fill={mid} />
            <circle cx="40" cy="40" r="5" fill={`url(#${gradId})`} />
            <circle cx="62" cy="53" r="4" fill={end} />
            <circle cx="18" cy="53" r="4" fill={end} />
          </g>
        )}

        {theme.archetype === 'english' && (
          <g>
            {/* Layered Editorial Folio & Typography Arcs */}
            <rect
              x="18"
              y="18"
              width="34"
              height="44"
              rx="6"
              transform="rotate(-6 18 18)"
              fill={start}
              fillOpacity="0.25"
            />
            <rect
              x="24"
              y="16"
              width="36"
              height="46"
              rx="7"
              fill={`url(#${gradId})`}
            />
            <path
              d="M32 29H52M32 38H48M32 47H43"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {theme.archetype === 'awareness' && (
          <g>
            {/* Knowledge-Map Orbital Sphere & Compass */}
            <circle
              cx="40"
              cy="40"
              r="23"
              stroke={`url(#${gradId})`}
              strokeWidth="2.5"
              fill={mid}
              fillOpacity="0.15"
            />
            <ellipse
              cx="40"
              cy="40"
              rx="23"
              ry="10"
              transform="rotate(-24 40 40)"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
            />
            <ellipse
              cx="40"
              cy="40"
              rx="10"
              ry="23"
              stroke={start}
              strokeWidth="1.75"
              strokeDasharray="3 3"
            />
            <polygon points="40,22 45,38 40,35 35,38" fill={`url(#${gradId})`} />
            <polygon points="40,58 45,42 40,45 35,42" fill={start} fillOpacity="0.6" />
          </g>
        )}

        {theme.archetype === 'professional' && (
          <g>
            {/* Layered Specialist Shield & Precision Matrix */}
            <polygon
              points="40,14 60,22 56,48 40,66 24,48 20,22"
              fill={`url(#${gradId})`}
              fillOpacity="0.88"
            />
            <polygon
              points="40,21 53,27 50,45 40,58 30,45 27,27"
              stroke="white"
              strokeOpacity="0.7"
              strokeWidth="1.8"
              fill="none"
            />
            <path
              d="M33 39L38 44L48 33"
              stroke="white"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {theme.archetype === 'speed_maths' && (
          <g>
            {/* Dynamic Lightning Vector & Chrono Ring */}
            <circle
              cx="40"
              cy="40"
              r="24"
              stroke={`url(#${gradId})`}
              strokeWidth="2.5"
              strokeDasharray="6 3"
              fill={mid}
              fillOpacity="0.14"
            />
            <polygon
              points="44,16 26,42 38,42 34,64 56,36 43,36"
              fill={`url(#${gradId})`}
            />
          </g>
        )}

        {theme.archetype === 'computer' && (
          <g>
            {/* Abstract Circuit & Isometric Core */}
            <rect
              x="25"
              y="25"
              width="30"
              height="30"
              rx="7"
              fill={`url(#${gradId})`}
            />
            <rect
              x="32"
              y="32"
              width="16"
              height="16"
              rx="3"
              fill="white"
              fillOpacity="0.25"
            />
            <path
              d="M32 15V25M48 15V25M32 55V65M48 55V65M15 32H25M15 48H25M55 32H65M55 48H65"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="32" cy="15" r="2.5" fill={start} />
            <circle cx="48" cy="65" r="2.5" fill={end} />
            <circle cx="65" cy="32" r="2.5" fill={mid} />
            <circle cx="15" cy="48" r="2.5" fill={mid} />
          </g>
        )}

        {(theme.archetype === 'science' || theme.archetype === 'general') && (
          <g>
            {/* Layered Atomic Orbitals & Isometric Diamond */}
            <ellipse
              cx="40"
              cy="40"
              rx="25"
              ry="11"
              transform="rotate(30 40 40)"
              stroke={`url(#${gradId})`}
              strokeWidth="2.2"
            />
            <ellipse
              cx="40"
              cy="40"
              rx="25"
              ry="11"
              transform="rotate(-30 40 40)"
              stroke={start}
              strokeWidth="2.2"
            />
            <polygon
              points="40,28 50,40 40,52 30,40"
              fill={`url(#${gradId})`}
            />
            <circle cx="40" cy="40" r="3.5" fill="white" />
          </g>
        )}
      </svg>
    </div>
  );
}
