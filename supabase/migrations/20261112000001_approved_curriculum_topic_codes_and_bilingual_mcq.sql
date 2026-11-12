-- =============================================================================
-- ZUSTUDY Migration: Approved Curriculum, Permanent Topic Codes & Bilingual MCQ
-- File: 20261112000001_approved_curriculum_topic_codes_and_bilingual_mcq.sql
-- =============================================================================

BEGIN;

-- 1. Extend taxonomy_subjects with subject_code
ALTER TABLE IF EXISTS public.taxonomy_subjects
  ADD COLUMN IF NOT EXISTS subject_code TEXT;

-- 2. Extend taxonomy_topics with permanent unique topic_code, Hindi chapter name, and exam streams
ALTER TABLE IF EXISTS public.taxonomy_topics
  ADD COLUMN IF NOT EXISTS topic_code TEXT,
  ADD COLUMN IF NOT EXISTS chapter_name_hi TEXT,
  ADD COLUMN IF NOT EXISTS applicable_exam_streams TEXT[] DEFAULT '{}'::TEXT[];

CREATE UNIQUE INDEX IF NOT EXISTS idx_taxonomy_topics_topic_code_unique
  ON public.taxonomy_topics (topic_code)
  WHERE topic_code IS NOT NULL;

-- 3. Immutability trigger: prevent changing topic_code once assigned
CREATE OR REPLACE FUNCTION public.prevent_topic_code_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.topic_code IS NOT NULL
     AND NEW.topic_code IS DISTINCT FROM OLD.topic_code THEN
    RAISE EXCEPTION 'Permanent topic_code "%" cannot be modified once created.', OLD.topic_code;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_topic_code_mutation ON public.taxonomy_topics;
CREATE TRIGGER trg_prevent_topic_code_mutation
  BEFORE UPDATE ON public.taxonomy_topics
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_topic_code_mutation();

-- 4. Extend questions table for bilingual 4-option MCQs & image-review flagging
ALTER TABLE IF EXISTS public.questions
  ADD COLUMN IF NOT EXISTS topic_code TEXT,
  ADD COLUMN IF NOT EXISTS statement_hi TEXT,
  ADD COLUMN IF NOT EXISTS explanation_hi TEXT,
  ADD COLUMN IF NOT EXISTS solution_steps_hi TEXT,
  ADD COLUMN IF NOT EXISTS exam_codes TEXT[] DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS needs_admin_image_review BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_questions_topic_code
  ON public.questions (topic_code);

-- 5. Flag any existing image-dependent reasoning questions for admin review
--    without deleting historical student attempts
UPDATE public.questions
SET needs_admin_image_review = TRUE,
    status = CASE WHEN status = 'published' THEN 'pending_review' ELSE status END
WHERE media_url IS NOT NULL
   OR statement ~* '(mirror image|water image|paper folding|paper cutting|embedded figure|figure series|figure counting|refer to the figure)';

COMMIT;
