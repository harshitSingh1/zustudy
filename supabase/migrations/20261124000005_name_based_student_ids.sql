-- ZUSTUDY: Name-based permanent student IDs.
-- WARNING: Review and test in staging before production.
-- Replaces only legacy zsNNNNNN IDs, preserving auth UUIDs, ratings and scores.
-- The suffix is five random digits; uniqueness is enforced by the existing unique
-- student_id constraint plus a case-insensitive index and collision checks.
BEGIN;

CREATE OR REPLACE FUNCTION public.zustudy_student_id_base(p_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog
AS $$
  SELECT COALESCE(
    NULLIF(
      LEFT(
        regexp_replace(
          translate(
            replace(replace(lower(coalesce(p_name, '')), 'æ', 'ae'), 'œ', 'oe'),
            'áàâäãåāéèêëēíìîïīóòôöõōúùûüūñçýÿ',
            'aaaaaaaeeeeeiiiiioooooouuuuuncyy'
          ),
          '[^a-z0-9]', '', 'g'
        ),
        40
      ),
      ''
    ),
    'student'
  );
$$;

CREATE UNIQUE INDEX IF NOT EXISTS league_profiles_student_id_casefold_unique
ON public.league_profiles ((lower(student_id)));

-- Database-owned creation: browsers never assign the canonical ID.
CREATE OR REPLACE FUNCTION public.provision_zustudy_student_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_name text;
  v_base text;
  v_candidate text;
  v_attempt int;
BEGIN
  IF EXISTS (SELECT 1 FROM public.league_profiles WHERE user_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(
           NULLIF(trim(u.raw_user_meta_data ->> 'full_name'), ''),
           NULLIF(trim(u.raw_user_meta_data ->> 'name'), ''),
           NULLIF(trim(NEW.display_name), ''),
           'student'
         ) INTO v_name
  FROM auth.users u
  WHERE u.id = NEW.id;
  v_base := public.zustudy_student_id_base(v_name);

  FOR v_attempt IN 1..100 LOOP
    v_candidate := v_base || ((floor(random() * 90000) + 10000)::int)::text;
    IF EXISTS (SELECT 1 FROM public.virtual_opponents WHERE lower(student_id) = lower(v_candidate)) THEN
      CONTINUE;
    END IF;
    BEGIN
      INSERT INTO public.league_profiles(user_id, student_id, rating, tier)
      VALUES (NEW.id, v_candidate, 400, 'Learner')
      ON CONFLICT (user_id) DO NOTHING;
      RETURN NEW;
    EXCEPTION WHEN unique_violation THEN
      -- The unique constraint/index also covers concurrent registrations.
      NULL;
    END;
  END LOOP;
  RAISE EXCEPTION 'Unable to allocate a unique student ID';
END;
$$;

-- Keep original signup trigger but ensure it points at the updated body.
DROP TRIGGER IF EXISTS trg_provision_zustudy_student_id ON public.profiles;
CREATE TRIGGER trg_provision_zustudy_student_id
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.provision_zustudy_student_id();

-- Rename only previously generated zsNNNNNN identifiers. Historical records
-- are adjusted by canonical user_id, never by display name.
CREATE TEMP TABLE zustudy_id_changes (
  user_id uuid PRIMARY KEY,
  old_id text NOT NULL UNIQUE,
  new_id text NOT NULL UNIQUE
) ON COMMIT DROP;

DO $$
DECLARE
  r record;
  v_base text;
  v_new text;
  i integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('zustudy_legacy_student_id_migration_v1'));
  FOR r IN
    SELECT l.user_id, l.student_id AS old_id,
           COALESCE(
             NULLIF(trim(u.raw_user_meta_data ->> 'full_name'), ''),
             NULLIF(trim(u.raw_user_meta_data ->> 'name'), ''),
             NULLIF(trim(p.display_name), ''),
             'student'
           ) AS display_name
    FROM public.league_profiles l
    JOIN auth.users u ON u.id=l.user_id
    LEFT JOIN public.profiles p ON p.id=l.user_id
    WHERE l.student_id ~ '^zs[0-9]+$'
    ORDER BY l.user_id
    FOR UPDATE OF l
  LOOP
    v_base := public.zustudy_student_id_base(r.display_name);
    v_new := NULL;
    FOR i IN 1..100 LOOP
      v_new := v_base || ((floor(random() * 90000) + 10000)::int)::text;
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.league_profiles WHERE lower(student_id)=lower(v_new)
      ) AND NOT EXISTS (
        SELECT 1 FROM public.virtual_opponents WHERE lower(student_id)=lower(v_new)
      ) AND NOT EXISTS (
        SELECT 1 FROM zustudy_id_changes WHERE lower(new_id)=lower(v_new)
      );
      v_new := NULL;
    END LOOP;
    IF v_new IS NULL THEN
      RAISE EXCEPTION 'Cannot allocate unique student ID for user %', r.user_id;
    END IF;
    INSERT INTO zustudy_id_changes(user_id,old_id,new_id)
    VALUES(r.user_id,r.old_id,v_new);
  END LOOP;
END;
$$;

UPDATE public.league_profiles lp
SET student_id = c.new_id,
    updated_at = timezone('utc', now())
FROM zustudy_id_changes c
WHERE lp.user_id = c.user_id AND lp.student_id = c.old_id;

-- Other relational references used by League and matchmaking.
UPDATE public.matchmaking_queue x SET student_id=c.new_id
FROM zustudy_id_changes c
WHERE x.user_id=c.user_id AND x.student_id=c.old_id;
-- A scored League result is immutable to ordinary clients. The existing
-- BEFORE UPDATE score-verification trigger would reject this maintenance
-- rename (or silently return OLD for a submitted result). Temporarily disable
-- ONLY that trigger, within this migration's BEGIN/COMMIT transaction.
-- The UPDATE below changes student_id only, joined by immutable auth user_id.
-- The table lock and transactional DDL ensure no unprotected commit window.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.league_participations'::regclass
      AND tgname = 'trg_verify_league_participation_score'
      AND tgenabled = 'O'
  ) THEN
    RAISE EXCEPTION 'Expected League scoring trigger is absent or disabled';
  END IF;
END;
$$;
ALTER TABLE public.league_participations
  DISABLE TRIGGER trg_verify_league_participation_score;
UPDATE public.league_participations x SET student_id=c.new_id
FROM zustudy_id_changes c
WHERE x.user_id=c.user_id AND x.student_id=c.old_id;
ALTER TABLE public.league_participations
  ENABLE TRIGGER trg_verify_league_participation_score;
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM zustudy_id_changes c
    JOIN public.league_participations x
      ON x.user_id = c.user_id AND x.student_id = c.old_id
  ) THEN
    RAISE EXCEPTION 'Legacy League participation identifier remains after rename';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.league_participations'::regclass
      AND tgname = 'trg_verify_league_participation_score'
      AND tgenabled = 'O'
  ) THEN
    RAISE EXCEPTION 'League scoring trigger was not re-enabled';
  END IF;
END;
$$;
UPDATE public.league_season_leaderboard x SET student_id=c.new_id
FROM zustudy_id_changes c
WHERE x.user_id=c.user_id AND x.student_id=c.old_id;
UPDATE public.league_match_participants x SET student_id=c.new_id
FROM zustudy_id_changes c
WHERE x.user_id=c.user_id AND x.student_id=c.old_id;
UPDATE public.league_matches x SET participant_one_student_id=c.new_id
FROM zustudy_id_changes c
WHERE x.participant_one_id=c.user_id AND x.participant_one_student_id=c.old_id;
UPDATE public.league_matches x SET participant_two_student_id=c.new_id
FROM zustudy_id_changes c
WHERE x.participant_two_id=c.user_id AND x.participant_two_student_id=c.old_id;
UPDATE public.league_matches x SET winner_id=c.new_id
FROM zustudy_id_changes c
WHERE x.winner_id=c.old_id;
UPDATE public.league_rating_history x SET opponent_student_id=c.new_id
FROM zustudy_id_changes c
WHERE x.opponent_student_id=c.old_id;
UPDATE public.league_match_answers x SET participant_id=c.new_id
FROM zustudy_id_changes c
WHERE x.participant_id=c.old_id;
UPDATE public.league_opponent_response_events x SET participant_id=c.new_id
FROM zustudy_id_changes c
WHERE x.participant_id=c.old_id;

-- Some historical match summaries store student IDs as JSON object keys/values.
-- Rewrite only exact old identifiers; all score values stay unchanged.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT old_id,new_id FROM zustudy_id_changes LOOP
    UPDATE public.league_matches
    SET final_scores=replace(final_scores::text,r.old_id,r.new_id)::jsonb
    WHERE final_scores::text LIKE '%'||r.old_id||'%';
    UPDATE public.league_matches
    SET rating_changes=replace(rating_changes::text,r.old_id,r.new_id)::jsonb
    WHERE rating_changes::text LIKE '%'||r.old_id||'%';
    UPDATE public.league_match_results
    SET summary_payload=replace(summary_payload::text,r.old_id,r.new_id)::jsonb
    WHERE summary_payload::text LIKE '%'||r.old_id||'%';
  END LOOP;
END;
$$;

-- This migration does NOT touch auth.users IDs, user_subjects, timetables,
-- study sessions, ratings, wins/losses/draws, quiz_attempts or payment data.
COMMIT;
