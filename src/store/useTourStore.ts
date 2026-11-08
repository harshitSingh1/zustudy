import { create } from 'zustand';
import type { TourStateRecord, TourStepId } from '@/types/tour';
import { TOUR_STEPS } from '@/features/tour/tourSteps';

const STORAGE_KEY = 'zustudy_product_tour_state_v1';

function loadInitialState(): TourStateRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TourStateRecord>;
      return {
        tourStarted: parsed.tourStarted ?? false,
        currentStepIndex: parsed.currentStepIndex ?? 0,
        tourCompleted: parsed.tourCompleted ?? false,
        tourSkipped: parsed.tourSkipped ?? false,
        firstRunPromptDismissed: parsed.firstRunPromptDismissed ?? false,
        completedStepIds: parsed.completedStepIds ?? [],
        lastInteractionDate: parsed.lastInteractionDate ?? new Date().toISOString(),
      };
    }
  } catch {
    // ignore
  }
  return {
    tourStarted: false,
    currentStepIndex: 0,
    tourCompleted: false,
    tourSkipped: false,
    firstRunPromptDismissed: false,
    completedStepIds: [],
    lastInteractionDate: new Date().toISOString(),
  };
}

function persistState(state: TourStateRecord) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

interface TourStoreState extends TourStateRecord {
  isTourOverlayOpen: boolean;
  startTour: () => void;
  restartTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
  goToStepById: (stepId: TourStepId) => void;
  skipTour: () => void;
  completeTour: () => void;
  dismissFirstRunPrompt: () => void;
  closeTourOverlay: () => void;
}

export const useTourStore = create<TourStoreState>((set, get) => {
  const initial = loadInitialState();

  return {
    ...initial,
    isTourOverlayOpen: false,

    startTour: () => {
      const next: TourStateRecord = {
        ...get(),
        tourStarted: true,
        currentStepIndex: 0,
        tourCompleted: false,
        tourSkipped: false,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      persistState(next);
      set({
        ...next,
        isTourOverlayOpen: true,
      });
    },

    restartTour: () => {
      const next: TourStateRecord = {
        ...get(),
        tourStarted: true,
        currentStepIndex: 0,
        tourCompleted: false,
        tourSkipped: false,
        firstRunPromptDismissed: true,
        completedStepIds: [],
        lastInteractionDate: new Date().toISOString(),
      };
      persistState(next);
      set({
        ...next,
        isTourOverlayOpen: true,
      });
    },

    nextStep: () => {
      const currentIdx = get().currentStepIndex;
      const currentStep = TOUR_STEPS[currentIdx];
      const completed = new Set(get().completedStepIds);
      if (currentStep) completed.add(currentStep.id);

      if (currentIdx >= TOUR_STEPS.length - 1) {
        // Complete tour
        get().completeTour();
      } else {
        const next: TourStateRecord = {
          ...get(),
          currentStepIndex: currentIdx + 1,
          completedStepIds: Array.from(completed),
          lastInteractionDate: new Date().toISOString(),
        };
        persistState(next);
        set({ ...next });
      }
    },

    prevStep: () => {
      const currentIdx = get().currentStepIndex;
      if (currentIdx > 0) {
        const next: TourStateRecord = {
          ...get(),
          currentStepIndex: currentIdx - 1,
          lastInteractionDate: new Date().toISOString(),
        };
        persistState(next);
        set({ ...next });
      }
    },

    goToStep: (index: number) => {
      const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, index));
      const next: TourStateRecord = {
        ...get(),
        currentStepIndex: clamped,
        lastInteractionDate: new Date().toISOString(),
      };
      persistState(next);
      set({
        ...next,
        isTourOverlayOpen: true,
      });
    },

    goToStepById: (stepId: TourStepId) => {
      const idx = TOUR_STEPS.findIndex((s) => s.id === stepId);
      if (idx !== -1) {
        get().goToStep(idx);
      }
    },

    skipTour: () => {
      const next: TourStateRecord = {
        ...get(),
        tourSkipped: true,
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      persistState(next);
      set({
        ...next,
        isTourOverlayOpen: false,
      });
    },

    completeTour: () => {
      const allIds = TOUR_STEPS.map((s) => s.id);
      const next: TourStateRecord = {
        ...get(),
        tourCompleted: true,
        firstRunPromptDismissed: true,
        completedStepIds: allIds,
        lastInteractionDate: new Date().toISOString(),
      };
      persistState(next);
      set({
        ...next,
        isTourOverlayOpen: false,
      });
    },

    dismissFirstRunPrompt: () => {
      const next: TourStateRecord = {
        ...get(),
        firstRunPromptDismissed: true,
        lastInteractionDate: new Date().toISOString(),
      };
      persistState(next);
      set({ ...next });
    },

    closeTourOverlay: () => {
      set({ isTourOverlayOpen: false });
    },
  };
});
