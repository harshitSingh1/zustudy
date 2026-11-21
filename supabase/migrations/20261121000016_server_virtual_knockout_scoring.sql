-- Server-authoritative virtual 1v1 scoring. Preserve original real-human flow.
BEGIN;

-- Deterministic, non-user-editable bot response schedule: one answer every four
-- seconds from the shared start time, using exact server questions and a stable
-- per-question hash. Bot correct answers remain secret during live play.
CREATE OR REPLACE FUNCTION public._advance_virtual_knockout_answers(p_match_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_catalog
AS $$
DECLARE
  v_match public.league_matches%ROWTYPE;
  v_bot_key TEXT;
  v_rating INTEGER := 400;
  v_due INTEGER := 0;
  v_i INTEGER;
  v_question TEXT;
  v_correct TEXT;
  v_random INTEGER;
  v_accuracy INTEGER;
  v_answer TEXT;
  v_hit BOOLEAN;
  v_points INTEGER;
BEGIN
  SELECT * INTO v_match
  FROM public.league_matches WHERE id=p_match_id FOR UPDATE;
  IF NOT FOUND OR NOT v_match.is_virtual_opponent OR v_match.status <> 'in_progress' THEN
    RETURN 0;
  END IF;
  IF clock_timestamp() < v_match.started_at THEN RETURN 0; END IF;
  IF v_match.virtual_opponent_id IS NOT NULL THEN
    SELECT vo.rating INTO v_rating
    FROM public.virtual_opponents vo WHERE vo.id=v_match.virtual_opponent_id;
  END IF;
  v_rating := COALESCE(v_rating,400);
  v_accuracy := LEAST(85,GREATEST(45,55 + (v_rating-400)/25));
  v_bot_key := COALESCE(v_match.virtual_opponent_id,'virtual_'||v_match.id::TEXT);
  v_due := LEAST(jsonb_array_length(v_match.question_ids),
    GREATEST(0,FLOOR(EXTRACT(EPOCH FROM
      (LEAST(clock_timestamp(),v_match.ends_at)-v_match.started_at))/4)::INTEGER));
  IF v_due <= 0 THEN RETURN 0; END IF;
  FOR v_i IN 0..(v_due-1) LOOP
    v_question := v_match.question_ids->>v_i;
    SELECT q.correct_option INTO v_correct FROM public.league_questions q
    WHERE q.id=v_question AND q.bank_id='knockout_1v1' AND q.status='published';
    IF v_correct IS NULL THEN CONTINUE; END IF;
    v_random := get_byte(decode(substr(md5(p_match_id::TEXT||':'||v_i::TEXT),1,2),'hex'),0);
    v_hit := (v_random % 100) < v_accuracy;
    v_answer := CASE WHEN v_hit THEN v_correct
      ELSE substr('ABCD',((strpos('ABCD',v_correct)+v_random%3)%4)+1,1)
      END;
    v_points := CASE WHEN v_hit THEN 110 ELSE -25 END;
    INSERT INTO public.league_match_answers(
      match_id,participant_id,is_virtual,question_id,question_index,
      selected_option_id,is_correct,response_time_ms,
      base_points,speed_bonus,points_awarded,submitted_at
    ) VALUES(
      p_match_id,v_bot_key,true,v_question,v_i,
      v_answer,v_hit,4000,
      CASE WHEN v_hit THEN 100 ELSE -25 END,
      CASE WHEN v_hit THEN 10 ELSE 0 END,
      v_points,v_match.started_at + (v_i+1)*INTERVAL '4 seconds'
    ) ON CONFLICT(match_id,participant_id,question_id) DO NOTHING;
  END LOOP;
  RETURN v_due;
END;
$$;
REVOKE ALL ON FUNCTION public._advance_virtual_knockout_answers(UUID) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._advance_virtual_knockout_answers(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.finish_knockout_match_server(
  p_match_id UUID,
  p_forfeit BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_m public.league_matches%ROWTYPE;
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_p1_score INTEGER := 0;
  v_p2_score INTEGER := 0;
  v_p1_count INTEGER := 0;
  v_p2_count INTEGER := 0;
  v_p1 public.league_profiles%ROWTYPE;
  v_p2 public.league_profiles%ROWTYPE;
  v_winner TEXT := NULL;
  v_out1 TEXT;
  v_out2 TEXT;
  v_reason TEXT;
  v_delta1 INTEGER := 0;
  v_delta2 INTEGER := 0;
  v_after1 INTEGER;
  v_after2 INTEGER;
  v_actual1 NUMERIC;
  v_actual2 NUMERIC;
  v_p2_score_placeholder INTEGER := 400;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));
  SELECT * INTO v_m FROM public.league_matches WHERE id = p_match_id FOR UPDATE;
  IF NOT FOUND OR (v_uid IS DISTINCT FROM v_m.participant_one_id AND v_uid IS DISTINCT FROM v_m.participant_two_id) THEN
    RAISE EXCEPTION 'Match not found for this student' USING ERRCODE = '42501';
  END IF;
  IF v_m.status <> 'in_progress' THEN
    RETURN jsonb_build_object('status', v_m.status, 'match_id', v_m.id);
  END IF;
  IF v_m.is_virtual_opponent THEN
    PERFORM public._advance_virtual_knockout_answers(p_match_id);
  END IF;
  SELECT COALESCE(SUM(points_awarded),0)::INTEGER, COUNT(*)::INTEGER
  INTO v_p1_score, v_p1_count FROM public.league_match_answers
  WHERE match_id = p_match_id AND participant_id = v_m.participant_one_id::TEXT;
  SELECT COALESCE(SUM(points_awarded),0)::INTEGER, COUNT(*)::INTEGER
  INTO v_p2_score, v_p2_count FROM public.league_match_answers
  WHERE match_id = p_match_id AND participant_id = CASE WHEN v_m.is_virtual_opponent
    THEN COALESCE(v_m.virtual_opponent_id,'virtual_'||v_m.id::TEXT)
    ELSE v_m.participant_two_id::TEXT END;

  -- A match that never delivered any usable answers must not count as a
  -- competitive 0-0 draw or change either player's rating.
  IF NOT p_forfeit AND v_p1_count = 0
     AND (v_m.is_virtual_opponent OR v_p2_count = 0)
     AND v_now >= v_m.ends_at THEN
    UPDATE public.league_matches
    SET status = 'abandoned',
        lifecycle_state = 'match_completed',
        finalization_lock = true,
        ended_reason = 'timer_expired',
        ended_at = v_m.ends_at,
        finalized_at = v_now
    WHERE id = p_match_id;
    RETURN jsonb_build_object('status','abandoned','match_id',p_match_id,'reason','no_verified_answers');
  END IF;

  -- Score a real server bot only when it has completed its 15-answer schedule
  -- or the timer expires. Unlike a placeholder draw, only the human rating
  -- changes; a bot has no personal League rating history.
  IF v_m.is_virtual_opponent THEN
    IF NOT p_forfeit AND v_now < v_m.ends_at
       AND (v_p1_count < jsonb_array_length(v_m.question_ids)
            OR v_p2_count < jsonb_array_length(v_m.question_ids)) THEN
      RETURN jsonb_build_object('status','in_progress','match_id',p_match_id);
    END IF;
    v_reason := CASE WHEN p_forfeit THEN 'forfeit'
                     WHEN v_now >= v_m.ends_at THEN 'timer_expired'
                     ELSE 'all_answered' END;
    v_winner := CASE
      WHEN p_forfeit THEN COALESCE(v_m.virtual_opponent_id,'virtual_'||v_m.id::TEXT)
      WHEN v_p1_score > v_p2_score THEN v_m.participant_one_id::TEXT
      WHEN v_p2_score > v_p1_score THEN COALESCE(v_m.virtual_opponent_id,'virtual_'||v_m.id::TEXT)
      ELSE NULL END;
    v_out1 := CASE WHEN v_winner IS NULL THEN 'draw'
                   WHEN v_winner=v_m.participant_one_id::TEXT THEN 'win'
                   ELSE 'loss' END;
    SELECT * INTO v_p1 FROM public.league_profiles
      WHERE user_id=v_m.participant_one_id FOR UPDATE;
    IF v_p1.user_id IS NULL THEN
      RAISE EXCEPTION 'Player League profile missing';
    END IF;
    SELECT rating INTO v_p2_score_placeholder
    FROM public.virtual_opponents WHERE id=v_m.virtual_opponent_id;
    v_p2_score_placeholder := COALESCE(v_p2_score_placeholder,400);
    v_actual1 := CASE v_out1 WHEN 'win' THEN 1 WHEN 'draw' THEN 0.5 ELSE 0 END;
    v_delta1 := ROUND((32*(v_actual1-
      1.0/(1.0+POWER(10::NUMERIC,
        (v_p2_score_placeholder-v_p1.rating)::NUMERIC/400))))::NUMERIC)::INTEGER;
    IF v_out1='win' THEN v_delta1:=GREATEST(v_delta1,8);
    ELSIF v_out1='loss' THEN v_delta1:=LEAST(v_delta1,-8); END IF;
    v_after1:=GREATEST(0,v_p1.rating+v_delta1);
    UPDATE public.league_matches
      SET status='completed',lifecycle_state='result_displayed',
          finalization_lock=true,ended_reason=v_reason,ended_at=v_now,
          finalized_at=v_now,winner_id=v_winner,
          final_scores=jsonb_build_object(
            'participant_one_score',v_p1_score,'participant_two_score',v_p2_score),
          rating_changes=jsonb_build_object(
            'playerOneRatingBefore',v_p1.rating,
            'playerOneRatingAfter',v_after1,
            'playerTwoRatingBefore',v_p2_score_placeholder,
            'playerTwoRatingAfter',v_p2_score_placeholder,
            'playerOneTierBefore',v_p1.tier,
            'playerTwoTierBefore',public.calculate_league_tier(v_p2_score_placeholder))
    WHERE id=p_match_id;
    INSERT INTO public.league_rating_history(
      user_id,match_id,previous_rating,new_rating,change_amount,
      previous_tier,new_tier,outcome,opponent_student_id,opponent_rating
    ) VALUES(
      v_p1.user_id,p_match_id,v_p1.rating,v_after1,v_after1-v_p1.rating,
      v_p1.tier,public.calculate_league_tier(v_after1),v_out1,
      v_m.participant_two_student_id,v_p2_score_placeholder
    ) ON CONFLICT(user_id,match_id) DO NOTHING;
    UPDATE public.league_profiles
      SET rating=v_after1,tier=public.calculate_league_tier(v_after1),
          wins=wins+CASE WHEN v_out1='win' THEN 1 ELSE 0 END,
          losses=losses+CASE WHEN v_out1='loss' THEN 1 ELSE 0 END,
          draws=draws+CASE WHEN v_out1='draw' THEN 1 ELSE 0 END,
          updated_at=v_now
    WHERE user_id=v_p1.user_id;
    RETURN jsonb_build_object('status','completed','match_id',p_match_id,
      'winner_id',v_winner,'player_one_score',v_p1_score,'player_two_score',v_p2_score);
  END IF;

  IF NOT p_forfeit AND v_now < v_m.ends_at
     AND (v_p1_count < jsonb_array_length(v_m.question_ids)
          OR v_p2_count < jsonb_array_length(v_m.question_ids)) THEN
    RETURN jsonb_build_object('status','in_progress','match_id',p_match_id);
  END IF;

  v_reason := CASE WHEN p_forfeit THEN 'forfeit'
                   WHEN v_now >= v_m.ends_at THEN 'timer_expired'
                   ELSE 'all_answered' END;
  IF p_forfeit THEN
    v_winner := CASE WHEN v_uid = v_m.participant_one_id
                     THEN v_m.participant_two_id::TEXT
                     ELSE v_m.participant_one_id::TEXT END;
  ELSIF v_p1_score > v_p2_score THEN v_winner := v_m.participant_one_id::TEXT;
  ELSIF v_p2_score > v_p1_score THEN v_winner := v_m.participant_two_id::TEXT;
  END IF;
  v_out1 := CASE WHEN v_winner IS NULL THEN 'draw'
                 WHEN v_winner = v_m.participant_one_id::TEXT THEN 'win'
                 ELSE 'loss' END;
  v_out2 := CASE WHEN v_out1 = 'win' THEN 'loss'
                 WHEN v_out1 = 'loss' THEN 'win' ELSE 'draw' END;

  SELECT * INTO v_p1 FROM public.league_profiles WHERE user_id = v_m.participant_one_id FOR UPDATE;
  SELECT * INTO v_p2 FROM public.league_profiles WHERE user_id = v_m.participant_two_id FOR UPDATE;
  IF v_p1.user_id IS NULL OR v_p2.user_id IS NULL THEN
    RAISE EXCEPTION 'Both players must have League profiles';
  END IF;
  v_actual1 := CASE v_out1 WHEN 'win' THEN 1 WHEN 'draw' THEN 0.5 ELSE 0 END;
  v_actual2 := CASE v_out2 WHEN 'win' THEN 1 WHEN 'draw' THEN 0.5 ELSE 0 END;
  v_delta1 := ROUND((32 * (v_actual1 - 1.0 / (1.0 + POWER(10::NUMERIC, (v_p2.rating - v_p1.rating)::NUMERIC / 400))))::NUMERIC)::INTEGER;
  v_delta2 := ROUND((32 * (v_actual2 - 1.0 / (1.0 + POWER(10::NUMERIC, (v_p1.rating - v_p2.rating)::NUMERIC / 400))))::NUMERIC)::INTEGER;
  IF v_out1 = 'win' THEN v_delta1 := GREATEST(v_delta1,8);
  ELSIF v_out1 = 'loss' THEN v_delta1 := LEAST(v_delta1,-8); END IF;
  IF v_out2 = 'win' THEN v_delta2 := GREATEST(v_delta2,8);
  ELSIF v_out2 = 'loss' THEN v_delta2 := LEAST(v_delta2,-8); END IF;
  v_after1 := GREATEST(0,v_p1.rating + v_delta1);
  v_after2 := GREATEST(0,v_p2.rating + v_delta2);

  UPDATE public.league_matches SET status = 'completed',
    lifecycle_state = 'result_displayed', finalization_lock = true,
    ended_reason = v_reason, ended_at = v_now, finalized_at = v_now,
    winner_id = v_winner,
    final_scores = jsonb_build_object('participant_one_score',v_p1_score,'participant_two_score',v_p2_score),
    rating_changes = jsonb_build_object('playerOneRatingBefore',v_p1.rating,
      'playerOneRatingAfter',v_after1,'playerTwoRatingBefore',v_p2.rating,
      'playerTwoRatingAfter',v_after2,'playerOneTierBefore',v_p1.tier,
      'playerTwoTierBefore',v_p2.tier)
  WHERE id = p_match_id;

  INSERT INTO public.league_rating_history(
    user_id,match_id,previous_rating,new_rating,change_amount,previous_tier,new_tier,outcome,opponent_student_id,opponent_rating
  ) VALUES
    (v_p1.user_id,p_match_id,v_p1.rating,v_after1,v_after1-v_p1.rating,v_p1.tier,public.calculate_league_tier(v_after1),v_out1,v_p2.student_id,v_p2.rating),
    (v_p2.user_id,p_match_id,v_p2.rating,v_after2,v_after2-v_p2.rating,v_p2.tier,public.calculate_league_tier(v_after2),v_out2,v_p1.student_id,v_p1.rating)
  ON CONFLICT (user_id,match_id) DO NOTHING;

  UPDATE public.league_profiles SET rating=v_after1,tier=public.calculate_league_tier(v_after1),
    wins=wins+CASE WHEN v_out1='win' THEN 1 ELSE 0 END,
    losses=losses+CASE WHEN v_out1='loss' THEN 1 ELSE 0 END,
    draws=draws+CASE WHEN v_out1='draw' THEN 1 ELSE 0 END,
    updated_at=v_now WHERE user_id=v_p1.user_id;
  UPDATE public.league_profiles SET rating=v_after2,tier=public.calculate_league_tier(v_after2),
    wins=wins+CASE WHEN v_out2='win' THEN 1 ELSE 0 END,
    losses=losses+CASE WHEN v_out2='loss' THEN 1 ELSE 0 END,
    draws=draws+CASE WHEN v_out2='draw' THEN 1 ELSE 0 END,
    updated_at=v_now WHERE user_id=v_p2.user_id;

  RETURN jsonb_build_object('status','completed','match_id',p_match_id,
    'winner_id',v_winner,'player_one_score',v_p1_score,'player_two_score',v_p2_score);
END;
$$;


REVOKE ALL ON FUNCTION public.finish_knockout_match_server(UUID,BOOLEAN) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.finish_knockout_match_server(UUID,BOOLEAN) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.get_knockout_live_state(p_match_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_m public.league_matches%ROWTYPE;
  v_p1 JSONB;
  v_p2 JSONB;
  v_p1_rating INTEGER;
  v_p2_rating INTEGER;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_m FROM public.league_matches WHERE id=p_match_id;
  IF NOT FOUND OR (v_uid IS DISTINCT FROM v_m.participant_one_id AND v_uid IS DISTINCT FROM v_m.participant_two_id) THEN
    RAISE EXCEPTION 'Not a match participant' USING ERRCODE = '42501';
  END IF;
  IF v_m.status = 'in_progress' AND v_m.is_virtual_opponent THEN
    PERFORM public._advance_virtual_knockout_answers(p_match_id);
  END IF;
  IF v_m.status = 'in_progress' AND timezone('utc',now()) >= v_m.ends_at THEN
    PERFORM public.finish_knockout_match_server(p_match_id,false);
    SELECT * INTO v_m FROM public.league_matches WHERE id=p_match_id;
  END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',a.id,'question_id',a.question_id,'question_index',a.question_index,
    'selected_option_id',CASE WHEN v_uid = v_m.participant_one_id THEN a.selected_option_id ELSE NULL END,
    'is_correct',a.is_correct,'response_time_ms',a.response_time_ms,
    'base_points',a.base_points,'speed_bonus',a.speed_bonus,'points_awarded',a.points_awarded,
    'submitted_at',a.submitted_at) ORDER BY a.question_index),'[]'::jsonb)
    INTO v_p1 FROM public.league_match_answers a WHERE a.match_id=p_match_id AND a.participant_id=v_m.participant_one_id::TEXT;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',a.id,'question_id',a.question_id,'question_index',a.question_index,
    'selected_option_id',CASE WHEN v_uid = v_m.participant_two_id THEN a.selected_option_id ELSE NULL END,
    'is_correct',a.is_correct,'response_time_ms',a.response_time_ms,
    'base_points',a.base_points,'speed_bonus',a.speed_bonus,'points_awarded',a.points_awarded,
    'submitted_at',a.submitted_at) ORDER BY a.question_index),'[]'::jsonb)
    INTO v_p2 FROM public.league_match_answers a WHERE a.match_id=p_match_id AND a.participant_id=CASE WHEN v_m.is_virtual_opponent
      THEN COALESCE(v_m.virtual_opponent_id,'virtual_'||v_m.id::TEXT)
      ELSE v_m.participant_two_id::TEXT END;
  SELECT rating INTO v_p1_rating FROM public.league_profiles WHERE user_id=v_m.participant_one_id;
  IF v_m.is_virtual_opponent THEN
    SELECT rating INTO v_p2_rating FROM public.virtual_opponents
      WHERE id=v_m.virtual_opponent_id;
    v_p2_rating:=COALESCE(v_p2_rating,400);
  ELSE
    SELECT rating INTO v_p2_rating FROM public.league_profiles WHERE user_id=v_m.participant_two_id;
  END IF;
  RETURN jsonb_build_object('match',to_jsonb(v_m),'participant_one_answers',v_p1,
    'participant_two_answers',v_p2,'participant_one_rating',v_p1_rating,
    'participant_two_rating',v_p2_rating);
END;
$$;

REVOKE ALL ON FUNCTION public.get_knockout_live_state(UUID) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_knockout_live_state(UUID) TO authenticated,service_role;
COMMIT;
