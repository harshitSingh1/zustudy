import { useEffect } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeading } from '@/components/ui/section-heading';
import { Skeleton } from '@/components/ui/skeleton';
import { useTourStore } from '@/store/useTourStore';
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

  const tourCompleted = useTourStore((s) => s.tourCompleted);
  const firstRunPromptDismissed = useTourStore((s) => s.firstRunPromptDismissed);
  const startTour = useTourStore((s) => s.startTour);
  const dismissFirstRunPrompt = useTourStore((s) => s.dismissFirstRunPrompt);

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="sr-only">{t('nav.dashboard')}</h1>

      {/* First-Run Tour Banner */}
      {!tourCompleted && !firstRunPromptDismissed && (
        <div
          data-testid="dashboard-tour-banner"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 to-secondary/10 p-4 sm:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/20 text-primary">
              <Compass className="size-5" />
            </span>
            <div>
              <h3 className="font-heading text-sm font-bold text-foreground">
                {t('tour.banner.title')}
              </h3>
              <p className="text-xs text-foreground-soft">
                {t('tour.banner.description')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              data-testid="dashboard-start-tour-btn"
              onClick={startTour}
              leadingIcon={<Compass className="size-3.5" />}
            >
              {t('tour.banner.start')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={dismissFirstRunPrompt}
              className="text-foreground-subtle hover:text-foreground"
            >
              {t('tour.banner.dismiss')}
            </Button>
          </div>
        </div>
      )}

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
            <p className="text-sm text-foreground-soft">{t('errors.storage')}</p>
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
        <div className="flex flex-col gap-8">
          {/* SECTION A & B: Welcome + Exam Identity & Daily Study Hero Card */}
          <DashboardWelcomeBanner
            profile={snapshot.profile}
            overview={snapshot.overview}
            goalsSummary={snapshot.goalsAndConsistency}
          />

          {/* SECTION C: Your Subjects (Multi-colour subject grid) */}
          <DashboardSubjectProgress subjectProgress={snapshot.subjectProgress} />

          {/* SECTION D: Today's Study Plan & Adaptive Schedule */}
          <div className="flex flex-col gap-4">
            <DashboardTimetablePreview blocks={snapshot.todayTimetableBlocks} />
            <DashboardPlannerOverview
              snapshot={snapshot}
              masterBlocks={masterBlocks}
              subjectsWithMetrics={subjectsWithMetrics}
            />
          </div>

          {/* SECTION E: Weekly Progress */}
          <DashboardGoalsConsistency goalsSummary={snapshot.goalsAndConsistency} />

          {/* SECTION F: Quick Practice, League Standing & Revision */}
          <section
            data-testid="dashboard-practice-revision-section"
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
