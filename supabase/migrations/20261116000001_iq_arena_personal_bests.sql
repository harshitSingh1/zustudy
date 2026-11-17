-- ============================================================================
-- Migration: 20261116000001_iq_arena_personal_bests.sql
-- Purpose: Minimal personal-best storage for ZUSTUDY IQ Arena.
-- Stores ONLY personal best performance records per (user_id, game_key, mode_key, configuration_key).
-- Does NOT store generated questions, individual answers, or session history.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.iq_arena_personal_bests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_key TEXT NOT NULL CHECK (game_key IN ('speed_math', 'word_hunt', 'pattern_forge', 'grid_recall', 'sequence_rush')),
  mode_key TEXT NOT NULL CHECK (mode_key IN ('time_attack', 'endless_survival', 'standard')),
  configuration_key TEXT NOT NULL DEFAULT 'default',
  best_score INTEGER NOT NULL DEFAULT 0 CHECK (best_score >= 0),
  best_streak INTEGER NOT NULL DEFAULT 0 CHECK (best_streak >= 0),
  best_accuracy NUMERIC(5,2) DEFAULT NULL CHECK (best_accuracy IS NULL OR (best_accuracy >= 0 AND best_accuracy <= 100)),
  best_time_ms INTEGER DEFAULT NULL CHECK (best_time_ms IS NULL OR best_time_ms >= 0),
  best_level INTEGER DEFAULT NULL CHECK (best_level IS NULL OR best_level >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT iq_arena_personal_bests_unique_config UNIQUE (user_id, game_key, mode_key, configuration_key)
);

CREATE INDEX IF NOT EXISTS idx_iq_arena_personal_bests_user_id
  ON public.iq_arena_personal_bests(user_id);

ALTER TABLE public.iq_arena_personal_bests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own IQ Arena personal bests" ON public.iq_arena_personal_bests;
CREATE POLICY "Users can view own IQ Arena personal bests"
  ON public.iq_arena_personal_bests
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own IQ Arena personal bests" ON public.iq_arena_personal_bests;
CREATE POLICY "Users can insert own IQ Arena personal bests"
  ON public.iq_arena_personal_bests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own IQ Arena personal bests" ON public.iq_arena_personal_bests;
CREATE POLICY "Users can update own IQ Arena personal bests"
  ON public.iq_arena_personal_bests
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
