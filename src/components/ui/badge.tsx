import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5',
  {
    variants: {
      variant: {
        default: 'border-border bg-surface-hover text-foreground-soft',
        primary: 'border-primary/35 bg-primary/15 text-primary',
        secondary: 'border-secondary/50 bg-secondary/20 text-foreground',
        info: 'border-info/35 bg-info/15 text-info',
        success: 'border-success/35 bg-success/15 text-success',
        warning: 'border-warning/35 bg-warning/15 text-warning',
        danger: 'border-danger/35 bg-danger/15 text-danger',
        achievement: 'border-achievement/40 bg-achievement/15 text-achievement',
        platinum: 'border-sky-400/45 bg-sky-500/15 text-sky-600 dark:text-sky-300',
        diamond: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
        outline: 'border-border-strong bg-transparent text-foreground-soft',
        gaming: 'border-secondary/50 bg-primary/10 text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  icon?: ReactNode;
}

export function Badge({ variant, icon, children, className, ...rest }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...rest}>
      {icon && <span aria-hidden="true" className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  );
}
