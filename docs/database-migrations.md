# ZUSTUDY — Database Migrations & Deployment Guide

## 1. Chronological Migration Chain (`supabase/migrations/`)

All 7 SQL migrations in `supabase/migrations/` must be applied in strict chronological order:

1. `supabase/migrations/20261107000001_initial_zustudy_schema.sql` (`20261107000001`)
   - Creates the first **20 core tables**: `profiles`, `academic_profiles`, `user_preferences`, `user_subjects`, `user_subject_topics`, `timetable_blocks`, `study_sessions`, `study_goals`, `mission_instances`, `quiz_attempts`, `mistake_notebook_entries`, `saved_questions`, `revision_schedules`, `xp_transactions`, `gamification_profiles`, `notification_records`, `taxonomy_exams`, `taxonomy_subjects`, `taxonomy_topics`, `questions`.
2. `supabase/migrations/20261107000002_rls_and_security_policies.sql` (`20261107000002`)
   - Enables Row Level Security (`ENABLE ROW LEVEL SECURITY`) on all 20 core tables and defines idempotent (`DROP POLICY IF EXISTS` + `CREATE POLICY`) ownership and public read policies.
3. `supabase/migrations/20261107000003_auth_profile_provisioning_and_rls_hardening.sql` (`20261107000003`)
   - Creates `public.handle_new_auth_user()` and trigger `on_auth_user_created` on `auth.users`, backfills existing `auth.users` into `profiles`, `academic_profiles`, and `user_preferences`, installs ownership-immutability triggers across all 16 user-owned tables, adds composite foreign keys (`fk_timetable_blocks_user_subject`, `fk_study_sessions_user_subject`), and creates **1 table**: `public.admin_roles` along with `public.is_trusted_admin()`.
4. `supabase/migrations/20261107000004_community_circles_and_rooms_schema.sql` (`20261107000004`)
   - Creates **16 community tables**: `community_profiles`, `user_blocks`, `friend_requests`, `friendships`, `study_circles`, `study_circle_members`, `study_circle_invitations`, `study_circle_join_requests`, `study_circle_messages`, `study_circle_goals`, `study_rooms`, `study_room_members`, `study_room_sessions`, `study_room_messages`, `community_reports`, `community_moderation_actions`.
5. `supabase/migrations/20261107000005_community_rls_and_realtime.sql` (`20261107000005`)
   - Enables RLS on all 16 community tables, defines caller-scoped non-recursive `SECURITY DEFINER` helpers (`is_blocked_between`, `are_users_friends`, `is_active_circle_member`, `has_circle_role`, `can_control_room_timer`, `current_user_is_room_member`, `current_user_is_joined_room_member`), creates community RLS policies, and idempotently registers collaborative tables in `supabase_realtime`.
6. `supabase/migrations/20261107000006_security_and_rls_audit_fixes.sql` (`20261107000006`)
   - Remediates community RLS edge cases, creates `handle_accepted_friend_request()` trigger on `friend_requests`, and defines non-recursive `SECURITY DEFINER` helpers (`can_moderate_circle`, `current_user_has_restricted_circle_membership`, `current_user_has_removed_room_membership`) used by `study_circle_members_insert` and `study_room_members_insert`.
7. `supabase/migrations/20261109000001_secure_admin_center_and_user_roles.sql` (`20261109000001`)
   - Aligns `public.admin_roles`, creates **1 table**: `public.admin_audit_logs` (bringing the total to **38 public tables**), defines `public.is_admin()`, `public.get_my_admin_role()`, and `public.handle_new_user_admin_check()` (`on_auth_user_admin_check` trigger on `auth.users`), backfills existing `auth.users` and verified allowlisted admins (`sharshitsingh007@gmail.com`, `sharshitsingh015@gmail.com`), and adds admin read/audit-update RLS policies.

---

## 2. Deployment Option A: Manual Execution in Supabase Dashboard SQL Editor

1. Open the **SQL Editor** in the Supabase Dashboard for project `ytdkzdjlpnqzkaafeaqi`.
2. Open `docs/deployment/supabase_full_migration_bundle.sql`, which is an exact concatenation of the 7 migration files in chronological order.
3. Paste the entire contents into a new SQL query tab and click **Run**.
4. To verify the schema after execution, open a new SQL Editor tab, paste `docs/deployment/supabase_post_migration_verification.sql`, and click **Run**.

> **Important Note on CLI Migration History**: Executing SQL manually in the Supabase Dashboard SQL Editor creates all tables, functions, triggers, and policies in `public`, but **does not automatically record migration versions in `supabase_migrations.schema_migrations`** (so the Supabase Dashboard "Migrations" tab may still display *"No migrations"* until reconciled via the CLI as shown in Section 4).

---

## 3. Deployment Option B: Supabase CLI Execution

If you are deploying from a terminal authenticated with `npx supabase login` and database password access:

```bash
# Link the repository to project ytdkzdjlpnqzkaafeaqi
npx supabase link --project-ref ytdkzdjlpnqzkaafeaqi

# Inspect pending vs applied migrations
npx supabase migration list

# Push all 7 migrations in supabase/migrations/ and record them in supabase_migrations.schema_migrations
npx supabase db push
```

---

## 4. Reconciling Migration History After Manual SQL Editor Execution

If you executed `docs/deployment/supabase_full_migration_bundle.sql` manually in the Supabase Dashboard SQL Editor and later want to use `npx supabase db push` without the CLI attempting to re-run already-applied migrations, mark the 7 versions as applied in the CLI tracking table:

```bash
npx supabase link --project-ref ytdkzdjlpnqzkaafeaqi

npx supabase migration repair --status applied 20261107000001
npx supabase migration repair --status applied 20261107000002
npx supabase migration repair --status applied 20261107000003
npx supabase migration repair --status applied 20261107000004
npx supabase migration repair --status applied 20261107000005
npx supabase migration repair --status applied 20261107000006
npx supabase migration repair --status applied 20261109000001

npx supabase migration list
```

---

## 5. Regenerating the Consolidated Migration Bundle

Whenever any file in `supabase/migrations/` is modified, regenerate `docs/deployment/supabase_full_migration_bundle.sql` so it matches the 7 source files byte-for-byte:

```bash
cat \
  supabase/migrations/20261107000001_initial_zustudy_schema.sql \
  supabase/migrations/20261107000002_rls_and_security_policies.sql \
  supabase/migrations/20261107000003_auth_profile_provisioning_and_rls_hardening.sql \
  supabase/migrations/20261107000004_community_circles_and_rooms_schema.sql \
  supabase/migrations/20261107000005_community_rls_and_realtime.sql \
  supabase/migrations/20261107000006_security_and_rls_audit_fixes.sql \
  supabase/migrations/20261109000001_secure_admin_center_and_user_roles.sql \
  > docs/deployment/supabase_full_migration_bundle.sql
```

