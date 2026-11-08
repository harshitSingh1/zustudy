import { CheckCircle2, Clock, History } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import type { GoalEvaluatedItem, GoalHistoryEntry } from '@/types/domain';

interface GoalHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  evaluatedGoal: GoalEvaluatedItem | null;
}

function formatGoalValueWithUnit(
  value: number,
  unit: 'minutes' | 'sessions' | 'topics',
): string {
  if (unit === 'minutes') return `${value}m`;
  if (unit === 'sessions') return `${value} sessions`;
  return `${value} topics`;
}

export function GoalHistoryDialog({
  open,
  onOpenChange,
  evaluatedGoal,
}: GoalHistoryDialogProps) {
  const { t } = useTranslation();

  if (!evaluatedGoal) return null;
  const { goal, unit, recentPerformance } = evaluatedGoal;

  const renderHistoryEntryText = (entry: GoalHistoryEntry) => {
    const formattedTarget = formatGoalValueWithUnit(entry.newTargetValue, unit);
    const formattedPrev =
      entry.previousTargetValue !== undefined
        ? formatGoalValueWithUnit(entry.previousTargetValue, unit)
        : '';

    switch (entry.action) {
      case 'created':
        return t('consistency.goals.history.action.created').replace(
          '{target}',
          formattedTarget,
        );
      case 'updated':
        return t('consistency.goals.history.action.updated')
          .replace('{prev}', formattedPrev || formattedTarget)
          .replace('{target}', formattedTarget);
      case 'paused':
        return t('consistency.goals.history.action.paused');
      case 'resumed':
        return t('consistency.goals.history.action.resumed');
      case 'archived':
        return t('consistency.goals.history.action.archived');
      case 'completed':
        return t('consistency.goals.history.action.completed');
      default:
        return entry.action;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-5 text-primary" aria-hidden="true" />
            <span>{goal.title}</span>
          </DialogTitle>
          <DialogDescription>
            {t('consistency.goals.history.subtitle')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {t('consistency.goals.history.recentPerformanceTitle')}
            </h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {recentPerformance.map((point) => (
                <div
                  key={point.periodKey}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-3',
                    point.met
                      ? 'border-success/35 bg-success/10'
                      : 'border-border bg-surface/60',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-foreground">
                      {point.label}
                    </span>
                    {point.met && (
                      <CheckCircle2
                        className="size-3.5 text-success"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-foreground-soft">
                    {formatGoalValueWithUnit(point.actualValue, unit)} /{' '}
                    {formatGoalValueWithUnit(point.targetValue, unit)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {t('consistency.goals.history.versionLogTitle')}
            </h3>
            <ul className="space-y-2.5">
              {[...goal.history].reverse().map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-col gap-1 rounded-xl border border-border bg-surface/60 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {renderHistoryEntryText(entry)}
                    </span>
                    <Badge variant="default">
                      <Clock className="mr-1 size-3" aria-hidden="true" />
                      {new Date(entry.timestamp).toLocaleDateString()}
                    </Badge>
                  </div>
                  {entry.note && (
                    <p className="text-xs text-foreground-soft">{entry.note}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
