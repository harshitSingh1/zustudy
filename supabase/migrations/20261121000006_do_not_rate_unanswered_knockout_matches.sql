-- Do not award empty 0-0 server matches as Elo draws.
BEGIN;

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
  SELECT COALESCE(SUM(points_awarded),0)::INTEGER, COUNT(*)::INTEGER
  INTO v_p1_score, v_p1_count FROM public.league_match_answers
  WHERE match_id = p_match_id AND participant_id = v_m.participant_one_id::TEXT;
  SELECT COALESCE(SUM(points_awarded),0)::INTEGER, COUNT(*)::INTEGER
  INTO v_p2_score, v_p2_count FROM public.league_match_answers
  WHERE match_id = p_match_id AND participant_id = v_m.participant_two_id::TEXT;

  -- A match that never delivered any usable answers must not count as a
  -- competitive 0-0 draw or change either player's rating.
  IF NOT p_forfeit AND v_p1_count = 0 AND v_p2_count = 0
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

  -- No invented bot score or Elo. Bot scoring must be separately made server-authoritative.
  IF v_m.is_virtual_opponent THEN
    IF p_forfeit OR v_now >= v_m.ends_at THEN
      UPDATE public.league_matches SET status = 'abandoned',
        lifecycle_state = 'match_completed', finalization_lock = true,
        ended_reason = CASE WHEN p_forfeit THEN 'forfeit' ELSE 'timer_expired' END,
        ended_at = v_now, finalized_at = v_now
      WHERE id = p_match_id;
      RETURN jsonb_build_object('status','abandoned','match_id',p_match_id);
    END IF;
    RETURN jsonb_build_object('status','in_progress','match_id',p_match_id);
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

COMMIT;
