import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type { SubjectCategoryKey, SubjectPriority, SubjectProgressSummary } from '@/types/domain';

interface DashboardSubjectProgressProps {
  subjectProgress: SubjectProgressSummary[];
}

export function DashboardSubjectProgress({
  subjectProgress,
}: DashboardSubjectProgressProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  function getPriorityLabel(priority: SubjectPriority): string {
    switch (priority) {
      case 'high':
        return t('dashboard.subjects.priority.high');
      case 'low':
        return t('dashboard.subjects.priority.low');
      case 'medium':
      default:
        return t('dashboard.subjects.priority.medium');
    }
  }

  function getCategoryLabel(category: SubjectCategoryKey): string {
    switch (category) {
      case 'college':
        return t('dashboard.subjects.category.college');
      case 'personal':
        return t('dashboard.subjects.category.custom');
      case 'competitive':
      default:
        return t('dashboard.subjects.category.competitive');
    }
  }

  return (
    <section aria-label={t('dashboard.subjects.title')} className="flex flex-col gap-4">
      <SectionHeading
        title={t('dashboard.subjects.title')}
        description={t('dashboard.subjects.subtitle')}
        action={
          <Link
            to={ROUTES.subjects}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            {t('dashboard.subjects.manageAll')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        }
      />

      {subjectProgress.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('dashboard.subjects.emptyTitle')}
          description={t('dashboard.subjects.emptyDescription')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => navigate(ROUTES.onboarding)}
            >
              {t('dashboard.subjects.addSubjectsCta')}
            </Button>
          }
          secondaryAction={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.subjects)}
            >
              {t('dashboard.subjects.manageAll')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjectProgress.map((item) => {
            const { subject } = item;
            const colorMeta =
              SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];
            const targetFormatted = formatDuration(item.dailyTargetMinutes * 60_000);
            const actualFormatted = formatDuration(item.actualMinutesToday * 60_000);
            const subjectRoute = `/app/subjects/${encodeURIComponent(subject.id)}`;

            return (
              <Card
                key={subject.id}
                className="flex flex-col justify-between transition-colors hover:border-border-strong"
              >
                <CardContent className="flex h-full flex-col justify-between gap-4 p-4">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-xl border',
                            colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon iconKey={subject.iconKey} className="size-5" />
                        </span>
                        <div className="flex flex-col">
                          <h3 className="font-heading text-base font-bold text-foreground">
                            {subject.name}
                          </h3>
                          <span className="text-xs text-foreground-subtle">
                            {getCategoryLabel(subject.category)}
                          </span>
                        </div>
                      </div>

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

                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-background/50 p-2.5 text-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-foreground-subtle">
                          {t('dashboard.subjects.dailyTarget')}
                        </span>
                        <span className="font-semibold text-foreground numeric-tabular">
                          {targetFormatted}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-foreground-subtle">
                          {t('dashboard.subjects.recordedToday')}
                        </span>
                        <span className="font-semibold text-foreground numeric-tabular">
                          {actualFormatted}
                        </span>
                      </div>
                    </div>

                    <ProgressBar
                      label={subject.name}
                      value={item.completionPercentage}
                      max={100}
                      size="sm"
                      tone={item.completionPercentage >= 100 ? 'success' : 'primary'}
                      valueText={`${actualFormatted} / ${targetFormatted}`}
                    />
                  </div>

                  <div className="flex items-center justify-end border-t border-border pt-3">
                    <Link
                      to={subjectRoute}
                      className={buttonVariants({ variant: 'ghost', size: 'xs' })}
                    >
                      {t('dashboard.subjects.openWorkspace')}
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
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
