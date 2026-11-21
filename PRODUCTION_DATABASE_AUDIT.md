# ZUSTUDY — Production Database Audit

**Scope:** Complete forensic audit of the actual 21-file ZUSTUDY Supabase PostgreSQL migration chain (`supabase/migrations/*`), Row Level Security (RLS) policies, triggers, RPC functions, table grants, and Realtime publication configuration.  
**Environment Boundary:** All 21 migrations, idempotent re-application, fresh-database bundle execution, and 13 real SQL/RPC/RLS/trigger/constraint integration tests were executed locally against a disposable **PostgreSQL 18.7** instance. Live production Supabase was **never** accessed or modified; production deployment of `20261120000003_full_backend_recovery_security_matchmaking_community.sql` remains **Pending Production Deployment** (see `PRODUCTION_DEPLOYMENT_RUNBOOK.md`).

---

## 1. Actual Chronological Migration Chain (21 Files)

| # | Migration File | Purpose | Local PostgreSQL 18.7 Status |
|---|---|---|---|
| 01 | `20261107000001_initial_zustudy_schema.sql` | Core `profiles`, `academic_profiles`, `user_subjects`, `study_sessions`, `quiz_attempts`, `study_goals`, `xp_transactions`, `gamification_profiles` | PASS |
| 02 | `20261107000002_rls_and_security_policies.sql` | Core student RLS policies | PASS |
| 03 | `20261107000003_auth_profile_provisioning_and_rls_hardening.sql` | Auth signup profile provisioning & RLS hardening | PASS |
| 04 | `20261107000004_community_circles_and_rooms_schema.sql` | `community_profiles`, `friend_requests`, `friendships` (`user_a_id`, `user_b_id`), `study_rooms` (`room_type`, `access_policy`), `study_room_members`, `study_room_messages`, `study_circles`, triggers (`trg_friend_requests_create_friendship`) | PASS |
| 05 | `20261107000005_community_rls_and_realtime.sql` | Community RLS helpers (`is_blocked_between`, `is_active_circle_member`, `current_user_is_room_member`, `current_user_is_joined_room_member`) & Realtime publication | PASS |
| 06 | `20261107000006_security_and_rls_audit_fixes.sql` | Non-recursive RLS policy helpers & audit fixes | PASS |
| 07 | `20261109000001_secure_admin_center_and_user_roles.sql` | `admin_roles`, `admin_audit_logs`, `is_admin()`, `get_my_admin_role()`, `handle_new_user_admin_check()` *(repaired clean-chain order so `admin_roles_select_own` runs after `is_admin()`)* | PASS |
| 08 | `20261113000001_mcq_bank_admin_import.sql` | Admin MCQ question bank import tables & policies | PASS |
| 09 | `20261113000002_subject_deduplication_and_daily_stories.sql` | Subject deduplication & daily stories schema | PASS |
| 10 | `20261114000001_zustudy_league_and_1v1_knockout.sql` | `league_profiles`, `league_seasons`, `league_participations`, `matchmaking_queue`, `virtual_opponents`, `league_matches`, `league_match_answers` | PASS |
| 11 | `20261114000002_league_question_banks_and_match_lifecycle.sql` | `league_questions` (`bank_id`, `status`), `enqueue_knockout_matchmaking`, `assign_knockout_match`, `finalize_knockout_match` | PASS |
| 12 | `20261115000001_unified_study_tracking_and_planner.sql` | Unified study tracking & planner *(repaired clean-chain backfill guarded by `information_schema.columns`)* | PASS |
| 13 | `20261116000001_iq_arena_personal_bests.sql` | `iq_arena_personal_bests` table & RLS policies | PASS |
| 14 | `20261118000001_user_tour_progress.sql` | `user_tour_progress` table & RLS *(repaired admin policy to use `public.is_admin()` instead of nonexistent `profiles.role`)* | PASS |
| 15 | `20261119000001_user_membership_entitlements.sql` | Membership entitlements schema | PASS |
| 16 | `20261119000002_commerce_monetization_and_zcoins.sql` | Commerce plans, orders, Z-Coins ledger, `commerce_settings` (default `false`) | PASS |
| 17 | `20261119000003_enable_zcoin_pro_redemption_and_admin_controls.sql` | Z-Coin Pro redemption RPC & admin controls | PASS |
| 18 | `20261119000004_production_security_hardening.sql` | Locks commerce kill switches `false` (`is_server_locked = true`), hardens entitlements *(repaired clean-chain `DROP FUNCTION` before `activate_pro_membership_period` return-type upgrade)* | PASS |
| 19 | `20261120000001_data_sync_user_isolation_and_admin_email.sql` | `get_admin_user_emails()`, admin email recovery & user isolation | PASS |
| 20 | `20261120000002_production_persistence_tour_league_and_admin_reconciliation.sql` | `record_league_participation`, `record_knockout_match_result`, tour & admin reconciliation | PASS |
| 21 | `20261120000003_full_backend_recovery_security_matchmaking_community.sql` | **NEW (Transactional, Additive & Idempotent):** All A1–C9 fixes, P0 admin hardening & audited revocation (`555ad668-c421-4987-a51d-5dd5b240c46a` + `sharshitsingh015@gmail.com`), IQ aggregate columns + explicit `authenticated` grants, server-authoritative 1v1 matchmaking RPCs, atomic community/friend/public-profile RPCs, Realtime publication | PASS (initial + idempotent re-apply) |

---

## 2. Repaired Blockers (A1–A5, B1–B3, C1–C9) & Discovered Production Bugs

### Deployment & Transaction Blockers (A1–A5)
- **A1 (`admin_roles` schema):** Removed nonexistent `notes` column; uses actual `(user_id, email, role, granted_by, granted_at, updated_at)` columns; restored `ELSE DELETE` allowlist enforcement in `handle_new_user_admin_check()`.
- **A2 (`admin_audit_logs` schema & NOT NULL `admin_id`):** Uses actual `(admin_id, admin_email, action_type, target_type, target_id, details, reason)` columns; resolves a guaranteed non-NULL `v_actor_admin_id` before writing any revocation audit row; revokes unauthorized admin roles matching either UUID `555ad668-c421-4987-a51d-5dd5b240c46a` OR email `sharshitsingh015@gmail.com` across any UUID while protecting `a4f8892c-0218-4bef-bbb1-431f963fbbdc`.
- **A3 (`finalize_knockout_match` return type):** Drops legacy `finalize_knockout_match(UUID, TEXT)` (`RETURNS BOOLEAN` from `20261114000002`) before recreating with `RETURNS JSONB`.
- **A4 (Study room RLS helper):** Uses actual `public.current_user_is_joined_room_member(room_id)` in `study_room_messages_insert` and `public.current_user_is_room_member(sr.id)` in `get_study_room_participants_public`.
- **A5 (Transaction safety):** Wrapped entire `20261120000003` migration in `BEGIN; ... COMMIT;`.

### Matchmaking, Constraint & Foreign-Key Blockers (B1–B3, C1–C5)
- **B1 (No ambiguous overloads):** Drops both `enqueue_knockout_matchmaking(TEXT)` and `enqueue_knockout_matchmaking(TEXT, JSONB)` prior to creating the single canonical 2-argument `RETURNS JSONB` signature.
- **B2 (CHECK constraints):** Uses valid `league_matches.status` values (`'in_progress'`, `'completed'`) and valid `ended_reason` values (`'timer_expired'`, `'all_answered'`, `'early_knockout'`, `'forfeit'`), normalizing unknown reasons safely to `'all_answered'`.
- **B3 (FK-safe virtual opponent fallback):** Validates `virtual_opponent_id` against active rows in `public.virtual_opponents` (never inserts fabricated `'bot-calibrated-fallback'`), safely setting `virtual_opponent_id = NULL` if zero active virtual opponents exist.
- **C1–C5 (Exact column alignment):** Aligned `league_questions` (`bank_id='knockout_1v1'`, `status='published'`), `league_profiles` (`student_id`, `rating`, `tier`), `matchmaking_queue` (populates `NOT NULL student_id`, omits nonexistent `format_type`/`updated_at`), `league_matches` (populates `participant_one_student_id`, `participant_two_student_id`, `ends_at`, `final_scores`, `ended_at`, `finalized_at`), and `league_match_answers` (`participant_id TEXT`). Updated `record_knockout_match_result` `ON CONFLICT (id) DO UPDATE` so server-matched `'in_progress'` games transition cleanly to `'completed'`.

### Community, Privacy & Additional Discovered Defects (C6–C9 + Real PG & Frontend Findings)
- **C6–C9:** Aligned `study_rooms` (`room_type`, `access_policy`), real RLS helpers (`is_blocked_between`, `is_active_circle_member`, `current_user_is_room_member`, `current_user_is_joined_room_member`), `study_room_members.updated_at AS last_active_at`, real `profiles`/`community_profiles`/`academic_profiles` columns, and `friendships (user_a_id, user_b_id)` canonical ordering respecting `trg_friend_requests_create_friendship`.
- **Table-level `GRANT` bug caught by real PostgreSQL 18.7 Test 12:** `public.iq_arena_personal_bests` lacked explicit `GRANT SELECT, INSERT, UPDATE, DELETE TO authenticated` (caused `42501: permission denied` under `SET LOCAL ROLE authenticated`). Fixed in `20261120000003`.
- **Frontend schema bugs fixed in `communityRepository.ts`:** Replaced all `user_low_id`/`user_high_id` queries with `user_a_id`/`user_b_id`, removed illegal client-side `friendships` upsert fallback, removed nonexistent `is_edited`/`edited_at`/`deletion_reason` columns from `study_room_messages` upsert, and prevented `joinRoom` from bypassing `join_study_room_atomic` capacity rejections.

---

## 3. Non-Negotiable Data Safety Compliance
- **Zero destructive DDL/DML:** No `DROP TABLE`, `TRUNCATE`, or deletion of student profiles/sessions/quizzes/XP anywhere in the migration chain.
- **Zero account merges:** `a4f8892c-0218-4bef-bbb1-431f963fbbdc` and `555ad668-c421-4987-a51d-5dd5b240c46a` remain strictly isolated.
- **Commerce safety:** `COMMERCE_LIVE_ENABLED`, `RAZORPAY_INTERNATIONAL_ENABLED`, and `ENABLE_SUBSCRIPTION_COIN_REDEMPTION` remain `false` and `is_server_locked = true`.
