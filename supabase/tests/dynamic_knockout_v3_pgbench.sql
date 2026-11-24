-- Read-only pgbench workload; no match rows, ratings or answer records written.
\set seed random(1, 2147483647)
\set rating random(0, 2300)
BEGIN READ ONLY;
SET LOCAL statement_timeout = '10s';
WITH sample AS MATERIALIZED (
 SELECT public._knockout_v3_build_seeded_set(
  'load-test:' || :client_id::text || ':' || :seed::text,
  :rating, ARRAY[]::text[]
 ) AS questions
)
SELECT 1 / CASE WHEN jsonb_array_length(questions)=15
 AND (SELECT count(DISTINCT q->>'template') FROM jsonb_array_elements(questions) q)=15
 AND (SELECT count(*) FROM jsonb_array_elements(questions) q WHERE q->>'subject'='SM')=5
 AND (SELECT count(*) FROM jsonb_array_elements(questions) q WHERE q->>'subject'='QA')=6
 AND (SELECT count(*) FROM jsonb_array_elements(questions) q WHERE q->>'subject'='VR')=4
 THEN 1 ELSE 0 END AS valid_match
FROM sample;
COMMIT;
