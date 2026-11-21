-- One-time fallback questions for staging/fresh installations with no
-- published Knockout server bank. Existing admin-imported banks are preserved.
BEGIN;

INSERT INTO public.league_questions (
  id, bank_id, external_question_id, category, difficulty,
  correct_option, status, published_at
)
SELECT 'srv_speed_math_' || LPAD(n::TEXT, 3, '0'), 'knockout_1v1',
       'srv_speed_math_' || LPAD(n::TEXT, 3, '0'), 'Mental arithmetic',
       CASE WHEN n <= 40 THEN 'easy' WHEN n <= 80 THEN 'medium' ELSE 'hard' END,
       'A', 'published', timezone('utc', now())
FROM generate_series(1,100) n
WHERE (SELECT COUNT(*) FROM public.league_questions
       WHERE bank_id='knockout_1v1' AND status='published') < 15
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.league_question_translations(question_id, lang, statement, explanation)
SELECT q.id, lang.lang,
  CASE WHEN lang.lang='en'
       THEN 'Calculate: ' || (n*3+17) || ' + ' || (n%9+4)
       ELSE 'गणना करें: ' || (n*3+17) || ' + ' || (n%9+4)
  END,
  CASE WHEN lang.lang='en'
       THEN 'Add ' || (n*3+17) || ' and ' || (n%9+4) || ' to get ' || (n*3+17+n%9+4)
       ELSE (n*3+17) || ' और ' || (n%9+4) || ' का योग ' || (n*3+17+n%9+4) || ' है'
  END
FROM generate_series(1,100) n
JOIN public.league_questions q ON q.id='srv_speed_math_' || LPAD(n::TEXT,3,'0')
CROSS JOIN (VALUES ('en'),('hi')) lang(lang)
ON CONFLICT (question_id,lang) DO NOTHING;

INSERT INTO public.league_question_options(question_id,option_letter,text_en,text_hi)
SELECT q.id, v.letter, (n*3+17+n%9+4+v.diff)::TEXT, (n*3+17+n%9+4+v.diff)::TEXT
FROM generate_series(1,100) n
JOIN public.league_questions q ON q.id='srv_speed_math_' || LPAD(n::TEXT,3,'0')
CROSS JOIN (VALUES ('A',0),('B',3),('C',7),('D',-2)) v(letter,diff)
ON CONFLICT (question_id,option_letter) DO NOTHING;

COMMIT;
