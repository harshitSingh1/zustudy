import { useId } from 'react';
import { StudentAvatarRenderer } from '@/features/gamification/components/StudentAvatarRenderer';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import type { StudentAvatarConfig } from '@/types/domain';

export interface ProfileCompletionAvatarProps {
  config: StudentAvatarConfig;
  completionPercent: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showBadge?: boolean;
  showProBadge?: boolean;
  className?: string;
}

const RING_DIMENSIONS = {
  xs: { outerPx: 40, strokeWidth: 2.5, avatarSize: 'xs' as const },
  sm: { outerPx: 48, strokeWidth: 3, avatarSize: 'sm' as const },
  md: { outerPx: 66, strokeWidth: 3.5, avatarSize: 'md' as const },
  lg: { outerPx: 108, strokeWidth: 4, avatarSize: 'lg' as const },
  xl: { outerPx: 158, strokeWidth: 4.5, avatarSize: 'xl' as const },
} as const;

export function ProfileCompletionAvatar({
  config,
  completionPercent,
  size = 'xs',
  showBadge = false,
  showProBadge = false,
  className,
}: ProfileCompletionAvatarProps) {
  const { t } = useTranslation();
  const gradientId = useId();
  const clampedPercent = Math.max(
    0,
    Math.min(100, Math.round(completionPercent)),
  );
  const { outerPx, strokeWidth, avatarSize } = RING_DIMENSIONS[size];

  const radius = (outerPx - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (clampedPercent / 100) * circumference;

  const ariaLabel = t('shell.profile.completionAria', {
    percent: clampedPercent,
  });

  return (
    <span
      role="img"
      aria-label={showProBadge ? `${ariaLabel} · ZUSTUDY Pro` : ariaLabel}
      data-testid="profile-completion-avatar"
      data-completion-percent={clampedPercent}
      style={{ width: outerPx, height: outerPx }}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full select-none',
        className,
      )}
    >
      <svg
        width={outerPx}
        height={outerPx}
        viewBox={`0 0 ${outerPx} ${outerPx}`}
        aria-hidden="true"
        data-testid="profile-completion-ring"
        className="pointer-events-none absolute inset-0 -rotate-90"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        {/* Subtle neutral track */}
        <circle
          cx={outerPx / 2}
          cy={outerPx / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border/80 dark:text-border"
        />
        {/* Active gradient arc */}
        <circle
          cx={outerPx / 2}
          cy={outerPx / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          data-testid="profile-completion-ring-arc"
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>

      <StudentAvatarRenderer
        config={config}
        size={avatarSize}
        className="relative z-10"
      />

      {showProBadge && (
        <span data-testid="profile-pro-badge" aria-label="ZUSTUDY Pro"
          className="absolute -bottom-1 -right-1 z-30 rounded-md border border-amber-200 bg-gradient-to-br from-amber-50 via-amber-300 to-amber-500 px-1.5 py-0.5 text-[9px] font-black italic leading-none tracking-wide text-amber-950 shadow-[0_2px_5px_#78350f80] ring-1 ring-amber-700/40">
          PRO
        </span>
      )}
      {showBadge && !showProBadge && (
        <span
          data-testid="profile-completion-badge"
          className={cn(
            'absolute -bottom-1 z-20 inline-flex items-center justify-center rounded-full border border-border bg-surface-elevated px-1.5 py-0.5 text-[10px] font-bold numeric-tabular text-foreground shadow-sm',
            clampedPercent === 100 &&
              'border-success/40 bg-success/15 text-success',
          )}
        >
          {clampedPercent}%
        </span>
      )}
    </span>
  );
}
