import {
  Clock,
  Flame,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import type { DailyStudyDigestRecord } from '@/types/notification';

interface DailyDigestModalProps {
  digest: DailyStudyDigestRecord | null;
  open: boolean;
  onClose: () => void;
}

export function DailyDigestModal({ digest, open, onClose }: DailyDigestModalProps) {
  const { t } = useTranslation();

  if (!open || !digest) return null;

  return (
    <div
      data-testid="daily-digest-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="digest-modal-title"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-surface p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95">
        <div className="flex items-start justify-between pb-4 border-b border-border">
          <div className="flex flex-col gap-1">
            <div className="inline-flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sparkles className="size-4" />
              </span>
              <Badge variant="outline" className="border-primary/30 text-primary">
                {digest.dateKey}
              </Badge>
            </div>
            <h2
              id="digest-modal-title"
              data-testid="daily-digest-title"
              className="font-heading text-xl font-extrabold text-foreground"
            >
              {t('digest.daily.title')}
            </h2>
            <p className="text-xs text-foreground-soft">
              {t(digest.motivationalMessageKey as Parameters<typeof t>[0])}
            </p>
          </div>

          <button
            type="button"
            data-testid="digest-modal-close-btn"
            aria-label={t('digest.close')}
            onClick={onClose}
            className="rounded-lg p-1.5 text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Highlight Stats Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
              <Clock className="size-3.5 text-primary" />
              <span>{t('digest.focusTime')}</span>
            </div>
            <span
              data-testid="digest-stat-focus-time"
              className="font-heading text-lg font-bold text-foreground numeric-tabular"
            >
              {digest.actualMinutes}m
            </span>
            <span className="text-[10px] text-foreground-subtle">
              {digest.focusMinutesTimer}m timer · {digest.focusMinutesManual}m manual
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
              <Target className="size-3.5 text-secondary" />
              <span>{t('digest.adherence')}</span>
            </div>
            <span
              data-testid="digest-stat-adherence"
              className="font-heading text-lg font-bold text-foreground numeric-tabular"
            >
              {digest.adherencePercentage}%
            </span>
            <span className="text-[10px] text-foreground-subtle">
              of {digest.plannedMinutes}m target
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
              <Sparkles className="size-3.5 text-emerald-500" />
              <span>{t('digest.quizAccuracy')}</span>
            </div>
            <span
              data-testid="digest-stat-accuracy"
              className="font-heading text-lg font-bold text-foreground numeric-tabular"
            >
              {digest.quizAccuracyPercentage}%
            </span>
            <span className="text-[10px] text-foreground-subtle">
              {digest.quizzesCompletedCount} quizzes completed
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-2xl border border-border bg-background/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-foreground-soft">
              <Flame className="size-3.5 text-amber-500" />
              <span>{t('digest.streakStatus')}</span>
            </div>
            <span
              data-testid="digest-stat-streak"
              className="font-heading text-lg font-bold text-foreground numeric-tabular"
            >
              {digest.currentStreakDays} Days
            </span>
            <span className="text-[10px] text-foreground-subtle">
              +{digest.xpEarned} XP today
            </span>
          </div>
        </div>

        {/* Subject Breakdown */}
        <div className="mt-6 flex flex-col gap-3">
          <h3 className="font-heading text-sm font-bold text-foreground">
            {t('digest.subjectBreakdown')}
          </h3>

          {digest.subjectBreakdown.length === 0 ? (
            <p className="text-xs text-foreground-subtle italic">
              {t('digest.noStudyToday')}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {digest.subjectBreakdown.map((item) => {
                const pct =
                  digest.actualMinutes > 0
                    ? Math.round((item.minutes / digest.actualMinutes) * 100)
                    : 0;

                return (
                  <div
                    key={item.subjectId}
                    data-testid={`digest-subject-${item.subjectId}`}
                    className="flex flex-col gap-1 rounded-xl border border-border bg-background/30 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-medium">
                      <span className="text-foreground">{item.subjectName}</span>
                      <span className="text-foreground-soft numeric-tabular">
                        {item.minutes}m ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-border overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Due Revision and Daily Goal Status */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-3">
            <span className="text-foreground-soft">Spaced Revision Due</span>
            <span
              data-testid="digest-revision-due"
              className="font-bold text-foreground"
            >
              {digest.dueRevisionCount} questions
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-3">
            <span className="text-foreground-soft">Daily Goal Achieved</span>
            <span
              data-testid="digest-goal-status"
              className={`font-bold ${
                digest.dailyGoalCompleted ? 'text-emerald-500' : 'text-amber-500'
              }`}
            >
              {digest.dailyGoalCompleted ? 'Completed' : 'In Progress'}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 flex items-center justify-end pt-4 border-t border-border">
          <Button
            type="button"
            size="sm"
            data-testid="digest-close-footer-btn"
            onClick={onClose}
          >
            {t('digest.close')}
          </Button>
        </div>
      </div>
    </div>
  );
}
