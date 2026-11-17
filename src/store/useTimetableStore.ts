import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';
import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { timetableRepository } from '@/services/repositories';
import {
  formatLocalDateKey,
  parseLocalDateKey,
} from '@/services/timetable/recurrenceEngine';
import { syncEngine } from '@/services/sync/syncEngine';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceModificationScope,
  TimetableSessionBlock,
  TimetableSessionStatus,
  TimetableSessionUpsertInput,
  TimetableViewMode,
} from '@/types/domain';

export type TimetableStoreStatus = 'idle' | 'loading' | 'ready' | 'error';

export function getVisibleDateRange(
  selectedDateKey: string,
  viewMode: TimetableViewMode,
): {
  startDateKey: string;
  endDateKey: string;
  calendarStartKey: string;
  calendarEndKey: string;
} {
  const anchor = parseLocalDateKey(selectedDateKey);

  if (viewMode === 'day') {
    const key = formatLocalDateKey(anchor);
    return {
      startDateKey: key,
      endDateKey: key,
      calendarStartKey: key,
      calendarEndKey: key,
    };
  }

  if (viewMode === 'week') {
    const wStart = startOfWeek(anchor, { weekStartsOn: 1 });
    const wEnd = endOfWeek(anchor, { weekStartsOn: 1 });
    const startKey = formatLocalDateKey(wStart);
    const endKey = formatLocalDateKey(wEnd);
    return {
      startDateKey: startKey,
      endDateKey: endKey,
      calendarStartKey: startKey,
      calendarEndKey: endKey,
    };
  }

  // Month view
  const mStart = startOfMonth(anchor);
  const mEnd = endOfMonth(anchor);
  const calStart = startOfWeek(mStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(mEnd, { weekStartsOn: 1 });

  return {
    startDateKey: formatLocalDateKey(mStart),
    endDateKey: formatLocalDateKey(mEnd),
    calendarStartKey: formatLocalDateKey(calStart),
    calendarEndKey: formatLocalDateKey(calEnd),
  };
}

async function syncDependentStores() {
  if (useDashboardStore.getState().status !== 'idle') {
    await useDashboardStore.getState().loadDashboard();
  }
  if (useSubjectStore.getState().status !== 'idle') {
    await useSubjectStore.getState().loadSubjects();
  }
  if (useProgressStore.getState().status !== 'idle') {
    await useProgressStore.getState().refreshAnalytics();
  }
  if (useConsistencyStore.getState().status !== 'idle') {
    await useConsistencyStore.getState().refreshConsistencyModule(false);
  }
  try {
    const { usePlannerStore } = await import('@/store/usePlannerStore');
    if (usePlannerStore.getState().status !== 'idle') {
      await usePlannerStore.getState().loadPlanner();
    }
  } catch {
    // Non-fatal
  }
}

interface TimetableStoreState {
  status: TimetableStoreStatus;
  selectedDate: string; // YYYY-MM-DD
  viewMode: TimetableViewMode;
  subjectFilter: string; // 'all' | subjectId
  showFullDayHours: boolean;
  masterBlocks: TimetableSessionBlock[];
  error: string | null;

  loadTimetable: () => Promise<void>;
  setSelectedDate: (dateKey: string) => void;
  setViewMode: (viewMode: TimetableViewMode) => void;
  setSubjectFilter: (subjectFilter: string) => void;
  setShowFullDayHours: (showFullDayHours: boolean) => void;
  navigatePeriod: (direction: 'prev' | 'next' | 'today', todayDate?: Date) => void;

  createSession: (input: TimetableSessionUpsertInput) => Promise<TimetableSessionBlock>;
  updateSessionOccurrence: (
    target: ExpandedTimetableOccurrence,
    changes: Partial<TimetableSessionBlock>,
    scope: RecurrenceModificationScope,
  ) => Promise<void>;
  deleteSessionOccurrence: (
    target: ExpandedTimetableOccurrence,
    scope: RecurrenceModificationScope,
  ) => Promise<void>;
  duplicateSessionOccurrence: (
    target: ExpandedTimetableOccurrence,
    targetDate?: string,
  ) => Promise<TimetableSessionBlock>;
  updateOccurrenceStatus: (
    target: ExpandedTimetableOccurrence,
    status: TimetableSessionStatus,
  ) => Promise<void>;
  resetStoreForTests: (referenceDate?: Date) => void;
}

export const useTimetableStore = create<TimetableStoreState>()((set, get) => ({
  status: 'idle',
  selectedDate: formatLocalDateKey(new Date()),
  viewMode: 'day',
  subjectFilter: 'all',
  showFullDayHours: false,
  masterBlocks: [],
  error: null,

  async loadTimetable() {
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

      const masterBlocks = await timetableRepository.getMasterBlocks(DEMO_USER_ID);
      set({ masterBlocks, status: 'ready', error: null });
    } catch {
      set({ status: 'error', error: 'errors.storage' });
    }
  },

  setSelectedDate(selectedDate) {
    set({ selectedDate });
  },

  setViewMode(viewMode) {
    set({ viewMode });
  },

  setSubjectFilter(subjectFilter) {
    set({ subjectFilter });
  },

  setShowFullDayHours(showFullDayHours) {
    set({ showFullDayHours });
  },

  navigatePeriod(direction, todayDate = new Date()) {
    if (direction === 'today') {
      set({ selectedDate: formatLocalDateKey(todayDate) });
      return;
    }

    const { selectedDate, viewMode } = get();
    const current = parseLocalDateKey(selectedDate);
    let nextDate: Date;

    if (viewMode === 'day') {
      nextDate = direction === 'next' ? addDays(current, 1) : subDays(current, 1);
    } else if (viewMode === 'week') {
      nextDate = direction === 'next' ? addWeeks(current, 1) : subWeeks(current, 1);
    } else {
      nextDate = direction === 'next' ? addMonths(current, 1) : subMonths(current, 1);
    }

    set({ selectedDate: formatLocalDateKey(nextDate) });
  },

  async createSession(input) {
    const created = await timetableRepository.createSession(input, DEMO_USER_ID);
    const masterBlocks = await timetableRepository.getMasterBlocks(DEMO_USER_ID);
    try {
      await syncEngine.trackMutation(
        'timetable',
        created.id,
        'CREATE',
        created as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal
    }
    set({ masterBlocks, status: 'ready', error: null });
    await syncDependentStores();
    return created;
  },

  async updateSessionOccurrence(target, changes, scope) {
    const masterBlocks = await timetableRepository.updateSessionOccurrence(
      target,
      changes,
      scope,
      DEMO_USER_ID,
    );
    const updatedBlock = masterBlocks.find((b) => b.id === target.masterBlockId);
    if (updatedBlock) {
      try {
        await syncEngine.trackMutation(
          'timetable',
          updatedBlock.id,
          'UPDATE',
          updatedBlock as unknown as Record<string, unknown>,
        );
      } catch {
        // Non-fatal
      }
    }
    set({ masterBlocks, status: 'ready', error: null });
    await syncDependentStores();
  },

  async deleteSessionOccurrence(target, scope) {
    const masterBlocks = await timetableRepository.deleteSessionOccurrence(
      target,
      scope,
      DEMO_USER_ID,
    );
    const remainingBlock = masterBlocks.find((b) => b.id === target.masterBlockId);
    try {
      if (remainingBlock) {
        await syncEngine.trackMutation(
          'timetable',
          remainingBlock.id,
          'UPDATE',
          remainingBlock as unknown as Record<string, unknown>,
        );
      } else {
        await syncEngine.trackMutation('timetable', target.masterBlockId, 'DELETE', null);
      }
    } catch {
      // Non-fatal
    }
    set({ masterBlocks, status: 'ready', error: null });
    await syncDependentStores();
  },

  async duplicateSessionOccurrence(target, targetDate) {
    const duplicated = await timetableRepository.duplicateSessionOccurrence(
      target,
      targetDate,
      DEMO_USER_ID,
    );
    const masterBlocks = await timetableRepository.getMasterBlocks(DEMO_USER_ID);
    try {
      await syncEngine.trackMutation(
        'timetable',
        duplicated.id,
        'CREATE',
        duplicated as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal
    }
    set({ masterBlocks, status: 'ready', error: null });
    await syncDependentStores();
    return duplicated;
  },

  async updateOccurrenceStatus(target, status) {
    const masterBlocks = await timetableRepository.updateOccurrenceStatus(
      target,
      status,
      DEMO_USER_ID,
    );
    const updatedBlock = masterBlocks.find((b) => b.id === target.masterBlockId);
    if (updatedBlock) {
      try {
        await syncEngine.trackMutation(
          'timetable',
          updatedBlock.id,
          'UPDATE',
          updatedBlock as unknown as Record<string, unknown>,
        );
      } catch {
        // Non-fatal
      }
    }
    set({ masterBlocks, status: 'ready', error: null });
    await syncDependentStores();
  },

  resetStoreForTests(referenceDate = new Date()) {
    set({
      status: 'idle',
      selectedDate: formatLocalDateKey(referenceDate),
      viewMode: 'day',
      subjectFilter: 'all',
      showFullDayHours: false,
      masterBlocks: [],
      error: null,
    });
  },
}));
