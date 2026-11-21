-- Restore participant-authorized server question delivery on Supabase PostgreSQL.
-- uuid_nil() is not a built-in and fails at execution time.
-- IS DISTINCT FROM is NULL-safe for bot opponents.
BEGIN;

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
  IF v_match.status = 'in_progress' AND timezone('utc', now()) < COALESCE(v_match.countdown_ends_at, v_match.started_at) THEN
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

REVOKE ALL ON FUNCTION public.get_knockout_match_questions_safe(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_knockout_match_questions_safe(UUID) TO authenticated;

COMMIT;
