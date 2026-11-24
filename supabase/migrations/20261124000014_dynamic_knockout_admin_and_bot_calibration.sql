-- Admin-only dynamic engine controls, subject-aware deterministic virtual opponent.
-- No changes to previous migrations, existing snapshots, ratings or permanent banks.
BEGIN;
ALTER TABLE public.knockout_v2_config
 ADD COLUMN disabled_templates text[] NOT NULL DEFAULT ARRAY[]::text[],
 ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.knockout_v2_match_sets ADD COLUMN bot_profile jsonb;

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
       AND NOT (t.template_id=ANY(COALESCE((SELECT disabled_templates FROM public.knockout_v2_config WHERE singleton),ARRAY[]::text[])))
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


CREATE OR REPLACE FUNCTION public._knockout_v2_assign()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE
 v_seed text; v_rating integer; v_p1 integer; v_p2 integer;
 v_recent text[]; v_questions jsonb; v_ids jsonb; v_bot_profile jsonb;
BEGIN
 IF NEW.bank_id IS DISTINCT FROM 'knockout_1v1' OR NEW.status IS DISTINCT FROM 'in_progress'
    OR NOT COALESCE((SELECT enabled FROM public.knockout_v2_config WHERE singleton),false) THEN RETURN NEW; END IF;
 SELECT rating INTO v_p1 FROM public.league_profiles WHERE user_id=NEW.participant_one_id;
 IF NEW.is_virtual_opponent THEN
   SELECT rating,skill_profile INTO v_p2,v_bot_profile FROM public.virtual_opponents WHERE id=NEW.virtual_opponent_id;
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
 INSERT INTO public.knockout_v2_match_sets(match_id,generator_version,seed,questions,shared_rating,bot_profile)
 VALUES(NEW.id,2,v_seed,v_questions,v_rating,v_bot_profile);
 -- Give the full countdown AFTER generating the question set.
 NEW.countdown_ends_at:=clock_timestamp()+interval '3 seconds';
 NEW.started_at:=NEW.countdown_ends_at;
 NEW.ends_at:=NEW.started_at+interval '120 seconds';
 RETURN NEW;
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
  v_frozen JSONB;
  v_private_seed TEXT;
  v_questions JSONB;
  v_subject TEXT;
  v_specialty INTEGER;
  v_subject_speed NUMERIC;
  v_subject_accuracy NUMERIC;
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

  SELECT s.bot_profile,s.seed,s.questions INTO v_frozen,v_private_seed,v_questions
  FROM public.knockout_v2_match_sets s WHERE s.match_id=p_match_id;
  SELECT vo.skill_profile INTO v_profile
  FROM public.virtual_opponents AS vo
  WHERE vo.id = v_match.virtual_opponent_id;
  v_profile:=COALESCE(v_frozen,v_profile);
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
  v_specialty:=get_byte(decode(md5(v_bot_key),'hex'),0)%4;

  FOR v_idx IN 0..(jsonb_array_length(v_match.question_ids) - 1) LOOP
    v_qid := v_match.question_ids->>v_idx;

    SELECT q.correct_option,q.difficulty INTO v_correct,v_difficulty
    FROM public._knockout_v2_scoring_question(p_match_id,v_qid) q;
    IF v_correct IS NULL THEN
      RAISE EXCEPTION 'Virtual match references an unscorable question';
    END IF;

    -- Old and already active matches keep their previous deterministic schedule.
    v_seed := md5(CASE WHEN v_frozen IS NOT NULL THEN v_private_seed ELSE p_match_id::text END || ':' || v_bot_key || ':' || v_idx::text);
    v_subject_speed:=1; v_subject_accuracy:=0;
    IF v_frozen IS NOT NULL THEN
      v_subject:=v_questions->v_idx->>'subject';
      IF v_specialty<>0 THEN
        IF v_subject=(ARRAY['SM','QA','VR'])[v_specialty] THEN
          v_subject_speed:=0.91; v_subject_accuracy:=0.035;
        ELSE
          v_subject_speed:=1.045; v_subject_accuracy:=-0.0175;
        END IF;
      END IF;
    END IF;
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
      (v_min + ((v_a + v_b)::NUMERIC / 510) * (v_max - v_min)) * v_multiplier * v_subject_speed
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
      v_accuracy := v_base_accuracy + v_subject_accuracy;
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


-- Admin reads only aggregate diagnostics, template metadata, never active answer keys.
CREATE OR REPLACE FUNCTION public.admin_get_knockout_v2_config()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $admin$
DECLARE c public.knockout_v2_config%ROWTYPE; result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(),false) THEN
   RAISE EXCEPTION 'Admin permission required' USING ERRCODE='42501';
 END IF;
 SELECT * INTO STRICT c FROM public.knockout_v2_config WHERE singleton;
 SELECT jsonb_build_object('enabled',c.enabled,'disabled_templates',to_jsonb(c.disabled_templates),
 'updated_at',c.updated_at,'templates',COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.subject_code,t.template_id),'[]'::jsonb))
 INTO result FROM public._knockout_v2_templates() t;
 RETURN result;
END;
$admin$;

CREATE OR REPLACE FUNCTION public.admin_set_knockout_v2_config(p_enabled boolean,p_disabled text[],p_expected_updated_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $admin$
DECLARE c public.knockout_v2_config%ROWTYPE; clean text[]; email text;
BEGIN
 IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(),false) THEN
   RAISE EXCEPTION 'Admin permission required' USING ERRCODE='42501';
 END IF;
 IF p_enabled IS NULL OR p_disabled IS NULL OR cardinality(p_disabled)>150 OR array_position(p_disabled,NULL) IS NOT NULL THEN
   RAISE EXCEPTION 'Invalid configuration';
 END IF;
 SELECT * INTO STRICT c FROM public.knockout_v2_config WHERE singleton FOR UPDATE;
 IF c.updated_at IS DISTINCT FROM p_expected_updated_at THEN RAISE EXCEPTION 'Configuration changed; reload before saving'; END IF;
 SELECT COALESCE(array_agg(DISTINCT d ORDER BY d),ARRAY[]::text[]) INTO clean FROM unnest(p_disabled) d;
 IF EXISTS(SELECT 1 FROM unnest(clean) d WHERE NOT EXISTS(SELECT 1 FROM public._knockout_v2_templates() t WHERE t.template_id=d)) THEN
   RAISE EXCEPTION 'Unknown template';
 END IF;
 -- Every difficulty bucket must retain at least its subject quota. This ensures every possible randomized difficulty layout works.
 IF EXISTS(SELECT 1 FROM public._knockout_v2_templates() t GROUP BY t.subject_code,t.difficulty
 HAVING count(*) FILTER(WHERE NOT(t.template_id=ANY(clean))) < CASE t.subject_code WHEN 'SM' THEN 5 WHEN 'QA' THEN 6 ELSE 4 END) THEN
   RAISE EXCEPTION 'Too few active templates in a subject/difficulty group';
 END IF;
 UPDATE public.knockout_v2_config SET enabled=p_enabled,disabled_templates=clean,updated_at=clock_timestamp() WHERE singleton;
 SELECT u.email INTO STRICT email FROM auth.users u WHERE u.id=auth.uid();
 INSERT INTO public.admin_audit_logs(admin_id,admin_email,action_type,target_type,target_id,details)
 VALUES(auth.uid(),email,'virtual_opponent_config','system','dynamic_knockout_v2',
 jsonb_build_object('before_enabled',c.enabled,'after_enabled',p_enabled,'before_disabled',c.disabled_templates,'after_disabled',clean));
 RETURN public.admin_get_knockout_v2_config();
END;
$admin$;

-- Admin preview uses an independent random seed, never actual match data.
CREATE OR REPLACE FUNCTION public.admin_preview_knockout_v2(p_template text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $admin$
BEGIN
 IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(),false) THEN
   RAISE EXCEPTION 'Admin permission required' USING ERRCODE='42501';
 END IF;
 RETURN public._knockout_v2_question(p_template,gen_random_uuid()::text||gen_random_uuid()::text);
END;
$admin$;
REVOKE ALL ON FUNCTION public.admin_get_knockout_v2_config(),public.admin_set_knockout_v2_config(boolean,text[],timestamptz),public.admin_preview_knockout_v2(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_knockout_v2_config(),public.admin_set_knockout_v2_config(boolean,text[],timestamptz),public.admin_preview_knockout_v2(text) TO authenticated;
REVOKE ALL ON FUNCTION public._knockout_v2_build_set(text,integer,text[]),public._knockout_v2_assign(),public._advance_virtual_knockout_answers(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._knockout_v2_build_set(text,integer,text[]),public._advance_virtual_knockout_answers(uuid) TO service_role;
COMMIT;
