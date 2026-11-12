import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Flame,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { notify } from '@/components/ui/notify';
import { TopicDetailDrawer } from '@/features/subjects/components/TopicDetailDrawer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  TopicProgressSummary,
  TopicRecord,
  TopicStatus,
} from '@/types/domain';

interface TopicListSectionProps {
  subjectId: string;
  subjectName: string;
  subjectKey?: string;
  topics: TopicRecord[];
  topicProgress: TopicProgressSummary;
  recommendedNextTopic?: TopicRecord | null;
  onAddTopic: () => void;
  onEditTopic: (topic: TopicRecord) => void;
}

interface ChapterGroup {
  chapterKey: string;
  chapterTitle: string;
  topics: { topic: TopicRecord; displayTitle: string; indexInFullList: number }[];
  completedCount: number;
  totalCount: number;
  completionPct: number;
}

function parseChapterAndTopicTitle(
  rawName: string,
  defaultChapterTitle: string,
): { chapterTitle: string; displayTitle: string } {
  const colonIdx = rawName.indexOf(':');
  if (colonIdx > 1 && colonIdx < 36) {
    const prefix = rawName.slice(0, colonIdx).trim();
    const rest = rawName.slice(colonIdx + 1).trim();
    if (prefix && rest) {
      return { chapterTitle: prefix, displayTitle: rest };
    }
  }
  const dashMatch = rawName.match(/^([^—–-]{2,32})\s+[—–-]\s+(.+)$/);
  if (dashMatch) {
    return {
      chapterTitle: dashMatch[1].trim(),
      displayTitle: dashMatch[2].trim(),
    };
  }
  return { chapterTitle: defaultChapterTitle, displayTitle: rawName };
}

export function TopicListSection({
  subjectId,
  subjectName,
  subjectKey,
  topics,
  topicProgress,
  recommendedNextTopic,
  onAddTopic,
  onEditTopic,
}: TopicListSectionProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const updateTopicStatus = useSubjectStore((s) => s.updateTopicStatus);
  const deleteTopic = useSubjectStore((s) => s.deleteTopic);
  const reorderTopics = useSubjectStore((s) => s.reorderTopics);
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);

  const [statusFilter, setStatusFilter] = useState<TopicStatus | 'all'>('all');
  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({});
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);

  const selectedTopic = useMemo(
    () => topics.find((item) => item.id === selectedTopicId) ?? null,
    [topics, selectedTopicId],
  );

  const filteredTopics = useMemo(
    () =>
      statusFilter === 'all'
        ? topics
        : topics.filter((topic) => topic.status === statusFilter),
    [topics, statusFilter],
  );

  const defaultChapterLabel = t('subjects.topics.chapterDefaultTitle');

  const chapterGroups = useMemo<ChapterGroup[]>(() => {
    const map = new Map<
      string,
      {
        chapterTitle: string;
        items: { topic: TopicRecord; displayTitle: string; indexInFullList: number }[];
      }
    >();

    filteredTopics.forEach((topic) => {
      const fullIndex = topics.findIndex((tItem) => tItem.id === topic.id);
      const { chapterTitle, displayTitle } = parseChapterAndTopicTitle(
        topic.name,
        defaultChapterLabel,
      );
      const key = chapterTitle.toLowerCase();
      const existing = map.get(key) ?? { chapterTitle, items: [] };
      existing.items.push({
        topic,
        displayTitle,
        indexInFullList: fullIndex,
      });
      map.set(key, existing);
    });

    return Array.from(map.entries()).map(([chapterKey, group]) => {
      const totalCount = group.items.length;
      const completedCount = group.items.filter(
        (item) => item.topic.status === 'completed',
      ).length;
      const completionPct =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      return {
        chapterKey,
        chapterTitle: group.chapterTitle,
        topics: group.items,
        completedCount,
        totalCount,
        completionPct,
      };
    });
  }, [filteredTopics, topics, defaultChapterLabel]);

  async function handleStatusChange(topicId: string, nextStatus: TopicStatus) {
    try {
      await updateTopicStatus(topicId, nextStatus);
      if (nextStatus === 'completed') {
        setJustCompletedId(topicId);
        window.setTimeout(() => {
          setJustCompletedId((prev) => (prev === topicId ? null : prev));
        }, 900);
      }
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

  function handleStudyTopic(topic: TopicRecord) {
    navigate(
      `${ROUTES.focus}?subjectId=${encodeURIComponent(
        subjectId,
      )}&topicId=${encodeURIComponent(topic.id)}`,
    );
  }

  function handlePracticeTopic(topic: TopicRecord) {
    const keyLower = (subjectKey ?? subjectName).toLowerCase();
    const nameLower = subjectName.toLowerCase();
    const mappedSubject =
      subjectDiscovery.find(
        (ts) =>
          ts.mappedStudentSubjectKeys.some((k) => k.toLowerCase() === keyLower) ||
          ts.name.toLowerCase() === nameLower ||
          ts.slug.toLowerCase() === keyLower,
      ) ?? null;

    if (mappedSubject) {
      const topicNameLower = topic.name.toLowerCase();
      const matchedTaxTopic = mappedSubject.topics.find(
        (tt) =>
          tt.name.toLowerCase() === topicNameLower ||
          topicNameLower.includes(tt.name.toLowerCase()) ||
          tt.name.toLowerCase().includes(topicNameLower),
      );
      if (matchedTaxTopic && matchedTaxTopic.publishedQuestionCount > 0) {
        navigate(
          `/app/practice/subject/${encodeURIComponent(
            mappedSubject.subjectId,
          )}/topic/${encodeURIComponent(matchedTaxTopic.topicId)}`,
        );
        return;
      }
      navigate(
        `/app/practice/subject/${encodeURIComponent(mappedSubject.subjectId)}`,
      );
      return;
    }

    navigate(ROUTES.practice);
  }

  function toggleChapter(chapterKey: string) {
    setCollapsedChapters((prev) => ({
      ...prev,
      [chapterKey]: !prev[chapterKey],
    }));
  }

  function renderStatusIcon(status: TopicStatus) {
    switch (status) {
      case 'completed':
        return (
          <CheckCircle2
            aria-hidden="true"
            className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          />
        );
      case 'in_progress':
        return (
          <Sparkles
            aria-hidden="true"
            className="size-4 shrink-0 text-primary"
          />
        );
      case 'needs_revision':
        return (
          <RotateCcw
            aria-hidden="true"
            className="size-4 shrink-0 text-amber-600 dark:text-amber-400"
          />
        );
      case 'not_started':
      default:
        return (
          <Circle
            aria-hidden="true"
            className="size-4 shrink-0 text-foreground-subtle"
          />
        );
    }
  }

  return (
    <section
      aria-label={t('subjects.topics.learningPathTitle')}
      data-testid="topic-list-section"
      className="flex flex-col gap-4"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-heading text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              {t('subjects.topics.learningPathTitle')}
            </h2>
            {topics.length > 0 ? (
              <span className="text-xs font-medium text-foreground-soft numeric-tabular">
                {t('subjects.topics.learningPathCompletedCount')
                  .replace('{completed}', String(topicProgress.completedTopics))
                  .replace('{total}', String(topicProgress.totalTopics))}
              </span>
            ) : null}
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          data-testid="workspace-add-topic-button"
          leadingIcon={<Plus className="size-4" />}
          onClick={onAddTopic}
        >
          {t('subjects.topics.addTopic')}
        </Button>
      </div>

      {/* Contextual Next-Topic Suggestion (Only when actual topics exist) */}
      {topics.length > 0 && recommendedNextTopic ? (
        <div
          data-testid="workspace-recommended-next-topic"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/5 px-4 py-2.5 text-xs dark:border-primary/30 dark:bg-primary/10"
        >
          <div className="flex items-center gap-2 text-foreground">
            <Flame aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <span className="font-semibold">
              {t('subjects.topics.upNextSuggestion').replace(
                '{topic}',
                `${recommendedNextTopic.name} (${recommendedNextTopic.estimatedMinutes}m)`,
              )}
            </span>
          </div>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => handleStudyTopic(recommendedNextTopic)}
          >
            {t('subjects.topics.studyNowCta')}
          </Button>
        </div>
      ) : null}

      {/* Status Filter Bar (only when topics exist) */}
      {topics.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5">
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
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Empty Syllabus State vs Expandable Chapter Groups */}
      {topics.length === 0 ? (
        <Card
          data-testid="syllabus-empty-state"
          className="border-dashed border-border-strong bg-surface/70"
        >
          <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-10 text-center">
            <div
              aria-hidden="true"
              className="flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary"
            >
              <Layers className="size-7" />
            </div>
            <div className="flex max-w-md flex-col gap-1.5">
              <h3 className="font-heading text-lg font-extrabold text-foreground">
                {t('subjects.topics.emptyFirstChapterTitle')}
              </h3>
              <p className="text-sm text-foreground-soft">
                {t('subjects.topics.emptyFirstChapterDesc')}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              data-testid="empty-add-first-topic-button"
              leadingIcon={<Plus className="size-4" />}
              onClick={onAddTopic}
            >
              {t('subjects.topics.addFirstTopicCta')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {chapterGroups.map((chapter) => {
            const isCollapsed = Boolean(collapsedChapters[chapter.chapterKey]);
            return (
              <Card
                key={chapter.chapterKey}
                data-testid={`chapter-group-${chapter.chapterKey}`}
                className="overflow-hidden border-border bg-surface"
              >
                {/* Expandable Chapter Header */}
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleChapter(chapter.chapterKey)}
                  className="flex w-full items-center justify-between gap-3 border-b border-border/60 bg-surface-elevated/50 px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isCollapsed ? (
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-foreground-soft"
                      />
                    ) : (
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 shrink-0 text-foreground-soft"
                      />
                    )}
                    <span className="truncate font-heading text-sm font-bold text-foreground">
                      {chapter.chapterTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex h-1.5 w-20 overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${chapter.completionPct}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-foreground-soft numeric-tabular">
                      {t('subjects.topics.chapterCompletedCount')
                        .replace('{completed}', String(chapter.completedCount))
                        .replace('{total}', String(chapter.totalCount))}
                    </span>
                  </div>
                </button>

                {/* Chapter Topics List */}
                {!isCollapsed ? (
                  <CardContent className="divide-y divide-border/60 p-0">
                    {chapter.topics.map(({ topic, displayTitle, indexInFullList }) => {
                      const canMoveUp = indexInFullList > 0;
                      const canMoveDown =
                        indexInFullList >= 0 && indexInFullList < topics.length - 1;
                      const isJustCompleted = justCompletedId === topic.id;

                      return (
                        <div
                          key={topic.id}
                          data-testid={`topic-item-${topic.id}`}
                          className={cn(
                            'flex flex-col justify-between gap-3 px-4 py-3 transition-all duration-200 sm:flex-row sm:items-center',
                            topic.status === 'completed'
                              ? 'bg-emerald-500/[0.04]'
                              : topic.status === 'needs_revision'
                                ? 'bg-amber-500/[0.04]'
                                : 'hover:bg-surface-hover/50',
                            isJustCompleted && 'scale-[1.005] bg-emerald-500/10',
                          )}
                        >
                          {/* Clickable Topic Info (opens TopicDetailDrawer) */}
                          <button
                            type="button"
                            data-testid={`topic-open-drawer-${topic.id}`}
                            onClick={() => setSelectedTopicId(topic.id)}
                            className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg"
                          >
                            <span className="mt-0.5">
                              {renderStatusIcon(topic.status)}
                            </span>

                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={cn(
                                    'font-heading text-sm font-bold text-foreground transition-colors hover:text-primary',
                                    topic.status === 'completed' &&
                                      'text-foreground-soft line-through decoration-foreground-subtle',
                                  )}
                                >
                                  {displayTitle}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-subtle numeric-tabular">
                                <span className="flex items-center gap-1">
                                  <Clock aria-hidden="true" className="size-3" />
                                  {t('subjects.topics.estimatedMinutes').replace(
                                    '{min}',
                                    String(topic.estimatedMinutes),
                                  )}
                                </span>
                                {topic.description ? (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate max-w-xs">
                                      {topic.description}
                                    </span>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </button>

                          {/* Compact Topic Controls */}
                          <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              data-testid={`topic-start-focus-${topic.id}`}
                              leadingIcon={<Flame className="size-3.5 text-primary" />}
                              onClick={() => handleStudyTopic(topic)}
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
                              className={cn(
                                'h-8 rounded-lg border px-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                                topic.status === 'completed'
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                  : topic.status === 'in_progress'
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : topic.status === 'needs_revision'
                                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                      : 'border-border-input bg-surface text-foreground',
                              )}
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
                              onClick={() => void handleMoveTopic(indexInFullList, 'up')}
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
                              onClick={() => void handleMoveTopic(indexInFullList, 'down')}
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
                              <Trash2
                                aria-hidden="true"
                                className="size-3.5 text-danger"
                              />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      {/* Interactive Topic Detail Drawer */}
      <TopicDetailDrawer
        open={Boolean(selectedTopic)}
        onOpenChange={(open) => {
          if (!open) setSelectedTopicId(null);
        }}
        topic={selectedTopic}
        subjectName={subjectName}
        onStudyTopic={handleStudyTopic}
        onPracticeTopic={handlePracticeTopic}
        onEditTopicDetails={onEditTopic}
        onDeleteTopic={(topicId) => void handleDeleteTopic(topicId)}
      />
    </section>
  );
}
