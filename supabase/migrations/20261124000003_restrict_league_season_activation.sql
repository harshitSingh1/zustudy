-- Restrict privileged League season activation.
-- No existing match, season, or student data is modified.

BEGIN;

REVOKE ALL ON FUNCTION
  public.activate_due_scheduled_league_content()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.activate_due_scheduled_league_content()
TO service_role;

COMMIT;
