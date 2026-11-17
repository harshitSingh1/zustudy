-- ============================================================================
-- ZUSTUDY Migration: 20261114000002_league_question_banks_and_match_lifecycle.sql
-- Purpose:
--   1. Adds 3 strictly isolated League Question Banks (`knockout_1v1`,
--      `weekly_league`, `biweekly_league`) completely separated from Subject MCQs.
--   2. Adds normalized question, bilingual translation, 4-option, upload batch,
--      scheduled batch, season snapshot, match participant, virtual opponent
--      response event, match result, and season leaderboard tables.
--   3. Non-destructively extends `matchmaking_queue`, `league_matches`, and
--      `league_seasons` with idempotency, 10-state lifecycle, countdown timing,
--      and single-execution finalization locking.
--   4. Enforces strict RLS hiding `correct_option` from students until match /
--      season completion, plus SECURITY DEFINER RPCs for matchmaking, answer
--      submission, finalization, and scheduled season rotation.
-- ============================================================================

-- 1. Independent League Question Banks
CREATE TABLE IF NOT EXISTS public.league_question_banks (
  id TEXT PRIMARY KEY CHECK (id IN ('knockout_1v1', 'weekly_league', 'biweekly_league')),
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  default_question_count INTEGER NOT NULL CHECK (default_question_count > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.league_question_banks (id, display_name, description, default_question_count)
VALUES
  ('knockout_1v1', '1v1 Knockout Question Bank', 'Dedicated Speed Maths bank strictly isolated from Subject MCQs.', 15),
  ('weekly_league', 'Weekly League Question Bank', 'Independent 7-day 40-MCQ season competition bank.', 40),
  ('biweekly_league', 'Biweekly League Question Bank', 'Independent 14-day 40-MCQ season competition bank.', 40)
ON CONFLICT (id) DO NOTHING;

-- 2. Bulk Upload Batches (Audit & Duplicate Prevention)
CREATE TABLE IF NOT EXISTS public.league_upload_batches (
  id TEXT PRIMARY KEY,
  bank_id TEXT NOT NULL REFERENCES public.league_question_banks(id) ON DELETE CASCADE,
  format TEXT NOT NULL CHECK (format IN ('json', 'csv', 'xlsx')),
  file_name TEXT NOT NULL,
  file_checksum TEXT NOT NULL,
  total_records INTEGER NOT NULL DEFAULT 0 CHECK (total_records >= 0),
  imported_count INTEGER NOT NULL DEFAULT 0 CHECK (imported_count >= 0),
  rejected_count INTEGER NOT NULL DEFAULT 0 CHECK (rejected_count >= 0),
  validation_status TEXT NOT NULL DEFAULT 'verified' CHECK (validation_status IN ('verified', 'partial_warnings', 'rejected')),
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  uploaded_by_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(bank_id, file_checksum)
);

CREATE INDEX IF NOT EXISTS idx_league_upload_batches_bank_created
  ON public.league_upload_batches(bank_id, created_at DESC);

-- 3. Scheduled Content Rotation Batches (Weekly / Biweekly 40-MCQ Sets)
CREATE TABLE IF NOT EXISTS public.league_scheduled_batches (
  id TEXT PRIMARY KEY,
  bank_id TEXT NOT NULL REFERENCES public.league_question_banks(id) ON DELETE CASCADE CHECK (bank_id IN ('weekly_league', 'biweekly_league')),
  season_type TEXT NOT NULL CHECK (season_type IN ('weekly', 'biweekly')),
  season_number INTEGER NOT NULL CHECK (season_number >= 1),
  title TEXT NOT NULL,
  question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  scheduled_at TIMESTAMPTZ NOT NULL,
  season_start_at TIMESTAMPTZ NOT NULL,
  season_end_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'activated', 'cancelled')),
  activated_season_id TEXT REFERENCES public.league_seasons(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT league_scheduled_batches_valid_window CHECK (season_end_at > season_start_at),
  CONSTRAINT league_scheduled_batches_exact_40 CHECK (jsonb_array_length(question_ids) = 40)
);

CREATE INDEX IF NOT EXISTS idx_league_scheduled_batches_due
  ON public.league_scheduled_batches(status, scheduled_at ASC);

-- 4. Independent League Questions (strictly separate from public.questions)
CREATE TABLE IF NOT EXISTS public.league_questions (
  id TEXT PRIMARY KEY,
  bank_id TEXT NOT NULL REFERENCES public.league_question_banks(id) ON DELETE CASCADE,
  external_question_id TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'scheduled', 'archived')),
  scheduled_batch_id TEXT REFERENCES public.league_scheduled_batches(id) ON DELETE SET NULL,
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  upload_batch_id TEXT REFERENCES public.league_upload_batches(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(bank_id, external_question_id)
);

CREATE INDEX IF NOT EXISTS idx_league_questions_bank_status
  ON public.league_questions(bank_id, status, difficulty);

-- 5. Bilingual Question Translations (EN + HI)
CREATE TABLE IF NOT EXISTS public.league_question_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id TEXT NOT NULL REFERENCES public.league_questions(id) ON DELETE CASCADE,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'hi')),
  statement TEXT NOT NULL CHECK (length(trim(statement)) > 0),
  explanation TEXT NOT NULL CHECK (length(trim(explanation)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(question_id, lang)
);

-- 6. Bilingual Question Options (Strictly 4 options A, B, C, D)
CREATE TABLE IF NOT EXISTS public.league_question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id TEXT NOT NULL REFERENCES public.league_questions(id) ON DELETE CASCADE,
  option_letter TEXT NOT NULL CHECK (option_letter IN ('A', 'B', 'C', 'D')),
  text_en TEXT NOT NULL CHECK (length(trim(text_en)) > 0),
  text_hi TEXT NOT NULL CHECK (length(trim(text_hi)) > 0),
  UNIQUE(question_id, option_letter)
);

-- 7. Season Question Snapshots (Immutable 40-question assignment per season)
CREATE TABLE IF NOT EXISTS public.league_season_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id TEXT NOT NULL REFERENCES public.league_seasons(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES public.league_questions(id) ON DELETE RESTRICT,
  question_order INTEGER NOT NULL CHECK (question_order >= 0 AND question_order < 40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(season_id, question_order),
  UNIQUE(season_id, question_id)
);

-- 8. Normalized Match Participants
CREATE TABLE IF NOT EXISTS public.league_match_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.league_matches(id) ON DELETE CASCADE,
  slot_number INTEGER NOT NULL CHECK (slot_number IN (1, 2)),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  virtual_opponent_id TEXT REFERENCES public.virtual_opponents(id) ON DELETE SET NULL,
  student_id TEXT NOT NULL,
  is_virtual BOOLEAN NOT NULL DEFAULT false,
  rating_before INTEGER NOT NULL,
  tier_before TEXT NOT NULL,
  rating_after INTEGER,
  tier_after TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(match_id, slot_number)
);

CREATE INDEX IF NOT EXISTS idx_league_match_participants_user
  ON public.league_match_participants(user_id, joined_at DESC);

-- 9. Opponent Simulated / Real-Time Response Events
CREATE TABLE IF NOT EXISTS public.league_opponent_response_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.league_matches(id) ON DELETE CASCADE,
  participant_id TEXT NOT NULL,
  question_index INTEGER NOT NULL CHECK (question_index >= 0 AND question_index < 15),
  event_type TEXT NOT NULL CHECK (event_type IN ('answered_correct', 'answered_wrong', 'skipped', 'timed_out')),
  response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
  points_awarded INTEGER NOT NULL DEFAULT 0,
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(match_id, participant_id, question_index)
);

-- 10. Server-Authoritative Match Results (Idempotent per match)
CREATE TABLE IF NOT EXISTS public.league_match_results (
  match_id UUID PRIMARY KEY REFERENCES public.league_matches(id) ON DELETE CASCADE,
  winner_slot TEXT CHECK (winner_slot IN ('player_one', 'player_two', 'draw')),
  ended_reason TEXT NOT NULL CHECK (ended_reason IN ('timer_expired', 'all_answered', 'early_knockout', 'forfeit')),
  player_one_score INTEGER NOT NULL DEFAULT 0,
  player_two_score INTEGER NOT NULL DEFAULT 0,
  player_one_rating_before INTEGER NOT NULL,
  player_one_rating_after INTEGER NOT NULL,
  player_two_rating_before INTEGER NOT NULL,
  player_two_rating_after INTEGER NOT NULL,
  summary_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  finalized_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 11. Materialized Season Leaderboard Snapshot
CREATE TABLE IF NOT EXISTS public.league_season_leaderboard (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id TEXT NOT NULL REFERENCES public.league_seasons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  league_tier TEXT NOT NULL,
  score NUMERIC(8,2) NOT NULL,
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0 AND correct_count <= 40),
  completion_time_ms INTEGER NOT NULL CHECK (completion_time_ms >= 0),
  submitted_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(season_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_league_season_leaderboard_rank
  ON public.league_season_leaderboard(season_id, score DESC, submitted_at ASC);

-- 12. Non-destructive Extensions to Existing Tables
ALTER TABLE public.matchmaking_queue
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_matchmaking_queue_single_searching_user
  ON public.matchmaking_queue(user_id)
  WHERE status = 'searching';

CREATE UNIQUE INDEX IF NOT EXISTS idx_matchmaking_queue_user_idempotency
  ON public.matchmaking_queue(user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

ALTER TABLE public.league_matches
  ADD COLUMN IF NOT EXISTS lifecycle_state TEXT NOT NULL DEFAULT 'countdown',
  ADD COLUMN IF NOT EXISTS countdown_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS finalized_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS finalization_lock BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS bank_id TEXT NOT NULL DEFAULT 'knockout_1v1';

ALTER TABLE public.league_seasons
  ADD COLUMN IF NOT EXISTS bank_id TEXT,
  ADD COLUMN IF NOT EXISTS scheduled_batch_id TEXT,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- 13. Row Level Security on All 11 New Tables
ALTER TABLE public.league_question_banks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_upload_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_scheduled_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_question_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_season_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_match_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_opponent_response_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_season_leaderboard ENABLE ROW LEVEL SECURITY;

-- Policies: Bank Metadata readable by authenticated, mutable by admins
DROP POLICY IF EXISTS league_question_banks_select_authenticated ON public.league_question_banks;
CREATE POLICY league_question_banks_select_authenticated
  ON public.league_question_banks FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS league_question_banks_admin_all ON public.league_question_banks;
CREATE POLICY league_question_banks_admin_all
  ON public.league_question_banks FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Policies: Upload Batches & Scheduled Batches strictly admin-only
DROP POLICY IF EXISTS league_upload_batches_admin_all ON public.league_upload_batches;
CREATE POLICY league_upload_batches_admin_all
  ON public.league_upload_batches FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS league_scheduled_batches_admin_all ON public.league_scheduled_batches;
CREATE POLICY league_scheduled_batches_admin_all
  ON public.league_scheduled_batches FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Policies: Questions, Translations & Options strictly admin-only for direct table reads/writes
-- Students receive sanitized questions WITHOUT correct_option via SECURITY DEFINER RPCs!
DROP POLICY IF EXISTS league_questions_admin_all ON public.league_questions;
CREATE POLICY league_questions_admin_all
  ON public.league_questions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS league_question_translations_admin_all ON public.league_question_translations;
CREATE POLICY league_question_translations_admin_all
  ON public.league_question_translations FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS league_question_options_admin_all ON public.league_question_options;
CREATE POLICY league_question_options_admin_all
  ON public.league_question_options FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS league_season_questions_admin_all ON public.league_season_questions;
CREATE POLICY league_season_questions_admin_all
  ON public.league_season_questions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Policies: Match Participants, Events & Results readable by match participants & admins only
DROP POLICY IF EXISTS league_match_participants_select_participant ON public.league_match_participants;
CREATE POLICY league_match_participants_select_participant
  ON public.league_match_participants FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.league_matches m
      WHERE m.id = league_match_participants.match_id
        AND (m.participant_one_id = auth.uid() OR m.participant_two_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS league_opponent_response_events_select_participant ON public.league_opponent_response_events;
CREATE POLICY league_opponent_response_events_select_participant
  ON public.league_opponent_response_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.league_matches m
      WHERE m.id = league_opponent_response_events.match_id
        AND (m.participant_one_id = auth.uid() OR m.participant_two_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS league_match_results_select_participant ON public.league_match_results;
CREATE POLICY league_match_results_select_participant
  ON public.league_match_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.league_matches m
      WHERE m.id = league_match_results.match_id
        AND (m.participant_one_id = auth.uid() OR m.participant_two_id = auth.uid() OR public.is_admin())
    )
  );

-- Policies: Leaderboard readable by all authenticated students; written via trigger/RPC/admin
DROP POLICY IF EXISTS league_season_leaderboard_select_authenticated ON public.league_season_leaderboard;
CREATE POLICY league_season_leaderboard_select_authenticated
  ON public.league_season_leaderboard FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS league_season_leaderboard_admin_all ON public.league_season_leaderboard;
CREATE POLICY league_season_leaderboard_admin_all
  ON public.league_season_leaderboard FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 14. Server-Authoritative SECURITY DEFINER Functions & RPCs

-- 14a. Atomic Idempotent Matchmaking Enqueue
CREATE OR REPLACE FUNCTION public.enqueue_knockout_matchmaking(p_idempotency_key TEXT DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_profile public.league_profiles%ROWTYPE;
  v_existing_id UUID;
  v_new_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to enter matchmaking.';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM public.matchmaking_queue
    WHERE user_id = v_user_id AND idempotency_key = p_idempotency_key
    LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
      RETURN v_existing_id;
    END IF;
  END IF;

  SELECT id INTO v_existing_id
  FROM public.matchmaking_queue
  WHERE user_id = v_user_id AND status = 'searching' AND expires_at > timezone('utc', now())
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN v_existing_id;
  END IF;

  SELECT * INTO v_profile FROM public.league_profiles WHERE user_id = v_user_id;
  IF v_profile.user_id IS NULL THEN
    RAISE EXCEPTION 'League profile not initialized for current user.';
  END IF;

  INSERT INTO public.matchmaking_queue (
    user_id, student_id, rating_snapshot, tier_snapshot, status, idempotency_key, expires_at
  )
  VALUES (
    v_user_id,
    v_profile.student_id,
    v_profile.rating,
    v_profile.tier,
    'searching',
    p_idempotency_key,
    timezone('utc', now()) + interval '45 seconds'
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_knockout_matchmaking(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enqueue_knockout_matchmaking(TEXT) TO authenticated;

-- 14b. Atomic Match Assignment (Selects 15 published questions strictly from knockout_1v1)
CREATE OR REPLACE FUNCTION public.assign_knockout_match(p_queue_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_queue public.matchmaking_queue%ROWTYPE;
  v_other public.matchmaking_queue%ROWTYPE;
  v_vopp public.virtual_opponents%ROWTYPE;
  v_question_ids JSONB;
  v_match_id UUID;
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_countdown_end TIMESTAMPTZ := v_now + interval '3 seconds';
  v_match_end TIMESTAMPTZ := v_countdown_end + interval '2 minutes';
BEGIN
  SELECT * INTO v_queue
  FROM public.matchmaking_queue
  WHERE id = p_queue_id AND user_id = v_user_id
  FOR UPDATE;

  IF v_queue.id IS NULL THEN
    RAISE EXCEPTION 'Matchmaking queue entry not found.';
  END IF;

  IF v_queue.matched_match_id IS NOT NULL THEN
    RETURN v_queue.matched_match_id;
  END IF;

  -- Strictly select 15 published questions from independent knockout_1v1 bank ONLY
  SELECT COALESCE(jsonb_agg(q.id), '[]'::jsonb)
  INTO v_question_ids
  FROM (
    SELECT id
    FROM public.league_questions
    WHERE bank_id = 'knockout_1v1' AND status = 'published'
    ORDER BY random()
    LIMIT 15
  ) q;

  -- Try human opponent within rating spread first
  SELECT * INTO v_other
  FROM public.matchmaking_queue
  WHERE user_id <> v_user_id
    AND status = 'searching'
    AND expires_at > v_now
  ORDER BY ABS(rating_snapshot - v_queue.rating_snapshot) ASC, created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF v_other.id IS NOT NULL THEN
    INSERT INTO public.league_matches (
      participant_one_id, participant_one_student_id,
      participant_two_id, participant_two_student_id,
      is_virtual_opponent, question_ids, status, lifecycle_state,
      countdown_ends_at, started_at, ends_at, bank_id
    ) VALUES (
      v_queue.user_id, v_queue.student_id,
      v_other.user_id, v_other.student_id,
      false, v_question_ids, 'in_progress', 'countdown',
      v_countdown_end, v_countdown_end, v_match_end, 'knockout_1v1'
    ) RETURNING id INTO v_match_id;

    UPDATE public.matchmaking_queue
    SET status = 'matched', matched_match_id = v_match_id
    WHERE id IN (v_queue.id, v_other.id);

    RETURN v_match_id;
  END IF;

  -- Fallback to tier-calibrated practice opponent
  SELECT * INTO v_vopp
  FROM public.virtual_opponents
  WHERE is_active = true
  ORDER BY (tier = v_queue.tier_snapshot) DESC, ABS(rating - v_queue.rating_snapshot) ASC, random()
  LIMIT 1;

  IF v_vopp.id IS NULL THEN
    RAISE EXCEPTION 'No active practice opponents available.';
  END IF;

  INSERT INTO public.league_matches (
    participant_one_id, participant_one_student_id,
    virtual_opponent_id, participant_two_student_id,
    is_virtual_opponent, question_ids, status, lifecycle_state,
    countdown_ends_at, started_at, ends_at, bank_id
  ) VALUES (
    v_queue.user_id, v_queue.student_id,
    v_vopp.id, v_vopp.student_id,
    true, v_question_ids, 'in_progress', 'countdown',
    v_countdown_end, v_countdown_end, v_match_end, 'knockout_1v1'
  ) RETURNING id INTO v_match_id;

  UPDATE public.matchmaking_queue
  SET status = 'matched', matched_match_id = v_match_id
  WHERE id = v_queue.id;

  RETURN v_match_id;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_knockout_match(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_knockout_match(UUID) TO authenticated;

-- 14c. Safe Question Reader for 1v1 Match (Omits correct_option & explanations until completion!)
CREATE OR REPLACE FUNCTION public.get_knockout_match_questions_safe(p_match_id UUID)
RETURNS TABLE (
  question_index INTEGER,
  question_id TEXT,
  category TEXT,
  difficulty TEXT,
  statement_en TEXT,
  statement_hi TEXT,
  options_json JSONB,
  correct_option TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_match public.league_matches%ROWTYPE;
BEGIN
  SELECT * INTO v_match FROM public.league_matches WHERE id = p_match_id;
  IF v_match.id IS NULL THEN
    RAISE EXCEPTION 'Match not found.';
  END IF;
  IF v_match.participant_one_id <> v_user_id AND COALESCE(v_match.participant_two_id, uuid_nil()) <> v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized match access.';
  END IF;
  -- Do not reveal questions during pre-match countdown
  IF v_match.status = 'in_progress' AND timezone('utc', now()) < COALESCE(v_match.countdown_ends_at, v_match.started_at) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    (ord.ordinality - 1)::INTEGER AS question_index,
    lq.id AS question_id,
    lq.category,
    lq.difficulty,
    tr_en.statement AS statement_en,
    tr_hi.statement AS statement_hi,
    (
      SELECT jsonb_agg(jsonb_build_object(
        'letter', o.option_letter,
        'text_en', o.text_en,
        'text_hi', o.text_hi
      ) ORDER BY o.option_letter)
      FROM public.league_question_options o
      WHERE o.question_id = lq.id
    ) AS options_json,
    CASE WHEN v_match.status = 'completed' THEN lq.correct_option ELSE NULL END AS correct_option
  FROM jsonb_array_elements_text(v_match.question_ids) WITH ORDINALITY AS ord(qid, ordinality)
  JOIN public.league_questions lq ON lq.id = ord.qid
  LEFT JOIN public.league_question_translations tr_en ON tr_en.question_id = lq.id AND tr_en.lang = 'en'
  LEFT JOIN public.league_question_translations tr_hi ON tr_hi.question_id = lq.id AND tr_hi.lang = 'hi'
  ORDER BY ord.ordinality ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_knockout_match_questions_safe(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_knockout_match_questions_safe(UUID) TO authenticated;

-- 14d. Server-Authoritative Answer Submission (Rejects pre-start, post-expiry, duplicates)
CREATE OR REPLACE FUNCTION public.submit_knockout_answer(
  p_match_id UUID,
  p_question_index INTEGER,
  p_selected_option_id TEXT DEFAULT NULL
)
RETURNS TABLE (
  is_correct BOOLEAN,
  base_points INTEGER,
  speed_bonus INTEGER,
  points_awarded INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_match public.league_matches%ROWTYPE;
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_qid TEXT;
  v_correct_option TEXT;
  v_is_correct BOOLEAN := false;
  v_base INTEGER := 0;
  v_bonus INTEGER := 0;
  v_elapsed_ms INTEGER := 4000;
  v_prev_submitted TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_match FROM public.league_matches WHERE id = p_match_id FOR UPDATE;
  IF v_match.id IS NULL THEN
    RAISE EXCEPTION 'Match not found.';
  END IF;
  IF v_match.participant_one_id <> v_user_id AND COALESCE(v_match.participant_two_id, uuid_nil()) <> v_user_id THEN
    RAISE EXCEPTION 'Only match participants may submit answers.';
  END IF;
  IF v_match.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Match is no longer accepting answers.';
  END IF;
  IF v_now < v_match.started_at THEN
    RAISE EXCEPTION 'Match countdown has not completed yet.';
  END IF;
  IF v_now > v_match.ends_at THEN
    RAISE EXCEPTION 'Match timer has expired.';
  END IF;

  v_qid := v_match.question_ids ->> p_question_index;
  IF v_qid IS NULL THEN
    RAISE EXCEPTION 'Invalid question index.';
  END IF;

  SELECT COALESCE(MAX(submitted_at), v_match.started_at)
  INTO v_prev_submitted
  FROM public.league_match_answers
  WHERE match_id = p_match_id AND participant_id = v_user_id::text;

  v_elapsed_ms := GREATEST(250, EXTRACT(EPOCH FROM (v_now - v_prev_submitted))::INTEGER * 1000);

  IF p_selected_option_id IS NOT NULL THEN
    SELECT correct_option INTO v_correct_option FROM public.league_questions WHERE id = v_qid;
    v_is_correct := (UPPER(TRIM(p_selected_option_id)) = UPPER(TRIM(COALESCE(v_correct_option, ''))));
    IF v_is_correct THEN
      v_base := 100;
      IF v_elapsed_ms <= 3000 THEN
        v_bonus := 15;
      ELSIF v_elapsed_ms <= 6000 THEN
        v_bonus := 10;
      END IF;
    ELSE
      v_base := -25;
    END IF;
  END IF;

  INSERT INTO public.league_match_answers (
    match_id, participant_id, is_virtual, question_id, question_index,
    selected_option_id, is_correct, response_time_ms, base_points, speed_bonus, points_awarded, submitted_at
  ) VALUES (
    p_match_id, v_user_id::text, false, v_qid, p_question_index,
    p_selected_option_id, v_is_correct, v_elapsed_ms, v_base, v_bonus, v_base + v_bonus, v_now
  )
  ON CONFLICT (match_id, participant_id, question_id) DO NOTHING;

  RETURN QUERY SELECT v_is_correct, v_base, v_bonus, (v_base + v_bonus);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_knockout_answer(UUID, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_knockout_answer(UUID, INTEGER, TEXT) TO authenticated;

-- 14e. Idempotent Server Finalization Guard
CREATE OR REPLACE FUNCTION public.finalize_knockout_match(
  p_match_id UUID,
  p_ended_reason TEXT DEFAULT 'all_answered'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_match public.league_matches%ROWTYPE;
BEGIN
  SELECT * INTO v_match FROM public.league_matches WHERE id = p_match_id FOR UPDATE;
  IF v_match.id IS NULL THEN
    RETURN false;
  END IF;
  IF v_match.finalization_lock = true OR v_match.status = 'completed' THEN
    RETURN true;
  END IF;

  UPDATE public.league_matches
  SET status = 'completed',
      lifecycle_state = 'result_displayed',
      finalization_lock = true,
      ended_reason = p_ended_reason,
      ended_at = timezone('utc', now()),
      finalized_at = timezone('utc', now())
  WHERE id = p_match_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_knockout_match(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finalize_knockout_match(UUID, TEXT) TO authenticated;

-- 14f. Scheduled League Rotation Activator
CREATE OR REPLACE FUNCTION public.activate_due_scheduled_league_content()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_batch public.league_scheduled_batches%ROWTYPE;
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_activated_count INTEGER := 0;
  v_season_id TEXT;
BEGIN
  -- Mark expired active seasons as completed
  UPDATE public.league_seasons
  SET status = 'completed', updated_at = v_now
  WHERE status = 'active' AND end_at <= v_now;

  -- Activate scheduled batches whose scheduled_at has arrived when no active season of that type exists
  FOR v_batch IN
    SELECT *
    FROM public.league_scheduled_batches
    WHERE status = 'scheduled' AND scheduled_at <= v_now
    ORDER BY scheduled_at ASC
    FOR UPDATE
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.league_seasons
      WHERE type = v_batch.season_type AND status = 'active'
    ) THEN
      v_season_id := 'season_' || v_batch.season_type || '_' || v_batch.season_number || '_' || EXTRACT(EPOCH FROM v_now)::BIGINT::TEXT;

      INSERT INTO public.league_seasons (
        id, type, season_number, title, start_at, end_at, status,
        question_ids, bank_id, scheduled_batch_id, published_at, is_locked
      ) VALUES (
        v_season_id, v_batch.season_type, v_batch.season_number, v_batch.title,
        v_batch.season_start_at, v_batch.season_end_at, 'active',
        v_batch.question_ids, v_batch.bank_id, v_batch.id, v_now, false
      );

      UPDATE public.league_scheduled_batches
      SET status = 'activated', activated_season_id = v_season_id, updated_at = v_now
      WHERE id = v_batch.id;

      UPDATE public.league_questions
      SET status = 'published', published_at = COALESCE(published_at, v_now), updated_at = v_now
      WHERE bank_id = v_batch.bank_id AND id IN (SELECT jsonb_array_elements_text(v_batch.question_ids));

      v_activated_count := v_activated_count + 1;
    END IF;
  END LOOP;

  RETURN v_activated_count;
END;
$$;

REVOKE ALL ON FUNCTION public.activate_due_scheduled_league_content() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_due_scheduled_league_content() TO authenticated;
