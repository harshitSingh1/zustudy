import { useEffect } from 'react';
import {
  ClipboardCheck,
  Clock,
  Database,
  FileUp,
  History,
  PlusCircle,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { useTranslation } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';

export function AdminOverviewPage() {
  const { t } = useTranslation();
  const metrics = useAdminStore((s) => s.metrics);
  const auditLogs = useAdminStore((s) => s.auditLogs);
  const isLoading = useAdminStore((s) => s.isLoading);
  const loadAdminOverview = useAdminStore((s) => s.loadAdminOverview);

  useEffect(() => {
    void loadAdminOverview();
  }, [loadAdminOverview]);

  const summaryCards = [
    {
      title: t('admin.metrics.totalStudents') || 'Total Students',
      value: metrics.totalStudents,
      subtitle: t('admin.metrics.registeredDesc') || 'Registered learner accounts',
      icon: Users,
      color: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
      link: ROUTES.adminUsers,
    },
    {
      title: t('admin.metrics.activeStudents') || 'Active Students (7d)',
      value: metrics.activeStudents7d,
      subtitle: t('admin.metrics.activeDesc') || 'Studied in the past 7 days',
      icon: Clock,
      color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
      link: ROUTES.adminUsers,
    },
    {
      title: t('admin.metrics.publishedQuestions') || 'Published Questions',
      value: metrics.publishedQuestions,
      subtitle: t('admin.metrics.publishedDesc') || 'Live in Practice Arena',
      icon: Database,
      color: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
      link: ROUTES.adminQuestionBank,
    },
    {
      title: t('admin.metrics.pendingReview') || 'Pending Review',
      value: metrics.pendingReviewQuestions,
      subtitle: t('admin.metrics.pendingDesc') || 'Awaiting admin approval',
      icon: ClipboardCheck,
      color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      link: ROUTES.adminQuestionReview,
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      <AdminHeaderNav />

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.link}
              className="group relative flex flex-col justify-between rounded-xl border border-border bg-surface p-4 transition-all hover:border-primary/40 hover:shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground-soft">
                  {card.title}
                </span>
                <div className={`flex size-8 items-center justify-center rounded-lg border ${card.color}`}>
                  <Icon className="size-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold tracking-tight text-foreground font-mono">
                  {isLoading ? '...' : card.value}
                </div>
                <p className="mt-0.5 text-[11px] text-foreground-muted">
                  {card.subtitle}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions Grid */}
      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-foreground-soft mb-3">
          {t('admin.overview.quickActions') || 'Quick Actions'}
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to={ROUTES.adminQuestionNew}
            className="flex items-center gap-3 rounded-lg border border-border/80 bg-background/50 p-3 transition-colors hover:border-primary/40 hover:bg-surface-hover"
          >
            <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <PlusCircle className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">Add Question</p>
              <p className="text-[11px] text-foreground-muted truncate">Create MCQ, MSQ, or numeric</p>
            </div>
          </Link>

          <Link
            to={ROUTES.adminQuestionImport}
            className="flex items-center gap-3 rounded-lg border border-border/80 bg-background/50 p-3 transition-colors hover:border-primary/40 hover:bg-surface-hover"
          >
            <div className="flex size-8 items-center justify-center rounded-md bg-violet-500/10 text-violet-500">
              <FileUp className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">Bulk Import</p>
              <p className="text-[11px] text-foreground-muted truncate">Upload CSV or JSON dataset</p>
            </div>
          </Link>

          <Link
            to={ROUTES.adminQuestionReview}
            className="flex items-center gap-3 rounded-lg border border-border/80 bg-background/50 p-3 transition-colors hover:border-primary/40 hover:bg-surface-hover"
          >
            <div className="flex size-8 items-center justify-center rounded-md bg-amber-500/10 text-amber-500">
              <ClipboardCheck className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">Review Questions</p>
              <p className="text-[11px] text-foreground-muted truncate">Approve or request revisions</p>
            </div>
          </Link>

          <Link
            to={ROUTES.adminUsers}
            className="flex items-center gap-3 rounded-lg border border-border/80 bg-background/50 p-3 transition-colors hover:border-primary/40 hover:bg-surface-hover"
          >
            <div className="flex size-8 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-500">
              <Users className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">View Students</p>
              <p className="text-[11px] text-foreground-muted truncate">Inspect learning activity</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Administrative & Platform Activity */}
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">
              {t('admin.overview.recentActivity') || 'Recent Administrative & Platform Activity'}
            </h2>
          </div>
          <Link
            to={ROUTES.adminAuditLogs}
            className="text-xs font-medium text-primary hover:underline"
          >
            {t('admin.actions.viewAllLogs') || 'View Complete Audit Log →'}
          </Link>
        </div>

        {auditLogs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-foreground-muted">
            No administrative mutations recorded yet. Any question updates, bulk imports, or profile changes will be logged here.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center rounded-md bg-surface-hover px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground-soft">
                    {log.actionType.replace('_', ' ').toUpperCase()}
                  </span>
                  <span className="font-medium text-foreground truncate">
                    Target: {log.targetType} ({log.targetId})
                  </span>
                  {log.reason && (
                    <span className="text-foreground-muted truncate">
                      · Reason: &quot;{log.reason}&quot;
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-foreground-muted shrink-0">
                  <span>by {log.adminEmail}</span>
                  <span>·</span>
                  <span>{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
