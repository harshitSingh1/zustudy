import type { ReactNode } from 'react';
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
            <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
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
