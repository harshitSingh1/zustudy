-- =============================================================================
-- ZUSTUDY — Migration 003: Auth Profile Provisioning, Ownership Immutability
--                          & Cross-User RLS Hardening (Prompt 22)
-- Timestamp: 2026-11-07
-- Purpose:
--   1. Idempotent auth.users -> public.profiles provisioning trigger with
--      locked search_path and restricted execution privileges.
--   2. Ownership immutability triggers preventing any UPDATE from mutating
--      `user_id` (or `profiles.id`).
--   3. Composite foreign-key constraints preventing cross-user references
--      between timetable/sessions/goals and private subjects.
--   4. Database-controlled `admin_roles` table (no self-promotion possible)
--      governing administrative writes to `questions` and `taxonomy_*`.
-- =============================================================================

BEGIN;

-- 1. Idempotent Profile Provisioning Function & Trigger
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name TEXT;
  v_avatar_url TEXT;
BEGIN
  v_display_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
    'Student'
  );

  v_avatar_url := NULLIF(TRIM(NEW.raw_user_meta_data->>'avatar_url'), '');

  -- Idempotently create base identity profile without overwriting existing edits
  INSERT INTO public.profiles (id, display_name, avatar_id)
  VALUES (NEW.id, v_display_name, v_avatar_url)
  ON CONFLICT (id) DO NOTHING;

  -- Idempotently initialize academic profile shell
  INSERT INTO public.academic_profiles (user_id, onboarding_completed)
  VALUES (NEW.id, false)
  ON CONFLICT (user_id) DO NOTHING;

  -- Idempotently initialize default user preferences
  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Restrict execution privileges on SECURITY DEFINER function
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- Backfill existing auth.users rows that registered prior to trigger installation
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    INSERT INTO public.profiles (id, display_name, avatar_id)
    SELECT
      u.id,
      COALESCE(
        NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
        NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
        NULLIF(SPLIT_PART(COALESCE(u.email, ''), '@', 1), ''),
        'Student'
      ),
      NULLIF(TRIM(u.raw_user_meta_data->>'avatar_url'), '')
    FROM auth.users u
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.academic_profiles (user_id, onboarding_completed)
    SELECT u.id, false
    FROM auth.users u
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    SELECT u.id
    FROM auth.users u
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END;
$$;

-- 2. Ownership Immutability Trigger Functions
CREATE OR REPLACE FUNCTION public.prevent_profile_id_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Security Violation: Cannot modify profile ownership ID (42501)'
      USING ERRCODE = '42501';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_user_ownership_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Security Violation: Cannot transfer record ownership across users (42501)'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_immutable_owner ON public.profiles;
CREATE TRIGGER trg_profiles_immutable_owner
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_id_mutation();

-- Apply ownership immutability across all 15 user_id-owned private tables
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'academic_profiles',
    'user_preferences',
    'user_subjects',
    'user_subject_topics',
    'timetable_blocks',
    'study_sessions',
    'study_goals',
    'mission_instances',
    'quiz_attempts',
    'mistake_notebook_entries',
    'saved_questions',
    'revision_schedules',
    'xp_transactions',
    'gamification_profiles',
    'notification_records'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_immutable_owner ON public.%I;', v_table, v_table);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_immutable_owner BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.prevent_user_ownership_mutation();',
      v_table,
      v_table
    );
  END LOOP;
END;
$$;

-- 3. Composite Foreign-Key Constraints Preventing Cross-User Subject References
ALTER TABLE public.timetable_blocks
  DROP CONSTRAINT IF EXISTS fk_timetable_blocks_user_subject;
ALTER TABLE public.timetable_blocks
  ADD CONSTRAINT fk_timetable_blocks_user_subject
  FOREIGN KEY (user_id, subject_id)
  REFERENCES public.user_subjects(user_id, id)
  ON DELETE RESTRICT;

ALTER TABLE public.study_sessions
  DROP CONSTRAINT IF EXISTS fk_study_sessions_user_subject;
ALTER TABLE public.study_sessions
  ADD CONSTRAINT fk_study_sessions_user_subject
  FOREIGN KEY (user_id, subject_id)
  REFERENCES public.user_subjects(user_id, id)
  ON DELETE RESTRICT;

-- 4. Trusted Database-Controlled Admin Roles (Zero Self-Promotion)
CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CONSTRAINT admin_roles_role_check CHECK (role IN ('admin', 'content_reviewer', 'super_admin')),
  granted_by TEXT NOT NULL DEFAULT 'database_migration',
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_roles FROM anon, authenticated;
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT ALL ON public.admin_roles TO service_role;

-- Users can only inspect whether their own uid has an admin role;
-- NO INSERT, UPDATE, or DELETE policies exist for anon or authenticated roles.
DROP POLICY IF EXISTS admin_roles_select_own ON public.admin_roles;
CREATE POLICY admin_roles_select_own ON public.admin_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.is_trusted_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin', 'content_reviewer', 'super_admin')
  );
$$;

REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_trusted_admin() TO authenticated;

-- Admin-only write policies on questions & global taxonomy
DROP POLICY IF EXISTS questions_admin_all ON public.questions;
CREATE POLICY questions_admin_all ON public.questions
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

DROP POLICY IF EXISTS taxonomy_exams_admin_write ON public.taxonomy_exams;
CREATE POLICY taxonomy_exams_admin_write ON public.taxonomy_exams
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

DROP POLICY IF EXISTS taxonomy_subjects_admin_write ON public.taxonomy_subjects;
CREATE POLICY taxonomy_subjects_admin_write ON public.taxonomy_subjects
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

DROP POLICY IF EXISTS taxonomy_topics_admin_write ON public.taxonomy_topics;
CREATE POLICY taxonomy_topics_admin_write ON public.taxonomy_topics
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

COMMIT;
