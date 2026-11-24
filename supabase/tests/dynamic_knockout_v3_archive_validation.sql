-- Read-only synthetic replay benchmark. Run in staging after 00015.
BEGIN;
DO $test$
DECLARE n integer; seed text; seeded jsonb; full_set jsonb; manifest jsonb; replay jsonb; digest text;
BEGIN
 FOR n IN 1..100 LOOP
   seed:='archive-test:'||n;
   seeded:=public._knockout_v3_build_seeded_set(seed,CASE WHEN n%2=0 THEN 400 ELSE 2300 END,ARRAY[]::text[]);
   SELECT jsonb_agg(q-'_seed_suffix' ORDER BY ord),jsonb_agg(jsonb_build_array(q->>'template',q->>'_seed_suffix') ORDER BY ord)
   INTO full_set,manifest FROM jsonb_array_elements(seeded) WITH ORDINALITY a(q,ord);
   digest:=public._knockout_snapshot_digest(full_set);
   replay:=public._knockout_v3_restore(seed,manifest,digest);
   IF replay IS DISTINCT FROM full_set OR full_set IS DISTINCT FROM public._knockout_v2_build_set(seed,CASE WHEN n%2=0 THEN 400 ELSE 2300 END,ARRAY[]::text[]) THEN
     RAISE EXCEPTION 'Replay mismatch at seed %',n;
   END IF;
   IF n=1 THEN
     BEGIN
       PERFORM public._knockout_v3_restore(seed,manifest,repeat('0',64));
       RAISE EXCEPTION 'Tampered digest accepted';
     EXCEPTION WHEN raise_exception THEN
       IF SQLERRM <> 'Knockout archive integrity mismatch' THEN RAISE; END IF;
     END;
   END IF;
 END LOOP;
 IF has_function_privilege('authenticated','public.archive_knockout_v3_completed(integer)','EXECUTE')
    OR has_function_privilege('anon','public.archive_knockout_v3_completed(integer)','EXECUTE')
    OR has_function_privilege('authenticated','public._knockout_v3_restore(text,jsonb,text)','EXECUTE')
    OR has_function_privilege('anon','public._knockout_v3_restore(text,jsonb,text)','EXECUTE')
    OR has_function_privilege('authenticated','public._knockout_v3_build_seeded_set(text,integer,text[])','EXECUTE')
    OR has_function_privilege('authenticated','public._knockout_archive_v3_question(text,text)','EXECUTE')
    OR has_table_privilege('authenticated','public.knockout_v2_match_sets','SELECT')
    OR has_table_privilege('anon','public.knockout_v2_match_sets','SELECT') THEN
   RAISE EXCEPTION 'Archive internals exposed';
 END IF;
END;
$test$;
WITH samples AS MATERIALIZED (
 SELECT n,public._knockout_v3_build_seeded_set('archive-benchmark:'||n,CASE WHEN n%2=0 THEN 400 ELSE 2300 END,ARRAY[]::text[]) AS seeded
 FROM generate_series(1,100) n
), packed AS (
 SELECT s.n,
 jsonb_agg(q-'_seed_suffix' ORDER BY ord) AS full_set,
 jsonb_agg(jsonb_build_array(q->>'template',q->>'_seed_suffix') ORDER BY ord) AS manifest,
 array_agg(q->>'fingerprint' ORDER BY ord) AS fingerprints
 FROM samples s CROSS JOIN LATERAL jsonb_array_elements(s.seeded) WITH ORDINALITY a(q,ord)
 GROUP BY s.n
)
SELECT 'PASS: exact replay, integrity and archive permissions' AS result,
 count(*) AS sampled_matches,
 round(avg(pg_column_size(full_set))) AS avg_full_snapshot_bytes,
 round(avg(pg_column_size(manifest)+pg_column_size(fingerprints)+pg_column_size(public._knockout_snapshot_digest(full_set))+pg_column_size('[]'::jsonb))) AS avg_compact_payload_bytes,
 round(100*(1-avg(pg_column_size(manifest)+pg_column_size(fingerprints)+pg_column_size(public._knockout_snapshot_digest(full_set))+pg_column_size('[]'::jsonb))/avg(pg_column_size(full_set))),2) AS logical_payload_reduction_pct
FROM packed;
ROLLBACK;
