-- Verify seasonal scores inside Postgres. Browser-provided score/counts and
-- timestamp are not authoritative. A season needs 40 published server questions
-- before its results can enter the competitive leaderboard.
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
  IF now() < v_season.start_at OR now() > v_season.end_at THEN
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
      (EXTRACT(EPOCH FROM (now()-NEW.started_at))*1000)::INTEGER));
  NEW.submitted_at:=now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_verify_league_participation_score
  ON public.league_participations;
CREATE TRIGGER trg_verify_league_participation_score
BEFORE INSERT OR UPDATE ON public.league_participations
FOR EACH ROW EXECUTE FUNCTION public.verify_league_participation_score();
REVOKE ALL ON FUNCTION public.verify_league_participation_score() FROM PUBLIC,anon,authenticated;
COMMIT;
