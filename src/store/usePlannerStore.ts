import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  computeMissedSessionRecoveryOverview,
  generateBulkRecoveryPreview,
  proposeRecoveryForCandidate,
} from '@/services/planner/missedSessionRecovery';
import { generateStudyPlan } from '@/services/planner/scheduleGenerator';
import {
  analyzeAndOptimizeSchedule,
  computeOptimizedPreviewOccurrences,
} from '@/services/planner/scheduleOptimizer';
import {
  goalsStore,
  onboardingProfileStore,
  plannerPreferencesStore,
  plannerRepository,
} from '@/services/repositories';
import { buildDefaultPlannerPreferences } from '@/services/repositories/local/localPlannerRepository';
import {
  resolveAuthoritativeStudyTargets,
  synchronizeStudyTargetsInStores,
} from '@/services/student/canonicalStudentService';
import { syncEngine } from '@/services/sync/syncEngine';
import {
  addDaysToDateKey,
  calculateDurationMinutes,
  formatLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type {
  MissedSessionCandidate,
  PlannerPreferences,
  PlanningHorizonPreset,
  PlanningRequest,
  ProposedSchedulePlan,
  ProposedStudySession,
  RecoverySessionProposal,
  RecoveryStrategy,
  ScheduleOptimizationResult,
} from '@/types/domain';

export type PlannerTabKey = 'generate' | 'optimize' | 'recovery' | 'settings';
export type PlannerStoreStatus = 'idle' | 'loading' | 'ready' | 'error';

function recomputeProposedPlanTotals(
  current: ProposedSchedulePlan,
  updatedSessions: ProposedStudySession[],
): ProposedSchedulePlan {
  const totalProposedNewMinutes = updatedSessions
    .filter((s) => s.selected)
    .reduce((sum, s) => sum + s.plannedMinutes, 0);
  const totalPlannedMinutesAfterSave =
    current.totalExistingKeptMinutes + totalProposedNewMinutes;

  const subjectAllocations = current.subjectAllocations.map((alloc) => {
    const subjectProposed = updatedSessions.filter(
      (s) => s.subjectId === alloc.subjectId && s.selected,
    );
    const proposedNewMinutes = subjectProposed.reduce(
      (sum, s) => sum + s.plannedMinutes,
      0,
    );
    const topicsSet = new Set<string>();
    for (const s of subjectProposed) {
      if (s.topicTitle) {
        topicsSet.add(s.topicTitle);
      }
    }
    return {
      ...alloc,
      proposedNewMinutes,
      totalAllocatedMinutes: alloc.existingKeptMinutes + proposedNewMinutes,
      sessionsCount: subjectProposed.length,
      topicsCovered: Array.from(topicsSet),
    };
  });

  return {
    ...current,
    proposedSessions: updatedSessions,
    subjectAllocations,
    totalProposedNewMinutes,
    totalPlannedMinutesAfterSave,
    unallocatedTargetMinutes: Math.max(
      0,
      current.totalTargetMinutes - totalPlannedMinutesAfterSave,
    ),
  };
}

export function resolveHorizonDates(
  preset: PlanningHorizonPreset,
  todayKey: string,
  currentStart?: string,
  currentEnd?: string,
): { startDate: string; endDate: string } {
  switch (preset) {
    case 'today':
      return { startDate: todayKey, endDate: todayKey };
    case 'tomorrow': {
      const tomorrow = addDaysToDateKey(todayKey, 1);
      return { startDate: tomorrow, endDate: tomorrow };
    }
    case 'custom':
      return {
        startDate: currentStart && currentStart >= todayKey ? currentStart : todayKey,
        endDate:
          currentEnd && currentEnd >= (currentStart || todayKey)
            ? currentEnd
            : addDaysToDateKey(todayKey, 6),
      };
    case 'next_7_days':
    default:
      return {
        startDate: todayKey,
        endDate: addDaysToDateKey(todayKey, 6),
      };
  }
}

async function syncAllStoresAfterPlannerSave() {
  await useTimetableStore.getState().loadTimetable();
  if (useDashboardStore.getState().status !== 'idle') {
    await useDashboardStore.getState().loadDashboard();
  }
  if (useSubjectStore.getState().status !== 'idle') {
    await useSubjectStore.getState().loadSubjects();
  }
}

interface PlannerStoreState {
  status: PlannerStoreStatus;
  activeTab: PlannerTabKey;
  preferences: PlannerPreferences;
  requestDraft: PlanningRequest;
  proposedPlan: ProposedSchedulePlan | null;
  optimizationResult: ScheduleOptimizationResult | null;
  recoveryProposalsPreview: RecoverySessionProposal[] | null;
  error: string | null;

  loadPlanner: (referenceDate?: Date) => Promise<void>;
  setActiveTab: (tab: PlannerTabKey) => void;
  updateRequestDraft: (updates: Partial<PlanningRequest>) => void;
  setHorizonPreset: (preset: PlanningHorizonPreset, referenceDate?: Date) => void;
  savePreferences: (updates: Partial<PlannerPreferences>) => Promise<void>;
  toggleSubjectInNextPlan: (subjectId: string, included: boolean) => Promise<void>;

  generatePreviewPlan: (referenceDate?: Date) => ProposedSchedulePlan;
  toggleProposedSessionSelection: (sessionId: string) => void;
  removeProposedSession: (sessionId: string) => void;
  toggleProposedSessionLock: (sessionId: string) => void;
  updateProposedSessionTime: (
    sessionId: string,
    newDate: string,
    newStartTime: string,
    newEndTime: string,
  ) => void;
  excludeSubjectFromPreview: (subjectId: string, referenceDate?: Date) => void;
  acceptProposedPlan: (referenceDate?: Date) => Promise<void>;
  rejectProposedPlan: () => void;

  runScheduleOptimization: (
    protectManualOverride?: boolean,
    referenceDate?: Date,
  ) => ScheduleOptimizationResult;
  toggleOptimizationChangeSelection: (changeId: string) => void;
  acceptOptimizationChanges: () => Promise<void>;
  rejectOptimizationChanges: () => void;

  proposeSingleRecovery: (
    candidate: MissedSessionCandidate,
    strategy: RecoveryStrategy,
    targetDate?: string,
    referenceDate?: Date,
  ) => RecoverySessionProposal | null;
  generateBulkRecovery: (referenceDate?: Date) => RecoverySessionProposal[];
  toggleRecoveryProposalSelection: (proposalId: string) => void;
  confirmRecoveryProposals: (
    proposalsToApply?: RecoverySessionProposal[],
  ) => Promise<void>;
  clearRecoveryPreview: () => void;
  skipMissedSession: (candidate: MissedSessionCandidate) => Promise<void>;
  dismissMissedSession: (candidate: MissedSessionCandidate) => Promise<void>;
  resetStoreForTests: (referenceDate?: Date) => void;
}

function buildInitialRequestDraft(
  prefs: PlannerPreferences,
  activeSubjectIds: string[],
  todayKey: string,
): PlanningRequest {
  const { startDate, endDate } = resolveHorizonDates(prefs.horizonPreset, todayKey);
  const excludedSet = new Set(prefs.excludedSubjectIds);
  const includedSubjectIds = activeSubjectIds.filter((id) => !excludedSet.has(id));

  return {
    horizonPreset: prefs.horizonPreset,
    startDate,
    endDate,
    includedSubjectIds:
      includedSubjectIds.length > 0 ? includedSubjectIds : activeSubjectIds,
    includeRevisionSessions: true,
    includeNeedsRevisionTopics: prefs.includeNeedsRevisionTopics,
    dailyStudyTargetMinutes: prefs.defaultDailyTargetMinutes,
    preferredSessionDurationMinutes: prefs.preferredSessionDurationMinutes,
    breakDurationMinutes: prefs.breakDurationMinutes,
    minimumGapMinutes: prefs.minimumGapMinutes,
    maxConsecutiveStudyMinutes: prefs.maxConsecutiveStudyMinutes,
    preferredPeriods: [...prefs.preferredPeriods],
    maxSubjectsPerDay: prefs.maxSubjectsPerDay,
    revisionFrequency: prefs.revisionFrequency,
    replaceExistingGenerated: prefs.autoRefreshGeneratedInPreview,
    protectManualSessions: prefs.protectManualSessions,
  };
}

const defaultPrefs = buildDefaultPlannerPreferences(DEMO_USER_ID);
const initialTodayKey = formatLocalDateKey(new Date());

export const usePlannerStore = create<PlannerStoreState>()((set, get) => ({
  status: 'idle',
  activeTab: 'generate',
  preferences: defaultPrefs,
  requestDraft: buildInitialRequestDraft(defaultPrefs, [], initialTodayKey),
  proposedPlan: null,
  optimizationResult: null,
  recoveryProposalsPreview: null,
  error: null,

  async loadPlanner(referenceDate = new Date()) {
    set({ status: 'loading', error: null });
    try {
      const onboardingState = useOnboardingStore.getState();
      if (onboardingState.status === 'idle') {
        await onboardingState.load();
      }
      const subjectState = useSubjectStore.getState();
      if (subjectState.status === 'idle') {
        await subjectState.loadSubjects();
      }
      const timetableState = useTimetableStore.getState();
      if (timetableState.status === 'idle') {
        await timetableState.loadTimetable();
      }

      const profile = useOnboardingStore.getState().profile;
      const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;
      const storedPrefs = await plannerRepository.getPreferences(DEMO_USER_ID, profile);
      const userGoals = (goalsStore.read() ?? []).filter(
        (g) =>
          g.userId === DEMO_USER_ID ||
          (profile?.userId && g.userId === profile.userId),
      );
      const authoritativeTargets = resolveAuthoritativeStudyTargets({
        profile,
        goals: userGoals,
        plannerPreferences: storedPrefs,
      });

      const prefs: PlannerPreferences =
        storedPrefs.defaultDailyTargetMinutes !== authoritativeTargets.dailyTargetMinutes
          ? await plannerRepository.savePreferences(
              {
                defaultDailyTargetMinutes: Math.max(
                  30,
                  Math.min(960, authoritativeTargets.dailyTargetMinutes),
                ),
              },
              DEMO_USER_ID,
              profile,
            )
          : storedPrefs;

      const activeSubjectIds = subjectsWithMetrics
        .filter((s) => s.subject.isActive)
        .map((s) => s.subject.id);

      const todayKey = formatLocalDateKey(referenceDate);
      const currentDraft = get().requestDraft;
      const excludedSet = new Set(prefs.excludedSubjectIds);
      const nextIncludedIds = activeSubjectIds.filter((id) => !excludedSet.has(id));

      const { startDate, endDate } = resolveHorizonDates(
        prefs.horizonPreset,
        todayKey,
        currentDraft.startDate,
        currentDraft.endDate,
      );

      set({
        status: 'ready',
        preferences: prefs,
        requestDraft: {
          ...buildInitialRequestDraft(prefs, activeSubjectIds, todayKey),
          startDate,
          endDate,
          includedSubjectIds: nextIncludedIds,
        },
        error: null,
      });
    } catch {
      set({ status: 'error', error: 'errors.storage' });
    }
  },

  setActiveTab(activeTab) {
    set({ activeTab });
  },

  updateRequestDraft(updates) {
    set((state) => ({
      requestDraft: {
        ...state.requestDraft,
        ...updates,
      },
    }));
  },

  setHorizonPreset(preset, referenceDate = new Date()) {
    const todayKey = formatLocalDateKey(referenceDate);
    const current = get().requestDraft;
    const { startDate, endDate } = resolveHorizonDates(
      preset,
      todayKey,
      current.startDate,
      current.endDate,
    );
    set({
      requestDraft: {
        ...current,
        horizonPreset: preset,
        startDate,
        endDate,
      },
    });
  },

  async savePreferences(updates) {
    const profile = useOnboardingStore.getState().profile;
    const saved = await plannerRepository.savePreferences(
      updates,
      DEMO_USER_ID,
      profile,
    );
    const currentDraft = get().requestDraft;
    const todayKey = formatLocalDateKey(new Date());
    const { startDate, endDate } = resolveHorizonDates(
      saved.horizonPreset,
      todayKey,
      currentDraft.startDate,
      currentDraft.endDate,
    );

    set({
      preferences: saved,
      requestDraft: {
        ...currentDraft,
        horizonPreset: saved.horizonPreset,
        startDate,
        endDate,
        dailyStudyTargetMinutes: saved.defaultDailyTargetMinutes,
        preferredSessionDurationMinutes: saved.preferredSessionDurationMinutes,
        breakDurationMinutes: saved.breakDurationMinutes,
        minimumGapMinutes: saved.minimumGapMinutes,
        maxConsecutiveStudyMinutes: saved.maxConsecutiveStudyMinutes,
        preferredPeriods: [...saved.preferredPeriods],
        maxSubjectsPerDay: saved.maxSubjectsPerDay,
        revisionFrequency: saved.revisionFrequency,
        includeNeedsRevisionTopics: saved.includeNeedsRevisionTopics,
        replaceExistingGenerated: saved.autoRefreshGeneratedInPreview,
        protectManualSessions: saved.protectManualSessions,
      },
    });

    if (updates.defaultDailyTargetMinutes !== undefined) {
      const synced = synchronizeStudyTargetsInStores({
        userId: DEMO_USER_ID,
        dailyStudyMinutes: saved.defaultDailyTargetMinutes,
        onboardingProfileStore,
        goalsStore,
        plannerPreferencesStore,
      });
      if (synced.updatedProfile) {
        useOnboardingStore.setState({
          profile: synced.updatedProfile,
          savedCompletedProfile: synced.updatedProfile.onboardingCompleted
            ? synced.updatedProfile
            : useOnboardingStore.getState().savedCompletedProfile,
        });
        try {
          await syncEngine.trackMutation(
            'profile',
            synced.updatedProfile.userId,
            'UPDATE',
            synced.updatedProfile,
          );
        } catch {
          // Non-fatal sync enqueue
        }
      }
      await Promise.all([
        useDashboardStore.getState().loadDashboard(),
        useProgressStore.getState().refreshAnalytics(),
      ]);
    }
  },

  async toggleSubjectInNextPlan(subjectId, included) {
    const profile = useOnboardingStore.getState().profile;
    const saved = await plannerRepository.toggleSubjectInclusion(
      subjectId,
      included,
      DEMO_USER_ID,
      profile,
    );
    const activeSubjectIds = useSubjectStore
      .getState()
      .subjectsWithMetrics.filter((s) => s.subject.isActive)
      .map((s) => s.subject.id);
    const excludedSet = new Set(saved.excludedSubjectIds);
    const nextIncluded = activeSubjectIds.filter((id) => !excludedSet.has(id));

    set((state) => ({
      preferences: saved,
      requestDraft: {
        ...state.requestDraft,
        includedSubjectIds: nextIncluded,
      },
    }));
  },

  generatePreviewPlan(referenceDate = new Date()) {
    const profile = useOnboardingStore.getState().profile;
    const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;
    const masterBlocks = useTimetableStore.getState().masterBlocks;
    const { requestDraft } = get();

    const plan = generateStudyPlan({
      request: requestDraft,
      profile,
      subjectsWithMetrics,
      masterBlocks,
      referenceDate,
    });

    set({ proposedPlan: plan });
    return plan;
  },

  toggleProposedSessionSelection(sessionId) {
    const current = get().proposedPlan;
    if (!current) return;

    const updatedSessions = current.proposedSessions.map((s) =>
      s.id === sessionId ? { ...s, selected: !s.selected } : s,
    );
    set({
      proposedPlan: recomputeProposedPlanTotals(current, updatedSessions),
    });
  },

  removeProposedSession(sessionId) {
    const current = get().proposedPlan;
    if (!current) return;

    const updatedSessions = current.proposedSessions.filter(
      (s) => s.id !== sessionId,
    );
    set({
      proposedPlan: recomputeProposedPlanTotals(current, updatedSessions),
    });
  },

  toggleProposedSessionLock(sessionId) {
    const current = get().proposedPlan;
    if (!current) return;

    set({
      proposedPlan: {
        ...current,
        proposedSessions: current.proposedSessions.map((s) =>
          s.id === sessionId ? { ...s, isLocked: !s.isLocked } : s,
        ),
      },
    });
  },

  updateProposedSessionTime(sessionId, newDate, newStartTime, newEndTime) {
    const current = get().proposedPlan;
    if (!current) return;

    const duration = Math.max(5, calculateDurationMinutes(newStartTime, newEndTime));
    const updatedSessions = current.proposedSessions
      .map((s) =>
        s.id === sessionId
          ? {
              ...s,
              date: newDate,
              startTime: newStartTime,
              endTime: newEndTime,
              plannedMinutes: duration,
            }
          : s,
      )
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
      );

    set({
      proposedPlan: recomputeProposedPlanTotals(current, updatedSessions),
    });
  },

  excludeSubjectFromPreview(subjectId, referenceDate = new Date()) {
    const currentDraft = get().requestDraft;
    const nextIncluded = currentDraft.includedSubjectIds.filter(
      (id) => id !== subjectId,
    );
    set({
      requestDraft: {
        ...currentDraft,
        includedSubjectIds: nextIncluded,
      },
    });
    get().generatePreviewPlan(referenceDate);
  },

  async acceptProposedPlan(referenceDate = new Date()) {
    const { proposedPlan } = get();
    if (!proposedPlan) return;

    const todayKey = formatLocalDateKey(referenceDate);
    await plannerRepository.applyProposedPlan(
      proposedPlan,
      todayKey,
      DEMO_USER_ID,
    );
    set({ proposedPlan: null });
    await syncAllStoresAfterPlannerSave();
  },

  rejectProposedPlan() {
    set({ proposedPlan: null });
  },

  runScheduleOptimization(protectManualOverride, referenceDate = new Date()) {
    const profile = useOnboardingStore.getState().profile;
    const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;
    const masterBlocks = useTimetableStore.getState().masterBlocks;
    const { preferences, requestDraft } = get();

    const result = analyzeAndOptimizeSchedule({
      startDate: requestDraft.startDate,
      endDate: requestDraft.endDate,
      profile,
      subjectsWithMetrics,
      masterBlocks,
      preferences,
      protectManualSessionsOverride: protectManualOverride,
      referenceDate,
    });

    set({ optimizationResult: result });
    return result;
  },

  toggleOptimizationChangeSelection(changeId) {
    const current = get().optimizationResult;
    if (!current) return;

    const nextChanges = current.proposedChanges.map((c) =>
      c.id === changeId ? { ...c, selected: !c.selected } : c,
    );
    const nextAfterPreview = computeOptimizedPreviewOccurrences(
      current.beforeOccurrences,
      nextChanges,
    );

    set({
      optimizationResult: {
        ...current,
        proposedChanges: nextChanges,
        afterPreviewOccurrences: nextAfterPreview,
      },
    });
  },

  async acceptOptimizationChanges() {
    const { optimizationResult } = get();
    if (!optimizationResult) return;

    await plannerRepository.applyOptimizationResult(
      optimizationResult,
      DEMO_USER_ID,
    );
    set({ optimizationResult: null });
    await syncAllStoresAfterPlannerSave();
  },

  rejectOptimizationChanges() {
    set({ optimizationResult: null });
  },

  proposeSingleRecovery(
    candidate,
    strategy,
    targetDate,
    referenceDate = new Date(),
  ) {
    const profile = useOnboardingStore.getState().profile;
    const masterBlocks = useTimetableStore.getState().masterBlocks;
    const { preferences } = get();
    const todayKey = formatLocalDateKey(referenceDate);

    const proposal = proposeRecoveryForCandidate({
      candidate,
      strategy,
      targetDate,
      profile,
      masterBlocks,
      preferences,
      todayKey,
    });

    if (proposal) {
      set({ recoveryProposalsPreview: [proposal] });
    }
    return proposal;
  },

  generateBulkRecovery(referenceDate = new Date()) {
    const profile = useOnboardingStore.getState().profile;
    const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;
    const masterBlocks = useTimetableStore.getState().masterBlocks;
    const { preferences } = get();
    const todayKey = formatLocalDateKey(referenceDate);

    const overview = computeMissedSessionRecoveryOverview(
      masterBlocks,
      subjectsWithMetrics,
      profile,
      todayKey,
    );
    const proposals = generateBulkRecoveryPreview(
      overview.actionableCandidates,
      profile,
      masterBlocks,
      preferences,
      todayKey,
    );
    set({ recoveryProposalsPreview: proposals });
    return proposals;
  },

  toggleRecoveryProposalSelection(proposalId) {
    const current = get().recoveryProposalsPreview;
    if (!current) return;

    set({
      recoveryProposalsPreview: current.map((p) =>
        p.id === proposalId ? { ...p, selected: !p.selected } : p,
      ),
    });
  },

  async confirmRecoveryProposals(proposalsToApply) {
    const targetProposals = proposalsToApply ?? get().recoveryProposalsPreview;
    if (!targetProposals || targetProposals.length === 0) return;

    await plannerRepository.applyRecoveryProposals(targetProposals, DEMO_USER_ID);
    set({ recoveryProposalsPreview: null });
    await syncAllStoresAfterPlannerSave();
  },

  clearRecoveryPreview() {
    set({ recoveryProposalsPreview: null });
  },

  async skipMissedSession(candidate) {
    await plannerRepository.skipMissedSessionIntentionally(candidate, DEMO_USER_ID);
    await syncAllStoresAfterPlannerSave();
  },

  async dismissMissedSession(candidate) {
    await plannerRepository.dismissMissedSession(candidate, DEMO_USER_ID);
    await syncAllStoresAfterPlannerSave();
  },

  resetStoreForTests(referenceDate = new Date()) {
    const todayKey = formatLocalDateKey(referenceDate);
    const freshPrefs = buildDefaultPlannerPreferences(DEMO_USER_ID);
    set({
      status: 'idle',
      activeTab: 'generate',
      preferences: freshPrefs,
      requestDraft: buildInitialRequestDraft(freshPrefs, [], todayKey),
      proposedPlan: null,
      optimizationResult: null,
      recoveryProposalsPreview: null,
      error: null,
    });
  },
}));
