import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Clock,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import type { SubjectViewMode } from '@/store/useSubjectStore';
import type {
  SubjectCategoryKey,
  SubjectPriority,
  SubjectRecord,
  SubjectWithMetrics,
} from '@/types/domain';

interface SubjectCardProps {
  item: SubjectWithMetrics;
  viewMode: SubjectViewMode;
  onEdit: (subject: SubjectRecord) => void;
  onDelete: (item: SubjectWithMetrics) => void;
  onAddTopic: (subject: SubjectRecord) => void;
}

export function SubjectCard({
  item,
  viewMode,
  onEdit,
  onDelete,
  onAddTopic,
}: SubjectCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { subject, topicProgress, actualMinutesToday, storyProgressPercentage } = item;
  const colorMeta =
    SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];
  const workspaceUrl = `/app/subjects/${encodeURIComponent(subject.id)}`;

  function getCategoryLabel(category: SubjectCategoryKey): string {
    switch (category) {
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

  const topicsSummaryText =
    topicProgress.totalTopics > 0
      ? t('subjects.card.topicsCount')
          .replace('{completed}', String(topicProgress.completedTopics))
          .replace('{total}', String(topicProgress.totalTopics))
      : t('subjects.card.noTopics');

  if (viewMode === 'list') {
    return (
      <Card
        data-testid={`subject-card-${subject.id}`}
        className="transition-colors hover:border-border-strong"
      >
        <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                colorMeta.badgeClass,
              )}
            >
              <OnboardingIcon iconKey={subject.iconKey} className="size-5" />
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={workspaceUrl}
                  className="truncate font-heading text-base font-bold text-foreground hover:text-primary"
                >
                  {subject.name}
                </Link>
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
                {!subject.isActive ? (
                  <Badge variant="warning">{t('subjects.card.inactiveBadge')}</Badge>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-subtle">
                <span>{getCategoryLabel(subject.category)}</span>
                <span aria-hidden="true">·</span>
                <span className="numeric-tabular">
                  {t('subjects.card.dailyTarget').replace(
                    '{min}',
                    String(subject.dailyTargetMinutes),
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span className="numeric-tabular">{topicsSummaryText}</span>
                <span aria-hidden="true">·</span>
                <span className="numeric-tabular">
                  {t('subjects.card.studiedToday').replace(
                    '{min}',
                    String(actualMinutesToday),
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <div className="w-28">
              <ProgressBar
                label={t('subjects.card.progressLabel')}
                value={storyProgressPercentage}
                max={100}
                size="sm"
                tone={storyProgressPercentage >= 100 ? 'success' : 'primary'}
                valueText={`${storyProgressPercentage}%`}
              />
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t('subjects.card.addTopic')}
                title={t('subjects.card.addTopic')}
                onClick={() => onAddTopic(subject)}
              >
                <Plus aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t('subjects.card.editSubject')}
                title={t('subjects.card.editSubject')}
                onClick={() => onEdit(subject)}
              >
                <Pencil aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t('subjects.card.deleteSubject')}
                title={t('subjects.card.deleteSubject')}
                onClick={() => onDelete(item)}
              >
                <Trash2 aria-hidden="true" className="size-4 text-danger" />
              </Button>
              <Link
                to={workspaceUrl}
                className={buttonVariants({ variant: 'outline', size: 'xs' })}
              >
                {t('subjects.card.openWorkspace')}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      data-testid={`subject-card-${subject.id}`}
      className="flex flex-col justify-between transition-colors hover:border-border-strong"
    >
      <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
        <div className="flex flex-col gap-3.5">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                  colorMeta.badgeClass,
                )}
              >
                <OnboardingIcon iconKey={subject.iconKey} className="size-5" />
              </span>
              <div className="flex flex-col">
                <Link
                  to={workspaceUrl}
                  className="font-heading text-base font-bold text-foreground hover:text-primary"
                >
                  {subject.name}
                </Link>
                <span className="text-xs text-foreground-subtle">
                  {getCategoryLabel(subject.category)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!subject.isActive ? (
                <Badge variant="warning">{t('subjects.card.inactiveBadge')}</Badge>
              ) : null}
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
            </div>
          </div>

          {subject.description ? (
            <p className="line-clamp-2 text-xs text-foreground-soft">
              {subject.description}
            </p>
          ) : null}

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-background/50 p-2.5 text-xs">
            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 text-foreground-subtle">
                <Clock aria-hidden="true" className="size-3" />
                {t('subjects.storyViewer.dailyTarget')}
              </span>
              <span className="font-semibold text-foreground numeric-tabular">
                {t('subjects.card.dailyTarget').replace(
                  '{min}',
                  String(subject.dailyTargetMinutes),
                )}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 text-foreground-subtle">
                <Layers aria-hidden="true" className="size-3" />
                {t('nav.subjects')}
              </span>
              <span className="font-semibold text-foreground numeric-tabular">
                {topicsSummaryText}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 text-foreground-subtle">
                <BarChart3 aria-hidden="true" className="size-3" />
                {t('subjects.storyViewer.todayStudied')}
              </span>
              <span className="font-semibold text-foreground numeric-tabular">
                {t('subjects.card.studiedToday').replace(
                  '{min}',
                  String(actualMinutesToday),
                )}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <ProgressBar
            label={t('subjects.card.progressLabel')}
            value={storyProgressPercentage}
            max={100}
            size="sm"
            tone={storyProgressPercentage >= 100 ? 'success' : 'primary'}
            valueText={`${storyProgressPercentage}%`}
          />
        </div>

        {/* Quick Actions Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              leadingIcon={<Plus className="size-3.5" />}
              onClick={() => onAddTopic(subject)}
            >
              {t('subjects.card.addTopic')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('subjects.card.editSubject')}
              title={t('subjects.card.editSubject')}
              onClick={() => onEdit(subject)}
            >
              <Pencil aria-hidden="true" className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('subjects.card.viewProgress')}
              title={t('subjects.card.viewProgress')}
              onClick={() =>
                navigate(
                  `${ROUTES.progressSubjects}?subjectId=${encodeURIComponent(
                    subject.id,
                  )}`,
                )
              }
            >
              <BarChart3 aria-hidden="true" className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('subjects.card.deleteSubject')}
              title={t('subjects.card.deleteSubject')}
              onClick={() => onDelete(item)}
            >
              <Trash2 aria-hidden="true" className="size-3.5 text-danger" />
            </Button>
          </div>

          <Link
            to={workspaceUrl}
            className={buttonVariants({ variant: 'outline', size: 'xs' })}
          >
            {t('subjects.card.openWorkspace')}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
