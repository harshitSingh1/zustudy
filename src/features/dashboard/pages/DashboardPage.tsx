import { useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeading } from '@/components/ui/section-heading';
import { Skeleton } from '@/components/ui/skeleton';
import { DashboardGoalsConsistency } from '@/features/dashboard/components/DashboardGoalsConsistency';
import { DashboardPlannerOverview } from '@/features/dashboard/components/DashboardPlannerOverview';
import { DashboardPracticeOverview } from '@/features/dashboard/components/DashboardPracticeOverview';
import { DashboardSubjectProgress } from '@/features/dashboard/components/DashboardSubjectProgress';
import { DashboardTimetablePreview } from '@/features/dashboard/components/DashboardTimetablePreview';
import { DashboardWelcomeBanner } from '@/features/dashboard/components/DashboardWelcomeBanner';
import { LeagueProgressionCard } from '@/features/practice/components/league/LeagueProgressionCard';
import { DashboardRevisionOverview } from '@/features/revision/components/DashboardRevisionOverview';
import { useTranslation } from '@/hooks/useTranslation';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';

export function DashboardPage() {
  const { t } = useTranslation();

  const profile = useOnboardingStore((s) => s.profile);
  const status = useDashboardStore((s) => s.status);
  const snapshot = useDashboardStore((s) => s.snapshot);
  const loadDashboard = useDashboardStore((s) => s.loadDashboard);

  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const loadSubjects = useSubjectStore((s) => s.loadSubjects);

  const masterBlocks = useTimetableStore((s) => s.masterBlocks);
  const loadTimetable = useTimetableStore((s) => s.loadTimetable);

  const loadConsistencyModule = useConsistencyStore(
    (s) => s.loadConsistencyModule,
  );

  useEffect(() => {
    void loadDashboard();
    void loadSubjects();
    void loadTimetable();
    void loadConsistencyModule();
  }, [
    loadDashboard,
    loadSubjects,
    loadTimetable,
    loadConsistencyModule,
    profile.updatedAt,
  ]);

  return (
    <PageContainer className="flex flex-col gap-6 pb-10">
      <h1 className="sr-only">{t('nav.dashboard')}</h1>

      {status === 'loading' && !snapshot ? (
        <div className="flex flex-col gap-4" aria-label={t('ui.loading')}>
          <Skeleton className="h-40 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        </div>
      ) : status === 'error' && !snapshot ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <p className="text-sm text-foreground-soft">
              {t('errors.storage')}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leadingIcon={<RefreshCw className="size-4" />}
              onClick={() => void loadDashboard()}
            >
              {t('nav.dashboard')}
            </Button>
          </CardContent>
        </Card>
      ) : snapshot ? (
        <div className="flex flex-col gap-7">
          {/* ZONE 1: Daily Study Command Center */}
          <div
            data-tour="dashboard-command-center"
            data-tour-target="dashboard.command-center"
          >
            <DashboardWelcomeBanner
              profile={snapshot.profile}
              overview={snapshot.overview}
              goalsSummary={snapshot.goalsAndConsistency}
            />
          </div>

          {/* ZONE 2: Today's Schedule & Adaptive Study Plan (Balanced 2-Column Layout) */}
          <div
            data-tour="dashboard-today-plan"
            data-tour-target="dashboard.timetable"
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              <DashboardTimetablePreview
                blocks={snapshot.todayTimetableBlocks}
              />
            </div>
            <div className="lg:col-span-5">
              <DashboardPlannerOverview
                snapshot={snapshot}
                masterBlocks={masterBlocks}
                subjectsWithMetrics={subjectsWithMetrics}
              />
            </div>
          </div>

          {/* ZONE 3: Weekly Consistency & Today's Active Subject Progress */}
          <div
            data-tour="dashboard-streak-xp"
            data-tour-target="dashboard.streak-xp"
          >
            <DashboardGoalsConsistency
              goalsSummary={snapshot.goalsAndConsistency}
            />
          </div>

          <div
            data-tour="dashboard-subjects-progress"
            data-tour-target="dashboard.subjects"
          >
            <DashboardSubjectProgress
              subjectProgress={snapshot.subjectProgress}
            />
          </div>

          {/* ZONE 4: Competitive League Progression & Quick Practice / Revision */}
          <section
            data-testid="dashboard-practice-revision-section"
            data-tour="dashboard-quick-actions"
            data-tour-target="dashboard.practice-league"
            aria-label={t('dashboard.practiceAndRevision.title')}
            className="flex flex-col gap-4"
          >
            <SectionHeading
              title={t('dashboard.practiceAndRevision.title')}
              description={t('dashboard.practiceAndRevision.subtitle')}
            />
            <LeagueProgressionCard />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <DashboardPracticeOverview />
              <DashboardRevisionOverview />
            </div>
          </section>
        </div>
      ) : null}
    </PageContainer>
  );
}
