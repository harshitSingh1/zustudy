import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Filter,
  GraduationCap,
  Search,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { AdminLeagueAttemptReset } from '@/features/admin/components/AdminLeagueAttemptReset';
import { AdminAccountModeration } from '@/features/admin/components/AdminAccountModeration';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/i18n';
import { useAdminStore } from '@/store/useAdminStore';

export function AdminUsersPage() {
  const { t } = useTranslation();
  const students = useAdminStore((s) => s.students);
  const total = useAdminStore((s) => s.studentsTotal);
  const page = useAdminStore((s) => s.studentsPage);
  const isLoading = useAdminStore((s) => s.isLoading);
  const error = useAdminStore((s) => s.error);
  const loadStudents = useAdminStore((s) => s.loadStudents);

  const [moderationTarget, setModerationTarget] = useState<{ id: string; name: string } | null>(null);
  const [search, setSearch] = useState('');
  const [examFilter, setExamFilter] = useState('all');
  const [completionFilter, setCompletionFilter] = useState<'all' | 'completed' | 'in_progress'>('all');

  useEffect(() => {
    void loadStudents({
      search: search.trim() || undefined,
      targetExam: examFilter,
      completionFilter,
      page: 1,
      pageSize: 10,
    });
  }, [loadStudents, search, examFilter, completionFilter]);

  function handlePageChange(newPage: number) {
    void loadStudents({
      search: search.trim() || undefined,
      targetExam: examFilter,
      completionFilter,
      page: newPage,
      pageSize: 10,
    });
  }

  function formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  }

  return (
    <div className="space-y-6 pb-12">
      <AdminHeaderNav />

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-foreground-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admin.users.searchPlaceholder') || 'Search students by name or email...'}
            className="pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="size-3.5 text-foreground-muted" />
            <select
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="all">All Examinations</option>
              <option value="IBPS SO">IBPS SO</option>
              <option value="SSC CGL">SSC CGL</option>
              <option value="UPSC">UPSC Civil Services</option>
              <option value="Banking / IBPS">Banking / IBPS</option>
              <option value="Railway RRB">Railway RRB</option>
              <option value="State PSC">State PSC</option>
            </select>
          </div>

          <select
            value={completionFilter}
            onChange={(e) => setCompletionFilter(e.target.value as 'all' | 'completed' | 'in_progress')}
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">All Profiles</option>
            <option value="completed">Completed (100%)</option>
            <option value="in_progress">In Progress (&lt;100%)</option>
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-700 sm:flex-row sm:items-center sm:justify-between dark:text-rose-300"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">Unable to load student directory</p>
              <p className="mt-0.5 opacity-90">{error}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page)}
            className="shrink-0 text-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Student List Table */}
      <div className="rounded-xl border border-border bg-surface overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-surface-hover/50 text-foreground-soft font-semibold">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Target Exam</th>
                <th className="px-4 py-3">Education</th>
                <th className="px-4 py-3">Profile Completion</th>
                <th className="px-4 py-3">
                  <span>Study Time</span>
                  <span className="block text-[10px] font-normal text-foreground-muted">
                    Past 12 Months
                  </span>
                </th>
                <th className="px-4 py-3">Streak</th>
                <th className="px-4 py-3">Joined Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-foreground-muted">
                    Loading student directory...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-foreground-muted">
                    No student accounts matched your query.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="transition-colors hover:bg-surface-hover/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 items-center justify-center rounded-full bg-primary/10 font-bold text-primary text-xs">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-foreground truncate">{student.name}</p>
                            {student.isAdmin && (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.2 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                Admin
                              </span>
                            )}
                            {student.profileCompletion < 100 && (
                              <span className="rounded bg-rose-500/10 px-1.5 py-0.2 text-[10px] font-medium text-rose-500">
                                Incomplete
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-foreground-muted truncate">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-600 dark:text-sky-400">
                        <GraduationCap className="size-3" />
                        {student.targetExamLabel || student.targetExam}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-foreground-soft max-w-[160px]">
                      <p className="truncate font-medium text-foreground">{student.educationCategory}</p>
                      {student.collegeName && (
                        <p className="truncate text-[10px] text-foreground-muted">
                          {student.collegeName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border">
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-indigo-500"
                            style={{ width: `${student.profileCompletion}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-foreground-soft">
                          {student.profileCompletion}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-foreground">
                      <div>{formatDuration(student.totalStudySeconds)}</div>
                      {typeof student.xpTotal === 'number' && (
                        <div className="text-[10px] font-normal text-foreground-muted">
                          Lv {student.currentLevel ?? 1} · {student.xpTotal} XP
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {student.currentStreak > 0 ? (
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-500">
                          🔥 {student.currentStreak}d
                        </span>
                      ) : (
                        <span className="font-mono text-foreground-muted text-[11px]">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-foreground-muted text-[11px]">
                      {new Date(student.joinedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/app/admin/users/${student.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:border-primary/40 hover:bg-primary/5"
                      >
                        <UserCheck className="size-3" />
                        View Detail
                      </Link>
                      {!student.isAdmin && <Button variant="outline" size="sm" className="ml-1" onClick={() => setModerationTarget({ id: student.id, name: student.name })}>Manage account</Button>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-foreground-soft">
          <span>
            Showing {students.length} of {total} registered student accounts
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
              aria-label="Previous Page"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="px-2 font-medium">Page {page}</span>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page * 10 >= total}
              onClick={() => handlePageChange(page + 1)}
              aria-label="Next Page"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
      <Dialog open={moderationTarget !== null} onOpenChange={open => { if (!open) setModerationTarget(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Manage {moderationTarget?.name}</DialogTitle></DialogHeader>
          {moderationTarget && <AdminLeagueAttemptReset key={moderationTarget.id} userId={moderationTarget.id}/>}
          {moderationTarget && <AdminAccountModeration key={moderationTarget.id} userId={moderationTarget.id} name={moderationTarget.name} onChanged={deleted => { if (deleted) setModerationTarget(null); handlePageChange(deleted && students.length === 1 ? Math.max(1, page - 1) : page); }}/>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
