-- ============================================================================
-- Migration: 20261126000001_verified_email_league_rewards.sql
-- Purpose: Expose an admin-only RPC returning verified-email user IDs so
--          post-season league rank rewards are strictly limited to real users
--          whose email address is confirmed in auth.users.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_admin_verified_user_ids()
RETURNS TABLE (user_id UUID)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator privileges required'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT u.id AS user_id
  FROM auth.users u
  WHERE u.email_confirmed_at IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_verified_user_ids() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_verified_user_ids() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_admin_verified_user_ids() TO authenticated;
