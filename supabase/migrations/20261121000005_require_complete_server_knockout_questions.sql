-- A real 1v1 match is not playable unless every selected question has
-- its published question, both translations, and all four options.
-- Never accept browser-supplied fallback question IDs for competitive play.
BEGIN;

CREATE OR REPLACE FUNCTION public._pick_knockout_question_ids(
  p_fallback_question_ids JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_qids JSONB;
BEGIN
  SELECT COALESCE(jsonb_agg(q.id ORDER BY q.random_order), '[]'::jsonb)
  INTO v_qids
  FROM (
    SELECT lq.id, random() AS random_order
    FROM public.league_questions lq
    WHERE lq.bank_id = 'knockout_1v1'
      AND lq.status = 'published'
      AND (SELECT COUNT(*) FROM public.league_question_options o
           WHERE o.question_id = lq.id) = 4
      AND EXISTS (SELECT 1 FROM public.league_question_translations t
                  WHERE t.question_id = lq.id AND t.lang = 'en')
      AND EXISTS (SELECT 1 FROM public.league_question_translations t
                  WHERE t.question_id = lq.id AND t.lang = 'hi')
    ORDER BY random()
    LIMIT 15
  ) q;
  IF jsonb_array_length(v_qids) <> 15 THEN
    RAISE EXCEPTION 'Match unavailable: need 15 complete published server questions (got %)', jsonb_array_length(v_qids);
  END IF;
  RETURN v_qids;
END;
$$;
REVOKE ALL ON FUNCTION public._pick_knockout_question_ids(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._pick_knockout_question_ids(JSONB) TO service_role;

-- An additional safeguard: a match cannot be finished as a scored draw
-- if its question selection is incomplete.
CREATE OR REPLACE FUNCTION public.reject_unplayable_knockout_results()
RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status = 'in_progress'
     AND (jsonb_typeof(NEW.question_ids) IS DISTINCT FROM 'array'
          OR jsonb_array_length(NEW.question_ids) <> 15) THEN
    RAISE EXCEPTION 'Cannot score Knockout match without 15 server questions';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_reject_unplayable_knockout_results ON public.league_matches;
CREATE TRIGGER trg_reject_unplayable_knockout_results
BEFORE UPDATE OF status ON public.league_matches
FOR EACH ROW EXECUTE FUNCTION public.reject_unplayable_knockout_results();

COMMIT;
