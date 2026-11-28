import {
  BookOpen,
  ClipboardCheck,
  CreditCard,
  Database,
  FileUp,
  FolderTree,
  History,
  Megaphone,
  LifeBuoy,
  PlusCircle,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { useTranslation } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useAdminStore } from '@/store/useAdminStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';

export function AdminHeaderNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const adminEmail = useAdminStore((s) => s.adminEmail);
  const analytics = useQuestionBankStore((s) => s.analytics);

  const navLinks = [
    {
      to: ROUTES.admin,
      label: t('admin.tabs.overview') || 'Overview',
      icon: BookOpen,
      exact: true,
    },
    {
      to: ROUTES.adminQuestionBank,
      label: t('admin.tabs.questions') || 'Questions',
      icon: Database,
      exact: true,
    },
    {
      to: ROUTES.adminQuestionImport,
      label: t('admin.tabs.import') || 'Bulk Import',
      icon: FileUp,
      exact: false,
    },
    {
      to: ROUTES.adminQuestionReview,
      label: `${t('admin.tabs.review') || 'Review Queue'}${
        analytics.pendingReviewCount > 0 ? ` (${analytics.pendingReviewCount})` : ''
      }`,
      icon: ClipboardCheck,
      exact: false,
    },
    {
      to: ROUTES.adminQuestionTaxonomy,
      label: t('admin.tabs.taxonomy') || 'Subjects & Topics',
      icon: FolderTree,
      exact: false,
    },
    {
      to: ROUTES.adminLeague,
      label: 'League & Competitions',
      icon: Trophy,
      exact: false,
    },
    {
      to: ROUTES.adminCommerce,
      label: t('admin.tabs.commerce') || 'Commerce & Monetization',
      icon: CreditCard,
      exact: false,
    },
    {
      to: ROUTES.adminNotifications,
      label: t('admin.tabs.notifications') || 'Notifications',
      icon: Megaphone,
      exact: false,
    },
    {
      to: ROUTES.adminSupport,
      label: t('support.inbox'),
      icon: LifeBuoy,
      exact: true,
    },
    {
      to: ROUTES.adminUsers,
      label: t('admin.tabs.users') || 'Users & Activity',
      icon: Users,
      exact: false,
    },
    {
      to: ROUTES.adminAuditLogs,
      label: t('admin.tabs.audit') || 'Audit Logs',
      icon: History,
      exact: false,
    },
  ];


  return (
    <div className="space-y-3.5">
      {/* Top Banner: Brand + Admin Identity + Quick Actions */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="size-4.5" />
            </div>
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              {t('admin.title') || 'Admin Center'}
            </h1>
            <span className="hidden items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {t('admin.verifiedBadge') || 'Authorized Admin'}
            </span>
          </div>
          <p className="text-xs text-foreground-muted truncate">
            {t('admin.subtitle') || 'Manage questions, students, and ZUSTUDY activity.'}
            {adminEmail && (
              <span className="ml-1.5 font-medium text-foreground-soft">
                ({adminEmail})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={ROUTES.adminQuestionNew}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'whitespace-nowrap shrink-0 text-xs font-semibold',
            )}
          >
            <PlusCircle className="mr-1.5 size-3.5" />
            {t('admin.actions.addQuestion') || 'Add Question'}
          </Link>
          <Link
            to={ROUTES.adminQuestionImport}
            className={cn(
              buttonVariants({ variant: 'secondary', size: 'sm' }),
              'whitespace-nowrap shrink-0 text-xs font-semibold',
            )}
          >
            <FileUp className="mr-1.5 size-3.5" />
            {t('admin.actions.bulkImport') || 'Bulk Import'}
          </Link>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <nav
        aria-label="Admin Center Navigation"
        className="flex flex-wrap items-center gap-1.5 border-b border-border pb-2.5 overflow-x-auto"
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
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                isActive
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
              )}
            >
              <Icon className="size-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
