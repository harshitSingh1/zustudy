import {
  BookOpen,
  ClipboardCheck,
  Database,
  FileUp,
  FolderTree,
  PlusCircle,
  ShieldAlert,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { useTranslation } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';

export function QuestionBankHeaderNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const analytics = useQuestionBankStore((s) => s.analytics);

  const navLinks = [
    {
      to: ROUTES.adminQuestionBank,
      label: t('questionBank.tabs.overview'),
      icon: Database,
      exact: true,
    },
    {
      to: ROUTES.adminQuestionNew,
      label: t('questionBank.tabs.create'),
      icon: PlusCircle,
      exact: false,
    },
    {
      to: ROUTES.adminQuestionImport,
      label: t('questionBank.tabs.import'),
      icon: FileUp,
      exact: false,
    },
    {
      to: ROUTES.adminQuestionReview,
      label: `${t('questionBank.tabs.review')} (${analytics.pendingReviewCount})`,
      icon: ClipboardCheck,
      exact: false,
    },
    {
      to: ROUTES.adminQuestionTaxonomy,
      label: t('questionBank.tabs.taxonomy'),
      icon: FolderTree,
      exact: false,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {t('questionBank.studio.title')}
            </h1>
          </div>
          <p className="text-sm text-foreground-muted">
            {t('questionBank.studio.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={ROUTES.adminQuestionNew}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'whitespace-nowrap shrink-0',
            )}
          >
            <PlusCircle className="mr-1.5 h-4 w-4" />
            {t('questionBank.actions.addQuestion')}
          </Link>
          <Link
            to={ROUTES.adminQuestionImport}
            className={cn(
              buttonVariants({ variant: 'secondary', size: 'sm' }),
              'whitespace-nowrap shrink-0',
            )}
          >
            <FileUp className="mr-1.5 h-4 w-4" />
            {t('questionBank.actions.bulkImport')}
          </Link>
        </div>
      </div>

      {/* Local Prototype Admin Notice */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-lg border border-border bg-background-Elevated px-3.5 py-2.5 text-xs text-foreground-soft"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <span>{t('questionBank.studio.localPrototypeNotice')}</span>
      </div>

      {/* Studio Sub-Navigation */}
      <nav
        aria-label="Question Bank Studio Navigation"
        className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3"
      >
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
