import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { dashboardRepository } from '@/services/repositories';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  DashboardSnapshot,
  RecordedStudySession,
  TimetableSessionBlock,
} from '@/types/domain';

export type DashboardLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface DashboardState {
  status: DashboardLoadStatus;
  snapshot: DashboardSnapshot | null;
  error: string | null;
  loadDashboard: (referenceDate?: Date) => Promise<void>;
  setTimetableBlocks: (blocks: TimetableSessionBlock[], referenceDate?: Date) => Promise<void>;
  setRecordedSessions: (sessions: RecordedStudySession[], referenceDate?: Date) => Promise<void>;
  resetDashboardData: () => Promise<void>;
}

export const useDashboardStore = create<DashboardState>()((set) => ({
  status: 'idle',
  snapshot: null,
  error: null,

  async loadDashboard(referenceDate = new Date()) {
    set({ status: 'loading', error: null });
    try {
      const onboardingState = useOnboardingStore.getState();
      if (onboardingState.status === 'idle') {
        await onboardingState.load();
      }
      const latestProfile = useOnboardingStore.getState().profile;
      const snapshot = await dashboardRepository.getDashboardSnapshot(
        DEMO_USER_ID,
        latestProfile,
        referenceDate,
      );
      set({ snapshot, status: 'ready', error: null });
    } catch {
      set({ status: 'error', error: 'errors.storage' });
    }
  },

  async setTimetableBlocks(blocks, referenceDate = new Date()) {
    await dashboardRepository.saveTimetableBlocks(DEMO_USER_ID, blocks);
    const latestProfile = useOnboardingStore.getState().profile;
    const snapshot = await dashboardRepository.getDashboardSnapshot(
      DEMO_USER_ID,
      latestProfile,
      referenceDate,
    );
    set({ snapshot, status: 'ready', error: null });
  },

  async setRecordedSessions(sessions, referenceDate = new Date()) {
    await dashboardRepository.saveRecordedSessions(DEMO_USER_ID, sessions);
    const latestProfile = useOnboardingStore.getState().profile;
    const snapshot = await dashboardRepository.getDashboardSnapshot(
      DEMO_USER_ID,
      latestProfile,
      referenceDate,
    );
    set({ snapshot, status: 'ready', error: null });
  },

  async resetDashboardData() {
    await dashboardRepository.saveTimetableBlocks(DEMO_USER_ID, []);
    await dashboardRepository.saveRecordedSessions(DEMO_USER_ID, []);
    set({ status: 'idle', snapshot: null, error: null });
  },
}));
