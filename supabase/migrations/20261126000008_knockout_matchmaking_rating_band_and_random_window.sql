-- Enforce ±150 rating band for real 1v1 Knockout matchmaking and connect to a
-- calibrated opponent at a random time strictly between 15s and 20s when no
-- human player within ±150 rating is available.

CREATE OR REPLACE FUNCTION public.enqueue_knockout_matchmaking(
  p_idempotency_key TEXT DEFAULT NULL,
  p_question_ids JSONB DEFAULT '[]'::jsonb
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
  v_profile public.league_profiles%ROWTYPE;
  v_student_id TEXT;
  v_rating INTEGER := 400;
  v_tier TEXT := 'Learner';
  v_active_match public.league_matches%ROWTYPE;
  v_existing_queue public.matchmaking_queue%ROWTYPE;
  v_peer public.matchmaking_queue%ROWTYPE;
  v_new_queue public.matchmaking_queue%ROWTYPE;
  v_created_match public.league_matches%ROWTYPE;
  v_qids JSONB;
  v_idem TEXT := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to enter matchmaking';
  END IF;

  -- Serialize pairing atomically across concurrent enqueue/poll calls
  PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));

  -- Expire stale searching queue entries older than expires_at
  UPDATE public.matchmaking_queue
  SET status = 'expired'
  WHERE status = 'searching'
    AND expires_at <= v_now;

  -- Idempotency check: if caller already enqueued with this idempotency_key, return existing state
  IF v_idem IS NOT NULL THEN
    SELECT *
    INTO v_existing_queue
    FROM public.matchmaking_queue
    WHERE user_id = v_uid
      AND idempotency_key = v_idem
    ORDER BY created_at DESC
    LIMIT 1;

    IF FOUND THEN
      IF v_existing_queue.status = 'matched' AND v_existing_queue.matched_match_id IS NOT NULL THEN
        SELECT * INTO v_created_match
        FROM public.league_matches
        WHERE id = v_existing_queue.matched_match_id;

        RETURN jsonb_build_object(
          'status', 'matched',
          'match_type', CASE WHEN COALESCE(v_created_match.is_virtual_opponent, false) THEN 'bot' ELSE 'real' END,
          'queue_id', v_existing_queue.id,
          'match_id', v_existing_queue.matched_match_id,
          'created_at', v_existing_queue.created_at,
          'expires_at', v_existing_queue.expires_at,
          'elapsed_seconds', GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_existing_queue.created_at)))::INTEGER),
          'match', to_jsonb(v_created_match)
        );
      ELSIF v_existing_queue.status = 'searching' THEN
        RETURN jsonb_build_object(
          'status', 'searching',
          'match_type', NULL,
          'queue_id', v_existing_queue.id,
          'created_at', v_existing_queue.created_at,
          'expires_at', v_existing_queue.expires_at,
          'elapsed_seconds', GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_existing_queue.created_at)))::INTEGER),
          'match', NULL
        );
      END IF;
    END IF;
  END IF;

  -- Prevent simultaneous active matches for the same user
  SELECT *
  INTO v_active_match
  FROM public.league_matches
  WHERE (participant_one_id = v_uid OR participant_two_id = v_uid)
    AND status = 'in_progress'
    AND ends_at > v_now
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', CASE WHEN v_active_match.is_virtual_opponent THEN 'bot' ELSE 'real' END,
      'match_id', v_active_match.id,
      'elapsed_seconds', 0,
      'match', to_jsonb(v_active_match)
    );
  END IF;

  -- Reuse existing active searching queue row for this user (prevents duplicates)
  SELECT *
  INTO v_existing_queue
  FROM public.matchmaking_queue
  WHERE user_id = v_uid
    AND status = 'searching'
    AND expires_at > v_now
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'status', 'searching',
      'match_type', NULL,
      'queue_id', v_existing_queue.id,
      'created_at', v_existing_queue.created_at,
      'expires_at', v_existing_queue.expires_at,
      'elapsed_seconds', GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_existing_queue.created_at)))::INTEGER),
      'match', NULL
    );
  END IF;

  -- Resolve league profile using real columns (student_id, rating, tier); auto-initialize if absent
  SELECT * INTO v_profile
  FROM public.league_profiles
  WHERE user_id = v_uid;

  IF NOT FOUND THEN
    v_student_id := 'student_' || LEFT(REPLACE(v_uid::TEXT, '-', ''), 8);
    INSERT INTO public.league_profiles (user_id, student_id, rating, tier)
    VALUES (v_uid, v_student_id, 400, 'Learner')
    ON CONFLICT (user_id) DO NOTHING;

    SELECT * INTO v_profile
    FROM public.league_profiles
    WHERE user_id = v_uid;
  END IF;

  v_student_id := COALESCE(NULLIF(TRIM(v_profile.student_id), ''), 'student_' || LEFT(REPLACE(v_uid::TEXT, '-', ''), 8));
  v_rating := COALESCE(v_profile.rating, 400);
  v_tier := COALESCE(NULLIF(TRIM(v_profile.tier), ''), public.calculate_league_tier(v_rating));

  -- Insert caller's searching queue entry
  INSERT INTO public.matchmaking_queue (
    user_id,
    student_id,
    rating_snapshot,
    tier_snapshot,
    status,
    idempotency_key,
    created_at,
    expires_at
  )
  VALUES (
    v_uid,
    v_student_id,
    v_rating,
    v_tier,
    'searching',
    v_idem,
    v_now,
    v_now + interval '30 seconds'
  )
  RETURNING * INTO v_new_queue;

  -- Match a compatible waiting player strictly within ±150 rating
  SELECT mq.*
  INTO v_peer
  FROM public.matchmaking_queue mq
  WHERE mq.status = 'searching'
    AND mq.user_id <> v_uid
    AND mq.expires_at > v_now
    AND ABS(mq.rating_snapshot - v_rating) <= 150
    AND NOT EXISTS (
      SELECT 1
      FROM public.league_matches lm
      WHERE (lm.participant_one_id = mq.user_id OR lm.participant_two_id = mq.user_id)
        AND lm.status = 'in_progress'
        AND lm.ends_at > v_now
    )
  ORDER BY
    ABS(mq.rating_snapshot - v_rating) ASC,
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
      v_peer.user_id,
      v_peer.student_id,
      v_uid,
      v_student_id,
      false,
      v_qids,
      'in_progress',
      'countdown',
      v_countdown_end,
      v_countdown_end,
      v_match_end,
      'knockout_1v1'
    )
    RETURNING * INTO v_created_match;

    UPDATE public.matchmaking_queue
    SET status = 'matched',
        matched_match_id = v_created_match.id
    WHERE id IN (v_peer.id, v_new_queue.id);

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', 'real',
      'queue_id', v_new_queue.id,
      'match_id', v_created_match.id,
      'created_at', v_new_queue.created_at,
      'expires_at', v_new_queue.expires_at,
      'elapsed_seconds', 0,
      'match', to_jsonb(v_created_match)
    );
  END IF;

  -- No real peer within ±150 rating yet -> return searching state
  RETURN jsonb_build_object(
    'status', 'searching',
    'match_type', NULL,
    'queue_id', v_new_queue.id,
    'created_at', v_new_queue.created_at,
    'expires_at', v_new_queue.expires_at,
    'elapsed_seconds', 0,
    'match', NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_knockout_matchmaking(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enqueue_knockout_matchmaking(TEXT, JSONB) TO authenticated, service_role;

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
  v_bot_wait_seconds := 15.25 + ((ABS(hashtext(v_queue.id::TEXT)) % 4500)::NUMERIC / 1000.0);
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

  -- Select an active opponent within ±150 rating (prefer same tier within ±150, randomized per queue entry)
  SELECT * INTO v_bot
  FROM public.virtual_opponents
  WHERE is_active = true
  ORDER BY
    CASE
      WHEN tier = v_queue.tier_snapshot AND ABS(rating - v_queue.rating_snapshot) <= 150 THEN 0
      WHEN ABS(rating - v_queue.rating_snapshot) <= 150 THEN 1
      ELSE 2
    END ASC,
    CASE
      WHEN ABS(rating - v_queue.rating_snapshot) <= 150 THEN 0
      ELSE ABS(rating - v_queue.rating_snapshot)
    END ASC,
    md5(v_queue.id::TEXT || id) ASC
  LIMIT 1;
  v_has_bot := FOUND;
  IF NOT v_has_bot THEN
    RAISE EXCEPTION 'No active opponents available for League tier %', v_queue.tier_snapshot;
  END IF;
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
