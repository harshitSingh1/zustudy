-- Staging-only control/security test. All temporary changes roll back.
BEGIN;
DO $checks$
DECLARE cfg public.knockout_v2_config%ROWTYPE; chosen text; sample jsonb;
        normal_uid uuid := gen_random_uuid(); old_sub text; old_claims text;
BEGIN
 SELECT * INTO STRICT cfg FROM public.knockout_v2_config WHERE singleton;
 IF cfg.enabled THEN RAISE EXCEPTION 'Keep dynamic engine disabled during this test'; END IF;
 IF EXISTS(SELECT 1 FROM public._knockout_v2_templates() t GROUP BY t.subject_code,t.difficulty
 HAVING count(*) FILTER(WHERE NOT(t.template_id=ANY(cfg.disabled_templates))) < CASE t.subject_code WHEN 'SM' THEN 5 WHEN 'QA' THEN 6 ELSE 4 END) THEN
   RAISE EXCEPTION 'Insufficient enabled template coverage';
 END IF;
 IF has_table_privilege('authenticated','public.knockout_v2_match_sets','SELECT')
    OR has_table_privilege('authenticated','public.knockout_v2_config','UPDATE')
    OR has_function_privilege('anon','public.admin_get_knockout_v2_config()','EXECUTE')
    OR has_function_privilege('anon','public.admin_set_knockout_v2_config(boolean,text[],timestamptz)','EXECUTE')
    OR has_function_privilege('anon','public.admin_preview_knockout_v2(text)','EXECUTE') THEN
   RAISE EXCEPTION 'Private control privilege leaked';
 END IF;
 old_sub:=current_setting('request.jwt.claim.sub',true);
 old_claims:=current_setting('request.jwt.claims',true);
 PERFORM set_config('request.jwt.claim.sub',normal_uid::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',normal_uid,'role','authenticated')::text,true);
 BEGIN
   PERFORM public.admin_get_knockout_v2_config();
   RAISE EXCEPTION 'Non-admin could read config';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
   PERFORM public.admin_set_knockout_v2_config(true,ARRAY[]::text[],cfg.updated_at);
   RAISE EXCEPTION 'Non-admin could change config';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
   PERFORM public.admin_preview_knockout_v2('cancel_product');
   RAISE EXCEPTION 'Non-admin could preview';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.sub',COALESCE(old_sub,''),true);
 PERFORM set_config('request.jwt.claims',COALESCE(old_claims,''),true);
 SELECT t.template_id INTO STRICT chosen FROM public._knockout_v2_templates() t
 WHERE t.subject_code='QA' AND t.difficulty='medium' AND NOT(t.template_id=ANY(cfg.disabled_templates))
 ORDER BY t.template_id LIMIT 1;
 UPDATE public.knockout_v2_config SET disabled_templates=array_append(disabled_templates,chosen) WHERE singleton;
 FOR i IN 1..100 LOOP
   sample:=public._knockout_v2_build_set('admin-control-test:'||i,900);
   IF jsonb_array_length(sample)<>15 OR EXISTS(SELECT 1 FROM jsonb_array_elements(sample) q WHERE q->>'template'=chosen) THEN
     RAISE EXCEPTION 'Disabled template selection failed';
   END IF;
 END LOOP;
END;
$checks$;
SELECT 'PASS: private controls, non-admin denial and template exclusion' AS result;
ROLLBACK;
