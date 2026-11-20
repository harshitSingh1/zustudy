-- =============================================================================
-- ZUSTUDY — Migration: 20261120000002_production_persistence_tour_league_and_admin_reconciliation.sql
-- Purpose:
--   1. Reconciles extended academic_profiles & user_subjects columns cleanly
--      (ADD COLUMN IF NOT EXISTS) so profile & subject syncs never fail with PGRST204.
--   2. Ensures profiles.email exists, non-destructively backfills missing emails
--      from auth.users, and guarantees admin-only get_admin_user_emails() RPC.
--   3. Ensures user_tour_progress table, composite uniqueness, indexes, and RLS
--      (including DELETE own & admin read-only) exist for persistent website tours.
--   4. Hardens public.record_league_participation(...) so it resolves the
--      canonical season_id by id OR (type, season_number) before inserting into
--      league_participations — preventing FK 23503 errors and guaranteeing that
--      multiple student accounts always converge on the exact same shared season
--      leaderboard.
--   5. Reconciles shared authenticated leaderboard SELECT policies on
--      league_profiles, league_seasons, and league_participations.
--   6. Reconciles verified admin read-only SELECT RLS policies across all
--      student activity, gamification, tour, and league tables without weakening
--      per-user isolation.
--
-- Safety Guarantees:
--   - 100% additive and idempotent.
--   - Zero DROP TABLE, TRUNCATE, DELETE, or destructive bulk updates.
--   - Never modifies paid commerce kill switches or monetization settings.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Reconcile Extended Academic Profile & Subject Columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.academic_profiles
  ADD COLUMN IF NOT EXISTS daily_available_min_minutes INTEGER DEFAULT 180,
  ADD COLUMN IF NOT EXISTS daily_available_max_minutes INTEGER DEFAULT 240,
  ADD COLUMN IF NOT EXISTS canonical_daily_goal_minutes INTEGER DEFAULT 210,
  ADD COLUMN IF NOT EXISTS weekly_goal_minutes INTEGER DEFAULT 1470;

ALTER TABLE public.user_subjects
  ADD COLUMN IF NOT EXISTS target_source TEXT DEFAULT 'exam_preset';

-- ---------------------------------------------------------------------------
-- 2. Reconcile profiles.email & Admin Email Resolution RPC
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    UPDATE public.profiles p
    SET email = BTRIM(u.email),
        updated_at = now()
    FROM auth.users u
    WHERE p.id = u.id
      AND (p.email IS NULL OR BTRIM(p.email) = '')
      AND u.email IS NOT NULL
      AND BTRIM(u.email) <> '';
  END IF;
END;
$$;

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
-- 3. Reconcile Website Tour Progress Persistence Table & RLS
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_tour_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tour_key TEXT NOT NULL,
  tour_version INTEGER NOT NULL DEFAULT 1 CHECK (tour_version >= 1),
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'skipped')),
  current_step_id TEXT DEFAULT NULL,
  started_at TIMESTAMPTZ DEFAULT NULL,
  completed_at TIMESTAMPTZ DEFAULT NULL,
  skipped_at TIMESTAMPTZ DEFAULT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_tour_progress_unique_user_tour_version UNIQUE (user_id, tour_key, tour_version)
);

CREATE INDEX IF NOT EXISTS idx_user_tour_progress_user_id
  ON public.user_tour_progress(user_id);

CREATE INDEX IF NOT EXISTS idx_user_tour_progress_tour_key
  ON public.user_tour_progress(tour_key);

ALTER TABLE public.user_tour_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own tour progress" ON public.user_tour_progress;
CREATE POLICY "Users can view own tour progress"
  ON public.user_tour_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own tour progress" ON public.user_tour_progress;
CREATE POLICY "Users can insert own tour progress"
  ON public.user_tour_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own tour progress" ON public.user_tour_progress;
CREATE POLICY "Users can update own tour progress"
  ON public.user_tour_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own tour progress" ON public.user_tour_progress;
CREATE POLICY "Users can delete own tour progress"
  ON public.user_tour_progress
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all tour progress for analytics" ON public.user_tour_progress;
DROP POLICY IF EXISTS user_tour_progress_admin_select ON public.user_tour_progress;
CREATE POLICY user_tour_progress_admin_select
  ON public.user_tour_progress
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Canonical Season Reconciliation in public.record_league_participation(...)
-- ---------------------------------------------------------------------------
-- Fixes edge case where two clients generate different season_id strings for
-- the same (type, season_number): resolves canonical existing season_id first
-- so ON CONFLICT (type, season_number) never causes an FK 23503 failure on
-- league_participations and both accounts appear on the exact same leaderboard.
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
  v_safe_season_number INTEGER := GREATEST(1, COALESCE(p_season_number, 1));
  v_safe_status TEXT := CASE WHEN p_attempt_status = 'submitted' THEN 'submitted' ELSE 'in_progress' END;
  v_safe_start TIMESTAMPTZ := COALESCE(p_season_start_at, timezone('utc', now()));
  v_safe_end TIMESTAMPTZ := GREATEST(
    COALESCE(p_season_end_at, v_safe_start + INTERVAL '7 days'),
    v_safe_start + INTERVAL '1 hour'
  );
  v_canonical_season_id TEXT;
BEGIN
  IF v_uid IS NULL OR v_uid <> p_user_id THEN
    RAISE EXCEPTION 'Forbidden: can only record league participation for the authenticated user'
      USING ERRCODE = '42501';
  END IF;

  -- Step A: Look up canonical season by id OR (type, season_number)
  SELECT ls.id
  INTO v_canonical_season_id
  FROM public.league_seasons ls
  WHERE ls.id = p_season_id
     OR (ls.type = v_safe_type AND ls.season_number = v_safe_season_number)
  ORDER BY CASE WHEN ls.id = p_season_id THEN 0 ELSE 1 END
  LIMIT 1;

  -- Step B: If no canonical season exists yet, bootstrap it non-destructively
  IF v_canonical_season_id IS NULL THEN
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
      v_safe_season_number,
      COALESCE(NULLIF(BTRIM(p_season_title), ''), 'ZUSTUDY League Season'),
      v_safe_start,
      v_safe_end,
      'active',
      COALESCE(p_season_question_ids, '[]'::jsonb)
    )
    ON CONFLICT DO NOTHING;

    -- Re-read canonical season_id in case a concurrent insert won the race
    SELECT ls.id
    INTO v_canonical_season_id
    FROM public.league_seasons ls
    WHERE ls.id = p_season_id
       OR (ls.type = v_safe_type AND ls.season_number = v_safe_season_number)
    ORDER BY CASE WHEN ls.id = p_season_id THEN 0 ELSE 1 END
    LIMIT 1;
  END IF;

  IF v_canonical_season_id IS NULL THEN
    RAISE EXCEPTION 'Unable to resolve canonical league season for % #%', v_safe_type, v_safe_season_number;
  END IF;

  -- Step C: Upsert participation strictly against v_canonical_season_id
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
    v_canonical_season_id,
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
    'season_id', v_canonical_season_id,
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
-- 5. Shared Leaderboard Read Policies (Cross-Account Non-PII Standings)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.league_profiles') IS NOT NULL THEN
    ALTER TABLE public.league_profiles ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS league_profiles_select_authenticated ON public.league_profiles;
    CREATE POLICY league_profiles_select_authenticated
      ON public.league_profiles FOR SELECT
      TO authenticated
      USING (true);
  END IF;

  IF to_regclass('public.league_seasons') IS NOT NULL THEN
    ALTER TABLE public.league_seasons ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS league_seasons_select_authenticated ON public.league_seasons;
    CREATE POLICY league_seasons_select_authenticated
      ON public.league_seasons FOR SELECT
      TO authenticated
      USING (true);
  END IF;

  IF to_regclass('public.league_participations') IS NOT NULL THEN
    ALTER TABLE public.league_participations ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS league_participations_select_submitted_or_own ON public.league_participations;
    CREATE POLICY league_participations_select_submitted_or_own
      ON public.league_participations FOR SELECT
      TO authenticated
      USING (attempt_status = 'submitted' OR auth.uid() = user_id OR public.is_admin());
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- 6. Reconcile Verified Admin Read-Only SELECT RLS Policies Across All Tables
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_table TEXT;
  v_policy TEXT;
  v_tables TEXT[] := ARRAY[
    'profiles',
    'academic_profiles',
    'user_subjects',
    'user_subject_topics',
    'timetable_blocks',
    'study_sessions',
    'quiz_attempts',
    'study_goals',
    'xp_transactions',
    'gamification_profiles',
    'league_profiles',
    'league_matches',
    'league_participations',
    'league_seasons',
    'iq_arena_personal_bests',
    'user_tour_progress',
    'study_rooms'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF to_regclass('public.' || v_table) IS NOT NULL THEN
      v_policy := v_table || '_admin_select';
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_policy, v_table);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_admin())',
        v_policy,
        v_table
      );
    END IF;
  END LOOP;
END;
$$;

COMMIT;
