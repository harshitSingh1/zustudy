import { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, UserCheck } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { MissedSessionRecoverySection } from '@/features/planner/components/MissedSessionRecoverySection';
import { PlanGenerationSection } from '@/features/planner/components/PlanGenerationSection';
import { PlannerOverviewHeader } from '@/features/planner/components/PlannerOverviewHeader';
import { PlannerSettingsSection } from '@/features/planner/components/PlannerSettingsSection';
import { ScheduleOptimizationSection } from '@/features/planner/components/ScheduleOptimizationSection';
import { PlannerRevisionSection } from '@/features/revision/components/PlannerRevisionSection';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { calculateRangeAvailability } from '@/services/planner/availabilityCalculator';
import { computeMissedSessionRecoveryOverview } from '@/services/planner/missedSessionRecovery';
import { scoreSubjectsForPlanning } from '@/services/planner/subjectPriorityScorer';
import {
  addDaysToDateKey,
  expandBlocksForDateRange,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { resolveAuthoritativeStudyTargets } from '@/services/student/canonicalStudentService';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { type PlannerTabKey, usePlannerStore } from '@/store/usePlannerStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';

export function StudyPlannerPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const status = usePlannerStore((s) => s.status);
  const activeTab = usePlannerStore((s) => s.activeTab);
  const preferences = usePlannerStore((s) => s.preferences);
  const requestDraft = usePlannerStore((s) => s.requestDraft);
  const proposedPlan = usePlannerStore((s) => s.proposedPlan);
  const optimizationResult = usePlannerStore((s) => s.optimizationResult);
  const recoveryProposalsPreview = usePlannerStore(
    (s) => s.recoveryProposalsPreview,
  );

  const loadPlanner = usePlannerStore((s) => s.loadPlanner);
  const setActiveTab = usePlannerStore((s) => s.setActiveTab);
  const updateRequestDraft = usePlannerStore((s) => s.updateRequestDraft);
  const setHorizonPreset = usePlannerStore((s) => s.setHorizonPreset);
  const savePreferences = usePlannerStore((s) => s.savePreferences);
  const generatePreviewPlan = usePlannerStore((s) => s.generatePreviewPlan);
  const toggleProposedSessionSelection = usePlannerStore(
    (s) => s.toggleProposedSessionSelection,
  );
  const removeProposedSession = usePlannerStore((s) => s.removeProposedSession);
  const toggleProposedSessionLock = usePlannerStore(
    (s) => s.toggleProposedSessionLock,
  );
  const updateProposedSessionTime = usePlannerStore(
    (s) => s.updateProposedSessionTime,
  );
  const excludeSubjectFromPreview = usePlannerStore(
    (s) => s.excludeSubjectFromPreview,
  );
  const acceptProposedPlan = usePlannerStore((s) => s.acceptProposedPlan);
  const rejectProposedPlan = usePlannerStore((s) => s.rejectProposedPlan);

  const runScheduleOptimization = usePlannerStore(
    (s) => s.runScheduleOptimization,
  );
  const toggleOptimizationChangeSelection = usePlannerStore(
    (s) => s.toggleOptimizationChangeSelection,
  );
  const acceptOptimizationChanges = usePlannerStore(
    (s) => s.acceptOptimizationChanges,
  );
  const rejectOptimizationChanges = usePlannerStore(
    (s) => s.rejectOptimizationChanges,
  );

  const proposeSingleRecovery = usePlannerStore((s) => s.proposeSingleRecovery);
  const generateBulkRecovery = usePlannerStore((s) => s.generateBulkRecovery);
  const toggleRecoveryProposalSelection = usePlannerStore(
    (s) => s.toggleRecoveryProposalSelection,
  );
  const confirmRecoveryProposals = usePlannerStore(
    (s) => s.confirmRecoveryProposals,
  );
  const clearRecoveryPreview = usePlannerStore((s) => s.clearRecoveryPreview);
  const skipMissedSession = usePlannerStore((s) => s.skipMissedSession);
  const dismissMissedSession = usePlannerStore((s) => s.dismissMissedSession);

  const profile = useOnboardingStore((s) => s.profile);
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const masterBlocks = useTimetableStore((s) => s.masterBlocks);

  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);

  useEffect(() => {
    void loadPlanner();
  }, [loadPlanner]);

  // Synchronize URL search parameters (?tab=..., ?subjectId=...)
  useEffect(() => {
    if (status !== 'ready') return;

    const queryTab = searchParams.get('tab') as PlannerTabKey | null;
    const querySubjectId = searchParams.get('subjectId');

    if (
      queryTab &&
      (['generate', 'optimize', 'recovery', 'settings'] as string[]).includes(
        queryTab,
      )
    ) {
      setActiveTab(queryTab);
    }

    if (querySubjectId) {
      const currentIds = new Set(requestDraft.includedSubjectIds);
      if (!currentIds.has(querySubjectId)) {
        currentIds.add(querySubjectId);
        updateRequestDraft({ includedSubjectIds: Array.from(currentIds) });
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('subjectId');
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    status,
    searchParams,
    setSearchParams,
    setActiveTab,
    requestDraft.includedSubjectIds,
    updateRequestDraft,
  ]);

  const activeSubjects = useMemo(
    () => subjectsWithMetrics.filter((s) => s.subject.isActive),
    [subjectsWithMetrics],
  );

  const rangeAvailability = useMemo(
    () =>
      calculateRangeAvailability(
        requestDraft.startDate,
        requestDraft.endDate,
        profile,
        masterBlocks,
        {
          todayKey,
          preferredPeriods: requestDraft.preferredPeriods,
          minimumGapMinutes: requestDraft.minimumGapMinutes,
          replaceExistingGenerated: requestDraft.replaceExistingGenerated,
          protectManualSessions: requestDraft.protectManualSessions,
          dailyTargetMinutesOverride: requestDraft.dailyStudyTargetMinutes,
        },
      ),
    [
      requestDraft.startDate,
      requestDraft.endDate,
      requestDraft.preferredPeriods,
      requestDraft.minimumGapMinutes,
      requestDraft.replaceExistingGenerated,
      requestDraft.protectManualSessions,
      requestDraft.dailyStudyTargetMinutes,
      profile,
      masterBlocks,
      todayKey,
    ],
  );

  const periodOccurrences = useMemo(
    () =>
      expandBlocksForDateRange(
        masterBlocks,
        requestDraft.startDate,
        requestDraft.endDate,
      ).filter((o) => o.status !== 'skipped'),
    [masterBlocks, requestDraft.startDate, requestDraft.endDate],
  );

  // 7-day saved occurrences for the weekly study plan strip
  const weeklyOccurrences = useMemo(
    () =>
      expandBlocksForDateRange(
        masterBlocks,
        requestDraft.startDate,
        addDaysToDateKey(requestDraft.startDate, 6),
      ).filter((o) => o.status !== 'skipped'),
    [masterBlocks, requestDraft.startDate],
  );

  const priorityBreakdowns = useMemo(() => {
    const includedSet = new Set(requestDraft.includedSubjectIds);
    const filteredSubjects = activeSubjects.filter(
      (s) => includedSet.size === 0 || includedSet.has(s.subject.id),
    );
    const activeDaysCount = Math.max(
      1,
      rangeAvailability.filter((d) => d.isAvailableDay).length,
    );
    return scoreSubjectsForPlanning(
      filteredSubjects,
      profile,
      periodOccurrences,
      activeDaysCount,
      requestDraft.startDate,
    );
  }, [
    activeSubjects,
    requestDraft.includedSubjectIds,
    requestDraft.startDate,
    rangeAvailability,
    profile,
    periodOccurrences,
  ]);

  const recoveryOverview = useMemo(
    () =>
      computeMissedSessionRecoveryOverview(
        masterBlocks,
        subjectsWithMetrics,
        profile,
        todayKey,
      ),
    [masterBlocks, subjectsWithMetrics, profile, todayKey],
  );

  const totalAvailableMinutes = useMemo(
    () => rangeAvailability.reduce((sum, d) => sum + d.freeStudyMinutes, 0),
    [rangeAvailability],
  );

  const totalPlannedMinutes = useMemo(
    () => periodOccurrences.reduce((sum, o) => sum + o.plannedMinutes, 0),
    [periodOccurrences],
  );

  const totalPeriodTargetMinutes = useMemo(
    () => rangeAvailability.reduce((sum, d) => sum + d.dailyTargetMinutes, 0),
    [rangeAvailability],
  );

  const unallocatedTargetMinutes = Math.max(
    0,
    totalPeriodTargetMinutes - totalPlannedMinutes,
  );

  const consistencyGoals = useConsistencyStore((s) => s.goals);
  const authoritativeTargets = resolveAuthoritativeStudyTargets({
    profile,
    goals: consistencyGoals,
    explicitDailyOverride: requestDraft.dailyStudyTargetMinutes || undefined,
  });
  const dailyTargetMinutes = authoritativeTargets.dailyTargetMinutes;
  const weeklyTargetMinutes = authoritativeTargets.weeklyTargetMinutes;

  function handlePrimaryGenerateAction() {
    setActiveTab('generate');
    generatePreviewPlan();
    setTimeout(() => {
      handleScrollToPreview();
    }, 60);
  }

  function handlePrimaryOptimizeAction() {
    setActiveTab('optimize');
    runScheduleOptimization();
  }

  function handlePrimaryRecoverAction() {
    setActiveTab('recovery');
  }

  function handleScrollToPreview() {
    const el = document.getElementById('planner-preview-panel');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      {status === 'loading' && activeSubjects.length === 0 ? (
        <div className="flex flex-col gap-4" aria-label={t('ui.loading')}>
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      ) : (
        <>
          <PlannerOverviewHeader
            studentName={profile.displayName || profile.fullName}
            startDate={requestDraft.startDate}
            endDate={requestDraft.endDate}
            totalAvailableMinutes={totalAvailableMinutes}
            totalPlannedMinutes={totalPlannedMinutes}
            plannedSessionsCount={weeklyOccurrences.length}
            unallocatedTargetMinutes={unallocatedTargetMinutes}
            includedSubjectsCount={requestDraft.includedSubjectIds.length}
            activeSubjectsCount={activeSubjects.length}
            generatedPreviewCount={
              proposedPlan
                ? proposedPlan.proposedSessions.filter((s) => s.selected).length
                : 0
            }
            warningsCount={proposedPlan?.warnings.length ?? 0}
            overdueCount={recoveryOverview.totalOverdueCount}
            dailyTargetMinutes={dailyTargetMinutes}
            weeklyTargetMinutes={weeklyTargetMinutes}
            hasActivePreview={Boolean(
              proposedPlan || optimizationResult || recoveryProposalsPreview,
            )}
            activeTab={activeTab}
            onSelectTab={(tab) => setActiveTab(tab)}
            onGeneratePlanClick={handlePrimaryGenerateAction}
            onOptimizeClick={handlePrimaryOptimizeAction}
            onRecoverClick={handlePrimaryRecoverAction}
            onScrollToPreview={handleScrollToPreview}
          />

          {/* Smart Revision & Spaced-Repetition Planner Recommendations (Only shown when due/overdue items exist) */}
          <PlannerRevisionSection />

          {/* Main Tab Content */}
          {activeTab === 'generate' ? (
            activeSubjects.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="size-6" />}
                title={t('planner.empty.noSubjectsTitle')}
                description={t('planner.empty.noSubjectsDesc')}
                primaryAction={
                  <Button
                    type="button"
                    size="sm"
                    data-testid="planner-empty-go-subjects"
                    leadingIcon={<BookOpen className="size-4" />}
                    onClick={() => navigate(ROUTES.subjects)}
                  >
                    {t('planner.empty.goToSubjects')}
                  </Button>
                }
                secondaryAction={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leadingIcon={<UserCheck className="size-4" />}
                    onClick={() => navigate(`${ROUTES.onboarding}?mode=edit`)}
                  >
                    {t('planner.empty.goToOnboarding')}
                  </Button>
                }
              />
            ) : (
              <PlanGenerationSection
                requestDraft={requestDraft}
                subjectsWithMetrics={subjectsWithMetrics}
                priorityBreakdowns={priorityBreakdowns}
                savedOccurrences={weeklyOccurrences}
                proposedPlan={proposedPlan}
                onUpdateDraft={updateRequestDraft}
                onSelectHorizonPreset={(preset) => setHorizonPreset(preset)}
                onGeneratePreview={() => generatePreviewPlan()}
                onToggleSessionSelection={toggleProposedSessionSelection}
                onRemoveSession={removeProposedSession}
                onToggleSessionLock={toggleProposedSessionLock}
                onUpdateSessionTime={updateProposedSessionTime}
                onExcludeSubjectFromPreview={(subId) =>
                  excludeSubjectFromPreview(subId)
                }
                onAcceptPlan={() => acceptProposedPlan()}
                onRejectPlan={rejectProposedPlan}
              />
            )
          ) : activeTab === 'optimize' ? (
            <ScheduleOptimizationSection
              optimizationResult={optimizationResult}
              protectManualDefault={preferences.protectManualSessions}
              onRunOptimization={(protectManualOverride) =>
                runScheduleOptimization(protectManualOverride)
              }
              onToggleChangeSelection={toggleOptimizationChangeSelection}
              onAcceptOptimization={() => acceptOptimizationChanges()}
              onDiscardOptimization={rejectOptimizationChanges}
            />
          ) : activeTab === 'recovery' ? (
            <MissedSessionRecoverySection
              recoveryOverview={recoveryOverview}
              recoveryProposalsPreview={recoveryProposalsPreview}
              todayKey={todayKey}
              onProposeSingleRecovery={(candidate, strategy, targetDate) =>
                proposeSingleRecovery(candidate, strategy, targetDate)
              }
              onGenerateBulkRecovery={() => generateBulkRecovery()}
              onToggleProposalSelection={toggleRecoveryProposalSelection}
              onConfirmRecoveryProposals={() => confirmRecoveryProposals()}
              onClearRecoveryPreview={clearRecoveryPreview}
              onSkipMissedSession={skipMissedSession}
              onDismissMissedSession={dismissMissedSession}
            />
          ) : (
            <PlannerSettingsSection
              preferences={preferences}
              onSavePreferences={savePreferences}
            />
          )}
        </>
      )}
    </PageContainer>
  );
}
