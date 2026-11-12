-- =============================================================================
-- ZUSTUDY — Migration 007: Dedicated Admin Center, Authoritative Role Security
--                          & Immutable Audit Logging
-- Timestamp: 2026-11-09
-- Purpose:
--   1. Authoritative is_admin() function checking public.admin_roles.
--   2. Allowlist-driven provisioning trigger on auth.users for verified accounts:
--        - sharshitsingh007@gmail.com
--        - sharshitsingh015@gmail.com
--   3. Immutable public.admin_audit_logs table with admin-only access.
--   4. RLS policies allowing verified admins to inspect student academic metrics
--      and audit-update academic profile fields without privilege escalation.
-- =============================================================================

BEGIN;

-- 1. Ensure public.admin_roles exists with full schema and constraints
CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  granted_by TEXT NOT NULL DEFAULT 'system_allowlist',
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_roles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS granted_by TEXT NOT NULL DEFAULT 'system_allowlist',
  ADD COLUMN IF NOT EXISTS granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE public.admin_roles
  DROP CONSTRAINT IF EXISTS admin_roles_role_check;

ALTER TABLE public.admin_roles
  ADD CONSTRAINT admin_roles_role_check
  CHECK (role IN ('admin', 'super_admin', 'content_reviewer'));

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_roles FROM anon, authenticated;
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT ALL ON public.admin_roles TO service_role;

DROP POLICY IF EXISTS admin_roles_select_own ON public.admin_roles;
CREATE POLICY admin_roles_select_own ON public.admin_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- 2. Authoritative is_admin() and get_my_admin_role() functions
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    JOIN auth.users u ON u.id = ar.user_id
    WHERE ar.user_id = auth.uid()
      AND ar.role IN ('admin', 'super_admin')
      AND u.email_confirmed_at IS NOT NULL
      AND LOWER(TRIM(COALESCE(u.email, ''))) IN (
        'sharshitsingh007@gmail.com',
        'sharshitsingh015@gmail.com'
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_admin_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ar.role
  FROM public.admin_roles ar
  JOIN auth.users u ON u.id = ar.user_id
  WHERE ar.user_id = auth.uid()
    AND ar.role IN ('admin', 'super_admin')
    AND u.email_confirmed_at IS NOT NULL
    AND LOWER(TRIM(COALESCE(u.email, ''))) IN (
      'sharshitsingh007@gmail.com',
      'sharshitsingh015@gmail.com'
    )
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_admin_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_admin_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_admin_role() TO authenticated;

-- Keep is_trusted_admin() aligned with is_admin()
CREATE OR REPLACE FUNCTION public.is_trusted_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin();
$$;

REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_trusted_admin() TO authenticated;

-- 3. Automatic allowlisted admin provisioning trigger
CREATE OR REPLACE FUNCTION public.handle_new_user_admin_check()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_is_allowlisted BOOLEAN;
  v_is_verified BOOLEAN;
BEGIN
  v_email := LOWER(TRIM(COALESCE(NEW.email, '')));
  v_is_allowlisted := v_email IN ('sharshitsingh007@gmail.com', 'sharshitsingh015@gmail.com');
  v_is_verified := (NEW.email_confirmed_at IS NOT NULL);

  IF v_is_allowlisted AND v_is_verified THEN
    INSERT INTO public.admin_roles (user_id, email, role, granted_by, granted_at, updated_at)
    VALUES (NEW.id, v_email, 'admin', 'system_allowlist', now(), now())
    ON CONFLICT (user_id) DO UPDATE
      SET email = EXCLUDED.email,
          role = 'admin',
          granted_by = 'system_allowlist',
          granted_at = now(),
          updated_at = now();
  ELSE
    -- If previously held allowlist grant but was unverified or email changed, revoke
    DELETE FROM public.admin_roles
    WHERE user_id = NEW.id AND granted_by IN ('allowlist_verification', 'system_allowlist');
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user_admin_check() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user_admin_check() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_user_admin_check() FROM authenticated;

DROP TRIGGER IF EXISTS on_auth_user_admin_check ON auth.users;
DROP FUNCTION IF EXISTS public.handle_allowlisted_admin_provisioning();

CREATE TRIGGER on_auth_user_admin_check
  AFTER INSERT OR UPDATE OF email, email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_admin_check();

-- Idempotent backfill for existing auth.users profiles and verified allowlisted admins
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    -- Ensure all existing auth.users have base profile, academic_profile, and user_preferences rows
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

    -- Assign 'admin' role to verified allowlisted administrator accounts
    INSERT INTO public.admin_roles (user_id, email, role, granted_by, granted_at, updated_at)
    SELECT
      id,
      LOWER(TRIM(email)),
      'admin',
      'system_allowlist',
      now(),
      now()
    FROM auth.users
    WHERE LOWER(TRIM(COALESCE(email, ''))) IN (
        'sharshitsingh007@gmail.com',
        'sharshitsingh015@gmail.com'
      )
      AND email_confirmed_at IS NOT NULL
    ON CONFLICT (user_id) DO UPDATE
      SET email = EXCLUDED.email,
          role = 'admin',
          granted_by = 'system_allowlist',
          granted_at = now(),
          updated_at = now();

    -- Ensure non-allowlisted or unverified users do not hold allowlist admin roles
    DELETE FROM public.admin_roles ar
    WHERE NOT EXISTS (
      SELECT 1
      FROM auth.users u
      WHERE u.id = ar.user_id
        AND u.email_confirmed_at IS NOT NULL
        AND LOWER(TRIM(COALESCE(u.email, ''))) IN (
          'sharshitsingh007@gmail.com',
          'sharshitsingh015@gmail.com'
        )
    );
  END IF;
END;
$$;

-- 4. Immutable Administrative Audit Logs Table
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  admin_email TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin_id
  ON public.admin_audit_logs(admin_id);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target
  ON public.admin_audit_logs(target_type, target_id);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_audit_logs FROM anon, authenticated;
GRANT SELECT, INSERT ON public.admin_audit_logs TO authenticated;
GRANT ALL ON public.admin_audit_logs TO service_role;

DROP POLICY IF EXISTS admin_audit_logs_select_admin ON public.admin_audit_logs;
CREATE POLICY admin_audit_logs_select_admin ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS admin_audit_logs_insert_admin ON public.admin_audit_logs;
CREATE POLICY admin_audit_logs_insert_admin ON public.admin_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND auth.uid() = admin_id);

-- Zero UPDATE or DELETE policies: logs are append-only.

-- 5. Admin Read Access Policies on Student Tables
DROP POLICY IF EXISTS profiles_admin_select ON public.profiles;
CREATE POLICY profiles_admin_select ON public.profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS academic_profiles_admin_select ON public.academic_profiles;
CREATE POLICY academic_profiles_admin_select ON public.academic_profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS academic_profiles_admin_update ON public.academic_profiles;
CREATE POLICY academic_profiles_admin_update ON public.academic_profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS study_sessions_admin_select ON public.study_sessions;
CREATE POLICY study_sessions_admin_select ON public.study_sessions
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS quiz_attempts_admin_select ON public.quiz_attempts;
CREATE POLICY quiz_attempts_admin_select ON public.quiz_attempts
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS study_goals_admin_select ON public.study_goals;
CREATE POLICY study_goals_admin_select ON public.study_goals
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS user_subjects_admin_select ON public.user_subjects;
CREATE POLICY user_subjects_admin_select ON public.user_subjects
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS timetable_blocks_admin_select ON public.timetable_blocks;
CREATE POLICY timetable_blocks_admin_select ON public.timetable_blocks
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS gamification_profiles_admin_select ON public.gamification_profiles;
CREATE POLICY gamification_profiles_admin_select ON public.gamification_profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS user_preferences_admin_select ON public.user_preferences;
CREATE POLICY user_preferences_admin_select ON public.user_preferences
  FOR SELECT TO authenticated
  USING (public.is_admin());

COMMIT;
