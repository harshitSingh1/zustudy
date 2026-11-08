import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Flame,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { notify } from '@/components/ui/notify';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  SubjectPriority,
  TopicProgressSummary,
  TopicRecord,
  TopicStatus,
} from '@/types/domain';

interface TopicListSectionProps {
  subjectId: string;
  subjectName: string;
  topics: TopicRecord[];
  topicProgress: TopicProgressSummary;
  onAddTopic: () => void;
  onEditTopic: (topic: TopicRecord) => void;
}

export function TopicListSection({
  subjectId,
  subjectName,
  topics,
  topicProgress,
  onAddTopic,
  onEditTopic,
}: TopicListSectionProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const updateTopicStatus = useSubjectStore((s) => s.updateTopicStatus);
  const deleteTopic = useSubjectStore((s) => s.deleteTopic);
  const reorderTopics = useSubjectStore((s) => s.reorderTopics);

  const [statusFilter, setStatusFilter] = useState<TopicStatus | 'all'>('all');

  const filteredTopics =
    statusFilter === 'all'
      ? topics
      : topics.filter((topic) => topic.status === statusFilter);

  async function handleStatusChange(topicId: string, nextStatus: TopicStatus) {
    try {
      await updateTopicStatus(topicId, nextStatus);
      notify.success(t('subjects.topics.statusUpdatedToast'));
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  async function handleDeleteTopic(topicId: string) {
    try {
      await deleteTopic(topicId);
      notify.success(t('subjects.topics.deletedToast'));
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  async function handleMoveTopic(indexInFullList: number, direction: 'up' | 'down') {
    const targetIndex =
      direction === 'up' ? indexInFullList - 1 : indexInFullList + 1;
    if (targetIndex < 0 || targetIndex >= topics.length) {
      return;
    }

    const orderedIds = topics.map((tItem) => tItem.id);
    const [moved] = orderedIds.splice(indexInFullList, 1);
    orderedIds.splice(targetIndex, 0, moved);

    try {
      await reorderTopics(subjectId, orderedIds);
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  function getPriorityLabel(priority: SubjectPriority): string {
    switch (priority) {
      case 'high':
        return t('subjects.filter.priority.high');
      case 'low':
        return t('subjects.filter.priority.low');
      case 'medium':
      default:
        return t('subjects.filter.priority.medium');
    }
  }

  function getStatusBadgeVariant(status: TopicStatus) {
    switch (status) {
      case 'completed':
        return 'success' as const;
      case 'in_progress':
        return 'primary' as const;
      case 'needs_revision':
        return 'warning' as const;
      case 'not_started':
      default:
        return 'outline' as const;
    }
  }

  return (
    <section
      aria-label={t('subjects.topics.sectionTitle')}
      data-testid="topic-list-section"
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('subjects.topics.sectionTitle')}
        description={t('subjects.topics.sectionSubtitle')}
        action={
          <Button
            type="button"
            size="sm"
            leadingIcon={<Plus className="size-4" />}
            onClick={onAddTopic}
          >
            {t('subjects.topics.addTopic')}
          </Button>
        }
      />

      {/* Syllabus Progress Bar & Status Filter Tabs */}
      {topics.length > 0 ? (
        <Card>
          <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
            <ProgressBar
              label={t('subjects.workspace.metric.topicCompletion')}
              value={topicProgress.completionPercentage}
              max={100}
              size="md"
              tone={topicProgress.completionPercentage >= 100 ? 'success' : 'primary'}
              valueText={`${topicProgress.completedTopics} / ${topicProgress.totalTopics} (${topicProgress.completionPercentage}%)`}
            />

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  {
                    key: 'all',
                    label: t('subjects.topics.filterAll').replace(
                      '{count}',
                      String(topicProgress.totalTopics),
                    ),
                  },
                  {
                    key: 'not_started',
                    label: `${t('subjects.topics.status.not_started')} (${topicProgress.notStartedTopics})`,
                  },
                  {
                    key: 'in_progress',
                    label: `${t('subjects.topics.status.in_progress')} (${topicProgress.inProgressTopics})`,
                  },
                  {
                    key: 'completed',
                    label: `${t('subjects.topics.status.completed')} (${topicProgress.completedTopics})`,
                  },
                  {
                    key: 'needs_revision',
                    label: `${t('subjects.topics.status.needs_revision')} (${topicProgress.needsRevisionTopics})`,
                  },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(tab.key)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Topic List or Empty State */}
      {topics.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('subjects.topics.emptyTitle')}
          description={t('subjects.topics.emptyDescription').replace(
            '{subject}',
            subjectName,
          )}
          primaryAction={
            <Button
              type="button"
              size="sm"
              leadingIcon={<Plus className="size-4" />}
              onClick={onAddTopic}
            >
              {t('subjects.topics.addTopic')}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filteredTopics.map((topic) => {
            const fullIndex = topics.findIndex((tItem) => tItem.id === topic.id);
            const canMoveUp = fullIndex > 0;
            const canMoveDown = fullIndex >= 0 && fullIndex < topics.length - 1;

            return (
              <Card
                key={topic.id}
                data-testid={`topic-item-${topic.id}`}
                className={cn(
                  'transition-colors hover:border-border-strong',
                  topic.status === 'completed' && 'border-success/30 bg-success/5',
                )}
              >
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-xs font-bold text-foreground-soft numeric-tabular">
                        {fullIndex + 1}
                      </span>

                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3
                            className={cn(
                              'font-heading text-base font-bold text-foreground',
                              topic.status === 'completed' &&
                                'line-through decoration-foreground-subtle',
                            )}
                          >
                            {topic.name}
                          </h3>
                          <Badge variant={getStatusBadgeVariant(topic.status)}>
                            {t(`subjects.topics.status.${topic.status}`)}
                          </Badge>
                          <Badge variant="outline">
                            {getPriorityLabel(topic.priority)}
                          </Badge>
                        </div>

                        {topic.description ? (
                          <p className="text-xs text-foreground-soft">
                            {topic.description}
                          </p>
                        ) : null}

                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-foreground-subtle">
                          <span className="flex items-center gap-1 numeric-tabular">
                            <Clock aria-hidden="true" className="size-3.5" />
                            {t('subjects.topics.estimatedMinutes').replace(
                              '{min}',
                              String(topic.estimatedMinutes),
                            )}
                          </span>

                          {topic.targetCompletionDate ? (
                            <span className="flex items-center gap-1 numeric-tabular">
                              <Calendar aria-hidden="true" className="size-3.5" />
                              {t('subjects.topics.targetDate').replace(
                                '{date}',
                                topic.targetCompletionDate,
                              )}
                            </span>
                          ) : null}
                        </div>

                        {topic.notes ? (
                          <div className="mt-2 rounded-lg border border-border bg-background/60 p-2.5 text-xs text-foreground-soft">
                            <span className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                              <FileText aria-hidden="true" className="size-3.5 text-primary" />
                              {t('subjects.topics.notesLabel')}
                            </span>
                            <p className="whitespace-pre-line">{topic.notes}</p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Right Controls: Start Focus, Status Dropdown, Reorder, Edit, Delete */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        data-testid={`topic-start-focus-${topic.id}`}
                        leadingIcon={<Flame className="size-3.5 text-primary" />}
                        onClick={() =>
                          navigate(
                            `${ROUTES.focus}?subjectId=${encodeURIComponent(
                              subjectId,
                            )}&topicId=${encodeURIComponent(topic.id)}`,
                          )
                        }
                      >
                        {t('focus.topic.startFocus')}
                      </Button>

                      <select
                        aria-label={`${topic.name} status`}
                        data-testid={`topic-status-select-${topic.id}`}
                        value={topic.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            topic.id,
                            e.target.value as TopicStatus,
                          )
                        }
                        className="h-8 rounded-md border border-border-input bg-surface px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={!canMoveUp}
                        aria-label={t('subjects.topics.moveUp')}
                        title={t('subjects.topics.moveUp')}
                        onClick={() => void handleMoveTopic(fullIndex, 'up')}
                      >
                        <ArrowUp aria-hidden="true" className="size-3.5" />
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={!canMoveDown}
                        aria-label={t('subjects.topics.moveDown')}
                        title={t('subjects.topics.moveDown')}
                        onClick={() => void handleMoveTopic(fullIndex, 'down')}
                      >
                        <ArrowDown aria-hidden="true" className="size-3.5" />
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t('subjects.topics.editTopic')}
                        title={t('subjects.topics.editTopic')}
                        onClick={() => onEditTopic(topic)}
                      >
                        <Pencil aria-hidden="true" className="size-3.5" />
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t('subjects.topics.deleteTopic')}
                        title={t('subjects.topics.deleteTopic')}
                        onClick={() => void handleDeleteTopic(topic.id)}
                      >
                        <Trash2 aria-hidden="true" className="size-3.5 text-danger" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
