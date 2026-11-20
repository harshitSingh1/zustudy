import { z } from 'zod';
import { create } from 'zustand';
import {
  getTourModule,
  resolveRouteTourKey,
  TOUR_MODULES,
  TOUR_STEPS,
} from '@/features/tour/tourSteps';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { tourProgressStore, tourRepository } from '@/services/repositories';
import {
  generateTourUuid,
  isTourUuid,
} from '@/services/repositories/local/localTourRepository';
import { createVersionedStore } from '@/services/storage/versionedStore';
import { useAuthStore } from '@/store/useAuthStore';
import type {
  GuidedScheduleWorkflowState,
  TourKey,
  TourProgressRecord,
  TourStateRecord,
  TourStatus,
  TourStepDefinition,
  TourStepId,
} from '@/types/tour';

const tourUiStateSchema = z.object({
  tourStarted: z.boolean(),
  currentStepIndex: z.number(),
  tourCompleted: z.boolean(),
  tourSkipped: z.boolean(),
  firstRunPromptDismissed: z.boolean(),
  completedStepIds: z.array(z.string()),
  lastInteractionDate: z.string(),
}) as unknown as z.ZodType<TourStateRecord>;

const tourUiStateStore = createVersionedStore<TourStateRecord>(
  'tour.ui_state',
  1,
  tourUiStateSchema,
  { scope: 'user' },
);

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

function resolveActiveTourUserId(explicitUserId?: string): string {
  if (explicitUserId && explicitUserId.trim()) {
    return explicitUserId.trim();
  }
  const authUserId = useAuthStore.getState().user?.id?.trim();
  if (authUserId && authUserId !== DEMO_USER_ID && authUserId !== 'demo-user') {
    return authUserId;
  }
  return DEMO_USER_ID;
}

function readPersistedTourState(): TourStateRecord {
  try {
    const parsed = tourUiStateStore.read();
    if (!parsed) return DEFAULT_TOUR_STATE;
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
  try {
    tourUiStateStore.write({
      tourStarted: Boolean(state.tourStarted),
      currentStepIndex: Number(state.currentStepIndex || 0),
      tourCompleted: Boolean(state.tourCompleted),
      tourSkipped: Boolean(state.tourSkipped),
      firstRunPromptDismissed: Boolean(state.firstRunPromptDismissed),
      completedStepIds: Array.isArray(state.completedStepIds)
        ? state.completedStepIds
        : [],
      lastInteractionDate: state.lastInteractionDate || new Date().toISOString(),
    });
  } catch {
    // Ignore storage quota errors
  }
}

function buildProgressKey(tourKey: TourKey, tourVersion = 1): string {
  return `${tourKey}::v${tourVersion}`;
}

function isTerminalStatus(status: TourStatus | undefined): boolean {
  return status === 'completed' || status === 'skipped';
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

// Per-user-session in-flight hydration & StrictMode auto-trigger deduplication
let inflightHydration: { userId: string; promise: Promise<void> } | null = null;
const autoTriggeredSessionKeys = new Set<string>();

export function resetTourRuntimeGuardsForUserChange(): void {
  inflightHydration = null;
  autoTriggeredSessionKeys.clear();
}

interface TourStore extends TourStateRecord {
  isOverlayOpen: boolean;
  isTourOverlayOpen: boolean;
  isManualReplay: boolean;
  isTourHydrated: boolean;
  hydratedForUserId: string | null;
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
    preserveTerminal?: boolean;
  }) {
    const mod = getTourModule(params.tourKey);
    const userId = resolveActiveTourUserId(params.userId);
    const nowIso = new Date().toISOString();
    const key = buildProgressKey(params.tourKey, mod.tourVersion);
    const existing = get().tourProgressMap[key];

    // Never erase or downgrade an existing terminal completion/skip record
    if (existing && isTerminalStatus(existing.status)) {
      if (existing.status === 'completed') {
        return;
      }
      if (
        existing.status === 'skipped' &&
        (params.preserveTerminal ||
          params.status === 'not_started' ||
          params.status === 'in_progress')
      ) {
        return;
      }
    }

    const validId = isTourUuid(existing?.id) ? existing.id : generateTourUuid();

    const optimisticRecord: TourProgressRecord = {
      id: validId,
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
        params.status === 'skipped'
          ? existing?.skippedAt ?? nowIso
          : existing?.skippedAt ?? null,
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
    isManualReplay: false,
    isTourHydrated: false,
    hydratedForUserId: null,
    activeTourKey: 'platform_overview',
    tourProgressMap: initialProgressMap,
    scheduleWorkflow: DEFAULT_SCHEDULE_WORKFLOW,

    getActiveSteps: () => {
      const { activeTourKey } = get();
      if (!activeTourKey || activeTourKey === 'platform_overview') {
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

    hydrateTourProgress: async (explicitUserId) => {
      const userId = resolveActiveTourUserId(explicitUserId);
      if (inflightHydration && inflightHydration.userId === userId) {
        return inflightHydration.promise;
      }

      const promise = (async () => {
        const persistedUi = readPersistedTourState();
        const records = await tourRepository.getAllProgress(userId);
        const nextMap: Record<string, TourProgressRecord> = {};
        for (const rec of records) {
          nextMap[buildProgressKey(rec.tourKey, rec.tourVersion)] = rec;
        }

        // Derive legacy dashboard/overview flags from authoritative records so banners & guards agree
        const overviewRec = nextMap[buildProgressKey('platform_overview', 1)];
        const dashRec = nextMap[buildProgressKey('dashboard_intro', 1)];
        const hasCompletedMain =
          persistedUi.tourCompleted ||
          overviewRec?.status === 'completed' ||
          dashRec?.status === 'completed';
        const hasSkippedMain =
          persistedUi.tourSkipped ||
          overviewRec?.status === 'skipped' ||
          dashRec?.status === 'skipped';
        const hasDismissedPrompt =
          persistedUi.firstRunPromptDismissed ||
          hasCompletedMain ||
          hasSkippedMain;

        // If the overlay was somehow auto-opened for a tour that Supabase reports as terminal, close it immediately
        const current = get();
        const activeMod = getTourModule(current.activeTourKey || 'platform_overview');
        const activeRec = nextMap[buildProgressKey(activeMod.tourKey, activeMod.tourVersion)];
        const shouldCloseAutoOverlay =
          current.isOverlayOpen &&
          !current.isManualReplay &&
          Boolean(activeRec && isTerminalStatus(activeRec.status));

        set({
          ...persistedUi,
          tourCompleted: hasCompletedMain,
          tourSkipped: hasSkippedMain && !hasCompletedMain,
          firstRunPromptDismissed: hasDismissedPrompt,
          tourProgressMap: nextMap,
          isTourHydrated: true,
          hydratedForUserId: userId,
          ...(shouldCloseAutoOverlay
            ? { isOverlayOpen: false, isTourOverlayOpen: false }
            : {}),
        });
      })().finally(() => {
        if (inflightHydration?.userId === userId) {
          inflightHydration = null;
        }
      });

      inflightHydration = { userId, promise };
      return promise;
    },

    startTour: (stepIndex = 0) => {
      const clamped = Math.max(0, Math.min(stepIndex, TOUR_STEPS.length - 1));
      const userId = resolveActiveTourUserId();
      const existingStatus = get().getTourStatus('platform_overview');
      const isReplay = isTerminalStatus(existingStatus);
      const nextState: TourStateRecord = {
        ...get(),
        tourStarted: true,
        currentStepIndex: clamped,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        activeTourKey: 'platform_overview',
        isOverlayOpen: true,
        isTourOverlayOpen: true,
        isManualReplay: isReplay,
      });
      if (!isReplay) {
        persistModuleProgress({
          tourKey: 'platform_overview',
          status: 'in_progress',
          currentStepId: TOUR_STEPS[clamped]?.id ?? null,
          userId,
          preserveTerminal: true,
        });
      }
      void tourRepository.recordEvent({
        userId,
        eventType: isReplay ? 'tour_replayed' : 'tour_started',
        tourKey: 'platform_overview',
        stepId: TOUR_STEPS[clamped]?.id,
      });
    },

    restartTour: () => {
      const activeKey = get().activeTourKey || 'platform_overview';
      const userId = resolveActiveTourUserId();
      const steps =
        activeKey === 'platform_overview'
          ? TOUR_STEPS
          : getTourModule(activeKey).steps;
      // Manual replay: DO NOT clear tourCompleted / tourSkipped or overwrite terminal DB record!
      const nextState: TourStateRecord = {
        ...get(),
        tourStarted: true,
        currentStepIndex: 0,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        isOverlayOpen: true,
        isTourOverlayOpen: true,
        isManualReplay: true,
      });
      void tourRepository.recordEvent({
        userId,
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
      const userId = resolveActiveTourUserId(options?.userId);
      const existingStatus = get().getTourStatus(tourKey, mod.tourVersion);
      const isReplay = Boolean(options?.replay) || isTerminalStatus(existingStatus);

      // Preserve existing completion/skip history when manually replaying
      const nextState: TourStateRecord = {
        ...get(),
        tourStarted: true,
        currentStepIndex: clamped,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        activeTourKey: tourKey,
        isOverlayOpen: true,
        isTourOverlayOpen: true,
        isManualReplay: isReplay,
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
      if (!isReplay) {
        persistModuleProgress({
          tourKey,
          status: 'in_progress',
          currentStepId: steps[clamped]?.id ?? null,
          userId,
          preserveTerminal: true,
        });
      }
      void tourRepository.recordEvent({
        userId,
        eventType: isReplay ? 'tour_replayed' : 'tour_started',
        tourKey,
        stepId: steps[clamped]?.id,
      });
    },

    startFirstStudyScheduleWorkflow: (userId) => {
      const resolvedUserId = resolveActiveTourUserId(userId);
      const alreadyTerminal = isTerminalStatus(
        get().getTourStatus('first_study_schedule'),
      );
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
        userId: resolvedUserId,
        eventType: 'first_study_plan_started',
        tourKey: 'first_study_schedule',
      });
      get().startModuleTour('first_study_schedule', {
        replay: alreadyTerminal,
        stepIndex: 0,
        userId: resolvedUserId,
      });
    },

    markSchedulePreviewGenerated: (userId) => {
      const resolvedUserId = resolveActiveTourUserId(userId);
      set((s) => ({
        scheduleWorkflow: {
          ...s.scheduleWorkflow,
          previewGenerated: true,
        },
      }));
      void tourRepository.recordEvent({
        userId: resolvedUserId,
        eventType: 'first_study_plan_generated',
        tourKey: 'first_study_schedule',
      });
    },

    markScheduleSavedToTimetable: (blockCount, userId) => {
      const resolvedUserId = resolveActiveTourUserId(userId);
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
          userId: resolvedUserId,
          eventType: 'first_study_plan_saved',
          tourKey: 'first_study_schedule',
        });
      }
    },

    completeFirstStudyScheduleWorkflow: (userId) => {
      const resolvedUserId = resolveActiveTourUserId(userId);
      const { scheduleWorkflow } = get();
      if (!scheduleWorkflow.scheduleSavedToTimetable) {
        return;
      }
      persistModuleProgress({
        tourKey: 'first_study_schedule',
        status: 'completed',
        currentStepId: null,
        userId: resolvedUserId,
      });
      set((s) => ({
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        isManualReplay: false,
        scheduleWorkflow: {
          ...s.scheduleWorkflow,
          active: false,
          celebrationDismissed: true,
        },
      }));
      void tourRepository.recordEvent({
        userId: resolvedUserId,
        eventType: 'tour_completed',
        tourKey: 'first_study_schedule',
      });
    },

    maybeTriggerFirstVisitTour: (pathname, options) => {
      if (options?.isDeferred) return false;
      if (get().isOverlayOpen) return false;

      const userId = resolveActiveTourUserId(options?.userId);

      // For authenticated users when Supabase is configured, NEVER auto-trigger
      // before authoritative remote tour progress has hydrated (prevents refresh/login race).
      if (
        isSupabaseConfigured() &&
        isTourUuid(userId) &&
        (!get().isTourHydrated || get().hydratedForUserId !== userId)
      ) {
        return false;
      }

      const matchedKey = resolveRouteTourKey(pathname, options?.isAdmin);
      if (!matchedKey) return false;

      const mod = getTourModule(matchedKey);
      const key = buildProgressKey(matchedKey, mod.tourVersion);
      const sessionGuardKey = `${userId}::${key}`;

      // Guard against React StrictMode double-effect or rapid route remounts in same session
      if (autoTriggeredSessionKeys.has(sessionGuardKey)) {
        return false;
      }

      const existing =
        get().tourProgressMap[key] ??
        (tourProgressStore.read() ?? []).find(
          (r) =>
            (!r.userId || r.userId === userId) &&
            r.tourKey === matchedKey &&
            r.tourVersion === mod.tourVersion,
        );

      if (existing && isTerminalStatus(existing.status)) {
        return false;
      }

      if (
        matchedKey === 'dashboard_intro' &&
        (get().tourCompleted || get().tourSkipped || get().firstRunPromptDismissed)
      ) {
        return false;
      }

      autoTriggeredSessionKeys.add(sessionGuardKey);

      let resumeIndex = 0;
      if (existing?.status === 'in_progress' && existing.currentStepId) {
        const idx = mod.steps.findIndex((s) => s.id === existing.currentStepId);
        if (idx >= 0) resumeIndex = idx;
      }

      get().startModuleTour(matchedKey, {
        replay: false,
        stepIndex: resumeIndex,
        userId,
      });
      return true;
    },

    nextStep: () => {
      const current = get();
      const userId = resolveActiveTourUserId();
      const steps = current.getActiveSteps();
      const currentStep = steps[current.currentStepIndex];
      const updatedCompleted =
        currentStep && !current.completedStepIds.includes(currentStep.id)
          ? [...current.completedStepIds, currentStep.id]
          : current.completedStepIds;

      if (currentStep) {
        void tourRepository.recordEvent({
          userId,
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

      if (!current.isManualReplay) {
        persistModuleProgress({
          tourKey: current.activeTourKey,
          status: 'in_progress',
          currentStepId: nextStepDef?.id ?? null,
          userId,
          preserveTerminal: true,
        });
      }
    },

    prevStep: () => {
      const current = get();
      if (current.currentStepIndex <= 0) return;
      const userId = resolveActiveTourUserId();
      const steps = current.getActiveSteps();
      const prevIdx = current.currentStepIndex - 1;
      const nextState: TourStateRecord = {
        ...current,
        currentStepIndex: prevIdx,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({ ...nextState });

      if (!current.isManualReplay) {
        persistModuleProgress({
          tourKey: current.activeTourKey,
          status: 'in_progress',
          currentStepId: steps[prevIdx]?.id ?? null,
          userId,
          preserveTerminal: true,
        });
      }
    },

    goToStep: (index: number) => {
      const current = get();
      const userId = resolveActiveTourUserId();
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

      if (!current.isManualReplay) {
        persistModuleProgress({
          tourKey: current.activeTourKey,
          status: 'in_progress',
          currentStepId: steps[clamped]?.id ?? null,
          userId,
          preserveTerminal: true,
        });
      }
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
          get().startModuleTour(mod.tourKey, { stepIndex: modIdx, replay: true });
          return;
        }
      }
    },

    skipTour: () => {
      const current = get();
      const userId = resolveActiveTourUserId();
      const activeKey = current.activeTourKey || 'platform_overview';
      const steps = current.getActiveSteps();
      const currentStep = steps[current.currentStepIndex];
      const existingStatus = current.getTourStatus(activeKey);

      const nextState: TourStateRecord = {
        ...current,
        tourSkipped: current.tourCompleted ? false : true,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({
        ...nextState,
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        isManualReplay: false,
        scheduleWorkflow:
          activeKey === 'first_study_schedule'
            ? { ...current.scheduleWorkflow, active: false }
            : current.scheduleWorkflow,
      });

      // Preserve existing 'completed' or 'skipped' record during manual replay
      if (!isTerminalStatus(existingStatus)) {
        persistModuleProgress({
          tourKey: activeKey,
          status: 'skipped',
          currentStepId: currentStep?.id ?? null,
          userId,
        });
      }
      void tourRepository.recordEvent({
        userId,
        eventType: 'tour_skipped',
        tourKey: activeKey,
        stepId: currentStep?.id,
      });
    },

    completeTour: () => {
      const current = get();
      const userId = resolveActiveTourUserId();
      const activeKey = current.activeTourKey || 'platform_overview';
      const steps = current.getActiveSteps();

      if (
        activeKey === 'first_study_schedule' &&
        !current.scheduleWorkflow.scheduleSavedToTimetable
      ) {
        if (!current.isManualReplay) {
          persistModuleProgress({
            tourKey: 'first_study_schedule',
            status: 'in_progress',
            currentStepId: steps[current.currentStepIndex]?.id ?? null,
            userId,
            preserveTerminal: true,
          });
        }
        set({
          isOverlayOpen: false,
          isTourOverlayOpen: false,
          isManualReplay: false,
        });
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
        isManualReplay: false,
        scheduleWorkflow:
          activeKey === 'first_study_schedule'
            ? {
                ...current.scheduleWorkflow,
                active: false,
                celebrationDismissed: true,
              }
            : current.scheduleWorkflow,
      });

      // Persist 'completed' (upgrades 'in_progress' or 'skipped', no-op if already 'completed')
      persistModuleProgress({
        tourKey: activeKey,
        status: 'completed',
        currentStepId: null,
        userId,
      });
      void tourRepository.recordEvent({
        userId,
        eventType: 'tour_completed',
        tourKey: activeKey,
      });
    },

    dismissFirstRunPrompt: () => {
      const current = get();
      const userId = resolveActiveTourUserId();
      const nextState: TourStateRecord = {
        ...current,
        tourSkipped: current.tourCompleted ? false : true,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      writePersistedTourState(nextState);
      set({ ...nextState });

      // Persist dismissal for dashboard_intro so it never auto-opens on next visit
      if (!isTerminalStatus(current.getTourStatus('dashboard_intro'))) {
        persistModuleProgress({
          tourKey: 'dashboard_intro',
          status: 'skipped',
          currentStepId: null,
          userId,
        });
      }
    },

    closeOverlay: () => {
      const current = get();
      const userId = resolveActiveTourUserId();
      const activeKey = current.activeTourKey || 'platform_overview';
      const steps = current.getActiveSteps();
      const currentStep = steps[current.currentStepIndex];

      // Dismissing an active non-replay tour permanently marks it skipped so it never auto-repeats
      if (
        current.isOverlayOpen &&
        !current.isManualReplay &&
        !isTerminalStatus(current.getTourStatus(activeKey))
      ) {
        persistModuleProgress({
          tourKey: activeKey,
          status: 'skipped',
          currentStepId: currentStep?.id ?? null,
          userId,
        });
      }

      set({
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        isManualReplay: false,
      });
    },

    closeTourOverlay: () => {
      get().closeOverlay();
    },

    resetAllTourState: () => {
      const userId = resolveActiveTourUserId();
      resetTourRuntimeGuardsForUserChange();
      writePersistedTourState(DEFAULT_TOUR_STATE);
      void tourRepository.resetAllProgress(userId);
      set({
        ...DEFAULT_TOUR_STATE,
        isOverlayOpen: false,
        isTourOverlayOpen: false,
        isManualReplay: false,
        isTourHydrated: false,
        hydratedForUserId: null,
        activeTourKey: 'platform_overview',
        tourProgressMap: {},
        scheduleWorkflow: DEFAULT_SCHEDULE_WORKFLOW,
      });
    },
  };
});
