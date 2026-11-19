import { create } from 'zustand';
import {
  getTourModule,
  resolveRouteTourKey,
  TOUR_MODULES,
  TOUR_STEPS,
} from '@/features/tour/tourSteps';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { tourProgressStore, tourRepository } from '@/services/repositories';
import type {
  GuidedScheduleWorkflowState,
  TourKey,
  TourProgressRecord,
  TourStateRecord,
  TourStatus,
  TourStepDefinition,
  TourStepId,
} from '@/types/tour';

const TOUR_STORAGE_KEY = 'zustudy.tour.v1';

const DEFAULT_TOUR_STATE: TourStateRecord = {
  tourStarted: false,
  currentStepIndex: 0,
  tourCompleted: false,
  tourSkipped: false,
  firstRunPromptDismissed: false,
  completedStepIds: [],
  lastInteractionDate: new Date().toISOString(),
};

const DEFAULT_SCHEDULE_WORKFLOW: GuidedScheduleWorkflowState = {
  active: false,
  startedAt: null,
  previewGenerated: false,
  scheduleSavedToTimetable: false,
  savedBlockCount: 0,
  celebrationDismissed: false,
};

function readPersistedTourState(): TourStateRecord {
  if (typeof window === 'undefined') return DEFAULT_TOUR_STATE;
  try {
    const raw = window.localStorage.getItem(TOUR_STORAGE_KEY);
    if (!raw) return DEFAULT_TOUR_STATE;
    const parsed = JSON.parse(raw) as Partial<TourStateRecord>;
    return {
      ...DEFAULT_TOUR_STATE,
      ...parsed,
      completedStepIds: Array.isArray(parsed.completedStepIds)
        ? parsed.completedStepIds
        : [],
    };
  } catch {
    return DEFAULT_TOUR_STATE;
  }
}

function writePersistedTourState(state: TourStateRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function buildProgressKey(tourKey: TourKey, tourVersion = 1): string {
  return `${tourKey}::v${tourVersion}`;
}

function readInitialProgressMap(): Record<string, TourProgressRecord> {
  const map: Record<string, TourProgressRecord> = {};
  try {
    const stored = tourProgressStore.read() ?? [];
    for (const rec of stored) {
      map[buildProgressKey(rec.tourKey, rec.tourVersion)] = rec;
    }
  } catch {
    // Ignore read error
  }
  return map;
}

interface TourStore extends TourStateRecord {
  isOverlayOpen: boolean;
  isTourOverlayOpen: boolean;
  activeTourKey: TourKey;
  tourProgressMap: Record<string, TourProgressRecord>;
  scheduleWorkflow: GuidedScheduleWorkflowState;

  // Legacy & core tour controls
  startTour: (stepIndex?: number) => void;
  restartTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
  goToStepById: (stepId: TourStepId) => void;
  skipTour: () => void;
  completeTour: () => void;
  dismissFirstRunPrompt: () => void;
  closeOverlay: () => void;
  closeTourOverlay: () => void;
  resetAllTourState: () => void;

  // Multi-module & First-Time Guidance controls
  hydrateTourProgress: (userId?: string) => Promise<void>;
  startModuleTour: (
    tourKey: TourKey,
    options?: { replay?: boolean; stepIndex?: number; userId?: string },
  ) => void;
  startFirstStudyScheduleWorkflow: (userId?: string) => void;
  markSchedulePreviewGenerated: (userId?: string) => void;
  markScheduleSavedToTimetable: (blockCount: number, userId?: string) => void;
  completeFirstStudyScheduleWorkflow: (userId?: string) => void;
  maybeTriggerFirstVisitTour: (
    pathname: string,
    options?: { isAdmin?: boolean; isDeferred?: boolean; userId?: string },
  ) => boolean;
  getTourStatus: (tourKey: TourKey, tourVersion?: number) => TourStatus;
  getActiveSteps: () => TourStepDefinition[];
}

export const useTourStore = create<TourStore>((set, get) => {
  const initial = readPersistedTourState();
  const initialProgressMap = readInitialProgressMap();

  function persistModuleProgress(params: {
    tourKey: TourKey;
    status: TourStatus;
    currentStepId: string | null;
    userId?: string;
  }) {
    const mod = getTourModule(params.tourKey);
    const userId = params.userId ?? DEMO_USER_ID;
    const nowIso = new Date().toISOString();
    const key = buildProgressKey(params.tourKey, mod.tourVersion);
    const existing = get().tourProgressMap[key];

    const optimisticRecord: TourProgressRecord = {
      id:
        existing?.id ??
        `tourprog_${userId}_${params.tourKey}_v${mod.tourVersion}`,
      userId,
      tourKey: params.tourKey,
      tourVersion: mod.tourVersion,
      status: params.status,
      currentStepId: params.currentStepId,
      startedAt:
        existing?.startedAt ??
        (params.status === 'in_progress' || params.status === 'completed'
          ? nowIso
          : null),
      completedAt:
        params.status === 'completed'
          ? existing?.completedAt ?? nowIso
          : existing?.completedAt ?? null,
      skippedAt:
        params.status === 'skipped' ? nowIso : existing?.skippedAt ?? null,
      updatedAt: nowIso,
    };

    set((s) => ({
      tourProgressMap: {
        ...s.tourProgressMap,
        [key]: optimisticRecord,
      },
    }));

    void tourRepository.upsertProgress({
      userId,
      tourKey: params.tourKey,
      tourVersion: mod.tourVersion,
      status: params.status,
      currentStepId: params.currentStepId,
      startedAt: optimisticRecord.startedAt,
      completedAt: optimisticRecord.completedAt,
      skippedAt: optimisticRecord.skippedAt,
    });
  }

  return {
    ...initial,
    isOverlayOpen: false,
    isTourOverlayOpen: false,
    activeTourKey: 'platform_overview',
    tourProgressMap: initialProgressMap,
    scheduleWorkflow: DEFAULT_SCHEDULE_WORKFLOW,

    getActiveSteps: () => {
      const { activeTourKey } = get();
      if (activeTourKey === 'platform_overview') {
        return TOUR_STEPS;
      }
      return getTourModule(activeTourKey).steps;
    },

    getTourStatus: (tourKey, tourVersion) => {
      const mod = getTourModule(tourKey);
      const ver = tourVersion ?? mod.tourVersion;
      const rec = get().tourProgressMap[buildProgressKey(tourKey, ver)];
      if (rec) return rec.status;
      if (tourKey === 'platform_overview') {
        if (get().tourCompleted) return 'completed';
        if (get().tourSkipped) return 'skipped';
        if (get().tourStarted) return 'in_progress';
      }
      return 'not_started';
    },

    hydrateTourProgress: async (userId = DEMO_USER_ID) => {
      const records = await tourRepository.getAllProgress(userId);
      const nextMap: Record<string, TourProgressRecord> = {};
      for (const rec of records) {
        nextMap[buildProgressKey(rec.tourKey, rec.tourVersion)] = rec;
      }
      set({ tourProgressMap: nextMap });
    },

    startTour: (stepIndex = 0) => {
      const clamped = Math.max(0, Math.min(stepIndex, TOUR_STEPS.length - 1));
      const nextState: TourStateRecord = {
        ...get(),
        tourStarted: true,
        currentStepIndex: clamped,
        tourSkipped: false,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        activeTourKey: 'platform_overview',
        isOverlayOpen: true,
        isTourOverlayOpen: true,
      });
      persistModuleProgress({
        tourKey: 'platform_overview',
        status: 'in_progress',
        currentStepId: TOUR_STEPS[clamped]?.id ?? null,
      });
      void tourRepository.recordEvent({
        eventType: 'tour_started',
        tourKey: 'platform_overview',
        stepId: TOUR_STEPS[clamped]?.id,
      });
    },

    restartTour: () => {
      const activeKey = get().activeTourKey || 'platform_overview';
      const steps =
        activeKey === 'platform_overview'
          ? TOUR_STEPS
          : getTourModule(activeKey).steps;
      const nextState: TourStateRecord = {
        tourStarted: true,
        currentStepIndex: 0,
        tourCompleted: false,
        tourSkipped: false,
        firstRunPromptDismissed: true,
        completedStepIds: [],
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({ ...nextState, isOverlayOpen: true, isTourOverlayOpen: true });
      persistModuleProgress({
        tourKey: activeKey,
        status: 'in_progress',
        currentStepId: steps[0]?.id ?? null,
      });
      void tourRepository.recordEvent({
        eventType: 'tour_replayed',
        tourKey: activeKey,
        stepId: steps[0]?.id,
      });
    },

    startModuleTour: (tourKey, options) => {
      const mod = getTourModule(tourKey);
      const steps = mod.steps;
      const clamped = Math.max(
        0,
        Math.min(options?.stepIndex ?? 0, steps.length - 1),
      );
      const nextState: TourStateRecord = {
        ...get(),
        tourStarted: true,
        currentStepIndex: clamped,
        tourSkipped: false,
        tourCompleted: false,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        activeTourKey: tourKey,
        isOverlayOpen: true,
        isTourOverlayOpen: true,
        scheduleWorkflow:
          tourKey === 'first_study_schedule'
            ? {
                ...get().scheduleWorkflow,
                active: true,
                startedAt:
                  get().scheduleWorkflow.startedAt ?? new Date().toISOString(),
                celebrationDismissed: false,
              }
            : get().scheduleWorkflow,
      });
      persistModuleProgress({
        tourKey,
        status: 'in_progress',
        currentStepId: steps[clamped]?.id ?? null,
        userId: options?.userId,
      });
      void tourRepository.recordEvent({
        userId: options?.userId,
        eventType: options?.replay ? 'tour_replayed' : 'tour_started',
        tourKey,
        stepId: steps[clamped]?.id,
      });
    },

    startFirstStudyScheduleWorkflow: (userId) => {
      set({
        scheduleWorkflow: {
          active: true,
          startedAt: new Date().toISOString(),
          previewGenerated: false,
          scheduleSavedToTimetable: false,
          savedBlockCount: 0,
          celebrationDismissed: false,
        },
      });
      void tourRepository.recordEvent({
        userId,
        eventType: 'first_study_plan_started',
        tourKey: 'first_study_schedule',
      });
      get().startModuleTour('first_study_schedule', {
        replay: true,
        stepIndex: 0,
        userId,
      });
    },

    markSchedulePreviewGenerated: (userId) => {
      set((s) => ({
        scheduleWorkflow: {
          ...s.scheduleWorkflow,
          previewGenerated: true,
        },
      }));
      void tourRepository.recordEvent({
        userId,
        eventType: 'first_study_plan_generated',
        tourKey: 'first_study_schedule',
      });
    },

    markScheduleSavedToTimetable: (blockCount, userId) => {
      set((s) => ({
        scheduleWorkflow: {
          ...s.scheduleWorkflow,
          previewGenerated: true,
          scheduleSavedToTimetable: blockCount > 0,
          savedBlockCount: blockCount,
        },
      }));
      if (blockCount > 0) {
        void tourRepository.recordEvent({
          userId,
          eventType: 'first_study_plan_saved',
          tourKey: 'first_study_schedule',
        });
      }
    },

    completeFirstStudyScheduleWorkflow: (userId) => {
      const { scheduleWorkflow } = get();
      if (!scheduleWorkflow.scheduleSavedToTimetable) {
        return;
      }
      persistModuleProgress({
        tourKey: 'first_study_schedule',
        status: 'completed',
        currentStepId: null,
        userId,
      });
      set((s) => ({
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        scheduleWorkflow: {
          ...s.scheduleWorkflow,
          active: false,
          celebrationDismissed: true,
        },
      }));
      void tourRepository.recordEvent({
        userId,
        eventType: 'tour_completed',
        tourKey: 'first_study_schedule',
      });
    },

    maybeTriggerFirstVisitTour: (pathname, options) => {
      if (options?.isDeferred) return false;
      if (get().isOverlayOpen) return false;

      const matchedKey = resolveRouteTourKey(pathname, options?.isAdmin);
      if (!matchedKey) return false;

      const mod = getTourModule(matchedKey);
      const key = buildProgressKey(matchedKey, mod.tourVersion);
      const existing =
        get().tourProgressMap[key] ??
        (tourProgressStore.read() ?? []).find(
          (r) =>
            r.tourKey === matchedKey && r.tourVersion === mod.tourVersion,
        );

      if (
        existing &&
        (existing.status === 'completed' || existing.status === 'skipped')
      ) {
        return false;
      }

      if (
        matchedKey === 'dashboard_intro' &&
        (get().tourCompleted || get().tourSkipped)
      ) {
        return false;
      }

      let resumeIndex = 0;
      if (existing?.status === 'in_progress' && existing.currentStepId) {
        const idx = mod.steps.findIndex((s) => s.id === existing.currentStepId);
        if (idx >= 0) resumeIndex = idx;
      }

      get().startModuleTour(matchedKey, {
        replay: false,
        stepIndex: resumeIndex,
        userId: options?.userId,
      });
      return true;
    },

    nextStep: () => {
      const current = get();
      const steps = current.getActiveSteps();
      const currentStep = steps[current.currentStepIndex];
      const updatedCompleted =
        currentStep && !current.completedStepIds.includes(currentStep.id)
          ? [...current.completedStepIds, currentStep.id]
          : current.completedStepIds;

      if (currentStep) {
        void tourRepository.recordEvent({
          eventType: 'tour_step_completed',
          tourKey: current.activeTourKey,
          stepId: currentStep.id,
        });
      }

      if (current.currentStepIndex >= steps.length - 1) {
        get().completeTour();
        return;
      }

      const nextIdx = current.currentStepIndex + 1;
      const nextStepDef = steps[nextIdx];
      const nextState: TourStateRecord = {
        ...current,
        currentStepIndex: nextIdx,
        completedStepIds: updatedCompleted,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({ ...nextState });

      persistModuleProgress({
        tourKey: current.activeTourKey,
        status: 'in_progress',
        currentStepId: nextStepDef?.id ?? null,
      });
    },

    prevStep: () => {
      const current = get();
      if (current.currentStepIndex <= 0) return;
      const steps = current.getActiveSteps();
      const prevIdx = current.currentStepIndex - 1;
      const nextState: TourStateRecord = {
        ...current,
        currentStepIndex: prevIdx,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({ ...nextState });

      persistModuleProgress({
        tourKey: current.activeTourKey,
        status: 'in_progress',
        currentStepId: steps[prevIdx]?.id ?? null,
      });
    },

    goToStep: (index: number) => {
      const current = get();
      const steps = current.getActiveSteps();
      const clamped = Math.max(0, Math.min(index, steps.length - 1));
      const nextState: TourStateRecord = {
        ...current,
        tourStarted: true,
        currentStepIndex: clamped,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({ ...nextState, isOverlayOpen: true, isTourOverlayOpen: true });

      persistModuleProgress({
        tourKey: current.activeTourKey,
        status: 'in_progress',
        currentStepId: steps[clamped]?.id ?? null,
      });
    },

    goToStepById: (stepId: TourStepId) => {
      const steps = get().getActiveSteps();
      const index = steps.findIndex((s) => s.id === stepId);
      if (index !== -1) {
        get().goToStep(index);
        return;
      }
      for (const mod of TOUR_MODULES) {
        const modIdx = mod.steps.findIndex((s) => s.id === stepId);
        if (modIdx !== -1) {
          get().startModuleTour(mod.tourKey, { stepIndex: modIdx });
          return;
        }
      }
    },

    skipTour: () => {
      const current = get();
      const steps = current.getActiveSteps();
      const currentStep = steps[current.currentStepIndex];
      const nextState: TourStateRecord = {
        ...current,
        tourSkipped: true,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        scheduleWorkflow:
          current.activeTourKey === 'first_study_schedule'
            ? { ...current.scheduleWorkflow, active: false }
            : current.scheduleWorkflow,
      });

      persistModuleProgress({
        tourKey: current.activeTourKey,
        status: 'skipped',
        currentStepId: currentStep?.id ?? null,
      });
      void tourRepository.recordEvent({
        eventType: 'tour_skipped',
        tourKey: current.activeTourKey,
        stepId: currentStep?.id,
      });
    },

    completeTour: () => {
      const current = get();
      const steps = current.getActiveSteps();

      if (
        current.activeTourKey === 'first_study_schedule' &&
        !current.scheduleWorkflow.scheduleSavedToTimetable
      ) {
        persistModuleProgress({
          tourKey: 'first_study_schedule',
          status: 'in_progress',
          currentStepId: steps[current.currentStepIndex]?.id ?? null,
        });
        set({ isOverlayOpen: false, isTourOverlayOpen: false });
        return;
      }

      const allIds = steps.map((s) => s.id);
      const nextState: TourStateRecord = {
        ...current,
        tourCompleted: true,
        tourSkipped: false,
        firstRunPromptDismissed: true,
        completedStepIds: allIds,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        scheduleWorkflow:
          current.activeTourKey === 'first_study_schedule'
            ? {
                ...current.scheduleWorkflow,
                active: false,
                celebrationDismissed: true,
              }
            : current.scheduleWorkflow,
      });

      persistModuleProgress({
        tourKey: current.activeTourKey,
        status: 'completed',
        currentStepId: null,
      });
      void tourRepository.recordEvent({
        eventType: 'tour_completed',
        tourKey: current.activeTourKey,
      });
    },

    dismissFirstRunPrompt: () => {
      const current = get();
      const nextState: TourStateRecord = {
        ...current,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({ ...nextState });
    },

    closeOverlay: () => {
      set({ isOverlayOpen: false, isTourOverlayOpen: false });
    },

    closeTourOverlay: () => {
      set({ isOverlayOpen: false, isTourOverlayOpen: false });
    },

    resetAllTourState: () => {
      writePersistedTourState(DEFAULT_TOUR_STATE);
      void tourRepository.resetAllProgress();
      set({
        ...DEFAULT_TOUR_STATE,
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        activeTourKey: 'platform_overview',
        tourProgressMap: {},
        scheduleWorkflow: DEFAULT_SCHEDULE_WORKFLOW,
      });
    },
  };
});
