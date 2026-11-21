-- Correct the staging-only fallback Speed Maths bank bias.
-- The original 100 questions all used A as the answer.
-- Preserve question IDs and mathematical answers, rotate which option holds
-- the correct text, and update correct_option in the same transaction.
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.league_matches m
    WHERE m.status = 'in_progress'
      AND m.ends_at > timezone('utc',now())
      AND EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(m.question_ids) AS q(id)
        WHERE q.id LIKE 'srv_speed_math_%'
      )
  ) THEN
    RAISE EXCEPTION 'Cannot rotate seeded answers while a matching Knockout game is active';
  END IF;
END $$;

WITH generated AS (
  SELECT q.id AS question_id, (SUBSTRING(q.id FROM '([0-9]{3})$'))::INTEGER AS n
  FROM public.league_questions q
  WHERE q.bank_id='knockout_1v1'
    AND q.id ~ '^srv_speed_math_[0-9]{3}$'
), rotated AS (
  SELECT g.question_id, g.n,
         (ARRAY['A','B','C','D'])[(g.n % 4) + 1] AS correct_letter
  FROM generated g
)
UPDATE public.league_question_options o
SET text_en = (
  r.n*3 + 17 + r.n%9 + 4
  + CASE
      WHEN o.option_letter = r.correct_letter THEN 0
      WHEN (o.option_letter = 'A' AND r.correct_letter <> 'A') THEN 3
      WHEN (o.option_letter = 'B' AND r.correct_letter <> 'B') THEN 7
      WHEN (o.option_letter = 'C' AND r.correct_letter <> 'C') THEN -2
      ELSE 11
    END
)::TEXT,
    text_hi = (
  r.n*3 + 17 + r.n%9 + 4
  + CASE
      WHEN o.option_letter = r.correct_letter THEN 0
      WHEN (o.option_letter = 'A' AND r.correct_letter <> 'A') THEN 3
      WHEN (o.option_letter = 'B' AND r.correct_letter <> 'B') THEN 7
      WHEN (o.option_letter = 'C' AND r.correct_letter <> 'C') THEN -2
      ELSE 11
    END
)::TEXT
FROM rotated r
WHERE o.question_id=r.question_id;

UPDATE public.league_questions q
SET correct_option=(ARRAY['A','B','C','D'])[((SUBSTRING(q.id FROM '([0-9]{3})$'))::INTEGER % 4)+1],
    updated_at=timezone('utc',now())
WHERE q.bank_id='knockout_1v1'
  AND q.id ~ '^srv_speed_math_[0-9]{3}$';

COMMIT;
