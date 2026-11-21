# ZUSTUDY — Feature Persistence & Synchronization Audit

**Purpose:** End-to-end audit of every ZUSTUDY student and admin feature verifying authoritative Supabase persistence, offline cache behavior, account namespace isolation, frontend/database schema alignment, and cross-device hydration.

---

## 1. Persistence Matrix by Feature

| Feature | Authoritative Source | Local Cache / Offline Behavior | Multi-Account Isolation | Verification Level |
|---|---|---|---|---|
| **Auth & OAuth (PKCE)** | Supabase Auth (`flowType: 'pkce'`) | Session token managed by Supabase SDK | Full store & namespace reset on identity change (`resetAllStudentStoresForIdentityTransition`) | Verified locally (Vitest) |
| **Onboarding & Academic Profile** | `profiles` + `academic_profiles` | Namespaced `localStorage` (`uid::...`) | Strict per-UID namespace; foreign UUIDs ignored | Verified locally (PG 18.7 + Vitest) |
| **Subjects, Timetable & Study Goals** | `user_subjects`, `timetable_blocks`, `study_goals`, `user_tour_progress` | Namespaced local store + idempotent reconciler | Per-UID namespace + `user_id` ownership filter | Verified locally (PG 18.7 + Vitest) |
| **Focus Timer & Study Sessions** | `study_sessions` | Namespaced local store + idempotent UUID upsert on reconnect | Per-UID namespace + foreign UUID guard in `localToRemoteReconciler.ts` | Verified locally (PG 18.7 + Vitest) |
| **Quizzes, Saved Questions & Revisions** | `quiz_attempts`, `saved_questions`, `revision_schedules` | Namespaced local store + Supabase sync | Per-UID namespace | Verified locally (PG 18.7 + Vitest) |
| **XP, Levels, Achievements & Avatar** | `xp_transactions` (ledger) + `gamification_profiles` | Namespaced local store; remote ledger reconciled without overwriting with defaults | Per-UID namespace; `personalization.avatar` preserved across logins | Verified locally (PG 18.7 + Vitest) |
| **IQ Arena & Speed Math Sprint** | `iq_arena_personal_bests` (aggregate summary ONLY + explicit `authenticated` GRANT) | Namespaced local store + immediate remote upsert on EVERY run (`attempts_count`, `last_*`, PB) | Per-UID namespace; **NO individual Speed Math question history persisted** | Verified locally (PG 18.7 Test 12 + Vitest) |
| **Weekly/Biweekly ZUSTUDY League** | `league_seasons`, `league_participations`, `league_profiles` | Namespaced cache hydrated via `syncLeagueFromSupabase` | Shared canonical season leaderboard across all accounts | Verified locally (PG 18.7 + Vitest) |
| **1v1 Knockout Matchmaking** | `matchmaking_queue` + `league_matches` + `league_match_answers` via RPCs | Local fallback strictly for demo/offline/unit tests | Server-authoritative `0–15s` real-player-only (`±150` rating), `15–20s` real-first then FK-validated virtual opponent (or safe `NULL`), `participant_one_id OR participant_two_id` sync | Verified locally (PG 18.7 Tests 3–7 & 13 + Vitest) |
| **Study Rooms (Focus, Participants, Chat)** | `study_rooms`, `study_room_members`, `study_room_sessions`, `study_room_messages` | Namespaced cache hydrated via `syncStudyRoomsFromSupabase` & `syncRoomDetailFromSupabase` + Realtime | Real host/participant names, `StudentAvatarRenderer` avatars, XP, level, today minutes; confirmed remote writes with rollback on error; atomic `join_study_room_atomic` capacity guard | Verified locally (PG 18.7 Tests 9–11 + Vitest) |
| **Friends & Requests** | `friend_requests`, `friendships` (`user_a_id`, `user_b_id`), `user_blocks` | Hydrated from Supabase + live `subscribeToCommunitySocialRealtime` | Confirmed remote writes + atomic `accept_friend_request_atomic` RPC & `trg_friend_requests_create_friendship`; zero client direct `friendships` inserts | Verified locally (PG 18.7 Test 8 + Vitest) |
| **Study Circles & Group Goals** | `study_circles`, `study_circle_members`, `study_circle_goals`, `study_circle_messages`, join requests & invitations | Hydrated & synced via RFC-4122 UUIDs | Full CRUD synced to Supabase | Verified locally (PG 18.7 + Vitest) |
| **Admin Center Student Detail** | Supabase live queries (`profiles`, `academic_profiles`, `study_sessions`, `quiz_attempts`, `xp_transactions`, `gamification_profiles`, `get_admin_user_emails`) | Never falls back silently to fake zeros on permission/sync failure | Explicit `dataStatus` (`loaded`, `missing_record`, `permission_denied`, `sync_error`) & `syncWarnings` banner | Verified locally (PG 18.7 Tests 1–2 + Vitest) |

---

## 2. Key Persistence & Schema Alignment Fixes Implemented
1. **No silent write failures on social/chat actions:** `sendFriendRequestConfirmed`, `respondToFriendRequestConfirmed`, and `sendRoomMessageConfirmed` wait for Supabase confirmation and roll back optimistic local state on server rejection.
2. **Repaired `communityRepository.ts` schema mismatches against PostgreSQL:**
   - Replaced all nonexistent `user_low_id` / `user_high_id` queries with canonical `user_a_id` / `user_b_id`.
   - Removed illegal direct client-side `supabase.from('friendships').upsert(...)` fallback (which always violated `friendships` RLS); relies strictly on `accept_friend_request_atomic` and the `trg_friend_requests_create_friendship` DB trigger.
   - Removed nonexistent columns (`is_edited`, `edited_at`, `deletion_reason`) from `persistRoomMessageToSupabase` upserts into `public.study_room_messages`.
   - Hardened `joinRoom` so server capacity/lock rejections from `join_study_room_atomic` (`data.ok === false`) revert local optimistic membership rather than bypassing capacity checks via direct upsert.
3. **Repaired `iq_arena_personal_bests` table grants & types:**
   - Added explicit `GRANT SELECT, INSERT, UPDATE, DELETE ON public.iq_arena_personal_bests TO authenticated;` in `20261120000003` (caught by real PostgreSQL 18.7 Test 12 under `SET LOCAL ROLE authenticated`).
   - Added `attempts_count`, `last_score`, `last_accuracy`, `last_time_ms`, `last_played_at` and all repaired RPC contracts to `src/lib/supabase/database.types.ts`.
4. **League match history symmetry & transition safety:**
   - `syncLeagueFromSupabase` queries `.or('participant_one_id.eq.<uid>,participant_two_id.eq.<uid>')`.
   - `record_knockout_match_result` uses `ON CONFLICT (id) DO UPDATE` to cleanly transition server-matched `'in_progress'` games into `'completed'` history rows.
5. **Read-only local diagnostic export:** `exportUnreconciledLocalDiagnostics(userId)` inspects locally cached records vs isolated foreign-UUID records without mutating or merging user data.
