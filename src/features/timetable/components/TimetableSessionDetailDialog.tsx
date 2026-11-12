import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Pencil,
  Repeat,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/notify';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { resolveSubjectVisualTheme } from '@/features/timetable/components/TimetableSubjectGrid';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import {
  addMinutesToTimeString,
  detectSessionConflicts,
} from '@/services/timetable/conflictDetector';
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
  StudentOnboardingProfile,
  TimetableSessionBlock,
  TimetableSessionStatus,
} from '@/types/domain';

interface TimetableSessionDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  occurrence: ExpandedTimetableOccurrence | null;
  masterBlocks: TimetableSessionBlock[];
  profile: StudentOnboardingProfile;
  onEdit: (occurrence: ExpandedTimetableOccurrence) => void;
  onUpdateStatus: (
    occurrence: ExpandedTimetableOccurrence,
    status: TimetableSessionStatus,
  ) => Promise<void>;
  onUpdateOccurrence: (
    occurrence: ExpandedTimetableOccurrence,
    changes: Partial<TimetableSessionBlock>,
    scope: RecurrenceModificationScope,
  ) => Promise<void>;
  onDuplicate?: (occurrence: ExpandedTimetableOccurrence) => Promise<unknown>;
  onDelete: (
    occurrence: ExpandedTimetableOccurrence,
    scope: RecurrenceModificationScope,
  ) => Promise<void>;
}

export function TimetableSessionDetailDialog({
  open,
  onOpenChange,
  occurrence,
  masterBlocks,
  profile,
  onEdit,
  onUpdateStatus,
  onUpdateOccurrence,
  onDelete,
}: TimetableSessionDetailDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [scope, setScope] = useState<RecurrenceModificationScope>('single');
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStartTime, setRescheduleStartTime] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (occurrence) {
      setScope('single');
      setIsRescheduling(false);
      setRescheduleDate(occurrence.date);
      setRescheduleStartTime(occurrence.startTime);
      setConfirmingDelete(false);
    }
  }, [occurrence]);

  if (!occurrence) {
    return null;
  }

  const visual = resolveSubjectVisualTheme({
    name: occurrence.subjectName,
    colorKey: occurrence.colorKey,
    iconKey: occurrence.iconKey,
  });

  const durationText = formatDuration(occurrence.plannedMinutes * 60_000);
  const dayOccurrences = expandBlocksForDateRange(
    masterBlocks,
    occurrence.date,
    occurrence.date,
  );
  const conflicts = detectSessionConflicts(
    {
      id: occurrence.id,
      masterBlockId: occurrence.masterBlockId,
      date: occurrence.date,
      startTime: occurrence.startTime,
      endTime: occurrence.endTime,
      title: occurrence.title,
    },
    dayOccurrences,
    profile,
  );

  function getRecurrenceSummary(): string | null {
    const rule = occurrence?.recurrence;
    if (!rule || rule.frequency === 'none') return null;
    switch (rule.frequency) {
      case 'daily':
        return t('timetable.recurrence.summary.daily');
      case 'weekdays':
        return t('timetable.recurrence.summary.weekdays');
      case 'weekly':
        return t('timetable.recurrence.summary.weekly');
      case 'custom_weekdays':
        return t('timetable.recurrence.summary.custom_weekdays');
      case 'monthly':
        return t('timetable.recurrence.summary.monthly');
      default:
        return null;
    }
  }

  async function handleStatusChange(nextStatus: TimetableSessionStatus) {
    if (!occurrence) return;
    await onUpdateStatus(occurrence, nextStatus);
    notify.success(t('timetable.toast.statusUpdated'));
    onOpenChange(false);
  }

  async function handleRescheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!occurrence || !rescheduleDate || !rescheduleStartTime) return;

    const nextEndTime = addMinutesToTimeString(
      rescheduleStartTime,
      Math.max(15, occurrence.plannedMinutes || 60),
    );

    await onUpdateOccurrence(
      occurrence,
      {
        date: rescheduleDate,
        startTime: rescheduleStartTime,
        endTime: nextEndTime,
      },
      occurrence.isRecurring ? scope : 'all',
    );
    notify.success(t('timetable.toast.updated'));
    onOpenChange(false);
  }

  async function handleDeleteConfirmed() {
    if (!occurrence) return;
    await onDelete(occurrence, occurrence.isRecurring ? scope : 'all');
    notify.success(t('timetable.toast.deleted'));
    onOpenChange(false);
  }

  const recurrenceSummary = getRecurrenceSummary();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="timetable-session-detail-dialog"
        className="max-h-[90vh] max-w-md overflow-y-auto border-border-strong bg-surface bg-white/98 text-foreground shadow-raised dark:border-slate-700 dark:bg-[#111A2D]"
      >
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                visual.iconBadgeClass,
              )}
            >
              <OnboardingIcon iconKey={visual.iconKey} className="size-5" />
            </span>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle
                  className="text-lg font-bold text-foreground"
                  data-testid="detail-subject-name"
                >
                  {occurrence.subjectName}
                </DialogTitle>
                <Badge
                  data-testid="detail-status-badge"
                  variant={
                    occurrence.status === 'completed'
                      ? 'success'
                      : occurrence.status === 'skipped'
                        ? 'warning'
                        : 'outline'
                  }
                >
                  {t(`timetable.status.${occurrence.status}`)}
                </Badge>
              </div>
              <DialogDescription className="text-xs font-medium text-foreground-soft">
                {occurrence.title && occurrence.title !== occurrence.subjectName
                  ? occurrence.title
                  : t('timetable.detail.dialogTitle')}
                {occurrence.topicTitle ? ` · ${occurrence.topicTitle}` : ''}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* 1. Essential Session Details: Subject, Date, Start & End Time, Duration, Status */}
          <div
            data-testid="detail-session-info-card"
            className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-muted/70 p-3.5 text-xs dark:bg-[#0B1222]/80"
          >
            <div className="flex flex-col gap-1">
              <span className="text-foreground-muted">
                {t('timetable.detail.subjectLabel')}
              </span>
              <span className="font-semibold text-foreground">
                {occurrence.subjectName}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-foreground-muted">
                {t('timetable.detail.statusLabel')}
              </span>
              <span className="font-semibold text-foreground">
                {t(`timetable.status.${occurrence.status}`)}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-foreground-muted">
                {t('timetable.detail.dateLabel')}
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-foreground numeric-tabular">
                <Calendar
                  aria-hidden="true"
                  className="size-3.5 text-primary"
                />
                {occurrence.date}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-foreground-muted">
                {t('timetable.detail.timeLabel')}
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-foreground numeric-tabular">
                <Clock aria-hidden="true" className="size-3.5 text-primary" />
                {occurrence.startTime} – {occurrence.endTime}
              </span>
            </div>

            <div className="col-span-2 flex items-center justify-between border-t border-border/70 pt-2.5">
              <span className="text-foreground-muted">
                {t('timetable.detail.duration')}
              </span>
              <span className="font-mono font-bold text-primary numeric-tabular">
                {durationText}
              </span>
            </div>

            {recurrenceSummary ? (
              <div className="col-span-2 flex items-center gap-1.5 border-t border-border/70 pt-2 text-primary font-medium">
                <Repeat aria-hidden="true" className="size-3.5" />
                <span>{recurrenceSummary}</span>
              </div>
            ) : null}
          </div>

          {/* Notes (if any) */}
          {occurrence.notes ? (
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-3 text-xs">
              <span className="font-semibold text-foreground-muted">
                {t('timetable.detail.notes')}
              </span>
              <p className="whitespace-pre-line text-foreground">
                {occurrence.notes}
              </p>
            </div>
          ) : null}

          {/* Conflict Warning if any exist on this day */}
          {conflicts.length > 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
              <AlertTriangle
                aria-hidden="true"
                className="size-4 shrink-0 text-warning"
              />
              <span>
                {conflicts.some((c) => c.severity === 'hard')
                  ? t('timetable.conflict.bannerTitleHard')
                  : t('timetable.conflict.bannerTitleSoft')}{' '}
                ({conflicts.length})
              </span>
            </div>
          ) : null}

          {/* 2. Primary Actions: Start Studying & Mark Completed */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Button
              type="button"
              size="sm"
              data-testid="detail-start-focus-button"
              leadingIcon={<Flame className="size-4" />}
              className="w-full rounded-xl font-semibold"
              onClick={() => {
                onOpenChange(false);
                const params = new URLSearchParams();
                params.set('subjectId', occurrence.subjectId);
                params.set('sessionId', occurrence.id);
                params.set('blockId', occurrence.id);
                if (occurrence.topicId) {
                  params.set('topicId', occurrence.topicId);
                }
                navigate(`${ROUTES.focus}?${params.toString()}`);
              }}
            >
              {t('timetable.detail.startStudying')}
            </Button>

            {occurrence.status !== 'completed' ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                data-testid="detail-mark-completed-button"
                leadingIcon={<CheckCircle2 className="size-4 text-success" />}
                className="w-full rounded-xl font-semibold"
                onClick={() => void handleStatusChange('completed')}
              >
                {t('timetable.detail.markCompleted')}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="detail-mark-planned-button"
                className="w-full rounded-xl font-semibold"
                onClick={() => void handleStatusChange('planned')}
              >
                {t('timetable.detail.markPlanned')}
              </Button>
            )}
          </div>

          {/* Recurring Scope Selector when rescheduling or deleting a repeating session */}
          {occurrence.isRecurring && (isRescheduling || confirmingDelete) ? (
            <div
              data-testid="detail-recurring-scope-selector"
              className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3"
            >
              <span className="text-xs font-semibold text-foreground">
                {t('timetable.scope.description')}
              </span>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {(['single', 'future', 'all'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    data-testid={`detail-scope-${option}`}
                    aria-pressed={scope === option}
                    onClick={() => setScope(option)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors',
                      scope === option
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-surface text-foreground hover:border-border-strong',
                    )}
                  >
                    {t(`timetable.scope.${option}`)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Inline Reschedule Form (opened when user clicks Reschedule) */}
          {isRescheduling ? (
            <form
              onSubmit={handleRescheduleSubmit}
              data-testid="detail-reschedule-form"
              className="space-y-3 rounded-xl border border-primary/30 bg-surface-muted/80 p-3.5 dark:bg-[#0B1222]"
            >
              <p className="text-xs font-bold text-foreground">
                {t('timetable.detail.rescheduleTitle')}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label
                    htmlFor="detail-reschedule-date"
                    className="text-xs font-semibold text-foreground"
                  >
                    {t('timetable.dialog.dateLabel')}
                  </Label>
                  <Input
                    id="detail-reschedule-date"
                    data-testid="detail-reschedule-date-input"
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="detail-reschedule-start"
                    className="text-xs font-semibold text-foreground"
                  >
                    {t('timetable.dialog.startTimeLabel')}
                  </Label>
                  <Input
                    id="detail-reschedule-start"
                    data-testid="detail-reschedule-start-input"
                    type="time"
                    step={900}
                    value={rescheduleStartTime}
                    onChange={(e) => setRescheduleStartTime(e.target.value)}
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setIsRescheduling(false)}
                >
                  {t('timetable.form.cancel')}
                </Button>
                <Button
                  type="submit"
                  size="xs"
                  data-testid="detail-reschedule-save-button"
                  className="rounded-lg px-3 font-semibold"
                >
                  {t('timetable.detail.rescheduleSave')}
                </Button>
              </div>
            </form>
          ) : null}

          {/* Delete Confirmation Prompt */}
          {confirmingDelete ? (
            <div
              role="alert"
              data-testid="detail-delete-confirm-banner"
              className="flex flex-col gap-2.5 rounded-xl border border-danger/50 bg-danger/10 p-3.5 text-xs"
            >
              <p className="font-semibold text-foreground">
                {occurrence.isRecurring && scope === 'all'
                  ? t('timetable.scope.confirmDeleteSeries')
                  : t('timetable.detail.deleteConfirmPrompt')}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="xs"
                  data-testid="detail-confirm-delete-button"
                  onClick={() => void handleDeleteConfirmed()}
                >
                  {t('timetable.detail.confirmDelete')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setConfirmingDelete(false)}
                >
                  {t('timetable.form.cancel')}
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        {/* 3. Secondary Actions: Edit Session, Reschedule, Delete Session */}
        <DialogFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="detail-edit-button"
              leadingIcon={<Pencil className="size-3.5" />}
              onClick={() => {
                onOpenChange(false);
                onEdit(occurrence);
              }}
            >
              {t('timetable.detail.editSession')}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="detail-reschedule-button"
              leadingIcon={<Calendar className="size-3.5" />}
              onClick={() => {
                setConfirmingDelete(false);
                setIsRescheduling((prev) => !prev);
              }}
            >
              {t('timetable.detail.reschedule')}
            </Button>
          </div>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            data-testid="detail-delete-button"
            leadingIcon={<Trash2 className="size-3.5" />}
            onClick={() => {
              setIsRescheduling(false);
              setConfirmingDelete(true);
            }}
          >
            {t('timetable.detail.deleteSession')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
