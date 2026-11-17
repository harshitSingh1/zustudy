import type { LeagueTierName } from '@/types/league';

export function KnockoutVersusArtwork3D({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 shadow-xl border border-indigo-500/30 ${className}`}
      data-testid="knockout-versus-artwork-3d"
    >
      {/* Ambient 3D Grid & Glow */}
      <div className="pointer-events-none absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.5),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(245,158,11,0.45),transparent_55%)]" />
      <svg
        viewBox="0 0 360 200"
        className="relative z-10 h-full w-full max-w-[340px] drop-shadow-[0_14px_28px_rgba(0,0,0,0.45)]"
        role="img"
        aria-label="1v1 Knockout Speed Maths Battle Arena"
      >
        <defs>
          <linearGradient id="p1Grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
          <linearGradient id="p2Grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id="vsGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>

        {/* Isometric Arena Floor Rings */}
        <ellipse cx="180" cy="162" rx="145" ry="26" fill="none" stroke="rgba(99,102,241,0.35)" strokeWidth="2" strokeDasharray="6 4" />
        <ellipse cx="180" cy="162" rx="105" ry="18" fill="rgba(79,70,229,0.12)" stroke="rgba(245,158,11,0.4)" strokeWidth="1.5" />

        {/* Left Challenger 3D Pedestal & Shield */}
        <g transform="translate(36, 36)">
          <ellipse cx="52" cy="118" rx="44" ry="12" fill="rgba(56,189,248,0.25)" />
          <path d="M18 92 L52 108 L86 92 L86 112 L52 126 L18 112 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
          <path d="M52 12 L86 28 L86 66 C86 90 52 104 52 104 C52 104 18 90 18 66 L18 28 Z" fill="url(#p1Grad)" stroke="#bae6fd" strokeWidth="2" />
          <text x="52" y="64" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900" fontFamily="monospace">
            ∑×
          </text>
          <rect x="20" y="128" width="64" height="16" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
          <text x="52" y="139" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontWeight="700">
            YOU
          </text>
        </g>

        {/* Right Opponent 3D Pedestal & Shield */}
        <g transform="translate(220, 36)">
          <ellipse cx="52" cy="118" rx="44" ry="12" fill="rgba(251,191,36,0.25)" />
          <path d="M18 92 L52 108 L86 92 L86 112 L52 126 L18 112 Z" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.5" />
          <path d="M52 12 L86 28 L86 66 C86 90 52 104 52 104 C52 104 18 90 18 66 L18 28 Z" fill="url(#p2Grad)" stroke="#fde68a" strokeWidth="2" />
          <text x="52" y="64" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900" fontFamily="monospace">
            √%
          </text>
          <rect x="16" y="128" width="72" height="16" rx="8" fill="#0f172a" stroke="#fbbf24" strokeWidth="1" />
          <text x="52" y="139" textAnchor="middle" fill="#fde68a" fontSize="8.5" fontWeight="700">
            RIVAL
          </text>
        </g>

        {/* Central Lightning & 3D VS Crest */}
        <g transform="translate(180, 96)">
          <polygon points="-8,-62 12,-14 -4,-14 10,58 -18,6 -2,6" fill="#facc15" opacity="0.85" />
          <circle cx="0" cy="0" r="30" fill="#0f172a" stroke="url(#vsGold)" strokeWidth="3.5" />
          <circle cx="0" cy="0" r="24" fill="url(#vsGold)" opacity="0.18" />
          <text x="0" y="8" textAnchor="middle" fill="url(#vsGold)" fontSize="22" fontWeight="900" letterSpacing="1">
            VS
          </text>
        </g>

        {/* Floating Speed Badge */}
        <g transform="translate(130, 14)">
          <rect x="0" y="0" width="100" height="22" rx="11" fill="#1e1b4b" stroke="#818cf8" strokeWidth="1.2" />
          <text x="50" y="14.5" textAnchor="middle" fill="#e0e7ff" fontSize="9.5" fontWeight="800" letterSpacing="0.8">
            ⚡ 120s BLITZ
          </text>
        </g>
      </svg>
    </div>
  );
}

const TIER_COLORS: Record<LeagueTierName, { primary: string; secondary: string; ring: string }> = {
  Beginner: { primary: '#64748b', secondary: '#334155', ring: '#94a3b8' },
  Novice: { primary: '#10b981', secondary: '#047857', ring: '#6ee7b7' },
  Learner: { primary: '#0ea5e9', secondary: '#0369a1', ring: '#7dd3fc' },
  Intermediate: { primary: '#6366f1', secondary: '#4338ca', ring: '#a5b4fc' },
  Advanced: { primary: '#8b5cf6', secondary: '#6d28d9', ring: '#c4b5fd' },
  Skilled: { primary: '#ec4899', secondary: '#be185d', ring: '#f9a8d4' },
  Expert: { primary: '#f59e0b', secondary: '#b45309', ring: '#fcd34d' },
  Professional: { primary: '#ef4444', secondary: '#b91c1c', ring: '#fca5a5' },
  Master: { primary: '#eab308', secondary: '#a16207', ring: '#fef08a' },
  Elite: { primary: '#14b8a6', secondary: '#0f766e', ring: '#5eead4' },
};

export function LeagueTierCrest3D({
  tier,
  size = 44,
}: {
  tier: LeagueTierName;
  size?: number;
}) {
  const palette = TIER_COLORS[tier] ?? TIER_COLORS.Learner;
  const gradId = `tier-grad-${tier.toLowerCase()}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 drop-shadow-sm"
      role="img"
      aria-label={`${tier} League Tier Crest`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.primary} />
          <stop offset="100%" stopColor={palette.secondary} />
        </linearGradient>
      </defs>
      <polygon
        points="32,4 56,16 52,44 32,60 12,44 8,16"
        fill={`url(#${gradId})`}
        stroke={palette.ring}
        strokeWidth="3"
      />
      <polygon
        points="32,11 49,20 46,41 32,53 18,41 15,20"
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.5"
      />
      <polygon
        points="32,18 36,27 46,28 38,35 40,45 32,40 24,45 26,35 18,28 28,27"
        fill="#ffffff"
        opacity="0.92"
      />
    </svg>
  );
}

export function LeagueChampionshipTrophy3D({
  variant,
  className = '',
}: {
  variant: 'weekly' | 'biweekly';
  className?: string;
}) {
  const isWeekly = variant === 'weekly';
  const primary = isWeekly ? '#10b981' : '#8b5cf6';
  const secondary = isWeekly ? '#047857' : '#5b21b6';
  const accent = isWeekly ? '#fbbf24' : '#f59e0b';

  return (
    <div
      className={`relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/15 shadow-lg ${
        isWeekly
          ? 'bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900'
          : 'bg-gradient-to-br from-violet-950 via-indigo-900 to-slate-900'
      } ${className}`}
    >
      <svg viewBox="0 0 80 80" className="h-14 w-14 drop-shadow-md" aria-hidden="true">
        <defs>
          <linearGradient id={`trophy-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor={accent} />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        {/* Halo */}
        <circle cx="40" cy="36" r="28" fill={primary} opacity="0.22" />
        {/* Handles */}
        <path
          d="M22 22 C12 22 12 38 24 40"
          fill="none"
          stroke={`url(#trophy-${variant})`}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M58 22 C68 22 68 38 56 40"
          fill="none"
          stroke={`url(#trophy-${variant})`}
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Cup body */}
        <path
          d="M22 16 L58 16 L54 38 C52 48 40 52 40 52 C40 52 28 48 26 38 Z"
          fill={`url(#trophy-${variant})`}
        />
        {/* Stem & Base */}
        <rect x="36" y="51" width="8" height="10" rx="2" fill={accent} />
        <rect x="24" y="60" width="32" height="8" rx="3" fill={secondary} stroke={accent} strokeWidth="1.5" />
        {/* Emblem */}
        <text x="40" y="36" textAnchor="middle" fill="#1e293b" fontSize="13" fontWeight="900">
          {isWeekly ? '7D' : '14D'}
        </text>
      </svg>
    </div>
  );
}

export function CanonicalSubjectArtwork3D({ subjectId }: { subjectId: string }) {
  const configs: Record<
    string,
    { bg: string; border: string; symbol: string; subSymbol: string; accent: string }
  > = {
    tax_subj_mathematics: {
      bg: 'from-blue-600/20 via-indigo-600/15 to-cyan-500/10',
      border: 'border-blue-500/30',
      symbol: '∑π',
      subSymbol: '∫x²',
      accent: 'text-blue-600 dark:text-blue-400',
    },
    tax_subj_reasoning: {
      bg: 'from-violet-600/20 via-purple-600/15 to-fuchsia-500/10',
      border: 'border-violet-500/30',
      symbol: '◈⬡',
      subSymbol: 'A→B',
      accent: 'text-violet-600 dark:text-violet-400',
    },
    tax_subj_english: {
      bg: 'from-rose-600/20 via-pink-600/15 to-orange-500/10',
      border: 'border-rose-500/30',
      symbol: 'Aa',
      subSymbol: '“ ”',
      accent: 'text-rose-600 dark:text-rose-400',
    },
    tax_subj_general_awareness: {
      bg: 'from-emerald-600/20 via-teal-600/15 to-cyan-500/10',
      border: 'border-emerald-500/30',
      symbol: '🌐',
      subSymbol: 'GK',
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    tax_subj_professional_knowledge: {
      bg: 'from-indigo-600/20 via-sky-600/15 to-blue-500/10',
      border: 'border-indigo-500/30',
      symbol: '</>',
      subSymbol: 'SQL',
      accent: 'text-indigo-600 dark:text-indigo-400',
    },
    tax_subj_speed_maths: {
      bg: 'from-amber-500/25 via-orange-500/15 to-yellow-500/10',
      border: 'border-amber-500/35',
      symbol: '⚡×',
      subSymbol: '÷%',
      accent: 'text-amber-600 dark:text-amber-400',
    },
    tax_subj_computer: {
      bg: 'from-cyan-600/20 via-teal-600/15 to-blue-500/10',
      border: 'border-cyan-500/30',
      symbol: '01',
      subSymbol: 'CPU',
      accent: 'text-cyan-600 dark:text-cyan-400',
    },
  };

  const cfg = configs[subjectId] ?? {
    bg: 'from-primary/20 via-indigo-500/15 to-sky-500/10',
    border: 'border-primary/30',
    symbol: '★',
    subSymbol: 'MCQ',
    accent: 'text-primary',
  };

  return (
    <div
      className={`relative flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border bg-gradient-to-br ${cfg.bg} ${cfg.border} shadow-inner transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3`}
      aria-hidden="true"
    >
      <span className={`font-black text-lg leading-none tracking-tight ${cfg.accent}`}>
        {cfg.symbol}
      </span>
      <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-text-muted">
        {cfg.subSymbol}
      </span>
    </div>
  );
}
