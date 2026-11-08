import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/notify';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/hooks/useTranslation';
import { topicFormSchema } from '@/lib/validation/subjects';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  SubjectDifficulty,
  SubjectPriority,
  TopicRecord,
  TopicStatus,
} from '@/types/domain';

interface TopicFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjectId: string;
  editingTopic?: TopicRecord | null;
  onSuccess?: (saved: TopicRecord) => void;
}

export function TopicFormDialog({
  open,
  onOpenChange,
  subjectId,
  editingTopic,
  onSuccess,
}: TopicFormDialogProps) {
  const { t } = useTranslation();
  const saveTopic = useSubjectStore((s) => s.saveTopic);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<TopicStatus>('not_started');
  const [priority, setPriority] = useState<SubjectPriority>('medium');
  const [difficulty, setDifficulty] = useState<SubjectDifficulty>('medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);
  const [targetCompletionDate, setTargetCompletionDate] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);
    if (editingTopic) {
      setName(editingTopic.name);
      setDescription(editingTopic.description ?? '');
      setNotes(editingTopic.notes ?? '');
      setStatus(editingTopic.status);
      setPriority(editingTopic.priority);
      setDifficulty(editingTopic.difficulty);
      setEstimatedMinutes(editingTopic.estimatedMinutes);
      setTargetCompletionDate(editingTopic.targetCompletionDate ?? '');
    } else {
      setName('');
      setDescription('');
      setNotes('');
      setStatus('not_started');
      setPriority('medium');
      setDifficulty('medium');
      setEstimatedMinutes(45);
      setTargetCompletionDate('');
    }
  }, [open, editingTopic]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = topicFormSchema.safeParse({
      name: name.trim(),
      description: description.trim() || undefined,
      notes: notes.trim() || undefined,
      status,
      priority,
      difficulty,
      estimatedMinutes: Number(estimatedMinutes),
      targetCompletionDate: targetCompletionDate.trim() || undefined,
    });

    if (!parsed.success) {
      setErrorMessage(t('errors.validation'));
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await saveTopic({
        id: editingTopic?.id,
        subjectId,
        ...parsed.data,
      });
      notify.success(
        editingTopic
          ? t('subjects.topics.updatedToast')
          : t('subjects.topics.createdToast'),
      );
      onOpenChange(false);
      onSuccess?.(saved);
    } catch {
      setErrorMessage(t('errors.storage'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="topic-form-dialog"
        className="max-h-[90dvh] max-w-lg overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            {editingTopic
              ? t('subjects.topicForm.editTitle')
              : t('subjects.topicForm.addTitle')}
          </DialogTitle>
          <DialogDescription>{t('subjects.topicForm.subtitle')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          {errorMessage ? (
            <FormMessage>{errorMessage}</FormMessage>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="topic-form-name">
              {t('subjects.topicForm.nameLabel')} *
            </Label>
            <Input
              id="topic-form-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('subjects.topicForm.namePlaceholder')}
              required
              maxLength={100}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="topic-form-description">
              {t('subjects.topicForm.descriptionLabel')}
            </Label>
            <Textarea
              id="topic-form-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('subjects.topicForm.descriptionPlaceholder')}
              rows={2}
              maxLength={240}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="topic-form-notes">
              {t('subjects.topicForm.notesLabel')}
            </Label>
            <Textarea
              id="topic-form-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('subjects.topicForm.notesPlaceholder')}
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="topic-form-status">
                {t('subjects.topicForm.statusLabel')}
              </Label>
              <select
                id="topic-form-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TopicStatus)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="not_started">
                  {t('subjects.topics.status.not_started')}
                </option>
                <option value="in_progress">
                  {t('subjects.topics.status.in_progress')}
                </option>
                <option value="completed">
                  {t('subjects.topics.status.completed')}
                </option>
                <option value="needs_revision">
                  {t('subjects.topics.status.needs_revision')}
                </option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="topic-form-priority">
                {t('subjects.topicForm.priorityLabel')}
              </Label>
              <select
                id="topic-form-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as SubjectPriority)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="high">{t('subjects.filter.priority.high')}</option>
                <option value="medium">{t('subjects.filter.priority.medium')}</option>
                <option value="low">{t('subjects.filter.priority.low')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="topic-form-difficulty">
                {t('subjects.topicForm.difficultyLabel')}
              </Label>
              <select
                id="topic-form-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as SubjectDifficulty)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="easy">{t('subjects.difficulty.easy')}</option>
                <option value="medium">{t('subjects.difficulty.medium')}</option>
                <option value="hard">{t('subjects.difficulty.hard')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="topic-form-estimated">
                {t('subjects.topicForm.estimatedMinutesLabel')}
              </Label>
              <Input
                id="topic-form-estimated"
                type="number"
                min={5}
                max={600}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 0)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="topic-form-target-date">
                {t('subjects.topicForm.targetDateLabel')}
              </Label>
              <Input
                id="topic-form-target-date"
                type="date"
                value={targetCompletionDate}
                onChange={(e) => setTargetCompletionDate(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              {t('subjects.topicForm.cancel')}
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editingTopic
                ? t('subjects.topicForm.saveUpdate')
                : t('subjects.topicForm.saveCreate')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
