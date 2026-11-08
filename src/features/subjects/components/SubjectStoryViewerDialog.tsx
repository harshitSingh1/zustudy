import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Layers,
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
import { ProgressBar } from '@/components/ui/progress';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import type { SubjectCategoryKey, SubjectPriority, SubjectWithMetrics } from '@/types/domain';

interface SubjectStoryViewerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stories: SubjectWithMetrics[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
}

export function SubjectStoryViewerDialog({
  open,
  onOpenChange,
  stories,
  activeIndex,
  onSelectIndex,
}: SubjectStoryViewerDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const touchStartXRef = useRef<number | null>(null);

  const safeIndex = Math.max(0, Math.min(stories.length - 1, activeIndex));
  const currentStory = stories[safeIndex] ?? null;

  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < stories.length - 1;

  useEffect(() => {
    if (!open || stories.length === 0) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft' && safeIndex > 0) {
        event.preventDefault();
        onSelectIndex(safeIndex - 1);
      } else if (event.key === 'ArrowRight' && safeIndex < stories.length - 1) {
        event.preventDefault();
        onSelectIndex(safeIndex + 1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, stories.length, safeIndex, onSelectIndex]);

  if (!currentStory) {
    return null;
  }

  const { subject, topicProgress, recentSessions } = currentStory;
  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];

  function getCategoryLabel(cat: SubjectCategoryKey): string {
    switch (cat) {
      case 'college':
        return t('subjects.filter.category.college');
      case 'school':
        return t('subjects.filter.category.school');
      case 'custom':
      case 'personal':
        return t('subjects.filter.category.custom');
      case 'competitive':
      default:
        return t('subjects.filter.category.competitive');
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

  function handleTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (deltaX > 45 && hasPrev) {
      onSelectIndex(safeIndex - 1);
    } else if (deltaX < -45 && hasNext) {
      onSelectIndex(safeIndex + 1);
    }
  }

  function handleOpenWorkspace() {
    onOpenChange(false);
    navigate(`/app/subjects/${encodeURIComponent(subject.id)}`);
  }

  function handleStartFocus() {
    onOpenChange(false);
    navigate(ROUTES.focus);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="subject-story-viewer"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="max-w-lg overflow-hidden p-0"
      >
        {/* Top Story Segmented Progress Indicator */}
        <div
          aria-label={t('subjects.storyViewer.progressLabel')}
          className="flex items-center gap-1.5 bg-surface-elevated px-5 pt-4"
        >
          {stories.map((item, idx) => {
            const isViewed = idx < safeIndex;
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={item.subject.id}
                type="button"
                aria-label={item.subject.name}
                onClick={() => onSelectIndex(idx)}
                className="group relative h-1.5 flex-1 overflow-hidden rounded-full bg-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span
                  className={cn(
                    'block h-full rounded-full transition-all duration-300',
                    isCurrent && 'w-full bg-primary',
                    isViewed && 'w-full bg-primary/55',
                    !isCurrent && !isViewed && 'w-0 bg-transparent',
                  )}
                />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-5 p-5 sm:p-6">
          {/* Story Header */}
          <DialogHeader className="space-y-0 text-left">
            <div className="flex items-start justify-between gap-3 pr-6">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex size-12 shrink-0 items-center justify-center rounded-2xl border shadow-sm',
                    colorMeta.badgeClass,
                  )}
                >
                  <OnboardingIcon iconKey={subject.iconKey} className="size-6" />
                </span>
                <div className="flex flex-col gap-1">
                  <DialogTitle className="font-heading text-xl font-bold text-foreground">
                    {subject.name}
                  </DialogTitle>
                  <DialogDescription className="flex flex-wrap items-center gap-1.5 text-xs text-foreground-soft">
                    <span>{getCategoryLabel(subject.category)}</span>
                    <span aria-hidden="true">·</span>
                    <Badge
                      variant={
                        subject.priority === 'high'
                          ? 'primary'
                          : subject.priority === 'medium'
                            ? 'default'
                            : 'outline'
                      }
                    >
                      {getPriorityLabel(subject.priority)}
                    </Badge>
                  </DialogDescription>
                </div>
              </div>
            </div>
          </DialogHeader>

          {subject.description ? (
            <p className="text-sm text-foreground-soft">{subject.description}</p>
          ) : null}

          {/* Key Story Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3">
              <span className="flex items-center gap-1.5 text-xs text-foreground-subtle">
                <CalendarClock aria-hidden="true" className="size-3.5 text-primary" />
                {t('subjects.storyViewer.dailyTarget')}
              </span>
              <span className="font-heading text-lg font-bold text-foreground numeric-tabular">
                {t('subjects.storyViewer.minutesUnit').replace(
                  '{min}',
                  String(subject.dailyTargetMinutes),
                )}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3">
              <span className="flex items-center gap-1.5 text-xs text-foreground-subtle">
                <Clock aria-hidden="true" className="size-3.5 text-accent-mint" />
                {t('subjects.storyViewer.todayStudied')}
              </span>
              <span className="font-heading text-lg font-bold text-foreground numeric-tabular">
                {t('subjects.storyViewer.minutesUnit').replace(
                  '{min}',
                  String(currentStory.actualMinutesToday),
                )}
              </span>
            </div>

            <div className="col-span-2 flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-3 sm:col-span-1">
              <span className="flex items-center gap-1.5 text-xs text-foreground-subtle">
                <Layers aria-hidden="true" className="size-3.5 text-secondary" />
                {t('subjects.storyViewer.topicCompletion')}
              </span>
              <span className="font-heading text-lg font-bold text-foreground numeric-tabular">
                {topicProgress.totalTopics > 0
                  ? t('subjects.storyViewer.topicsOfTotal')
                      .replace('{completed}', String(topicProgress.completedTopics))
                      .replace('{total}', String(topicProgress.totalTopics))
                  : t('subjects.storyViewer.noTopicsAdded')}
              </span>
            </div>
          </div>

          {/* Overall Progress Bar */}
          <div className="rounded-xl border border-border bg-surface-elevated/60 p-3.5">
            <ProgressBar
              label={t('subjects.card.progressLabel')}
              value={currentStory.storyProgressPercentage}
              max={100}
              size="md"
              tone={currentStory.storyProgressPercentage >= 100 ? 'success' : 'primary'}
              valueText={`${currentStory.storyProgressPercentage}%`}
            />
          </div>

          {/* Recent Study Activity */}
          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
              {t('subjects.storyViewer.recentActivity')}
            </h4>
            {recentSessions.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-3 py-3 text-xs text-foreground-soft">
                {t('subjects.storyViewer.noSessionsYet')}
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {recentSessions.slice(0, 3).map((session) => {
                  const mins = Math.max(1, Math.round(session.activeMs / 60_000));
                  return (
                    <li
                      key={session.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-foreground">
                        <CheckCircle2 aria-hidden="true" className="size-3.5 text-success" />
                        <span>{session.localDate}</span>
                        <Badge variant="outline">
                          {session.recordingMethod === 'timer'
                            ? t('subjects.workspace.sessionSource.timer')
                            : t('subjects.workspace.sessionSource.manual')}
                        </Badge>
                      </span>
                      <span className="font-semibold text-foreground numeric-tabular">
                        {t('subjects.storyViewer.minutesUnit').replace('{min}', String(mins))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer Navigation & Workspace Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={!hasPrev}
                aria-label={t('subjects.storyViewer.previous')}
                onClick={() => onSelectIndex(safeIndex - 1)}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={!hasNext}
                aria-label={t('subjects.storyViewer.next')}
                onClick={() => onSelectIndex(safeIndex + 1)}
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
              <span className="ml-1 text-xs text-foreground-subtle numeric-tabular">
                {safeIndex + 1} / {stories.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                leadingIcon={<Flame className="size-4" />}
                onClick={handleStartFocus}
              >
                {t('subjects.storyViewer.startFocus')}
              </Button>
              <Button
                type="button"
                size="sm"
                trailingIcon={<ArrowRight className="size-4" />}
                onClick={handleOpenWorkspace}
              >
                {t('subjects.storyViewer.openWorkspace')}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
