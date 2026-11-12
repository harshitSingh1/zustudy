import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';

interface FreeDayEmptyStateProps {
  onAddSession: () => void;
  testId?: string;
}

/**
 * Custom 3D-inspired floating study notebook, clock, and pencil SVG illustration
 */
function FloatingNotebookIllustration() {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      aria-hidden="true"
      className="mx-auto h-28 w-36 select-none drop-shadow-sm"
    >
      <defs>
        <linearGradient id="emptyBgGlow" x1="20" y1="10" x2="140" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="notebookCover" x1="42" y1="22" x2="112" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="notebookPage" x1="48" y1="26" x2="108" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EEF2FF" />
        </linearGradient>
        <linearGradient id="miniClockGrad" x1="102" y1="18" x2="142" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="pencilBodyGrad" x1="24" y1="62" x2="58" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>

      {/* Soft ambient backdrop ellipse */}
      <ellipse cx="80" cy="66" rx="62" ry="42" fill="url(#emptyBgGlow)" />

      {/* Floating Notebook */}
      <g transform="rotate(-5 76 60)">
        <rect x="44" y="22" width="64" height="76" rx="10" fill="url(#notebookCover)" />
        <rect x="49" y="26" width="55" height="68" rx="7" fill="url(#notebookPage)" />
        {/* Spiral rings */}
        <rect x="40" y="32" width="10" height="4" rx="2" fill="#94A3B8" />
        <rect x="40" y="46" width="10" height="4" rx="2" fill="#94A3B8" />
        <rect x="40" y="60" width="10" height="4" rx="2" fill="#94A3B8" />
        <rect x="40" y="74" width="10" height="4" rx="2" fill="#94A3B8" />
        {/* Checklist lines inside notebook */}
        <circle cx="60" cy="42" r="3.5" fill="#10B981" />
        <rect x="68" y="40" width="26" height="4" rx="2" fill="#6366F1" fillOpacity="0.45" />
        <circle cx="60" cy="56" r="3.5" fill="#38BDF8" />
        <rect x="68" y="54" width="22" height="4" rx="2" fill="#6366F1" fillOpacity="0.35" />
        <circle cx="60" cy="70" r="3.5" fill="#F59E0B" />
        <rect x="68" y="68" width="28" height="4" rx="2" fill="#6366F1" fillOpacity="0.25" />
      </g>

      {/* Floating Study Clock on top-right */}
      <g>
        <circle cx="122" cy="36" r="18" fill="url(#miniClockGrad)" />
        <circle cx="122" cy="36" r="13.5" fill="#FFFBEB" />
        <path
          d="M122 36V28M122 36L128 39"
          stroke="#9A3412"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="122" cy="36" r="2" fill="#F59E0B" />
      </g>

      {/* Floating Pencil on bottom-left */}
      <g transform="rotate(28 38 78)">
        <rect x="33" y="56" width="10" height="34" rx="3" fill="url(#pencilBodyGrad)" />
        <rect x="33" y="52" width="10" height="6" rx="2" fill="#F43F5E" />
        <polygon points="33,90 43,90 38,99" fill="#FDE68A" />
        <polygon points="36.5,96 39.5,96 38,99" fill="#1E293B" />
      </g>
    </svg>
  );
}

export function FreeDayEmptyState({
  onAddSession,
  testId = 'daily-empty-state',
}: FreeDayEmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div
      data-testid={testId}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary/25 bg-gradient-to-b from-primary/[0.04] via-background to-background px-4 py-7 text-center sm:py-9 dark:from-primary/[0.08] dark:via-[#111A2D]/80 dark:to-[#111A2D]"
    >
      <FloatingNotebookIllustration />
      <h3 className="mt-2 text-base font-bold tracking-tight text-foreground sm:text-lg">
        {t('timetable.calendar.noSessionsDay')}
      </h3>
      <p className="mt-1 max-w-md text-xs text-foreground-soft sm:text-sm">
        {t('timetable.calendar.noSessionsDaySubtitle')}
      </p>
      <Button
        type="button"
        size="sm"
        onClick={onAddSession}
        data-testid={`${testId}-add-button`}
        className="mt-4 gap-1.5 rounded-xl px-4 font-semibold shadow-xs"
      >
        <Plus className="size-4" />
        {t('timetable.page.addSession')}
      </Button>
    </div>
  );
}
