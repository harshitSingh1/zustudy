import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  LayoutDashboard,
  Pause,
  RefreshCw,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { formatTimerClock } from '@/services/focus/timerEngine';
import type {
  ActiveFocusTimerRecord,
  ComputedTimerSnapshot,
} from '@/types/domain';

export type PostCompletionAction =
  | 'finish'
  | 'same_subject'
  | 'another_subject'
  | 'dashboard'
  | 'timetable';

interface FocusCompletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTimer: ActiveFocusTimerRecord | null;
  snapshot: ComputedTimerSnapshot | null;
  onConfirmSave: (options: {
    notes: string;
    markTimetableCompleted: boolean;
    nextAction: PostCompletionAction;
  }) => Promise<void>;
}

export function FocusCompletionDialog({
  open,
  onOpenChange,
  activeTimer,
  snapshot,
  onConfirmSave,
}: FocusCompletionDialogProps) {
  const { t } = useTranslation();

  const [notes, setNotes] = useState('');
  const [markTimetableCompleted, setMarkTimetableCompleted] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (activeTimer && open) {
      setNotes(activeTimer.notes ?? '');
      const plannedMs = (activeTimer.plannedMinutes || 0) * 60_000;
      const focusedMs = snapshot?.focusedMs ?? activeTimer.accumulatedFocusMs;
      setMarkTimetableCompleted(
        plannedMs > 0 ? focusedMs >= plannedMs * 0.75 : true,
      );
    }
  }, [activeTimer, snapshot?.focusedMs, open]);

  if (!activeTimer || !snapshot) {
    return null;
  }

  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === activeTimer.subjectColorKey) ??
    SUBJECT_COLORS[0];

  const actualMinutes = Math.max(
    1,
    Math.round(snapshot.focusedMs / 60_000) ||
      (snapshot.focusedMs > 0 ? 1 : 0),
  );
  const plannedMinutes = activeTimer.plannedMinutes || 0;
  const diffMinutes = actualMinutes - plannedMinutes;
  const breakMinutes = Math.round(snapshot.totalBreakMs / 60_000);

  const startedTime = new Date(activeTimer.startedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endedTime = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const reachedPlan =
    plannedMinutes > 0 && actualMinutes >= plannedMinutes;

  function renderDifferenceText(): string {
    if (plannedMinutes <= 0) {
      return '—';
    }
    if (diffMinutes === 0) {
      return t('focus.completion.diffExact');
    }
    if (diffMinutes > 0) {
      return t('focus.completion.diffOver').replace(
        '{min}',
        String(diffMinutes),
      );
    }
    return t('focus.completion.diffUnder').replace(
      '{min}',
      String(Math.abs(diffMinutes)),
    );
  }

  async function handleAction(nextAction: PostCompletionAction) {
    setSubmitting(true);
    try {
      await onConfirmSave({
        notes,
        markTimetableCompleted,
        nextAction,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="focus-completion-dialog"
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
              <OnboardingIcon
                iconKey={activeTimer.subjectIconKey}
                className="size-5"
              />
            </span>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-lg">
                  {t('focus.completion.title')}
                </DialogTitle>
                <Badge variant="success">
                  {activeTimer.subjectName}
                  {activeTimer.topicTitle ? ` · ${activeTimer.topicTitle}` : ''}
                </Badge>
              </div>
              <DialogDescription>
                {reachedPlan
                  ? t('focus.completion.feedbackComplete')
                  : t('focus.completion.feedbackPartial')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Primary Summary Metrics */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-xs sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <span className="text-foreground-subtle">
                {t('focus.completion.actualFocused')}
              </span>
              <span
                data-testid="completion-actual-focused"
                className="flex items-center gap-1.5 font-mono text-base font-extrabold text-primary numeric-tabular"
              >
                <Flame className="size-4" />
                {formatTimerClock(snapshot.focusedMs)} ({actualMinutes}m)
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-foreground-subtle">
                {t('focus.completion.plannedDuration')}
              </span>
              <span
                data-testid="completion-planned-duration"
                className="flex items-center gap-1.5 font-mono text-base font-bold text-foreground numeric-tabular"
              >
                <Clock className="size-4 text-secondary" />
                {plannedMinutes > 0 ? `${plannedMinutes}m` : '—'}
              </span>
            </div>

            <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
              <span className="text-foreground-subtle">
                {t('focus.completion.difference')}
              </span>
              <span
                data-testid="completion-difference"
                className="font-semibold text-foreground numeric-tabular"
              >
                {renderDifferenceText()}
              </span>
            </div>

            <div className="flex flex-col gap-1 border-t border-border pt-2.5">
              <span className="text-foreground-subtle">
                {t('focus.completion.pauseCount')}
              </span>
              <span className="flex items-center gap-1 font-semibold text-foreground numeric-tabular">
                <Pause className="size-3.5 text-warning" />
                {activeTimer.pauseCount}
              </span>
            </div>

            <div className="flex flex-col gap-1 border-t border-border pt-2.5">
              <span className="text-foreground-subtle">
                {t('focus.completion.breakDuration')}
              </span>
              <span className="flex items-center gap-1 font-semibold text-foreground numeric-tabular">
                <Coffee className="size-3.5 text-accent-mint" />
                {breakMinutes}m
              </span>
            </div>

            <div className="col-span-2 flex flex-col gap-1 border-t border-border pt-2.5 sm:col-span-1">
              <span className="text-foreground-subtle">
                {t('focus.completion.timeWindow')}
              </span>
              <span className="font-semibold text-foreground numeric-tabular">
                {startedTime} – {endedTime}
              </span>
            </div>
          </div>

          {/* Linked Timetable Completion Toggle */}
          {activeTimer.timetableSessionId ? (
            <div
              data-testid="completion-timetable-status-box"
              className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-xs"
            >
              <Checkbox
                id="completion-mark-timetable-checkbox"
                data-testid="completion-mark-timetable-checkbox"
                checked={markTimetableCompleted}
                onCheckedChange={(checked) =>
                  setMarkTimetableCompleted(checked === true)
                }
              />
              <div className="flex flex-col gap-0.5">
                <label
                  htmlFor="completion-mark-timetable-checkbox"
                  className="cursor-pointer font-semibold text-foreground"
                >
                  {t('focus.completion.markTimetableCompleted')}
                </label>
                <span className="text-foreground-soft">
                  {t('focus.completion.keepTimetableInProgress')}
                </span>
              </div>
            </div>
          ) : null}

          {/* Personal Notes */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="completion-notes-textarea"
              className="text-xs font-semibold text-foreground"
            >
              {t('focus.completion.notesLabel')}
            </label>
            <Textarea
              id="completion-notes-textarea"
              data-testid="completion-notes-textarea"
              rows={3}
              placeholder={t('focus.dial.notesPlaceholder')}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="flex flex-col gap-2 pt-2 sm:flex-col">
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              size="sm"
              disabled={submitting}
              data-testid="completion-save-finish-button"
              leadingIcon={<CheckCircle2 className="size-4" />}
              onClick={() => void handleAction('finish')}
            >
              {t('focus.completion.saveAndFinish')}
            </Button>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={submitting}
              data-testid="completion-continue-same-subject-button"
              leadingIcon={<RefreshCw className="size-4" />}
              onClick={() => void handleAction('same_subject')}
            >
              {t('focus.completion.continueSameSubject').replace(
                '{subject}',
                activeTimer.subjectName,
              )}
            </Button>
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              disabled={submitting}
              data-testid="completion-start-another-subject-button"
              onClick={() => void handleAction('another_subject')}
            >
              {t('focus.completion.startAnotherSubject')}
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={submitting}
                data-testid="completion-return-dashboard-button"
                leadingIcon={<LayoutDashboard className="size-3.5" />}
                onClick={() => void handleAction('dashboard')}
              >
                {t('focus.completion.returnDashboard')}
              </Button>

              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={submitting}
                data-testid="completion-return-timetable-button"
                leadingIcon={<Calendar className="size-3.5" />}
                onClick={() => void handleAction('timetable')}
              >
                {t('focus.completion.returnTimetable')}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
