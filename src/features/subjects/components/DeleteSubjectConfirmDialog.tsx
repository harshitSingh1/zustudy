import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/components/ui/notify';
import { useTranslation } from '@/hooks/useTranslation';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { SubjectWithMetrics } from '@/types/domain';

interface DeleteSubjectConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjectWithMetrics: SubjectWithMetrics | null;
  onDeleted?: () => void;
}

export function DeleteSubjectConfirmDialog({
  open,
  onOpenChange,
  subjectWithMetrics,
  onDeleted,
}: DeleteSubjectConfirmDialogProps) {
  const { t } = useTranslation();
  const deleteSubject = useSubjectStore((s) => s.deleteSubject);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!subjectWithMetrics) {
    return null;
  }

  const { subject, topicProgress } = subjectWithMetrics;

  async function handleConfirmDelete() {
    setIsDeleting(true);
    try {
      await deleteSubject(subject.id);
      notify.success(t('subjects.delete.deletedToast'));
      onOpenChange(false);
      onDeleted?.();
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="delete-subject-confirm-dialog" className="max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-danger/15 text-danger">
            <AlertTriangle aria-hidden="true" className="size-5" />
          </div>
          <DialogTitle>
            {t('subjects.delete.title').replace('{name}', subject.name)}
          </DialogTitle>
          <DialogDescription>
            {t('subjects.delete.description').replace(
              '{topicCount}',
              String(topicProgress.totalTopics),
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('subjects.delete.cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            loading={isDeleting}
            onClick={() => void handleConfirmDelete()}
          >
            {t('subjects.delete.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
