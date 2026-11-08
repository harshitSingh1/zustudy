# ZUSTUDY — 08. Community, Study Circles & Shared Focus Rooms Audit Report

## 1. Privacy Defaults & Social Boundary Verification
- **Privacy-First Profile Defaults**: New `CommunityProfile` records default to `visibility: 'members_only'` and `isDiscoverable: false`.
- **Zero Private Data Leakage**: Community profile views (`getVisibleProfileForViewer`, `discoverProfiles`) and Realtime presence payloads (`buildSafePresencePayload`) never expose email addresses, phone numbers, private timetable blocks, quiz scores, or Mistake Notebook entries.
- **Friendships & Blocking (`AUD-001`)**:
  - Blocking a user immediately removes any existing friendship, cancels pending friend requests and circle invitations in both directions, hides profiles from discovery, and filters messages.
  - In PostgreSQL (`20261107000006_security_and_rls_audit_fixes.sql`), canonical friendships `(LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id))` are created via the `SECURITY DEFINER` trigger `public.handle_accepted_friend_request()` only when the recipient accepts a valid pending request.

---

## 2. Study Circle Role Matrix & Revocation Audit (`AUD-003`, `AUD-006`)
- **4-Tier Role Hierarchy (`owner` > `admin` > `moderator` > `member`)**:
  - Verified permission checks in `src/features/community/services/circlePermissions.ts` and `communityRepository.ts`.
  - Owners cannot leave a circle with other active members without transferring ownership first (`assertOwnerCanLeaveCircle`).
- **Removed/Restricted Member Revocation (`AUD-003` & `AUD-006`)**:
  - Removing a member from a circle immediately marks their circle membership as `'removed'`, revokes any active participation in circle-linked Study Rooms, blocks them from reading circle members/goals/messages, and prevents them from self-rejoining via `joinOpenCircle` or RLS self-update.

---

## 3. Collaborative Focus Rooms & Personal Analytics Separation (`AUD-002`)
- **Authoritative Host/Moderator Timer**:
  - Shared room countdowns are computed from `SharedRoomSessionRecord` timestamps (`computeSharedTimerSnapshot`) with monotonic version checks (`expectedVersion`) to prevent stale out-of-order updates.
  - Non-host participants cannot start, pause, resume, reset, or end the shared room timer in either the repository or PostgreSQL RLS (`AUD-002`).
- **Strict Separation from Personal Focus Analytics**:
  - Running or completing a shared Focus Room timer never mutates `useFocusStore.getState().sessions` or `study_sessions`, ensuring personal study hours, streaks, and XP cannot be artificially inflated by idling in a group room.
