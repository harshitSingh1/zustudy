# Community Realtime Synchronization & Presence

## Scoped Channel Management (`src/features/community/services/roomPresenceService.ts`)
- Each Focus Room subscribes to a scoped channel (`zustudy_room_${roomId}`) only while the student is viewing `/app/community/rooms/:roomId`.
- Re-subscribing to the same `roomId` automatically cleans up any prior subscription to prevent duplicate listeners.
- Navigating away or unmounting the component invokes `unsubscribe()`, ensuring zero orphaned Realtime channels.

## Presence Privacy & 60-Second TTL Expiration
- Presence payloads (`buildSafePresencePayload`) contain only `userId`, `displayName`, `role`, `personalStudyGoal`, and `lastHeartbeatAt`.
- If a student disables `showOnlinePresence` in their Community Profile settings, `buildSafePresencePayload` returns `null`.
- `filterActiveParticipantPresence` marks any participant whose `lastHeartbeatAt` is older than `PRESENCE_TTL_MS` (60,000 ms) as stale and removes them from the active presence roster.

## Honest Connection States
- `live_connected`: Subscribed to Supabase Realtime channel.
- `reconnecting`: Channel experienced a transient error or timeout.
- `offline_stale`: Browser is offline (`navigator.onLine === false`).
- `backend_unavailable`: Running in local workspace mode without a live Supabase Realtime client.
