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
  // Only the actual dashboard pathname is the breadcrumb root. Avoid treating
  // other routes with Dashboard metadata as the root (or vice versa).
  const showHome = pathname !== ROUTES.dashboard;

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-sm"
    >
      {showHome && (
        <>
          <Link
            to={homeCrumb.to}
            className="hidden shrink-0 text-foreground-soft transition-colors hover:text-foreground sm:inline"
          >
            {homeCrumb.label}
          </Link>
          <ChevronRight
            aria-hidden="true"
            className="hidden size-3.5 shrink-0 text-foreground-subtle sm:inline-block"
          />
        </>
      )}
      <span
        aria-current="page"
        className="min-w-0 truncate font-semibold text-foreground"
      >
        {currentCrumb.label}
      </span>
    </nav>
  );
}
