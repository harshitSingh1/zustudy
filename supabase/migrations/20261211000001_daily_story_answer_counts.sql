-- Return totals only, after the caller has submitted this exact daily question.
CREATE INDEX IF NOT EXISTS daily_subject_stories_answer_counts_idx
  ON public.daily_subject_stories (date_key, canonical_subject_key, question_id, selected_option_id)
  WHERE answered_at IS NOT NULL AND selected_option_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.get_daily_story_answer_counts(
  p_date_key text, p_subject_key text, p_question_id text
)
RETURNS TABLE (option_id text, response_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT story.selected_option_id, count(*)
  FROM public.daily_subject_stories AS story
  WHERE story.date_key = p_date_key
    AND story.canonical_subject_key = p_subject_key
    AND story.question_id = p_question_id
    AND story.answered_at IS NOT NULL
    AND story.selected_option_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.daily_subject_stories AS mine
      WHERE mine.user_id = (SELECT auth.uid())
        AND mine.date_key = p_date_key
        AND mine.canonical_subject_key = p_subject_key
        AND mine.question_id = p_question_id
        AND mine.answered_at IS NOT NULL
        AND mine.selected_option_id IS NOT NULL
    )
  GROUP BY story.selected_option_id;
$$;

REVOKE ALL ON FUNCTION public.get_daily_story_answer_counts(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_daily_story_answer_counts(text, text, text) TO authenticated;
