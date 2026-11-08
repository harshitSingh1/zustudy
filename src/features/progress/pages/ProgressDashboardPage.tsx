import { useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, Calendar, Flame } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { DailyReportSection } from '@/features/progress/components/DailyReportSection';
import { GoalProgressSection } from '@/features/progress/components/GoalProgressSection';
import { MonthlyReportSection } from '@/features/progress/components/MonthlyReportSection';
import { PlannedVsActualSection } from '@/features/progress/components/PlannedVsActualSection';
import { PracticeAnalyticsSection } from '@/features/progress/components/PracticeAnalyticsSection';
import { ProductivityChartsSection } from '@/features/progress/components/ProductivityChartsSection';
import { ProductivityInsightsSection } from '@/features/progress/components/ProductivityInsightsSection';
import { ProgressHeaderControls } from '@/features/progress/components/ProgressHeaderControls';
import { ProgressKpiGrid } from '@/features/progress/components/ProgressKpiGrid';
import { SubjectAnalyticsSection } from '@/features/progress/components/SubjectAnalyticsSection';
import { WeeklyReportSection } from '@/features/progress/components/WeeklyReportSection';
import { ProgressGamificationAnalyticsSection } from '@/features/gamification/components/ProgressGamificationAnalyticsSection';
import { ProgressRevisionAnalyticsSection } from '@/features/revision/components/ProgressRevisionAnalyticsSection';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { isValidDateKey } from '@/services/analytics/dateRangeUtils';
import { useProgressStore } from '@/store/useProgressStore';
import type { AnalyticsReportTab } from '@/types/domain';

function resolveTabFromPathname(pathname: string): AnalyticsReportTab {
  if (pathname.endsWith('/daily')) return 'daily';
  if (pathname.endsWith('/weekly')) return 'weekly';
  if (pathname.endsWith('/monthly')) return 'monthly';
  if (pathname.endsWith('/subjects')) return 'subjects';
  if (pathname.endsWith('/reports')) return 'reports';
  return 'overview';
}

function resolveRouteForTab(tab: AnalyticsReportTab): string {
  switch (tab) {
    case 'daily':
      return ROUTES.progressDaily;
    case 'weekly':
      return ROUTES.progressWeekly;
    case 'monthly':
      return ROUTES.progressMonthly;
    case 'subjects':
      return ROUTES.progressSubjects;
    case 'reports':
      return ROUTES.progressReports;
    case 'overview':
    default:
      return ROUTES.progress;
  }
}

export function ProgressDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const status = useProgressStore((s) => s.status);
  const activeTab = useProgressStore((s) => s.activeTab);
  const periodPreset = useProgressStore((s) => s.periodPreset);
  const customStartDate = useProgressStore((s) => s.customStartDate);
  const customEndDate = useProgressStore((s) => s.customEndDate);
  const subjectSortBy = useProgressStore((s) => s.subjectSortBy);
  const subjectSearchQuery = useProgressStore((s) => s.subjectSearchQuery);
  const subjectCategoryFilter = useProgressStore((s) => s.subjectCategoryFilter);
  const selectedSubjectIdFilter = useProgressStore(
    (s) => s.selectedSubjectIdFilter,
  );
  const snapshot = useProgressStore((s) => s.snapshot);

  const loadProgressAnalytics = useProgressStore(
    (s) => s.loadProgressAnalytics,
  );
  const refreshAnalytics = useProgressStore((s) => s.refreshAnalytics);
  const setActiveTab = useProgressStore((s) => s.setActiveTab);
  const setPeriodPreset = useProgressStore((s) => s.setPeriodPreset);
  const setCustomDateRange = useProgressStore((s) => s.setCustomDateRange);
  const setReportDateKey = useProgressStore((s) => s.setReportDateKey);
  const setReportWeekDateKey = useProgressStore((s) => s.setReportWeekDateKey);
  const setReportMonthKey = useProgressStore((s) => s.setReportMonthKey);
  const setSubjectSortBy = useProgressStore((s) => s.setSubjectSortBy);
  const setSubjectSearchQuery = useProgressStore((s) => s.setSubjectSearchQuery);
  const setSubjectCategoryFilter = useProgressStore(
    (s) => s.setSubjectCategoryFilter,
  );
  const setSelectedSubjectIdFilter = useProgressStore(
    (s) => s.setSelectedSubjectIdFilter,
  );

  // Initial load
  useEffect(() => {
    void loadProgressAnalytics();
  }, [loadProgressAnalytics]);

  // Sync tab & query params from route
  useEffect(() => {
    const routeTab = resolveTabFromPathname(location.pathname);
    setActiveTab(routeTab);
    if (routeTab === 'reports' && periodPreset !== 'custom') {
      setPeriodPreset('custom');
    }

    const dateParam = searchParams.get('date');
    if (dateParam && isValidDateKey(dateParam)) {
      setReportDateKey(dateParam);
      setReportWeekDateKey(dateParam);
    }

    const subjectIdParam = searchParams.get('subjectId');
    if (subjectIdParam) {
      setSelectedSubjectIdFilter(subjectIdParam);
    } else {
      setSelectedSubjectIdFilter('all');
    }
  }, [
    location.pathname,
    searchParams,
    periodPreset,
    setActiveTab,
    setPeriodPreset,
    setReportDateKey,
    setReportWeekDateKey,
    setSelectedSubjectIdFilter,
  ]);

  function handleSelectTab(nextTab: AnalyticsReportTab) {
    setActiveTab(nextTab);
    if (nextTab === 'reports') {
      setPeriodPreset('custom');
    }
    const targetRoute = resolveRouteForTab(nextTab);
    if (location.pathname !== targetRoute) {
      navigate(targetRoute);
    }
  }

  function handleClearSubjectFilter() {
    setSelectedSubjectIdFilter('all');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('subjectId');
    setSearchParams(nextParams);
  }

  if (status === 'loading' && !snapshot) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </PageContainer>
    );
  }

  if (!snapshot) {
    return null;
  }

  return (
    <PageContainer
      data-testid="progress-dashboard-page"
      className="flex flex-col gap-8"
    >
      {/* 1. Page Header, Report Tabs & Period Controls */}
      <ProgressHeaderControls
        activeTab={activeTab}
        periodPreset={periodPreset}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        resolvedRange={snapshot.range}
        onSelectTab={handleSelectTab}
        onSelectPreset={setPeriodPreset}
        onChangeCustomRange={setCustomDateRange}
        onRefresh={() => void refreshAnalytics()}
        onStartFocus={() => navigate(ROUTES.focus)}
      />

      {/* 2. Honest Empty State Callout when no historical or period activity exists */}
      {!snapshot.hasAnyHistoricalData ? (
        <div data-testid="progress-empty-no-history">
          <EmptyState
            icon={<BarChart3 className="size-6" />}
            title={t('progress.empty.noHistoryTitle')}
            description={t('progress.empty.noHistoryDescription')}
            primaryAction={
              <Button
                type="button"
                size="sm"
                leadingIcon={<Flame className="size-4" />}
                onClick={() => navigate(ROUTES.focus)}
              >
                {t('progress.action.startFocus')}
              </Button>
            }
            secondaryAction={
              <Button
                type="button"
                variant="outline"
                size="sm"
                leadingIcon={<Calendar className="size-4" />}
                onClick={() => navigate(ROUTES.timetable)}
              >
                {t('progress.action.openTimetable')}
              </Button>
            }
          />
        </div>
      ) : !snapshot.hasPeriodActivity ? (
        <div data-testid="progress-empty-no-period-activity">
          <EmptyState
            icon={<BarChart3 className="size-6" />}
            title={t('progress.empty.noPeriodActivityTitle')}
            description={t('progress.empty.noPeriodActivityDescription')
              .replace('{start}', snapshot.range.startDate)
              .replace('{end}', snapshot.range.endDate)}
            primaryAction={
              <Button
                type="button"
                size="sm"
                onClick={() => setPeriodPreset('last_30_days')}
              >
                {t('progress.period.last_30_days')}
              </Button>
            }
            secondaryAction={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate(ROUTES.focus)}
              >
                {t('progress.action.startFocus')}
              </Button>
            }
          />
        </div>
      ) : null}

      {/* 3. Always show the 6 Main KPI Cards so metrics are transparent in all views */}
      <ProgressKpiGrid
        kpis={snapshot.kpis}
        onConfigureGoals={() => navigate(`${ROUTES.onboarding}?mode=edit`)}
      />

      {/* 4. View-Specific Content based on Active Tab */}
      {activeTab === 'daily' ? (
        <DailyReportSection
          report={snapshot.dailyReport}
          referenceDateKey={snapshot.range.referenceDate}
          onChangeDate={setReportDateKey}
        />
      ) : activeTab === 'weekly' ? (
        <WeeklyReportSection
          report={snapshot.weeklyReport}
          referenceDateKey={snapshot.range.referenceDate}
          onChangeWeekDate={setReportWeekDateKey}
        />
      ) : activeTab === 'monthly' ? (
        <MonthlyReportSection
          report={snapshot.monthlyReport}
          referenceDateKey={snapshot.range.referenceDate}
          onChangeMonthKey={setReportMonthKey}
        />
      ) : activeTab === 'subjects' ? (
        <SubjectAnalyticsSection
          items={snapshot.subjectAnalytics}
          sortBy={subjectSortBy}
          searchQuery={subjectSearchQuery}
          categoryFilter={subjectCategoryFilter}
          selectedSubjectId={selectedSubjectIdFilter}
          onChangeSortBy={setSubjectSortBy}
          onChangeSearchQuery={setSubjectSearchQuery}
          onChangeCategoryFilter={setSubjectCategoryFilter}
          onClearSubjectFilter={handleClearSubjectFilter}
        />
      ) : (
        /* Overview & Custom Reports Tab */
        <div className="flex flex-col gap-8">
          <PlannedVsActualSection plannedVsActual={snapshot.plannedVsActual} />

          <ProductivityChartsSection
            dailyItems={snapshot.plannedVsActual.dailyBreakdown}
            subjectAnalytics={snapshot.subjectAnalytics}
            weekdayProductivity={snapshot.weekdayProductivity}
            studyPeriodDistribution={snapshot.studyPeriodDistribution}
            heatmapCells={snapshot.heatmapCells}
          />

          <ProductivityInsightsSection insights={snapshot.insights} />

          <GoalProgressSection goalProgress={snapshot.goalProgress} />

          <SubjectAnalyticsSection
            items={snapshot.subjectAnalytics}
            sortBy={subjectSortBy}
            searchQuery={subjectSearchQuery}
            categoryFilter={subjectCategoryFilter}
            selectedSubjectId={selectedSubjectIdFilter}
            onChangeSortBy={setSubjectSortBy}
            onChangeSearchQuery={setSubjectSearchQuery}
            onChangeCategoryFilter={setSubjectCategoryFilter}
            onClearSubjectFilter={handleClearSubjectFilter}
          />

          <PracticeAnalyticsSection />

          <ProgressRevisionAnalyticsSection
            periodStartDateKey={snapshot.range.startDate}
            periodEndDateKey={snapshot.range.endDate}
          />

          <ProgressGamificationAnalyticsSection />
        </div>
      )}
    </PageContainer>
  );
}
