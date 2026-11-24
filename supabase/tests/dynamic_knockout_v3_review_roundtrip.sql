-- Staging only. Play a new version-3 match to completion first.
-- Temporarily compact ONE completed snapshot, verify participant RPCs, then roll back.
-- Do not run on production. No persistent row changes.
BEGIN;
DO $test$
DECLARE s public.knockout_v2_match_sets%ROWTYPE; participant uuid; before_review jsonb; after_review jsonb; before_safe jsonb; after_safe jsonb;
BEGIN
 SELECT ms.* INTO s FROM public.knockout_v2_match_sets ms JOIN public.league_matches m ON m.id=ms.match_id
 WHERE ms.generator_version=3 AND ms.archived_at IS NULL AND m.status='completed'
 ORDER BY ms.created_at DESC LIMIT 1 FOR UPDATE OF ms,m;
 IF NOT FOUND THEN RAISE EXCEPTION 'Complete a new dynamic v3 staging match first'; END IF;
 SELECT participant_one_id INTO STRICT participant FROM public.league_matches WHERE id=s.match_id;
 PERFORM set_config('request.jwt.claim.sub',participant::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',participant,'role','authenticated')::text,true);
 before_review:=public.get_knockout_v2_review(s.match_id);
 SELECT jsonb_agg(to_jsonb(q) ORDER BY q.question_index) INTO before_safe FROM public.get_knockout_match_questions_safe(s.match_id) q;
 IF jsonb_array_length(before_review) IS DISTINCT FROM 15 OR jsonb_array_length(before_safe) IS DISTINCT FROM 15 THEN RAISE EXCEPTION 'Incomplete original review'; END IF;
 IF public._knockout_v3_restore(s.seed,s.question_manifest,s.snapshot_digest) IS DISTINCT FROM s.questions THEN RAISE EXCEPTION 'Snapshot replay mismatch'; END IF;
 -- Exercise archive representation without bypassing the real archive function's age guard.
 UPDATE public.knockout_v2_match_sets SET questions='[]'::jsonb,archived_at=clock_timestamp() WHERE match_id=s.match_id;
 after_review:=public.get_knockout_v2_review(s.match_id);
 SELECT jsonb_agg(to_jsonb(q) ORDER BY q.question_index) INTO after_safe FROM public.get_knockout_match_questions_safe(s.match_id) q;
 IF before_review IS DISTINCT FROM after_review OR before_safe IS DISTINCT FROM after_safe THEN RAISE EXCEPTION 'Archived participant review changed'; END IF;
END;
$test$;
SELECT 'PASS: archived match questions and solutions exactly match originals (rolled back)' AS result;
ROLLBACK;
