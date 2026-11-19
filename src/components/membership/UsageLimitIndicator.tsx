import React from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { ProBadge } from './ProBadge';

export interface UsageLimitIndicatorProps {
  label: string;
  used?: number;
  max?: number;
  isPro?: boolean;
  onExplorePro?: () => void;
  exploreLabel?: string;
  className?: string;
}

export const UsageLimitIndicator: React.FC<UsageLimitIndicatorProps> = ({
  label,
  used,
  max,
  isPro = false,
  onExplorePro,
  exploreLabel,
  className = '',
}) => {
  const hasProgress =
    typeof used === 'number' && typeof max === 'number' && max > 0;
  const pct = hasProgress
    ? Math.min(100, Math.max(0, Math.round((used / max) * 100)))
    : null;

  return (
    <div
      data-testid="usage-limit-indicator"
      className={`inline-flex flex-wrap items-center gap-2.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
        isPro
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
          : 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
      } ${className}`}
    >
      <div className="flex items-center gap-1.5">
        {isPro ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
        ) : (
          <Lock className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
        )}
        <span>{label}</span>
      </div>

      {pct !== null ? (
        <div
          className="h-1.5 w-14 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"
          aria-hidden="true"
        >
          <div
            className={`h-full rounded-full transition-all ${
              isPro ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : null}

      {isPro ? (
        <ProBadge variant="active" size="xs" />
      ) : onExplorePro ? (
        <button
          type="button"
          onClick={onExplorePro}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-500/30 dark:text-amber-200 transition-colors cursor-pointer"
        >
          <span>{exploreLabel ?? 'PRO'}</span>
        </button>
      ) : (
        <ProBadge variant="subtle" size="xs" />
      )}
    </div>
  );
};
