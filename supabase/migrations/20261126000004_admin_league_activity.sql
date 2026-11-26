BEGIN;
-- Admin-only, explicitly scoped session metadata; no answers or private auth data.
CREATE OR REPLACE FUNCTION public.admin_get_student_league_sessions(p_user_id uuid)
RETURNS TABLE(season_id text,state text,deadline_at timestamptz,incident_count integer,last_incident text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT e.season_id,e.state,e.deadline_at,e.incident_count,e.last_incident FROM public.league_secure_exam_sessions e WHERE e.user_id=p_user_id;
END; $$;
REVOKE ALL ON FUNCTION public.admin_get_student_league_sessions(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_get_student_league_sessions(uuid) TO authenticated;
COMMIT;
