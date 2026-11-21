-- =============================================================================
-- ZUSTUDY — Migration: Unified Study Time Tracking, Subject Goals & Planner
-- Timestamp: 2026-11-15
-- Purpose:
--   1. Extends `public.academic_profiles` with canonical daily availability range
--      (`daily_available_min_minutes`, `daily_available_max_minutes`) and
--      canonical daily/weekly goal minutes (`canonical_daily_goal_minutes`,
--      `weekly_goal_minutes`).
--   2. Extends `public.user_subjects` with `target_source`
--      ('provisional' | 'planner' | 'manual_override') so provisional 45m
--      defaults are distinct from planner-assigned or manually overridden targets.
--   3. Extends `public.timetable_blocks` with `plan_batch_id`,
--      `manual_completion_credit_minutes`, and `completed_at`.
--   4. Creates `public.daily_subject_targets` and `public.study_activity_records`
--      with idempotency uniqueness constraints, indexes, and strict RLS policies.
--   5. Idempotently backfills verifiable metadata without resetting historical
--      study sessions, achievements, streaks, or topics.
-- =============================================================================

BEGIN;

-- 1. Extend academic_profiles with availability range & canonical goal columns
ALTER TABLE public.academic_profiles
  ADD COLUMN IF NOT EXISTS daily_available_min_minutes INTEGER
    CHECK (daily_available_min_minutes IS NULL OR (daily_available_min_minutes >= 15 AND daily_available_min_minutes <= 960)),
  ADD COLUMN IF NOT EXISTS daily_available_max_minutes INTEGER
    CHECK (daily_available_max_minutes IS NULL OR (daily_available_max_minutes >= 15 AND daily_available_max_minutes <= 960)),
  ADD COLUMN IF NOT EXISTS canonical_daily_goal_minutes INTEGER
    CHECK (canonical_daily_goal_minutes IS NULL OR (canonical_daily_goal_minutes >= 15 AND canonical_daily_goal_minutes <= 960)),
  ADD COLUMN IF NOT EXISTS weekly_goal_minutes INTEGER
    CHECK (weekly_goal_minutes IS NULL OR (weekly_goal_minutes >= 15 AND weekly_goal_minutes <= 6720));

-- 2. Extend user_subjects with authoritative target_source
ALTER TABLE public.user_subjects
  ADD COLUMN IF NOT EXISTS target_source TEXT NOT NULL DEFAULT 'provisional'
    CHECK (target_source IN ('provisional', 'planner', 'manual_override'));

-- 3. Extend timetable_blocks with batch link & manual completion credit tracking
ALTER TABLE public.timetable_blocks
  ADD COLUMN IF NOT EXISTS plan_batch_id TEXT,
  ADD COLUMN IF NOT EXISTS manual_completion_credit_minutes INTEGER NOT NULL DEFAULT 0
    CHECK (manual_completion_credit_minutes >= 0 AND manual_completion_credit_minutes <= 1440),
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 4. Daily Subject Targets table (per student, local study date, and subject)
CREATE TABLE IF NOT EXISTS public.daily_subject_targets (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  target_minutes INTEGER NOT NULL CHECK (target_minutes >= 0 AND target_minutes <= 960),
  target_source TEXT NOT NULL DEFAULT 'provisional'
    CHECK (target_source IN ('provisional', 'planner', 'manual_override')),
  plan_batch_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, date_key, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_daily_subject_targets_user_date
  ON public.daily_subject_targets (user_id, date_key DESC);

ALTER TABLE public.daily_subject_targets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS daily_subject_targets_manage_own ON public.daily_subject_targets;
CREATE POLICY daily_subject_targets_manage_own
  ON public.daily_subject_targets
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 5. Study Activity Records table (deduplicated focus, engagement, practice, revision & manual completion credit)
CREATE TABLE IF NOT EXISTS public.study_activity_records (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id TEXT,
  topic_id TEXT,
  timetable_block_id TEXT,
  source_type TEXT NOT NULL
    CHECK (source_type IN (
      'focus_mode',
      'subject_engagement',
      'practice',
      'revision',
      'manual_plan_completion',
      'manual_log'
    )),
  date_key TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  duration_ms INTEGER NOT NULL CHECK (duration_ms >= 0),
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  idempotency_key TEXT NOT NULL,
  tab_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_study_activity_records_user_date_subject
  ON public.study_activity_records (user_id, date_key DESC, subject_id);

ALTER TABLE public.study_activity_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS study_activity_records_manage_own ON public.study_activity_records;
CREATE POLICY study_activity_records_manage_own
  ON public.study_activity_records
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 6. Safe, idempotent backfill of verifiable existing rows (no historical resets)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'academic_profiles' AND column_name = 'daily_study_goal_minutes'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'academic_profiles' AND column_name = 'daily_available_minutes'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'academic_profiles' AND column_name = 'weekly_study_goal_minutes'
  ) THEN
    EXECUTE $backfill$
      UPDATE public.academic_profiles
      SET
        canonical_daily_goal_minutes = COALESCE(
          canonical_daily_goal_minutes,
          daily_study_goal_minutes,
          daily_available_minutes
        ),
        daily_available_min_minutes = COALESCE(
          daily_available_min_minutes,
          CASE
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (90, 120) THEN 60
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) = 150 THEN 120
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (210, 240) THEN 180
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) = 270 THEN 240
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (300, 330) THEN 300
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (420, 450) THEN 420
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (480, 510) THEN 480
            ELSE COALESCE(daily_available_minutes, daily_study_goal_minutes)
          END
        ),
        daily_available_max_minutes = COALESCE(
          daily_available_max_minutes,
          CASE
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (90, 120) THEN 120
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) = 150 THEN 180
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (210, 240) THEN 240
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) = 270 THEN 300
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (300, 330) THEN 360
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (420, 450) THEN 480
            WHEN COALESCE(daily_available_minutes, daily_study_goal_minutes) IN (480, 510) THEN 540
            ELSE COALESCE(daily_available_minutes, daily_study_goal_minutes)
          END
        ),
        weekly_goal_minutes = COALESCE(
          weekly_goal_minutes,
          weekly_study_goal_minutes
        )
      WHERE canonical_daily_goal_minutes IS NULL
         OR daily_available_min_minutes IS NULL
         OR daily_available_max_minutes IS NULL
         OR weekly_goal_minutes IS NULL
    $backfill$;
  END IF;
END;
$$;

-- Mark subjects that already have generated/optimized timetable blocks as planner-sourced
UPDATE public.user_subjects us
SET target_source = 'planner'
WHERE us.target_source = 'provisional'
  AND EXISTS (
    SELECT 1
    FROM public.timetable_blocks tb
    WHERE tb.user_id = us.user_id
      AND tb.subject_id = us.id
      AND tb.status <> 'cancelled'
      AND COALESCE(tb.payload->>'generationSource', '') IN ('generated', 'optimized')
  );

COMMIT;
