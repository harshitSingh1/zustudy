import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,

  Clock,
  ExternalLink,
  History,
  Megaphone,
  Radio,
  Search,
  Send,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/i18n';
import { useAdminStore } from '@/store/useAdminStore';
import {
  ALLOWED_BROADCAST_ROUTES,
  fetchAdminBroadcastCampaigns,
  fetchEligibleBroadcastRecipients,
  getEligibleUserCount,
  sendAdminBroadcast,
  type BroadcastResult,
} from '@/services/admin/adminNotificationService';
import type { AdminStudentSummary } from '@/services/admin/adminUserRepository';
import type {
  AdminNotificationCampaign,
  NotificationPriority,
  NotificationTargetMode,
} from '@/types/notification';
import { cn } from '@/lib/utils/cn';

export function AdminNotificationsPage() {
  const { t } = useTranslation();
  const adminEmail = useAdminStore((s) => s.adminEmail) || 'sharshitsingh007@gmail.com';

  // Composer Form State
  const [targetMode, setTargetMode] = useState<NotificationTargetMode>('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [actionUrl, setActionUrl] = useState<string>('');
  const [priority, setPriority] = useState<NotificationPriority>('normal');

  // Recipient Selection State
  const [allStudents, setAllStudents] = useState<AdminStudentSummary[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedSingleUserId, setSelectedSingleUserId] = useState<string>('');
  const [selectedMultiUserIds, setSelectedMultiUserIds] = useState<string[]>([]);
  const [totalEstimatedUsers, setTotalEstimatedUsers] = useState<number>(1);

  // Status & Delivery State
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<BroadcastResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<AdminNotificationCampaign[]>([]);

  // Confirmation Modal for All Users Broadcast
  const [isConfirmAllModalOpen, setIsConfirmAllModalOpen] = useState(false);

  // Load students & campaign history
  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        const [students, count, history] = await Promise.all([
          fetchEligibleBroadcastRecipients(),
          getEligibleUserCount(),
          fetchAdminBroadcastCampaigns(),
        ]);
        if (mounted) {
          setAllStudents(students);
          setTotalEstimatedUsers(count);
          setCampaigns(history);
          if (students.length > 0 && !selectedSingleUserId) {
            setSelectedSingleUserId(students[0]?.id || '');
          }
        }
      } catch (err) {
        console.error('Failed to load broadcast recipients/history:', err);
      }
    }
    void loadData();
    return () => {
      mounted = false;
    };
  }, [selectedSingleUserId]);

  // Filtered student list for pickers
  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return allStudents;
    const q = studentSearch.toLowerCase();
    return allStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.targetExam.toLowerCase().includes(q),
    );
  }, [allStudents, studentSearch]);

  const selectedSingleStudent = useMemo(
    () => allStudents.find((s) => s.id === selectedSingleUserId) || allStudents[0],
    [allStudents, selectedSingleUserId],
  );

  const selectedMultiStudents = useMemo(
    () => allStudents.filter((s) => selectedMultiUserIds.includes(s.id)),
    [allStudents, selectedMultiUserIds],
  );

  const toggleMultiStudent = (id: string) => {
    setSelectedMultiUserIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const removeMultiStudent = (id: string) => {
    setSelectedMultiUserIds((prev) => prev.filter((i) => i !== id));
  };

  const handleInitiateSend = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSendResult(null);

    if (!title.trim()) {
      setErrorMessage(t('admin.broadcast.errors.titleRequired') || 'Notification title is required.');
      return;
    }
    if (!message.trim()) {
      setErrorMessage(t('admin.broadcast.errors.messageRequired') || 'Notification message is required.');
      return;
    }

    if (targetMode === 'single' && !selectedSingleUserId) {
      setErrorMessage(t('admin.broadcast.errors.selectOne') || 'Please select a recipient student.');
      return;
    }
    if (targetMode === 'multiple' && selectedMultiUserIds.length === 0) {
      setErrorMessage(t('admin.broadcast.errors.selectMultiple') || 'Please select at least one recipient.');
      return;
    }

    // If broadcasting to all users, mandate explicit confirmation modal dialog
    if (targetMode === 'all') {
      setIsConfirmAllModalOpen(true);
      return;
    }

    // Otherwise send directly
    void executeBroadcast();
  };

  const executeBroadcast = async () => {
    setIsSending(true);
    setErrorMessage(null);
    try {
      const targetUserIds =
        targetMode === 'single'
          ? [selectedSingleUserId || (selectedSingleStudent?.id ?? '')]
          : targetMode === 'multiple'
            ? selectedMultiUserIds
            : undefined;

      const result = await sendAdminBroadcast({
        title,
        message,
        targetMode,
        targetUserIds,
        actionUrl: actionUrl || undefined,
        priority,
        adminEmail,
      });

      setSendResult(result);
      if (result.success) {
        setTitle('');
        setMessage('');
        setActionUrl('');
        setSelectedMultiUserIds([]);
        // Refresh campaign history
        const updated = await fetchAdminBroadcastCampaigns();
        setCampaigns(updated);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to deliver broadcast.';
      setErrorMessage(msg);
    } finally {
      setIsSending(false);
      setIsConfirmAllModalOpen(false);
    }
  };

  return (
    <div className="space-y-6 pb-12" data-testid="admin-notifications-page">
      <AdminHeaderNav />

      {/* Page Header */}
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Megaphone className="size-4" />
            </div>
            <h2 className="text-base font-bold tracking-tight text-foreground">
              {t('admin.notifications.title') || 'Notification & Announcement Broadcast'}
            </h2>
          </div>
          <p className="text-xs text-foreground-muted">
            {t('admin.notifications.subtitle') ||
              'Broadcast high-priority alerts, syllabus changes, or study reminders to single learners, cohorts, or all registered students.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground">
            <Users className="size-3.5 text-primary" />
            <span>{totalEstimatedUsers} Eligible Students</span>
          </span>
        </div>
      </div>

      {/* Post-Send Summary Alert */}
      {sendResult && (
        <div
          data-testid="broadcast-delivery-summary"
          className={cn(
            'flex items-start gap-3 rounded-xl border p-4 shadow-xs transition-all',
            sendResult.success
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100'
              : 'border-danger/30 bg-danger/10 text-danger-900 dark:text-danger-100',
          )}
        >
          {sendResult.success ? (
            <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="size-5 text-danger shrink-0 mt-0.5" />
          )}
          <div className="space-y-1 flex-1 text-xs">
            <h3 className="font-bold text-sm">
              {sendResult.success
                ? t('admin.broadcast.successTitle') || 'Announcement Broadcast Delivered'
                : t('admin.broadcast.errorTitle') || 'Broadcast Delivery Failed'}
            </h3>
            <p className="opacity-90">
              Delivered to <strong>{sendResult.deliveredCount}</strong> of{' '}
              <strong>{sendResult.intendedCount}</strong> intended recipients.
              {sendResult.failedCount > 0 && ` (${sendResult.failedCount} deliveries failed)`}
            </p>
            <p className="text-[11px] opacity-75">
              Campaign ID: {sendResult.campaign.id} • Sent by {adminEmail}
            </p>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setSendResult(null)}
            className="text-foreground-soft hover:text-foreground shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>
      )}

      {/* Error Message Alert */}
      {errorMessage && (
        <div
          data-testid="broadcast-error-alert"
          className="flex items-center gap-3 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs text-danger shadow-xs"
        >
          <AlertCircle className="size-4 shrink-0" />
          <span className="flex-1 font-medium">{errorMessage}</span>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setErrorMessage(null)}
            className="text-danger hover:bg-danger/20"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Broadcast Composer (8 cols) */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="border-border bg-surface shadow-xs">
            <CardHeader className="pb-3 border-b border-border/70">
              <CardTitle className="text-sm font-bold text-foreground flex items-center justify-between">
                <span>{t('admin.broadcast.composerTitle') || 'Compose Announcement'}</span>
                <span className="text-[11px] font-normal text-foreground-muted">
                  Max 20 inbox items retained per user
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleInitiateSend} className="space-y-4">
                {/* 1. Target Audience Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground">
                    {t('admin.broadcast.targetAudience') || 'Target Audience'}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      data-testid="target-mode-single"
                      onClick={() => setTargetMode('single')}
                      className={cn(
                        'flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all text-center',
                        targetMode === 'single'
                          ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                          : 'border-border bg-background text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                      )}
                    >
                      <User className="size-4" />
                      <span>Single User</span>
                    </button>
                    <button
                      type="button"
                      data-testid="target-mode-multiple"
                      onClick={() => setTargetMode('multiple')}
                      className={cn(
                        'flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all text-center',
                        targetMode === 'multiple'
                          ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                          : 'border-border bg-background text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                      )}
                    >
                      <Users className="size-4" />
                      <span>Multiple Users</span>
                      {selectedMultiUserIds.length > 0 && (
                        <span className="rounded-full bg-primary text-white text-[10px] px-1.5 py-0.2 leading-none">
                          {selectedMultiUserIds.length}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      data-testid="target-mode-all"
                      onClick={() => setTargetMode('all')}
                      className={cn(
                        'flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all text-center',
                        targetMode === 'all'
                          ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                          : 'border-border bg-background text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                      )}
                    >
                      <Radio className="size-4" />
                      <span>All Users</span>
                      <span className="text-[10px] opacity-75">({totalEstimatedUsers})</span>
                    </button>
                  </div>
                </div>

                {/* Audience Configuration Panels */}
                {targetMode === 'single' && (
                  <div className="space-y-2 rounded-xl border border-border bg-background/50 p-3">
                    <label className="text-xs font-semibold text-foreground">
                      Select Recipient Student
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-foreground-muted" />
                      <Input
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Search student by name or email..."
                        className="pl-8 text-xs h-8"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto divide-y divide-border/60 rounded-lg border border-border bg-surface">
                      {filteredStudents.map((student) => (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => setSelectedSingleUserId(student.id)}
                          className={cn(
                            'flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors',
                            (selectedSingleUserId || selectedSingleStudent?.id) === student.id
                              ? 'bg-primary/10 text-primary font-semibold'
                              : 'hover:bg-surface-hover text-foreground',
                          )}
                        >
                          <div className="min-w-0">
                            <p className="font-medium truncate">{student.name}</p>
                            <p className="text-[11px] text-foreground-muted truncate">
                              {student.email} • {student.targetExam}
                            </p>
                          </div>
                          {(selectedSingleUserId || selectedSingleStudent?.id) === student.id && (
                            <CheckCircle2 className="size-4 text-primary shrink-0 ml-2" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {targetMode === 'multiple' && (
                  <div className="space-y-2.5 rounded-xl border border-border bg-background/50 p-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-foreground">
                        Select Recipients ({selectedMultiUserIds.length} chosen)
                      </label>
                      {selectedMultiUserIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedMultiUserIds([])}
                          className="text-[11px] text-primary hover:underline"
                        >
                          Clear Selection
                        </button>
                      )}
                    </div>

                    {/* Selected Chips */}
                    {selectedMultiStudents.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 border border-border/60 rounded-lg bg-surface">
                        {selectedMultiStudents.map((s) => (
                          <span
                            key={s.id}
                            className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary border border-primary/20"
                          >
                            <span className="truncate max-w-[120px]">{s.name}</span>
                            <button
                              type="button"
                              onClick={() => removeMultiStudent(s.id)}
                              className="text-primary hover:text-danger ml-0.5"
                            >
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-foreground-muted" />
                      <Input
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Filter directory to add students..."
                        className="pl-8 text-xs h-8"
                      />
                    </div>
                    <div className="max-h-36 overflow-y-auto divide-y divide-border/60 rounded-lg border border-border bg-surface">
                      {filteredStudents.map((student) => {
                        const isSelected = selectedMultiUserIds.includes(student.id);
                        return (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => toggleMultiStudent(student.id)}
                            className={cn(
                              'flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors',
                              isSelected
                                ? 'bg-primary/10 text-primary font-semibold'
                                : 'hover:bg-surface-hover text-foreground',
                            )}
                          >
                            <div className="min-w-0">
                              <p className="font-medium truncate">{student.name}</p>
                              <p className="text-[11px] text-foreground-muted truncate">
                                {student.email} • {student.targetExam}
                              </p>
                            </div>
                            <input
                              type="checkbox"
                              readOnly
                              checked={isSelected}
                              className="size-3.5 rounded text-primary focus:ring-0 ml-2"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {targetMode === 'all' && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-xs text-foreground space-y-1">
                    <div className="flex items-center gap-2 font-bold text-primary">
                      <Radio className="size-4 animate-pulse" />
                      <span>Targeting All Eligible Registered Users</span>
                    </div>
                    <p className="text-foreground-soft leading-relaxed text-[11px]">
                      This broadcast will be delivered to <strong>{totalEstimatedUsers}</strong> active
                      and registered student inboxes. To prevent accidental mass sends, an explicit
                      confirmation prompt will appear before delivery.
                    </p>
                  </div>
                )}

                {/* 2. Notification Content Fields */}
                <div className="space-y-3 pt-2 border-t border-border/70">
                  <div className="space-y-1">
                    <label
                      htmlFor="broadcast-title"
                      className="text-xs font-semibold text-foreground flex items-center justify-between"
                    >
                      <span>Announcement Title *</span>
                      <span className="text-[10px] text-foreground-muted">
                        {title.length}/100 chars
                      </span>
                    </label>
                    <Input
                      id="broadcast-title"
                      data-testid="broadcast-title-input"
                      value={title}
                      onChange={(e) => setTitle(e.target.value.slice(0, 100))}
                      placeholder="e.g. SSC CGL 2026 Tier 1 Exam Dates Announced"
                      className="text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="broadcast-message"
                      className="text-xs font-semibold text-foreground flex items-center justify-between"
                    >
                      <span>Message / Announcement Text *</span>
                      <span className="text-[10px] text-foreground-muted">
                        {message.length}/1000 chars
                      </span>
                    </label>
                    <textarea
                      id="broadcast-message"
                      data-testid="broadcast-message-input"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
                      placeholder="Type your announcement. Clear and concise instructions for students..."
                      className="w-full rounded-lg border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-1 focus:ring-primary"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="broadcast-action-url"
                        className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                      >
                        <ExternalLink className="size-3 text-primary" />
                        <span>Link Destination (Internal Route)</span>
                      </label>
                      <select
                        id="broadcast-action-url"
                        data-testid="broadcast-action-url-select"
                        value={actionUrl}
                        onChange={(e) => setActionUrl(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {ALLOWED_BROADCAST_ROUTES.map((route) => (
                          <option key={route.value} value={route.value}>
                            {route.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="broadcast-priority"
                        className="text-xs font-semibold text-foreground"
                      >
                        Urgency / Priority
                      </label>
                      <select
                        id="broadcast-priority"
                        data-testid="broadcast-priority-select"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as NotificationPriority)}
                        className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="normal">Normal (Standard Bulletin)</option>
                        <option value="important">Important (High Priority Alert)</option>
                        <option value="info">Info (Informational Notice)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    data-testid="broadcast-submit-button"
                    disabled={isSending || !title.trim() || !message.trim()}
                    className="w-full font-bold text-xs"
                    size="sm"
                  >
                    <Send className="mr-1.5 size-3.5" />
                    {isSending
                      ? 'Delivering Broadcast...'
                      : targetMode === 'all'
                        ? 'Broadcast to All Users'
                        : targetMode === 'multiple'
                          ? `Send to ${selectedMultiUserIds.length || 0} Students`
                          : 'Send to Selected Student'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Live Student Preview & Context (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Live Student Inbox Preview Card */}
          <Card className="border-border bg-surface shadow-xs">
            <CardHeader className="pb-2 border-b border-border/70">
              <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-amber-500" />
                <span>Student Inbox Preview</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3.5 space-y-3">
              <p className="text-[11px] text-foreground-muted">
                Here is how this announcement will render in the student's navbar popover:
              </p>

              {/* Notification Item Mock */}
              <div
                data-testid="broadcast-preview-item"
                className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3 shadow-xs"
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface border border-border">
                  <Megaphone className="size-3.5 text-primary" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start justify-between gap-1.5">
                    <p className="text-xs font-bold text-primary truncate">
                      {title.trim() || 'Announcement Title'}
                    </p>
                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                  </div>
                  <p className="text-xs leading-relaxed text-foreground-soft line-clamp-3">
                    {message.trim() ||
                      'Your notification message will appear here for students to read...'}
                  </p>
                  <div className="flex items-center gap-2 pt-1 text-[10px] text-foreground-muted">
                    <span>Just now</span>
                    <span className="text-primary font-medium">
                      • Admin ({adminEmail.split('@')[0]})
                    </span>
                    {actionUrl && (
                      <span className="text-primary underline underline-offset-2">
                        • {actionUrl}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Retention Policy Note */}
              <div className="rounded-lg border border-border bg-background p-2.5 text-[11px] text-foreground-muted space-y-1">
                <p className="font-semibold text-foreground">Notification Retention Rules</p>
                <ul className="list-disc list-inside space-y-0.5 text-[10px]">
                  <li>Every student stores a maximum of 20 notifications.</li>
                  <li>When this announcement arrives, items beyond the 20th are pruned.</li>
                  <li>Opening the student bell automatically marks all unread items as read.</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Broadcast History & Audit Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">
              Broadcast Delivery & Campaign History
            </h3>
          </div>
          <span className="text-xs text-foreground-muted">
            {campaigns.length} past announcements
          </span>
        </div>

        <div className="rounded-xl border border-border bg-surface overflow-hidden shadow-xs">
          {campaigns.length === 0 ? (
            <div className="p-8 text-center text-xs text-foreground-muted">
              No previous broadcast campaigns recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table
                className="w-full text-left text-xs"
                data-testid="broadcast-campaign-history-table"
              >
                <thead className="border-b border-border bg-surface-hover/50 text-[11px] font-semibold text-foreground-muted uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Announcement</th>
                    <th className="px-4 py-3">Audience</th>
                    <th className="px-4 py-3">Delivered</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Sent By</th>
                    <th className="px-4 py-3">Sent At</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {campaigns.map((camp) => (
                    <tr key={camp.id} className="hover:bg-surface-hover/30 transition-colors">
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-semibold text-foreground truncate">{camp.title}</p>
                        <p className="text-[11px] text-foreground-muted truncate">{camp.message}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge
                          variant="secondary"
                          className={cn(
                            'text-[10px] font-semibold',
                            camp.targetMode === 'all'
                              ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
                              : camp.targetMode === 'multiple'
                                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
                          )}
                        >
                          {camp.targetMode === 'all'
                            ? 'All Users'
                            : camp.targetMode === 'multiple'
                              ? `Multiple (${camp.intendedCount})`
                              : 'Single User'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-foreground">
                        {camp.deliveredCount} / {camp.intendedCount}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-foreground-muted">
                        {camp.actionUrl ? (
                          <span className="font-mono text-[10px] text-primary underline">
                            {camp.actionUrl}
                          </span>
                        ) : (
                          <span className="text-[10px]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[11px] text-foreground-muted">
                        {camp.createdByAdminEmail.split('@')[0]}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[11px] text-foreground-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" />
                          {new Date(camp.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] font-bold uppercase tracking-wide',
                            camp.status === 'sent'
                              ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                              : camp.status === 'partial'
                                ? 'border-amber-500/30 text-amber-600'
                                : 'border-danger/30 text-danger',
                          )}
                        >
                          {camp.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for All Users Broadcast */}
      <Dialog open={isConfirmAllModalOpen} onOpenChange={setIsConfirmAllModalOpen}>
        <DialogContent
          data-testid="all-users-confirm-dialog"
          className="sm:max-w-md border-border bg-surface"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <AlertCircle className="size-5 text-amber-500 shrink-0" />
              <span>Send notification to all users?</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-foreground-soft pt-1">
              This notification will be delivered to all eligible registered users ({totalEstimatedUsers} students).
              Please verify your announcement title and text before proceeding.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border bg-background p-3 text-xs space-y-1">
            <p className="font-semibold text-foreground truncate">{title}</p>
            <p className="text-foreground-soft line-clamp-3 text-[11px]">{message}</p>
            {actionUrl && (
              <p className="text-[10px] text-primary pt-1">Destination: {actionUrl}</p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsConfirmAllModalOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              data-testid="confirm-all-broadcast-button"
              variant="primary"
              size="sm"
              disabled={isSending}
              onClick={() => void executeBroadcast()}
              className="text-xs font-bold"
            >
              {isSending ? 'Broadcasting...' : 'Confirm Broadcast'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
