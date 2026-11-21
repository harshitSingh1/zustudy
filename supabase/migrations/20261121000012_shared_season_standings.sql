-- Shared seasonal standings contain public competitive scores only.
-- Never expose response JSON, raw exam answer choices, or private profiles.
BEGIN;
CREATE OR REPLACE FUNCTION public.get_shared_league_standings()
RETURNS TABLE (
  id UUID, season_id TEXT, user_id UUID, student_id TEXT, league_tier TEXT,
  attempt_status TEXT, score NUMERIC, correct_count INTEGER,
  incorrect_count INTEGER, unanswered_count INTEGER,
  completion_time_ms INTEGER, started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ, season_type TEXT, season_number INTEGER
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501';
  END IF;
  RETURN QUERY
  SELECT p.id,p.season_id,p.user_id,p.student_id,p.league_tier,
         p.attempt_status,p.score,p.correct_count,p.incorrect_count,
         p.unanswered_count,p.completion_time_ms,p.started_at,
         p.submitted_at,s.type,s.season_number
  FROM public.league_participations p
  JOIN public.league_seasons s ON s.id=p.season_id
  WHERE p.attempt_status='submitted'
  ORDER BY s.start_at DESC,p.score DESC,p.submitted_at ASC
  LIMIT 2500;
END;
$$;
REVOKE ALL ON FUNCTION public.get_shared_league_standings() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_shared_league_standings() TO authenticated;
COMMIT;
