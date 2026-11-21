# ZUSTUDY — Database Schema Review

**Purpose:** Verified structural review of core tables, primary/foreign keys, CHECK constraints, table grants, RLS policies, and RPC contracts across ZUSTUDY's 21-migration PostgreSQL schema (86 public base tables verified on PostgreSQL 18.7).

---

## 1. Domain Table Inventory & Integrity Checks

| Domain | Core Tables | Ownership / Isolation Model | RLS & Grants | Realtime Enabled |
|---|---|---|---|---|
| **Identity & Admin** | `profiles`, `academic_profiles`, `admin_roles`, `admin_audit_logs` | `auth.uid() = id/user_id`. Note: `public.profiles` has **no** `role` column in the current schema (`guard_profiles_role_column()` is installed conditionally only if a legacy `role` column exists). Admin access is evaluated strictly via `public.admin_roles` + `auth.users.email_confirmed_at IS NOT NULL`. | Strict RLS enabled | N/A |
| **Subjects & Study** | `user_subjects`, `study_sessions`, `study_goals`, `timetable_blocks`, `revision_schedules`, `user_tour_progress` | `auth.uid() = user_id`; `user_tour_progress_admin_select` uses `public.is_admin()`. | Strict RLS enabled | N/A |
| **Practice & Quizzes** | `quiz_attempts`, `saved_questions`, `question_bank_overrides` | `auth.uid() = user_id` | Strict RLS enabled | N/A |
| **Gamification** | `xp_transactions`, `gamification_profiles`, `user_missions` | `xp_transactions` keyed by idempotent `event_id`; `gamification_profiles` keyed by `user_id` | Strict RLS enabled | N/A |
| **IQ Arena & Speed Math** | `iq_arena_personal_bests` | Composite uniqueness on `(user_id, game_key, mode_key, configuration_key)`; aggregate columns (`attempts_count`, `last_score`, `last_accuracy`, `last_time_ms`, `last_played_at`); explicit `GRANT SELECT, INSERT, UPDATE, DELETE TO authenticated`; **zero question-level rows stored** | Strict RLS + Admin SELECT + Explicit `authenticated` GRANT | N/A |
| **League & 1v1 Knockout** | `league_profiles`, `league_seasons`, `league_participations`, `league_questions`, `virtual_opponents`, `league_matches`, `league_match_answers`, `matchmaking_queue` | Shared read for active seasons/standings; `matchmaking_queue` requires `NOT NULL student_id`; `league_matches` enforces `status IN ('in_progress','completed','cancelled')` and `ended_reason IN ('timer_expired','all_answered','early_knockout','forfeit')`; `virtual_opponent_id` validated against active `virtual_opponents` FK (or `NULL`). | Strict RLS + RPC ownership guards | Yes (`matchmaking_queue`, `league_matches`, `league_participations`) |
| **Community & Social** | `community_profiles`, `friend_requests`, `friendships` (`user_a_id`, `user_b_id`), `user_blocks`, `study_rooms` (`room_type`, `access_policy`), `study_room_members` (`updated_at`), `study_room_sessions`, `study_room_messages`, `study_circles`, `study_circle_members`, `study_circle_join_requests`, `study_circle_invitations`, `study_circle_goals`, `study_circle_messages`, `community_reports` | `study_room_messages_insert` enforces `current_user_is_joined_room_member(room_id)` AND `chat_enabled = true`; `study_rooms_delete` enforces host or admin; `friendships` rows are created only server-side via `trg_friend_requests_create_friendship` / `accept_friend_request_atomic` (zero client `INSERT` policy). | Strict RLS + Atomic RPCs | Yes (all 11 community rooms/chat/friends/circles tables) |
| **Commerce (Pre-Launch)** | `membership_plans`, `membership_purchase_orders`, `user_membership_entitlements`, `coin_ledger`, `commerce_settings` | `COMMERCE_LIVE_ENABLED`, `RAZORPAY_INTERNATIONAL_ENABLED`, `ENABLE_SUBSCRIPTION_COIN_REDEMPTION` locked `'false'::jsonb` (`is_server_locked = true`). | Strict RLS enabled | N/A |

---

## 2. Verified RPC Contracts in `20261120000003` (Zero Ambiguous Overloads)

1. **Admin & Identity:**
   - `public.is_admin() RETURNS BOOLEAN` — checks `public.admin_roles` joined to `auth.users` with `email_confirmed_at IS NOT NULL`.
   - `public.get_my_admin_role() RETURNS TEXT` — returns verified role (`'admin'` | `'super_admin'`) or `NULL`.
   - `public.is_trusted_admin() RETURNS BOOLEAN` — delegates to `public.is_admin()`.
   - `public.admin_revoke_role(p_target_user_id UUID, p_reason TEXT DEFAULT 'Manual super-admin role revocation') RETURNS JSONB` — super-admin-only, prevents revoking the sole remaining super admin, writes non-NULL `admin_id` audit log.
2. **1v1 Knockout Matchmaking & Match Lifecycle:**
   - `public.enqueue_knockout_matchmaking(p_idempotency_key TEXT DEFAULT NULL, p_question_ids JSONB DEFAULT NULL) RETURNS JSONB` — single canonical overload; enforces `pg_advisory_xact_lock`, prevents duplicate active queues, pairs real players within `±150` rating immediately when available, selects published `knockout_1v1` question IDs.
   - `public.poll_knockout_matchmaking(p_queue_id UUID, p_question_ids JSONB DEFAULT NULL, p_fallback_bot_id TEXT DEFAULT NULL) RETURNS JSONB` — enforces strict `v_elapsed < 15` real-player-only search window; checks real queue first at `15–20s`; validates virtual opponent FK against active `public.virtual_opponents` (falling back to `NULL` if empty).
   - `public.cancel_knockout_matchmaking(p_queue_id UUID DEFAULT NULL) RETURNS JSONB` — cancels caller's waiting queue entry.
   - `public.finalize_knockout_match(p_match_id UUID, p_ended_reason TEXT DEFAULT 'all_answered') RETURNS JSONB` — enforces caller match ownership (`participant_one_id` or `participant_two_id`), tallies `league_match_answers` (`participant_id TEXT`), writes valid CHECK-compliant `status = 'completed'` and `ended_reason`.
   - `public.record_knockout_match_result(...) RETURNS JSONB` — transitions server-matched `'in_progress'` matches to `'completed'` cleanly via `ON CONFLICT (id) DO UPDATE` while keeping `virtual_opponent_id` FK-safe.
3. **Community & Privacy-Safe Public Lookups:**
   - `public.join_study_room_atomic(p_room_id UUID, p_personal_study_goal TEXT DEFAULT NULL) RETURNS JSONB` — locks room (`FOR UPDATE`), checks `room_type`/`access_policy`, circle membership, blocks, and `max_participants` capacity atomically.
   - `public.accept_friend_request_atomic(p_request_id UUID) RETURNS JSONB` — verifies recipient (`recipient_id = auth.uid()`), updates `friend_requests.status = 'accepted'` (firing `trg_friend_requests_create_friendship`), and returns the canonical `friendships (user_a_id, user_b_id)` row.
   - `public.get_study_room_participants_public(p_room_id UUID)` — verifies room visibility (isolating private/circle rooms), returns non-PII profile/XP/avatar/study stats and `m.updated_at AS last_active_at`.
   - `public.get_community_public_profiles(p_user_ids UUID[])` — batch non-PII profile/XP/avatar/today-minutes lookup excluding blocked users; never returns `email`, phone, or private notes.

---

## 3. TypeScript & Repository Schema Alignment
- `src/lib/supabase/database.types.ts` updated with all 5 `iq_arena_personal_bests` aggregate columns and all repaired RPC signatures/return types.
- `src/features/community/repositories/communityRepository.ts` aligned with `friendships(user_a_id, user_b_id)`, actual `study_room_messages` columns, and strict `join_study_room_atomic` capacity rejection handling.
