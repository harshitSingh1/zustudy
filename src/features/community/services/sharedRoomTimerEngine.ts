import type {
  SharedRoomSessionRecord,
  SharedRoomTimerSnapshot,
  StudyRoomMemberRole,
} from '@/features/community/types/community';

export const FOCUS_ROOM_PRESETS = [
  {
    id: 'pomodoro_25_5',
    label: '25m Focus / 5m Break (Standard Pomodoro)',
    focusMinutes: 25,
    breakMinutes: 5,
    sessionMinutes: 50,
  },
  {
    id: 'deep_50_10',
    label: '50m Focus / 10m Break (Deep Study)',
    focusMinutes: 50,
    breakMinutes: 10,
    sessionMinutes: 100,
  },
  {
    id: 'marathon_90_15',
    label: '90m Deep Work / 15m Break (Exam Simulation)',
    focusMinutes: 90,
    breakMinutes: 15,
    sessionMinutes: 90,
  },
] as const;

export function formatMillisecondsToClock(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.ceil(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Computes the exact countdown snapshot from the authoritative timestamp session.
 * - Never drifts with local interval ticks; always calculates `phaseEndsAt - nowMs`.
 * - Preserves `remainingMsWhenPaused` when in `paused` phase.
 */
export function computeSharedTimerSnapshot(
  session: SharedRoomSessionRecord,
  nowMs: number = Date.now(),
): SharedRoomTimerSnapshot {
  const focusTotalMs = session.focusDurationMinutes * 60 * 1000;
  const breakTotalMs = session.breakDurationMinutes * 60 * 1000;

  if (session.phase === 'idle') {
    return {
      phase: 'idle',
      status: 'idle',
      cycleNumber: session.cycleNumber,
      remainingMs: focusTotalMs,
      totalPhaseMs: focusTotalMs,
      progressPercent: 0,
      formattedCountdown: formatMillisecondsToClock(focusTotalMs),
      isExpired: false,
    };
  }

  if (session.phase === 'completed') {
    return {
      phase: 'completed',
      status: 'completed',
      cycleNumber: session.cycleNumber,
      remainingMs: 0,
      totalPhaseMs: focusTotalMs,
      progressPercent: 100,
      formattedCountdown: '00:00',
      isExpired: true,
    };
  }

  if (session.phase === 'paused' || session.status === 'paused') {
    const activePhase = session.previousActivePhase ?? 'focus';
    const totalMs = activePhase === 'break' ? breakTotalMs : focusTotalMs;
    const remMs = Math.max(0, session.remainingMsWhenPaused ?? totalMs);
    const elapsed = Math.max(0, totalMs - remMs);
    const pct = totalMs > 0 ? Math.min(100, Math.round((elapsed / totalMs) * 100)) : 0;

    return {
      phase: 'paused',
      status: 'paused',
      cycleNumber: session.cycleNumber,
      remainingMs: remMs,
      totalPhaseMs: totalMs,
      progressPercent: pct,
      formattedCountdown: formatMillisecondsToClock(remMs),
      isExpired: false,
    };
  }

  const totalPhaseMs = session.phase === 'break' ? breakTotalMs : focusTotalMs;
  const endsAtMs = session.phaseEndsAt
    ? new Date(session.phaseEndsAt).getTime()
    : nowMs;
  const remainingMs = Math.max(0, endsAtMs - nowMs);
  const elapsedMs = Math.max(0, totalPhaseMs - remainingMs);
  const progressPercent =
    totalPhaseMs > 0
      ? Math.min(100, Math.round((elapsedMs / totalPhaseMs) * 100))
      : 100;

  return {
    phase: session.phase,
    status: 'running',
    cycleNumber: session.cycleNumber,
    remainingMs,
    totalPhaseMs,
    progressPercent,
    formattedCountdown: formatMillisecondsToClock(remainingMs),
    isExpired: remainingMs === 0,
  };
}

export type SharedRoomHostAction =
  | 'start_focus'
  | 'pause'
  | 'resume'
  | 'start_break'
  | 'next_focus_cycle'
  | 'end_session';

/**
 * Validates host/moderator authorization and optimistic concurrency (`expectedVersion`),
 * then computes the next authoritative `SharedRoomSessionRecord`.
 */
export function transitionSharedRoomSession(params: {
  session: SharedRoomSessionRecord;
  actorUserId: string;
  actorRole: StudyRoomMemberRole;
  action: SharedRoomHostAction;
  expectedVersion?: number;
  nowMs?: number;
}): SharedRoomSessionRecord {
  const {
    session,
    actorUserId,
    actorRole,
    action,
    expectedVersion,
    nowMs = Date.now(),
  } = params;

  const isAuthorized =
    actorUserId === session.hostId ||
    actorRole === 'host' ||
    actorRole === 'moderator';

  if (!isAuthorized) {
    throw new Error(
      'Permission denied: Only the room host or an authorized moderator can control the shared focus timer.',
    );
  }

  if (expectedVersion !== undefined && expectedVersion !== session.version) {
    throw new Error(
      `Concurrent timer modification detected (expected version ${expectedVersion}, actual ${session.version}). Please refresh room state.`,
    );
  }

  const nowIso = new Date(nowMs).toISOString();
  const focusMs = session.focusDurationMinutes * 60 * 1000;
  const breakMs = session.breakDurationMinutes * 60 * 1000;

  switch (action) {
    case 'start_focus': {
      return {
        ...session,
        phase: 'focus',
        previousActivePhase: 'focus',
        status: 'running',
        phaseStartedAt: nowIso,
        phaseEndsAt: new Date(nowMs + focusMs).toISOString(),
        remainingMsWhenPaused: null,
        version: session.version + 1,
        updatedAt: nowIso,
      };
    }

    case 'pause': {
      if (session.phase !== 'focus' && session.phase !== 'break') {
        throw new Error('Can only pause an active focus or break interval.');
      }
      const snapshot = computeSharedTimerSnapshot(session, nowMs);
      return {
        ...session,
        phase: 'paused',
        previousActivePhase: session.phase,
        status: 'paused',
        phaseEndsAt: null,
        remainingMsWhenPaused: snapshot.remainingMs,
        version: session.version + 1,
        updatedAt: nowIso,
      };
    }

    case 'resume': {
      if (session.phase !== 'paused') {
        throw new Error('Session is not currently paused.');
      }
      const restoredPhase = session.previousActivePhase ?? 'focus';
      const fallbackMs = restoredPhase === 'break' ? breakMs : focusMs;
      const resumeDurationMs = Math.max(
        1000,
        session.remainingMsWhenPaused ?? fallbackMs,
      );

      return {
        ...session,
        phase: restoredPhase,
        status: 'running',
        phaseStartedAt: nowIso,
        phaseEndsAt: new Date(nowMs + resumeDurationMs).toISOString(),
        remainingMsWhenPaused: null,
        version: session.version + 1,
        updatedAt: nowIso,
      };
    }

    case 'start_break': {
      return {
        ...session,
        phase: 'break',
        previousActivePhase: 'break',
        status: 'running',
        phaseStartedAt: nowIso,
        phaseEndsAt: new Date(nowMs + breakMs).toISOString(),
        remainingMsWhenPaused: null,
        version: session.version + 1,
        updatedAt: nowIso,
      };
    }

    case 'next_focus_cycle': {
      return {
        ...session,
        phase: 'focus',
        previousActivePhase: 'focus',
        cycleNumber: session.cycleNumber + 1,
        status: 'running',
        phaseStartedAt: nowIso,
        phaseEndsAt: new Date(nowMs + focusMs).toISOString(),
        remainingMsWhenPaused: null,
        version: session.version + 1,
        updatedAt: nowIso,
      };
    }

    case 'end_session': {
      return {
        ...session,
        phase: 'completed',
        status: 'completed',
        phaseEndsAt: nowIso,
        remainingMsWhenPaused: 0,
        version: session.version + 1,
        updatedAt: nowIso,
      };
    }
  }
}
