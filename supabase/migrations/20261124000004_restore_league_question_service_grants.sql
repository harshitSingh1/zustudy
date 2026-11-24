-- ZUSTUDY League protected question banks: service-only maintenance rights.
-- Previously applied directly in production; preserve in version control.
BEGIN;
GRANT SELECT, INSERT, UPDATE
ON TABLE
  public.league_questions,
  public.league_question_translations,
  public.league_question_options
TO service_role;
COMMIT;
