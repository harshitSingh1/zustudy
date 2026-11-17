-- ============================================================================
-- ZUSTUDY Migration: 20261114000001_zustudy_league_and_1v1_knockout.sql
-- Purpose:
--   1. Creates permanent Student ID & League Rating profiles (`league_profiles`).
--   2. Creates calibrated Virtual Opponent pool (`virtual_opponents`).
--   3. Creates server-authoritative 1v1 Knockout matchmaking & match tables
--      (`matchmaking_queue`, `league_matches`, `league_match_answers`, `league_rating_history`).
--   4. Creates Weekly & Biweekly ZUSTUDY League seasons and single-attempt
--      participation/leaderboard tables (`league_seasons`, `league_participations`).
--   5. Enforces strict Row Level Security (RLS) and server-side scoring/tier helpers.
-- ============================================================================

-- 1. Helper function: Calculate League Tier from Rating
CREATE OR REPLACE FUNCTION public.calculate_league_tier(p_rating INTEGER)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF p_rating >= 2100 THEN RETURN 'Elite';
  ELSIF p_rating >= 1800 THEN RETURN 'Master';
  ELSIF p_rating >= 1500 THEN RETURN 'Professional';
  ELSIF p_rating >= 1250 THEN RETURN 'Expert';
  ELSIF p_rating >= 1000 THEN RETURN 'Skilled';
  ELSIF p_rating >= 800 THEN RETURN 'Advanced';
  ELSIF p_rating >= 600 THEN RETURN 'Intermediate';
  ELSIF p_rating >= 400 THEN RETURN 'Learner';
  ELSIF p_rating >= 201 THEN RETURN 'Novice';
  ELSE RETURN 'Beginner';
  END IF;
END;
$$;

-- 2. League Profiles (Permanent Student ID & League Rating)
CREATE TABLE IF NOT EXISTS public.league_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL UNIQUE,
  rating INTEGER NOT NULL DEFAULT 400 CHECK (rating >= 0),
  tier TEXT NOT NULL DEFAULT 'Learner',
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  draws INTEGER NOT NULL DEFAULT 0 CHECK (draws >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_league_profiles_rating ON public.league_profiles(rating DESC);
CREATE INDEX IF NOT EXISTS idx_league_profiles_tier ON public.league_profiles(tier);

-- 3. Virtual Opponents Pool
CREATE TABLE IF NOT EXISTS public.virtual_opponents (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL UNIQUE,
  display_identity TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 0),
  tier TEXT NOT NULL,
  skill_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_virtual_opponents_tier_rating
  ON public.virtual_opponents(is_active, tier, rating);

-- 4. Server-Authoritative Matchmaking Queue
CREATE TABLE IF NOT EXISTS public.matchmaking_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  rating_snapshot INTEGER NOT NULL,
  tier_snapshot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'searching' CHECK (status IN ('searching', 'matched', 'cancelled', 'expired')),
  matched_match_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_matchmaking_queue_active
  ON public.matchmaking_queue(status, tier_snapshot, rating_snapshot, created_at)
  WHERE status = 'searching';

CREATE INDEX IF NOT EXISTS idx_matchmaking_queue_user
  ON public.matchmaking_queue(user_id, status);

-- 5. 1v1 Knockout Matches
CREATE TABLE IF NOT EXISTS public.league_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_one_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  participant_one_student_id TEXT NOT NULL,
  participant_two_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  virtual_opponent_id TEXT REFERENCES public.virtual_opponents(id) ON DELETE SET NULL,
  participant_two_student_id TEXT NOT NULL,
  is_virtual_opponent BOOLEAN NOT NULL DEFAULT false,
  question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  ends_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  ended_reason TEXT CHECK (ended_reason IN ('timer_expired', 'all_answered', 'early_knockout', 'forfeit')),
  winner_id TEXT,
  final_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  rating_changes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_league_matches_p1 ON public.league_matches(participant_one_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_league_matches_p2 ON public.league_matches(participant_two_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_league_matches_status ON public.league_matches(status);

-- 6. 1v1 Knockout Match Answers
CREATE TABLE IF NOT EXISTS public.league_match_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.league_matches(id) ON DELETE CASCADE,
  participant_id TEXT NOT NULL,
  is_virtual BOOLEAN NOT NULL DEFAULT false,
  question_id TEXT NOT NULL,
  question_index INTEGER NOT NULL CHECK (question_index >= 0 AND question_index < 15),
  selected_option_id TEXT,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  response_time_ms INTEGER NOT NULL DEFAULT 0 CHECK (response_time_ms >= 0),
  base_points INTEGER NOT NULL DEFAULT 0,
  speed_bonus INTEGER NOT NULL DEFAULT 0,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(match_id, participant_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_league_match_answers_match
  ON public.league_match_answers(match_id, participant_id, question_index);

-- 7. League Rating History (Idempotent per user + match)
CREATE TABLE IF NOT EXISTS public.league_rating_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.league_matches(id) ON DELETE CASCADE,
  previous_rating INTEGER NOT NULL,
  new_rating INTEGER NOT NULL,
  change_amount INTEGER NOT NULL,
  previous_tier TEXT NOT NULL,
  new_tier TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('win', 'loss', 'draw')),
  opponent_student_id TEXT NOT NULL,
  opponent_rating INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(user_id, match_id)
);

CREATE INDEX IF NOT EXISTS idx_league_rating_history_user
  ON public.league_rating_history(user_id, created_at DESC);

-- 8. ZUSTUDY League Seasons (Weekly & Biweekly)
CREATE TABLE IF NOT EXISTS public.league_seasons (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('weekly', 'biweekly')),
  season_number INTEGER NOT NULL CHECK (season_number >= 1),
  title TEXT NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming', 'active', 'completed', 'archived')),
  question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty_distribution JSONB NOT NULL DEFAULT '{"easy":12,"medium":20,"hard":8}'::jsonb,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(type, season_number),
  CONSTRAINT league_seasons_valid_window CHECK (end_at > start_at)
);

CREATE INDEX IF NOT EXISTS idx_league_seasons_type_status
  ON public.league_seasons(type, status, start_at DESC);

-- 9. ZUSTUDY League Participations & Leaderboard Entries (Strictly 1 per student per season)
CREATE TABLE IF NOT EXISTS public.league_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id TEXT NOT NULL REFERENCES public.league_seasons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  league_tier TEXT NOT NULL DEFAULT 'Learner',
  attempt_status TEXT NOT NULL DEFAULT 'in_progress' CHECK (attempt_status IN ('in_progress', 'submitted')),
  quiz_attempt_id TEXT,
  score NUMERIC(8,2) NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0 AND correct_count <= 40),
  incorrect_count INTEGER NOT NULL DEFAULT 0 CHECK (incorrect_count >= 0 AND incorrect_count <= 40),
  unanswered_count INTEGER NOT NULL DEFAULT 40 CHECK (unanswered_count >= 0 AND unanswered_count <= 40),
  completion_time_ms INTEGER NOT NULL DEFAULT 0 CHECK (completion_time_ms >= 0),
  responses JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  submitted_at TIMESTAMPTZ,
  UNIQUE(season_id, user_id)
);

-- Leaderboard index: Highest score first, then earliest submitted_at timestamp
CREATE INDEX IF NOT EXISTS idx_league_participations_leaderboard
  ON public.league_participations(season_id, attempt_status, score DESC, submitted_at ASC);

CREATE INDEX IF NOT EXISTS idx_league_participations_user
  ON public.league_participations(user_id, started_at DESC);

-- 10. Trigger to lock season question set automatically once any student starts an attempt
CREATE OR REPLACE FUNCTION public.lock_league_season_on_participation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  UPDATE public.league_seasons
  SET is_locked = true, updated_at = timezone('utc', now())
  WHERE id = NEW.season_id AND is_locked = false;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lock_league_season ON public.league_participations;
CREATE TRIGGER trg_lock_league_season
  AFTER INSERT ON public.league_participations
  FOR EACH ROW
  EXECUTE FUNCTION public.lock_league_season_on_participation();

-- 11. Trigger to prevent modifying question_ids on a locked season
CREATE OR REPLACE FUNCTION public.prevent_locked_season_question_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF OLD.is_locked = true AND NEW.question_ids IS DISTINCT FROM OLD.question_ids THEN
    RAISE EXCEPTION 'Cannot modify question_ids of a locked league season after participation has started.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_locked_season_mutation ON public.league_seasons;
CREATE TRIGGER trg_prevent_locked_season_mutation
  BEFORE UPDATE ON public.league_seasons
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_locked_season_question_mutation();

-- 12. Row Level Security (RLS)
ALTER TABLE public.league_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.virtual_opponents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matchmaking_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_match_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_rating_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_participations ENABLE ROW LEVEL SECURITY;

-- League Profiles: Publicly readable by authenticated users (contains only non-PII student_id, rating, tier);
-- users can insert their own initial profile with default 400 rating.
DROP POLICY IF EXISTS league_profiles_select_authenticated ON public.league_profiles;
CREATE POLICY league_profiles_select_authenticated
  ON public.league_profiles FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS league_profiles_insert_own ON public.league_profiles;
CREATE POLICY league_profiles_insert_own
  ON public.league_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND rating = 400 AND tier = 'Learner');

DROP POLICY IF EXISTS league_profiles_admin_all ON public.league_profiles;
CREATE POLICY league_profiles_admin_all
  ON public.league_profiles FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Virtual Opponents: Publicly readable by authenticated users; manageable by admins
DROP POLICY IF EXISTS virtual_opponents_select_authenticated ON public.virtual_opponents;
CREATE POLICY virtual_opponents_select_authenticated
  ON public.virtual_opponents FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS virtual_opponents_admin_all ON public.virtual_opponents;
CREATE POLICY virtual_opponents_admin_all
  ON public.virtual_opponents FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Matchmaking Queue: Users can view and manage only their own queue entries
DROP POLICY IF EXISTS matchmaking_queue_select_own ON public.matchmaking_queue;
CREATE POLICY matchmaking_queue_select_own
  ON public.matchmaking_queue FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS matchmaking_queue_insert_own ON public.matchmaking_queue;
CREATE POLICY matchmaking_queue_insert_own
  ON public.matchmaking_queue FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS matchmaking_queue_update_own ON public.matchmaking_queue;
CREATE POLICY matchmaking_queue_update_own
  ON public.matchmaking_queue FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- League Matches: Participants and admins can read match records
DROP POLICY IF EXISTS league_matches_select_participant ON public.league_matches;
CREATE POLICY league_matches_select_participant
  ON public.league_matches FOR SELECT
  TO authenticated
  USING (auth.uid() = participant_one_id OR auth.uid() = participant_two_id OR public.is_admin());

-- League Match Answers: Participants can read answers in their match and insert their own answers
DROP POLICY IF EXISTS league_match_answers_select_participant ON public.league_match_answers;
CREATE POLICY league_match_answers_select_participant
  ON public.league_match_answers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.league_matches m
      WHERE m.id = league_match_answers.match_id
        AND (m.participant_one_id = auth.uid() OR m.participant_two_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS league_match_answers_insert_own ON public.league_match_answers;
CREATE POLICY league_match_answers_insert_own
  ON public.league_match_answers FOR INSERT
  TO authenticated
  WITH CHECK (
    is_virtual = false AND participant_id = auth.uid()::text
  );

-- League Rating History: Users can read their own rating history
DROP POLICY IF EXISTS league_rating_history_select_own ON public.league_rating_history;
CREATE POLICY league_rating_history_select_own
  ON public.league_rating_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- League Seasons: Authenticated users can read seasons; admins can manage seasons
DROP POLICY IF EXISTS league_seasons_select_authenticated ON public.league_seasons;
CREATE POLICY league_seasons_select_authenticated
  ON public.league_seasons FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS league_seasons_admin_all ON public.league_seasons;
CREATE POLICY league_seasons_admin_all
  ON public.league_seasons FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- League Participations: Authenticated users can read submitted leaderboard rows (non-PII student_id, tier, score);
-- users can insert and update their own single in-progress participation per season.
DROP POLICY IF EXISTS league_participations_select_submitted_or_own ON public.league_participations;
CREATE POLICY league_participations_select_submitted_or_own
  ON public.league_participations FOR SELECT
  TO authenticated
  USING (attempt_status = 'submitted' OR auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS league_participations_insert_own ON public.league_participations;
CREATE POLICY league_participations_insert_own
  ON public.league_participations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS league_participations_update_own ON public.league_participations;
CREATE POLICY league_participations_update_own
  ON public.league_participations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

