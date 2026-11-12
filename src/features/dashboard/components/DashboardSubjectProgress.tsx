import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Plus } from 'lucide-react';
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
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  SubjectColorKey,
  SubjectProgressSummary,
} from '@/types/domain';

interface DashboardSubjectProgressProps {
  subjectProgress: SubjectProgressSummary[];
}

const SUBJECT_CARD_THEME: Record<
  SubjectColorKey,
  {
    cardClass: string;
    iconWrapClass: string;
    pillClass: string;
  }
> = {
  sky: {
    cardClass:
      'border-sky-500/25 bg-gradient-to-br from-sky-500/10 via-surface to-indigo-500/5 hover:border-sky-500/50',
    iconWrapClass:
      'border-sky-500/35 bg-sky-500/15 text-sky-600 dark:text-sky-300 shadow-sm',
    pillClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  },
  violet: {
    cardClass:
      'border-violet-500/25 bg-gradient-to-br from-violet-500/10 via-surface to-purple-500/5 hover:border-violet-500/50',
    iconWrapClass:
      'border-violet-500/35 bg-violet-500/15 text-violet-600 dark:text-violet-300 shadow-sm',
    pillClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
  },
  mint: {
    cardClass:
      'border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 via-surface to-teal-500/5 hover:border-emerald-500/50',
    iconWrapClass:
      'border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 shadow-sm',
    pillClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    cardClass:
      'border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-surface to-orange-500/5 hover:border-amber-500/50',
    iconWrapClass:
      'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300 shadow-sm',
    pillClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
  pink: {
    cardClass:
      'border-pink-500/25 bg-gradient-to-br from-pink-500/10 via-surface to-rose-500/5 hover:border-pink-500/50',
    iconWrapClass:
      'border-pink-500/35 bg-pink-500/15 text-pink-600 dark:text-pink-300 shadow-sm',
    pillClass: 'bg-pink-500/12 text-pink-700 dark:text-pink-300',
  },
  rose: {
    cardClass:
      'border-rose-500/25 bg-gradient-to-br from-rose-500/10 via-surface to-pink-500/5 hover:border-rose-500/50',
    iconWrapClass:
      'border-rose-500/35 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-sm',
    pillClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
  },
};

export function DashboardSubjectProgress({
  subjectProgress,
}: DashboardSubjectProgressProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);

  return (
    <section
      data-testid="dashboard-subjects-section"
      aria-label={t('dashboard.subjects.title')}
      className="flex flex-col gap-4"
    >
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {subjectProgress.map((item) => {
            const { subject } = item;
            const colorMeta =
              SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];
            const cardTheme =
              SUBJECT_CARD_THEME[subject.colorKey] ?? SUBJECT_CARD_THEME.sky;
            const targetFormatted = formatDuration(item.dailyTargetMinutes * 60_000);
            const actualFormatted = formatDuration(item.actualMinutesToday * 60_000);

            // Match with loaded subject in store to resolve canonical subject ID
            const matchedSubject = subjectsWithMetrics.find((m) => {
              if (m.subject.id === subject.id) return true;
              if (m.subject.id.toLowerCase() === subject.id.toLowerCase()) return true;
              if (subject.subjectKey && m.subject.subjectKey === subject.subjectKey) return true;
              return m.subject.name.trim().toLowerCase() === subject.name.trim().toLowerCase();
            });

            const targetSubjectId = matchedSubject?.subject.id || subject.id || subject.subjectKey;
            const subjectRoute = `/app/subjects/${encodeURIComponent(targetSubjectId)}`;

            return (
              <Card
                key={subject.id}
                role="link"
                tabIndex={0}
                data-testid={`dashboard-subject-card-${subject.id}`}
                onClick={() => navigate(subjectRoute)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(subjectRoute);
                  }
                }}
                className={cn(
                  'group flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                  cardTheme.cardClass,
                )}
              >
                <CardContent className="flex h-full flex-col justify-between gap-4 p-4">
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            'flex size-11 shrink-0 items-center justify-center rounded-2xl border transition-transform group-hover:scale-105',
                            cardTheme.iconWrapClass || colorMeta.badgeClass,
                          )}
                        >
                          <OnboardingIcon iconKey={subject.iconKey} className="size-5" />
                        </span>
                        <div className="flex flex-col">
                          <h3 className="font-heading text-base font-bold text-foreground">
                            {subject.name}
                          </h3>
                          <span className="text-xs text-foreground-soft numeric-tabular">
                            {actualFormatted} / {targetFormatted}
                          </span>
                        </div>
                      </div>

                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-bold numeric-tabular',
                          cardTheme.pillClass,
                        )}
                      >
                        {item.completionPercentage}%
                      </span>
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

                  <div className="flex items-center justify-between border-t border-border/60 pt-3">
                    <span className="text-xs text-foreground-subtle">
                      {t('dashboard.subjects.dailyTarget')}: {targetFormatted}
                    </span>
                    <Link
                      to={subjectRoute}
                      onClick={(e) => e.stopPropagation()}
                      data-testid={`dashboard-subject-link-${subject.id}`}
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
