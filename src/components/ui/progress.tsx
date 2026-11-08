import { useId } from 'react';
import { cn } from '@/lib/utils/cn';

export type ProgressTone = 'primary' | 'secondary' | 'success' | 'warning' | 'achievement' | 'accent' | 'danger';

const fillClassByTone: Record<ProgressTone, string> = {
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  success: 'bg-success',
  warning: 'bg-warning',
  achievement: 'bg-achievement',
  accent: 'bg-accent-pink',
  danger: 'bg-danger',
};

export interface ProgressBarProps {
  label: string;
  value: number;
  max?: number;
  tone?: ProgressTone;
  size?: 'sm' | 'md';
  valueText?: string;
  showValue?: boolean;
  className?: string;
}

export function ProgressBar({
  label,
  value,
  max = 100,
  tone = 'primary',
  size = 'md',
  valueText,
  showValue = true,
  className,
}: ProgressBarProps) {
  const labelId = useId();
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = max > 0 ? Math.round((clamped / max) * 100) : 0;
  const text = valueText ?? `${percent}%`;

  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span id={labelId} className="font-medium text-foreground-soft">
          {label}
        </span>
        {showValue && <span className="numeric-tabular font-semibold text-foreground">{text}</span>}
      </div>
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={text}
        className={cn('w-full overflow-hidden rounded-full bg-surface-hover', size === 'sm' ? 'h-1.5' : 'h-2')}
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-large ease-emphasis motion-reduce:transition-none',
            fillClassByTone[tone],
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export interface ProgressProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  label?: string;
  size?: 'sm' | 'md';
  valueText?: string;
  showValue?: boolean;
  className?: string;
}

export function Progress({
  value,
  max = 100,
  tone = 'primary',
  label,
  className,
}: ProgressProps) {
  const clamped = Math.min(Math.max(value, 0), max);
  const percent = max > 0 ? Math.round((clamped / max) * 100) : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-hover', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-large ease-emphasis motion-reduce:transition-none',
          fillClassByTone[tone],
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}


