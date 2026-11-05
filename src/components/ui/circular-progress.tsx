import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import type { ProgressTone } from '@/components/ui/progress';

export interface CircularProgressProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  tone?: ProgressTone;
  label: string;
  valueText?: string;
  children?: ReactNode;
  className?: string;
}

const strokeClassByTone: Record<ProgressTone, string> = {
  primary: 'stroke-primary',
  secondary: 'stroke-secondary',
  success: 'stroke-success',
  warning: 'stroke-warning',
  achievement: 'stroke-achievement',
  accent: 'stroke-accent-pink',
  danger: 'stroke-danger',
};

export function CircularProgress({
  value,
  max = 100,
  size = 96,
  strokeWidth = 8,
  tone = 'primary',
  label,
  valueText,
  children,
  className,
}: CircularProgressProps) {
  const percent = max > 0 ? Math.min(Math.max(value / max, 0), 1) * 100 : 0;
  const rounded = Math.round(percent);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - percent / 100);
  const labelId = useId();
  const text = valueText ?? `${rounded}%`;

  return (
    <div
      role="progressbar"
      aria-labelledby={labelId}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(Math.min(Math.max(value, 0), max))}
      aria-valuetext={text}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <span id={labelId} className="sr-only">
        {label}
      </span>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-surface-hover"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={cn(
            strokeClassByTone[tone],
            'transition-[stroke-dashoffset] duration-large ease-emphasis motion-reduce:transition-none',
          )}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children ?? <span className="metric text-lg text-foreground">{text}</span>}
      </div>
    </div>
  );
}
