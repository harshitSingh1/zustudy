import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, UserCheck } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { PlanGenerationSection } from '@/features/planner/components/PlanGenerationSection';
import { PlannerOverviewHeader } from '@/features/planner/components/PlannerOverviewHeader';
import { PlannerSettingsSection } from '@/features/planner/components/PlannerSettingsSection';
import { ScheduleOptimizationSection } from '@/features/planner/components/ScheduleOptimizationSection';
import { PlannerRevisionSection } from '@/features/revision/components/PlannerRevisionSection';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { calculateRangeAvailability } from '@/services/planner/availabilityCalculator';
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
  const recoveryProposalsPreview = usePlannerStore((s) => s.recoveryProposalsPreview);
  const generateBulkRecovery = usePlannerStore((s) => s.generateBulkRecovery);
  const toggleRecoveryProposalSelection = usePlannerStore((s) => s.toggleRecoveryProposalSelection);
  const confirmRecoveryProposals = usePlannerStore((s) => s.confirmRecoveryProposals);
  const clearRecoveryPreview = usePlannerStore((s) => s.clearRecoveryPreview);
  const profileAvailabilityChange = usePlannerStore(
    (s) => s.profileAvailabilityChange,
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

    if (queryTab) {
      if (
        (['generate', 'optimize', 'recovery', 'settings'] as string[]).includes(queryTab)
      ) {
        setActiveTab(queryTab);
      }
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
    activeTab,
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
          replaceExistingGenerated: false,
          protectManualSessions: requestDraft.protectManualSessions,
          dailyTargetMinutesOverride: requestDraft.dailyStudyTargetMinutes,
        },
      ),
    [
      requestDraft.startDate,
      requestDraft.endDate,
      requestDraft.preferredPeriods,
      requestDraft.minimumGapMinutes,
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

  const [previewScrollRequest, setPreviewScrollRequest] = useState(0);
  const lastHandledPreviewScrollRef = useRef(0);

  function scrollToMainTabSection() {
    setTimeout(() => {
      const el = document.getElementById('planner-main-tab-section');
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  }

  function scrollToPreviewPanel(): boolean {
    const el = document.getElementById('planner-preview-panel');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    }
    return false;
  }

  useEffect(() => {
    if (
      previewScrollRequest === 0 ||
      previewScrollRequest === lastHandledPreviewScrollRef.current
    ) {
      return;
    }
    if (activeTab !== 'generate') return;

    if (scrollToPreviewPanel()) {
      lastHandledPreviewScrollRef.current = previewScrollRequest;
      return;
    }

    if (activeSubjects.length === 0) {
      lastHandledPreviewScrollRef.current = previewScrollRequest;
      scrollToMainTabSection();
    }
  }, [
    previewScrollRequest,
    proposedPlan?.batchId,
    activeTab,
    activeSubjects.length,
  ]);

  function handlePrimaryGenerateAction() {
    setActiveTab('generate');
    generatePreviewPlan();
    setPreviewScrollRequest((count) => count + 1);
  }

  function handleGeneratePreviewAction() {
    generatePreviewPlan();
    setPreviewScrollRequest((count) => count + 1);
  }

  function handlePrimaryOptimizeAction() {
    setActiveTab('optimize');
    runScheduleOptimization();
    scrollToMainTabSection();
  }

  function handleScrollToPreview() {
    if (scrollToPreviewPanel()) return;
    if (proposedPlan) {
      setActiveTab('generate');
      setPreviewScrollRequest((count) => count + 1);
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
            dailyTargetMinutes={dailyTargetMinutes}
            weeklyTargetMinutes={weeklyTargetMinutes}
            hasActivePreview={Boolean(proposedPlan || optimizationResult)}
            activeTab={activeTab}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              scrollToMainTabSection();
            }}
            onGeneratePlanClick={handlePrimaryGenerateAction}
            onOptimizeClick={handlePrimaryOptimizeAction}
            onScrollToPreview={handleScrollToPreview}
          />

          {profileAvailabilityChange?.hasDivergence && (
            <div
              data-testid="planner-profile-divergence-banner"
              className="flex flex-col justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 sm:flex-row sm:items-center"
            >
              <div className="flex flex-col gap-0.5">
                <p className="text-xs font-bold text-foreground">
                  Academic Profile Updated ({profileAvailabilityChange.profileDailyGoalMinutes}m daily goal)
                </p>
                <p className="text-xs text-foreground-soft">
                  Your daily study availability or active subjects changed since your last study plan ({profileAvailabilityChange.plannedDailyMinutesToday}m). Regenerate your plan to rebalance subject targets.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                data-testid="planner-regenerate-from-divergence"
                onClick={handlePrimaryGenerateAction}
              >
                Regenerate Plan
              </Button>
            </div>
          )}

          {/* Smart Revision & Spaced-Repetition Planner Recommendations (Only shown when due/overdue items exist) */}
          <PlannerRevisionSection />

          {/* Main Tab Content */}
          <div id="planner-main-tab-section" className="scroll-mt-20">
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
                  onGeneratePreview={handleGeneratePreviewAction}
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
              <section
                data-testid="planner-recovery-section"
                className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-foreground">
                      {t('planner.tabs.recovery')}
                    </h2>
                    <p className="text-sm text-foreground-soft">
                      Review a proposed schedule for missed study sessions before applying changes.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    data-testid="planner-generate-recovery"
                    onClick={() => generateBulkRecovery()}
                  >
                    Find missed sessions
                  </Button>
                </div>
                {recoveryProposalsPreview !== null && (
                  <div className="flex flex-col gap-3">
                    {recoveryProposalsPreview.length === 0 ? (
                      <p className="text-sm text-foreground-soft">
                        No missed sessions need rescheduling.
                      </p>
                    ) : (
                      recoveryProposalsPreview.map((proposal) => (
                        <label key={proposal.id} className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm">
                          <input
                            type="checkbox"
                            checked={proposal.selected}
                            onChange={() => toggleRecoveryProposalSelection(proposal.id)}
                            className="size-4"
                          />
                          <span className="text-foreground">
                            <span className="font-semibold">{proposal.missedCandidate.subjectName}</span>
                            <span className="ml-2 text-foreground-soft">{proposal.missedCandidate.originalDate}</span>
                            <span className="block text-xs text-foreground-soft">{proposal.explanation}</span>
                          </span>
                        </label>
                      ))
                    )}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={!recoveryProposalsPreview.some((proposal) => proposal.selected)}
                        data-testid="planner-apply-recovery"
                        onClick={() => void confirmRecoveryProposals()}
                      >
                        Apply selected recovery plan
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearRecoveryPreview}
                      >
                        Discard preview
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            ) : (
              <PlannerSettingsSection
                preferences={preferences}
                onSavePreferences={savePreferences}
              />
            )}
          </div>
        </>
      )}
    </PageContainer>
  );
}
