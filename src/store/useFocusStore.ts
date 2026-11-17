import { create } from 'zustand';
import {
  computeTimerSnapshot,
  createActiveFocusTimer,
  markTimerCompletedState,
  pauseBreakTimer,
  pauseFocusTimer,
  playFocusSoundCue,
  reconstructRecoveredTimer,
  resumeBreakTimer,
  resumeFocusTimer,
  startBreakTimer,
  startNextFocusFromBreak,
} from '@/services/focus/timerEngine';
import {
  focusTabCoordinator,
  getFocusTabId,
} from '@/services/focus/tabCoordinator';
import {
  focusSessionRepository,
  timetableRepository,
} from '@/services/repositories';
import { syncEngine } from '@/services/sync/syncEngine';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { usePlannerStore } from '@/store/usePlannerStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type {
  ActiveFocusTimerRecord,
  FocusSessionHistoryFilter,
  FocusSessionHistorySummary,
  FocusTimerMode,
  FocusTimerPreferences,
  PomodoroBreakKind,
  RecordedStudySession,
  SubjectColorKey,
  TimetableSessionType,
  UpdateRecordedSessionInput,
} from '@/types/domain';

export interface StartSessionParams {
  mode: FocusTimerMode;
  subjectId: string;
  subjectName: string;
  subjectColorKey: SubjectColorKey;
  subjectIconKey: string;
  topicId?: string;
  topicTitle?: string;
  timetableSessionId?: string;
  sessionTitle?: string;
  sessionType?: TimetableSessionType;
  plannedMinutes?: number;
  notes?: string;
  nowMs?: number;
}

export interface FinishActiveSessionOptions {
  notes?: string;
  markTimetableCompleted?: boolean;
  overrideActiveMs?: number;
  status?: 'completed' | 'interrupted';
  nowMs?: number;
}

export interface ManualStudyLogInput {
  subjectId: string;
  subjectName?: string;
  topicId?: string;
  topicTitle?: string;
  sessionTitle?: string;
  durationMinutes: number;
  localDate: string;
  notes?: string;
}

interface FocusStoreState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  activeTimer: ActiveFocusTimerRecord | null;
  recoveredBannerVisible: boolean;
  completionDialogOpen: boolean;
  lastCompletedSession: RecordedStudySession | null;
  preferences: FocusTimerPreferences | null;
  sessions: RecordedStudySession[];
  filteredSessions: RecordedStudySession[];
  historyFilter: FocusSessionHistoryFilter;
  historySummary: FocusSessionHistorySummary | null;
  isDistractionFree: boolean;
  externalTabActive: boolean;

  loadFocusModule: (nowMs?: number) => Promise<void>;
  startSession: (params: StartSessionParams) => Promise<ActiveFocusTimerRecord>;
  pauseSession: (nowMs?: number) => Promise<void>;
  resumeSession: (nowMs?: number) => Promise<void>;
  startBreak: (nowMs?: number, kind?: PomodoroBreakKind) => Promise<void>;
  pauseBreak: (nowMs?: number) => Promise<void>;
  resumeBreak: (nowMs?: number) => Promise<void>;
  finishBreakAndResumeFocus: (nowMs?: number) => Promise<void>;
  tickCheckCompletion: (nowMs?: number) => Promise<void>;
  heartbeatActiveTimer: (nowMs?: number) => Promise<void>;
  openFinishSummary: (nowMs?: number) => Promise<void>;
  saveAndFinishActiveSession: (
    options?: FinishActiveSessionOptions,
  ) => Promise<RecordedStudySession | null>;
  discardActiveSession: () => Promise<void>;
  updateNotesDraft: (notes: string) => Promise<void>;
  savePreferences: (
    patch: Partial<Omit<FocusTimerPreferences, 'userId' | 'updatedAt'>>,
  ) => Promise<FocusTimerPreferences>;
  setHistoryFilter: (patch: Partial<FocusSessionHistoryFilter>) => Promise<void>;
  resetHistoryFilter: () => Promise<void>;
  updateRecordedSession: (
    input: UpdateRecordedSessionInput,
  ) => Promise<RecordedStudySession | null>;
  deleteRecordedSession: (sessionId: string) => Promise<void>;
  logManualStudySession: (
    input: ManualStudyLogInput,
  ) => Promise<RecordedStudySession>;
  setDistractionFree: (enabled: boolean) => void;
  dismissRecoveryBanner: () => void;
  setCompletionDialogOpen: (open: boolean) => void;
}

const DEFAULT_FILTER: FocusSessionHistoryFilter = {
  subjectId: 'all',
  recordingMethod: 'all',
  dateFrom: '',
  dateTo: '',
  searchQuery: '',
};

let tabListenerUnsubscribe: (() => void) | null = null;

async function syncConnectedStores(): Promise<void> {
  try {
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useSubjectStore.getState().loadSubjects(),
      useTimetableStore.getState().loadTimetable(),
      usePlannerStore.getState().loadPlanner(),
      useProgressStore.getState().refreshAnalytics(),
      useConsistencyStore.getState().refreshConsistencyModule(true),
      useGamificationStore.getState().hydrateAndSync({ emitNotifications: true }),
    ]);
  } catch {
    // Non-blocking sync
  }
}

export const useFocusStore = create<FocusStoreState>((set, get) => ({
  status: 'idle',
  activeTimer: null,
  recoveredBannerVisible: false,
  completionDialogOpen: false,
  lastCompletedSession: null,
  preferences: null,
  sessions: [],
  filteredSessions: [],
  historyFilter: DEFAULT_FILTER,
  historySummary: null,
  isDistractionFree: false,
  externalTabActive: false,

  loadFocusModule: async (nowMs = Date.now()) => {
    set({ status: 'loading' });
    try {
      const [preferences, allSessions, persistedActive] = await Promise.all([
        focusSessionRepository.getPreferences(),
        focusSessionRepository.getRecordedSessions(),
        focusSessionRepository.getActiveTimer(),
      ]);

      const currentFilter = get().historyFilter;
      const filteredSessions =
        await focusSessionRepository.getRecordedSessions(currentFilter);
      const historySummary = focusSessionRepository.computeHistorySummary(
        allSessions,
        filteredSessions,
      );

      let activeTimer: ActiveFocusTimerRecord | null = null;
      let recoveredBannerVisible = false;

      if (persistedActive) {
        activeTimer = reconstructRecoveredTimer(persistedActive, nowMs);
        await focusSessionRepository.saveActiveTimer(activeTimer);
        recoveredBannerVisible = true;
      }

      if (!tabListenerUnsubscribe) {
        tabListenerUnsubscribe = focusTabCoordinator.subscribe((event) => {
          if (event.type === 'TIMER_UPDATED') {
            set({
              activeTimer: event.record,
              externalTabActive: Boolean(
                event.record &&
                  event.record.status === 'running' &&
                  event.record.ownerTabId !== getFocusTabId(),
              ),
            });
          } else if (event.type === 'SESSION_SAVED') {
            void get().loadFocusModule();
            void syncConnectedStores();
          }
        });
      }

      set({
        status: 'ready',
        preferences,
        sessions: allSessions,
        filteredSessions,
        historySummary,
        activeTimer,
        recoveredBannerVisible,
        isDistractionFree:
          get().status === 'idle'
            ? preferences.distractionFreeDefault
            : get().isDistractionFree,
      });
    } catch {
      set({ status: 'error' });
    }
  },

  startSession: async (params) => {
    const prefs =
      get().preferences ?? (await focusSessionRepository.getPreferences());
    const nowMs = params.nowMs ?? Date.now();

    const record = createActiveFocusTimer({
      mode: params.mode,
      subjectId: params.subjectId,
      subjectName: params.subjectName,
      subjectColorKey: params.subjectColorKey,
      subjectIconKey: params.subjectIconKey,
      topicId: params.topicId,
      topicTitle: params.topicTitle,
      timetableSessionId: params.timetableSessionId,
      sessionTitle: params.sessionTitle,
      sessionType: params.sessionType,
      plannedMinutes: params.plannedMinutes,
      notes: params.notes,
      preferences: prefs,
      ownerTabId: getFocusTabId(),
      nowMs,
    });

    const saved = await focusSessionRepository.saveActiveTimer(record);
    focusTabCoordinator.broadcastTimerUpdate(saved);

    // If linked to a timetable block, mark it as in_progress
    if (params.timetableSessionId) {
      const occMatch = params.timetableSessionId.match(
        /^(.+)_occ_(\d{4}-\d{2}-\d{2})$/,
      );
      const masterId = occMatch ? occMatch[1] : params.timetableSessionId;
      try {
        const blocks = await timetableRepository.getMasterBlocks();
        const updatedBlocks = blocks.map((b) =>
          b.id === masterId ? { ...b, status: 'in_progress' as const } : b,
        );
        await timetableRepository.saveMasterBlocks(updatedBlocks);
        const modifiedBlock = updatedBlocks.find((b) => b.id === masterId);
        if (modifiedBlock) {
          try {
            await syncEngine.trackMutation(
              'timetable',
              modifiedBlock.id,
              'UPDATE',
              modifiedBlock as unknown as Record<string, unknown>,
            );
          } catch {
            // Non-fatal
          }
        }
        await useTimetableStore.getState().loadTimetable();
      } catch {
        // Non-blocking
      }
    }

    playFocusSoundCue('start', Boolean(prefs?.soundEnabled));

    set({
      activeTimer: saved,
      recoveredBannerVisible: false,
      completionDialogOpen: false,
      externalTabActive: false,
    });

    return saved;
  },

  pauseSession: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current || current.status !== 'running') return;

    const paused = pauseFocusTimer(current, nowMs);
    const saved = await focusSessionRepository.saveActiveTimer(paused);
    focusTabCoordinator.broadcastTimerUpdate(saved);
    playFocusSoundCue('pause', Boolean(get().preferences?.soundEnabled));
    set({ activeTimer: saved });
  },

  resumeSession: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current) return;

    if (current.status === 'running') {
      const updated: ActiveFocusTimerRecord = {
        ...current,
        ownerTabId: getFocusTabId(),
        hasClockAnomaly: false,
        lastHeartbeatAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      };
      const saved = await focusSessionRepository.saveActiveTimer(updated);
      focusTabCoordinator.broadcastTimerUpdate(saved);
      playFocusSoundCue('resume', Boolean(get().preferences?.soundEnabled));
      set({
        activeTimer: saved,
        recoveredBannerVisible: false,
        externalTabActive: false,
      });
      return;
    }

    if (current.status === 'break_running') {
      const updated: ActiveFocusTimerRecord = {
        ...current,
        ownerTabId: getFocusTabId(),
        hasClockAnomaly: false,
        lastHeartbeatAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      };
      const saved = await focusSessionRepository.saveActiveTimer(updated);
      focusTabCoordinator.broadcastTimerUpdate(saved);
      set({
        activeTimer: saved,
        recoveredBannerVisible: false,
        externalTabActive: false,
      });
      return;
    }

    if (current.status === 'break_paused') {
      const resumed = {
        ...resumeBreakTimer(current, nowMs),
        ownerTabId: getFocusTabId(),
        hasClockAnomaly: false,
      };
      const saved = await focusSessionRepository.saveActiveTimer(resumed);
      focusTabCoordinator.broadcastTimerUpdate(saved);
      playFocusSoundCue('resume', Boolean(get().preferences?.soundEnabled));
      set({
        activeTimer: saved,
        recoveredBannerVisible: false,
        externalTabActive: false,
      });
      return;
    }

    if (current.status !== 'paused' && current.status !== 'interrupted') {
      return;
    }

    const resumed = {
      ...resumeFocusTimer(current, nowMs),
      ownerTabId: getFocusTabId(),
      hasClockAnomaly: false,
    };
    const saved = await focusSessionRepository.saveActiveTimer(resumed);
    focusTabCoordinator.broadcastTimerUpdate(saved);
    playFocusSoundCue('resume', Boolean(get().preferences?.soundEnabled));
    set({
      activeTimer: saved,
      recoveredBannerVisible: false,
      externalTabActive: false,
    });
  },

  startBreak: async (nowMs = Date.now(), kind) => {
    const current = get().activeTimer;
    if (!current) return;

    const next = startBreakTimer(current, nowMs, kind);
    const saved = await focusSessionRepository.saveActiveTimer(next);
    focusTabCoordinator.broadcastTimerUpdate(saved);
    playFocusSoundCue('break_start', Boolean(get().preferences?.soundEnabled));
    set({
      activeTimer: saved,
      completionDialogOpen: false,
      recoveredBannerVisible: false,
    });
  },

  pauseBreak: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current || current.status !== 'break_running') return;

    const next = pauseBreakTimer(current, nowMs);
    const saved = await focusSessionRepository.saveActiveTimer(next);
    focusTabCoordinator.broadcastTimerUpdate(saved);
    playFocusSoundCue('pause', Boolean(get().preferences?.soundEnabled));
    set({ activeTimer: saved });
  },

  resumeBreak: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current || current.status !== 'break_paused') return;

    const next = resumeBreakTimer(current, nowMs);
    const saved = await focusSessionRepository.saveActiveTimer(next);
    focusTabCoordinator.broadcastTimerUpdate(saved);
    playFocusSoundCue('resume', Boolean(get().preferences?.soundEnabled));
    set({ activeTimer: saved });
  },

  finishBreakAndResumeFocus: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current) return;
    const prefs =
      get().preferences ?? (await focusSessionRepository.getPreferences());
    const cycleMinutes =
      current.mode === 'pomodoro'
        ? prefs.pomodoro.focusDurationMinutes
        : current.plannedMinutes || prefs.defaultCountdownMinutes;

    const next = startNextFocusFromBreak(current, cycleMinutes, nowMs);
    const saved = await focusSessionRepository.saveActiveTimer(next);
    focusTabCoordinator.broadcastTimerUpdate(saved);
    playFocusSoundCue('break_complete', Boolean(prefs?.soundEnabled));
    set({
      activeTimer: saved,
      completionDialogOpen: false,
      recoveredBannerVisible: false,
    });
  },

  tickCheckCompletion: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current) return;

    const snap = computeTimerSnapshot(current, nowMs);
    const prefs = get().preferences;

    if (current.status === 'running' && snap.isTargetReached) {
      if (current.mode === 'pomodoro' && current.autoStartBreaks) {
        playFocusSoundCue('interval_complete', Boolean(prefs?.soundEnabled));
        const onBreak = startBreakTimer(current, nowMs);
        const saved = await focusSessionRepository.saveActiveTimer(onBreak);
        focusTabCoordinator.broadcastTimerUpdate(saved);
        set({ activeTimer: saved });
        return;
      }

      playFocusSoundCue('session_complete', Boolean(prefs?.soundEnabled));
      const completed = markTimerCompletedState(current, nowMs);
      const saved = await focusSessionRepository.saveActiveTimer(completed);
      focusTabCoordinator.broadcastTimerUpdate(saved);
      set({
        activeTimer: saved,
        completionDialogOpen: true,
      });
    } else if (current.status === 'break_running' && snap.isBreakTargetReached) {
      playFocusSoundCue('break_complete', Boolean(prefs?.soundEnabled));

      if (current.autoStartFocus) {
        await get().finishBreakAndResumeFocus(nowMs);
        return;
      }

      const pausedBreak = pauseBreakTimer(current, nowMs);
      const saved = await focusSessionRepository.saveActiveTimer(pausedBreak);
      focusTabCoordinator.broadcastTimerUpdate(saved);
      set({ activeTimer: saved });
    }
  },

  heartbeatActiveTimer: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current) return;
    if (
      current.status !== 'running' &&
      current.status !== 'break_running'
    ) {
      return;
    }
    const updated: ActiveFocusTimerRecord = {
      ...current,
      lastHeartbeatAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    };
    await focusSessionRepository.saveActiveTimer(updated);
    set({ activeTimer: updated });
  },

  openFinishSummary: async (nowMs = Date.now()) => {
    const current = get().activeTimer;
    if (!current) return;

    playFocusSoundCue(
      'session_complete',
      Boolean(get().preferences?.soundEnabled),
    );
    const completed = markTimerCompletedState(current, nowMs);
    const saved = await focusSessionRepository.saveActiveTimer(completed);
    focusTabCoordinator.broadcastTimerUpdate(saved);
    set({
      activeTimer: saved,
      completionDialogOpen: true,
      recoveredBannerVisible: false,
    });
  },

  saveAndFinishActiveSession: async (options = {}) => {
    const current = get().activeTimer;
    if (!current) return null;

    const nowMs = options.nowMs ?? Date.now();
    const snap = computeTimerSnapshot(current, nowMs);
    const MAX_SINGLE_SESSION_MS = 12 * 60 * 60 * 1000;
    const finalActiveMs = Math.min(
      MAX_SINGLE_SESSION_MS,
      options.overrideActiveMs !== undefined
        ? Math.max(0, Math.round(options.overrideActiveMs))
        : snap.focusedMs,
    );

    const finalNotes =
      options.notes !== undefined ? options.notes : current.notes;

    const endedAtIso = new Date(nowMs).toISOString();
    const markCompleted =
      options.markTimetableCompleted !== undefined
        ? options.markTimetableCompleted
        : current.plannedMinutes > 0
          ? finalActiveMs >= current.plannedMinutes * 60_000 * 0.8
          : true;

    const savedSession = await focusSessionRepository.saveFocusSession({
      id: current.id,
      subjectId: current.subjectId,
      subjectName: current.subjectName,
      topicId: current.topicId,
      topicTitle: current.topicTitle,
      timetableBlockId: current.timetableSessionId,
      sessionTitle: current.sessionTitle,
      sessionType: current.sessionType,
      timerMode: current.mode,
      plannedMinutes: current.plannedMinutes,
      recordingMethod: 'timer',
      status: options.status ?? 'completed',
      activeMs: finalActiveMs,
      pausedMs: snap.pausedMs,
      breakMs: snap.totalBreakMs,
      pauseCount: current.pauseCount,
      completedPomodoroCycles:
        current.mode === 'pomodoro'
          ? Math.max(1, current.completedFocusCycles)
          : 0,
      notes: finalNotes,
      startedAt: current.startedAt,
      endedAt: endedAtIso,
      markTimetableSessionCompleted: markCompleted,
    });

    await focusSessionRepository.clearActiveTimer();
    try {
      await syncEngine.trackMutation(
        'study_session',
        savedSession.id,
        'CREATE',
        savedSession as unknown as Record<string, unknown>,
      );
      if (savedSession.timetableBlockId) {
        const blocks = await timetableRepository.getMasterBlocks();
        const occMatch = savedSession.timetableBlockId.match(
          /^(.+)_occ_(\d{4}-\d{2}-\d{2})$/,
        );
        const masterId = occMatch ? occMatch[1] : savedSession.timetableBlockId;
        const linkedBlock = blocks.find((b) => b.id === masterId);
        if (linkedBlock) {
          await syncEngine.trackMutation(
            'timetable',
            linkedBlock.id,
            'UPDATE',
            linkedBlock as unknown as Record<string, unknown>,
          );
        }
      }
    } catch {
      // Non-fatal offline sync queue enqueue
    }
    focusTabCoordinator.broadcastTimerUpdate(null);
    focusTabCoordinator.broadcastSessionSaved(savedSession.id);

    const allSessions = await focusSessionRepository.getRecordedSessions();
    const filteredSessions = await focusSessionRepository.getRecordedSessions(
      get().historyFilter,
    );
    const historySummary = focusSessionRepository.computeHistorySummary(
      allSessions,
      filteredSessions,
    );

    set({
      activeTimer: null,
      recoveredBannerVisible: false,
      completionDialogOpen: false,
      lastCompletedSession: savedSession,
      sessions: allSessions,
      filteredSessions,
      historySummary,
    });

    await syncConnectedStores();
    return savedSession;
  },

  discardActiveSession: async () => {
    await focusSessionRepository.clearActiveTimer();
    focusTabCoordinator.broadcastTimerUpdate(null);
    set({
      activeTimer: null,
      recoveredBannerVisible: false,
      completionDialogOpen: false,
    });
  },

  updateNotesDraft: async (notes) => {
    const current = get().activeTimer;
    if (!current) return;
    const updated = await focusSessionRepository.saveActiveTimer({
      ...current,
      notes,
    });
    set({ activeTimer: updated });
  },

  savePreferences: async (patch) => {
    const updated = await focusSessionRepository.savePreferences(patch);
    set({ preferences: updated });
    return updated;
  },

  setHistoryFilter: async (patch) => {
    const nextFilter: FocusSessionHistoryFilter = {
      ...get().historyFilter,
      ...patch,
    };
    const allSessions = await focusSessionRepository.getRecordedSessions();
    const filteredSessions =
      await focusSessionRepository.getRecordedSessions(nextFilter);
    const historySummary = focusSessionRepository.computeHistorySummary(
      allSessions,
      filteredSessions,
    );
    set({
      historyFilter: nextFilter,
      sessions: allSessions,
      filteredSessions,
      historySummary,
    });
  },

  resetHistoryFilter: async () => {
    const allSessions = await focusSessionRepository.getRecordedSessions();
    const historySummary = focusSessionRepository.computeHistorySummary(
      allSessions,
      allSessions,
    );
    set({
      historyFilter: DEFAULT_FILTER,
      sessions: allSessions,
      filteredSessions: allSessions,
      historySummary,
    });
  },

  updateRecordedSession: async (input) => {
    const updated = await focusSessionRepository.updateRecordedSession(input);
    if (updated) {
      try {
        await syncEngine.trackMutation(
          'study_session',
          updated.id,
          'UPDATE',
          updated as unknown as Record<string, unknown>,
        );
      } catch {
        // Non-fatal offline sync queue enqueue
      }
    }
    const allSessions = await focusSessionRepository.getRecordedSessions();
    const filteredSessions = await focusSessionRepository.getRecordedSessions(
      get().historyFilter,
    );
    const historySummary = focusSessionRepository.computeHistorySummary(
      allSessions,
      filteredSessions,
    );
    set({
      sessions: allSessions,
      filteredSessions,
      historySummary,
    });
    await syncConnectedStores();
    return updated;
  },

  deleteRecordedSession: async (sessionId) => {
    await focusSessionRepository.deleteRecordedSession(sessionId);
    try {
      await syncEngine.trackMutation('study_session', sessionId, 'DELETE', null);
    } catch {
      // Non-fatal offline sync queue enqueue
    }
    const allSessions = await focusSessionRepository.getRecordedSessions();
    const filteredSessions = await focusSessionRepository.getRecordedSessions(
      get().historyFilter,
    );
    const historySummary = focusSessionRepository.computeHistorySummary(
      allSessions,
      filteredSessions,
    );
    set({
      sessions: allSessions,
      filteredSessions,
      historySummary,
    });
    await syncConnectedStores();
  },

  logManualStudySession: async (input) => {
    const durationMs =
      Math.min(720, Math.max(1, Math.round(input.durationMinutes))) * 60_000;
    const endedAt = new Date().toISOString();
    const startedAt = new Date(Date.now() - durationMs).toISOString();

    const saved = await focusSessionRepository.saveFocusSession({
      subjectId: input.subjectId,
      subjectName: input.subjectName,
      topicId: input.topicId,
      topicTitle: input.topicTitle,
      sessionTitle: input.sessionTitle,
      recordingMethod: 'manual',
      status: 'completed',
      activeMs: durationMs,
      notes: input.notes,
      startedAt,
      endedAt,
      localDate: input.localDate,
    });

    try {
      await syncEngine.trackMutation(
        'study_session',
        saved.id,
        'CREATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal offline sync queue enqueue
    }

    const allSessions = await focusSessionRepository.getRecordedSessions();
    const filteredSessions = await focusSessionRepository.getRecordedSessions(
      get().historyFilter,
    );
    const historySummary = focusSessionRepository.computeHistorySummary(
      allSessions,
      filteredSessions,
    );
    set({
      sessions: allSessions,
      filteredSessions,
      historySummary,
    });
    await syncConnectedStores();
    return saved;
  },

  setDistractionFree: (enabled) => set({ isDistractionFree: enabled }),
  dismissRecoveryBanner: () => set({ recoveredBannerVisible: false }),
  setCompletionDialogOpen: (open) => set({ completionDialogOpen: open }),
}));
