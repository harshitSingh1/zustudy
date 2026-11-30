-- Generate a new fictional practice opponent at the point of assignment.
-- Existing rows and match history remain intact; generated rows are immutable
-- identity/skill snapshots required by the existing match foreign key.
BEGIN;
CREATE OR REPLACE FUNCTION public._generate_knockout_opponent(p_rating integer)
RETURNS public.virtual_opponents
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog
AS $$
DECLARE
  v_first text[] := ARRAY['Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Ayaan','Krishna','Ishaan','Shaurya','Atharv','Dhruv','Kabir','Ritvik','Aarush','Kian','Darsh','Veer','Harshit','Rohan','Kartik','Pranav','Yash','Rudra','Ananya','Diya','Saanvi','Aadhya','Kiara','Pari','Myra','Riya','Ira','Ahana','Navya','Avni','Prisha','Kavya','Shreya','Neha','Pooja','Sneha','Tanvi','Meera','Nikhil','Siddharth','Abhishek','Gaurav','Mayank'];
  v_last text[] := ARRAY['Sharma','Verma','Gupta','Mehta','Singh','Patel','Kumar','Joshi','Mishra','Pandey','Tiwari','Chauhan','Yadav','Rathore','Nair','Reddy','Iyer','Menon','Kulkarni','Deshmukh','Chatterjee','Banerjee','Mukherjee','Das','Bose','Kapoor','Malhotra','Khanna','Bhatia','Chopra','Arora','Sethi','Saxena','Srivastava','Agarwal','Bansal','Garg','Mittal','Jain','Choudhary','Thakur','Rajput','Bhardwaj','Dwivedi','Tripathi','Pathak','Shukla','Upadhyay','Goswami','Rawat'];
  v_rating integer;
  v_tier text;
  v_skill jsonb;
  v_name text;
  v_student text;
  v_suffix integer;
  v_f text;
  v_l text;
  v_row public.virtual_opponents%ROWTYPE;
BEGIN
  IF p_rating IS NULL OR p_rating < 0 THEN RAISE EXCEPTION 'Invalid player rating'; END IF;
  v_rating := GREATEST(0,p_rating-150) + floor(random() * (LEAST(2147483647::bigint,p_rating::bigint+150)-GREATEST(0,p_rating-150)+1))::integer;
  v_tier := public.calculate_league_tier(v_rating);
  -- Admin calibration edits already update these legacy tier templates.
  SELECT skill_profile INTO v_skill FROM public.virtual_opponents
    WHERE tier=v_tier AND id LIKE 'vopp_%' AND is_active
    ORDER BY id LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'No active calibration for tier %',v_tier; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('zustudy_league_student_ids_v1'));
  FOR attempt IN 1..100 LOOP
    v_f := v_first[1+floor(random()*50)::integer];
    v_l := v_last[1+floor(random()*50)::integer];
    v_suffix := 1000+floor(random()*9000)::integer;
    v_student := lower(v_f||v_l||v_suffix::text);
    v_name := v_f||' '||v_l||' '||v_suffix::text;
    IF NOT EXISTS (SELECT 1 FROM public.league_profiles WHERE lower(student_id)=v_student)
       AND NOT EXISTS (SELECT 1 FROM public.virtual_opponents WHERE lower(student_id)=v_student) THEN
      INSERT INTO public.virtual_opponents(id,student_id,display_identity,rating,tier,skill_profile,is_active)
      VALUES('generated_'||gen_random_uuid()::text,v_student,v_name,v_rating,v_tier,v_skill,false)
      RETURNING * INTO v_row;
      RETURN v_row;
    END IF;
  END LOOP;
  RAISE EXCEPTION 'Unable to allocate a unique practice opponent identity';
END;
$$;
REVOKE ALL ON FUNCTION public._generate_knockout_opponent(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._generate_knockout_opponent(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.poll_knockout_matchmaking(
  p_queue_id UUID,
  p_question_ids JSONB DEFAULT '[]'::jsonb,
  p_fallback_bot_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_countdown_end TIMESTAMPTZ := v_now + interval '3 seconds';
  v_match_end TIMESTAMPTZ := v_countdown_end + interval '2 minutes';
  v_queue public.matchmaking_queue%ROWTYPE;
  v_peer public.matchmaking_queue%ROWTYPE;
  v_match public.league_matches%ROWTYPE;
  v_bot public.virtual_opponents%ROWTYPE;
  v_has_bot BOOLEAN := false;
  v_elapsed NUMERIC := 0;
  v_bot_wait_seconds NUMERIC := 15.25;
  v_qids JSONB;
  v_bot_student_id TEXT := 'vo_calibrated';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));

  SELECT *
  INTO v_queue
  FROM public.matchmaking_queue
  WHERE id = p_queue_id
    AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'status', 'expired',
      'match_type', NULL,
      'queue_id', p_queue_id,
      'elapsed_seconds', 0,
      'real_only_window', false,
      'match', NULL
    );
  END IF;

  v_elapsed := GREATEST(0, EXTRACT(EPOCH FROM (v_now - v_queue.created_at)));

  -- Already matched (e.g., paired by a second real player)
  IF v_queue.status = 'matched' AND v_queue.matched_match_id IS NOT NULL THEN
    SELECT * INTO v_match
    FROM public.league_matches
    WHERE id = v_queue.matched_match_id;

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', CASE WHEN COALESCE(v_match.is_virtual_opponent, false) THEN 'bot' ELSE 'real' END,
      'queue_id', v_queue.id,
      'match_id', v_queue.matched_match_id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', (v_elapsed < 15),
      'match', to_jsonb(v_match)
    );
  END IF;

  IF v_queue.status IN ('cancelled', 'expired') THEN
    RETURN jsonb_build_object(
      'status', v_queue.status,
      'match_type', NULL,
      'queue_id', v_queue.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', false,
      'match', NULL
    );
  END IF;

  IF v_queue.expires_at <= v_now THEN
    UPDATE public.matchmaking_queue SET status='expired' WHERE id=v_queue.id;
    RETURN jsonb_build_object('status','expired','queue_id',v_queue.id,'match',NULL);
  END IF;

  -- Check for a real waiting opponent within ±150 rating first
  SELECT mq.*
  INTO v_peer
  FROM public.matchmaking_queue mq
  WHERE mq.status = 'searching'
    AND mq.id <> v_queue.id
    AND mq.user_id <> v_uid
    AND mq.expires_at > v_now
    AND ABS(mq.rating_snapshot - v_queue.rating_snapshot) <= 150
    AND NOT EXISTS (
      SELECT 1
      FROM public.league_matches lm
      WHERE (lm.participant_one_id = mq.user_id OR lm.participant_two_id = mq.user_id)
        AND lm.status = 'in_progress'
        AND lm.ends_at > v_now
    )
  ORDER BY
    ABS(mq.rating_snapshot - v_queue.rating_snapshot) ASC,
    mq.created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    v_qids := public._pick_knockout_question_ids(p_question_ids);

    INSERT INTO public.league_matches (
      participant_one_id,
      participant_one_student_id,
      participant_two_id,
      participant_two_student_id,
      is_virtual_opponent,
      question_ids,
      status,
      lifecycle_state,
      countdown_ends_at,
      started_at,
      ends_at,
      bank_id
    )
    VALUES (
      v_queue.user_id,
      v_queue.student_id,
      v_peer.user_id,
      v_peer.student_id,
      false,
      v_qids,
      'in_progress',
      'countdown',
      v_countdown_end,
      v_countdown_end,
      v_match_end,
      'knockout_1v1'
    )
    RETURNING * INTO v_match;

    UPDATE public.matchmaking_queue
    SET status = 'matched',
        matched_match_id = v_match.id
    WHERE id IN (v_queue.id, v_peer.id);

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', 'real',
      'queue_id', v_queue.id,
      'match_id', v_match.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', (v_elapsed < 15),
      'match', to_jsonb(v_match)
    );
  END IF;

  -- Connect with a calibrated opponent at a random time strictly after 15s and before 20s (15.25s–19.75s)
  v_bot_wait_seconds := 15.25 + ((ABS(hashtext(v_queue.id::TEXT)::bigint) % 4500)::NUMERIC / 1000.0);
  IF v_elapsed < v_bot_wait_seconds THEN
    RETURN jsonb_build_object(
      'status', 'searching',
      'match_type', NULL,
      'queue_id', v_queue.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', (v_elapsed < 15),
      'match', NULL
    );
  END IF;

  -- One immutable identity snapshot per match, not a reusable opponent pool.
  v_bot := public._generate_knockout_opponent(v_queue.rating_snapshot);
  v_has_bot := true;
  v_bot_student_id := v_bot.student_id;

  v_qids := public._pick_knockout_question_ids(p_question_ids);

  INSERT INTO public.league_matches (
    participant_one_id,
    participant_one_student_id,
    participant_two_id,
    virtual_opponent_id,
    participant_two_student_id,
    is_virtual_opponent,
    question_ids,
    status,
    lifecycle_state,
    countdown_ends_at,
    started_at,
    ends_at,
    bank_id
  )
  VALUES (
    v_queue.user_id,
    v_queue.student_id,
    NULL,
    v_bot.id,
    v_bot_student_id,
    true,
    v_qids,
    'in_progress',
    'countdown',
    v_countdown_end,
    v_countdown_end,
    v_match_end,
    'knockout_1v1'
  )
  RETURNING * INTO v_match;

  UPDATE public.matchmaking_queue
  SET status = 'matched',
      matched_match_id = v_match.id
  WHERE id = v_queue.id;

  RETURN jsonb_build_object(
    'status', 'matched',
    'match_type', 'bot',
    'queue_id', v_queue.id,
    'match_id', v_match.id,
    'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
    'real_only_window', false,
    'bot_profile', CASE WHEN v_has_bot THEN to_jsonb(v_bot) ELSE NULL END,
    'match', to_jsonb(v_match)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.poll_knockout_matchmaking(UUID, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.poll_knockout_matchmaking(UUID, JSONB, TEXT) TO authenticated, service_role;

COMMIT;
