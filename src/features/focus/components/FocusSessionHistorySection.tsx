import { useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Coffee,
  FileText,
  Flame,
  History,
  Pause,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Timer,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { Textarea } from '@/components/ui/textarea';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { formatTimerClock } from '@/services/focus/timerEngine';
import { formatLocalDateKey } from '@/services/timetable/recurrenceEngine';
import type { ManualStudyLogInput } from '@/store/useFocusStore';
import type {
  FocusSessionHistoryFilter,
  FocusSessionHistorySummary,
  RecordedStudySession,
  StudyRecordingMethod,
  SubjectWithMetrics,
  UpdateRecordedSessionInput,
} from '@/types/domain';

interface FocusSessionHistorySectionProps {
  sessions: RecordedStudySession[];
  summary: FocusSessionHistorySummary | null;
  filter: FocusSessionHistoryFilter;
  subjectsWithMetrics: SubjectWithMetrics[];
  onFilterChange: (patch: Partial<FocusSessionHistoryFilter>) => Promise<void>;
  onResetFilter: () => Promise<void>;
  onUpdateSession: (
    input: UpdateRecordedSessionInput,
  ) => Promise<RecordedStudySession | null>;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onLogManualSession: (
    input: ManualStudyLogInput,
  ) => Promise<RecordedStudySession>;
  manualDialogOpen: boolean;
  onManualDialogOpenChange: (open: boolean) => void;
}

export function FocusSessionHistorySection({
  sessions,
  summary,
  filter,
  subjectsWithMetrics,
  onFilterChange,
  onResetFilter,
  onUpdateSession,
  onDeleteSession,
  onLogManualSession,
  manualDialogOpen,
  onManualDialogOpenChange,
}: FocusSessionHistorySectionProps) {
  const { t } = useTranslation();

  // Edit dialog state
  const [editingSession, setEditingSession] =
    useState<RecordedStudySession | null>(null);
  const [editSubjectId, setEditSubjectId] = useState('');
  const [editTopicId, setEditTopicId] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editMinutes, setEditMinutes] = useState(30);
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Manual log state
  const defaultSubjectId = subjectsWithMetrics[0]?.subject.id ?? '';
  const [manualSubjectId, setManualSubjectId] = useState(defaultSubjectId);
  const [manualTopicId, setManualTopicId] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualMinutes, setManualMinutes] = useState(45);
  const [manualDate, setManualDate] = useState(() =>
    formatLocalDateKey(new Date()),
  );
  const [manualNotes, setManualNotes] = useState('');

  function openEditDialog(session: RecordedStudySession) {
    setEditingSession(session);
    setEditSubjectId(session.subjectId);
    setEditTopicId(session.topicId ?? '');
    setEditTitle(session.sessionTitle ?? session.subjectName ?? '');
    setEditMinutes(Math.max(1, Math.round(session.activeMs / 60_000)));
    setEditDate(session.localDate);
    setEditNotes(session.notes ?? '');
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSession) return;

    const subjectItem = subjectsWithMetrics.find(
      (s) => s.subject.id === editSubjectId,
    );
    const topicItem = subjectItem?.topics.find((tp) => tp.id === editTopicId);

    await onUpdateSession({
      id: editingSession.id,
      subjectId: editSubjectId,
      subjectName: subjectItem?.subject.name,
      topicId: editTopicId || '',
      topicTitle: topicItem?.name,
      sessionTitle: editTitle,
      activeMs: Math.max(1, Math.round(editMinutes)) * 60_000,
      localDate: editDate,
      notes: editNotes,
    });
    setEditingSession(null);
    notify.success(t('focus.history.updatedToast'));
  }

  async function handleConfirmDelete(sessionId: string) {
    await onDeleteSession(sessionId);
    setConfirmDeleteId(null);
    notify.success(t('focus.history.deletedToast'));
  }

  async function handleSaveManual(e: React.FormEvent) {
    e.preventDefault();
    const chosenSubjectId =
      manualSubjectId || subjectsWithMetrics[0]?.subject.id || 'subj-default';
    const subjectItem = subjectsWithMetrics.find(
      (s) => s.subject.id === chosenSubjectId,
    );
    const topicItem = subjectItem?.topics.find((tp) => tp.id === manualTopicId);

    await onLogManualSession({
      subjectId: chosenSubjectId,
      subjectName: subjectItem?.subject.name,
      topicId: manualTopicId || undefined,
      topicTitle: topicItem?.name,
      sessionTitle:
        manualTitle.trim() ||
        topicItem?.name ||
        subjectItem?.subject.name ||
        'Manual Study Session',
      durationMinutes: Math.max(1, Math.min(600, Math.round(manualMinutes) || 30)),
      localDate: manualDate || formatLocalDateKey(new Date()),
      notes: manualNotes.trim() || undefined,
    });

    onManualDialogOpenChange(false);
    setManualTitle('');
    setManualNotes('');
    notify.success(t('focus.history.manualSavedToast'));
  }

  const editSubjectTopics =
    subjectsWithMetrics.find((s) => s.subject.id === editSubjectId)?.topics ??
    [];
  const manualSubjectTopics =
    subjectsWithMetrics.find(
      (s) => s.subject.id === (manualSubjectId || defaultSubjectId),
    )?.topics ?? [];

  return (
    <div
      data-testid="focus-session-history-section"
      className="flex flex-col gap-5"
    >
      {/* 1. Summary Metrics Cards */}
      {summary ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex flex-col gap-1 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Flame className="size-4 text-primary" />
                {t('focus.history.metric.todayTimer')}
              </span>
              <span
                data-testid="history-summary-today-timer"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {summary.todayTimerMinutes}m
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {t('focus.history.metric.sessionsCount').replace(
                  '{count}',
                  String(summary.todaySessionsCount),
                )}
              </span>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-1 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Clock className="size-4 text-warning" />
                {t('focus.history.metric.todayManual')}
              </span>
              <span
                data-testid="history-summary-today-manual"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {summary.todayManualMinutes}m
              </span>
              <span className="text-xs text-foreground-soft">
                {t('focus.history.badge.manual')}
              </span>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-1 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <Calendar className="size-4 text-secondary" />
                {t('focus.history.metric.weeklyTotal')}
              </span>
              <span
                data-testid="history-summary-weekly-total"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {summary.weeklyTotalMinutes}m
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {summary.weeklyTimerMinutes}m timer · {summary.weeklyManualMinutes}m manual
              </span>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-1 p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-foreground-subtle">
                <History className="size-4 text-accent-mint" />
                {t('focus.history.metric.filteredTotal')}
              </span>
              <span
                data-testid="history-summary-filtered-total"
                className="font-heading text-2xl font-extrabold text-foreground numeric-tabular"
              >
                {summary.filteredTotalMinutes}m
              </span>
              <span className="text-xs text-foreground-soft numeric-tabular">
                {t('focus.history.metric.sessionsCount').replace(
                  '{count}',
                  String(summary.filteredSessionsCount),
                )}
              </span>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* 2. Filter Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3.5 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="history-filter-subject"
                className="text-xs font-semibold text-foreground-subtle"
              >
                {t('focus.history.filter.subject')}
              </label>
              <select
                id="history-filter-subject"
                data-testid="history-filter-subject"
                value={filter.subjectId ?? 'all'}
                onChange={(e) =>
                  void onFilterChange({ subjectId: e.target.value })
                }
                className="h-9 rounded-lg border border-border-input bg-surface px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="all">{t('focus.history.filter.allSubjects')}</option>
                {subjectsWithMetrics.map((item) => (
                  <option key={item.subject.id} value={item.subject.id}>
                    {item.subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="history-filter-method"
                className="text-xs font-semibold text-foreground-subtle"
              >
                {t('focus.history.filter.method')}
              </label>
              <select
                id="history-filter-method"
                data-testid="history-filter-method"
                value={filter.recordingMethod ?? 'all'}
                onChange={(e) =>
                  void onFilterChange({
                    recordingMethod: e.target.value as
                      | StudyRecordingMethod
                      | 'all',
                  })
                }
                className="h-9 rounded-lg border border-border-input bg-surface px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="all">{t('focus.history.filter.allMethods')}</option>
                <option value="timer">{t('focus.history.filter.methodTimer')}</option>
                <option value="manual">{t('focus.history.filter.methodManual')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="history-filter-date-from"
                className="text-xs font-semibold text-foreground-subtle"
              >
                {t('focus.history.filter.dateFrom')}
              </label>
              <Input
                id="history-filter-date-from"
                data-testid="history-filter-date-from"
                type="date"
                value={filter.dateFrom ?? ''}
                onChange={(e) =>
                  void onFilterChange({ dateFrom: e.target.value })
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="history-filter-date-to"
                className="text-xs font-semibold text-foreground-subtle"
              >
                {t('focus.history.filter.dateTo')}
              </label>
              <Input
                id="history-filter-date-to"
                data-testid="history-filter-date-to"
                type="date"
                value={filter.dateTo ?? ''}
                onChange={(e) =>
                  void onFilterChange({ dateTo: e.target.value })
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="history-filter-search"
                className="text-xs font-semibold text-foreground-subtle"
              >
                {t('ui.search')}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-foreground-subtle" />
                <Input
                  id="history-filter-search"
                  data-testid="history-filter-search"
                  placeholder={t('focus.history.filter.searchPlaceholder')}
                  value={filter.searchQuery ?? ''}
                  onChange={(e) =>
                    void onFilterChange({ searchQuery: e.target.value })
                  }
                  className="h-9 pl-8 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              data-testid="history-filter-reset-button"
              leadingIcon={<RotateCcw className="size-3.5" />}
              onClick={() => void onResetFilter()}
            >
              {t('focus.history.filter.reset')}
            </Button>

            <Button
              type="button"
              size="xs"
              variant="secondary"
              data-testid="history-open-manual-log-button"
              leadingIcon={<Plus className="size-3.5" />}
              onClick={() => onManualDialogOpenChange(true)}
            >
              {t('focus.action.logManual')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 3. Sessions List */}
      {sessions.length === 0 ? (
        <EmptyState
          icon={<Timer className="size-6" />}
          title={t('focus.history.emptyTitle')}
          description={t('focus.history.emptyDesc')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => onManualDialogOpenChange(true)}
            >
              {t('focus.action.logManual')}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {sessions.map((session) => {
            const subjectItem = subjectsWithMetrics.find(
              (item) => item.subject.id === session.subjectId,
            );
            const colorKey = subjectItem?.subject.colorKey ?? 'sky';
            const iconKey = subjectItem?.subject.iconKey ?? 'BookOpen';
            const colorMeta =
              SUBJECT_COLORS.find((c) => c.key === colorKey) ??
              SUBJECT_COLORS[0];

            const focusedMinutes = Math.max(
              1,
              Math.round(session.activeMs / 60_000),
            );
            const breakMinutes = session.breakMs
              ? Math.round(session.breakMs / 60_000)
              : 0;

            return (
              <Card
                key={session.id}
                data-testid={`history-session-card-${session.id}`}
                className="transition-colors hover:border-border-strong"
              >
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-xl border',
                          colorMeta.badgeClass,
                        )}
                      >
                        <OnboardingIcon iconKey={iconKey} className="size-5" />
                      </span>

                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                            {session.sessionTitle ||
                              session.subjectName ||
                              subjectItem?.subject.name ||
                              'Study Session'}
                          </h3>

                          <Badge
                            variant={
                              session.recordingMethod === 'timer'
                                ? 'primary'
                                : 'outline'
                            }
                            data-testid={`history-session-method-${session.id}`}
                          >
                            {session.recordingMethod === 'timer'
                              ? t('focus.history.badge.timer')
                              : t('focus.history.badge.manual')}
                          </Badge>

                          <Badge
                            variant={
                              session.status === 'completed'
                                ? 'success'
                                : 'warning'
                            }
                          >
                            {session.status === 'completed'
                              ? t('focus.history.badge.completed')
                              : t('focus.history.badge.interrupted')}
                          </Badge>

                          {session.timerMode ? (
                            <Badge variant="outline">
                              {t(`focus.mode.${session.timerMode}`)}
                            </Badge>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-soft numeric-tabular">
                          <span className="font-semibold text-foreground">
                            {session.subjectName || subjectItem?.subject.name}
                            {session.topicTitle
                              ? ` · ${session.topicTitle}`
                              : ''}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3.5 text-primary" />
                            {session.localDate}
                          </span>
                          <span>·</span>
                          <span
                            data-testid={`history-session-duration-${session.id}`}
                            className="flex items-center gap-1 font-mono font-bold text-primary"
                          >
                            <Clock className="size-3.5" />
                            {focusedMinutes}m (
                            {formatTimerClock(session.activeMs)})
                          </span>

                          {session.plannedMinutes ? (
                            <>
                              <span>·</span>
                              <span>
                                {t('focus.dial.targetLabel').replace(
                                  '{min}',
                                  String(session.plannedMinutes),
                                )}
                              </span>
                            </>
                          ) : null}

                          {session.pauseCount ? (
                            <>
                              <span>·</span>
                              <span className="flex items-center gap-1">
                                <Pause className="size-3" />
                                {t('focus.dial.pausedCountLabel').replace(
                                  '{count}',
                                  String(session.pauseCount),
                                )}
                              </span>
                            </>
                          ) : null}

                          {breakMinutes > 0 ? (
                            <>
                              <span>·</span>
                              <span className="flex items-center gap-1">
                                <Coffee className="size-3 text-accent-mint" />
                                {t('focus.dial.breakTimeLabel').replace(
                                  '{min}',
                                  String(breakMinutes),
                                )}
                              </span>
                            </>
                          ) : null}
                        </div>

                        {session.notes ? (
                          <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-border bg-background/60 p-2.5 text-xs text-foreground-soft">
                            <FileText className="mt-0.5 size-3.5 shrink-0 text-primary" />
                            <p className="whitespace-pre-line">{session.notes}</p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Edit & Delete Actions */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t('focus.history.editAction')}
                        title={t('focus.history.editAction')}
                        data-testid={`history-edit-session-${session.id}`}
                        onClick={() => openEditDialog(session)}
                      >
                        <Pencil className="size-4" />
                      </Button>

                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t('focus.history.deleteAction')}
                        title={t('focus.history.deleteAction')}
                        data-testid={`history-delete-session-${session.id}`}
                        onClick={() => setConfirmDeleteId(session.id)}
                      >
                        <Trash2 className="size-4 text-danger" />
                      </Button>
                    </div>
                  </div>

                  {/* Delete Confirmation Inline Alert */}
                  {confirmDeleteId === session.id ? (
                    <div
                      role="alert"
                      data-testid={`history-confirm-delete-banner-${session.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-foreground">
                          {t('focus.history.confirmDeleteTitle')}
                        </span>
                        <span className="text-foreground-soft">
                          {t('focus.history.confirmDeleteDesc')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="xs"
                          variant="destructive"
                          data-testid={`history-confirm-delete-btn-${session.id}`}
                          onClick={() => void handleConfirmDelete(session.id)}
                        >
                          {t('focus.history.confirmDeleteBtn')}
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          {t('focus.settings.cancel')}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Controlled Edit Session Dialog */}
      <Dialog
        open={Boolean(editingSession)}
        onOpenChange={(open) => {
          if (!open) setEditingSession(null);
        }}
      >
        <DialogContent
          data-testid="history-edit-session-dialog"
          className="max-w-md"
        >
          <DialogHeader>
            <DialogTitle>{t('focus.history.editDialogTitle')}</DialogTitle>
            <DialogDescription>
              {t('focus.history.pageSubtitle')}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="flex flex-col gap-3.5"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-session-subject"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.setup.subjectLabel')}
              </label>
              <select
                id="edit-session-subject"
                data-testid="edit-session-subject"
                value={editSubjectId}
                onChange={(e) => {
                  setEditSubjectId(e.target.value);
                  setEditTopicId('');
                }}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground"
              >
                {subjectsWithMetrics.map((item) => (
                  <option key={item.subject.id} value={item.subject.id}>
                    {item.subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-session-topic"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.setup.topicLabel')}
              </label>
              <select
                id="edit-session-topic"
                data-testid="edit-session-topic"
                value={editTopicId}
                onChange={(e) => setEditTopicId(e.target.value)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground"
              >
                <option value="">{t('focus.setup.noTopic')}</option>
                {editSubjectTopics.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-session-title"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.setup.sessionTitleLabel')}
              </label>
              <Input
                id="edit-session-title"
                data-testid="edit-session-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-session-minutes"
                  className="text-xs font-semibold text-foreground"
                >
                  {t('focus.history.editDurationMinutes')}
                </label>
                <Input
                  id="edit-session-minutes"
                  data-testid="edit-session-minutes"
                  type="number"
                  min={1}
                  max={600}
                  value={editMinutes}
                  onChange={(e) =>
                    setEditMinutes(Math.max(1, Number(e.target.value) || 1))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-session-date"
                  className="text-xs font-semibold text-foreground"
                >
                  {t('focus.history.filter.dateFrom')}
                </label>
                <Input
                  id="edit-session-date"
                  data-testid="edit-session-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-session-notes"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.completion.notesLabel')}
              </label>
              <Textarea
                id="edit-session-notes"
                data-testid="edit-session-notes"
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingSession(null)}
              >
                {t('focus.settings.cancel')}
              </Button>
              <Button
                type="submit"
                size="sm"
                data-testid="edit-session-save-button"
                leadingIcon={<Check className="size-4" />}
              >
                {t('focus.settings.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Log Manual Study Session Dialog */}
      <Dialog
        open={manualDialogOpen}
        onOpenChange={onManualDialogOpenChange}
      >
        <DialogContent
          data-testid="history-manual-log-dialog"
          className="max-w-md"
        >
          <DialogHeader>
            <DialogTitle>{t('focus.history.manualDialogTitle')}</DialogTitle>
            <DialogDescription>
              {t('focus.history.manualDialogSubtitle')}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => void handleSaveManual(e)}
            className="flex flex-col gap-3.5"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="manual-session-subject"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.setup.subjectLabel')}
              </label>
              <select
                id="manual-session-subject"
                data-testid="manual-session-subject"
                value={manualSubjectId || defaultSubjectId}
                onChange={(e) => {
                  setManualSubjectId(e.target.value);
                  setManualTopicId('');
                }}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground"
              >
                {subjectsWithMetrics.map((item) => (
                  <option key={item.subject.id} value={item.subject.id}>
                    {item.subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="manual-session-topic"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.setup.topicLabel')}
              </label>
              <select
                id="manual-session-topic"
                data-testid="manual-session-topic"
                value={manualTopicId}
                onChange={(e) => setManualTopicId(e.target.value)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground"
              >
                <option value="">{t('focus.setup.noTopic')}</option>
                {manualSubjectTopics.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="manual-session-title"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.setup.sessionTitleLabel')}
              </label>
              <Input
                id="manual-session-title"
                data-testid="manual-session-title"
                placeholder={t('focus.setup.sessionTitlePlaceholder')}
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="manual-session-minutes"
                  className="text-xs font-semibold text-foreground"
                >
                  {t('focus.history.editDurationMinutes')}
                </label>
                <Input
                  id="manual-session-minutes"
                  data-testid="manual-session-minutes"
                  type="number"
                  min={1}
                  max={600}
                  value={manualMinutes}
                  onChange={(e) =>
                    setManualMinutes(Math.max(1, Number(e.target.value) || 1))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="manual-session-date"
                  className="text-xs font-semibold text-foreground"
                >
                  {t('focus.history.filter.dateFrom')}
                </label>
                <Input
                  id="manual-session-date"
                  data-testid="manual-session-date"
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="manual-session-notes"
                className="text-xs font-semibold text-foreground"
              >
                {t('focus.completion.notesLabel')}
              </label>
              <Textarea
                id="manual-session-notes"
                data-testid="manual-session-notes"
                rows={3}
                placeholder={t('focus.dial.notesPlaceholder')}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onManualDialogOpenChange(false)}
              >
                {t('focus.settings.cancel')}
              </Button>
              <Button
                type="submit"
                size="sm"
                data-testid="manual-session-save-button"
                leadingIcon={<Check className="size-4" />}
              >
                {t('focus.history.manualSave')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
