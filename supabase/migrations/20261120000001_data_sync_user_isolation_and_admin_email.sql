-- =============================================================================
-- ZUSTUDY — Migration: 20261120000001_data_sync_user_isolation_and_admin_email.sql
-- Purpose:
--   1. Adds nullable `email` column on `public.profiles`, non-destructively
--      backfills missing emails from `auth.users`, and updates
--      `public.handle_new_auth_user()` to sync `email` + idempotently initialize
--      `gamification_profiles` without overwriting existing user data.
--   2. Creates admin-only SECURITY DEFINER RPC `public.get_admin_user_emails()`
--      strictly gated by `public.is_admin()` (raises SQLSTATE 42501 otherwise)
--      so the Admin Panel never displays "Email unavailable" for Google OAuth
--      or email/password accounts.
--   3. Creates idempotent SECURITY DEFINER RPCs:
--      - `public.record_knockout_match_result(...)` to atomically persist
--        completed 1v1 Knockout matches, `league_rating_history`, and
--        `league_profiles` (rating, tier, wins, losses, draws) strictly for
--        `auth.uid()`.
--      - `public.record_league_participation(...)` to idempotently persist
--        Weekly/Biweekly ZUSTUDY League participations strictly for `auth.uid()`.
--   4. Ensures verified admin read-only SELECT RLS policies across student
--      activity & competitive tables while keeping strict per-user isolation.
--
-- Safety Guarantees:
--   - 100% additive and idempotent.
--   - Zero DROP TABLE, TRUNCATE, DELETE, or destructive updates.
--   - Does not modify commerce kill switches or monetization settings.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Profile Email Support & Auth Provisioning Trigger Enhancement
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT;

-- Non-destructive backfill of missing profile emails from auth.users
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    UPDATE public.profiles p
    SET email = u.email,
        updated_at = now()
    FROM auth.users u
    WHERE p.id = u.id
      AND (p.email IS NULL OR BTRIM(p.email) = '')
      AND u.email IS NOT NULL
      AND BTRIM(u.email) <> '';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_display_name TEXT;
  v_avatar_url TEXT;
  v_email TEXT;
BEGIN
  v_email := NULLIF(BTRIM(COALESCE(NEW.email, '')), '');

  v_display_name := COALESCE(
    NULLIF(BTRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(BTRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(SPLIT_PART(COALESCE(v_email, ''), '@', 1), ''),
    'Student'
  );

  v_avatar_url := NULLIF(BTRIM(NEW.raw_user_meta_data->>'avatar_url'), '');

  -- Idempotently create base identity profile; only fill missing email on conflict
  INSERT INTO public.profiles (id, display_name, avatar_id, email)
  VALUES (NEW.id, v_display_name, v_avatar_url, v_email)
  ON CONFLICT (id) DO UPDATE
    SET email = COALESCE(NULLIF(BTRIM(public.profiles.email), ''), EXCLUDED.email),
        updated_at = now();

  -- Idempotently initialize academic profile shell without overwriting existing data
  INSERT INTO public.academic_profiles (user_id, onboarding_completed)
  VALUES (NEW.id, false)
  ON CONFLICT (user_id) DO NOTHING;

  -- Idempotently initialize default user preferences
  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  -- Idempotently initialize gamification profile shell without overwriting personalization
  INSERT INTO public.gamification_profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

CREATE OR REPLACE FUNCTION public.sync_auth_user_email_to_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email AND NEW.email IS NOT NULL AND BTRIM(NEW.email) <> '' THEN
    UPDATE public.profiles
    SET email = BTRIM(NEW.email),
        updated_at = now()
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_auth_user_email_to_profile() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_auth_user_email_to_profile() FROM anon;
REVOKE ALL ON FUNCTION public.sync_auth_user_email_to_profile() FROM authenticated;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_auth_user_email_to_profile();

-- ---------------------------------------------------------------------------
-- 2. Secure Admin-Only RPC for Student Email Resolution
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_user_emails()
RETURNS TABLE (user_id UUID, email TEXT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator privileges required to read user emails'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT u.id AS user_id, u.email::TEXT AS email
  FROM auth.users u;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_user_emails() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_user_emails() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_admin_user_emails() TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Idempotent 1v1 Knockout Match Result & Rating Persistence RPC
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_knockout_match_result(
  p_match_id UUID,
  p_participant_one_id UUID,
  p_participant_one_student_id TEXT,
  p_participant_two_id UUID DEFAULT NULL,
  p_virtual_opponent_id TEXT DEFAULT NULL,
  p_participant_two_student_id TEXT DEFAULT 'opponent',
  p_is_virtual_opponent BOOLEAN DEFAULT true,
  p_question_ids JSONB DEFAULT '[]'::jsonb,
  p_started_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  p_ends_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  p_ended_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  p_ended_reason TEXT DEFAULT 'all_answered',
  p_winner_id TEXT DEFAULT NULL,
  p_outcome TEXT DEFAULT 'draw',
  p_previous_rating INTEGER DEFAULT 400,
  p_new_rating INTEGER DEFAULT 400,
  p_change_amount INTEGER DEFAULT 0,
  p_previous_tier TEXT DEFAULT 'Learner',
  p_new_tier TEXT DEFAULT 'Learner',
  p_opponent_rating INTEGER DEFAULT 400,
  p_final_scores JSONB DEFAULT '{}'::jsonb,
  p_rating_changes JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_safe_virtual_id TEXT := NULL;
  v_safe_rating INTEGER := GREATEST(0, COALESCE(p_new_rating, 400));
  v_safe_tier TEXT := public.calculate_league_tier(v_safe_rating);
  v_safe_reason TEXT;
  v_safe_outcome TEXT;
  v_inserted_history INTEGER := 0;
BEGIN
  IF v_uid IS NULL OR v_uid <> p_participant_one_id THEN
    RAISE EXCEPTION 'Forbidden: can only record 1v1 knockout results for the authenticated user'
      USING ERRCODE = '42501';
  END IF;

  v_safe_reason := CASE
    WHEN p_ended_reason IN ('timer_expired', 'all_answered', 'early_knockout', 'forfeit')
      THEN p_ended_reason
    ELSE 'all_answered'
  END;

  v_safe_outcome := CASE
    WHEN p_outcome IN ('win', 'loss', 'draw') THEN p_outcome
    ELSE 'draw'
  END;

  -- Only populate FK virtual_opponent_id if referenced row exists in virtual_opponents
  IF p_virtual_opponent_id IS NOT NULL THEN
    SELECT id INTO v_safe_virtual_id
    FROM public.virtual_opponents
    WHERE id = p_virtual_opponent_id
    LIMIT 1;
  END IF;

  -- Ensure league_profiles row exists for this user without overwriting existing identity
  INSERT INTO public.league_profiles (
    user_id,
    student_id,
    rating,
    tier,
    wins,
    losses,
    draws
  )
  VALUES (
    v_uid,
    COALESCE(NULLIF(BTRIM(p_participant_one_student_id), ''), 'student_' || LEFT(v_uid::TEXT, 8)),
    400,
    'Learner',
    0,
    0,
    0
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Persist match record idempotently
  INSERT INTO public.league_matches (
    id,
    participant_one_id,
    participant_one_student_id,
    participant_two_id,
    virtual_opponent_id,
    participant_two_student_id,
    is_virtual_opponent,
    question_ids,
    status,
    started_at,
    ends_at,
    ended_at,
    ended_reason,
    winner_id,
    final_scores,
    rating_changes
  )
  VALUES (
    p_match_id,
    v_uid,
    COALESCE(NULLIF(BTRIM(p_participant_one_student_id), ''), 'student_' || LEFT(v_uid::TEXT, 8)),
    CASE WHEN p_is_virtual_opponent THEN NULL ELSE p_participant_two_id END,
    v_safe_virtual_id,
    COALESCE(NULLIF(BTRIM(p_participant_two_student_id), ''), 'opponent'),
    COALESCE(p_is_virtual_opponent, true),
    COALESCE(p_question_ids, '[]'::jsonb),
    'completed',
    COALESCE(p_started_at, timezone('utc', now())),
    COALESCE(p_ends_at, timezone('utc', now())),
    COALESCE(p_ended_at, timezone('utc', now())),
    v_safe_reason,
    p_winner_id,
    COALESCE(p_final_scores, '{}'::jsonb),
    COALESCE(p_rating_changes, '{}'::jsonb)
  )
  ON CONFLICT (id) DO NOTHING;

  -- Record rating history idempotently (UNIQUE(user_id, match_id))
  INSERT INTO public.league_rating_history (
    user_id,
    match_id,
    previous_rating,
    new_rating,
    change_amount,
    previous_tier,
    new_tier,
    outcome,
    opponent_student_id,
    opponent_rating
  )
  VALUES (
    v_uid,
    p_match_id,
    GREATEST(0, COALESCE(p_previous_rating, 400)),
    v_safe_rating,
    COALESCE(p_change_amount, 0),
    COALESCE(NULLIF(BTRIM(p_previous_tier), ''), 'Learner'),
    v_safe_tier,
    v_safe_outcome,
    COALESCE(NULLIF(BTRIM(p_participant_two_student_id), ''), 'opponent'),
    GREATEST(0, COALESCE(p_opponent_rating, 400))
  )
  ON CONFLICT (user_id, match_id) DO NOTHING;

  GET DIAGNOSTICS v_inserted_history = ROW_COUNT;

  -- Only update rating & W/L/D counters once per (user_id, match_id)
  IF v_inserted_history > 0 THEN
    UPDATE public.league_profiles
    SET rating = v_safe_rating,
        tier = v_safe_tier,
        wins = wins + CASE WHEN v_safe_outcome = 'win' THEN 1 ELSE 0 END,
        losses = losses + CASE WHEN v_safe_outcome = 'loss' THEN 1 ELSE 0 END,
        draws = draws + CASE WHEN v_safe_outcome = 'draw' THEN 1 ELSE 0 END,
        updated_at = timezone('utc', now())
    WHERE user_id = v_uid;
  END IF;

  RETURN jsonb_build_object(
    'applied', v_inserted_history > 0,
    'rating', v_safe_rating,
    'tier', v_safe_tier
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_knockout_match_result(
  UUID, UUID, TEXT, UUID, TEXT, TEXT, BOOLEAN, JSONB, TIMESTAMPTZ, TIMESTAMPTZ,
  TIMESTAMPTZ, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, TEXT, TEXT, INTEGER,
  JSONB, JSONB
) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_knockout_match_result(
  UUID, UUID, TEXT, UUID, TEXT, TEXT, BOOLEAN, JSONB, TIMESTAMPTZ, TIMESTAMPTZ,
  TIMESTAMPTZ, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, TEXT, TEXT, INTEGER,
  JSONB, JSONB
) FROM anon;
GRANT EXECUTE ON FUNCTION public.record_knockout_match_result(
  UUID, UUID, TEXT, UUID, TEXT, TEXT, BOOLEAN, JSONB, TIMESTAMPTZ, TIMESTAMPTZ,
  TIMESTAMPTZ, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, TEXT, TEXT, INTEGER,
  JSONB, JSONB
) TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. Idempotent Weekly / Biweekly League Participation Persistence RPC
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_league_participation(
  p_id UUID,
  p_season_id TEXT,
  p_season_type TEXT,
  p_season_number INTEGER,
  p_season_title TEXT,
  p_season_start_at TIMESTAMPTZ,
  p_season_end_at TIMESTAMPTZ,
  p_season_question_ids JSONB,
  p_user_id UUID,
  p_student_id TEXT,
  p_league_tier TEXT,
  p_attempt_status TEXT,
  p_quiz_attempt_id TEXT DEFAULT NULL,
  p_score NUMERIC DEFAULT 0,
  p_correct_count INTEGER DEFAULT 0,
  p_incorrect_count INTEGER DEFAULT 0,
  p_unanswered_count INTEGER DEFAULT 40,
  p_completion_time_ms INTEGER DEFAULT 0,
  p_responses JSONB DEFAULT '{}'::jsonb,
  p_started_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  p_submitted_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_safe_type TEXT := CASE WHEN p_season_type = 'biweekly' THEN 'biweekly' ELSE 'weekly' END;
  v_safe_status TEXT := CASE WHEN p_attempt_status = 'submitted' THEN 'submitted' ELSE 'in_progress' END;
  v_safe_start TIMESTAMPTZ := COALESCE(p_season_start_at, timezone('utc', now()));
  v_safe_end TIMESTAMPTZ := GREATEST(
    COALESCE(p_season_end_at, v_safe_start + INTERVAL '7 days'),
    v_safe_start + INTERVAL '1 hour'
  );
BEGIN
  IF v_uid IS NULL OR v_uid <> p_user_id THEN
    RAISE EXCEPTION 'Forbidden: can only record league participation for the authenticated user'
      USING ERRCODE = '42501';
  END IF;

  -- Bootstrap the referenced league season if not yet present in Supabase (non-destructive)
  INSERT INTO public.league_seasons (
    id,
    type,
    season_number,
    title,
    start_at,
    end_at,
    status,
    question_ids
  )
  VALUES (
    p_season_id,
    v_safe_type,
    GREATEST(1, COALESCE(p_season_number, 1)),
    COALESCE(NULLIF(BTRIM(p_season_title), ''), 'ZUSTUDY League Season'),
    v_safe_start,
    v_safe_end,
    'active',
    COALESCE(p_season_question_ids, '[]'::jsonb)
  )
  ON CONFLICT DO NOTHING;

  INSERT INTO public.league_participations (
    id,
    season_id,
    user_id,
    student_id,
    league_tier,
    attempt_status,
    quiz_attempt_id,
    score,
    correct_count,
    incorrect_count,
    unanswered_count,
    completion_time_ms,
    responses,
    started_at,
    submitted_at
  )
  VALUES (
    COALESCE(p_id, gen_random_uuid()),
    p_season_id,
    v_uid,
    COALESCE(NULLIF(BTRIM(p_student_id), ''), 'student_' || LEFT(v_uid::TEXT, 8)),
    COALESCE(NULLIF(BTRIM(p_league_tier), ''), 'Learner'),
    v_safe_status,
    p_quiz_attempt_id,
    COALESCE(p_score, 0),
    GREATEST(0, LEAST(40, COALESCE(p_correct_count, 0))),
    GREATEST(0, LEAST(40, COALESCE(p_incorrect_count, 0))),
    GREATEST(0, LEAST(40, COALESCE(p_unanswered_count, 40))),
    GREATEST(0, COALESCE(p_completion_time_ms, 0)),
    COALESCE(p_responses, '{}'::jsonb),
    COALESCE(p_started_at, timezone('utc', now())),
    p_submitted_at
  )
  ON CONFLICT (season_id, user_id) DO UPDATE
    SET league_tier = EXCLUDED.league_tier,
        attempt_status = CASE
          WHEN public.league_participations.attempt_status = 'submitted' THEN 'submitted'
          ELSE EXCLUDED.attempt_status
        END,
        score = CASE
          WHEN public.league_participations.attempt_status = 'submitted' THEN public.league_participations.score
          ELSE EXCLUDED.score
        END,
        correct_count = CASE
          WHEN public.league_participations.attempt_status = 'submitted' THEN public.league_participations.correct_count
          ELSE EXCLUDED.correct_count
        END,
        incorrect_count = CASE
          WHEN public.league_participations.attempt_status = 'submitted' THEN public.league_participations.incorrect_count
          ELSE EXCLUDED.incorrect_count
        END,
        unanswered_count = CASE
          WHEN public.league_participations.attempt_status = 'submitted' THEN public.league_participations.unanswered_count
          ELSE EXCLUDED.unanswered_count
        END,
        completion_time_ms = CASE
          WHEN public.league_participations.attempt_status = 'submitted' THEN public.league_participations.completion_time_ms
          ELSE EXCLUDED.completion_time_ms
        END,
        responses = CASE
          WHEN public.league_participations.attempt_status = 'submitted' THEN public.league_participations.responses
          ELSE EXCLUDED.responses
        END,
        submitted_at = COALESCE(public.league_participations.submitted_at, EXCLUDED.submitted_at);

  RETURN jsonb_build_object(
    'saved', true,
    'season_id', p_season_id,
    'attempt_status', v_safe_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_league_participation(
  UUID, TEXT, TEXT, INTEGER, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, JSONB, UUID, TEXT,
  TEXT, TEXT, TEXT, NUMERIC, INTEGER, INTEGER, INTEGER, INTEGER, JSONB,
  TIMESTAMPTZ, TIMESTAMPTZ
) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_league_participation(
  UUID, TEXT, TEXT, INTEGER, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, JSONB, UUID, TEXT,
  TEXT, TEXT, TEXT, NUMERIC, INTEGER, INTEGER, INTEGER, INTEGER, JSONB,
  TIMESTAMPTZ, TIMESTAMPTZ
) FROM anon;
GRANT EXECUTE ON FUNCTION public.record_league_participation(
  UUID, TEXT, TEXT, INTEGER, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, JSONB, UUID, TEXT,
  TEXT, TEXT, TEXT, NUMERIC, INTEGER, INTEGER, INTEGER, INTEGER, JSONB,
  TIMESTAMPTZ, TIMESTAMPTZ
) TO authenticated;

-- ---------------------------------------------------------------------------
-- 5. Admin Read-Only SELECT RLS Policies (Preserving Strict Student Isolation)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS xp_transactions_admin_select ON public.xp_transactions;
CREATE POLICY xp_transactions_admin_select
  ON public.xp_transactions FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS gamification_profiles_admin_select ON public.gamification_profiles;
CREATE POLICY gamification_profiles_admin_select
  ON public.gamification_profiles FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS iq_arena_personal_bests_admin_select ON public.iq_arena_personal_bests;
CREATE POLICY iq_arena_personal_bests_admin_select
  ON public.iq_arena_personal_bests FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS study_rooms_admin_select ON public.study_rooms;
CREATE POLICY study_rooms_admin_select
  ON public.study_rooms FOR SELECT
  TO authenticated
  USING (public.is_admin());

COMMIT;
