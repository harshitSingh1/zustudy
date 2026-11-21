-- Fix 1v1 Knockout answer RPC failing with undefined uuid_nil().
-- Retain the existing participant access checks and answer scoring rules.
BEGIN;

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
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_qid TEXT;
  v_correct_option TEXT;
  v_is_correct BOOLEAN := false;
  v_base INTEGER := 0;
  v_bonus INTEGER := 0;
  v_elapsed_ms INTEGER := 4000;
  v_prev_submitted TIMESTAMPTZ;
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
  IF v_match.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Match is no longer accepting answers.';
  END IF;
  IF v_now < v_match.started_at THEN
    RAISE EXCEPTION 'Match countdown has not completed yet.';
  END IF;
  IF v_now > v_match.ends_at THEN
    RAISE EXCEPTION 'Match timer has expired.';
  END IF;

  v_qid := v_match.question_ids ->> p_question_index;
  IF v_qid IS NULL THEN
    RAISE EXCEPTION 'Invalid question index.';
  END IF;

  SELECT COALESCE(MAX(submitted_at), v_match.started_at)
  INTO v_prev_submitted
  FROM public.league_match_answers
  WHERE match_id = p_match_id AND participant_id = v_user_id::text;

  v_elapsed_ms := GREATEST(250, EXTRACT(EPOCH FROM (v_now - v_prev_submitted))::INTEGER * 1000);

  IF p_selected_option_id IS NOT NULL THEN
    SELECT correct_option INTO v_correct_option FROM public.league_questions WHERE id = v_qid;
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

REVOKE ALL ON FUNCTION public.submit_knockout_answer(UUID, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_knockout_answer(UUID, INTEGER, TEXT) TO authenticated;


COMMIT;
