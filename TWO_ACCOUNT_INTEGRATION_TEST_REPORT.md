# ZUSTUDY — Two-Account & Real PostgreSQL Integration Test Report

This report clearly separates **Real PostgreSQL 18.7 Database Execution** (actual SQL, PL/pgSQL, RLS, triggers, FK/CHECK constraints, roles, and grants) from **Vitest Mocked/Simulated Frontend & Repository Tests** and **Pending Live Production Smoke Tests**.

---

## 1. Real Local PostgreSQL 18.7 Execution Results (`13 / 13 PASSED` + `21 / 21 Migrations PASSED`)

Executed in a disposable local **PostgreSQL 18.7** (`@electric-sql/pglite`) instance outside the repository (`auth.users`, `auth.uid()`, `auth.role()`, `anon`, `authenticated`, `service_role`, `supabase_realtime` publication). All RPC and RLS tests ran inside transactions with `SET LOCAL ROLE authenticated` and `set_config('request.jwt.claim.sub', <user_uuid>, true)`.

### Migration & Bundle Execution
- **Sequential chronological execution of migrations 01–20 (`20261107000001` -> `20261120000002`):** **20 / 20 PASSED**
- **Execution of repaired migration 21 (`20261120000003_full_backend_recovery_security_matchmaking_community.sql`):** **PASSED**
- **Idempotent re-application of migration 21 (`20261120000003`):** **PASSED**
- **Fresh-database execution of consolidated bundle (`docs/deployment/supabase_full_migration_bundle.sql`):** **PASSED** (86 public base tables created cleanly)

### Real PostgreSQL 18.7 Integration Test Matrix

| Test # | Verified PostgreSQL Behavior (Under `ROLE authenticated` / `service_role`) | Result |
|---|---|---|
| **Test 1** | Admin provisioning (`a4f8892c-0218-4bef-bbb1-431f963fbbdc` preserved as `super_admin`), automatic revocation of BOTH `555ad668-c421-4987-a51d-5dd5b240c46a` (`harsh`) AND `sharshitsingh015@gmail.com` under another UUID, non-NULL `admin_id` rows written to `admin_audit_logs`, and 100% preservation of `auth.users`, `profiles`, `xp_transactions`, and `study_sessions`. | **PASSED** |
| **Test 2** | Admin privilege isolation: confirmed primary admin `is_admin() = true`; revoked student `is_admin() = false`; ordinary new student signup receives 0 `admin_roles` rows; student blocked from `INSERT INTO admin_roles`, `admin_revoke_role()`, and `get_admin_user_emails()`; unconfirmed `email_confirmed_at IS NULL` admin returns `is_admin() = false`; `admin_revoke_role` refuses revoking sole super admin. | **PASSED** |
| **Test 3 & 7** | Real 2-player 1v1 Knockout matchmaking (`enqueue_knockout_matchmaking` pairs Account A & Account B into same `in_progress` match with populated `student_id`s & `ends_at`), `league_match_answers` inserts (`participant_id TEXT`), third-party student blocked from `finalize_knockout_match`, participant finalization transitions cleanly to `'completed'` with valid `ended_reason`, and `record_knockout_match_result` updates existing match row cleanly via `ON CONFLICT (id) DO UPDATE`. | **PASSED** |
| **Test 4** | Solo player `poll_knockout_matchmaking` during `0–15s` elapsed window strictly returns `status = 'searching'` with `real_only_window = true` and **never** assigns a virtual opponent. | **PASSED** |
| **Test 5** | Solo player `poll_knockout_matchmaking` after `15s+` validates virtual opponent against active `public.virtual_opponents` FK (and safely sets `virtual_opponent_id = NULL` when `virtual_opponents` has 0 active rows — never inserting invalid `'bot-calibrated-fallback'`), plus CHECK-safe `finalize_knockout_match` handling invalid `ended_reason` input. | **PASSED** |
| **Test 6** | `cancel_knockout_matchmaking` cancels caller's waiting queue entry cleanly; duplicate `enqueue_knockout_matchmaking` calls return existing active queue entry without creating duplicate waiting rows. | **PASSED** |
| **Test 8** | Friend request creation, RLS enforcement blocking direct client `INSERT INTO public.friendships`, and atomic `accept_friend_request_atomic` firing `trg_friend_requests_create_friendship` to create canonical `friendships (user_a_id, user_b_id)` where `user_a_id < user_b_id`. | **PASSED** |
| **Test 9** | `join_study_room_atomic` locks room (`FOR UPDATE`), allows join while `participant_count < max_participants`, and rejects excess joins with `ok = false` at server capacity. | **PASSED** |
| **Test 10** | `get_study_room_participants_public` and `get_community_public_profiles` return real `display_name`, `avatar_id`, `avatar_config`, `level`, `total_xp`, `today_study_minutes`, and `last_active_at` (aliased from `updated_at`), with zero `email` or PII fields. | **PASSED** |
| **Test 11** | `study_room_messages_insert` RLS allows joined member when `chat_enabled = true`, blocks non-members, blocks messages when `chat_enabled = false`, and isolates private/invite-only rooms from unauthorized non-members in `get_study_room_participants_public`. | **PASSED** |
| **Test 12** | `iq_arena_personal_bests` aggregate columns (`attempts_count`, `last_score`, `last_accuracy`, `last_time_ms`, `last_played_at`) writable by owning `authenticated` user (after fixing missing table-level `GRANT`), isolated from other students via RLS, and readable by verified admin. | **PASSED** |
| **Test 13** | Zero ambiguous RPC overloads in `pg_proc` across all 10 RPC names; all 14 realtime tables published in `supabase_realtime`; all 3 commerce kill switches (`COMMERCE_LIVE_ENABLED`, `RAZORPAY_INTERNATIONAL_ENABLED`, `ENABLE_SUBSCRIPTION_COIN_REDEMPTION`) in `public.commerce_settings` verified `value_json = false` and `is_server_locked = true`. | **PASSED** |

---

## 2. Frontend & Repository Vitest Suites (Mocked/Simulated Supabase Client)

These suites verify TypeScript repositories, Zustand stores, UI components, session resets, and static SQL policy hygiene in Node/JSDOM:
- `tests/twoAccountFullRecoveryIntegration.test.ts` — Multi-account recovery flows (IQ aggregates, rooms, friendships, matchmaking, isolation, admin allowlist, idempotent offline reconciliation)
- `tests/accountIsolationAndDataSync.test.ts` — Storage namespace isolation & remote sync
- `tests/productionPersistenceAdminTourLeague.test.ts` — Persistence, tour hydration gate, shared league
- `tests/leaguePhase1to7Comprehensive.test.tsx` — 1v1 Knockout & Weekly/Biweekly League engine & UI
- `tests/community.test.tsx` — Community profiles, rooms, circles, moderation
- `tests/unit/iqArenaEngine.test.ts` — Procedural math/IQ engine
- `tests/adminCenterAndSecurity.test.tsx` — Admin center security, `DROP POLICY IF EXISTS` guard across all 21 migrations, and byte-exact `docs/deployment/supabase_full_migration_bundle.sql` verification

---

## 3. Pending Live Production Smoke Testing
Live two-account verification against `https://zustudy.xyz` has **NOT** been run yet and remains pending operator execution of `PRODUCTION_DEPLOYMENT_RUNBOOK.md` Steps 1–5.
