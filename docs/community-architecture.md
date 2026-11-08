# ZUSTUDY Community Architecture

## Overview
The ZUSTUDY Student Community, Study Circles & Collaborative Focus Rooms module (`src/features/community/`) provides a calm, academic-first peer accountability system without social-media noise.

## Architectural Principles
1. **Privacy-First Student Identity**:
   - Community interactions use a dedicated `CommunityProfile` model (`community_profiles` table) rather than exposing private student account records.
   - Email addresses, phone numbers, personal timetables, private mistake notebooks, and individual focus hours are never exposed in community payloads.
2. **Strict Separation from Personal Study Analytics**:
   - Collaborative Focus Rooms (`study_rooms`, `study_room_members`, `study_room_sessions`) operate independently of the student's private Focus Timer (`focusSessionRepository` and `dashboardRepository`).
   - Joining or idling in a shared room never inflates personal focus hours, streaks, or XP.
3. **Relationship & Role-Based Authorization**:
   - Every community operation checks block status (`isBlockedBetween`), friendship state, Study Circle role (`owner`, `admin`, `moderator`, `member`), and Focus Room role (`host`, `moderator`, `participant`).
4. **Honest Realtime & Offline States**:
   - Presence and shared room timers never fabricate fake online users or fake messages.
   - When Supabase Realtime is disconnected or running in local workspace mode, the UI explicitly displays `Local Workspace Mode` or `backend_unavailable` / `offline_stale`.

## Module Structure
- `src/features/community/types/community.ts`: Strongly typed domain contracts for all 16 community entities.
- `src/features/community/schemas/communitySchemas.ts`: Zod validation and HTML tag sanitization (`sanitizeCommunityText`).
- `src/features/community/services/circlePermissions.ts`: Role matrix and ownerless-circle prevention rules.
- `src/features/community/services/sharedRoomTimerEngine.ts`: Authoritative timestamp-based shared timer (`computeSharedTimerSnapshot`, `transitionSharedRoomSession`).
- `src/features/community/services/roomPresenceService.ts`: Scoped Realtime channel manager and 60-second TTL presence filtering.
- `src/features/community/repositories/communityRepository.ts`: Repository enforcing privacy, blocks, roles, and moderation audit trails.
- `src/features/community/stores/useCommunityStore.ts`: Zustand store bridged with `useNotificationStore`.
