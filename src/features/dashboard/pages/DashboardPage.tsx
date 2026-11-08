import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Flame, LayoutDashboard, RefreshCw, Sparkles } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ContextualHelpButton } from '@/components/common/ContextualHelpButton';
import { useTourStore } from '@/store/useTourStore';
import { RecoveryComebackBanner } from '@/features/consistency/components/RecoveryComebackBanner';
import { DashboardGoalsConsistency } from '@/features/dashboard/components/DashboardGoalsConsistency';
import { DashboardMotivationBanner } from '@/features/dashboard/components/DashboardMotivationBanner';
import { DashboardPlannerOverview } from '@/features/dashboard/components/DashboardPlannerOverview';
import { DashboardPracticeOverview } from '@/features/dashboard/components/DashboardPracticeOverview';
import { DashboardQuickActions } from '@/features/dashboard/components/DashboardQuickActions';
import { DashboardStudyOverview } from '@/features/dashboard/components/DashboardStudyOverview';
import { DashboardSubjectProgress } from '@/features/dashboard/components/DashboardSubjectProgress';
import { DashboardTimetablePreview } from '@/features/dashboard/components/DashboardTimetablePreview';
import { DashboardWelcomeBanner } from '@/features/dashboard/components/DashboardWelcomeBanner';
import { DashboardGamificationWidget } from '@/features/gamification/components/DashboardGamificationWidget';
import { DashboardRevisionOverview } from '@/features/revision/components/DashboardRevisionOverview';
import { SubjectStoriesStrip } from '@/features/subjects/components/SubjectStoriesStrip';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';

export function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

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
      <PageHeader
        icon={<LayoutDashboard className="size-5" />}
        actions={
          <div className="flex items-center gap-2">
            <ContextualHelpButton
              titleKey="contextHelp.dashboard.title"
              contentKey="contextHelp.dashboard.content"
              relatedRoute={ROUTES.appHelp}
              relatedTourStepId="welcome"
            />
            <Button
              type="button"
              size="sm"
              leadingIcon={<Flame className="size-4" />}
              onClick={() => navigate(ROUTES.focus)}
            >
              {t('dashboard.quickActions.startFocus.title')}
            </Button>
          </div>
        }
      />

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
              leadingIcon={<Sparkles className="size-3.5" />}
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
          {/* Subject Stories Strip at the top of the dashboard */}
          <SubjectStoriesStrip
            subjectsWithMetrics={subjectsWithMetrics}
            onAddSubjectClick={() => navigate(ROUTES.subjects)}
          />

          {/* Missed-Day Recovery or Active Comeback Banner */}
          <RecoveryComebackBanner compact />

          {/* A. Welcome & Student Overview */}
          <DashboardWelcomeBanner
            profile={snapshot.profile}
            overview={snapshot.overview}
          />

          {/* Gamification, Level & Rewards Snapshot (Prompt 18) */}
          <DashboardGamificationWidget />

          {/* G. Contextual Study Tip & Personal Motivation */}
          <DashboardMotivationBanner
            profile={snapshot.profile}
            overview={snapshot.overview}
          />

          {/* B. Today's Study Overview */}
          <DashboardStudyOverview overview={snapshot.overview} />

          {/* E. Quick Actions */}
          <DashboardQuickActions
            overview={snapshot.overview}
            goalsSummary={snapshot.goalsAndConsistency}
          />

          {/* Planner & Recovery Overview (Part F.15) */}
          <DashboardPlannerOverview
            snapshot={snapshot}
            masterBlocks={masterBlocks}
            subjectsWithMetrics={subjectsWithMetrics}
          />

          {/* C. Today's Timetable Preview */}
          <DashboardTimetablePreview blocks={snapshot.todayTimetableBlocks} />

          {/* D. Subject Progress Overview */}
          <DashboardSubjectProgress subjectProgress={snapshot.subjectProgress} />

          {/* F. Goals & Consistency Preview */}
          <DashboardGoalsConsistency goalsSummary={snapshot.goalsAndConsistency} />

          {/* H. Practice Arena Overview (Prompt 16) */}
          <DashboardPracticeOverview />

          {/* I. Smart Revision & Mistake Notebook Overview (Prompt 17) */}
          <DashboardRevisionOverview />
        </div>
      ) : null}
    </PageContainer>
  );
}
