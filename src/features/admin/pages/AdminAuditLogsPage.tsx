import { useEffect, useState } from 'react';
import { Filter, History } from 'lucide-react';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { useAdminStore } from '@/store/useAdminStore';

export function AdminAuditLogsPage() {
  const auditLogs = useAdminStore((s) => s.auditLogs);
  const isLoading = useAdminStore((s) => s.isLoading);
  const loadAuditLogs = useAdminStore((s) => s.loadAuditLogs);

  const [actionFilter, setActionFilter] = useState('all');

  useEffect(() => {
    void loadAuditLogs({
      actionType: actionFilter,
      limit: 100,
    });
  }, [loadAuditLogs, actionFilter]);

  return (
    <div className="space-y-6 pb-12">
      <AdminHeaderNav />

      {/* Header and Filter */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">
              Administrative Audit Trail
            </h2>
          </div>
          <p className="text-xs text-foreground-muted">
            Append-only, immutable record of all privileged question mutations, imports, and student profile changes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="size-3.5 text-foreground-muted" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">All Action Types</option>
            <option value="question_create">Question Create</option>
            <option value="question_edit">Question Edit</option>
            <option value="question_publish">Question Publish</option>
            <option value="question_archive">Question Archive</option>
            <option value="bulk_import">Bulk Import</option>
            <option value="taxonomy_edit">Taxonomy Edit</option>
            <option value="student_account_ban">Account Ban</option>
            <option value="student_account_unban">Account Unban</option>
            <option value="student_account_delete">Account Delete</option>
            <option value="student_profile_update">Student Profile Update</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-xl border border-border bg-surface overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-hover/50 text-foreground-soft font-semibold">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action Type</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Reason / Justification</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-[11px]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-foreground-muted font-sans">
                    Loading audit trail...
                  </td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-foreground-muted font-sans">
                    No audit records found matching this filter.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="transition-colors hover:bg-surface-hover/40">
                    <td className="px-4 py-3 text-foreground-muted whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground whitespace-nowrap">
                      {log.adminEmail}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex rounded-md bg-primary/10 px-2 py-0.5 font-bold text-primary text-[10px]">
                        {log.actionType.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground-soft whitespace-nowrap">
                      {log.targetType}: {log.targetId}
                    </td>
                    <td className="px-4 py-3 font-sans text-foreground-soft max-w-[220px] truncate">
                      {log.reason || '-'}
                    </td>
                    <td className="px-4 py-3 text-foreground-muted max-w-[240px] truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
