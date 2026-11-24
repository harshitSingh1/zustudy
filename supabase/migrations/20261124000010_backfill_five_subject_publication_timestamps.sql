-- Backfill the relational publication timestamp omitted by migration 00009.
-- Preserve existing question content, status, review metadata and timestamps.
-- Staging first; subsequently apply to production in migration order.
BEGIN;
DO $$
DECLARE
  v_total integer;
  v_published integer;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE status = 'published')
  INTO v_total, v_published
  FROM public.questions
  WHERE id LIKE 'ZST-FIVE-%';

  IF v_total <> 100 OR v_published <> 100 THEN
    RAISE EXCEPTION 'Expected exactly 100 published ZST-FIVE questions; found total %, published %', v_total, v_published;
  END IF;
END $$;

UPDATE public.questions
SET published_at = COALESCE(
  NULLIF(payload #>> '{review,publishedAt}', '')::timestamptz,
  updated_at,
  now()
)
WHERE id LIKE 'ZST-FIVE-%'
  AND status = 'published'
  AND published_at IS NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.questions
    WHERE id LIKE 'ZST-FIVE-%'
      AND (status <> 'published' OR published_at IS NULL)
  ) THEN
    RAISE EXCEPTION 'Five-subject publication timestamp verification failed';
  END IF;
END $$;
COMMIT;
