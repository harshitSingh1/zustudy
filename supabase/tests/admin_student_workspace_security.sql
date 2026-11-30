-- Run on disposable local/staging database in SQL editor. No permanent mutations.
BEGIN;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 PERFORM public.admin_student_workspace(gen_random_uuid(),'security',0);
 RAISE EXCEPTION 'FAIL: unauthorized access';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
ROLLBACK;
