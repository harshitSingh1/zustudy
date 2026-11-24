-- REVIEW GATE. Do not copy into migrations until all 100 questions pass review.
BEGIN;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.questions WHERE id LIKE 'ZST-FIVE-%' AND status='draft') <> 100 THEN
  RAISE EXCEPTION 'Expected exactly 100 draft five-subject questions'; END IF;
 IF (SELECT count(*) FROM public.questions WHERE id LIKE 'ZST-FIVE-%' AND language_mode='en' AND subject_id='tax_subj_english') <> 20 THEN
  RAISE EXCEPTION 'English-only question count must be exactly 20'; END IF;
END $$;
UPDATE public.questions
SET status='published',
    payload=jsonb_set(jsonb_set(payload,'{status}','"published"'::jsonb),'{review,publishedAt}',to_jsonb(now()::text),true),
    updated_at=now()
WHERE id LIKE 'ZST-FIVE-%' AND status='draft';
COMMIT;
