-- Private immutable match sets, feature flag OFF by default. No bank mutations.
BEGIN;
CREATE TABLE IF NOT EXISTS public.knockout_v2_config (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 enabled boolean NOT NULL DEFAULT false
);
INSERT INTO public.knockout_v2_config(singleton,enabled) VALUES(true,false) ON CONFLICT DO NOTHING;
ALTER TABLE public.knockout_v2_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.knockout_v2_config FROM PUBLIC,anon,authenticated;
GRANT SELECT,UPDATE ON public.knockout_v2_config TO service_role;

CREATE TABLE IF NOT EXISTS public.knockout_v2_match_sets (
 match_id uuid PRIMARY KEY REFERENCES public.league_matches(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
 generator_version integer NOT NULL CHECK(generator_version=1),
 seed text NOT NULL,
 questions jsonb NOT NULL CHECK(jsonb_typeof(questions)='array' AND jsonb_array_length(questions)=15),
 shared_rating integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.knockout_v2_match_sets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.knockout_v2_match_sets FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.knockout_v2_match_sets TO service_role;

-- Deterministic selection with exact 5/6/4 subject balance; one template per match.
-- Respect total reference solving-time budget (easy=4, medium=7, hard=9 seconds).
CREATE OR REPLACE FUNCTION public._knockout_v2_build_set(p_seed text,p_rating integer,p_excluded text[] DEFAULT ARRAY[]::text[])
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path=public,pg_catalog AS $$
DECLARE
 easy_target integer;
 hard_target integer;
 subjects text[] := ARRAY['SM','QA','VR'];
 quotas integer[] := ARRAY[5,6,4];
 selected text[] := ARRAY[]::text[];
 seen text[] := COALESCE(p_excluded,ARRAY[]::text[]);
 items jsonb := '[]'::jsonb;
 output jsonb;
 tpl record; q jsonb; s integer; j integer; k integer;
 requested text; diff_order text[];
 seed_i text;
BEGIN
 easy_target := CASE WHEN p_rating<=200 THEN 7 WHEN p_rating<400 THEN 6 WHEN p_rating<600 THEN 4
 WHEN p_rating<800 THEN 3 WHEN p_rating<1250 THEN 2 WHEN p_rating<1800 THEN 1 ELSE 0 END;
 hard_target := CASE WHEN p_rating<=200 THEN 1 WHEN p_rating<400 THEN 2 WHEN p_rating<600 THEN 3
 WHEN p_rating<1000 THEN 4 WHEN p_rating<1500 THEN 5 WHEN p_rating<2100 THEN 6 ELSE 7 END;
 -- Seeded difficulty slots distribute exact difficulty quotas across categories.
 SELECT array_agg(d ORDER BY md5(p_seed||':difficulty:'||i::text)) INTO diff_order
 FROM (SELECT i,CASE WHEN i<=easy_target THEN 'easy' WHEN i>15-hard_target THEN 'hard' ELSE 'medium' END AS d FROM generate_series(1,15) i) v;
 -- Each subject has enough distinct templates per difficulty to meet the standard allocation.
 -- Fail closed if a registry change ever violates this invariant.
 k:=0;
 FOR s IN 1..3 LOOP
  FOR j IN 1..quotas[s] LOOP
   k:=k+1; requested:=diff_order[k];
   SELECT * INTO tpl FROM public._knockout_v2_templates() t
     WHERE t.subject_code=subjects[s] AND t.difficulty=requested AND NOT(t.template_id=ANY(selected))
     ORDER BY CASE WHEN t.difficulty=requested THEN 0 WHEN t.difficulty='medium' THEN 1 ELSE 2 END,
       md5(p_seed||':template:'||k||':'||t.template_id)
     LIMIT 1;
   IF NOT FOUND OR tpl.difficulty<>requested THEN RAISE EXCEPTION 'Insufficient distinct templates for %/%',subjects[s],requested; END IF;
   selected:=array_append(selected,tpl.template_id);
   q:=NULL;
   FOR attempt IN 1..24 LOOP
     seed_i:=p_seed||':'||k||':'||attempt;
     q:=public._knockout_v2_question(tpl.template_id,seed_i);
     IF NOT ((q->>'fingerprint')=ANY(seen)) THEN EXIT; END IF;
     q:=NULL;
   END LOOP;
   IF q IS NULL THEN
     -- Small finite template spaces can be exhausted by recent history.
     -- Never duplicate a question within this match; templates already unique.
     q:=public._knockout_v2_question(tpl.template_id,p_seed||':relaxed:'||k);
   END IF;
   seen:=array_append(seen,q->>'fingerprint');
   items:=items||jsonb_build_array(q);
  END LOOP;
 END LOOP;
 IF (SELECT sum((v->>'estimated_seconds')::integer) FROM jsonb_array_elements(items) v)>120 THEN
   RAISE EXCEPTION 'Generated match exceeds reference time budget';
 END IF;
 SELECT jsonb_agg(v ORDER BY md5(p_seed||':order:'||(v->>'template'))) INTO output FROM jsonb_array_elements(items) v;
 RETURN output;
END;
$$;

-- One atomic trigger covers both enqueue and poll RPCs; IDs are opaque and
-- private seed/snapshot never enters the publicly readable league_matches row.
CREATE OR REPLACE FUNCTION public._knockout_v2_assign()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE
 v_seed text; v_rating integer; v_p1 integer; v_p2 integer;
 v_recent text[]; v_questions jsonb; v_ids jsonb;
BEGIN
 IF NEW.bank_id IS DISTINCT FROM 'knockout_1v1' OR NEW.status IS DISTINCT FROM 'in_progress'
    OR NOT COALESCE((SELECT enabled FROM public.knockout_v2_config WHERE singleton),false) THEN RETURN NEW; END IF;
 SELECT rating INTO v_p1 FROM public.league_profiles WHERE user_id=NEW.participant_one_id;
 IF NEW.is_virtual_opponent THEN
   SELECT rating INTO v_p2 FROM public.virtual_opponents WHERE id=NEW.virtual_opponent_id;
 ELSE
   SELECT rating INTO v_p2 FROM public.league_profiles WHERE user_id=NEW.participant_two_id;
 END IF;
 v_rating:=(COALESCE(v_p1,400)+COALESCE(v_p2,v_p1,400))/2;
 SELECT COALESCE(array_agg(DISTINCT q->>'fingerprint'),ARRAY[]::text[]) INTO v_recent
 FROM (
   (SELECT m.id FROM public.league_matches m WHERE m.participant_one_id=NEW.participant_one_id OR m.participant_two_id=NEW.participant_one_id ORDER BY m.created_at DESC LIMIT 20)
   UNION
   (SELECT m.id FROM public.league_matches m WHERE NEW.participant_two_id IS NOT NULL AND (m.participant_one_id=NEW.participant_two_id OR m.participant_two_id=NEW.participant_two_id) ORDER BY m.created_at DESC LIMIT 20)
 ) recent JOIN public.knockout_v2_match_sets s ON s.match_id=recent.id
 CROSS JOIN LATERAL jsonb_array_elements(s.questions) q;
 v_seed:=gen_random_uuid()::text||gen_random_uuid()::text;
 v_questions:=public._knockout_v2_build_set(v_seed,v_rating,v_recent);
 SELECT jsonb_agg('kv2_'||NEW.id::text||'_'||(ord-1)::text ORDER BY ord)
 INTO v_ids FROM jsonb_array_elements(v_questions) WITH ORDINALITY a(q,ord);
 NEW.question_ids:=v_ids;
 INSERT INTO public.knockout_v2_match_sets(match_id,generator_version,seed,questions,shared_rating)
 VALUES(NEW.id,1,v_seed,v_questions,v_rating);
 -- Give the full countdown AFTER generating the question set.
 NEW.countdown_ends_at:=clock_timestamp()+interval '3 seconds';
 NEW.started_at:=NEW.countdown_ends_at;
 NEW.ends_at:=NEW.started_at+interval '120 seconds';
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_zustudy_knockout_v2_assign ON public.league_matches;
CREATE TRIGGER trg_zustudy_knockout_v2_assign BEFORE INSERT ON public.league_matches
 FOR EACH ROW EXECUTE FUNCTION public._knockout_v2_assign();

-- Private lookup supports both old bank questions and generated sets.
CREATE OR REPLACE FUNCTION public._knockout_v2_scoring_question(p_match_id uuid,p_question_id text)
RETURNS TABLE(correct_option text,difficulty text)
LANGUAGE sql STABLE SET search_path=public,pg_catalog AS $$
 SELECT q->>'correct_option',q->>'difficulty'
 FROM public.knockout_v2_match_sets s CROSS JOIN LATERAL jsonb_array_elements(s.questions) WITH ORDINALITY a(q,ord)
 WHERE s.match_id=p_match_id AND p_question_id='kv2_'||p_match_id::text||'_'||(ord-1)::text
 UNION ALL
 SELECT lq.correct_option,lq.difficulty FROM public.league_questions lq
 WHERE lq.id=p_question_id AND lq.bank_id='knockout_1v1'
 AND NOT EXISTS(SELECT 1 FROM public.knockout_v2_match_sets s WHERE s.match_id=p_match_id)
$$;

-- Use the same RPC signature for old clients; include no answer key until completed.
CREATE OR REPLACE FUNCTION public.get_knockout_match_questions_safe(p_match_id UUID)
RETURNS TABLE (
  question_index INTEGER,
  question_id TEXT,
  category TEXT,
  difficulty TEXT,
  statement_en TEXT,
  statement_hi TEXT,
  options_json JSONB,
  correct_option TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_match public.league_matches%ROWTYPE;
BEGIN
  SELECT * INTO v_match FROM public.league_matches WHERE id = p_match_id;
  IF v_match.id IS NULL THEN
    RAISE EXCEPTION 'Match not found.';
  END IF;
  IF v_user_id IS NULL OR (
    v_match.participant_one_id IS DISTINCT FROM v_user_id
    AND v_match.participant_two_id IS DISTINCT FROM v_user_id
    AND NOT public.is_admin()
  ) THEN
    RAISE EXCEPTION 'Unauthorized match access.';
  END IF;
  -- Do not reveal questions during pre-match countdown
  IF v_match.status = 'in_progress' AND clock_timestamp() < COALESCE(v_match.countdown_ends_at, v_match.started_at) THEN
    RETURN;
  END IF;

  IF EXISTS(SELECT 1 FROM public.knockout_v2_match_sets s WHERE s.match_id=p_match_id) THEN
    RETURN QUERY SELECT (a.ord-1)::integer,
      'kv2_'||p_match_id::text||'_'||(a.ord-1)::text,
      a.q->>'category',a.q->>'difficulty',a.q->>'statement_en',a.q->>'statement_hi',
      a.q->'options_json',CASE WHEN v_match.status='completed' THEN a.q->>'correct_option' ELSE NULL END
    FROM public.knockout_v2_match_sets s CROSS JOIN LATERAL jsonb_array_elements(s.questions) WITH ORDINALITY a(q,ord)
    WHERE s.match_id=p_match_id ORDER BY a.ord;
    RETURN;
  END IF;
  RETURN QUERY
  SELECT
    (ord.ordinality - 1)::INTEGER AS question_index,
    lq.id AS question_id,
    lq.category,
    lq.difficulty,
    tr_en.statement AS statement_en,
    tr_hi.statement AS statement_hi,
    (
      SELECT jsonb_agg(jsonb_build_object(
        'letter', o.option_letter,
        'text_en', o.text_en,
        'text_hi', o.text_hi
      ) ORDER BY o.option_letter)
      FROM public.league_question_options o
      WHERE o.question_id = lq.id
    ) AS options_json,
    CASE WHEN v_match.status = 'completed' THEN lq.correct_option ELSE NULL END AS correct_option
  FROM jsonb_array_elements_text(v_match.question_ids) WITH ORDINALITY AS ord(qid, ordinality)
  JOIN public.league_questions lq ON lq.id = ord.qid
  LEFT JOIN public.league_question_translations tr_en ON tr_en.question_id = lq.id AND tr_en.lang = 'en'
  LEFT JOIN public.league_question_translations tr_hi ON tr_hi.question_id = lq.id AND tr_hi.lang = 'hi'
  ORDER BY ord.ordinality ASC;
END;
$$;

-- A separate result-only endpoint avoids changing the old reader's return type.
CREATE OR REPLACE FUNCTION public.get_knockout_v2_review(p_match_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_match public.league_matches%ROWTYPE; v_result jsonb;
BEGIN
 SELECT * INTO v_match FROM public.league_matches WHERE id=p_match_id;
 IF NOT FOUND OR auth.uid() IS NULL OR
   (auth.uid() IS DISTINCT FROM v_match.participant_one_id AND auth.uid() IS DISTINCT FROM v_match.participant_two_id)
 THEN RAISE EXCEPTION 'Unauthorized match review' USING ERRCODE='42501'; END IF;
 IF v_match.status<>'completed' THEN RETURN '[]'::jsonb; END IF;
 SELECT COALESCE(jsonb_agg(jsonb_build_object('question_id','kv2_'||p_match_id::text||'_'||(ord-1)::text,
 'correct_option',q->>'correct_option','explanation_en',q->>'explanation_en','explanation_hi',q->>'explanation_hi',
 'subject',q->>'subject','topic',q->>'topic','statement_en',q->>'statement_en','statement_hi',q->>'statement_hi','options_json',q->'options_json') ORDER BY ord),'[]'::jsonb)
 INTO v_result FROM public.knockout_v2_match_sets s CROSS JOIN LATERAL jsonb_array_elements(s.questions) WITH ORDINALITY a(q,ord)
 WHERE s.match_id=p_match_id;
 RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_knockout_answer(
  p_match_id UUID,
  p_question_index INTEGER,
  p_selected_option_id TEXT DEFAULT NULL
)
RETURNS TABLE (
  is_correct BOOLEAN,
  base_points INTEGER,
  speed_bonus INTEGER,
  points_awarded INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_match public.league_matches%ROWTYPE;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_qid TEXT;
  v_correct_option TEXT;
  v_is_correct BOOLEAN := false;
  v_base INTEGER := 0;
  v_bonus INTEGER := 0;
  v_elapsed_ms INTEGER := 4000;
  v_prev_submitted TIMESTAMPTZ;
  v_existing public.league_match_answers%ROWTYPE;
BEGIN
  SELECT * INTO v_match FROM public.league_matches WHERE id = p_match_id FOR UPDATE;
  IF v_match.id IS NULL THEN
    RAISE EXCEPTION 'Match not found.';
  END IF;
  IF v_user_id IS NULL OR (
    v_match.participant_one_id IS DISTINCT FROM v_user_id
    AND v_match.participant_two_id IS DISTINCT FROM v_user_id
  ) THEN
    RAISE EXCEPTION 'Only match participants may submit answers.';
  END IF;
  v_now := clock_timestamp();
  IF v_match.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Match is no longer accepting answers.';
  END IF;
  IF v_now < v_match.started_at THEN
    RAISE EXCEPTION 'Match countdown has not completed yet.';
  END IF;
  IF v_now > v_match.ends_at THEN
    RAISE EXCEPTION 'Match timer has expired.';
  END IF;

  IF p_question_index IS NULL OR p_question_index < 0 OR p_question_index >= jsonb_array_length(v_match.question_ids) THEN
    RAISE EXCEPTION 'Invalid question index';
  END IF;
  IF p_selected_option_id IS NOT NULL AND p_selected_option_id NOT IN ('A','B','C','D') THEN
    RAISE EXCEPTION 'Invalid option';
  END IF;
  v_qid := v_match.question_ids ->> p_question_index;
  IF v_qid IS NULL THEN
    RAISE EXCEPTION 'Invalid question index.';
  END IF;

  SELECT * INTO v_existing FROM public.league_match_answers
    WHERE match_id=p_match_id AND participant_id=v_user_id::text AND question_id=v_qid;
  IF FOUND THEN
    RETURN QUERY SELECT v_existing.is_correct,v_existing.base_points,v_existing.speed_bonus,v_existing.points_awarded;
    RETURN;
  END IF;
  IF p_question_index <> (SELECT count(*) FROM public.league_match_answers WHERE match_id=p_match_id AND participant_id=v_user_id::text) THEN
    RAISE EXCEPTION 'Questions must be answered or skipped in order';
  END IF;
  SELECT COALESCE(MAX(submitted_at), v_match.started_at)
  INTO v_prev_submitted
  FROM public.league_match_answers
  WHERE match_id = p_match_id AND participant_id = v_user_id::text;

  v_elapsed_ms := GREATEST(250, floor(EXTRACT(EPOCH FROM (v_now - v_prev_submitted)) * 1000)::integer);

  IF p_selected_option_id IS NOT NULL THEN
    SELECT q.correct_option INTO STRICT v_correct_option FROM public._knockout_v2_scoring_question(p_match_id,v_qid) q;
    v_is_correct := (UPPER(TRIM(p_selected_option_id)) = UPPER(TRIM(COALESCE(v_correct_option, ''))));
    IF v_is_correct THEN
      v_base := 100;
      IF v_elapsed_ms <= 3000 THEN
        v_bonus := 15;
      ELSIF v_elapsed_ms <= 6000 THEN
        v_bonus := 10;
      END IF;
    ELSE
      v_base := -25;
    END IF;
  END IF;

  INSERT INTO public.league_match_answers (
    match_id, participant_id, is_virtual, question_id, question_index,
    selected_option_id, is_correct, response_time_ms, base_points, speed_bonus, points_awarded, submitted_at
  ) VALUES (
    p_match_id, v_user_id::text, false, v_qid, p_question_index,
    p_selected_option_id, v_is_correct, v_elapsed_ms, v_base, v_bonus, v_base + v_bonus, v_now
  )
  ON CONFLICT (match_id, participant_id, question_id) DO NOTHING;

  RETURN QUERY SELECT v_is_correct, v_base, v_bonus, (v_base + v_bonus);
END;
$$;
CREATE OR REPLACE FUNCTION public._advance_virtual_knockout_answers(p_match_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_catalog
AS $virtual_scoring$
DECLARE
  v_match public.league_matches%ROWTYPE;
  v_profile JSONB;
  v_bot_key TEXT;
  v_idx INTEGER;
  v_qid TEXT;
  v_correct TEXT;
  v_difficulty TEXT;
  v_elapsed INTEGER := 0;
  v_duration INTEGER;
  v_min INTEGER;
  v_max INTEGER;
  v_accuracy NUMERIC;
  v_skip NUMERIC;
  v_stall NUMERIC;
  v_multiplier NUMERIC;
  v_skip_multiplier NUMERIC;
  v_stall_multiplier NUMERIC;
  v_base_accuracy NUMERIC;
  v_easy_bonus NUMERIC;
  v_hard_penalty NUMERIC;
  v_seed TEXT;
  v_a INTEGER;
  v_b INTEGER;
  v_c INTEGER;
  v_d INTEGER;
  v_e INTEGER;
  v_choice TEXT;
  v_is_correct BOOLEAN;
  v_points INTEGER;
  v_bonus INTEGER;
  v_count INTEGER := 0;
BEGIN
  SELECT * INTO v_match
  FROM public.league_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  IF v_match.status <> 'in_progress' OR NOT v_match.is_virtual_opponent THEN
    RETURN 0;
  END IF;
  IF clock_timestamp() < v_match.started_at THEN
    RETURN 0;
  END IF;

  SELECT vo.skill_profile INTO v_profile
  FROM public.virtual_opponents AS vo
  WHERE vo.id = v_match.virtual_opponent_id;
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'Virtual opponent is missing a server skill profile';
  END IF;

  v_min := GREATEST(1800, COALESCE((v_profile->>'minResponseTimeMs')::INTEGER, 8500));
  v_max := GREATEST(v_min + 800, COALESCE((v_profile->>'maxResponseTimeMs')::INTEGER, 16200));
  v_base_accuracy := COALESCE((v_profile->>'baseAccuracy')::NUMERIC, 0.52);
  v_easy_bonus := COALESCE((v_profile->>'easyAccuracyBonus')::NUMERIC, 0.1);
  v_hard_penalty := COALESCE((v_profile->>'hardAccuracyPenalty')::NUMERIC, 0.14);
  v_skip := COALESCE((v_profile->>'skipProbability')::NUMERIC, 0.14);
  v_stall := COALESCE((v_profile->>'stallProbability')::NUMERIC, 0.16);
  v_bot_key := v_match.virtual_opponent_id;

  FOR v_idx IN 0..(jsonb_array_length(v_match.question_ids) - 1) LOOP
    v_qid := v_match.question_ids->>v_idx;

    SELECT q.correct_option,q.difficulty INTO v_correct,v_difficulty
    FROM public._knockout_v2_scoring_question(p_match_id,v_qid) q;
    IF v_correct IS NULL THEN
      RAISE EXCEPTION 'Virtual match references an unscorable question';
    END IF;

    v_seed := md5(p_match_id::TEXT || ':' || v_bot_key || ':' || v_idx::TEXT);
    v_a := get_byte(decode(substr(v_seed, 1, 2), 'hex'), 0);
    v_b := get_byte(decode(substr(v_seed, 3, 2), 'hex'), 0);
    v_c := get_byte(decode(substr(v_seed, 5, 2), 'hex'), 0);
    v_d := get_byte(decode(substr(v_seed, 7, 2), 'hex'), 0);
    v_e := get_byte(decode(substr(v_seed, 9, 2), 'hex'), 0);

    v_multiplier := 1.08;
    v_stall_multiplier := 1;
    v_skip_multiplier := 1;
    IF v_difficulty = 'easy' THEN
      v_multiplier := 0.92;
      v_stall_multiplier := 0.6;
      v_skip_multiplier := 0.65;
    ELSIF v_difficulty = 'hard' THEN
      v_multiplier := 1.38;
      v_stall_multiplier := 1.5;
      v_skip_multiplier := 1.55;
    END IF;

    v_duration := ROUND(
      (v_min + ((v_a + v_b)::NUMERIC / 510) * (v_max - v_min)) * v_multiplier
    )::INTEGER;
    IF (v_c::NUMERIC / 256) < (v_stall * v_stall_multiplier) THEN
      v_duration := v_duration + 2400 + v_e * 12;
    END IF;
    v_duration := GREATEST(1800, v_duration);

    IF v_elapsed + v_duration > 120000 THEN
      EXIT;
    END IF;
    v_elapsed := v_elapsed + v_duration;
    IF v_match.started_at + v_elapsed * INTERVAL '1 millisecond'
       > LEAST(clock_timestamp(), v_match.ends_at) THEN
      EXIT;
    END IF;

    v_choice := NULL;
    v_is_correct := FALSE;
    IF (v_d::NUMERIC / 256) >= LEAST(0.55, v_skip * v_skip_multiplier) THEN
      v_accuracy := v_base_accuracy;
      IF v_difficulty = 'easy' THEN
        v_accuracy := v_accuracy + v_easy_bonus;
      ELSIF v_difficulty = 'hard' THEN
        v_accuracy := v_accuracy - v_hard_penalty;
      END IF;
      v_accuracy := LEAST(0.95, GREATEST(0.20, v_accuracy));
      v_is_correct :=
        (get_byte(decode(substr(v_seed, 11, 2), 'hex'), 0)::NUMERIC / 256)
          < v_accuracy;
      IF v_is_correct THEN
        v_choice := v_correct;
      ELSE
        v_choice := substr(
          'ABCD',
          ((strpos('ABCD', v_correct) +
             get_byte(decode(substr(v_seed, 13, 2), 'hex'), 0) % 3) % 4) + 1,
          1
        );
      END IF;
    END IF;

    v_bonus := 0;
    v_points := 0;
    IF v_choice IS NOT NULL THEN
      IF v_is_correct THEN
        v_points := 100;
        IF v_duration <= 3000 THEN
          v_bonus := 15;
        ELSIF v_duration <= 6000 THEN
          v_bonus := 10;
        END IF;
      ELSE
        v_points := -25;
      END IF;
    END IF;

    INSERT INTO public.league_match_answers(
      match_id, participant_id, is_virtual, question_id, question_index,
      selected_option_id, is_correct, response_time_ms,
      base_points, speed_bonus, points_awarded, submitted_at
    ) VALUES (
      p_match_id, v_bot_key, TRUE, v_qid, v_idx,
      v_choice, v_is_correct, v_duration,
      v_points, v_bonus, v_points + v_bonus,
      v_match.started_at + v_elapsed * INTERVAL '1 millisecond'
    )
    ON CONFLICT (match_id, participant_id, question_id) DO NOTHING;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$virtual_scoring$;
REVOKE ALL ON FUNCTION public._knockout_v2_build_set(text,integer,text[]),public._knockout_v2_assign(),public._knockout_v2_scoring_question(uuid,text),public._advance_virtual_knockout_answers(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._knockout_v2_build_set(text,integer,text[]),public._knockout_v2_scoring_question(uuid,text),public._advance_virtual_knockout_answers(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.get_knockout_match_questions_safe(uuid),public.get_knockout_v2_review(uuid),public.submit_knockout_answer(uuid,integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_knockout_match_questions_safe(uuid),public.get_knockout_v2_review(uuid),public.submit_knockout_answer(uuid,integer,text) TO authenticated;
-- Deprecated assignment RPC bypasses the human-first waiting window; modern clients use enqueue/poll.
REVOKE EXECUTE ON FUNCTION public.assign_knockout_match(uuid) FROM PUBLIC,anon,authenticated;
COMMIT;
