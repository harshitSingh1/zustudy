BEGIN;
ALTER TABLE public.league_matches ADD COLUMN IF NOT EXISTS is_friendly boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS public.knockout_friend_invites(
 code text PRIMARY KEY CHECK(code ~ '^[A-F0-9]{10}$'),
 host_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 guest_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 match_id uuid REFERENCES public.league_matches(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '10 minutes',
 cancelled boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS knockout_friend_invites_host_idx ON public.knockout_friend_invites(host_id,created_at DESC);
ALTER TABLE public.knockout_friend_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.knockout_friend_invites FROM PUBLIC,anon,authenticated;
-- All invite operations are scoped to authenticated participants.
CREATE OR REPLACE FUNCTION public.create_knockout_friend_invite()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE u uuid:=auth.uid(); i public.knockout_friend_invites%ROWTYPE; c text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sign in to invite a friend'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));
 IF NOT EXISTS(SELECT 1 FROM public.league_profiles WHERE user_id=u) THEN RAISE EXCEPTION 'League profile required'; END IF;
 IF EXISTS(SELECT 1 FROM public.league_matches WHERE (participant_one_id=u OR participant_two_id=u) AND status='in_progress' AND ends_at>now()) OR EXISTS(SELECT 1 FROM public.matchmaking_queue WHERE user_id=u AND status='searching' AND expires_at>now()) THEN RAISE EXCEPTION 'Finish or cancel your current match first'; END IF;
 SELECT * INTO i FROM public.knockout_friend_invites WHERE host_id=u AND guest_id IS NULL AND NOT cancelled AND expires_at>now() ORDER BY created_at DESC LIMIT 1;
 IF NOT FOUND THEN
   c:=upper(left(replace(gen_random_uuid()::text,'-',''),10));
   INSERT INTO public.knockout_friend_invites(code,host_id) VALUES(c,u) RETURNING * INTO i;
 END IF;
 RETURN jsonb_build_object('code',i.code,'expires_at',i.expires_at,'status','waiting');
END; $$;
CREATE OR REPLACE FUNCTION public.join_knockout_friend_invite(p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE u uuid:=auth.uid(); i public.knockout_friend_invites%ROWTYPE; h public.league_profiles%ROWTYPE; g public.league_profiles%ROWTYPE; m public.league_matches%ROWTYPE; q jsonb; n timestamptz:=clock_timestamp();
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sign in to join'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));
 SELECT * INTO i FROM public.knockout_friend_invites WHERE code=upper(trim(p_code)) FOR UPDATE;
 IF NOT FOUND OR i.cancelled OR i.expires_at<=n THEN RAISE EXCEPTION 'Invite code is invalid or expired'; END IF;
 IF i.host_id=u THEN RAISE EXCEPTION 'Share this code with another student'; END IF;
 IF i.guest_id IS NOT NULL THEN
   IF i.guest_id=u AND i.match_id IS NOT NULL THEN RETURN jsonb_build_object('status','matched','match_id',i.match_id); END IF;
   RAISE EXCEPTION 'Invite has already been used';
 END IF;
 IF EXISTS(SELECT 1 FROM public.league_matches WHERE (participant_one_id IN (u,i.host_id) OR participant_two_id IN (u,i.host_id)) AND status='in_progress' AND ends_at>n) OR EXISTS(SELECT 1 FROM public.matchmaking_queue WHERE user_id IN (u,i.host_id) AND status='searching' AND expires_at>n) THEN RAISE EXCEPTION 'One player is already in matchmaking or a match'; END IF;
 SELECT * INTO h FROM public.league_profiles WHERE user_id=i.host_id;
 SELECT * INTO g FROM public.league_profiles WHERE user_id=u;
 IF h.user_id IS NULL OR g.user_id IS NULL THEN RAISE EXCEPTION 'Both students need League profiles'; END IF;
 IF COALESCE((SELECT enabled FROM public.knockout_v2_config WHERE singleton),false) THEN q:='[]'::jsonb;
 ELSE q:=public._pick_knockout_question_ids('[]'::jsonb); END IF;
 INSERT INTO public.league_matches(participant_one_id,participant_one_student_id,participant_two_id,participant_two_student_id,is_virtual_opponent,is_friendly,question_ids,status,lifecycle_state,countdown_ends_at,started_at,ends_at,bank_id)
 VALUES(h.user_id,h.student_id,g.user_id,g.student_id,false,true,q,'in_progress','countdown',n+interval '3 seconds',n+interval '3 seconds',n+interval '123 seconds','knockout_1v1') RETURNING * INTO m;
 IF jsonb_array_length(m.question_ids)<>15 THEN RAISE EXCEPTION 'Friend match question set unavailable'; END IF;
 UPDATE public.knockout_friend_invites SET guest_id=u,match_id=m.id WHERE code=i.code;
 UPDATE public.knockout_friend_invites SET cancelled=true WHERE guest_id IS NULL AND host_id IN (u,i.host_id) AND code<>i.code;
 RETURN jsonb_build_object('status','matched','match_id',m.id);
END; $$;
CREATE OR REPLACE FUNCTION public.get_knockout_friend_invite(p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE i public.knockout_friend_invites%ROWTYPE;
BEGIN
 SELECT * INTO i FROM public.knockout_friend_invites WHERE code=upper(trim(p_code)) AND (host_id=auth.uid() OR guest_id=auth.uid());
 IF NOT FOUND THEN RAISE EXCEPTION 'Invite not found'; END IF;
 RETURN jsonb_build_object('code',i.code,'expires_at',i.expires_at,'match_id',i.match_id,'status',CASE WHEN i.match_id IS NOT NULL THEN 'matched' WHEN i.cancelled OR i.expires_at<=now() THEN 'expired' ELSE 'waiting' END);
END; $$;
CREATE OR REPLACE FUNCTION public.cancel_knockout_friend_invite(p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE i public.knockout_friend_invites%ROWTYPE;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));
 SELECT * INTO i FROM public.knockout_friend_invites WHERE code=upper(trim(p_code)) AND host_id=auth.uid() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invite not found'; END IF;
 IF i.match_id IS NOT NULL THEN RETURN jsonb_build_object('status','matched','match_id',i.match_id); END IF;
 UPDATE public.knockout_friend_invites SET cancelled=true WHERE code=i.code;
 RETURN jsonb_build_object('status','expired');
END; $$;
REVOKE ALL ON FUNCTION public.create_knockout_friend_invite(),public.join_knockout_friend_invite(text),public.get_knockout_friend_invite(text),public.cancel_knockout_friend_invite(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_knockout_friend_invite(),public.join_knockout_friend_invite(text),public.get_knockout_friend_invite(text),public.cancel_knockout_friend_invite(text) TO authenticated;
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
  IF v_m.is_friendly THEN
    UPDATE public.league_matches SET status='completed',lifecycle_state='result_displayed',
      finalization_lock=true,ended_reason=v_reason,ended_at=v_now,finalized_at=v_now,winner_id=v_winner,
      final_scores=jsonb_build_object('participant_one_score',v_p1_score,'participant_two_score',v_p2_score),
      rating_changes=jsonb_build_object('playerOneRatingBefore',v_p1.rating,'playerOneRatingAfter',v_p1.rating,
        'playerTwoRatingBefore',v_p2.rating,'playerTwoRatingAfter',v_p2.rating,
        'playerOneTierBefore',v_p1.tier,'playerTwoTierBefore',v_p2.tier)
    WHERE id=p_match_id;
    RETURN jsonb_build_object('status','completed','match_id',p_match_id,'winner_id',v_winner,
      'player_one_score',v_p1_score,'player_two_score',v_p2_score,'is_friendly',true);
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


-- Protect rating history even if another writer accidentally attempts to rate a friendly match.
CREATE OR REPLACE FUNCTION public.reject_friendly_knockout_rating()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM public.league_matches WHERE id=NEW.match_id AND is_friendly) THEN RAISE EXCEPTION 'Friendly matches cannot be rated'; END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_reject_friendly_knockout_rating ON public.league_rating_history;
CREATE TRIGGER trg_reject_friendly_knockout_rating BEFORE INSERT OR UPDATE ON public.league_rating_history FOR EACH ROW EXECUTE FUNCTION public.reject_friendly_knockout_rating();
NOTIFY pgrst,'reload schema';
COMMIT;
