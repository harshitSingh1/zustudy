-- Prevent participants from forging competitive answer rows or reading another
-- player's answer choices. The only supported paths are authenticated,
-- server-validated RPCs submit_knockout_answer/get_knockout_live_state.
BEGIN;
DROP POLICY IF EXISTS league_match_answers_insert_own
  ON public.league_match_answers;
DROP POLICY IF EXISTS league_match_answers_select_participant
  ON public.league_match_answers;
REVOKE SELECT,INSERT,UPDATE,DELETE
  ON TABLE public.league_match_answers FROM authenticated,anon,PUBLIC;
-- ADMIN SERVICE ROLE and function owners are unaffected by the browser grants.
COMMIT;
