-- Preserve single-entry security. An abandoned exam is not a scored submission.
BEGIN;
CREATE OR REPLACE FUNCTION public.get_my_league_exam_states()
RETURNS TABLE(season_id text, state text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_catalog AS $$
 SELECT e.season_id, CASE WHEN p.attempt_status='submitted' AND p.submitted_at IS NOT NULL THEN 'submitted'
 WHEN e.state='active' AND (clock_timestamp()>e.deadline_at OR clock_timestamp()-e.last_seen_at>interval '45 seconds') THEN 'forfeited'
 WHEN e.state='submitted' THEN 'forfeited' ELSE e.state END
 FROM public.league_secure_exam_sessions e
 LEFT JOIN public.league_participations p ON p.season_id=e.season_id AND p.user_id=e.user_id
 WHERE e.user_id=auth.uid()
 UNION ALL
 SELECT p.season_id, CASE WHEN p.attempt_status='submitted' AND p.submitted_at IS NOT NULL THEN 'submitted' ELSE 'forfeited' END
 FROM public.league_participations p WHERE p.user_id=auth.uid()
 AND NOT EXISTS(SELECT 1 FROM public.league_secure_exam_sessions e WHERE e.season_id=p.season_id AND e.user_id=p.user_id);
$$;
REVOKE ALL ON FUNCTION public.get_my_league_exam_states() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_league_exam_states() TO authenticated;

-- Only public display names for students who actually submitted; no email or answer data.
CREATE OR REPLACE FUNCTION public.get_league_display_names()
RETURNS TABLE(user_id uuid, display_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_catalog AS $$
 SELECT DISTINCT p.user_id, COALESCE(NULLIF(trim(pr.display_name),''),'Student')
 FROM public.league_participations p LEFT JOIN public.profiles pr ON pr.id=p.user_id
 WHERE auth.uid() IS NOT NULL AND p.attempt_status='submitted' AND p.submitted_at IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.get_league_display_names() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_league_display_names() TO authenticated;

-- INSERT ... ON CONFLICT DO UPDATE runs both BEFORE triggers. Do not consume
-- the secure session in the INSERT phase when the existing row will be updated.
CREATE OR REPLACE FUNCTION public.enforce_secure_league_submission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_exam public.league_secure_exam_sessions%ROWTYPE; v_now timestamptz:=clock_timestamp();
BEGIN
 IF auth.role()='service_role' THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' AND EXISTS(SELECT 1 FROM public.league_participations p
 WHERE p.season_id=NEW.season_id AND p.user_id=NEW.user_id) THEN
   RETURN NEW;
 END IF;
 IF TG_OP='UPDATE' AND OLD.attempt_status='submitted' THEN RETURN OLD; END IF;
 SELECT * INTO v_exam FROM public.league_secure_exam_sessions
 WHERE season_id=NEW.season_id AND user_id=NEW.user_id FOR UPDATE;
 IF NOT FOUND THEN
   IF TG_OP='INSERT' THEN RAISE EXCEPTION 'Begin the secure League exam before submitting answers' USING ERRCODE='42501'; END IF;
   -- Historic unfinished rows cannot be turned into fresh ranked results.
   RAISE EXCEPTION 'Historic attempt cannot be reopened' USING ERRCODE='42501';
 END IF;
 IF v_exam.state <> 'active'
 OR (v_now>v_exam.deadline_at AND (NEW.attempt_status<>'submitted' OR v_now>v_exam.deadline_at+interval '10 seconds'))
 OR v_now-v_exam.last_seen_at>interval '45 seconds' THEN
 RAISE EXCEPTION 'League exam forfeited or timed out; re-entry is prohibited' USING ERRCODE='42501';
 END IF;
 IF NEW.attempt_status='submitted' THEN
 UPDATE public.league_secure_exam_sessions SET state='submitted',ended_at=v_now
 WHERE season_id=NEW.season_id AND user_id=NEW.user_id;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.enforce_secure_league_submission() FROM PUBLIC,anon,authenticated;
COMMIT;
