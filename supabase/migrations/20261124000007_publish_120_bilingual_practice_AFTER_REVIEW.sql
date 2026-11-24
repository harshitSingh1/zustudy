-- OPTIONAL ZUSTUDY release gate: execute ONLY after editorial approval.
-- Publishes exactly the 120 NEW questions from migration 00006.
-- Does not change main 3,100-item static MCQ release flag or League banks.
BEGIN;
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.questions
  WHERE id LIKE 'ZST-NEW-%' AND status = 'draft';
  IF n <> 120 THEN
    RAISE EXCEPTION 'Expected exactly 120 draft questions, found %; publication aborted', n;
  END IF;
END $$;

UPDATE public.questions
SET status = 'published',
    published_at = now(),
    updated_at = now(),
    payload = jsonb_set(
      jsonb_set(payload, '{status}', '"published"'::jsonb, true),
      '{review,publishedAt}', to_jsonb(to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')), true
    )
WHERE id LIKE 'ZST-NEW-%' AND status = 'draft';
COMMIT;
