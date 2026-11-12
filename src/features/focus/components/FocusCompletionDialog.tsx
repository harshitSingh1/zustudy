import { useState } from 'react';
import { CheckCircle2, Flame, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  const [submitting, setSubmitting] = useState(false);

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
  const plannedMs = (activeTimer.plannedMinutes || 0) * 60_000;
  const markTimetableCompleted =
    plannedMs > 0 ? snapshot.focusedMs >= plannedMs * 0.75 : true;

  async function handleDone() {
    setSubmitting(true);
    try {
      await onConfirmSave({
        notes: activeTimer?.notes ?? '',
        markTimetableCompleted,
        nextAction: 'finish',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="focus-completion-dialog"
        className="max-w-sm overflow-hidden rounded-3xl border-2 border-emerald-400/50 bg-gradient-to-b from-white via-emerald-50/30 to-sky-50/30 p-6 text-center shadow-2xl dark:border-emerald-400/40 dark:from-[#111A2D] dark:via-[#122230] dark:to-[#151F36]"
      >
        <DialogHeader className="flex flex-col items-center gap-3 text-center sm:text-center">
          {/* Celebratory Animated Badge */}
          <div className="relative flex size-16 items-center justify-center rounded-2xl border-2 border-emerald-400/60 bg-emerald-500/15 shadow-[0_0_30px_rgba(16,185,129,0.25)]">
            <CheckCircle2 className="size-8 text-emerald-500 dark:text-emerald-400" />
            <Sparkles className="absolute -top-1.5 -right-1.5 size-4 text-sky-400" />
          </div>

          <DialogTitle className="font-heading text-xl font-black tracking-tight text-slate-900 dark:text-white">
            {t('focus.completion.sessionCompleted')}
          </DialogTitle>

          <DialogDescription className="sr-only">
            {t('focus.completion.subtitle')}
          </DialogDescription>
        </DialogHeader>

        {/* Compact Subject & Actual Duration Pill */}
        <div className="my-4 flex flex-col items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-slate-700/80 dark:bg-[#0D1527]/80">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-lg border',
                colorMeta.badgeClass,
              )}
            >
              <OnboardingIcon
                iconKey={activeTimer.subjectIconKey}
                className="size-3.5"
              />
            </span>
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
              {activeTimer.subjectName}
              {activeTimer.topicTitle ? ` · ${activeTimer.topicTitle}` : ''}
            </span>
          </div>

          <div
            data-testid="completion-actual-focused"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/10 px-3.5 py-1.5 font-mono text-lg font-black text-sky-600 numeric-tabular dark:bg-sky-500/20 dark:text-sky-300"
          >
            <Flame className="size-4 text-sky-500 dark:text-sky-400" />
            <span>
              {formatTimerClock(snapshot.focusedMs)} ({actualMinutes}m)
            </span>
          </div>
        </div>

        {/* Single Primary Action: Done */}
        <button
          type="button"
          disabled={submitting}
          data-testid="completion-save-finish-button"
          onClick={() => void handleDone()}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-900 bg-gradient-to-r from-emerald-500 to-teal-500 px-6 text-sm font-extrabold tracking-wide text-white shadow-[0_4px_0_0_#0f172a] transition-all hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50 dark:border-emerald-300/40"
        >
          <CheckCircle2 className="size-4" />
          <span>{t('focus.completion.done')}</span>
        </button>
      </DialogContent>
    </Dialog>
  );
}

