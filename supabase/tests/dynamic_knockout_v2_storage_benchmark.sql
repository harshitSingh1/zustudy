-- Read-only single-session microbenchmark, not a concurrency/load test.
WITH samples AS MATERIALIZED (
 SELECT n,public._knockout_v2_build_set('benchmark:'||n,CASE WHEN n%2=0 THEN 400 ELSE 2300 END) AS questions
 FROM generate_series(1,100) n
)
SELECT count(*) AS sampled_matches,
 round(avg(pg_column_size(questions))) AS avg_snapshot_json_bytes,
 max(pg_column_size(questions)) AS max_snapshot_json_bytes,
 round(avg(octet_length(questions::text))) AS avg_uncompressed_json_bytes
FROM samples;

SELECT count(*) AS stored_match_sets,
 COALESCE(sum(pg_column_size(questions)),0) AS stored_snapshot_json_bytes,
 pg_total_relation_size('public.knockout_v2_match_sets') AS total_table_and_index_bytes
FROM public.knockout_v2_match_sets;
