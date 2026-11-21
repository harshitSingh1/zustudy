-- Close orphaned 1v1 Knockout matches whose authoritative deadline has elapsed.
-- This is intentionally conservative: it records abandonment, not an invented
-- result or Elo adjustment. Proper score-based finalization is a separate task.
BEGIN;

CREATE OR REPLACE FUNCTION public.expire_stale_knockout_matches()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  IF auth.uid() IS NULL AND auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  -- Share the matchmaking lock so expiry cannot race a new assignment.
  PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));

  UPDATE public.league_matches
  SET status = 'abandoned',
      lifecycle_state = 'match_completed',
      finalization_lock = true,
      ended_reason = 'timer_expired',
      ended_at = COALESCE(ended_at, ends_at),
      finalized_at = COALESCE(finalized_at, timezone('utc', now()))
  WHERE status = 'in_progress'
    AND ends_at <= timezone('utc', now());

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_knockout_matches()
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expire_stale_knockout_matches()
  TO authenticated, service_role;

COMMIT;
