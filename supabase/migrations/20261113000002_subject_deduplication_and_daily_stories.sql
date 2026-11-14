-- =============================================================================
-- ZUSTUDY — Migration: Subject Deduplication, Unique Constraints & Daily Stories
-- Timestamp: 2026-11-13
-- Purpose:
--   1. Non-destructively reconciles and merges duplicate `user_subjects` rows
--      per user across prefixed (`<uuid>:sub_*`), legacy (`sub-english`), and
--      case-insensitive names, repointing all dependent tables first.
--   2. Adds partial unique indexes on `user_subjects` for active records so
--      duplicate active subjects cannot re-accumulate on refresh or sync.
--   3. Creates `public.daily_subject_stories` with strict RLS & admin policy.
-- =============================================================================

BEGIN;

-- 1. Non-destructively deduplicate existing user_subjects rows per user
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    WITH normalized AS (
      SELECT
        user_id,
        id,
        name,
        code,
        is_archived,
        created_at,
        COALESCE(
          NULLIF(
            CASE
              WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2)
              ELSE id
            END,
            ''
          ),
          id
        ) AS stripped_id,
        lower(btrim(
          CASE
            WHEN lower(btrim(name)) IN ('english', 'english language', 'english comprehension', 'english language & comprehension')
              OR lower(coalesce(code, '')) IN ('english', 'sub_english', 'sub-english')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_english', 'sub-english')
              THEN 'english'
            WHEN lower(btrim(name)) IN ('speed maths', 'speed_maths')
              OR lower(coalesce(code, '')) IN ('speed_maths', 'sub_speed_maths', 'sub-speed-maths', 'sub_speed')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_speed_maths', 'sub-speed-maths', 'sub_speed')
              THEN 'speed_maths'
            WHEN lower(btrim(name)) IN ('computer knowledge', 'computer awareness', 'computer')
              OR lower(coalesce(code, '')) IN ('computer_knowledge', 'sub_computer_knowledge', 'sub-computer-knowledge', 'sub_computer')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_computer_knowledge', 'sub-computer-knowledge', 'sub_computer')
              THEN 'computer_knowledge'
            WHEN lower(btrim(name)) IN ('quantitative aptitude', 'quant', 'mathematics & quantitative aptitude')
              OR lower(coalesce(code, '')) IN ('quantitative_aptitude', 'sub_quant', 'sub-quant')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_quant', 'sub-quant')
              THEN 'quantitative_aptitude'
            WHEN lower(btrim(name)) IN ('verbal reasoning', 'logical reasoning', 'reasoning', 'reasoning ability', 'general intelligence and reasoning', 'logical & analytical reasoning')
              OR lower(coalesce(code, '')) IN ('verbal_reasoning', 'sub_verbal_reasoning', 'sub_reasoning')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_verbal_reasoning', 'sub_reasoning', 'sub-reasoning')
              THEN 'verbal_reasoning'
            WHEN lower(btrim(name)) IN ('general awareness', 'general knowledge', 'general awareness & gk', 'general awareness / banking awareness')
              OR lower(coalesce(code, '')) IN ('general_awareness', 'gk', 'sub_general_awareness', 'sub_ga')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_general_awareness', 'sub_ga', 'sub-ga')
              THEN 'general_awareness'
            WHEN lower(btrim(name)) = 'professional knowledge'
              OR lower(coalesce(code, '')) IN ('professional_knowledge', 'sub_professional_knowledge', 'sub_pk')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_professional_knowledge', 'sub_pk', 'sub-pk')
              THEN 'professional_knowledge'
            ELSE lower(btrim(name))
          END
        )) AS canonical_group
      FROM public.user_subjects
    ),
    ranked AS (
      SELECT
        *,
        first_value(id) OVER (
          PARTITION BY user_id, canonical_group
          ORDER BY
            (id = stripped_id AND id NOT LIKE '%:%') DESC,
            (is_archived = false) DESC,
            (id IN ('sub_quant', 'sub_verbal_reasoning', 'sub_speed_maths', 'sub_general_awareness', 'sub_computer_knowledge', 'sub_professional_knowledge', 'sub_english')) DESC,
            created_at ASC,
            id ASC
        ) AS winning_id
      FROM normalized
    )
    SELECT user_id, id AS old_id, winning_id
    FROM ranked
    WHERE id <> winning_id
  LOOP
    -- Repoint dependent tables safely before removing duplicate subject row
    UPDATE public.user_subject_topics ust
      SET subject_id = rec.winning_id
      WHERE ust.user_id = rec.user_id
        AND ust.subject_id = rec.old_id
        AND NOT EXISTS (
          SELECT 1 FROM public.user_subject_topics existing
          WHERE existing.user_id = rec.user_id
            AND existing.subject_id = rec.winning_id
            AND lower(btrim(existing.name)) = lower(btrim(ust.name))
        );

    UPDATE public.timetable_blocks
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.study_sessions
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.study_goals
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.quiz_attempts
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.mistake_notebook_entries
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.saved_questions
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    DELETE FROM public.user_subjects
      WHERE user_id = rec.user_id AND id = rec.old_id;
  END LOOP;
END $$;

-- 2. Partial unique indexes preventing future active subject duplicates
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_subjects_unique_active_name
  ON public.user_subjects (user_id, lower(btrim(name)))
  WHERE is_archived = false;

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_subjects_unique_active_code
  ON public.user_subjects (user_id, lower(btrim(code)))
  WHERE is_archived = false AND code IS NOT NULL AND btrim(code) <> '';

-- 3. Daily Subject Stories ("Question of the Day") persistence table
CREATE TABLE IF NOT EXISTS public.daily_subject_stories (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  canonical_subject_key TEXT NOT NULL,
  question_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  topic_code TEXT NOT NULL,
  selected_option_id TEXT,
  correct_option_id TEXT,
  is_correct BOOLEAN,
  xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  answered_at TIMESTAMPTZ,
  quiz_attempt_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, date_key, canonical_subject_key)
);

CREATE INDEX IF NOT EXISTS idx_daily_subject_stories_user_date
  ON public.daily_subject_stories(user_id, date_key DESC);

ALTER TABLE public.daily_subject_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS daily_subject_stories_manage_own ON public.daily_subject_stories;
CREATE POLICY daily_subject_stories_manage_own
  ON public.daily_subject_stories
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

COMMIT;
