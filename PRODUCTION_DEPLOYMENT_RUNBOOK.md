# ZUSTUDY — Production Deployment Runbook

**Target Environment:** `https://zustudy.xyz` (Cloudflare Workers Static Assets + Supabase PostgreSQL / Auth PKCE / Realtime)  
**Zero-Downtime & Data-Safe Rollout:** Migration `20261120000003_full_backend_recovery_security_matchmaking_community.sql` is wrapped in a single transaction (`BEGIN; ... COMMIT;`), is 100% additive/idempotent, and deletes/truncates **zero** student records.

> **CRITICAL WARNING — CONSOLIDATED BUNDLE:**  
> **NEVER** execute `docs/deployment/supabase_full_migration_bundle.sql` against an existing production database. The consolidated bundle is strictly for **brand-new greenfield or disposable staging databases** where zero prior migrations exist. Against the existing production Supabase database, apply **only unapplied chronological migrations** after checking `supabase_migrations.schema_migrations`.

---

## Step 1 — Pre-Deployment Backup & Production Schema Audit (Read-Only)

1. Confirm a recent Supabase Point-in-Time Recovery (PITR) snapshot or take a manual backup in the Supabase Dashboard.
2. Run these **read-only** pre-flight queries in the Supabase SQL Editor:

   **1a. Check applied migration history:**
   ```sql
   SELECT version, name
   FROM supabase_migrations.schema_migrations
   ORDER BY version ASC;
   ```
   Confirm migrations `20261107000001` through `20261120000002` (20 migrations) are already applied. If any intermediate migration is missing, apply **only** the missing migrations in strict chronological order before applying `20261120000003`.

   **1b. Snapshot current `public.admin_roles`:**
   ```sql
   SELECT ar.user_id, ar.email, ar.role, ar.granted_at, u.email AS auth_email, u.email_confirmed_at
   FROM public.admin_roles ar
   LEFT JOIN auth.users u ON u.id = ar.user_id
   ORDER BY ar.granted_at ASC;
   ```
   Confirm whether unauthorized accounts (`555ad668-c421-4987-a51d-5dd5b240c46a` or `sharshitsingh015@gmail.com`) appear, and confirm primary verified administrator Harshit Singh (`a4f8892c-0218-4bef-bbb1-431f963fbbdc`, `sharshitsingh007@gmail.com`, `email_confirmed_at IS NOT NULL`) is present.

   **1c. Confirm commerce kill switches are locked `false`:**
   ```sql
   SELECT key, value_json, is_server_locked
   FROM public.commerce_settings
   WHERE key IN (
     'COMMERCE_LIVE_ENABLED',
     'RAZORPAY_INTERNATIONAL_ENABLED',
     'ENABLE_SUBSCRIPTION_COIN_REDEMPTION'
   )
   ORDER BY key;
   ```
   All three must remain `value_json = 'false'::jsonb` and `is_server_locked = true`.

---

## Step 2 — Complete Chronological 21-Migration Chain Reference

For reference (and for staging/fresh-DB dry runs), the complete verified chronological order is:

1. `20261107000001_initial_zustudy_schema.sql`
2. `20261107000002_rls_and_security_policies.sql`
3. `20261107000003_auth_profile_provisioning_and_rls_hardening.sql`
4. `20261107000004_community_circles_and_rooms_schema.sql`
5. `20261107000005_community_rls_and_realtime.sql`
6. `20261107000006_security_and_rls_audit_fixes.sql`
7. `20261109000001_secure_admin_center_and_user_roles.sql` *(repaired for clean-chain replay: `admin_roles_select_own` policy placed after `is_admin()` definition)*
8. `20261113000001_mcq_bank_admin_import.sql`
9. `20261113000002_subject_deduplication_and_daily_stories.sql`
10. `20261114000001_zustudy_league_and_1v1_knockout.sql`
11. `20261114000002_league_question_banks_and_match_lifecycle.sql`
12. `20261115000001_unified_study_tracking_and_planner.sql` *(repaired for clean-chain replay: legacy `academic_profiles` column backfill guarded by `information_schema.columns`)*
13. `20261116000001_iq_arena_personal_bests.sql`
14. `20261118000001_user_tour_progress.sql` *(repaired: admin policy uses `public.is_admin()` instead of nonexistent `profiles.role`)*
15. `20261119000001_user_membership_entitlements.sql`
16. `20261119000002_commerce_monetization_and_zcoins.sql`
17. `20261119000003_enable_zcoin_pro_redemption_and_admin_controls.sql`
18. `20261119000004_production_security_hardening.sql` *(repaired for clean-chain replay: drops prior `activate_pro_membership_period` signature before replacing return type)*
19. `20261120000001_data_sync_user_isolation_and_admin_email.sql`
20. `20261120000002_production_persistence_tour_league_and_admin_reconciliation.sql`
21. `20261120000003_full_backend_recovery_security_matchmaking_community.sql` **(NEW — Apply to production)**

> **Note on Production `user_tour_progress` Policy:** If migration `20261118000001` was already applied in production or previously skipped its admin policy due to `profiles.role`, verify `SELECT policyname FROM pg_policies WHERE tablename = 'user_tour_progress';`. Migration `20261120000003` does not break existing policies, and the repaired `user_tour_progress_admin_select` (`USING (public.is_admin())`) can be safely applied if absent.

---

## Step 3 — Apply Additive SQL Migration `20261120000003`

1. Recommended: Test `supabase db push --dry-run` against a staging branch or cloned snapshot first.
2. Apply `supabase/migrations/20261120000003_full_backend_recovery_security_matchmaking_community.sql` via Supabase CLI (`supabase db push`) or by pasting the exact file into the Supabase SQL Editor.

### Post-Migration SQL Verification Queries (Run All 7)

1. **Admin Roles (P0 Security Verification):**
   ```sql
   SELECT ar.user_id, ar.email, ar.role, ar.granted_at, u.email_confirmed_at
   FROM public.admin_roles ar
   LEFT JOIN auth.users u ON u.id = ar.user_id;
   ```
   - **Expected:** ONLY `a4f8892c-0218-4bef-bbb1-431f963fbbdc` (`sharshitsingh007@gmail.com`, `super_admin`) is returned. Neither `555ad668-c421-4987-a51d-5dd5b240c46a` nor `sharshitsingh015@gmail.com` appears.

2. **Audit Log Entry & Student Data Preservation:**
   ```sql
   SELECT admin_id, admin_email, action_type, target_type, target_id, reason, created_at
   FROM public.admin_audit_logs
   WHERE action_type = 'admin_role_revoked'
   ORDER BY created_at DESC
   LIMIT 5;

   SELECT id, display_name, created_at
   FROM public.profiles
   WHERE id IN ('a4f8892c-0218-4bef-bbb1-431f963fbbdc', '555ad668-c421-4987-a51d-5dd5b240c46a');
   ```
   - **Expected:** Both student profiles remain intact; any revoked unauthorized admin role has a corresponding audit log row with non-NULL `admin_id`.

3. **Zero Ambiguous RPC Overloads:**
   ```sql
   SELECT p.proname, count(*) AS overload_count,
          array_agg(pg_get_function_identity_arguments(p.oid)) AS signatures
   FROM pg_proc p
   JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.proname IN (
       'enqueue_knockout_matchmaking',
       'poll_knockout_matchmaking',
       'cancel_knockout_matchmaking',
       'finalize_knockout_match',
       'record_knockout_match_result',
       'join_study_room_atomic',
       'accept_friend_request_atomic',
       'get_community_public_profiles',
       'get_study_room_participants_public',
       'admin_revoke_role'
     )
   GROUP BY p.proname
   ORDER BY p.proname;
   ```
   - **Expected:** All 10 routines present, every `overload_count = 1`.

4. **IQ Arena Additive Columns & Grants:**
   ```sql
   SELECT column_name
   FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'iq_arena_personal_bests'
     AND column_name IN ('attempts_count', 'last_score', 'last_accuracy', 'last_time_ms', 'last_played_at');

   SELECT grantee, privilege_type
   FROM information_schema.role_table_grants
   WHERE table_schema = 'public'
     AND table_name = 'iq_arena_personal_bests'
     AND grantee = 'authenticated';
   ```
   - **Expected:** All 5 columns present; `authenticated` has `SELECT`, `INSERT`, `UPDATE`, `DELETE`.

5. **Realtime Publication Verification:**
   ```sql
   SELECT tablename
   FROM pg_publication_tables
   WHERE pubname = 'supabase_realtime'
   ORDER BY tablename;
   ```
   - **Expected:** Includes `matchmaking_queue`, `league_matches`, `league_participations`, `study_rooms`, `study_room_members`, `study_room_sessions`, `study_room_messages`, `friend_requests`, `friendships`, `study_circles`, `study_circle_members`, `study_circle_join_requests`, `study_circle_invitations`, `study_circle_messages`.

6. **Commerce Kill Switches Still Locked `false`:**
   ```sql
   SELECT key, value_json, is_server_locked
   FROM public.commerce_settings
   WHERE key IN (
     'COMMERCE_LIVE_ENABLED',
     'RAZORPAY_INTERNATIONAL_ENABLED',
     'ENABLE_SUBSCRIPTION_COIN_REDEMPTION'
   )
   ORDER BY key;
   ```
   - **Expected:** All 3 rows have `value_json = 'false'::jsonb` and `is_server_locked = true`.

7. **Virtual Opponents Table Seed Check:**
   ```sql
   SELECT count(*) AS active_bots FROM public.virtual_opponents WHERE is_active = true;
   ```
   - **Expected:** `>= 1` active calibrated virtual opponent (if `0`, `poll_knockout_matchmaking` safely sets `virtual_opponent_id = NULL` without FK violation).

---

## Step 4 — Deploy Frontend Build to Cloudflare Workers Static Assets

1. Confirm `wrangler.jsonc` uses `"directory": "./dist"` and `"not_found_handling": "single-page-application"`, and confirm no legacy `public/_redirects` conflicts with Workers routing.
2. Confirm Supabase Edge Function secrets keep commerce disabled:
   - `COMMERCE_LIVE_ENABLED=false`
   - `RAZORPAY_INTERNATIONAL_ENABLED=false`
   - `ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false`
3. Build and deploy:
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   npx wrangler deploy
   ```
4. Confirm deep-link routes return HTTP 200 SPA shell (never 404):
   - `https://zustudy.xyz/auth/callback`
   - `https://zustudy.xyz/app/community`
   - `https://zustudy.xyz/admin`

---

## Step 5 — Live Two-Account Smoke Test Checklist (Post-Deploy)

1. **Admin Security:**
   - Sign in as `harsh` (`555ad668-c421-4987-a51d-5dd5b240c46a`) -> `/admin` denies access and no Admin navigation appears; student XP, sessions, quizzes, and profile remain 100% intact.
   - Sign in as Harshit Singh (`sharshitsingh007@gmail.com`) -> `/admin` loads Student Directory and Student Detail accurately with verified emails and truthful status banners.
2. **Study Rooms, Chat & Friendships:**
   - Account A creates a public Study Room, sends a room message, and sends a friend request to Account B.
   - Account B opens Community in an incognito browser -> joins Account A's room via `join_study_room_atomic` -> sees Account A's real display name, avatar, XP, and level -> sees Account A's message -> accepts friend request via `accept_friend_request_atomic` -> both accounts show `Friends` cleanly without any `user_low_id`/`user_high_id` or `friendships` RLS errors.
3. **1v1 Knockout Matchmaking:**
   - Solo player queues -> stays in `searching` for the entire `0–15s` real-player-only window -> receives a validated virtual opponent after `15s` -> completes match cleanly with persisted match history.
   - Account A & Account B queue simultaneously -> pair into the same real 1v1 match in `<15s` -> both accounts see completed match history across refresh/incognito.
4. **IQ Arena / Speed Math Sprint:**
   - Complete two Speed Math Sprint runs (second score lower than first) -> reload in incognito -> personal best AND incremented `attempts_count` / `last_score` persist with zero question-level rows saved.

---

## Rollback Plan

- **Frontend:** Roll back immediately via Cloudflare Workers Deployment History.
- **Database:** Because `20261120000003` is strictly additive and transactional (zero dropped tables, zero deleted student data), rollback does not require destructive DDL; apply a targeted forward `CREATE OR REPLACE FUNCTION` hotfix migration if any RPC adjustment is needed.
