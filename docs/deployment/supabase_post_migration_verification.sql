-- =============================================================================
-- ZUSTUDY — Post-Migration Read-Only Verification Script
-- File: docs/deployment/supabase_post_migration_verification.sql
-- Purpose:
--   Read-only diagnostic queries to verify that all 7 ZUSTUDY migrations have
--   been applied cleanly to the connected Supabase PostgreSQL database.
--   Safe to run in the Supabase Dashboard SQL Editor.
--   Does NOT modify data or expose private authentication secrets/tokens.
-- =============================================================================

-- 1. Verify all 38 expected public application tables exist and have RLS enabled
WITH expected_tables(table_name) AS (
  VALUES
    -- Migration 001 (20 tables)
    ('profiles'),
    ('academic_profiles'),
    ('user_preferences'),
    ('user_subjects'),
    ('user_subject_topics'),
    ('timetable_blocks'),
    ('study_sessions'),
    ('study_goals'),
    ('mission_instances'),
    ('quiz_attempts'),
    ('mistake_notebook_entries'),
    ('saved_questions'),
    ('revision_schedules'),
    ('xp_transactions'),
    ('gamification_profiles'),
    ('notification_records'),
    ('taxonomy_exams'),
    ('taxonomy_subjects'),
    ('taxonomy_topics'),
    ('questions'),
    -- Migration 003 (1 table)
    ('admin_roles'),
    -- Migration 004 (16 tables)
    ('community_profiles'),
    ('user_blocks'),
    ('friend_requests'),
    ('friendships'),
    ('study_circles'),
    ('study_circle_members'),
    ('study_circle_invitations'),
    ('study_circle_join_requests'),
    ('study_circle_messages'),
    ('study_circle_goals'),
    ('study_rooms'),
    ('study_room_members'),
    ('study_room_sessions'),
    ('study_room_messages'),
    ('community_reports'),
    ('community_moderation_actions'),
    -- Migration 007 (1 table)
    ('admin_audit_logs'),
    -- Migration 009 (1 table)
    ('daily_subject_stories'),
    -- Migration 010 (8 tables)
    ('league_profiles'),
    ('virtual_opponents'),
    ('matchmaking_queue'),
    ('league_matches'),
    ('league_match_answers'),
    ('league_rating_history'),
    ('league_seasons'),
    ('league_participations'),
    -- Migration 011 (11 tables)
    ('league_question_banks'),
    ('league_upload_batches'),
    ('league_scheduled_batches'),
    ('league_questions'),
    ('league_question_translations'),
    ('league_question_options'),
    ('league_season_questions'),
    ('league_match_participants'),
    ('league_opponent_response_events'),
    ('league_match_results'),
    ('league_season_leaderboard')
)
SELECT
  e.table_name,
  (c.oid IS NOT NULL) AS exists_in_public,
  COALESCE(c.relrowsecurity, false) AS rls_enabled
FROM expected_tables e
LEFT JOIN pg_class c
  ON c.relname = e.table_name
  AND c.relnamespace = 'public'::regnamespace
  AND c.relkind = 'r'
ORDER BY exists_in_public ASC, rls_enabled ASC, e.table_name ASC;

-- 2. Summary count of public tables and RLS enforcement
SELECT
  COUNT(*) AS total_public_tables,
  COUNT(*) FILTER (WHERE c.relrowsecurity = true) AS tables_with_rls_enabled,
  COUNT(*) FILTER (WHERE c.relrowsecurity = false) AS tables_missing_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r';

-- 3. Verify required SECURITY DEFINER & helper functions exist with locked search_path
WITH expected_functions(routine_name) AS (
  VALUES
    ('handle_new_auth_user'),
    ('prevent_profile_id_mutation'),
    ('prevent_user_ownership_mutation'),
    ('is_trusted_admin'),
    ('is_blocked_between'),
    ('are_users_friends'),
    ('is_active_circle_member'),
    ('has_circle_role'),
    ('can_control_room_timer'),
    ('current_user_is_room_member'),
    ('current_user_is_joined_room_member'),
    ('can_moderate_circle'),
    ('current_user_has_restricted_circle_membership'),
    ('current_user_has_removed_room_membership'),
    ('handle_accepted_friend_request'),
    ('is_admin'),
    ('get_my_admin_role'),
    ('handle_new_user_admin_check'),
    ('calculate_league_tier'),
    ('enqueue_knockout_matchmaking'),
    ('assign_knockout_match'),
    ('get_knockout_match_questions_safe'),
    ('submit_knockout_answer'),
    ('finalize_knockout_match'),
    ('activate_due_scheduled_league_content')
)
SELECT
  ef.routine_name,
  (p.oid IS NOT NULL) AS exists_in_public,
  COALESCE(p.prosecdef, false) AS is_security_definer,
  p.provolatile AS volatility,
  p.proconfig AS function_config
FROM expected_functions ef
LEFT JOIN pg_proc p
  ON p.proname = ef.routine_name
  AND p.pronamespace = 'public'::regnamespace
ORDER BY exists_in_public ASC, ef.routine_name ASC;

-- 4. Confirm the obsolete wrapper function handle_allowlisted_admin_provisioning is absent
SELECT
  COUNT(*) AS obsolete_wrapper_count
FROM pg_proc p
WHERE p.pronamespace = 'public'::regnamespace
  AND p.proname = 'handle_allowlisted_admin_provisioning';

-- 5. Verify required triggers on auth.users and public tables
SELECT
  n.nspname AS table_schema,
  c.relname AS table_name,
  t.tgname AS trigger_name,
  p.proname AS trigger_function
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_proc p ON p.oid = t.tgfoid
WHERE NOT t.tgisinternal
  AND (
    (n.nspname = 'auth' AND c.relname = 'users' AND t.tgname IN ('on_auth_user_created', 'on_auth_user_admin_check'))
    OR (n.nspname = 'public')
  )
ORDER BY n.nspname, c.relname, t.tgname;

-- 6. Verify non-recursive RLS policy expressions on study_circle_members & study_room_members
SELECT
  schemaname,
  tablename,
  policyname,
  cmd,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('study_circle_members', 'study_room_members', 'study_rooms', 'admin_roles', 'admin_audit_logs')
ORDER BY tablename, policyname;

-- 7. Verify allowlisted administrator role provisioning (non-sensitive fields only)
SELECT
  ar.user_id,
  ar.email,
  ar.role,
  ar.granted_by,
  ar.granted_at,
  ar.updated_at,
  (u.email_confirmed_at IS NOT NULL) AS is_email_verified
FROM public.admin_roles ar
LEFT JOIN auth.users u ON u.id = ar.user_id
ORDER BY ar.email ASC;

-- 8. Verify key indexes exist across public schema
SELECT
  schemaname,
  tablename,
  indexname
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
