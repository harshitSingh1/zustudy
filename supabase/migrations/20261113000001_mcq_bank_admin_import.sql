-- Small extension of the existing question tables. Student ownership policies are unchanged.
BEGIN;

ALTER TABLE public.taxonomy_topics ADD COLUMN IF NOT EXISTS topic_code TEXT;
UPDATE public.taxonomy_topics
SET topic_code = COALESCE(NULLIF(payload->>'topicCode', ''), code)
WHERE topic_code IS NULL
  AND COALESCE(NULLIF(payload->>'topicCode', ''), code) ~ '^[A-Z]{2}-[A-Z]{2,4}-[0-9]{3}(-S[0-9]{2})?$';
CREATE UNIQUE INDEX IF NOT EXISTS idx_taxonomy_topics_topic_code_unique
  ON public.taxonomy_topics(topic_code) WHERE topic_code IS NOT NULL;

CREATE OR REPLACE FUNCTION public.prevent_topic_code_mutation()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public, pg_catalog AS $$
BEGIN
  IF OLD.topic_code IS NOT NULL AND NEW.topic_code IS DISTINCT FROM OLD.topic_code THEN
    RAISE EXCEPTION 'Permanent topic_code "%" cannot be modified.', OLD.topic_code;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_prevent_topic_code_mutation ON public.taxonomy_topics;
CREATE TRIGGER trg_prevent_topic_code_mutation BEFORE UPDATE ON public.taxonomy_topics
  FOR EACH ROW EXECUTE FUNCTION public.prevent_topic_code_mutation();

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS topic_code TEXT;
CREATE INDEX IF NOT EXISTS idx_questions_topic_code ON public.questions(topic_code);
-- Accept the application's workflow alongside historical database in_review rows.
ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_status_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_status_check
  CHECK (status IN ('draft', 'in_review', 'pending_review', 'approved', 'published', 'rejected', 'archived'));

ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.questions TO authenticated;
DROP POLICY IF EXISTS mcq_questions_admin_read ON public.questions;
CREATE POLICY mcq_questions_admin_read ON public.questions FOR SELECT TO authenticated
  USING (public.is_admin());
DROP POLICY IF EXISTS mcq_questions_admin_insert ON public.questions;
CREATE POLICY mcq_questions_admin_insert ON public.questions FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS mcq_questions_admin_update ON public.questions;
CREATE POLICY mcq_questions_admin_update ON public.questions FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Existing questions_read_published_only and all user-owned attempt policies stay in force.
-- No question content is imported or published by this migration.
COMMIT;
