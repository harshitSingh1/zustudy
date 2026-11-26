BEGIN;
-- All writes use the existing server scoring trigger; never accept client scores.
CREATE OR REPLACE FUNCTION public.verify_league_participation_score()
RETURNS TRIGGER LANGUAGE plpgsql
SECURITY DEFINER SET search_path=public,auth,pg_catalog
AS $$
DECLARE
  v_season public.league_seasons%ROWTYPE;
  v_bank TEXT;
  v_qid TEXT;
  v_q public.league_questions%ROWTYPE;
  v_count INTEGER:=0;
  v_right INTEGER:=0;
  v_wrong INTEGER:=0;
  v_blank INTEGER:=0;
  v_raw_answer TEXT;
  v_answer TEXT;
  v_started TIMESTAMPTZ;
  v_deadline TIMESTAMPTZ;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' AND
     (auth.uid() IS NULL OR NEW.user_id IS DISTINCT FROM auth.uid()) THEN
    RAISE EXCEPTION 'Cannot submit another student League result'
      USING ERRCODE='42501';
  END IF;
  IF TG_OP='UPDATE' THEN
    -- Immutable once submitted; even an upsert cannot change a scored exam.
    IF OLD.attempt_status='submitted' THEN
      RETURN OLD;
    END IF;
    NEW.started_at:=OLD.started_at;
  ELSE
    NEW.started_at:=now();
  END IF;
  IF NEW.attempt_status <> 'submitted' THEN
    NEW.score:=0;
    NEW.correct_count:=0;
    NEW.incorrect_count:=0;
    NEW.unanswered_count:=40;
    NEW.submitted_at:=NULL;
    RETURN NEW;
  END IF;
  SELECT * INTO v_season FROM public.league_seasons
  WHERE id=NEW.season_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'League season not found'; END IF;
  SELECT deadline_at INTO v_deadline FROM public.league_secure_exam_sessions WHERE season_id=NEW.season_id AND user_id=NEW.user_id;
  IF v_deadline IS NULL AND (now() < v_season.start_at OR now() > v_season.end_at) THEN
    RAISE EXCEPTION 'League season is not open for submissions';
  END IF;
  IF jsonb_typeof(v_season.question_ids) IS DISTINCT FROM 'array'
     OR jsonb_array_length(v_season.question_ids) <> 40 THEN
    RAISE EXCEPTION 'League season needs exactly 40 server-assigned questions';
  END IF;
  v_bank:=CASE WHEN v_season.type='biweekly'
    THEN 'biweekly_league' ELSE 'weekly_league' END;
  FOR v_qid IN SELECT jsonb_array_elements_text(v_season.question_ids) LOOP
    v_count:=v_count+1;
    SELECT q.* INTO v_q FROM public.league_questions q
    WHERE q.bank_id=v_bank AND q.status='published'
      AND (q.id=v_qid OR q.external_question_id=v_qid)
    ORDER BY CASE WHEN q.id=v_qid THEN 0 ELSE 1 END LIMIT 1;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'League season has a question missing from its published server bank';
    END IF;
    v_raw_answer:=COALESCE(
      NEW.responses->v_qid->>'selectedOptionId',
      NEW.responses->v_q.external_question_id->>'selectedOptionId',
      NEW.responses->v_q.id->>'selectedOptionId'
    );
    v_answer:=UPPER(regexp_replace(COALESCE(v_raw_answer,''),'^opt_','','i'));
    IF v_answer NOT IN ('A','B','C','D') THEN
      v_blank:=v_blank+1;
    ELSIF v_answer=v_q.correct_option THEN
      v_right:=v_right+1;
    ELSE
      v_wrong:=v_wrong+1;
    END IF;
  END LOOP;
  IF v_count<>40 OR (v_right+v_wrong+v_blank)<>40 THEN
    RAISE EXCEPTION 'League server question count mismatch';
  END IF;
  NEW.correct_count:=v_right;
  NEW.incorrect_count:=v_wrong;
  NEW.unanswered_count:=v_blank;
  NEW.score:=GREATEST(0,v_right*2.5-v_wrong*0.5);
  NEW.completion_time_ms:=GREATEST(1000,
    LEAST(604800000,
      (EXTRACT(EPOCH FROM (COALESCE(v_deadline,now())-NEW.started_at))*1000)::INTEGER));
  NEW.submitted_at:=COALESCE(v_deadline,now());
  RETURN NEW;
END;
$$;


CREATE OR REPLACE FUNCTION public.enforce_secure_league_submission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE e public.league_secure_exam_sessions%ROWTYPE;
BEGIN
 IF TG_OP='UPDATE' AND OLD.attempt_status='submitted' THEN RETURN OLD; END IF;
 SELECT * INTO e FROM public.league_secure_exam_sessions WHERE season_id=NEW.season_id AND user_id=NEW.user_id FOR UPDATE;
 IF NOT FOUND OR e.state<>'active' THEN RAISE EXCEPTION 'No resumable exam' USING ERRCODE='42501'; END IF;
 IF NEW.attempt_status='submitted' THEN
   IF clock_timestamp()<e.deadline_at THEN RAISE EXCEPTION 'Final submission is only available at the deadline'; END IF;
   IF TG_OP<>'UPDATE' THEN RAISE EXCEPTION 'Finalize the saved attempt, not a new entry'; END IF;
   NEW.responses:=OLD.responses;
   UPDATE public.league_secure_exam_sessions SET state='submitted',ended_at=clock_timestamp() WHERE season_id=e.season_id AND user_id=e.user_id;
 ELSE
   IF clock_timestamp()>=e.deadline_at THEN RAISE EXCEPTION 'Exam deadline passed'; END IF;
 END IF;
 NEW.started_at:=e.started_at;
 RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.start_secure_league_exam(p_season_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE u uuid:=auth.uid(); s public.league_seasons%ROWTYPE; e public.league_secure_exam_sessions%ROWTYPE; p public.league_participations%ROWTYPE; n timestamptz:=clock_timestamp();
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_season_id||u::text,0));
 SELECT * INTO s FROM public.league_seasons WHERE id=p_season_id FOR SHARE;
 IF NOT FOUND OR s.status<>'active' OR n<s.start_at OR n>=s.end_at OR jsonb_typeof(s.question_ids) IS DISTINCT FROM 'array' OR jsonb_array_length(s.question_ids)<>40 THEN RAISE EXCEPTION 'This League season is not open'; END IF;
 SELECT * INTO e FROM public.league_secure_exam_sessions WHERE season_id=s.id AND user_id=u FOR UPDATE;
 IF FOUND THEN
   IF e.state<>'active' OR n>=e.deadline_at THEN RAISE EXCEPTION 'Attempt ended; refresh standings or contact administrator'; END IF;
 ELSE
   IF EXISTS(SELECT 1 FROM public.league_participations WHERE season_id=s.id AND user_id=u) THEN RAISE EXCEPTION 'Historical attempt requires administrator reset'; END IF;
   IF s.end_at<n+interval '30 minutes' THEN RAISE EXCEPTION 'Less than 30 minutes remain in this season'; END IF;
   INSERT INTO public.league_secure_exam_sessions(season_id,user_id,started_at,deadline_at,last_seen_at) VALUES(s.id,u,n,n+interval '30 minutes',n) RETURNING * INTO e;
 END IF;
 SELECT * INTO p FROM public.league_participations WHERE season_id=s.id AND user_id=u;
 IF NOT FOUND THEN
   INSERT INTO public.league_participations(season_id,user_id,student_id,league_tier,started_at)
   SELECT s.id,u,l.student_id,l.tier,e.started_at FROM public.league_profiles l WHERE l.user_id=u RETURNING * INTO p;
   IF p.id IS NULL THEN RAISE EXCEPTION 'League profile missing'; END IF;
 END IF;
 RETURN jsonb_build_object('startedAt',e.started_at,'deadlineAt',e.deadline_at,'state',e.state,'participationId',p.id,'responses',p.responses);
END; $$;

CREATE OR REPLACE FUNCTION public.secure_league_exam_event(p_season_id text,p_event text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE e public.league_secure_exam_sessions%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR p_event NOT IN ('heartbeat','hidden','fullscreen_exit','page_exit','copy','paste','cut','contextmenu','restricted_shortcut') THEN RAISE EXCEPTION 'Invalid exam event'; END IF;
 UPDATE public.league_secure_exam_sessions SET last_seen_at=clock_timestamp(),incident_count=incident_count+CASE WHEN p_event='heartbeat' THEN 0 ELSE 1 END,last_incident=CASE WHEN p_event='heartbeat' THEN last_incident ELSE p_event END
 WHERE season_id=p_season_id AND user_id=auth.uid() AND state='active' RETURNING * INTO e;
 IF NOT FOUND THEN SELECT * INTO e FROM public.league_secure_exam_sessions WHERE season_id=p_season_id AND user_id=auth.uid(); END IF;
 RETURN jsonb_build_object('state',COALESCE(e.state,'forfeited'),'incidents',e.incident_count,'deadlineAt',e.deadline_at);
END; $$;

-- A scoped write with an attempt ID prevents a stale tab from modifying a reset attempt.
CREATE OR REPLACE FUNCTION public.save_resumable_league_progress(p_season_id text,p_attempt_id uuid,p_responses jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL OR jsonb_typeof(p_responses)<>'object' THEN RAISE EXCEPTION 'Invalid exam progress'; END IF;
 UPDATE public.league_participations SET responses=p_responses WHERE season_id=p_season_id AND user_id=auth.uid() AND id=p_attempt_id AND attempt_status='in_progress';
 IF NOT FOUND THEN RAISE EXCEPTION 'Attempt no longer exists or has ended'; END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.finalize_due_my_league_exams()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 UPDATE public.league_participations p SET attempt_status='submitted'
 FROM public.league_secure_exam_sessions e WHERE p.season_id=e.season_id AND p.user_id=e.user_id AND p.user_id=auth.uid()
 AND p.attempt_status='in_progress' AND e.state='active' AND e.deadline_at<=clock_timestamp();
END; $$;

CREATE OR REPLACE FUNCTION public.get_my_league_exam_states()
RETURNS TABLE(season_id text,state text) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 PERFORM public.finalize_due_my_league_exams();
 RETURN QUERY SELECT p.season_id,CASE WHEN p.attempt_status='submitted' THEN 'submitted' ELSE COALESCE(e.state,'forfeited') END
 FROM public.league_participations p LEFT JOIN public.league_secure_exam_sessions e ON e.season_id=p.season_id AND e.user_id=p.user_id WHERE p.user_id=auth.uid();
END; $$;

-- No correct options or explanations returned to the examinee.
CREATE OR REPLACE FUNCTION public.get_my_ranked_league_questions(p_season_id text)
RETURNS TABLE(question_index integer,question_id text,category text,difficulty text,statement_en text,statement_hi text,options_json jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_catalog AS $$
 SELECT (j.ord-1)::integer,j.id,q.category,q.difficulty,en.statement,hi.statement,
 (SELECT jsonb_agg(jsonb_build_object('letter',o.option_letter,'text_en',o.text_en,'text_hi',o.text_hi) ORDER BY o.option_letter) FROM public.league_question_options o WHERE o.question_id=q.id)
 FROM public.league_seasons s CROSS JOIN LATERAL jsonb_array_elements_text(s.question_ids) WITH ORDINALITY j(id,ord)
 JOIN LATERAL (SELECT * FROM public.league_questions x WHERE x.bank_id=CASE WHEN s.type='weekly' THEN 'weekly_league' ELSE 'biweekly_league' END AND x.status='published' AND (x.id=j.id OR x.external_question_id=j.id) ORDER BY (x.id=j.id) DESC LIMIT 1) q ON true
 JOIN public.league_question_translations en ON en.question_id=q.id AND en.lang='en'
 JOIN public.league_question_translations hi ON hi.question_id=q.id AND hi.lang='hi'
 WHERE s.id=p_season_id AND EXISTS(SELECT 1 FROM public.league_secure_exam_sessions e WHERE e.season_id=s.id AND e.user_id=auth.uid() AND e.state='active' AND e.deadline_at>clock_timestamp())
 ORDER BY j.ord;
$$;

CREATE TABLE IF NOT EXISTS public.league_attempt_reset_audit(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,admin_id uuid NOT NULL,user_id uuid NOT NULL,season_id text NOT NULL,reason text NOT NULL,previous_result jsonb,previous_session jsonb,reset_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.league_attempt_reset_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.league_attempt_reset_audit FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.admin_reset_ranked_league_attempt(p_user_id uuid,p_season_id text,p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 IF length(trim(coalesce(p_reason,''))) NOT BETWEEN 3 AND 500 THEN RAISE EXCEPTION 'Reason required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.league_seasons WHERE id=p_season_id AND status='active' AND start_at<=now() AND end_at>=now()+interval '30 minutes') THEN RAISE EXCEPTION 'Reset is limited to current open seasons'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_season_id||p_user_id::text,0));
 INSERT INTO public.league_attempt_reset_audit(admin_id,user_id,season_id,reason,previous_result,previous_session)
 VALUES(auth.uid(),p_user_id,p_season_id,trim(p_reason),(SELECT to_jsonb(p) FROM public.league_participations p WHERE p.season_id=p_season_id AND p.user_id=p_user_id),(SELECT to_jsonb(e) FROM public.league_secure_exam_sessions e WHERE e.season_id=p_season_id AND e.user_id=p_user_id));
 DELETE FROM public.league_participations WHERE season_id=p_season_id AND user_id=p_user_id;
 DELETE FROM public.league_secure_exam_sessions WHERE season_id=p_season_id AND user_id=p_user_id;
END; $$;
-- Disallow legacy client writes, which cannot identify a reset attempt.
REVOKE INSERT,UPDATE,DELETE ON public.league_participations FROM authenticated,anon;
REVOKE EXECUTE ON FUNCTION public.record_league_participation(uuid,text,text,integer,text,timestamptz,timestamptz,jsonb,uuid,text,text,text,text,numeric,integer,integer,integer,integer,jsonb,timestamptz,timestamptz) FROM authenticated,anon,PUBLIC;
REVOKE ALL ON FUNCTION public.save_resumable_league_progress(text,uuid,jsonb),public.finalize_due_my_league_exams(),public.get_my_ranked_league_questions(text),public.admin_reset_ranked_league_attempt(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_resumable_league_progress(text,uuid,jsonb),public.finalize_due_my_league_exams(),public.get_my_ranked_league_questions(text),public.admin_reset_ranked_league_attempt(uuid,text,text) TO authenticated;
COMMIT;
