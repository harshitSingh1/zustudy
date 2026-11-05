import type { ReactNode } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { resolveRouteMeta } from '@/app/route-metadata';
import { useLocation } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/cn';

interface PageHeaderProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, icon, badge, actions, className }: PageHeaderProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const meta = resolveRouteMeta(location.pathname);

  const resolvedTitle = title ?? (meta ? t(meta.titleKey) : '');
  const resolvedDescription = description ?? (meta?.descriptionKey ? t(meta.descriptionKey) : undefined);

  if (!resolvedTitle) {
    return null;
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {icon && (
              <span
                aria-hidden="true"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
              >
                {icon}
              </span>
            )}
            <h1 className="heading-page">{resolvedTitle}</h1>
            {badge}
          </div>
          {resolvedDescription && (
            <p className="max-w-prose text-sm leading-6 text-foreground-soft">{resolvedDescription}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <Separator />
    </div>
  );
}

/** Convenience wrapper for placeholder pages. */
export function RoutePageHeader({ badge }: { badge?: ReactNode }) {
  const { t } = useTranslation();
  return <PageHeader badge={badge ?? <Badge variant="outline">{t('placeholder.badge')}</Badge>} />;
}
