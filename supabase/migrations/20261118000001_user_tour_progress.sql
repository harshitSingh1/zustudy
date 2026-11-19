-- ============================================================================
-- Migration: 20261118000001_user_tour_progress.sql
-- Purpose: Persistent per-user, per-module interactive onboarding & tour state
-- for the ZUSTUDY First-Time Student Guidance System.
-- ============================================================================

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

DROP POLICY IF EXISTS "Admins can view all tour progress for analytics" ON public.user_tour_progress;
CREATE POLICY "Admins can view all tour progress for analytics"
  ON public.user_tour_progress
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('admin', 'super_admin')
    )
  );
