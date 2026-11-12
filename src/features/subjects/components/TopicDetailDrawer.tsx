import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flame,
  Gamepad2,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/components/ui/notify';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { TopicRecord, TopicStatus } from '@/types/domain';

interface TopicDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  topic: TopicRecord | null;
  subjectName: string;
  onStudyTopic: (topic: TopicRecord) => void;
  onPracticeTopic: (topic: TopicRecord) => void;
  onEditTopicDetails: (topic: TopicRecord) => void;
  onDeleteTopic: (topicId: string) => void;
}

const STATUS_OPTIONS: TopicStatus[] = [
  'not_started',
  'in_progress',
  'completed',
  'needs_revision',
];

export function TopicDetailDrawer({
  open,
  onOpenChange,
  topic,
  subjectName,
  onStudyTopic,
  onPracticeTopic,
  onEditTopicDetails,
  onDeleteTopic,
}: TopicDetailDrawerProps) {
  const { t } = useTranslation();
  const updateTopicStatus = useSubjectStore((s) => s.updateTopicStatus);
  const saveTopic = useSubjectStore((s) => s.saveTopic);

  const [notesDraft, setNotesDraft] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  useEffect(() => {
    if (topic) {
      setNotesDraft(topic.notes ?? '');
    }
  }, [topic]);

  if (!topic) return null;

  async function handleStatusSelect(nextStatus: TopicStatus) {
    if (!topic) return;
    try {
      await updateTopicStatus(topic.id, nextStatus);
      notify.success(t('subjects.topics.statusUpdatedToast'));
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  async function handleSaveNotes() {
    if (!topic) return;
    setIsSavingNotes(true);
    try {
      await saveTopic({
        id: topic.id,
        subjectId: topic.subjectId,
        name: topic.name,
        description: topic.description,
        notes: notesDraft.trim() || undefined,
        status: topic.status,
        priority: topic.priority,
        difficulty: topic.difficulty,
        estimatedMinutes: topic.estimatedMinutes,
        targetCompletionDate: topic.targetCompletionDate,
      });
      notify.success(t('subjects.topics.drawer.notesSavedToast'));
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsSavingNotes(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="topic-detail-drawer"
        className="max-h-[90dvh] max-w-lg overflow-y-auto"
      >
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-soft">
            <span>{subjectName}</span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1 numeric-tabular">
              <Clock aria-hidden="true" className="size-3.5" />
              {t('subjects.topics.estimatedMinutes').replace(
                '{min}',
                String(topic.estimatedMinutes),
              )}
            </span>
          </div>
          <DialogTitle className="text-xl font-extrabold text-foreground">
            {topic.name}
          </DialogTitle>
          {topic.description ? (
            <DialogDescription>{topic.description}</DialogDescription>
          ) : (
            <DialogDescription className="sr-only">
              {subjectName} — {topic.name}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="flex flex-col gap-5 pt-1">
          {/* Primary Topic Learning Actions */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Button
              type="button"
              size="sm"
              data-testid="drawer-study-topic-button"
              leadingIcon={<Flame className="size-4" />}
              onClick={() => {
                onOpenChange(false);
                onStudyTopic(topic);
              }}
            >
              {t('subjects.topics.drawer.studyTopic')}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="drawer-practice-topic-button"
              leadingIcon={<Gamepad2 className="size-4 text-primary" />}
              onClick={() => {
                onOpenChange(false);
                onPracticeTopic(topic);
              }}
            >
              {t('subjects.topics.drawer.practiceTopic')}
            </Button>
          </div>

          {/* Topic Status Selector */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-foreground-soft">
              {t('subjects.topics.drawer.statusHeading')}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((statusOption) => {
                const isSelected = topic.status === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    aria-pressed={isSelected}
                    data-testid={`drawer-topic-status-${statusOption}`}
                    onClick={() => void handleStatusSelect(statusOption)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                      isSelected
                        ? statusOption === 'completed'
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : statusOption === 'needs_revision'
                            ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : statusOption === 'in_progress'
                              ? 'border-primary bg-primary/15 text-primary'
                              : 'border-foreground/40 bg-surface-elevated text-foreground'
                        : 'border-border bg-surface text-foreground-soft hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    {statusOption === 'completed' ? (
                      <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
                    ) : statusOption === 'needs_revision' ? (
                      <RotateCcw aria-hidden="true" className="size-3.5 shrink-0" />
                    ) : statusOption === 'in_progress' ? (
                      <Sparkles aria-hidden="true" className="size-3.5 shrink-0" />
                    ) : null}
                    <span className="truncate">
                      {t(`subjects.topics.status.${statusOption}`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Notes */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="topic-drawer-notes"
                className="text-xs font-semibold text-foreground-soft"
              >
                {t('subjects.topics.drawer.notesHeading')}
              </label>
              {topic.priority === 'high' ? (
                <Badge variant="outline" className="text-[11px]">
                  {t('subjects.filter.priority.high')}
                </Badge>
              ) : null}
            </div>
            <Textarea
              id="topic-drawer-notes"
              data-testid="drawer-topic-notes-input"
              rows={3}
              maxLength={500}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder={t('subjects.topics.drawer.notesPlaceholder')}
            />
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  leadingIcon={<Pencil className="size-3.5" />}
                  onClick={() => {
                    onOpenChange(false);
                    onEditTopicDetails(topic);
                  }}
                >
                  {t('subjects.topics.drawer.editDetails')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  leadingIcon={<Trash2 className="size-3.5 text-danger" />}
                  onClick={() => {
                    onOpenChange(false);
                    onDeleteTopic(topic.id);
                  }}
                >
                  {t('subjects.topics.drawer.deleteTopic')}
                </Button>
              </div>

              <Button
                type="button"
                size="xs"
                data-testid="drawer-save-topic-notes-button"
                loading={isSavingNotes}
                onClick={() => void handleSaveNotes()}
              >
                {t('subjects.topics.drawer.saveNotes')}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
