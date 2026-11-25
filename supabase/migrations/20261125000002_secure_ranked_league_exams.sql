-- Secure weekly/biweekly League exam sessions. Additive migration.
-- The browser can report violations, but cannot extend or restart the server deadline.
BEGIN;

CREATE TABLE IF NOT EXISTS public.league_secure_exam_sessions (
  season_id text NOT NULL REFERENCES public.league_seasons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  deadline_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  state text NOT NULL DEFAULT 'active' CHECK (state IN ('active','submitted','forfeited')),
  incident_count integer NOT NULL DEFAULT 0,
  last_incident text,
  ended_at timestamptz,
  PRIMARY KEY (season_id,user_id),
  CONSTRAINT league_secure_exam_time_order CHECK (deadline_at > started_at)
);
CREATE INDEX league_secure_exam_sessions_expiring
 ON public.league_secure_exam_sessions(deadline_at) WHERE state='active';
ALTER TABLE public.league_secure_exam_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.league_secure_exam_sessions FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.league_secure_exam_sessions TO authenticated;
DROP POLICY IF EXISTS secure_exam_read_own ON public.league_secure_exam_sessions;
DROP POLICY IF EXISTS secure_exam_read_own ON public.league_secure_exam_sessions;
CREATE POLICY secure_exam_read_own ON public.league_secure_exam_sessions
 FOR SELECT TO authenticated USING (user_id=auth.uid());

CREATE OR REPLACE FUNCTION public.start_secure_league_exam(p_season_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_catalog AS $$
DECLARE v_uid uuid:=auth.uid(); v_season public.league_seasons%ROWTYPE;
 v_exam public.league_secure_exam_sessions%ROWTYPE; v_now timestamptz:=clock_timestamp();
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_season FROM public.league_seasons WHERE id=p_season_id;
 IF NOT FOUND OR v_season.type NOT IN ('weekly','biweekly')
   OR v_season.status <> 'active' OR v_now NOT BETWEEN v_season.start_at AND v_season.end_at
   OR jsonb_typeof(v_season.question_ids) IS DISTINCT FROM 'array'
   OR jsonb_array_length(v_season.question_ids) <> 40 THEN
   RAISE EXCEPTION 'This League season is not open' USING ERRCODE='42501';
 END IF;
 -- Existing (including abandoned) attempts are single-use; no second entry.
 IF EXISTS (SELECT 1 FROM public.league_participations
   WHERE season_id=p_season_id AND user_id=v_uid) THEN
   RAISE EXCEPTION 'This League attempt has already started and cannot be reopened'
     USING ERRCODE='42501';
 END IF;
 INSERT INTO public.league_secure_exam_sessions
   (season_id,user_id,started_at,deadline_at,last_seen_at)
 VALUES (p_season_id,v_uid,v_now,LEAST(v_now+interval '30 minutes',v_season.end_at),v_now)
 ON CONFLICT (season_id,user_id) DO NOTHING;
 SELECT * INTO v_exam FROM public.league_secure_exam_sessions
 WHERE season_id=p_season_id AND user_id=v_uid;
 IF v_exam.started_at IS DISTINCT FROM v_now THEN
   RAISE EXCEPTION 'A League exam cannot be entered more than once'
     USING ERRCODE='42501';
 END IF;
 RETURN jsonb_build_object('startedAt',v_exam.started_at,
   'deadlineAt',v_exam.deadline_at,'state',v_exam.state);
END; $$;

CREATE OR REPLACE FUNCTION public.secure_league_exam_event(
 p_season_id text,p_event text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_catalog AS $$
DECLARE v_uid uuid:=auth.uid(); v_exam public.league_secure_exam_sessions%ROWTYPE;
 v_now timestamptz:=clock_timestamp(); v_critical boolean;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
 IF p_event NOT IN ('heartbeat','hidden','fullscreen_exit','page_exit',
 'copy','paste','cut','contextmenu','restricted_shortcut') THEN
   RAISE EXCEPTION 'Invalid exam event' USING ERRCODE='22023';
 END IF;
 SELECT * INTO v_exam FROM public.league_secure_exam_sessions
 WHERE season_id=p_season_id AND user_id=v_uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'No active secure exam' USING ERRCODE='42501'; END IF;
 IF v_exam.state <> 'active' THEN
   RETURN jsonb_build_object('state',v_exam.state,'deadlineAt',v_exam.deadline_at);
 END IF;
 IF v_now > v_exam.deadline_at + interval '10 seconds' OR v_now-v_exam.last_seen_at > interval '45 seconds' THEN
   UPDATE public.league_secure_exam_sessions SET state='forfeited',
     ended_at=v_now,last_incident='timeout_or_connection_loss'
   WHERE season_id=p_season_id AND user_id=v_uid;
 ELSE
   v_critical:=p_event IN ('hidden','fullscreen_exit','page_exit');
   UPDATE public.league_secure_exam_sessions
   SET last_seen_at=CASE WHEN p_event='heartbeat' THEN v_now ELSE last_seen_at END,
     incident_count=incident_count+CASE WHEN p_event='heartbeat' THEN 0 ELSE 1 END,
     last_incident=CASE WHEN p_event='heartbeat' THEN last_incident ELSE p_event END,
     state=CASE WHEN v_critical OR (p_event<>'heartbeat' AND incident_count>=2)
       THEN 'forfeited' ELSE 'active' END,
     ended_at=CASE WHEN v_critical OR (p_event<>'heartbeat' AND incident_count>=2)
       THEN v_now ELSE ended_at END
   WHERE season_id=p_season_id AND user_id=v_uid;
 END IF;
 SELECT * INTO v_exam FROM public.league_secure_exam_sessions
 WHERE season_id=p_season_id AND user_id=v_uid;
 RETURN jsonb_build_object('state',v_exam.state,'incidents',v_exam.incident_count,
 'deadlineAt',v_exam.deadline_at);
END; $$;

-- Explicit forfeiture on unload is best-effort; server refusal to start again
-- remains authoritative even if the browser is terminated abruptly.
CREATE OR REPLACE FUNCTION public.enforce_secure_league_submission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_catalog AS $$
DECLARE v_exam public.league_secure_exam_sessions%ROWTYPE; v_now timestamptz:=clock_timestamp();
BEGIN
 IF auth.role()='service_role' THEN RETURN NEW; END IF;
 -- Historic attempts created before this migration are grandfathered.
 -- New records must originate from a securely started session.
 SELECT * INTO v_exam FROM public.league_secure_exam_sessions
 WHERE season_id=NEW.season_id AND user_id=NEW.user_id FOR UPDATE;
 IF NOT FOUND THEN
   IF TG_OP='INSERT' THEN
     RAISE EXCEPTION 'Begin the secure League exam before submitting answers'
       USING ERRCODE='42501';
   END IF;
   RETURN NEW;
 END IF;
 IF v_exam.state <> 'active'
   OR (v_now>v_exam.deadline_at AND
      (NEW.attempt_status<>'submitted' OR v_now>v_exam.deadline_at+interval '10 seconds'))
   OR v_now-v_exam.last_seen_at>interval '45 seconds' THEN
   RAISE EXCEPTION 'League exam forfeited or timed out; re-entry is prohibited'
     USING ERRCODE='42501';
 END IF;
 IF NEW.attempt_status='submitted' THEN
   UPDATE public.league_secure_exam_sessions
     SET state='submitted',ended_at=v_now
   WHERE season_id=NEW.season_id AND user_id=NEW.user_id;
 END IF;
 RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_league_secure_exam_enforcement ON public.league_participations;
CREATE TRIGGER trg_league_secure_exam_enforcement BEFORE INSERT OR UPDATE
ON public.league_participations FOR EACH ROW
EXECUTE FUNCTION public.enforce_secure_league_submission();

REVOKE ALL ON FUNCTION public.start_secure_league_exam(text),
 public.secure_league_exam_event(text,text),
 public.enforce_secure_league_submission() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.start_secure_league_exam(text),
 public.secure_league_exam_event(text,text) TO authenticated;

-- Leaderboards must never expose other students' answer JSON via direct SELECT.
-- The existing SECURITY DEFINER get_shared_league_standings() is the public
-- scores-only interface and intentionally omits the private responses column.
DROP POLICY IF EXISTS league_participations_select_submitted_or_own
 ON public.league_participations;
CREATE POLICY league_participations_select_submitted_or_own
 ON public.league_participations FOR SELECT TO authenticated
 USING (user_id=auth.uid() OR public.is_admin());

COMMIT;
