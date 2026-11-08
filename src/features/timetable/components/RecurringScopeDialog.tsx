import { useState } from 'react';
import { Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
} from '@/types/domain';

interface RecurringScopeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  occurrence: ExpandedTimetableOccurrence | null;
  onConfirmScope: (scope: RecurrenceModificationScope) => Promise<void>;
}

export function RecurringScopeDialog({
  open,
  onOpenChange,
  occurrence,
  onConfirmScope,
}: RecurringScopeDialogProps) {
  const { t } = useTranslation();
  const [selectedScope, setSelectedScope] =
    useState<RecurrenceModificationScope>('single');
  const [isApplying, setIsApplying] = useState(false);

  if (!occurrence) return null;

  async function handleConfirm() {
    setIsApplying(true);
    try {
      await onConfirmScope(selectedScope);
      onOpenChange(false);
    } finally {
      setIsApplying(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="recurring-scope-dialog" className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Repeat aria-hidden="true" className="size-4 text-primary" />
            {t('timetable.scope.title')}
          </DialogTitle>
          <DialogDescription>{t('timetable.scope.description')}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 py-2">
          {(['single', 'future', 'all'] as const).map((option) => (
            <button
              key={option}
              type="button"
              data-testid={`scope-dialog-option-${option}`}
              aria-pressed={selectedScope === option}
              onClick={() => setSelectedScope(option)}
              className={cn(
                'flex flex-col gap-0.5 rounded-xl border p-3 text-left transition-colors',
                selectedScope === option
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border bg-surface text-foreground-soft hover:border-border-strong hover:text-foreground',
              )}
            >
              <span className="text-xs font-bold text-foreground">
                {t(`timetable.scope.${option}`)}
              </span>
              <span className="text-[11px] text-foreground-soft">
                {t(`timetable.scope.${option}Hint`).replace(
                  '{date}',
                  occurrence.date,
                )}
              </span>
            </button>
          ))}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            {t('timetable.form.cancel')}
          </Button>
          <Button
            type="button"
            data-testid="scope-dialog-confirm"
            loading={isApplying}
            onClick={() => void handleConfirm()}
          >
            {t('timetable.form.saveUpdate')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
