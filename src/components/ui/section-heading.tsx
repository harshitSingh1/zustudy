import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface SectionHeadingProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({ title, description, icon, badge, action, className }: SectionHeadingProps) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {icon && (
            <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
              {icon}
            </span>
          )}
          <h2 className="heading-section">{title}</h2>
          {badge}
        </div>
        {description && <p className="max-w-prose text-sm leading-6 text-foreground-soft">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, eyebrow, icon, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow && <div className="flex flex-wrap items-center gap-2">{eyebrow}</div>}
        <div className="flex items-center gap-3">
          {icon && (
            <span
              aria-hidden="true"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-card"
            >
              {icon}
            </span>
          )}
          <h1 className="heading-page text-foreground">{title}</h1>
        </div>
        {subtitle && <p className="max-w-2xl text-sm leading-6 text-foreground-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}

interface ResponsiveGridProps extends HTMLAttributes<HTMLDivElement> {
  cols?: 1 | 2 | 3 | 4;
}

const gridColClasses = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
} as const;

export function ResponsiveGrid({ cols = 3, className, children, ...rest }: ResponsiveGridProps) {
  return (
    <div className={cn('grid gap-4 sm:gap-5', gridColClasses[cols], className)} {...rest}>
      {children}
    </div>
  );
}

export function PageActionGroup({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2.5', className)} {...rest}>
      {children}
    </div>
  );
}

