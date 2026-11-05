import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';

const sizeClass = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-8',
} as const;

interface SpinnerProps {
  size?: keyof typeof sizeClass;
  label?: string;
  className?: string;
}

export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  const icon = (
    <Loader2 aria-hidden={label ? undefined : true} className={cn('animate-spin text-primary', sizeClass[size], className)} />
  );

  if (!label) {
    return icon;
  }

  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-foreground-soft">
      {icon}
      <span>{label}</span>
    </span>
  );
}

interface LoadingAreaProps {
  label?: string;
  className?: string;
}

export function LoadingArea({ label, className }: LoadingAreaProps) {
  const { t } = useTranslation();
  return (
    <div
      aria-busy="true"
      className={cn('flex min-h-40 w-full items-center justify-center rounded-lg', className)}
    >
      <Spinner size="lg" label={label ?? t('ui.loading')} />
    </div>
  );
}
