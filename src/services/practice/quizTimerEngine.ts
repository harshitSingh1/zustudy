import { generateId } from '@/lib/utils/id';
import type {
  PracticePausePolicy,
  PracticeTimingMode,
  QuizTimerRuntimeSnapshot,
  QuizTimerState,
} from '@/types/domain';

const PRACTICE_CHANNEL_NAME = 'zustudy.v1.practice.channel';
const PRACTICE_ATTEMPTS_STORAGE_KEY = 'zustudy.v1.practice.attempts';

const currentQuizTabId = `quiz-tab-${generateId()}`;

export function getQuizTabId(): string {
  return currentQuizTabId;
}

/**
 * Creates a fresh timestamp-based QuizTimerState.
 */
export function createInitialQuizTimerState(params: {
  timingMode: PracticeTimingMode;
  durationMinutes: number | null;
  pausePolicy: PracticePausePolicy;
  nowMs?: number;
  ownerTabId?: string;
}): QuizTimerState {
  const nowMs = params.nowMs ?? Date.now();
  const configuredDurationMs =
    params.timingMode === 'timed' &&
    typeof params.durationMinutes === 'number' &&
    params.durationMinutes > 0
      ? Math.round(params.durationMinutes * 60_000)
      : null;

  return {
    timingMode: params.timingMode,
    pausePolicy:
      params.timingMode === 'untimed' ? 'allowed' : params.pausePolicy,
    configuredDurationMs,
    startedAtMs: nowMs,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    pausedAtMs: null,
    accumulatedPausedMs: 0,
    accumulatedElapsedMs: 0,
    submittedAtMs: null,
    expiredByTimer: false,
    ownerTabId: params.ownerTabId ?? currentQuizTabId,
    hasClockAnomaly: false,
  };
}

/**
 * Pure timestamp-derived runtime snapshot of the quiz timer.
 * Never relies on interval tick counts. Handles negative/implausible clock jumps defensively.
 */
export function computeQuizTimerSnapshot(
  timer: QuizTimerState,
  nowMs: number = Date.now(),
): QuizTimerRuntimeSnapshot {
  const isPaused = timer.pausedAtMs !== null;
  const referenceNow =
    timer.submittedAtMs !== null
      ? timer.submittedAtMs
      : isPaused && timer.pausedAtMs !== null
        ? timer.pausedAtMs
        : nowMs;

  const rawSegmentDelta = referenceNow - timer.lastTransitionAtMs;
  const hasBackwardJump = rawSegmentDelta < -2000;
  const safeSegmentDelta = isPaused ? 0 : Math.max(0, rawSegmentDelta);

  const rawElapsed = timer.accumulatedElapsedMs + safeSegmentDelta;
  const configuredDurationMs = timer.configuredDurationMs;

  if (timer.timingMode === 'timed' && configuredDurationMs !== null) {
    const clampedElapsed = Math.min(configuredDurationMs, rawElapsed);
    const remainingMs = Math.max(0, configuredDurationMs - rawElapsed);
    const isExpired = remainingMs <= 0 || timer.expiredByTimer;
    const progressPercentage =
      configuredDurationMs > 0
        ? Math.min(
            100,
            Math.max(0, Math.round((clampedElapsed / configuredDurationMs) * 100)),
          )
        : 0;

    return {
      timingMode: 'timed',
      pausePolicy: timer.pausePolicy,
      isPaused,
      isExpired,
      elapsedActiveMs: clampedElapsed,
      remainingMs,
      configuredDurationMs,
      progressPercentage,
      hasClockAnomaly: timer.hasClockAnomaly || hasBackwardJump,
      clockAnomalyNote:
        timer.clockAnomalyNote ??
        (hasBackwardJump
          ? 'Device clock shift detected; elapsed duration was clamped defensively.'
          : undefined),
    };
  }

  return {
    timingMode: 'untimed',
    pausePolicy: timer.pausePolicy,
    isPaused,
    isExpired: false,
    elapsedActiveMs: rawElapsed,
    remainingMs: null,
    configuredDurationMs: null,
    progressPercentage: 0,
    hasClockAnomaly: timer.hasClockAnomaly || hasBackwardJump,
    clockAnomalyNote:
      timer.clockAnomalyNote ??
      (hasBackwardJump
        ? 'Device clock shift detected; elapsed duration was clamped defensively.'
        : undefined),
  };
}

/**
 * Pauses a quiz timer if pausing is permitted by its `pausePolicy`.
 */
export function pauseQuizTimer(
  timer: QuizTimerState,
  nowMs: number = Date.now(),
): QuizTimerState {
  if (timer.submittedAtMs !== null || timer.pausedAtMs !== null) {
    return timer;
  }
  if (timer.timingMode === 'timed' && timer.pausePolicy === 'disabled') {
    return timer;
  }

  const rawDelta = nowMs - timer.lastTransitionAtMs;
  const hasAnomaly = rawDelta < -2000;
  const delta = Math.max(0, rawDelta);

  return {
    ...timer,
    accumulatedElapsedMs: timer.accumulatedElapsedMs + delta,
    pausedAtMs: nowMs,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    hasClockAnomaly: timer.hasClockAnomaly || hasAnomaly,
    clockAnomalyNote: hasAnomaly
      ? 'System clock moved backward before pause; segment delta clamped to 0.'
      : timer.clockAnomalyNote,
  };
}

/**
 * Resumes a paused quiz timer, recording only the authorized paused interval.
 */
export function resumeQuizTimer(
  timer: QuizTimerState,
  nowMs: number = Date.now(),
): QuizTimerState {
  if (timer.submittedAtMs !== null || timer.pausedAtMs === null) {
    return timer;
  }

  const rawPausedDelta = nowMs - timer.pausedAtMs;
  const hasAnomaly = rawPausedDelta < -2000;
  const pausedDelta = Math.max(0, rawPausedDelta);

  return {
    ...timer,
    pausedAtMs: null,
    accumulatedPausedMs: timer.accumulatedPausedMs + pausedDelta,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    hasClockAnomaly: timer.hasClockAnomaly || hasAnomaly,
  };
}

/**
 * Updates the heartbeat timestamp on an active quiz timer.
 */
export function heartbeatQuizTimer(
  timer: QuizTimerState,
  nowMs: number = Date.now(),
): QuizTimerState {
  if (timer.submittedAtMs !== null) {
    return timer;
  }
  return {
    ...timer,
    lastHeartbeatAtMs: nowMs,
  };
}

/**
 * Finalizes the quiz timer on submission or expiry.
 */
export function finalizeQuizTimer(
  timer: QuizTimerState,
  nowMs: number = Date.now(),
  expiredByTimer: boolean = false,
): QuizTimerState {
  if (timer.submittedAtMs !== null) {
    return timer;
  }

  const snap = computeQuizTimerSnapshot(timer, nowMs);
  return {
    ...timer,
    pausedAtMs: null,
    accumulatedElapsedMs: snap.elapsedActiveMs,
    lastTransitionAtMs: nowMs,
    lastHeartbeatAtMs: nowMs,
    submittedAtMs: nowMs,
    expiredByTimer: expiredByTimer || snap.isExpired,
    hasClockAnomaly: snap.hasClockAnomaly,
    clockAnomalyNote: snap.clockAnomalyNote,
  };
}

export type QuizTabSyncEvent =
  | {
      type: 'ATTEMPT_UPDATED';
      senderTabId: string;
      attemptId: string;
      ownerTabId: string;
    }
  | {
      type: 'ATTEMPT_SUBMITTED';
      senderTabId: string;
      attemptId: string;
    }
  | {
      type: 'OWNERSHIP_CLAIMED';
      senderTabId: string;
      attemptId: string;
      newOwnerTabId: string;
    };

type QuizTabSyncListener = (event: QuizTabSyncEvent) => void;

class QuizTabCoordinator {
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<QuizTabSyncListener>();
  private initialized = false;

  private ensureInitialized() {
    if (this.initialized || typeof window === 'undefined') {
      return;
    }
    this.initialized = true;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(PRACTICE_CHANNEL_NAME);
        this.channel.onmessage = (event: MessageEvent<QuizTabSyncEvent>) => {
          const data = event.data;
          if (!data || data.senderTabId === currentQuizTabId) return;
          this.listeners.forEach((listener) => listener(data));
        };
      } catch {
        this.channel = null;
      }
    }

    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key === PRACTICE_ATTEMPTS_STORAGE_KEY) {
        this.listeners.forEach((listener) =>
          listener({
            type: 'ATTEMPT_UPDATED',
            senderTabId: 'external-storage-tab',
            attemptId: '*',
            ownerTabId: 'external-storage-tab',
          }),
        );
      }
    });
  }

  subscribe(listener: QuizTabSyncListener): () => void {
    this.ensureInitialized();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  broadcast(event: QuizTabSyncEvent): void {
    this.ensureInitialized();
    if (!this.channel) return;
    try {
      this.channel.postMessage(event);
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}

export const quizTabCoordinator = new QuizTabCoordinator();
