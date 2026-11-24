-- Run in STAGING SQL Editor as postgres, after migrations 00011 and 00012.
-- Read-only: no question bank inserts, no matches, no student changes.
-- Fail fast on invalid generation, duplicate options, wrong quotas, or answer errors.
BEGIN;
DO $test$
DECLARE
 t record; q jsonb; q2 jsonb; v_set jsonb; v_rating integer;
 n integer; v_total integer:=0; v_matches integer:=0;
 v_correct text; v_expected numeric; v_numbers text[];
 v_easy integer; v_hard integer; v_seen text[];
 v_template_count integer; v_seed text; v_options integer;
BEGIN
 SELECT count(*) INTO v_template_count FROM public._knockout_v2_templates();
 IF v_template_count < 91 THEN RAISE EXCEPTION 'Generator coverage regressed: %',v_template_count; END IF;
 IF (SELECT count(DISTINCT template_id) FROM public._knockout_v2_templates())<>v_template_count THEN
   RAISE EXCEPTION 'Duplicate generator IDs';
 END IF;
 FOR t IN SELECT * FROM public._knockout_v2_templates() LOOP
   FOR n IN 1..1000 LOOP
     v_seed:='generator-test:'||n::text;
     q:=public._knockout_v2_question(t.template_id,v_seed);
     IF q IS NULL OR q->>'template' IS DISTINCT FROM t.template_id
       OR q->>'subject' IS DISTINCT FROM t.subject_code OR q->>'difficulty' IS DISTINCT FROM t.difficulty
       OR NULLIF(trim(q->>'statement_en'),'') IS NULL OR NULLIF(trim(q->>'statement_hi'),'') IS NULL
       OR NULLIF(trim(q->>'explanation_en'),'') IS NULL OR NULLIF(trim(q->>'explanation_hi'),'') IS NULL
       OR q->>'correct_option' IS NULL OR q->>'correct_option' NOT IN ('A','B','C','D')
       OR jsonb_array_length(q->'options_json') IS DISTINCT FROM 4 THEN
       RAISE EXCEPTION 'Invalid payload: % seed %',t.template_id,n;
     END IF;
     IF (SELECT count(DISTINCT o->>'letter') FROM jsonb_array_elements(q->'options_json') o)<>4
       OR (SELECT count(DISTINCT o->>'text_en') FROM jsonb_array_elements(q->'options_json') o)<>4
       OR (SELECT count(DISTINCT o->>'text_hi') FROM jsonb_array_elements(q->'options_json') o)<>4
       OR EXISTS(SELECT 1 FROM jsonb_array_elements(q->'options_json') o
          WHERE o->>'letter' NOT IN ('A','B','C','D') OR NULLIF(trim(o->>'text_en'),'') IS NULL
          OR NULLIF(trim(o->>'text_hi'),'') IS NULL) THEN
       RAISE EXCEPTION 'Invalid options: % seed %',t.template_id,n;
     END IF;
     SELECT o->>'text_en' INTO STRICT v_correct FROM jsonb_array_elements(q->'options_json') o
       WHERE o->>'letter'=q->>'correct_option';
     -- Independent calculations from the rendered problem, not generator parameters.
     SELECT array_agg(m[1] ORDER BY ord) INTO v_numbers
       FROM regexp_matches(q->>'statement_en','([0-9]+(?:\.[0-9]+)?)','g') WITH ORDINALITY AS rm(m,ord);
     v_expected:=NULL;
     CASE t.template_id
       WHEN 'cancel_product' THEN v_expected:=v_numbers[1]::numeric*v_numbers[2]::numeric/v_numbers[3]::numeric;
       WHEN 'percent_eighth' THEN v_expected:=v_numbers[1]::numeric*v_numbers[2]::numeric/100;
       WHEN 'square_root_sum' THEN v_expected:=round(sqrt(v_numbers[1]::numeric))+round(cbrt(v_numbers[2]::double precision)::numeric);
       WHEN 'difference_squares' THEN
         -- Squared notation is Unicode, so the number extractor reads only operands.
         v_expected:=v_numbers[1]::numeric^2-v_numbers[2]::numeric^2;
       WHEN 'operator_chain' THEN v_expected:=v_numbers[1]::numeric/v_numbers[2]::numeric*v_numbers[3]::numeric+v_numbers[4]::numeric;
       WHEN 'cost_price' THEN v_expected:=v_numbers[1]::numeric*100/(100+v_numbers[2]::numeric);
       WHEN 'hcf_lcm' THEN v_expected:=v_numbers[1]::numeric*v_numbers[2]::numeric/v_numbers[3]::numeric;
       WHEN 'time_work' THEN v_expected:=v_numbers[1]::numeric*v_numbers[2]::numeric/(v_numbers[1]::numeric+v_numbers[2]::numeric);
       WHEN 'pipes' THEN v_expected:=v_numbers[1]::numeric*v_numbers[2]::numeric/(v_numbers[2]::numeric-v_numbers[1]::numeric);
       WHEN 'train_pole' THEN v_expected:=v_numbers[1]::numeric*18/(5*v_numbers[2]::numeric);
       WHEN 'reverse_percent' THEN v_expected:=100*v_numbers[1]::numeric/(100-v_numbers[1]::numeric);
       WHEN 'speed_equal_distance' THEN v_expected:=2*v_numbers[1]::numeric*v_numbers[2]::numeric/(v_numbers[1]::numeric+v_numbers[2]::numeric);
       WHEN 'ranking_total' THEN v_expected:=v_numbers[1]::numeric+v_numbers[2]::numeric-1;
       WHEN 'direction_triple' THEN v_expected:=sqrt(v_numbers[1]::numeric^2+v_numbers[2]::numeric^2);
       WHEN 'qa_remainder' THEN v_expected:=mod(v_numbers[1]::numeric,v_numbers[2]::numeric);
       WHEN 'qa_linear' THEN v_expected:=(v_numbers[3]::numeric-v_numbers[2]::numeric)/v_numbers[1]::numeric;
       WHEN 'qa_circle_area' THEN v_expected:=22*v_numbers[1]::numeric^2/7;
       WHEN 'qa_area_scale' THEN v_expected:=((1+v_numbers[1]::numeric/100)^2-1)*100;
       WHEN 'qa_di_growth' THEN v_expected:=(v_numbers[2]::numeric-v_numbers[1]::numeric)*100/v_numbers[1]::numeric;
       WHEN 'vr_set_only' THEN v_expected:=v_numbers[1]::numeric+v_numbers[2]::numeric-2*v_numbers[3]::numeric;
       WHEN 'vr_order_gap' THEN v_expected:=v_numbers[1]::numeric+v_numbers[2]::numeric+v_numbers[3]::numeric;
       ELSE NULL;
     END CASE;
     IF v_expected IS NOT NULL AND abs(v_correct::numeric-v_expected)>0.000001 THEN
       RAISE EXCEPTION 'Independent answer mismatch: % seed % expected % got %',t.template_id,n,v_expected,v_correct;
     END IF;
     IF n<=5 THEN
       q2:=public._knockout_v2_question(t.template_id,v_seed);
       IF q IS DISTINCT FROM q2 THEN RAISE EXCEPTION 'Non-deterministic template %',t.template_id; END IF;
     END IF;
     v_total:=v_total+1;
   END LOOP;
 END LOOP;
 -- Exercise all ten rating bands, with 100 independently seeded matches each.
 FOREACH v_rating IN ARRAY ARRAY[100,300,450,700,900,1100,1400,1600,1950,2300] LOOP
   v_easy:=CASE WHEN v_rating<=200 THEN 7 WHEN v_rating<400 THEN 6 WHEN v_rating<600 THEN 4
       WHEN v_rating<800 THEN 3 WHEN v_rating<1250 THEN 2 WHEN v_rating<1800 THEN 1 ELSE 0 END;
   v_hard:=CASE WHEN v_rating<=200 THEN 1 WHEN v_rating<400 THEN 2 WHEN v_rating<600 THEN 3
       WHEN v_rating<1000 THEN 4 WHEN v_rating<1500 THEN 5 WHEN v_rating<2100 THEN 6 ELSE 7 END;
   FOR n IN 1..100 LOOP
     v_seed:='match-test:'||v_rating||':'||n;
     v_set:=public._knockout_v2_build_set(v_seed,v_rating,ARRAY[]::text[]);
     IF jsonb_array_length(v_set)<>15
       OR (SELECT count(DISTINCT o->>'template') FROM jsonb_array_elements(v_set) o)<>15
       OR (SELECT count(DISTINCT o->>'fingerprint') FROM jsonb_array_elements(v_set) o)<>15
       OR (SELECT count(*) FROM jsonb_array_elements(v_set) o WHERE o->>'subject'='SM')<>5
       OR (SELECT count(*) FROM jsonb_array_elements(v_set) o WHERE o->>'subject'='QA')<>6
       OR (SELECT count(*) FROM jsonb_array_elements(v_set) o WHERE o->>'subject'='VR')<>4
       OR (SELECT count(*) FROM jsonb_array_elements(v_set) o WHERE o->>'difficulty'='easy')<>v_easy
       OR (SELECT count(*) FROM jsonb_array_elements(v_set) o WHERE o->>'difficulty'='hard')<>v_hard
       OR (SELECT sum((o->>'estimated_seconds')::integer) FROM jsonb_array_elements(v_set) o)>120 THEN
       RAISE EXCEPTION 'Match blueprint failed for % seed %',v_rating,n;
     END IF;
     IF n<=3 AND v_set IS DISTINCT FROM public._knockout_v2_build_set(v_seed,v_rating,ARRAY[]::text[]) THEN
       RAISE EXCEPTION 'Match generation is not deterministic';
     END IF;
     v_matches:=v_matches+1;
   END LOOP;
 END LOOP;
 -- Security privilege regression: neither public client role may read private answers
 -- or execute the private generator/scoring helpers.
 IF has_table_privilege('authenticated','public.knockout_v2_match_sets','SELECT')
   OR has_table_privilege('anon','public.knockout_v2_match_sets','SELECT')
   OR has_table_privilege('authenticated','public.knockout_v2_config','UPDATE')
   OR has_function_privilege('authenticated','public._knockout_v2_question(text,text)','EXECUTE')
   OR has_function_privilege('anon','public._knockout_v2_question(text,text)','EXECUTE')
   OR has_function_privilege('authenticated','public._knockout_v2_build_set(text,integer,text[])','EXECUTE')
   OR has_function_privilege('authenticated','public._knockout_v2_scoring_question(uuid,text)','EXECUTE')
   OR has_function_privilege('authenticated','public.assign_knockout_match(uuid)','EXECUTE') THEN
   RAISE EXCEPTION 'Private generator/answer privilege exposed';
 END IF;
 RAISE NOTICE 'PASS: % templates, % question instances, % match blueprints',v_template_count,v_total,v_matches;
END;
$test$;
SELECT 'PASS: dynamic generator and match-blueprint validation' AS result,
       count(*) AS templates,
       count(*)*1000 AS question_instances,
       1000 AS match_blueprints
FROM public._knockout_v2_templates();
ROLLBACK;
