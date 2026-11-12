import { generateId } from '@/lib/utils/id';
import type {
  ActiveFocusTimerRecord,
  ComputedTimerSnapshot,
  FocusTimerMode,
  FocusTimerPreferences,
  FocusTimerStateStatus,
  PomodoroBreakKind,
  StartFocusTimerInput,
  StudentOnboardingProfile,
} from '@/types/domain';

/**
 * Maximum plausible continuous focus segment without any pause or interaction (8 hours).
 * If a running segment exceeds this (e.g., laptop left open for days or system clock jumped forward),
 * we flag `hasClockAnomaly: true` so the recovery screen prompts the student to confirm/edit the time.
 */
export const CLOCK_ANOMALY_MAX_CONTINUOUS_MS = 8 * 60 * 60 * 1000;

/**
 * Tolerance for minor clock jitter (-2 seconds). Anything more negative is flagged as a clock anomaly.
 */
export const CLOCK_ANOMALY_NEGATIVE_TOLERANCE_MS = -2000;

export const COUNTDOWN_PRESET_MINUTES = [15, 25, 30, 45, 50, 60, 90] as const;

const VALID_STATE_TRANSITIONS: Record<FocusTimerStateStatus, FocusTimerStateStatus[]> = {
  idle: ['running'],
  running: ['paused', 'break_running', 'completed', 'interrupted', 'idle'],
  paused: ['running', 'break_running', 'completed', 'interrupted', 'idle'],
  break_running: ['break_paused', 'running', 'completed', 'interrupted', 'idle'],
  break_paused: ['break_running', 'running', 'completed', 'interrupted', 'idle'],
  completed: ['running', 'break_running', 'idle'],
  interrupted: ['running', 'paused', 'completed', 'idle'],
};

export function canTransitionTimerState(
  from: FocusTimerStateStatus,
  to: FocusTimerStateStatus,
): boolean {
  if (from === to) return true;
  return VALID_STATE_TRANSITIONS[from]?.includes(to) ?? false;
}

export function createDefaultFocusPreferences(
  profile?: StudentOnboardingProfile | null,
): FocusTimerPreferences {
  const focusDuration = profile?.preferences?.sessionDurationMinutes ?? 25;
  const breakDuration = profile?.preferences?.breakDurationMinutes ?? 5;
  const preferPomodoro = focusDuration <= 30;

  return {
    userId: profile?.userId ?? 'local-student',
    defaultMode: preferPomodoro ? 'pomodoro' : 'countdown',
    defaultCountdownMinutes: Math.max(
      15,
      Math.min(180, focusDuration >= 15 ? focusDuration : 45),
    ),
    pomodoro: {
      focusDurationMinutes: Math.max(5, Math.min(120, preferPomodoro ? focusDuration : 25)),
      shortBreakMinutes: Math.max(1, Math.min(30, breakDuration)),
      longBreakMinutes: Math.max(10, Math.min(60, breakDuration * 3)),
      sessionsBeforeLongBreak: 4,
      autoStartBreaks: false,
      autoStartFocus: false,
    },
    soundEnabled: true,
    browserNotificationsEnabled: false,
    distractionFreeDefault: false,
    updatedAt: new Date().toISOString(),
  };
}

export function resolveTargetFocusMinutes(
  mode: FocusTimerMode,
  plannedMinutes: number | undefined,
  preferences: FocusTimerPreferences,
): number {
  if (mode === 'stopwatch') {
    return plannedMinutes && plannedMinutes > 0 ? Math.round(plannedMinutes) : 0;
  }
  if (mode === 'pomodoro') {
    return Math.max(1, Math.round(preferences.pomodoro.focusDurationMinutes));
  }
  // countdown
  const requested =
    plannedMinutes && plannedMinutes > 0
      ? Math.round(plannedMinutes)
      : preferences.defaultCountdownMinutes;
  return Math.max(1, Math.min(360, requested));
}

export function createActiveFocusTimer(
  input: StartFocusTimerInput,
): ActiveFocusTimerRecord {
  const nowMs = input.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const targetMinutes = resolveTargetFocusMinutes(
    input.mode,
    input.plannedMinutes,
    input.preferences,
  );
  const targetFocusMs =
    input.mode === 'stopwatch' ? 0 : targetMinutes * 60_000;
  const shortBreakMinutes = Math.max(1, input.preferences.pomodoro.shortBreakMinutes);
  const longBreakMinutes = Math.max(1, input.preferences.pomodoro.longBreakMinutes);

  return {
    id: `focus-session-${generateId()}`,
    userId: input.preferences.userId || 'local-student',
    ownerTabId: input.ownerTabId,
    status: 'running',
    mode: input.mode,
    subjectId: input.subjectId,
    subjectName: input.subjectName,
    subjectColorKey: input.subjectColorKey,
    subjectIconKey: input.subjectIconKey,
    topicId: input.topicId,
    topicTitle: input.topicTitle,
    timetableSessionId: input.timetableSessionId,
    sessionTitle:
      input.sessionTitle?.trim() ||
      (input.topicTitle ? `${input.subjectName}: ${input.topicTitle}` : input.subjectName),
    sessionType: input.sessionType ?? 'study',
    plannedMinutes:
      input.plannedMinutes && input.plannedMinutes > 0
        ? Math.round(input.plannedMinutes)
        : targetMinutes,
    targetFocusMs,
    targetBreakMs: shortBreakMinutes * 60_000,
    currentBreakKind: 'short',
    completedFocusCycles: 0,
    sessionsBeforeLongBreak: Math.max(
      1,
      input.preferences.pomodoro.sessionsBeforeLongBreak,
    ),
    shortBreakMinutes,
    longBreakMinutes,
    autoStartBreaks: input.preferences.pomodoro.autoStartBreaks,
    autoStartFocus: input.preferences.pomodoro.autoStartFocus,
    startedAt: nowIso,
    startedAtMs: nowMs,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    currentSegmentStartedAtMs: nowMs,
    pausedAtMs: null,
    accumulatedFocusMs: 0,
    accumulatedPauseMs: 0,
    accumulatedBreakMs: 0,
    currentBreakElapsedMs: 0,
    pauseCount: 0,
    notes: input.notes ?? '',
    hasClockAnomaly: false,
    updatedAt: nowIso,
  };
}

/**
 * Pure timestamp-based snapshot calculator.
 * Never relies on interval tick counts; always computes elapsed and remaining
 * time from stored wall-clock timestamps and `nowMs`.
 */
export function computeTimerSnapshot(
  record: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
): ComputedTimerSnapshot {
  let focusedMs = record.accumulatedFocusMs;
  let pausedMs = record.accumulatedPauseMs;
  let totalBreakMs = record.accumulatedBreakMs;
  let currentBreakElapsedMs = record.currentBreakElapsedMs;
  let hasClockAnomaly = Boolean(record.hasClockAnomaly);
  let anomalyReason = record.anomalyReason;

  if (record.status === 'running' && record.currentSegmentStartedAtMs !== null) {
    const rawDelta = nowMs - record.currentSegmentStartedAtMs;
    if (rawDelta < CLOCK_ANOMALY_NEGATIVE_TOLERANCE_MS) {
      hasClockAnomaly = true;
      anomalyReason = 'negative_delta';
    } else if (rawDelta > CLOCK_ANOMALY_MAX_CONTINUOUS_MS) {
      hasClockAnomaly = true;
      anomalyReason = 'excessive_continuous_run';
    }
    const safeDelta = Math.max(
      0,
      Math.min(rawDelta, CLOCK_ANOMALY_MAX_CONTINUOUS_MS),
    );
    focusedMs += safeDelta;
  } else if (record.status === 'paused' && record.pausedAtMs !== null) {
    const rawPauseDelta = nowMs - record.pausedAtMs;
    if (rawPauseDelta >= 0) {
      pausedMs += rawPauseDelta;
    }
  } else if (
    record.status === 'break_running' &&
    record.currentSegmentStartedAtMs !== null
  ) {
    const rawBreakDelta = nowMs - record.currentSegmentStartedAtMs;
    const safeBreakDelta = Math.max(
      0,
      Math.min(rawBreakDelta, CLOCK_ANOMALY_MAX_CONTINUOUS_MS),
    );
    currentBreakElapsedMs += safeBreakDelta;
    totalBreakMs += safeBreakDelta;
  } else if (record.status === 'break_paused' && record.pausedAtMs !== null) {
    const rawPauseDelta = nowMs - record.pausedAtMs;
    if (rawPauseDelta >= 0) {
      pausedMs += rawPauseDelta;
    }
  }

  const targetFocusMs = record.targetFocusMs;
  const remainingFocusMs =
    targetFocusMs > 0 ? Math.max(0, targetFocusMs - focusedMs) : 0;
  const focusProgressPercentage =
    targetFocusMs > 0
      ? Math.min(100, Math.round((focusedMs / targetFocusMs) * 100))
      : 0;
  const isTargetReached = targetFocusMs > 0 && focusedMs >= targetFocusMs;

  const targetBreakMs = Math.max(1000, record.targetBreakMs);
  const remainingBreakMs = Math.max(0, targetBreakMs - currentBreakElapsedMs);
  const breakProgressPercentage = Math.min(
    100,
    Math.round((currentBreakElapsedMs / targetBreakMs) * 100),
  );
  const isBreakTargetReached = currentBreakElapsedMs >= targetBreakMs;

  const focusedSeconds = Math.floor(focusedMs / 1000);
  const focusedMinutesRounded =
    focusedMs > 0 ? Math.max(1, Math.round(focusedMs / 60_000)) : 0;
  const totalWallClockMs = Math.max(0, nowMs - record.startedAtMs);

  return {
    status: record.status,
    mode: record.mode,
    focusedMs,
    focusedSeconds,
    focusedMinutesRounded,
    remainingFocusMs,
    focusProgressPercentage,
    pausedMs,
    totalBreakMs,
    currentBreakElapsedMs,
    remainingBreakMs,
    breakProgressPercentage,
    totalWallClockMs,
    isTargetReached,
    isBreakTargetReached,
    hasClockAnomaly,
    anomalyReason,
  };
}

export function pauseFocusTimer(
  record: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
): ActiveFocusTimerRecord {
  if (record.status !== 'running') {
    return record;
  }
  const snap = computeTimerSnapshot(record, nowMs);
  const nowIso = new Date(nowMs).toISOString();

  return {
    ...record,
    status: 'paused',
    accumulatedFocusMs: snap.focusedMs,
    currentSegmentStartedAtMs: null,
    pausedAtMs: nowMs,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    pauseCount: record.pauseCount + 1,
    hasClockAnomaly: snap.hasClockAnomaly,
    anomalyReason: snap.anomalyReason,
    updatedAt: nowIso,
  };
}

export function resumeFocusTimer(
  record: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
): ActiveFocusTimerRecord {
  if (record.status !== 'paused' && record.status !== 'interrupted') {
    return record;
  }
  const additionalPauseMs =
    record.pausedAtMs !== null ? Math.max(0, nowMs - record.pausedAtMs) : 0;
  const nowIso = new Date(nowMs).toISOString();

  return {
    ...record,
    status: 'running',
    accumulatedPauseMs: record.accumulatedPauseMs + additionalPauseMs,
    currentSegmentStartedAtMs: nowMs,
    pausedAtMs: null,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    updatedAt: nowIso,
  };
}

export function startBreakTimer(
  record: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
  explicitBreakKind?: PomodoroBreakKind,
): ActiveFocusTimerRecord {
  const snap = computeTimerSnapshot(record, nowMs);
  const nowIso = new Date(nowMs).toISOString();

  // If transitioning from a focus interval in Pomodoro or Countdown mode, increment cycle count if target was reached or transitioning to break
  const completedCycles =
    record.status === 'running' ||
    record.status === 'paused' ||
    record.status === 'completed'
      ? record.completedFocusCycles + 1
      : record.completedFocusCycles;

  const isLongBreak =
    explicitBreakKind === 'long' ||
    (!explicitBreakKind &&
      completedCycles > 0 &&
      completedCycles % Math.max(1, record.sessionsBeforeLongBreak) === 0);

  const breakKind: PomodoroBreakKind = isLongBreak ? 'long' : 'short';
  const breakMinutes = isLongBreak
    ? record.longBreakMinutes
    : record.shortBreakMinutes;

  return {
    ...record,
    status: 'break_running',
    accumulatedFocusMs: snap.focusedMs,
    accumulatedPauseMs: snap.pausedMs,
    completedFocusCycles: completedCycles,
    currentBreakKind: breakKind,
    targetBreakMs: Math.max(1, breakMinutes) * 60_000,
    currentBreakElapsedMs: 0,
    currentSegmentStartedAtMs: nowMs,
    pausedAtMs: null,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    updatedAt: nowIso,
  };
}

export function pauseBreakTimer(
  record: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
): ActiveFocusTimerRecord {
  if (record.status !== 'break_running') {
    return record;
  }
  const snap = computeTimerSnapshot(record, nowMs);
  const nowIso = new Date(nowMs).toISOString();

  return {
    ...record,
    status: 'break_paused',
    accumulatedBreakMs: snap.totalBreakMs,
    currentBreakElapsedMs: snap.currentBreakElapsedMs,
    currentSegmentStartedAtMs: null,
    pausedAtMs: nowMs,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    updatedAt: nowIso,
  };
}

export function resumeBreakTimer(
  record: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
): ActiveFocusTimerRecord {
  if (record.status !== 'break_paused') {
    return record;
  }
  const additionalPauseMs =
    record.pausedAtMs !== null ? Math.max(0, nowMs - record.pausedAtMs) : 0;
  const nowIso = new Date(nowMs).toISOString();

  return {
    ...record,
    status: 'break_running',
    accumulatedPauseMs: record.accumulatedPauseMs + additionalPauseMs,
    currentSegmentStartedAtMs: nowMs,
    pausedAtMs: null,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    updatedAt: nowIso,
  };
}

/**
 * Transitions from break (or completed cycle) back into focus mode.
 * In Pomodoro mode, starts the next cycle by expanding `targetFocusMs` by one focus cycle duration
 * so total `accumulatedFocusMs` across all cycles is preserved accurately!
 */
export function startNextFocusFromBreak(
  record: ActiveFocusTimerRecord,
  focusCycleMinutes: number,
  nowMs: number = Date.now(),
): ActiveFocusTimerRecord {
  const snap = computeTimerSnapshot(record, nowMs);
  const nowIso = new Date(nowMs).toISOString();
  const cycleMs = Math.max(1, focusCycleMinutes) * 60_000;
  const nextTargetFocusMs =
    record.mode === 'stopwatch' ? 0 : snap.focusedMs + cycleMs;

  return {
    ...record,
    status: 'running',
    accumulatedFocusMs: snap.focusedMs,
    accumulatedBreakMs: snap.totalBreakMs,
    currentBreakElapsedMs: 0,
    targetFocusMs: nextTargetFocusMs,
    currentSegmentStartedAtMs: nowMs,
    pausedAtMs: null,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    updatedAt: nowIso,
  };
}

export function markTimerCompletedState(
  record: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
): ActiveFocusTimerRecord {
  const snap = computeTimerSnapshot(record, nowMs);
  const nowIso = new Date(nowMs).toISOString();

  // If countdown/pomodoro reached target, cap the segment at targetFocusMs unless user explicitly finished early
  const finalFocusMs =
    record.targetFocusMs > 0 && snap.focusedMs >= record.targetFocusMs
      ? record.targetFocusMs
      : snap.focusedMs;

  const completedCycles =
    record.mode === 'pomodoro' && snap.isTargetReached
      ? record.completedFocusCycles + 1
      : record.completedFocusCycles;

  return {
    ...record,
    status: 'completed',
    accumulatedFocusMs: finalFocusMs,
    accumulatedPauseMs: snap.pausedMs,
    accumulatedBreakMs: snap.totalBreakMs,
    completedFocusCycles: completedCycles,
    currentSegmentStartedAtMs: null,
    pausedAtMs: null,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    hasClockAnomaly: snap.hasClockAnomaly,
    anomalyReason: snap.anomalyReason,
    updatedAt: nowIso,
  };
}

/**
 * Reconstructs a persisted active timer after a browser refresh, tab reopen, or crash.
 * - If it was `paused` or `break_paused`, paused time since the pause timestamp is NOT added to focus time.
 * - If it was `running`, elapsed time is reconstructed from `currentSegmentStartedAtMs` up to `nowMs`
 *   (or capped at `targetFocusMs` for countdown/pomodoro if the target elapsed while away).
 * - If a clock anomaly is detected (negative delta or > 8 hours continuous run), the session is placed in
 *   `'interrupted'` state with `hasClockAnomaly: true` so the student can verify the duration before saving.
 */
export function reconstructRecoveredTimer(
  persisted: ActiveFocusTimerRecord,
  nowMs: number = Date.now(),
): ActiveFocusTimerRecord {
  const snap = computeTimerSnapshot(persisted, nowMs);
  const nowIso = new Date(nowMs).toISOString();

  if (snap.hasClockAnomaly) {
    // Freeze at last known heartbeat or accumulated time (capped at max continuous segment) so anomalous jump isn't blindly committed
    const heartbeatSegmentDelta =
      persisted.currentSegmentStartedAtMs !== null &&
      persisted.lastHeartbeatAtMs > persisted.currentSegmentStartedAtMs
        ? Math.min(
            CLOCK_ANOMALY_MAX_CONTINUOUS_MS,
            Math.max(
              0,
              persisted.lastHeartbeatAtMs - persisted.currentSegmentStartedAtMs,
            ),
          )
        : 0;
    const safeRecoveredMs = Math.min(
      CLOCK_ANOMALY_MAX_CONTINUOUS_MS,
      Math.max(0, persisted.accumulatedFocusMs) + heartbeatSegmentDelta,
    );

    return {
      ...persisted,
      status: 'interrupted',
      accumulatedFocusMs: safeRecoveredMs,
      currentSegmentStartedAtMs: null,
      pausedAtMs: nowMs,
      hasClockAnomaly: true,
      anomalyReason: snap.anomalyReason,
      updatedAt: nowIso,
    };
  }

  // If countdown or pomodoro reached its target while the tab was closed/refreshed:
  if (
    persisted.status === 'running' &&
    persisted.targetFocusMs > 0 &&
    snap.focusedMs >= persisted.targetFocusMs
  ) {
    return {
      ...persisted,
      status: 'completed',
      accumulatedFocusMs: persisted.targetFocusMs,
      completedFocusCycles:
        persisted.mode === 'pomodoro'
          ? persisted.completedFocusCycles + 1
          : persisted.completedFocusCycles,
      currentSegmentStartedAtMs: null,
      pausedAtMs: null,
      lastTransitionAtMs: nowMs,
      lastHeartbeatAtMs: nowMs,
      updatedAt: nowIso,
    };
  }

  return {
    ...persisted,
    hasClockAnomaly: false,
    updatedAt: nowIso,
  };
}

/**
 * Formats milliseconds into `MM:SS` or `HH:MM:SS` tabular clock readout.
 */
export function formatTimerClock(ms: number): string {
  const clampedMs = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(clampedMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    const hh = String(hours).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export type FocusSoundCue =
  | 'start'
  | 'pause'
  | 'resume'
  | 'interval_complete'
  | 'break_start'
  | 'break_complete'
  | 'session_complete';

/**
 * Plays subtle, non-harsh synthesized sound cues for Focus Mode events using Web Audio API.
 * Respects user mute/sound preferences and cleans up AudioContext after playback.
 */
export function playFocusSoundCue(
  cue: FocusSoundCue,
  enabled: boolean,
  volumePercent = 70,
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const masterPeak = Math.max(0.01, Math.min(0.16, (volumePercent / 100) * 0.14));

    const cueNotes: Record<
      FocusSoundCue,
      Array<{ freq: number; delay: number; duration: number; type?: OscillatorType }>
    > = {
      start: [
        { freq: 523.25, delay: 0, duration: 0.18, type: 'sine' },
        { freq: 659.25, delay: 0.09, duration: 0.26, type: 'sine' },
      ],
      pause: [
        { freq: 587.33, delay: 0, duration: 0.15, type: 'sine' },
        { freq: 440.0, delay: 0.08, duration: 0.22, type: 'sine' },
      ],
      resume: [
        { freq: 493.88, delay: 0, duration: 0.15, type: 'sine' },
        { freq: 659.25, delay: 0.08, duration: 0.24, type: 'sine' },
      ],
      interval_complete: [
        { freq: 523.25, delay: 0, duration: 0.35, type: 'sine' },
        { freq: 659.25, delay: 0.12, duration: 0.38, type: 'sine' },
        { freq: 783.99, delay: 0.24, duration: 0.5, type: 'sine' },
      ],
      break_start: [
        { freq: 392.0, delay: 0, duration: 0.3, type: 'triangle' },
        { freq: 493.88, delay: 0.12, duration: 0.35, type: 'sine' },
        { freq: 587.33, delay: 0.24, duration: 0.45, type: 'sine' },
      ],
      break_complete: [
        { freq: 587.33, delay: 0, duration: 0.25, type: 'sine' },
        { freq: 783.99, delay: 0.11, duration: 0.3, type: 'sine' },
        { freq: 1046.5, delay: 0.22, duration: 0.45, type: 'sine' },
      ],
      session_complete: [
        { freq: 523.25, delay: 0, duration: 0.35, type: 'sine' },
        { freq: 659.25, delay: 0.11, duration: 0.38, type: 'sine' },
        { freq: 783.99, delay: 0.22, duration: 0.42, type: 'sine' },
        { freq: 1046.5, delay: 0.34, duration: 0.6, type: 'sine' },
      ],
    };

    const sequence = cueNotes[cue] ?? cueNotes.interval_complete;
    let maxEnd = 0;

    sequence.forEach(({ freq, delay, duration, type = 'sine' }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0005, now + delay);
      gain.gain.exponentialRampToValueAtTime(masterPeak, now + delay + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.04);
      maxEnd = Math.max(maxEnd, delay + duration + 0.1);
    });

    setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, Math.ceil(maxEnd * 1000) + 100);
  } catch {
    // Ignore audio context restriction errors
  }
}

/**
 * Plays a gentle chime when a focus interval completes.
 * Gracefully no-ops in test/headless environments or when sound is disabled.
 */
export function playFocusCompletionChime(enabled: boolean): void {
  playFocusSoundCue('session_complete', enabled);
}

