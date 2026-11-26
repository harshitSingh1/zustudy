BEGIN;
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
    NEW.started_at:=COALESCE(NEW.started_at,now());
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
      (EXTRACT(EPOCH FROM (LEAST(COALESCE(v_deadline,clock_timestamp()),clock_timestamp())-NEW.started_at))*1000)::INTEGER));
  NEW.submitted_at:=LEAST(COALESCE(v_deadline,clock_timestamp()),clock_timestamp());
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
   
   IF TG_OP<>'UPDATE' THEN RAISE EXCEPTION 'Finalize the saved attempt, not a new entry'; END IF;
   NEW.responses:=OLD.responses;
   IF clock_timestamp()<e.deadline_at AND EXISTS (SELECT 1 FROM public.league_seasons s CROSS JOIN LATERAL jsonb_array_elements_text(s.question_ids) q(id) WHERE s.id=NEW.season_id AND COALESCE(NEW.responses->q.id->>'selectedOptionId','') NOT IN ('opt_a','opt_b','opt_c','opt_d')) THEN RAISE EXCEPTION 'Answer all 40 questions before early submission'; END IF;
   UPDATE public.league_secure_exam_sessions SET state='submitted',ended_at=clock_timestamp() WHERE season_id=e.season_id AND user_id=e.user_id;
 ELSE
   IF clock_timestamp()>=e.deadline_at THEN RAISE EXCEPTION 'Exam deadline passed'; END IF;
 END IF;
 NEW.started_at:=e.started_at;
 RETURN NEW;
END; $$;


CREATE OR REPLACE FUNCTION public.submit_my_ranked_league(p_season_id text,p_attempt_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 UPDATE public.league_participations SET attempt_status='submitted'
 WHERE season_id=p_season_id AND user_id=auth.uid() AND id=p_attempt_id AND attempt_status='in_progress';
 IF NOT FOUND AND NOT EXISTS(SELECT 1 FROM public.league_participations WHERE season_id=p_season_id AND user_id=auth.uid() AND id=p_attempt_id AND attempt_status='submitted') THEN RAISE EXCEPTION 'Attempt not found or reset'; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.submit_my_ranked_league(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_my_ranked_league(text,uuid) TO authenticated;
-- Reset both the canonical result and the legacy leaderboard projection.
CREATE OR REPLACE FUNCTION public.admin_reset_ranked_league_attempt(p_user_id uuid,p_season_id text,p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 IF length(trim(coalesce(p_reason,''))) NOT BETWEEN 3 AND 500 THEN RAISE EXCEPTION 'Reason required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.league_seasons WHERE id=p_season_id AND type IN ('weekly','biweekly') AND status='active' AND start_at<=now() AND end_at>=now()+interval '30 minutes') THEN RAISE EXCEPTION 'Reset is limited to current open seasons'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_season_id||p_user_id::text,0));
 PERFORM 1 FROM public.league_participations WHERE season_id=p_season_id AND user_id=p_user_id FOR UPDATE;
 PERFORM 1 FROM public.league_secure_exam_sessions WHERE season_id=p_season_id AND user_id=p_user_id FOR UPDATE;
 INSERT INTO public.league_attempt_reset_audit(admin_id,user_id,season_id,reason,previous_result,previous_session)
 VALUES(auth.uid(),p_user_id,p_season_id,trim(p_reason),(SELECT to_jsonb(p) FROM public.league_participations p WHERE p.season_id=p_season_id AND p.user_id=p_user_id),(SELECT to_jsonb(e) FROM public.league_secure_exam_sessions e WHERE e.season_id=p_season_id AND e.user_id=p_user_id));
 DELETE FROM public.league_season_leaderboard WHERE season_id=p_season_id AND user_id=p_user_id;
 DELETE FROM public.league_participations WHERE season_id=p_season_id AND user_id=p_user_id;
 DELETE FROM public.league_secure_exam_sessions WHERE season_id=p_season_id AND user_id=p_user_id;
END; $$;
REVOKE ALL ON FUNCTION public.admin_reset_ranked_league_attempt(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_reset_ranked_league_attempt(uuid,text,text) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
