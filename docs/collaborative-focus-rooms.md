# Collaborative Focus Rooms

## Shared Timer Architecture (`src/features/community/services/sharedRoomTimerEngine.ts`)
Collaborative Focus Rooms use an authoritative timestamp model (`SharedRoomSessionRecord`) rather than drifting local client intervals:
- `phase`: `'idle' | 'focus' | 'break' | 'paused' | 'completed'`
- `phaseStartedAt`: ISO timestamp when the current interval started.
- `phaseEndsAt`: ISO timestamp when the active `focus` or `break` interval ends.
- `remainingMsWhenPaused`: Exact remaining milliseconds captured when paused.
- `version`: Optimistic concurrency counter incremented on every state transition.

###Late Joiners & Refresh Recovery
Because `computeSharedTimerSnapshot(session, nowMs)` computes `phaseEndsAt - nowMs`, any participant joining mid-session or refreshing the browser immediately sees the exact same countdown as the host.

## Strict Separation from Personal Focus Timer Analytics
- Joining, idling in, or completing a Collaborative Focus Room session mutates only `study_room_members` and `study_room_sessions`.
- It **never** writes to `focusSessionRepository` or `dashboardRepository`, preventing shared room attendance from inflating personal study hours, streaks, or XP.
