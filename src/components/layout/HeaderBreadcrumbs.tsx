import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { resolveRouteMeta } from '@/app/route-metadata';
import { ROUTES } from '@/lib/constants/routes';
import type { TranslationKey } from '@/i18n';

interface HeaderBreadcrumbsProps {
  pathname: string;
}

export function HeaderBreadcrumbs({ pathname }: HeaderBreadcrumbsProps) {
  const { t } = useTranslation();
  const meta = resolveRouteMeta(pathname);

  if (!meta) {
    return null;
  }

  const homeCrumb = { label: t('shell.breadcrumbs.home' as TranslationKey), to: ROUTES.dashboard };
  const currentCrumb = { label: t(meta.breadcrumbKey ?? meta.titleKey) };
  const showHome = meta.path !== ROUTES.dashboard;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      {showHome && (
        <>
          <Link
            to={homeCrumb.to}
            className="text-foreground-soft transition-colors hover:text-foreground"
          >
            {homeCrumb.label}
          </Link>
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtle" />
        </>
      )}
      <span aria-current="page" className="truncate font-semibold text-foreground">
        {currentCrumb.label}
      </span>
    </nav>
  );
}
