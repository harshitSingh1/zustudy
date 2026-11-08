import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  FastForward,
  Flame,
  Lock,
  Pencil,
  Repeat,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock,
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
import { notify } from '@/components/ui/notify';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { detectSessionConflicts } from '@/services/timetable/conflictDetector';
import { focusSessionRepository } from '@/services/repositories';
import {
  addDaysToDateKey,
  calculateDurationMinutes,
  expandBlocksForDateRange,
  minutesToTime,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
  StudentOnboardingProfile,
  TimetableSessionActualSummary,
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
  onDuplicate: (occurrence: ExpandedTimetableOccurrence) => Promise<unknown>;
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
  onDuplicate,
  onDelete,
}: TimetableSessionDetailDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [scope, setScope] = useState<RecurrenceModificationScope>('single');
  const [moveTargetDate, setMoveTargetDate] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [focusSummary, setFocusSummary] =
    useState<TimetableSessionActualSummary | null>(null);

  useEffect(() => {
    if (occurrence) {
      setScope('single');
      setMoveTargetDate(occurrence.date);
      setConfirmingDelete(false);
      void focusSessionRepository
        .getTimetableSessionActualSummary(
          occurrence.id,
          occurrence.plannedMinutes,
        )
        .then(setFocusSummary);
    } else {
      setFocusSummary(null);
    }
  }, [occurrence]);

  if (!occurrence) {
    return null;
  }

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === occurrence.colorKey) ??
    SUBJECT_COLORS[0];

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

  async function handleNudgeTime(deltaStartMinutes: number, deltaEndMinutes: number) {
    if (!occurrence) return;
    const curStart = timeToMinutes(occurrence.startTime);
    const curEnd = timeToMinutes(occurrence.endTime);

    const nextStart = Math.max(0, Math.min(23 * 60 + 30, curStart + deltaStartMinutes));
    const nextEnd = Math.max(nextStart + 15, Math.min(23 * 60 + 59, curEnd + deltaEndMinutes));
    const nextStartTime = minutesToTime(nextStart);
    const nextEndTime = minutesToTime(nextEnd);
    const nextDuration = Math.max(15, calculateDurationMinutes(nextStartTime, nextEndTime));

    await onUpdateOccurrence(
      occurrence,
      {
        startTime: nextStartTime,
        endTime: nextEndTime,
        plannedMinutes: nextDuration,
      },
      occurrence.isRecurring ? scope : 'all',
    );
    notify.success(t('timetable.toast.updated'));
    onOpenChange(false);
  }

  async function handleMoveToDate(targetDateKey: string) {
    if (!occurrence || !targetDateKey) return;
    await onUpdateOccurrence(
      occurrence,
      { date: targetDateKey },
      occurrence.isRecurring ? scope : 'all',
    );
    notify.success(t('timetable.toast.updated'));
    onOpenChange(false);
  }

  async function handleDuplicate() {
    if (!occurrence) return;
    await onDuplicate(occurrence);
    notify.success(t('timetable.toast.duplicated'));
    onOpenChange(false);
  }

  async function handleDeleteConfirmed() {
    if (!occurrence) return;
    await onDelete(occurrence, occurrence.isRecurring ? scope : 'all');
    notify.success(t('timetable.toast.deleted'));
    onOpenChange(false);
  }

  async function handleToggleLock() {
    if (!occurrence) return;
    await onUpdateOccurrence(
      occurrence,
      { isLocked: !occurrence.isLocked },
      occurrence.isRecurring ? scope : 'all',
    );
    notify.success(t('timetable.toast.updated'));
    onOpenChange(false);
  }

  const recurrenceSummary = getRecurrenceSummary();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="timetable-session-detail-dialog"
        className="max-h-[90vh] max-w-xl overflow-y-auto"
      >
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                colorMeta.badgeClass,
              )}
            >
              <OnboardingIcon iconKey={occurrence.iconKey} className="size-5" />
            </span>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-lg">
                  {occurrence.title || occurrence.subjectName}
                </DialogTitle>
                <Badge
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
                {occurrence.generationSource &&
                occurrence.generationSource !== 'manual' ? (
                  <Badge
                    variant="primary"
                    data-testid="detail-generation-source-badge"
                  >
                    <Sparkles className="mr-1 size-3" />
                    {t(
                      `planner.source.${occurrence.generationSource}` as Parameters<
                        typeof t
                      >[0],
                    )}
                  </Badge>
                ) : null}
                {occurrence.isLocked ? (
                  <Badge variant="outline" data-testid="detail-locked-badge">
                    <Lock className="mr-1 size-3 text-warning" />
                    {t('planner.preview.lockedBadge')}
                  </Badge>
                ) : null}
              </div>
              <DialogDescription>
                {occurrence.subjectName}
                {occurrence.topicTitle ? ` · ${occurrence.topicTitle}` : ''}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Date, Time, Duration & Recurrence Info */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-xs">
            <div className="flex flex-col gap-1">
              <span className="text-foreground-subtle">
                {t('timetable.detail.scheduledTime')}
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-foreground numeric-tabular">
                <Calendar aria-hidden="true" className="size-3.5 text-primary" />
                {occurrence.date} · {occurrence.startTime} – {occurrence.endTime}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-foreground-subtle">
                {t('timetable.detail.duration')}
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-foreground numeric-tabular">
                <Clock aria-hidden="true" className="size-3.5 text-secondary" />
                {durationText}
                {occurrence.breakMinutes
                  ? ` (${t('timetable.detail.breakAfter').replace('{min}', String(occurrence.breakMinutes))})`
                  : ''}
              </span>
            </div>

            {recurrenceSummary ? (
              <div className="col-span-2 flex items-center gap-1.5 border-t border-border pt-2 text-primary font-medium">
                <Repeat aria-hidden="true" className="size-3.5" />
                <span>{recurrenceSummary}</span>
              </div>
            ) : null}

            {focusSummary && focusSummary.sessionsCount > 0 ? (
              <div
                data-testid="detail-recorded-focus-summary"
                className="col-span-2 grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-xs"
              >
                <div className="flex flex-col">
                  <span className="text-foreground-subtle">
                    {t('focus.timetable.actualRecorded')}
                  </span>
                  <span className="font-mono font-bold text-primary numeric-tabular">
                    {focusSummary.recordedFocusMinutes}m
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-foreground-subtle">
                    {t('focus.timetable.remainingDuration')}
                  </span>
                  <span className="font-mono font-bold text-foreground numeric-tabular">
                    {focusSummary.remainingMinutes}m
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-foreground-subtle">
                    {t('focus.nav.timer')}
                  </span>
                  <span className="font-semibold text-foreground numeric-tabular">
                    {t('focus.timetable.sessionsLinked').replace(
                      '{count}',
                      String(focusSummary.sessionsCount),
                    )}
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Planner Explanation Callout */}
          {occurrence.explanation ? (
            <div
              data-testid="detail-planner-explanation"
              className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs text-foreground"
            >
              <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{occurrence.explanation}</span>
            </div>
          ) : null}

          {/* Notes */}
          {occurrence.notes ? (
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-3 text-xs">
              <span className="font-semibold text-foreground-subtle">
                {t('timetable.detail.notes')}
              </span>
              <p className="text-foreground whitespace-pre-line">{occurrence.notes}</p>
            </div>
          ) : null}

          {/* Conflict Warnings if any exist on this day */}
          {conflicts.length > 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
              <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-warning" />
              <span>
                {conflicts.some((c) => c.severity === 'hard')
                  ? t('timetable.conflict.bannerTitleHard')
                  : t('timetable.conflict.bannerTitleSoft')}{' '}
                ({conflicts.length})
              </span>
            </div>
          ) : null}

          {/* Status Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {occurrence.status !== 'completed' ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                data-testid="detail-mark-completed-button"
                leadingIcon={<CheckCircle2 className="size-4 text-success" />}
                onClick={() => void handleStatusChange('completed')}
              >
                {t('timetable.detail.markCompleted')}
              </Button>
            ) : null}

            {occurrence.status !== 'skipped' ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="detail-mark-skipped-button"
                leadingIcon={<FastForward className="size-4 text-warning" />}
                onClick={() => void handleStatusChange('skipped')}
              >
                {t('timetable.detail.markSkipped')}
              </Button>
            ) : null}

            {occurrence.status !== 'planned' ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="detail-mark-planned-button"
                leadingIcon={<RotateCcw className="size-4" />}
                onClick={() => void handleStatusChange('planned')}
              >
                {t('timetable.detail.markPlanned')}
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="detail-toggle-lock-button"
              leadingIcon={
                occurrence.isLocked ? (
                  <Unlock className="size-4 text-warning" />
                ) : (
                  <Lock className="size-4" />
                )
              }
              onClick={() => void handleToggleLock()}
            >
              {occurrence.isLocked
                ? t('planner.preview.unlockAction')
                : t('planner.preview.lockAction')}
            </Button>

            <Button
              type="button"
              size="sm"
              data-testid="detail-start-focus-button"
              leadingIcon={<Flame className="size-4" />}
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
              {t('timetable.detail.startFocus')}
            </Button>
          </div>

          {/* Recurring Scope Selector for Quick Adjustments & Delete */}
          {occurrence.isRecurring ? (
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
                        ? 'border-primary bg-primary text-background'
                        : 'border-border bg-surface text-foreground hover:border-border-strong',
                    )}
                  >
                    {t(`timetable.scope.${option}`)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Accessible Keyboard / Button Time & Date Adjustments (Part D.10) */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/50 p-3">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('timetable.detail.quickAdjustTitle')}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="detail-nudge-earlier"
                onClick={() => void handleNudgeTime(-15, -15)}
              >
                {t('timetable.detail.nudgeEarlier')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="detail-nudge-later"
                onClick={() => void handleNudgeTime(15, 15)}
              >
                {t('timetable.detail.nudgeLater')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="detail-shorten-15"
                onClick={() => void handleNudgeTime(0, -15)}
              >
                {t('timetable.detail.shorten15')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="detail-extend-15"
                onClick={() => void handleNudgeTime(0, 15)}
              >
                {t('timetable.detail.extend15')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="detail-move-prev-day"
                onClick={() =>
                  void handleMoveToDate(addDaysToDateKey(occurrence.date, -1))
                }
              >
                {t('timetable.detail.movePrevDay')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="detail-move-next-day"
                onClick={() =>
                  void handleMoveToDate(addDaysToDateKey(occurrence.date, 1))
                }
              >
                {t('timetable.detail.moveNextDay')}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label
                htmlFor="detail-move-date-input"
                className="text-xs text-foreground-soft"
              >
                {t('timetable.detail.moveToDateLabel')}:
              </label>
              <Input
                id="detail-move-date-input"
                data-testid="detail-move-date-input"
                type="date"
                value={moveTargetDate}
                onChange={(e) => setMoveTargetDate(e.target.value)}
                className="h-8 w-40 text-xs"
              />
              <Button
                type="button"
                variant="secondary"
                size="xs"
                data-testid="detail-move-date-apply"
                onClick={() => void handleMoveToDate(moveTargetDate)}
              >
                {t('timetable.detail.moveApply')}
              </Button>
            </div>
          </div>

          {/* Series Deletion Confirmation Prompt */}
          {confirmingDelete ? (
            <div
              role="alert"
              data-testid="detail-delete-confirm-banner"
              className="flex flex-col gap-2.5 rounded-xl border border-danger/50 bg-danger/10 p-3.5 text-xs"
            >
              <p className="font-semibold text-foreground">
                {occurrence.isRecurring && scope === 'all'
                  ? t('timetable.scope.confirmDeleteSeries')
                  : t('timetable.scope.deleteTitle')}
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

        <DialogFooter className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              data-testid="detail-delete-button"
              leadingIcon={<Trash2 className="size-4" />}
              onClick={() => {
                if (occurrence.isRecurring && scope === 'all') {
                  setConfirmingDelete(true);
                } else {
                  void handleDeleteConfirmed();
                }
              }}
            >
              {t('timetable.detail.delete')}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="detail-duplicate-button"
              leadingIcon={<Copy className="size-4" />}
              onClick={() => void handleDuplicate()}
            >
              {t('timetable.detail.duplicate')}
            </Button>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-testid="detail-edit-button"
            leadingIcon={<Pencil className="size-4" />}
            onClick={() => {
              onOpenChange(false);
              onEdit(occurrence);
            }}
          >
            {t('timetable.detail.edit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
