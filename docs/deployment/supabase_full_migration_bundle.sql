-- =============================================================================
-- ZUSTUDY — Migration 001: Initial PostgreSQL Schema & Domain Architecture
-- Timestamp: 2026-11-07
-- Purpose: Creates normalized tables, constraints, and indexes for all ZUSTUDY
--          domains (Profiles, Subjects, Timetable, Focus Sessions, Goals,
--          Practice Attempts, Revision, Gamification, Notifications, Taxonomy,
--          and Question Bank).
-- =============================================================================

BEGIN;

-- 1. User & Academic Profile Domain
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(display_name) >= 1),
  avatar_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.academic_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  education_stage TEXT NOT NULL DEFAULT 'aspirant',
  exam_goals JSONB NOT NULL DEFAULT '[]'::jsonb,
  subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
  availability JSONB NOT NULL DEFAULT '{}'::jsonb,
  fixed_commitments JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  personal_motivation TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  interface_language TEXT NOT NULL DEFAULT 'en' CHECK (interface_language IN ('en', 'hi', 'hinglish')),
  practice_language TEXT NOT NULL DEFAULT 'en' CHECK (practice_language IN ('en', 'hi')),
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  reduced_motion TEXT NOT NULL DEFAULT 'system' CHECK (reduced_motion IN ('system', 'on', 'off')),
  sidebar_collapsed BOOLEAN NOT NULL DEFAULT false,
  data_saver BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Private Student Subjects & Topics
CREATE TABLE IF NOT EXISTS public.user_subjects (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) >= 1),
  code TEXT,
  color_key TEXT NOT NULL DEFAULT 'cyan',
  exam_tag TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  difficulty TEXT NOT NULL DEFAULT 'moderate' CHECK (difficulty IN ('easy', 'moderate', 'hard')),
  daily_target_minutes INTEGER NOT NULL DEFAULT 60 CHECK (daily_target_minutes >= 0),
  weekly_target_minutes INTEGER NOT NULL DEFAULT 300 CHECK (weekly_target_minutes >= 0),
  is_archived BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_user_subjects_user_archived
  ON public.user_subjects(user_id, is_archived, sort_order);

CREATE TABLE IF NOT EXISTS public.user_subject_topics (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (char_length(name) >= 1),
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'needs_revision')),
  estimated_minutes INTEGER NOT NULL DEFAULT 45 CHECK (estimated_minutes >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  FOREIGN KEY (user_id, subject_id) REFERENCES public.user_subjects(user_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_subject_topics_subject
  ON public.user_subject_topics(user_id, subject_id, sort_order);

-- 3. Timetable & Planner Domain (Preserves Recurrence & Locked Blocks)
CREATE TABLE IF NOT EXISTS public.timetable_blocks (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL,
  topic_id TEXT,
  title TEXT NOT NULL,
  date_key TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed', 'missed', 'cancelled', 'rescheduled')),
  is_locked BOOLEAN NOT NULL DEFAULT false,
  recurrence_rule JSONB,
  exclusions JSONB NOT NULL DEFAULT '[]'::jsonb,
  overrides JSONB NOT NULL DEFAULT '[]'::jsonb,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_timetable_blocks_user_date
  ON public.timetable_blocks(user_id, date_key);

-- 4. Study Sessions & Focus History (Timer vs Manual Log Separation)
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL,
  topic_id TEXT,
  timetable_block_id TEXT,
  source TEXT NOT NULL CHECK (source IN ('timer', 'manual')),
  mode TEXT,
  date_key TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  active_ms BIGINT CHECK (active_ms IS NULL OR active_ms >= 0),
  paused_ms BIGINT CHECK (paused_ms IS NULL OR paused_ms >= 0),
  timezone TEXT,
  notes TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date
  ON public.study_sessions(user_id, date_key DESC, started_at DESC);

-- 5. Goals, Missions & Consistency Domain
CREATE TABLE IF NOT EXISTS public.study_goals (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  frequency TEXT NOT NULL,
  target_value NUMERIC NOT NULL CHECK (target_value > 0),
  status TEXT NOT NULL DEFAULT 'active',
  subject_id TEXT,
  start_date TEXT NOT NULL,
  end_date TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_study_goals_user_status
  ON public.study_goals(user_id, status);

CREATE TABLE IF NOT EXISTS public.mission_instances (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  horizon TEXT NOT NULL CHECK (horizon IN ('daily', 'weekly')),
  period_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_mission_instances_user_period
  ON public.mission_instances(user_id, horizon, period_key);

-- 6. Practice & Quiz Attempts (Immutable Question Snapshots)
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  subject_id TEXT,
  topic_id TEXT,
  exam_id TEXT,
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  elapsed_seconds INTEGER NOT NULL DEFAULT 0 CHECK (elapsed_seconds >= 0),
  total_questions INTEGER NOT NULL CHECK (total_questions >= 1),
  score_obtained NUMERIC NOT NULL DEFAULT 0,
  max_score NUMERIC NOT NULL DEFAULT 0,
  accuracy_percent NUMERIC NOT NULL DEFAULT 0 CHECK (accuracy_percent >= 0 AND accuracy_percent <= 100),
  question_snapshots JSONB NOT NULL DEFAULT '[]'::jsonb,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  result_summary JSONB,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_completed
  ON public.quiz_attempts(user_id, started_at DESC);

-- 7. Mistake Notebook, Saved Questions & Spaced Repetition
CREATE TABLE IF NOT EXISTS public.mistake_notebook_entries (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  mistake_count INTEGER NOT NULL DEFAULT 1 CHECK (mistake_count >= 1),
  personal_notes TEXT,
  question_snapshot JSONB NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, question_id)
);

CREATE TABLE IF NOT EXISTS public.saved_questions (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  personal_notes TEXT,
  in_spaced_repetition BOOLEAN NOT NULL DEFAULT false,
  question_snapshot JSONB NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, question_id)
);

CREATE TABLE IF NOT EXISTS public.revision_schedules (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('mistake', 'saved')),
  stage INTEGER NOT NULL DEFAULT 0 CHECK (stage >= 0),
  interval_days INTEGER NOT NULL DEFAULT 1 CHECK (interval_days >= 0),
  due_date_key TEXT NOT NULL,
  mastery_state TEXT NOT NULL DEFAULT 'learning',
  review_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_revision_schedules_user_due
  ON public.revision_schedules(user_id, due_date_key);

-- 8. Gamification & Idempotent XP Ledger
CREATE TABLE IF NOT EXISTS public.xp_transactions (
  event_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  xp_delta INTEGER NOT NULL CHECK (xp_delta > 0),
  reason TEXT NOT NULL,
  date_key TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (user_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_xp_transactions_user_occurred
  ON public.xp_transactions(user_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS public.gamification_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  unlocked_achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
  unlocked_rewards JSONB NOT NULL DEFAULT '[]'::jsonb,
  personalization JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Notifications & Reminders
CREATE TABLE IF NOT EXISTS public.notification_records (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  notifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  reminders JSONB NOT NULL DEFAULT '[]'::jsonb,
  daily_digests JSONB NOT NULL DEFAULT '[]'::jsonb,
  weekly_digests JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Global Question Bank & Shared Taxonomy
CREATE TABLE IF NOT EXISTS public.taxonomy_exams (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.taxonomy_subjects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.taxonomy_topics (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES public.taxonomy_subjects(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_taxonomy_topics_subject
  ON public.taxonomy_topics(subject_id, sort_order);

CREATE TABLE IF NOT EXISTS public.questions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('single_choice', 'multiple_select', 'true_false', 'numerical', 'fill_in_blank', 'short_answer')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published', 'rejected', 'archived')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  subject_id TEXT NOT NULL REFERENCES public.taxonomy_subjects(id) ON DELETE RESTRICT,
  topic_id TEXT NOT NULL REFERENCES public.taxonomy_topics(id) ON DELETE RESTRICT,
  subtopic TEXT,
  exam_ids TEXT[] NOT NULL DEFAULT '{}',
  language_mode TEXT NOT NULL DEFAULT 'bilingual' CHECK (language_mode IN ('en', 'hi', 'bilingual')),
  marks NUMERIC NOT NULL DEFAULT 4 CHECK (marks > 0),
  negative_marks NUMERIC NOT NULL DEFAULT 1 CHECK (negative_marks >= 0),
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_sample BOOLEAN NOT NULL DEFAULT false,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  payload JSONB NOT NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_questions_published_lookup
  ON public.questions(status, subject_id, topic_id, difficulty);

COMMIT;
-- =============================================================================
-- ZUSTUDY — Migration 002: Row Level Security (RLS) & Access Policies
-- Timestamp: 2026-11-07
-- Purpose: Enables Row Level Security on every table, enforces strict user
--          ownership (auth.uid() = user_id) for all private student data, and
--          restricts public question reads strictly to status = 'published'.
-- =============================================================================

BEGIN;

-- 1. Enable RLS across all private user-owned tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subject_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mission_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistake_notebook_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gamification_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_records ENABLE ROW LEVEL SECURITY;

-- 2. Enable RLS across shared taxonomy & question bank tables
ALTER TABLE public.taxonomy_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taxonomy_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taxonomy_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- 3. Ownership Policies for `profiles` (id = auth.uid())
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 4. Ownership Policies for `academic_profiles`
DROP POLICY IF EXISTS academic_profiles_select_own ON public.academic_profiles;
CREATE POLICY academic_profiles_select_own ON public.academic_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS academic_profiles_insert_own ON public.academic_profiles;
CREATE POLICY academic_profiles_insert_own ON public.academic_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS academic_profiles_update_own ON public.academic_profiles;
CREATE POLICY academic_profiles_update_own ON public.academic_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Ownership Policies for `user_preferences`
DROP POLICY IF EXISTS user_preferences_select_own ON public.user_preferences;
CREATE POLICY user_preferences_select_own ON public.user_preferences
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS user_preferences_insert_own ON public.user_preferences;
CREATE POLICY user_preferences_insert_own ON public.user_preferences
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_preferences_update_own ON public.user_preferences;
CREATE POLICY user_preferences_update_own ON public.user_preferences
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. Ownership Policies for `user_subjects` & `user_subject_topics`
DROP POLICY IF EXISTS user_subjects_select_own ON public.user_subjects;
CREATE POLICY user_subjects_select_own ON public.user_subjects
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS user_subjects_insert_own ON public.user_subjects;
CREATE POLICY user_subjects_insert_own ON public.user_subjects
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_subjects_update_own ON public.user_subjects;
CREATE POLICY user_subjects_update_own ON public.user_subjects
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_subjects_delete_own ON public.user_subjects;
CREATE POLICY user_subjects_delete_own ON public.user_subjects
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS user_subject_topics_select_own ON public.user_subject_topics;
CREATE POLICY user_subject_topics_select_own ON public.user_subject_topics
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS user_subject_topics_insert_own ON public.user_subject_topics;
CREATE POLICY user_subject_topics_insert_own ON public.user_subject_topics
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_subject_topics_update_own ON public.user_subject_topics;
CREATE POLICY user_subject_topics_update_own ON public.user_subject_topics
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS user_subject_topics_delete_own ON public.user_subject_topics;
CREATE POLICY user_subject_topics_delete_own ON public.user_subject_topics
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 7. Ownership Policies for `timetable_blocks`
DROP POLICY IF EXISTS timetable_blocks_select_own ON public.timetable_blocks;
CREATE POLICY timetable_blocks_select_own ON public.timetable_blocks
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS timetable_blocks_insert_own ON public.timetable_blocks;
CREATE POLICY timetable_blocks_insert_own ON public.timetable_blocks
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS timetable_blocks_update_own ON public.timetable_blocks;
CREATE POLICY timetable_blocks_update_own ON public.timetable_blocks
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS timetable_blocks_delete_own ON public.timetable_blocks;
CREATE POLICY timetable_blocks_delete_own ON public.timetable_blocks
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 8. Ownership Policies for `study_sessions`
DROP POLICY IF EXISTS study_sessions_select_own ON public.study_sessions;
CREATE POLICY study_sessions_select_own ON public.study_sessions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS study_sessions_insert_own ON public.study_sessions;
CREATE POLICY study_sessions_insert_own ON public.study_sessions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS study_sessions_update_own ON public.study_sessions;
CREATE POLICY study_sessions_update_own ON public.study_sessions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS study_sessions_delete_own ON public.study_sessions;
CREATE POLICY study_sessions_delete_own ON public.study_sessions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 9. Ownership Policies for `study_goals` & `mission_instances`
DROP POLICY IF EXISTS study_goals_select_own ON public.study_goals;
CREATE POLICY study_goals_select_own ON public.study_goals
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS study_goals_insert_own ON public.study_goals;
CREATE POLICY study_goals_insert_own ON public.study_goals
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS study_goals_update_own ON public.study_goals;
CREATE POLICY study_goals_update_own ON public.study_goals
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS study_goals_delete_own ON public.study_goals;
CREATE POLICY study_goals_delete_own ON public.study_goals
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS mission_instances_select_own ON public.mission_instances;
CREATE POLICY mission_instances_select_own ON public.mission_instances
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS mission_instances_insert_own ON public.mission_instances;
CREATE POLICY mission_instances_insert_own ON public.mission_instances
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS mission_instances_update_own ON public.mission_instances;
CREATE POLICY mission_instances_update_own ON public.mission_instances
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 10. Ownership Policies for `quiz_attempts` (Immutable once completed)
DROP POLICY IF EXISTS quiz_attempts_select_own ON public.quiz_attempts;
CREATE POLICY quiz_attempts_select_own ON public.quiz_attempts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS quiz_attempts_insert_own ON public.quiz_attempts;
CREATE POLICY quiz_attempts_insert_own ON public.quiz_attempts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS quiz_attempts_update_own ON public.quiz_attempts;
CREATE POLICY quiz_attempts_update_own ON public.quiz_attempts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 11. Ownership Policies for Revision (`mistake_notebook_entries`, `saved_questions`, `revision_schedules`)
DROP POLICY IF EXISTS mistake_notebook_select_own ON public.mistake_notebook_entries;
CREATE POLICY mistake_notebook_select_own ON public.mistake_notebook_entries
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS mistake_notebook_insert_own ON public.mistake_notebook_entries;
CREATE POLICY mistake_notebook_insert_own ON public.mistake_notebook_entries
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS mistake_notebook_update_own ON public.mistake_notebook_entries;
CREATE POLICY mistake_notebook_update_own ON public.mistake_notebook_entries
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS mistake_notebook_delete_own ON public.mistake_notebook_entries;
CREATE POLICY mistake_notebook_delete_own ON public.mistake_notebook_entries
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS saved_questions_select_own ON public.saved_questions;
CREATE POLICY saved_questions_select_own ON public.saved_questions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS saved_questions_insert_own ON public.saved_questions;
CREATE POLICY saved_questions_insert_own ON public.saved_questions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS saved_questions_update_own ON public.saved_questions;
CREATE POLICY saved_questions_update_own ON public.saved_questions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS saved_questions_delete_own ON public.saved_questions;
CREATE POLICY saved_questions_delete_own ON public.saved_questions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS revision_schedules_select_own ON public.revision_schedules;
CREATE POLICY revision_schedules_select_own ON public.revision_schedules
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS revision_schedules_insert_own ON public.revision_schedules;
CREATE POLICY revision_schedules_insert_own ON public.revision_schedules
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS revision_schedules_update_own ON public.revision_schedules;
CREATE POLICY revision_schedules_update_own ON public.revision_schedules
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS revision_schedules_delete_own ON public.revision_schedules;
CREATE POLICY revision_schedules_delete_own ON public.revision_schedules
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 12. Ownership Policies for Gamification (`xp_transactions` append-only, `gamification_profiles`)
DROP POLICY IF EXISTS xp_transactions_select_own ON public.xp_transactions;
CREATE POLICY xp_transactions_select_own ON public.xp_transactions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS xp_transactions_insert_own ON public.xp_transactions;
CREATE POLICY xp_transactions_insert_own ON public.xp_transactions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS gamification_profiles_select_own ON public.gamification_profiles;
CREATE POLICY gamification_profiles_select_own ON public.gamification_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS gamification_profiles_insert_own ON public.gamification_profiles;
CREATE POLICY gamification_profiles_insert_own ON public.gamification_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS gamification_profiles_update_own ON public.gamification_profiles;
CREATE POLICY gamification_profiles_update_own ON public.gamification_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 13. Ownership Policies for `notification_records`
DROP POLICY IF EXISTS notification_records_select_own ON public.notification_records;
CREATE POLICY notification_records_select_own ON public.notification_records
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS notification_records_insert_own ON public.notification_records;
CREATE POLICY notification_records_insert_own ON public.notification_records
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS notification_records_update_own ON public.notification_records;
CREATE POLICY notification_records_update_own ON public.notification_records
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 14. Public Read-Only Policies for Global Taxonomy & Published Questions
-- Anonymous & authenticated users may read active taxonomy and published questions.
-- Client writes to taxonomy and questions are strictly denied until admin RBAC is active.
DROP POLICY IF EXISTS taxonomy_exams_read_public ON public.taxonomy_exams;
CREATE POLICY taxonomy_exams_read_public ON public.taxonomy_exams
  FOR SELECT TO anon, authenticated
  USING (is_archived = false);

DROP POLICY IF EXISTS taxonomy_subjects_read_public ON public.taxonomy_subjects;
CREATE POLICY taxonomy_subjects_read_public ON public.taxonomy_subjects
  FOR SELECT TO anon, authenticated
  USING (is_archived = false);

DROP POLICY IF EXISTS taxonomy_topics_read_public ON public.taxonomy_topics;
CREATE POLICY taxonomy_topics_read_public ON public.taxonomy_topics
  FOR SELECT TO anon, authenticated
  USING (is_archived = false);

DROP POLICY IF EXISTS questions_read_published_only ON public.questions;
CREATE POLICY questions_read_published_only ON public.questions
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

-- 5. Explicit Least-Privilege Table Grants (Governed by RLS Policies Above)
REVOKE ALL ON
  public.profiles,
  public.academic_profiles,
  public.user_preferences,
  public.taxonomy_exams,
  public.taxonomy_subjects,
  public.taxonomy_topics,
  public.user_subjects,
  public.user_subject_topics,
  public.study_goals,
  public.timetable_blocks,
  public.study_sessions,
  public.questions,
  public.quiz_attempts,
  public.saved_questions,
  public.mistake_notebook_entries,
  public.revision_schedules,
  public.gamification_profiles,
  public.xp_transactions,
  public.mission_instances,
  public.notification_records
FROM anon, authenticated;

GRANT SELECT ON
  public.taxonomy_exams,
  public.taxonomy_subjects,
  public.taxonomy_topics
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.academic_profiles,
  public.user_preferences,
  public.taxonomy_exams,
  public.taxonomy_subjects,
  public.taxonomy_topics,
  public.user_subjects,
  public.user_subject_topics,
  public.study_goals,
  public.timetable_blocks,
  public.study_sessions,
  public.questions,
  public.quiz_attempts,
  public.saved_questions,
  public.mistake_notebook_entries,
  public.revision_schedules,
  public.gamification_profiles,
  public.mission_instances,
  public.notification_records
TO authenticated;

GRANT SELECT, INSERT ON public.xp_transactions TO authenticated;

GRANT ALL ON
  public.profiles,
  public.academic_profiles,
  public.user_preferences,
  public.taxonomy_exams,
  public.taxonomy_subjects,
  public.taxonomy_topics,
  public.user_subjects,
  public.user_subject_topics,
  public.study_goals,
  public.timetable_blocks,
  public.study_sessions,
  public.questions,
  public.quiz_attempts,
  public.saved_questions,
  public.mistake_notebook_entries,
  public.revision_schedules,
  public.gamification_profiles,
  public.xp_transactions,
  public.mission_instances,
  public.notification_records
TO service_role;

COMMIT;


-- =============================================================================
-- ZUSTUDY — Migration 003: Auth Profile Provisioning, Ownership Immutability
--                          & Cross-User RLS Hardening (Prompt 22)
-- Timestamp: 2026-11-07
-- Purpose:
--   1. Idempotent auth.users -> public.profiles provisioning trigger with
--      locked search_path and restricted execution privileges.
--   2. Ownership immutability triggers preventing any UPDATE from mutating
--      `user_id` (or `profiles.id`).
--   3. Composite foreign-key constraints preventing cross-user references
--      between timetable/sessions/goals and private subjects.
--   4. Database-controlled `admin_roles` table (no self-promotion possible)
--      governing administrative writes to `questions` and `taxonomy_*`.
-- =============================================================================

BEGIN;

-- 1. Idempotent Profile Provisioning Function & Trigger
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name TEXT;
  v_avatar_url TEXT;
BEGIN
  v_display_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
    'Student'
  );

  v_avatar_url := NULLIF(TRIM(NEW.raw_user_meta_data->>'avatar_url'), '');

  -- Idempotently create base identity profile without overwriting existing edits
  INSERT INTO public.profiles (id, display_name, avatar_id)
  VALUES (NEW.id, v_display_name, v_avatar_url)
  ON CONFLICT (id) DO NOTHING;

  -- Idempotently initialize academic profile shell
  INSERT INTO public.academic_profiles (user_id, onboarding_completed)
  VALUES (NEW.id, false)
  ON CONFLICT (user_id) DO NOTHING;

  -- Idempotently initialize default user preferences
  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Restrict execution privileges on SECURITY DEFINER function
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- Backfill existing auth.users rows that registered prior to trigger installation
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    INSERT INTO public.profiles (id, display_name, avatar_id)
    SELECT
      u.id,
      COALESCE(
        NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
        NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
        NULLIF(SPLIT_PART(COALESCE(u.email, ''), '@', 1), ''),
        'Student'
      ),
      NULLIF(TRIM(u.raw_user_meta_data->>'avatar_url'), '')
    FROM auth.users u
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.academic_profiles (user_id, onboarding_completed)
    SELECT u.id, false
    FROM auth.users u
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    SELECT u.id
    FROM auth.users u
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END;
$$;

-- 2. Ownership Immutability Trigger Functions
CREATE OR REPLACE FUNCTION public.prevent_profile_id_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Security Violation: Cannot modify profile ownership ID (42501)'
      USING ERRCODE = '42501';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_user_ownership_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Security Violation: Cannot transfer record ownership across users (42501)'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_immutable_owner ON public.profiles;
CREATE TRIGGER trg_profiles_immutable_owner
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_id_mutation();

-- Apply ownership immutability across all 15 user_id-owned private tables
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'academic_profiles',
    'user_preferences',
    'user_subjects',
    'user_subject_topics',
    'timetable_blocks',
    'study_sessions',
    'study_goals',
    'mission_instances',
    'quiz_attempts',
    'mistake_notebook_entries',
    'saved_questions',
    'revision_schedules',
    'xp_transactions',
    'gamification_profiles',
    'notification_records'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_immutable_owner ON public.%I;', v_table, v_table);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_immutable_owner BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.prevent_user_ownership_mutation();',
      v_table,
      v_table
    );
  END LOOP;
END;
$$;

-- 3. Composite Foreign-Key Constraints Preventing Cross-User Subject References
ALTER TABLE public.timetable_blocks
  DROP CONSTRAINT IF EXISTS fk_timetable_blocks_user_subject;
ALTER TABLE public.timetable_blocks
  ADD CONSTRAINT fk_timetable_blocks_user_subject
  FOREIGN KEY (user_id, subject_id)
  REFERENCES public.user_subjects(user_id, id)
  ON DELETE RESTRICT;

ALTER TABLE public.study_sessions
  DROP CONSTRAINT IF EXISTS fk_study_sessions_user_subject;
ALTER TABLE public.study_sessions
  ADD CONSTRAINT fk_study_sessions_user_subject
  FOREIGN KEY (user_id, subject_id)
  REFERENCES public.user_subjects(user_id, id)
  ON DELETE RESTRICT;

-- 4. Trusted Database-Controlled Admin Roles (Zero Self-Promotion)
CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CONSTRAINT admin_roles_role_check CHECK (role IN ('admin', 'content_reviewer', 'super_admin')),
  granted_by TEXT NOT NULL DEFAULT 'database_migration',
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_roles FROM anon, authenticated;
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT ALL ON public.admin_roles TO service_role;

-- Users can only inspect whether their own uid has an admin role;
-- NO INSERT, UPDATE, or DELETE policies exist for anon or authenticated roles.
DROP POLICY IF EXISTS admin_roles_select_own ON public.admin_roles;
CREATE POLICY admin_roles_select_own ON public.admin_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.is_trusted_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin', 'content_reviewer', 'super_admin')
  );
$$;

REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_trusted_admin() TO authenticated;

-- Admin-only write policies on questions & global taxonomy
DROP POLICY IF EXISTS questions_admin_all ON public.questions;
CREATE POLICY questions_admin_all ON public.questions
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

DROP POLICY IF EXISTS taxonomy_exams_admin_write ON public.taxonomy_exams;
CREATE POLICY taxonomy_exams_admin_write ON public.taxonomy_exams
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

DROP POLICY IF EXISTS taxonomy_subjects_admin_write ON public.taxonomy_subjects;
CREATE POLICY taxonomy_subjects_admin_write ON public.taxonomy_subjects
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

DROP POLICY IF EXISTS taxonomy_topics_admin_write ON public.taxonomy_topics;
CREATE POLICY taxonomy_topics_admin_write ON public.taxonomy_topics
  FOR ALL TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

COMMIT;
-- =============================================================================
-- ZUSTUDY — Migration 004: Student Community, Study Circles & Collaborative
--                          Focus Rooms Schema (Prompt 23)
-- Timestamp: 2026-11-07
-- Purpose: Creates normalized tables, constraints, and indexes for:
--   - Privacy-first Community Profiles (`community_profiles`)
--   - Friend Requests, Canonical Friendships & User Blocks
--   - Study Circles, Role-Based Memberships, Invitations, Join Requests,
--     Moderated Messages & Group Goals
--   - Collaborative Focus Rooms, Room Members, Authoritative Timestamp Sessions
--     & Room Messages
--   - Abuse Reports & Moderation Audit Trail
-- =============================================================================

BEGIN;

-- 1. Privacy-Conscious Community Profiles (Separate from private academic_profiles)
CREATE TABLE IF NOT EXISTS public.community_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 80),
  avatar_id TEXT,
  bio TEXT CHECK (bio IS NULL OR char_length(bio) <= 280),
  exam_interests TEXT[] NOT NULL DEFAULT '{}',
  subject_interests TEXT[] NOT NULL DEFAULT '{}',
  study_goals_summary TEXT CHECK (study_goals_summary IS NULL OR char_length(study_goals_summary) <= 200),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'hinglish')),
  study_availability TEXT CHECK (study_availability IS NULL OR char_length(study_availability) <= 120),
  visibility TEXT NOT NULL DEFAULT 'members_only' CHECK (visibility IN ('opt_out', 'friends_only', 'members_only')),
  is_discoverable BOOLEAN NOT NULL DEFAULT false,
  allow_friend_requests TEXT NOT NULL DEFAULT 'everyone' CHECK (allow_friend_requests IN ('everyone', 'circle_members', 'nobody')),
  show_online_presence BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_profiles_discoverable
  ON public.community_profiles(is_discoverable, visibility);

-- 2. User Blocks (Enforced server-side across friends, invitations, and discovery)
CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT chk_no_self_block CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked
  ON public.user_blocks(blocked_id);

-- 3. Friend Requests & Canonical Friendships
CREATE TABLE IF NOT EXISTS public.friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  message TEXT CHECK (message IS NULL OR char_length(message) <= 200),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_no_self_friend_request CHECK (sender_id <> recipient_id)
);

-- Prevent duplicate active pending requests between the same two users
CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_requests_unique_pending_pair
  ON public.friend_requests (
    LEAST(sender_id, recipient_id),
    GREATEST(sender_id, recipient_id)
  )
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_friend_requests_recipient_status
  ON public.friend_requests(recipient_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_friend_requests_sender_status
  ON public.friend_requests(sender_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_canonical_friendship_order CHECK (user_a_id < user_b_id),
  UNIQUE (user_a_id, user_b_id)
);

CREATE INDEX IF NOT EXISTS idx_friendships_user_a ON public.friendships(user_a_id);
CREATE INDEX IF NOT EXISTS idx_friendships_user_b ON public.friendships(user_b_id);

-- 4. Study Circles & Role-Based Memberships
CREATE TABLE IF NOT EXISTS public.study_circles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 3 AND 90),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 600),
  avatar_key TEXT NOT NULL DEFAULT 'cyan',
  target_exam TEXT,
  subject_tags TEXT[] NOT NULL DEFAULT '{}',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'hinglish')),
  study_objective TEXT CHECK (study_objective IS NULL OR char_length(study_objective) <= 240),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'unlisted')),
  join_policy TEXT NOT NULL DEFAULT 'open' CHECK (join_policy IN ('open', 'approval_required', 'invite_only')),
  max_members INTEGER NOT NULL DEFAULT 50 CHECK (max_members BETWEEN 2 AND 500),
  group_rules TEXT CHECK (group_rules IS NULL OR char_length(group_rules) <= 800),
  weekly_study_target_minutes INTEGER CHECK (weekly_study_target_minutes IS NULL OR weekly_study_target_minutes > 0),
  meeting_schedule TEXT CHECK (meeting_schedule IS NULL OR char_length(meeting_schedule) <= 160),
  allow_member_invites BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_circles_discovery
  ON public.study_circles(visibility, is_archived, created_at DESC);

CREATE TABLE IF NOT EXISTS public.study_circle_members (
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'moderator', 'member')),
  status TEXT NOT NULL DEFAULT 'active' CONSTRAINT study_circle_members_status_check CHECK (status IN ('active', 'restricted', 'removed')),
  share_goal_contributions BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (circle_id, user_id)
);

-- Guarantee at most one active owner row per circle
CREATE UNIQUE INDEX IF NOT EXISTS idx_study_circle_single_active_owner
  ON public.study_circle_members(circle_id)
  WHERE role = 'owner' AND status = 'active';

CREATE INDEX IF NOT EXISTS idx_study_circle_members_user
  ON public.study_circle_members(user_id, status);

CREATE TABLE IF NOT EXISTS public.study_circle_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invitee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  CONSTRAINT chk_no_self_circle_invite CHECK (inviter_id <> invitee_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_study_circle_invitations_pending
  ON public.study_circle_invitations(circle_id, invitee_id)
  WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS public.study_circle_join_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 240),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_study_circle_join_requests_pending
  ON public.study_circle_join_requests(circle_id, requester_id)
  WHERE status = 'pending';

-- 5. Study Circle Group Discussions & Shared Accountability Goals
CREATE TABLE IF NOT EXISTS public.study_circle_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  is_edited BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  deletion_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_circle_messages_pagination
  ON public.study_circle_messages(circle_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.study_circle_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 140),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 400),
  unit TEXT NOT NULL DEFAULT 'sessions' CHECK (unit IN ('sessions', 'minutes', 'questions', 'topics', 'days')),
  target_value INTEGER NOT NULL CHECK (target_value > 0),
  current_value INTEGER NOT NULL DEFAULT 0 CHECK (current_value >= 0),
  deadline_date TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  member_contributions JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_circle_goals_circle
  ON public.study_circle_goals(circle_id, status, created_at DESC);

-- 6. Collaborative Focus Rooms & Authoritative Timestamp Sessions
CREATE TABLE IF NOT EXISTS public.study_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  circle_id UUID REFERENCES public.study_circles(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 3 AND 90),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 400),
  subject_or_exam TEXT,
  room_type TEXT NOT NULL DEFAULT 'public' CHECK (room_type IN ('public', 'private', 'circle', 'scheduled')),
  access_policy TEXT NOT NULL DEFAULT 'open' CHECK (access_policy IN ('open', 'invite_only', 'circle_members')),
  max_participants INTEGER NOT NULL DEFAULT 25 CHECK (max_participants BETWEEN 2 AND 100),
  session_duration_minutes INTEGER NOT NULL DEFAULT 50 CHECK (session_duration_minutes BETWEEN 5 AND 240),
  focus_duration_minutes INTEGER NOT NULL DEFAULT 25 CHECK (focus_duration_minutes BETWEEN 5 AND 180),
  break_duration_minutes INTEGER NOT NULL DEFAULT 5 CHECK (break_duration_minutes BETWEEN 1 AND 60),
  scheduled_start_at TIMESTAMPTZ,
  room_rules TEXT CHECK (room_rules IS NULL OR char_length(room_rules) <= 500),
  is_locked BOOLEAN NOT NULL DEFAULT false,
  chat_enabled BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('scheduled', 'active', 'ended', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_rooms_discovery
  ON public.study_rooms(status, room_type, created_at DESC);

CREATE TABLE IF NOT EXISTS public.study_room_members (
  room_id UUID NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('host', 'moderator', 'participant')),
  status TEXT NOT NULL DEFAULT 'joined' CONSTRAINT study_room_members_status_check CHECK (status IN ('joined', 'left', 'removed')),
  personal_study_goal TEXT CHECK (personal_study_goal IS NULL OR char_length(personal_study_goal) <= 120),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_study_room_members_active
  ON public.study_room_members(room_id, status);

CREATE TABLE IF NOT EXISTS public.study_room_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL UNIQUE REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  phase TEXT NOT NULL DEFAULT 'idle' CHECK (phase IN ('idle', 'focus', 'break', 'paused', 'completed')),
  previous_active_phase TEXT CHECK (previous_active_phase IS NULL OR previous_active_phase IN ('focus', 'break')),
  cycle_number INTEGER NOT NULL DEFAULT 1 CHECK (cycle_number >= 1),
  phase_started_at TIMESTAMPTZ,
  phase_ends_at TIMESTAMPTZ,
  remaining_ms_when_paused BIGINT CHECK (remaining_ms_when_paused IS NULL OR remaining_ms_when_paused >= 0),
  focus_duration_minutes INTEGER NOT NULL DEFAULT 25 CHECK (focus_duration_minutes BETWEEN 5 AND 180),
  break_duration_minutes INTEGER NOT NULL DEFAULT 5 CHECK (break_duration_minutes BETWEEN 1 AND 60),
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'paused', 'completed')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.study_room_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1500),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_room_messages_pagination
  ON public.study_room_messages(room_id, created_at DESC);

-- 7. Abuse Reports & Moderation Audit Trail
CREATE TABLE IF NOT EXISTS public.community_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'circle', 'message', 'room', 'participant')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'harassment', 'inappropriate_content', 'impersonation', 'suspicious_activity', 'other')),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 600),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed', 'action_taken')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderator_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_reports_status
  ON public.community_reports(status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.community_moderation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'circle', 'message', 'room', 'participant', 'report')),
  target_id TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('hide_message', 'remove_member', 'restrict_member', 'lock_room', 'resolve_report', 'dismiss_report')),
  reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
-- =============================================================================
-- ZUSTUDY — Migration 005: Community Row Level Security (RLS), Role Helpers
--                          & Realtime Publication (Prompt 23)
-- Timestamp: 2026-11-07
-- Purpose:
--   1. Enables RLS across all 16 community tables.
--   2. Defines relationship-aware SECURITY DEFINER helper functions with
--      locked `search_path = public`.
--   3. Enforces block rules, friend request authorization, circle role
--      permissions, shared room timer host controls, and report privacy.
--   4. Configures `supabase_realtime` publication for live messages and
--      shared room sessions.
-- =============================================================================

BEGIN;

-- 1. Enable RLS across all 16 community tables
ALTER TABLE public.community_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_circle_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_circle_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_circle_join_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_circle_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_circle_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_room_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_room_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_moderation_actions ENABLE ROW LEVEL SECURITY;

-- 2. Relationship & Role Security Helper Functions
-- All helpers enforce caller scope via auth.uid() so authenticated users cannot
-- enumerate or probe memberships, roles, friendships, or blocks of unrelated users.
CREATE OR REPLACE FUNCTION public.is_blocked_between(uid_a UUID, uid_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_blocks
    WHERE (auth.uid() IS NULL OR auth.uid() IN (uid_a, uid_b))
      AND (
        (blocker_id = uid_a AND blocked_id = uid_b)
        OR (blocker_id = uid_b AND blocked_id = uid_a)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.are_users_friends(uid_a UUID, uid_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.friendships
    WHERE (auth.uid() IS NULL OR auth.uid() IN (uid_a, uid_b))
      AND user_a_id = LEAST(uid_a, uid_b)
      AND user_b_id = GREATEST(uid_a, uid_b)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_circle_member(c_id UUID, u_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.study_circle_members
    WHERE circle_id = c_id
      AND user_id = u_id
      AND u_id = auth.uid()
      AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_circle_role(c_id UUID, u_id UUID, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.study_circle_members
    WHERE circle_id = c_id
      AND user_id = u_id
      AND u_id = auth.uid()
      AND status = 'active'
      AND role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_control_room_timer(r_id UUID, u_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.study_rooms r
    WHERE r.id = r_id
      AND u_id = auth.uid()
      AND (
        r.host_id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.study_room_members rm
          WHERE rm.room_id = r_id
            AND rm.user_id = auth.uid()
            AND rm.status IN ('joined', 'active')
            AND rm.role IN ('host', 'moderator')
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_is_room_member(p_room_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.study_room_members rm
    WHERE rm.room_id = p_room_id
      AND rm.user_id = auth.uid()
      AND rm.status <> 'removed'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_is_joined_room_member(p_room_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.study_room_members rm
    WHERE rm.room_id = p_room_id
      AND rm.user_id = auth.uid()
      AND rm.status IN ('joined', 'active')
  );
$$;

REVOKE ALL ON FUNCTION public.is_blocked_between(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_blocked_between(UUID, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_blocked_between(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.are_users_friends(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.are_users_friends(UUID, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.are_users_friends(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.is_active_circle_member(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_circle_member(UUID, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_active_circle_member(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.has_circle_role(UUID, UUID, TEXT[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_circle_role(UUID, UUID, TEXT[]) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_circle_role(UUID, UUID, TEXT[]) TO authenticated;

REVOKE ALL ON FUNCTION public.can_control_room_timer(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_control_room_timer(UUID, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.can_control_room_timer(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_is_room_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_is_room_member(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.current_user_is_room_member(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_is_joined_room_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_is_joined_room_member(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.current_user_is_joined_room_member(UUID) TO authenticated;

-- 3. Community Profiles Policies (Respects visibility & blocks)
DROP POLICY IF EXISTS community_profiles_select ON public.community_profiles;
CREATE POLICY community_profiles_select ON public.community_profiles
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR (
      NOT public.is_blocked_between(auth.uid(), user_id)
      AND (
        (visibility = 'members_only' AND is_discoverable = true)
        OR (visibility = 'friends_only' AND public.are_users_friends(auth.uid(), user_id))
      )
    )
  );

DROP POLICY IF EXISTS community_profiles_insert_own ON public.community_profiles;
CREATE POLICY community_profiles_insert_own ON public.community_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS community_profiles_update_own ON public.community_profiles;
CREATE POLICY community_profiles_update_own ON public.community_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. User Blocks Policies
DROP POLICY IF EXISTS user_blocks_select_own ON public.user_blocks;
CREATE POLICY user_blocks_select_own ON public.user_blocks
  FOR SELECT TO authenticated
  USING (auth.uid() = blocker_id);

DROP POLICY IF EXISTS user_blocks_insert_own ON public.user_blocks;
CREATE POLICY user_blocks_insert_own ON public.user_blocks
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = blocker_id AND blocker_id <> blocked_id);

DROP POLICY IF EXISTS user_blocks_delete_own ON public.user_blocks;
CREATE POLICY user_blocks_delete_own ON public.user_blocks
  FOR DELETE TO authenticated
  USING (auth.uid() = blocker_id);

-- 5. Friend Requests & Friendships Policies
DROP POLICY IF EXISTS friend_requests_select_involved ON public.friend_requests;
CREATE POLICY friend_requests_select_involved ON public.friend_requests
  FOR SELECT TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

DROP POLICY IF EXISTS friend_requests_insert_sender ON public.friend_requests;
CREATE POLICY friend_requests_insert_sender ON public.friend_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND sender_id <> recipient_id
    AND status = 'pending'
    AND NOT public.is_blocked_between(sender_id, recipient_id)
  );

DROP POLICY IF EXISTS friend_requests_update_involved ON public.friend_requests;
CREATE POLICY friend_requests_update_involved ON public.friend_requests
  FOR UPDATE TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id)
  WITH CHECK (
    (auth.uid() = recipient_id AND status IN ('accepted', 'declined'))
    OR (auth.uid() = sender_id AND status = 'cancelled')
  );

DROP POLICY IF EXISTS friendships_select_own ON public.friendships;
CREATE POLICY friendships_select_own ON public.friendships
  FOR SELECT TO authenticated
  USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

DROP POLICY IF EXISTS friendships_delete_own ON public.friendships;
CREATE POLICY friendships_delete_own ON public.friendships
  FOR DELETE TO authenticated
  USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- 6. Study Circles & Membership Policies
DROP POLICY IF EXISTS study_circles_select ON public.study_circles;
CREATE POLICY study_circles_select ON public.study_circles
  FOR SELECT TO authenticated
  USING (
    visibility = 'public'
    OR owner_id = auth.uid()
    OR public.is_active_circle_member(id, auth.uid())
  );

DROP POLICY IF EXISTS study_circles_insert_owner ON public.study_circles;
CREATE POLICY study_circles_insert_owner ON public.study_circles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS study_circles_update_authorized ON public.study_circles;
CREATE POLICY study_circles_update_authorized ON public.study_circles
  FOR UPDATE TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.has_circle_role(id, auth.uid(), ARRAY['owner', 'admin'])
  )
  WITH CHECK (
    owner_id = auth.uid()
    OR public.has_circle_role(id, auth.uid(), ARRAY['owner', 'admin'])
  );

DROP POLICY IF EXISTS study_circles_delete_owner ON public.study_circles;
CREATE POLICY study_circles_delete_owner ON public.study_circles
  FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS study_circle_members_select ON public.study_circle_members;
CREATE POLICY study_circle_members_select ON public.study_circle_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_active_circle_member(circle_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.study_circles c
      WHERE c.id = circle_id AND c.visibility = 'public'
    )
  );

-- Members can join open public circles only as 'member', or owner can bootstrap their 'owner' row
DROP POLICY IF EXISTS study_circle_members_insert ON public.study_circle_members;
CREATE POLICY study_circle_members_insert ON public.study_circle_members
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      user_id = auth.uid()
      AND role = 'member'
      AND status = 'active'
      AND EXISTS (
        SELECT 1 FROM public.study_circles c
        WHERE c.id = circle_id
          AND c.visibility = 'public'
          AND c.join_policy = 'open'
          AND c.is_archived = false
      )
    )
    OR (
      user_id = auth.uid()
      AND role = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.study_circles c
        WHERE c.id = circle_id AND c.owner_id = auth.uid()
      )
    )
    OR public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin'])
  );

DROP POLICY IF EXISTS study_circle_members_update ON public.study_circle_members;
CREATE POLICY study_circle_members_update ON public.study_circle_members
  FOR UPDATE TO authenticated
  USING (
    public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
    OR user_id = auth.uid()
  )
  WITH CHECK (
    public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin'])
    OR (user_id = auth.uid() AND role = 'member')
  );

DROP POLICY IF EXISTS study_circle_members_delete ON public.study_circle_members;
CREATE POLICY study_circle_members_delete ON public.study_circle_members
  FOR DELETE TO authenticated
  USING (
    (user_id = auth.uid() AND role <> 'owner')
    OR public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin'])
  );

-- 7. Circle Invitations & Join Requests Policies
DROP POLICY IF EXISTS study_circle_invitations_select ON public.study_circle_invitations;
CREATE POLICY study_circle_invitations_select ON public.study_circle_invitations
  FOR SELECT TO authenticated
  USING (
    inviter_id = auth.uid()
    OR invitee_id = auth.uid()
    OR public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
  );

DROP POLICY IF EXISTS study_circle_invitations_insert ON public.study_circle_invitations;
CREATE POLICY study_circle_invitations_insert ON public.study_circle_invitations
  FOR INSERT TO authenticated
  WITH CHECK (
    inviter_id = auth.uid()
    AND NOT public.is_blocked_between(inviter_id, invitee_id)
    AND public.is_active_circle_member(circle_id, auth.uid())
  );

DROP POLICY IF EXISTS study_circle_invitations_update ON public.study_circle_invitations;
CREATE POLICY study_circle_invitations_update ON public.study_circle_invitations
  FOR UPDATE TO authenticated
  USING (invitee_id = auth.uid() OR inviter_id = auth.uid())
  WITH CHECK (
    (invitee_id = auth.uid() AND status IN ('accepted', 'declined'))
    OR (inviter_id = auth.uid() AND status = 'cancelled')
  );

DROP POLICY IF EXISTS study_circle_join_requests_select ON public.study_circle_join_requests;
CREATE POLICY study_circle_join_requests_select ON public.study_circle_join_requests
  FOR SELECT TO authenticated
  USING (
    requester_id = auth.uid()
    OR public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
  );

DROP POLICY IF EXISTS study_circle_join_requests_insert ON public.study_circle_join_requests;
CREATE POLICY study_circle_join_requests_insert ON public.study_circle_join_requests
  FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS study_circle_join_requests_update ON public.study_circle_join_requests;
CREATE POLICY study_circle_join_requests_update ON public.study_circle_join_requests
  FOR UPDATE TO authenticated
  USING (
    requester_id = auth.uid()
    OR public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
  )
  WITH CHECK (
    (requester_id = auth.uid() AND status = 'cancelled')
    OR (
      public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
      AND status IN ('approved', 'rejected')
    )
  );

-- 8. Circle Messages & Goals Policies (Active Circle Members Only)
DROP POLICY IF EXISTS study_circle_messages_select ON public.study_circle_messages;
CREATE POLICY study_circle_messages_select ON public.study_circle_messages
  FOR SELECT TO authenticated
  USING (public.is_active_circle_member(circle_id, auth.uid()));

DROP POLICY IF EXISTS study_circle_messages_insert ON public.study_circle_messages;
CREATE POLICY study_circle_messages_insert ON public.study_circle_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND public.is_active_circle_member(circle_id, auth.uid())
  );

DROP POLICY IF EXISTS study_circle_messages_update ON public.study_circle_messages;
CREATE POLICY study_circle_messages_update ON public.study_circle_messages
  FOR UPDATE TO authenticated
  USING (
    sender_id = auth.uid()
    OR public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
  )
  WITH CHECK (
    sender_id = auth.uid()
    OR public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
  );

DROP POLICY IF EXISTS study_circle_goals_select ON public.study_circle_goals;
CREATE POLICY study_circle_goals_select ON public.study_circle_goals
  FOR SELECT TO authenticated
  USING (public.is_active_circle_member(circle_id, auth.uid()));

DROP POLICY IF EXISTS study_circle_goals_insert ON public.study_circle_goals;
CREATE POLICY study_circle_goals_insert ON public.study_circle_goals
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_circle_role(circle_id, auth.uid(), ARRAY['owner', 'admin', 'moderator'])
  );

DROP POLICY IF EXISTS study_circle_goals_update ON public.study_circle_goals;
CREATE POLICY study_circle_goals_update ON public.study_circle_goals
  FOR UPDATE TO authenticated
  USING (public.is_active_circle_member(circle_id, auth.uid()))
  WITH CHECK (public.is_active_circle_member(circle_id, auth.uid()));

-- 9. Collaborative Study Rooms, Sessions & Room Messages Policies
-- Uses caller-scoped SECURITY DEFINER helpers current_user_is_room_member(id)
-- and current_user_is_joined_room_member(room_id) to avoid mutual RLS recursion.
DROP POLICY IF EXISTS study_rooms_select ON public.study_rooms;
CREATE POLICY study_rooms_select ON public.study_rooms
  FOR SELECT TO authenticated
  USING (
    room_type IN ('public', 'scheduled')
    OR host_id = auth.uid()
    OR (circle_id IS NOT NULL AND public.is_active_circle_member(circle_id, auth.uid()))
    OR public.current_user_is_room_member(id)
  );

DROP POLICY IF EXISTS study_rooms_insert ON public.study_rooms;
CREATE POLICY study_rooms_insert ON public.study_rooms
  FOR INSERT TO authenticated
  WITH CHECK (host_id = auth.uid());

DROP POLICY IF EXISTS study_rooms_update ON public.study_rooms;
CREATE POLICY study_rooms_update ON public.study_rooms
  FOR UPDATE TO authenticated
  USING (public.can_control_room_timer(id, auth.uid()))
  WITH CHECK (public.can_control_room_timer(id, auth.uid()));

DROP POLICY IF EXISTS study_room_members_select ON public.study_room_members;
CREATE POLICY study_room_members_select ON public.study_room_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.study_rooms r
      WHERE r.id = room_id
        AND (
          r.room_type IN ('public', 'scheduled')
          OR r.host_id = auth.uid()
          OR (r.circle_id IS NOT NULL AND public.is_active_circle_member(r.circle_id, auth.uid()))
        )
    )
  );

DROP POLICY IF EXISTS study_room_members_insert ON public.study_room_members;
CREATE POLICY study_room_members_insert ON public.study_room_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.study_rooms r
      WHERE r.id = room_id
        AND r.is_locked = false
        AND r.status IN ('scheduled', 'active')
    )
  );

DROP POLICY IF EXISTS study_room_members_update ON public.study_room_members;
CREATE POLICY study_room_members_update ON public.study_room_members
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.can_control_room_timer(room_id, auth.uid())
  )
  WITH CHECK (
    user_id = auth.uid()
    OR public.can_control_room_timer(room_id, auth.uid())
  );

DROP POLICY IF EXISTS study_room_sessions_select ON public.study_room_sessions;
CREATE POLICY study_room_sessions_select ON public.study_room_sessions
  FOR SELECT TO authenticated
  USING (
    public.current_user_is_joined_room_member(room_id)
    OR EXISTS (
      SELECT 1 FROM public.study_rooms r
      WHERE r.id = room_id
        AND (
          r.room_type IN ('public', 'scheduled')
          OR r.host_id = auth.uid()
        )
    )
  );

DROP POLICY IF EXISTS study_room_sessions_write_host ON public.study_room_sessions;
CREATE POLICY study_room_sessions_write_host ON public.study_room_sessions
  FOR ALL TO authenticated
  USING (public.can_control_room_timer(room_id, auth.uid()))
  WITH CHECK (public.can_control_room_timer(room_id, auth.uid()));

DROP POLICY IF EXISTS study_room_messages_select ON public.study_room_messages;
CREATE POLICY study_room_messages_select ON public.study_room_messages
  FOR SELECT TO authenticated
  USING (public.current_user_is_joined_room_member(room_id));

DROP POLICY IF EXISTS study_room_messages_insert ON public.study_room_messages;
CREATE POLICY study_room_messages_insert ON public.study_room_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND public.current_user_is_joined_room_member(room_id)
  );

DROP POLICY IF EXISTS study_room_messages_update ON public.study_room_messages;
CREATE POLICY study_room_messages_update ON public.study_room_messages
  FOR UPDATE TO authenticated
  USING (
    sender_id = auth.uid()
    OR public.can_control_room_timer(room_id, auth.uid())
  )
  WITH CHECK (
    sender_id = auth.uid()
    OR public.can_control_room_timer(room_id, auth.uid())
  );

-- 10. Abuse Reports & Moderation Audit Policies (Private to Reporter & Trusted Admins)
DROP POLICY IF EXISTS community_reports_select ON public.community_reports;
CREATE POLICY community_reports_select ON public.community_reports
  FOR SELECT TO authenticated
  USING (
    reporter_id = auth.uid()
    OR public.is_trusted_admin()
  );

DROP POLICY IF EXISTS community_reports_insert ON public.community_reports;
CREATE POLICY community_reports_insert ON public.community_reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS community_reports_update_admin ON public.community_reports;
CREATE POLICY community_reports_update_admin ON public.community_reports
  FOR UPDATE TO authenticated
  USING (public.is_trusted_admin())
  WITH CHECK (public.is_trusted_admin());

DROP POLICY IF EXISTS community_moderation_actions_select ON public.community_moderation_actions;
CREATE POLICY community_moderation_actions_select ON public.community_moderation_actions
  FOR SELECT TO authenticated
  USING (actor_id = auth.uid() OR public.is_trusted_admin());

DROP POLICY IF EXISTS community_moderation_actions_insert ON public.community_moderation_actions;
CREATE POLICY community_moderation_actions_insert ON public.community_moderation_actions
  FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- 11. Configure Supabase Realtime Publication for Collaborative Tables
DO $$
DECLARE
  v_table TEXT;
  v_realtime_tables TEXT[] := ARRAY[
    'study_circle_messages',
    'study_room_messages',
    'study_room_sessions',
    'study_room_members'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH v_table IN ARRAY v_realtime_tables LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = v_table
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', v_table);
      END IF;
    END LOOP;
  END IF;
END;
$$;

-- 12. Explicit Least-Privilege Table Grants for Community Tables (Governed by RLS Policies Above)
REVOKE ALL ON
  public.community_profiles,
  public.friend_requests,
  public.friendships,
  public.user_blocks,
  public.study_circles,
  public.study_circle_members,
  public.study_circle_invitations,
  public.study_circle_join_requests,
  public.study_circle_messages,
  public.study_circle_goals,
  public.study_rooms,
  public.study_room_members,
  public.study_room_sessions,
  public.study_room_messages,
  public.community_reports,
  public.community_moderation_actions
FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.community_profiles,
  public.friend_requests,
  public.friendships,
  public.user_blocks,
  public.study_circles,
  public.study_circle_members,
  public.study_circle_invitations,
  public.study_circle_join_requests,
  public.study_circle_messages,
  public.study_circle_goals,
  public.study_rooms,
  public.study_room_members,
  public.study_room_sessions,
  public.study_room_messages,
  public.community_reports,
  public.community_moderation_actions
TO authenticated;

GRANT ALL ON
  public.community_profiles,
  public.friend_requests,
  public.friendships,
  public.user_blocks,
  public.study_circles,
  public.study_circle_members,
  public.study_circle_invitations,
  public.study_circle_join_requests,
  public.study_circle_messages,
  public.study_circle_goals,
  public.study_rooms,
  public.study_room_members,
  public.study_room_sessions,
  public.study_room_messages,
  public.community_reports,
  public.community_moderation_actions
TO service_role;

COMMIT;


-- =============================================================================
-- ZUSTUDY — Prompt 24: Security & Row Level Security Audit Remediation
-- Migration: 20261107000006_security_and_rls_audit_fixes.sql
--
-- Remediates findings discovered during the Prompt 24 end-to-end security audit:
--   AUD-001: Canonical friendship creation trigger on accepted friend_requests
--   AUD-002: Prevent study_room_members self-role escalation to host/moderator,
--            prevent removed room members from self-restoring active status,
--            and enforce circle membership on circle-only study rooms
--   AUD-003: Prevent removed/restricted study_circle_members from self-restoring
--            active status and allow invited/approved users to join circles
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Align status check constraints & define can_moderate_circle helper
-- -----------------------------------------------------------------------------
ALTER TABLE public.study_circle_members
  DROP CONSTRAINT IF EXISTS study_circle_members_status_check;

ALTER TABLE public.study_circle_members
  ADD CONSTRAINT study_circle_members_status_check
  CHECK (status IN ('active', 'left', 'restricted', 'removed'));

ALTER TABLE public.study_room_members
  DROP CONSTRAINT IF EXISTS study_room_members_status_check;

ALTER TABLE public.study_room_members
  ADD CONSTRAINT study_room_members_status_check
  CHECK (status IN ('joined', 'active', 'invited', 'left', 'removed'));

CREATE OR REPLACE FUNCTION public.can_moderate_circle(c_id UUID, u_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_circle_role(c_id, u_id, ARRAY['owner', 'admin', 'moderator']);
$$;

REVOKE ALL ON FUNCTION public.can_moderate_circle(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_moderate_circle(UUID, UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.can_moderate_circle(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.current_user_has_restricted_circle_membership(p_circle_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.study_circle_members existing_m
    WHERE existing_m.circle_id = p_circle_id
      AND existing_m.user_id = auth.uid()
      AND existing_m.status IN ('removed', 'restricted')
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_has_restricted_circle_membership(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_has_restricted_circle_membership(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.current_user_has_restricted_circle_membership(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.current_user_has_removed_room_membership(p_room_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.study_room_members existing_rm
    WHERE existing_rm.room_id = p_room_id
      AND existing_rm.user_id = auth.uid()
      AND existing_rm.status = 'removed'
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_has_removed_room_membership(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_has_removed_room_membership(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.current_user_has_removed_room_membership(UUID) TO authenticated;

-- -----------------------------------------------------------------------------
-- 1. AUD-001: Canonical Friendship Creation Trigger on Accepted Friend Requests
-- -----------------------------------------------------------------------------
-- Direct client INSERT into public.friendships remains forbidden by RLS so no
-- user can forge an unapproved friendship. Instead, when the recipient updates
-- a pending friend_requests row to status = 'accepted', this SECURITY DEFINER
-- trigger creates the canonical (LEAST, GREATEST) friendship record.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_accepted_friend_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_low UUID;
  v_high UUID;
BEGIN
  IF NEW.status = 'accepted' AND OLD.status = 'pending' THEN
    IF public.is_blocked_between(NEW.sender_id, NEW.recipient_id) THEN
      RAISE EXCEPTION 'Cannot accept friend request while a block is active between users.';
    END IF;

    v_low := LEAST(NEW.sender_id, NEW.recipient_id);
    v_high := GREATEST(NEW.sender_id, NEW.recipient_id);

    INSERT INTO public.friendships (user_a_id, user_b_id)
    VALUES (v_low, v_high)
    ON CONFLICT (user_a_id, user_b_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_accepted_friend_request() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_accepted_friend_request() FROM anon;
REVOKE ALL ON FUNCTION public.handle_accepted_friend_request() FROM authenticated;

DROP TRIGGER IF EXISTS trg_friend_requests_create_friendship ON public.friend_requests;
CREATE TRIGGER trg_friend_requests_create_friendship
  AFTER UPDATE OF status ON public.friend_requests
  FOR EACH ROW
  WHEN (OLD.status = 'pending' AND NEW.status = 'accepted')
  EXECUTE FUNCTION public.handle_accepted_friend_request();

-- -----------------------------------------------------------------------------
-- 2. AUD-003: Harden study_circle_members INSERT & UPDATE Policies
-- -----------------------------------------------------------------------------
-- Ensures:
--   a) Users can join a circle as role = 'member' when join_policy = 'open',
--      or when they hold a valid invitation or approved join request.
--   b) Removed or restricted circle members cannot self-update their status
--      back to 'active' or escalate their role.
--   c) Uses SECURITY DEFINER helper current_user_has_restricted_circle_membership
--      to prevent self-referential RLS recursion on public.study_circle_members.
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS study_circle_members_insert ON public.study_circle_members;
CREATE POLICY study_circle_members_insert
  ON public.study_circle_members FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_moderate_circle(circle_id, auth.uid())
    OR (
      user_id = auth.uid()
      AND status = 'active'
      AND (
        EXISTS (
          SELECT 1 FROM public.study_circles c
          WHERE c.id = circle_id
            AND c.owner_id = auth.uid()
            AND role = 'owner'
        )
        OR (
          role = 'member'
          AND NOT public.current_user_has_restricted_circle_membership(circle_id)
          AND (
            EXISTS (
              SELECT 1 FROM public.study_circles c
              WHERE c.id = circle_id
                AND c.is_archived = false
                AND c.join_policy = 'open'
            )
            OR EXISTS (
              SELECT 1 FROM public.study_circle_invitations inv
              WHERE inv.circle_id = study_circle_members.circle_id
                AND inv.invitee_id = auth.uid()
                AND inv.status IN ('pending', 'accepted')
            )
            OR EXISTS (
              SELECT 1 FROM public.study_circle_join_requests req
              WHERE req.circle_id = study_circle_members.circle_id
                AND req.requester_id = auth.uid()
                AND req.status = 'approved'
            )
          )
        )
      )
    )
  );

DROP POLICY IF EXISTS study_circle_members_update ON public.study_circle_members;
CREATE POLICY study_circle_members_update
  ON public.study_circle_members FOR UPDATE
  TO authenticated
  USING (
    public.can_moderate_circle(circle_id, auth.uid())
    OR (user_id = auth.uid() AND status = 'active' AND role = 'member')
  )
  WITH CHECK (
    public.can_moderate_circle(circle_id, auth.uid())
    OR (
      user_id = auth.uid()
      AND role = 'member'
      AND status IN ('active', 'left')
    )
  );

-- -----------------------------------------------------------------------------
-- 3. AUD-002: Harden study_room_members INSERT & UPDATE Policies
-- -----------------------------------------------------------------------------
-- Ensures:
--   a) Non-host participants cannot self-assign role = 'host' or 'moderator'
--      to gain timer control privileges.
--   b) Circle study rooms require active membership in the associated circle.
--   c) Removed room participants cannot self-restore active/joined status.
--   d) Uses SECURITY DEFINER helper current_user_has_removed_room_membership
--      to prevent self-referential RLS recursion on public.study_room_members.
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS study_room_members_insert ON public.study_room_members;
CREATE POLICY study_room_members_insert
  ON public.study_room_members FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_control_room_timer(room_id, auth.uid())
    OR (
      user_id = auth.uid()
      AND status IN ('joined', 'active')
      AND (
        EXISTS (
          SELECT 1 FROM public.study_rooms r
          WHERE r.id = room_id
            AND r.host_id = auth.uid()
            AND role = 'host'
        )
        OR (
          role = 'participant'
          AND NOT public.current_user_has_removed_room_membership(room_id)
          AND EXISTS (
            SELECT 1 FROM public.study_rooms r
            WHERE r.id = room_id
              AND r.is_locked = false
              AND r.status IN ('scheduled', 'active')
              AND NOT public.is_blocked_between(auth.uid(), r.host_id)
              AND (
                (r.room_type IN ('public', 'scheduled') AND r.access_policy = 'open')
                OR (
                  (r.room_type = 'circle' OR r.access_policy = 'circle_members')
                  AND r.circle_id IS NOT NULL
                  AND public.is_active_circle_member(r.circle_id, auth.uid())
                )
              )
          )
        )
      )
    )
  );

DROP POLICY IF EXISTS study_room_members_update ON public.study_room_members;
CREATE POLICY study_room_members_update
  ON public.study_room_members FOR UPDATE
  TO authenticated
  USING (
    public.can_control_room_timer(room_id, auth.uid())
    OR (user_id = auth.uid() AND status IN ('joined', 'active', 'invited') AND role = 'participant')
  )
  WITH CHECK (
    public.can_control_room_timer(room_id, auth.uid())
    OR (
      user_id = auth.uid()
      AND role = 'participant'
      AND status IN ('joined', 'active', 'left')
    )
  );

COMMIT;

-- =============================================================================
-- ZUSTUDY — Migration 007: Dedicated Admin Center, Authoritative Role Security
--                          & Immutable Audit Logging
-- Timestamp: 2026-11-09
-- Purpose:
--   1. Authoritative is_admin() function checking public.admin_roles.
--   2. Allowlist-driven provisioning trigger on auth.users for verified accounts:
--        - sharshitsingh007@gmail.com
--        - sharshitsingh015@gmail.com
--   3. Immutable public.admin_audit_logs table with admin-only access.
--   4. RLS policies allowing verified admins to inspect student academic metrics
--      and audit-update academic profile fields without privilege escalation.
-- =============================================================================

BEGIN;

-- 1. Ensure public.admin_roles exists with full schema and constraints
CREATE TABLE IF NOT EXISTS public.admin_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  granted_by TEXT NOT NULL DEFAULT 'system_allowlist',
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_roles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS granted_by TEXT NOT NULL DEFAULT 'system_allowlist',
  ADD COLUMN IF NOT EXISTS granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE public.admin_roles
  DROP CONSTRAINT IF EXISTS admin_roles_role_check;

ALTER TABLE public.admin_roles
  ADD CONSTRAINT admin_roles_role_check
  CHECK (role IN ('admin', 'super_admin', 'content_reviewer'));

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_roles FROM anon, authenticated;
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT ALL ON public.admin_roles TO service_role;

-- 2. Authoritative is_admin() and get_my_admin_role() functions
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    JOIN auth.users u ON u.id = ar.user_id
    WHERE ar.user_id = auth.uid()
      AND ar.role IN ('admin', 'super_admin')
      AND u.email_confirmed_at IS NOT NULL
      AND LOWER(TRIM(COALESCE(u.email, ''))) IN (
        'sharshitsingh007@gmail.com',
        'sharshitsingh015@gmail.com'
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

DROP POLICY IF EXISTS admin_roles_select_own ON public.admin_roles;
CREATE POLICY admin_roles_select_own ON public.admin_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE OR REPLACE FUNCTION public.get_my_admin_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ar.role
  FROM public.admin_roles ar
  JOIN auth.users u ON u.id = ar.user_id
  WHERE ar.user_id = auth.uid()
    AND ar.role IN ('admin', 'super_admin')
    AND u.email_confirmed_at IS NOT NULL
    AND LOWER(TRIM(COALESCE(u.email, ''))) IN (
      'sharshitsingh007@gmail.com',
      'sharshitsingh015@gmail.com'
    )
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_admin_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_admin_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_admin_role() TO authenticated;

-- Keep is_trusted_admin() aligned with is_admin()
CREATE OR REPLACE FUNCTION public.is_trusted_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin();
$$;

REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_trusted_admin() TO authenticated;

-- 3. Automatic allowlisted admin provisioning trigger
CREATE OR REPLACE FUNCTION public.handle_new_user_admin_check()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_is_allowlisted BOOLEAN;
  v_is_verified BOOLEAN;
BEGIN
  v_email := LOWER(TRIM(COALESCE(NEW.email, '')));
  v_is_allowlisted := v_email IN ('sharshitsingh007@gmail.com', 'sharshitsingh015@gmail.com');
  v_is_verified := (NEW.email_confirmed_at IS NOT NULL);

  IF v_is_allowlisted AND v_is_verified THEN
    INSERT INTO public.admin_roles (user_id, email, role, granted_by, granted_at, updated_at)
    VALUES (NEW.id, v_email, 'admin', 'system_allowlist', now(), now())
    ON CONFLICT (user_id) DO UPDATE
      SET email = EXCLUDED.email,
          role = 'admin',
          granted_by = 'system_allowlist',
          granted_at = now(),
          updated_at = now();
  ELSE
    -- If previously held allowlist grant but was unverified or email changed, revoke
    DELETE FROM public.admin_roles
    WHERE user_id = NEW.id AND granted_by IN ('allowlist_verification', 'system_allowlist');
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user_admin_check() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user_admin_check() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_user_admin_check() FROM authenticated;

DROP TRIGGER IF EXISTS on_auth_user_admin_check ON auth.users;
DROP FUNCTION IF EXISTS public.handle_allowlisted_admin_provisioning();

CREATE TRIGGER on_auth_user_admin_check
  AFTER INSERT OR UPDATE OF email, email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_admin_check();

-- Idempotent backfill for existing auth.users profiles and verified allowlisted admins
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    -- Ensure all existing auth.users have base profile, academic_profile, and user_preferences rows
    INSERT INTO public.profiles (id, display_name, avatar_id)
    SELECT
      u.id,
      COALESCE(
        NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
        NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
        NULLIF(SPLIT_PART(COALESCE(u.email, ''), '@', 1), ''),
        'Student'
      ),
      NULLIF(TRIM(u.raw_user_meta_data->>'avatar_url'), '')
    FROM auth.users u
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.academic_profiles (user_id, onboarding_completed)
    SELECT u.id, false
    FROM auth.users u
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    SELECT u.id
    FROM auth.users u
    ON CONFLICT (user_id) DO NOTHING;

    -- Assign 'admin' role to verified allowlisted administrator accounts
    INSERT INTO public.admin_roles (user_id, email, role, granted_by, granted_at, updated_at)
    SELECT
      id,
      LOWER(TRIM(email)),
      'admin',
      'system_allowlist',
      now(),
      now()
    FROM auth.users
    WHERE LOWER(TRIM(COALESCE(email, ''))) IN (
        'sharshitsingh007@gmail.com',
        'sharshitsingh015@gmail.com'
      )
      AND email_confirmed_at IS NOT NULL
    ON CONFLICT (user_id) DO UPDATE
      SET email = EXCLUDED.email,
          role = 'admin',
          granted_by = 'system_allowlist',
          granted_at = now(),
          updated_at = now();

    -- Ensure non-allowlisted or unverified users do not hold allowlist admin roles
    DELETE FROM public.admin_roles ar
    WHERE NOT EXISTS (
      SELECT 1
      FROM auth.users u
      WHERE u.id = ar.user_id
        AND u.email_confirmed_at IS NOT NULL
        AND LOWER(TRIM(COALESCE(u.email, ''))) IN (
          'sharshitsingh007@gmail.com',
          'sharshitsingh015@gmail.com'
        )
    );
  END IF;
END;
$$;

-- 4. Immutable Administrative Audit Logs Table
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  admin_email TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin_id
  ON public.admin_audit_logs(admin_id);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target
  ON public.admin_audit_logs(target_type, target_id);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_audit_logs FROM anon, authenticated;
GRANT SELECT, INSERT ON public.admin_audit_logs TO authenticated;
GRANT ALL ON public.admin_audit_logs TO service_role;

DROP POLICY IF EXISTS admin_audit_logs_select_admin ON public.admin_audit_logs;
CREATE POLICY admin_audit_logs_select_admin ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS admin_audit_logs_insert_admin ON public.admin_audit_logs;
CREATE POLICY admin_audit_logs_insert_admin ON public.admin_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND auth.uid() = admin_id);

-- Zero UPDATE or DELETE policies: logs are append-only.

-- 5. Admin Read Access Policies on Student Tables
DROP POLICY IF EXISTS profiles_admin_select ON public.profiles;
CREATE POLICY profiles_admin_select ON public.profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS academic_profiles_admin_select ON public.academic_profiles;
CREATE POLICY academic_profiles_admin_select ON public.academic_profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS academic_profiles_admin_update ON public.academic_profiles;
CREATE POLICY academic_profiles_admin_update ON public.academic_profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS study_sessions_admin_select ON public.study_sessions;
CREATE POLICY study_sessions_admin_select ON public.study_sessions
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS quiz_attempts_admin_select ON public.quiz_attempts;
CREATE POLICY quiz_attempts_admin_select ON public.quiz_attempts
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS study_goals_admin_select ON public.study_goals;
CREATE POLICY study_goals_admin_select ON public.study_goals
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS user_subjects_admin_select ON public.user_subjects;
CREATE POLICY user_subjects_admin_select ON public.user_subjects
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS timetable_blocks_admin_select ON public.timetable_blocks;
CREATE POLICY timetable_blocks_admin_select ON public.timetable_blocks
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS gamification_profiles_admin_select ON public.gamification_profiles;
CREATE POLICY gamification_profiles_admin_select ON public.gamification_profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS user_preferences_admin_select ON public.user_preferences;
CREATE POLICY user_preferences_admin_select ON public.user_preferences
  FOR SELECT TO authenticated
  USING (public.is_admin());

COMMIT;
-- Small extension of the existing question tables. Student ownership policies are unchanged.
BEGIN;

ALTER TABLE public.taxonomy_topics ADD COLUMN IF NOT EXISTS topic_code TEXT;
UPDATE public.taxonomy_topics
SET topic_code = COALESCE(NULLIF(payload->>'topicCode', ''), code)
WHERE topic_code IS NULL
  AND COALESCE(NULLIF(payload->>'topicCode', ''), code) ~ '^[A-Z]{2}-[A-Z]{2,4}-[0-9]{3}(-S[0-9]{2})?$';
CREATE UNIQUE INDEX IF NOT EXISTS idx_taxonomy_topics_topic_code_unique
  ON public.taxonomy_topics(topic_code) WHERE topic_code IS NOT NULL;

CREATE OR REPLACE FUNCTION public.prevent_topic_code_mutation()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public, pg_catalog AS $$
BEGIN
  IF OLD.topic_code IS NOT NULL AND NEW.topic_code IS DISTINCT FROM OLD.topic_code THEN
    RAISE EXCEPTION 'Permanent topic_code "%" cannot be modified.', OLD.topic_code;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_prevent_topic_code_mutation ON public.taxonomy_topics;
CREATE TRIGGER trg_prevent_topic_code_mutation BEFORE UPDATE ON public.taxonomy_topics
  FOR EACH ROW EXECUTE FUNCTION public.prevent_topic_code_mutation();

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS topic_code TEXT;
CREATE INDEX IF NOT EXISTS idx_questions_topic_code ON public.questions(topic_code);
-- Accept the application's workflow alongside historical database in_review rows.
ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_status_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_status_check
  CHECK (status IN ('draft', 'in_review', 'pending_review', 'approved', 'published', 'rejected', 'archived'));

ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.questions TO authenticated;
DROP POLICY IF EXISTS mcq_questions_admin_read ON public.questions;
CREATE POLICY mcq_questions_admin_read ON public.questions FOR SELECT TO authenticated
  USING (public.is_admin());
DROP POLICY IF EXISTS mcq_questions_admin_insert ON public.questions;
CREATE POLICY mcq_questions_admin_insert ON public.questions FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS mcq_questions_admin_update ON public.questions;
CREATE POLICY mcq_questions_admin_update ON public.questions FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Existing questions_read_published_only and all user-owned attempt policies stay in force.
-- No question content is imported or published by this migration.
COMMIT;
-- =============================================================================
-- ZUSTUDY — Migration: Subject Deduplication, Unique Constraints & Daily Stories
-- Timestamp: 2026-11-13
-- Purpose:
--   1. Non-destructively reconciles and merges duplicate `user_subjects` rows
--      per user across prefixed (`<uuid>:sub_*`), legacy (`sub-english`), and
--      case-insensitive names, repointing all dependent tables first.
--   2. Adds partial unique indexes on `user_subjects` for active records so
--      duplicate active subjects cannot re-accumulate on refresh or sync.
--   3. Creates `public.daily_subject_stories` with strict RLS & admin policy.
-- =============================================================================

BEGIN;

-- 1. Non-destructively deduplicate existing user_subjects rows per user
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    WITH normalized AS (
      SELECT
        user_id,
        id,
        name,
        code,
        is_archived,
        created_at,
        COALESCE(
          NULLIF(
            CASE
              WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2)
              ELSE id
            END,
            ''
          ),
          id
        ) AS stripped_id,
        lower(btrim(
          CASE
            WHEN lower(btrim(name)) IN ('english', 'english language', 'english comprehension', 'english language & comprehension')
              OR lower(coalesce(code, '')) IN ('english', 'sub_english', 'sub-english')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_english', 'sub-english')
              THEN 'english'
            WHEN lower(btrim(name)) IN ('speed maths', 'speed_maths')
              OR lower(coalesce(code, '')) IN ('speed_maths', 'sub_speed_maths', 'sub-speed-maths', 'sub_speed')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_speed_maths', 'sub-speed-maths', 'sub_speed')
              THEN 'speed_maths'
            WHEN lower(btrim(name)) IN ('computer knowledge', 'computer awareness', 'computer')
              OR lower(coalesce(code, '')) IN ('computer_knowledge', 'sub_computer_knowledge', 'sub-computer-knowledge', 'sub_computer')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_computer_knowledge', 'sub-computer-knowledge', 'sub_computer')
              THEN 'computer_knowledge'
            WHEN lower(btrim(name)) IN ('quantitative aptitude', 'quant', 'mathematics & quantitative aptitude')
              OR lower(coalesce(code, '')) IN ('quantitative_aptitude', 'sub_quant', 'sub-quant')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_quant', 'sub-quant')
              THEN 'quantitative_aptitude'
            WHEN lower(btrim(name)) IN ('verbal reasoning', 'logical reasoning', 'reasoning', 'reasoning ability', 'general intelligence and reasoning', 'logical & analytical reasoning')
              OR lower(coalesce(code, '')) IN ('verbal_reasoning', 'sub_verbal_reasoning', 'sub_reasoning')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_verbal_reasoning', 'sub_reasoning', 'sub-reasoning')
              THEN 'verbal_reasoning'
            WHEN lower(btrim(name)) IN ('general awareness', 'general knowledge', 'general awareness & gk', 'general awareness / banking awareness')
              OR lower(coalesce(code, '')) IN ('general_awareness', 'gk', 'sub_general_awareness', 'sub_ga')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_general_awareness', 'sub_ga', 'sub-ga')
              THEN 'general_awareness'
            WHEN lower(btrim(name)) = 'professional knowledge'
              OR lower(coalesce(code, '')) IN ('professional_knowledge', 'sub_professional_knowledge', 'sub_pk')
              OR lower(CASE WHEN id ~ '^[0-9a-fA-F-]+:' THEN split_part(id, ':', 2) ELSE id END) IN ('sub_professional_knowledge', 'sub_pk', 'sub-pk')
              THEN 'professional_knowledge'
            ELSE lower(btrim(name))
          END
        )) AS canonical_group
      FROM public.user_subjects
    ),
    ranked AS (
      SELECT
        *,
        first_value(id) OVER (
          PARTITION BY user_id, canonical_group
          ORDER BY
            (id = stripped_id AND id NOT LIKE '%:%') DESC,
            (is_archived = false) DESC,
            (id IN ('sub_quant', 'sub_verbal_reasoning', 'sub_speed_maths', 'sub_general_awareness', 'sub_computer_knowledge', 'sub_professional_knowledge', 'sub_english')) DESC,
            created_at ASC,
            id ASC
        ) AS winning_id
      FROM normalized
    )
    SELECT user_id, id AS old_id, winning_id
    FROM ranked
    WHERE id <> winning_id
  LOOP
    -- Repoint dependent tables safely before removing duplicate subject row
    UPDATE public.user_subject_topics ust
      SET subject_id = rec.winning_id
      WHERE ust.user_id = rec.user_id
        AND ust.subject_id = rec.old_id
        AND NOT EXISTS (
          SELECT 1 FROM public.user_subject_topics existing
          WHERE existing.user_id = rec.user_id
            AND existing.subject_id = rec.winning_id
            AND lower(btrim(existing.name)) = lower(btrim(ust.name))
        );

    UPDATE public.timetable_blocks
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.study_sessions
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.study_goals
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.quiz_attempts
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.mistake_notebook_entries
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    UPDATE public.saved_questions
      SET subject_id = rec.winning_id
      WHERE user_id = rec.user_id AND subject_id = rec.old_id;

    DELETE FROM public.user_subjects
      WHERE user_id = rec.user_id AND id = rec.old_id;
  END LOOP;
END $$;

-- 2. Partial unique indexes preventing future active subject duplicates
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_subjects_unique_active_name
  ON public.user_subjects (user_id, lower(btrim(name)))
  WHERE is_archived = false;

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_subjects_unique_active_code
  ON public.user_subjects (user_id, lower(btrim(code)))
  WHERE is_archived = false AND code IS NOT NULL AND btrim(code) <> '';

-- 3. Daily Subject Stories ("Question of the Day") persistence table
CREATE TABLE IF NOT EXISTS public.daily_subject_stories (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  canonical_subject_key TEXT NOT NULL,
  question_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  topic_code TEXT NOT NULL,
  selected_option_id TEXT,
  correct_option_id TEXT,
  is_correct BOOLEAN,
  xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  answered_at TIMESTAMPTZ,
  quiz_attempt_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, date_key, canonical_subject_key)
);

CREATE INDEX IF NOT EXISTS idx_daily_subject_stories_user_date
  ON public.daily_subject_stories(user_id, date_key DESC);

ALTER TABLE public.daily_subject_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS daily_subject_stories_manage_own ON public.daily_subject_stories;
CREATE POLICY daily_subject_stories_manage_own
  ON public.daily_subject_stories
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

COMMIT;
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
  USING (public.is_admin());
-- ============================================================================
-- ZUSTUDY 2.0 (PART 1): Membership Architecture & Server-Enforced Entitlements
-- ============================================================================

create table if not exists public.user_membership_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier text not null default 'free' check (tier in ('free', 'pro')),
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled', 'grace_period', 'pending_verification')),
  source text not null default 'default_free' check (source in ('default_free', 'manual_grant', 'promo_grant', 'future_subscription', 'future_coin_redemption', 'dev_override')),
  started_at timestamptz not null default now(),
  expires_at timestamptz null,
  cancelled_at timestamptz null,
  granted_by text null,
  notes text null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_membership_entitlements_tier_status
  on public.user_membership_entitlements (tier, status);

create index if not exists idx_user_membership_entitlements_expires_at
  on public.user_membership_entitlements (expires_at)
  where expires_at is not null;

-- Keep updated_at current on row modifications
create or replace function public.set_user_membership_entitlements_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_user_membership_entitlements_updated_at
  on public.user_membership_entitlements;

create trigger trg_user_membership_entitlements_updated_at
  before update on public.user_membership_entitlements
  for each row
  execute function public.set_user_membership_entitlements_updated_at();

-- Enable Row-Level Security
alter table public.user_membership_entitlements enable row level security;

-- Authenticated students can only SELECT their own membership row.
-- Direct INSERT / UPDATE / DELETE by authenticated clients is prohibited;
-- only trusted service_role / server functions may mutate membership state.
drop policy if exists "Users can read own membership entitlement"
  on public.user_membership_entitlements;

create policy "Users can read own membership entitlement"
  on public.user_membership_entitlements
  for select
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- Helper RPC: Resolve effective membership tier for the current authenticated user
-- ============================================================================
create or replace function public.get_current_user_membership()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.user_membership_entitlements%rowtype;
  v_effective_tier text := 'free';
  v_is_active_pro boolean := false;
begin
  if v_user_id is null then
    return jsonb_build_object(
      'userId', null,
      'tier', 'free',
      'effectiveTier', 'free',
      'status', 'active',
      'source', 'default_free',
      'isPro', false,
      'startedAt', now(),
      'expiresAt', null,
      'cancelledAt', null
    );
  end if;

  select *
    into v_row
    from public.user_membership_entitlements
   where user_id = v_user_id;

  if not found then
    return jsonb_build_object(
      'userId', v_user_id,
      'tier', 'free',
      'effectiveTier', 'free',
      'status', 'active',
      'source', 'default_free',
      'isPro', false,
      'startedAt', now(),
      'expiresAt', null,
      'cancelledAt', null
    );
  end if;

  if v_row.tier = 'pro'
     and v_row.status in ('active', 'grace_period')
     and (v_row.expires_at is null or v_row.expires_at > now()) then
    v_effective_tier := 'pro';
    v_is_active_pro := true;
  end if;

  return jsonb_build_object(
    'userId', v_row.user_id,
    'tier', v_row.tier,
    'effectiveTier', v_effective_tier,
    'status', v_row.status,
    'source', v_row.source,
    'isPro', v_is_active_pro,
    'startedAt', v_row.started_at,
    'expiresAt', v_row.expires_at,
    'cancelledAt', v_row.cancelled_at,
    'metadata', coalesce(v_row.metadata, '{}'::jsonb),
    'updatedAt', v_row.updated_at
  );
end;
$$;

grant execute on function public.get_current_user_membership() to authenticated;

-- ============================================================================
-- Helper RPC: Enforce Study Room creation quota & privacy rules on the backend
-- Free: max 1 active Public room, 0 new Private rooms (existing private rooms grandfathered)
-- Pro:  max 5 active rooms (any combination of Public or Private)
-- ============================================================================
create or replace function public.check_user_study_room_creation_quota(
  p_requested_privacy text default 'public'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_membership jsonb;
  v_is_pro boolean := false;
  v_total_active integer := 0;
  v_public_active integer := 0;
begin
  if v_user_id is null then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'auth_required',
      'message', 'Please sign in to create a Study Room.'
    );
  end if;

  v_membership := public.get_current_user_membership();
  v_is_pro := coalesce((v_membership ->> 'isPro')::boolean, false);

  if to_regclass('public.community_study_rooms') is not null then
    execute 'select count(*)::int, count(*) filter (where coalesce(visibility, privacy, ''public'') = ''public'')::int from public.community_study_rooms where created_by = $1 and coalesce(status, ''active'') = ''active'''
      into v_total_active, v_public_active
      using v_user_id;
  end if;

  if not v_is_pro then
    if lower(coalesce(p_requested_privacy, 'public')) = 'private' then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'private_room_requires_pro',
        'tier', 'free',
        'maxAllowed', 1,
        'activeCount', v_total_active,
        'message', 'Private Study Rooms are a ZUSTUDY Pro feature.'
      );
    end if;

    if v_public_active >= 1 then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'free_room_limit_reached',
        'tier', 'free',
        'maxAllowed', 1,
        'activeCount', v_public_active,
        'message', 'Free accounts can create 1 active Public Study Room. Upgrade to Pro to create up to 5 Public or Private rooms.'
      );
    end if;

    return jsonb_build_object(
      'allowed', true,
      'reason', null,
      'tier', 'free',
      'maxAllowed', 1,
      'activeCount', v_public_active
    );
  end if;

  if v_total_active >= 5 then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'pro_room_limit_reached',
      'tier', 'pro',
      'maxAllowed', 5,
      'activeCount', v_total_active,
      'message', 'You have reached the maximum of 5 active Study Rooms for ZUSTUDY Pro.'
    );
  end if;

  return jsonb_build_object(
    'allowed', true,
    'reason', null,
    'tier', 'pro',
    'maxAllowed', 5,
    'activeCount', v_total_active
  );
end;
$$;

grant execute on function public.check_user_study_room_creation_quota(text) to authenticated;

-- ============================================================================
-- Helper RPC: Return entitled topic questions count metadata for current user
-- ============================================================================
create or replace function public.get_entitled_topic_question_limit()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_membership jsonb;
  v_is_pro boolean := false;
begin
  v_membership := public.get_current_user_membership();
  v_is_pro := coalesce((v_membership ->> 'isPro')::boolean, false);
  if v_is_pro then
    return 50;
  end if;
  return 25;
end;
$$;

grant execute on function public.get_entitled_topic_question_limit() to authenticated;
-- ZUSTUDY 2.0 Part 2: Complete Monetization, Regional Pricing, Razorpay Payments,
-- Promotions, Coupons, Z-Coins Wallet & Ledger, Referrals, Rewards Shop, and Admin Commerce.
-- Extends Part 1 public.user_membership_entitlements without creating any competing membership table.

-- ============================================================================
-- 1. EXTEND PART 1 user_membership_entitlements SAFELY
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'user_membership_entitlements_source_check'
      AND conrelid = 'public.user_membership_entitlements'::regclass
  ) THEN
    ALTER TABLE public.user_membership_entitlements
      DROP CONSTRAINT user_membership_entitlements_source_check;
  END IF;
END $$;

ALTER TABLE public.user_membership_entitlements
  ADD CONSTRAINT user_membership_entitlements_source_check
  CHECK (
    source IN (
      'default_free',
      'manual_grant',
      'promo_grant',
      'payment',
      'coin_redemption',
      'future_subscription',
      'future_coin_redemption',
      'dev_override'
    )
  );

ALTER TABLE public.user_membership_entitlements
  ADD COLUMN IF NOT EXISTS plan_code TEXT,
  ADD COLUMN IF NOT EXISTS active_period_id UUID;

-- ============================================================================
-- 2. COMMERCE FEATURE FLAGS & COMPLIANCE SETTINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.commerce_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_server_locked BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.commerce_settings (key, value_json, description, is_server_locked)
VALUES
  ('COMMERCE_LIVE_ENABLED', 'false'::jsonb, 'Master toggle for live Razorpay production checkout.', false),
  ('RAZORPAY_INTERNATIONAL_ENABLED', 'false'::jsonb, 'Enable USD international Razorpay payments after activation.', false),
  ('ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 'false'::jsonb, 'Legal safeguard: blocks Z-Coins to Pro subscription redemption until approved.', true),
  ('GST_ENABLED', 'false'::jsonb, 'Enable India GST tax invoice breakdown when GSTIN is registered.', false),
  ('GST_RATE_BPS', '1800'::jsonb, 'GST rate in basis points (1800 = 18%).', false),
  ('GST_PRICES_INCLUSIVE', 'true'::jsonb, 'Whether INR launch prices are GST-inclusive when GST is active.', false)
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- 3. REGIONAL PRICING CATALOGUE & PRICE HISTORY COMPLIANCE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.membership_plans (
  code TEXT PRIMARY KEY, -- 'pro_monthly', 'pro_quarterly', 'pro_annual'
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  billing_interval TEXT NOT NULL CHECK (billing_interval IN ('month', 'quarter', 'year')),
  duration_months INTEGER NOT NULL CHECK (duration_months > 0),
  display_order INTEGER NOT NULL DEFAULT 1,
  is_highlighted BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.membership_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code TEXT NOT NULL REFERENCES public.membership_plans(code) ON DELETE CASCADE,
  region_code TEXT NOT NULL CHECK (region_code IN ('IN', 'INTL')),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  reference_amount_minor INTEGER NOT NULL CHECK (reference_amount_minor > 0),
  offer_amount_minor INTEGER NOT NULL CHECK (offer_amount_minor > 0 AND offer_amount_minor <= reference_amount_minor),
  pricing_mode TEXT NOT NULL DEFAULT 'introductory_launch' CHECK (pricing_mode IN ('standard', 'introductory_launch', 'promotional')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (plan_code, region_code, currency)
);

CREATE TABLE IF NOT EXISTS public.membership_price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code TEXT NOT NULL REFERENCES public.membership_plans(code) ON DELETE CASCADE,
  region_code TEXT NOT NULL CHECK (region_code IN ('IN', 'INTL')),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  actual_charged_amount_minor INTEGER NOT NULL CHECK (actual_charged_amount_minor > 0),
  reference_amount_minor INTEGER NOT NULL CHECK (reference_amount_minor > 0),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  change_reason TEXT NOT NULL DEFAULT 'Initial seed',
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_membership_price_history_lookup
  ON public.membership_price_history (plan_code, region_code, currency, recorded_at DESC);

CREATE TABLE IF NOT EXISTS public.membership_promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  campaign_type TEXT NOT NULL DEFAULT 'festival' CHECK (campaign_type IN ('launch', 'festival', 'seasonal', 'exam_drive', 'custom')),
  region_code TEXT NOT NULL DEFAULT 'ALL' CHECK (region_code IN ('ALL', 'IN', 'INTL')),
  plan_codes TEXT[] NOT NULL DEFAULT ARRAY['pro_monthly', 'pro_quarterly', 'pro_annual'],
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_minor', 'override_minor')),
  discount_value INTEGER NOT NULL CHECK (discount_value >= 0),
  banner_label TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'expired', 'archived')),
  priority INTEGER NOT NULL DEFAULT 10,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

-- Seed Plans & Launch Regional Prices (paise for INR, cents for USD)
INSERT INTO public.membership_plans (code, name, description, billing_interval, duration_months, display_order, is_highlighted, is_active)
VALUES
  ('pro_monthly', 'ZUSTUDY Pro Monthly', 'Flexible 1-month prepaid access to all Pro study depth features.', 'month', 1, 1, false, true),
  ('pro_quarterly', 'ZUSTUDY Pro Quarterly', '3-month prepaid preparation cycle for exam sprints and mock seasons.', 'quarter', 3, 2, false, true),
  ('pro_annual', 'ZUSTUDY Pro Annual', 'Full 12-month prepaid study mastery with best value per month.', 'year', 12, 3, true, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.membership_prices (plan_code, region_code, currency, reference_amount_minor, offer_amount_minor, pricing_mode)
VALUES
  ('pro_monthly',   'IN',   'INR', 19900,  9900,  'introductory_launch'),
  ('pro_quarterly', 'IN',   'INR', 49900,  24900, 'introductory_launch'),
  ('pro_annual',    'IN',   'INR', 124900, 49900, 'introductory_launch'),
  ('pro_monthly',   'INTL', 'USD', 799,    399,   'introductory_launch'),
  ('pro_quarterly', 'INTL', 'USD', 1999,   999,   'introductory_launch'),
  ('pro_annual',    'INTL', 'USD', 4999,   1999,  'introductory_launch')
ON CONFLICT (plan_code, region_code, currency) DO NOTHING;

INSERT INTO public.membership_price_history (plan_code, region_code, currency, actual_charged_amount_minor, reference_amount_minor, change_reason)
SELECT plan_code, region_code, currency, offer_amount_minor, reference_amount_minor, 'Initial launch pricing baseline'
FROM public.membership_prices mp
WHERE NOT EXISTS (
  SELECT 1 FROM public.membership_price_history mph
  WHERE mph.plan_code = mp.plan_code AND mph.region_code = mp.region_code AND mph.currency = mp.currency
);

-- ============================================================================
-- 4. COUPON CAMPAIGNS, CODES, HOLDS & REDEMPTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.coupon_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  code_mode TEXT NOT NULL DEFAULT 'shared' CHECK (code_mode IN ('shared', 'bulk_unique')),
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_minor')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  max_discount_minor INTEGER CHECK (max_discount_minor IS NULL OR max_discount_minor > 0),
  min_purchase_minor INTEGER NOT NULL DEFAULT 0 CHECK (min_purchase_minor >= 0),
  region_scope TEXT NOT NULL DEFAULT 'ALL' CHECK (region_scope IN ('ALL', 'IN', 'INTL')),
  currency_scope TEXT CHECK (currency_scope IS NULL OR currency_scope IN ('INR', 'USD')),
  applicable_plan_codes TEXT[] NOT NULL DEFAULT ARRAY['pro_monthly', 'pro_quarterly', 'pro_annual'],
  audience_rule TEXT NOT NULL DEFAULT 'all' CHECK (audience_rule IN ('all', 'new_users_only', 'returning_users_only', 'specific_users')),
  allowed_user_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  max_total_redemptions INTEGER CHECK (max_total_redemptions IS NULL OR max_total_redemptions > 0),
  max_redemptions_per_user INTEGER NOT NULL DEFAULT 1 CHECK (max_redemptions_per_user > 0),
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'expired', 'archived')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (expires_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.coupon_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.coupon_campaigns(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE, -- Always UPPERCASE trimmed
  max_redemptions INTEGER CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  redeemed_count INTEGER NOT NULL DEFAULT 0 CHECK (redeemed_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  assigned_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coupon_codes_upper ON public.coupon_codes (UPPER(code));

-- ============================================================================
-- 5. PURCHASE ORDERS, PAYMENTS, WEBHOOK EVENTS & MEMBERSHIP PERIODS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.membership_purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL REFERENCES public.membership_plans(code),
  billing_country TEXT NOT NULL DEFAULT 'IN',
  detected_country TEXT,
  region_code TEXT NOT NULL CHECK (region_code IN ('IN', 'INTL')),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  list_amount_minor INTEGER NOT NULL CHECK (list_amount_minor >= 0),
  base_offer_amount_minor INTEGER NOT NULL CHECK (base_offer_amount_minor >= 0),
  promotion_id UUID REFERENCES public.membership_promotions(id) ON DELETE SET NULL,
  promotion_discount_minor INTEGER NOT NULL DEFAULT 0 CHECK (promotion_discount_minor >= 0),
  coupon_code_id UUID REFERENCES public.coupon_codes(id) ON DELETE SET NULL,
  coupon_code_snapshot TEXT,
  coupon_discount_minor INTEGER NOT NULL DEFAULT 0 CHECK (coupon_discount_minor >= 0),
  tax_amount_minor INTEGER NOT NULL DEFAULT 0 CHECK (tax_amount_minor >= 0),
  tax_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (tax_rate_bps >= 0),
  final_amount_minor INTEGER NOT NULL CHECK (final_amount_minor >= 0),
  gateway TEXT NOT NULL DEFAULT 'razorpay' CHECK (gateway IN ('razorpay', 'free_coupon', 'admin_grant', 'coin_redemption')),
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'pending_payment', 'paid', 'failed', 'expired', 'refunded', 'cancelled')),
  idempotency_key TEXT NOT NULL UNIQUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_purchase_orders_user ON public.membership_purchase_orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.coupon_reservation_holds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_code_id UUID NOT NULL REFERENCES public.coupon_codes(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.coupon_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.membership_purchase_orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'converted', 'released', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (order_id, coupon_code_id)
);

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_code_id UUID NOT NULL REFERENCES public.coupon_codes(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.coupon_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.membership_purchase_orders(id) ON DELETE CASCADE,
  discount_amount_minor INTEGER NOT NULL CHECK (discount_amount_minor >= 0),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_user ON public.coupon_redemptions (campaign_id, user_id);

CREATE TABLE IF NOT EXISTS public.membership_payment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.membership_purchase_orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature_verified BOOLEAN NOT NULL DEFAULT false,
  payment_method TEXT,
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  status TEXT NOT NULL CHECK (status IN ('authorized', 'captured', 'failed', 'refunded', 'disputed')),
  failure_code TEXT,
  failure_reason TEXT,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  signature_valid BOOLEAN NOT NULL DEFAULT false,
  processed BOOLEAN NOT NULL DEFAULT false,
  processing_error TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.membership_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code TEXT REFERENCES public.membership_plans(code) ON DELETE SET NULL,
  source TEXT NOT NULL CHECK (source IN ('payment', 'manual_grant', 'promo_grant', 'coin_redemption', 'reversal')),
  order_id UUID REFERENCES public.membership_purchase_orders(id) ON DELETE SET NULL,
  duration_months INTEGER NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'extended', 'expired', 'revoked', 'refunded')),
  reason TEXT,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_membership_periods_user ON public.membership_periods (user_id, created_at DESC);

-- ============================================================================
-- 6. Z-COINS WALLET, IMMUTABLE LEDGER & REWARD CONFIGURATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.coin_wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  lifetime_earned INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_earned >= 0),
  lifetime_spent INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_spent >= 0),
  first_league_bonus_claimed BOOLEAN NOT NULL DEFAULT false,
  signup_bonus_claimed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coin_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (
    transaction_type IN (
      'signup_bonus',
      'referral_reward',
      'first_league_participation',
      'league_submission_reward',
      'league_rank_reward',
      'cosmetic_redemption',
      'pro_subscription_redemption',
      'admin_adjustment',
      'reversal'
    )
  ),
  amount INTEGER NOT NULL CHECK (amount <> 0),
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  reference_type TEXT NOT NULL DEFAULT 'system',
  reference_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coin_ledger_user ON public.coin_ledger (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.coin_reward_configurations (
  reward_key TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('onboarding', 'referral', 'weekly_league', 'biweekly_league', 'general')),
  label TEXT NOT NULL,
  coin_amount INTEGER NOT NULL CHECK (coin_amount >= 0),
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.coin_reward_configurations (reward_key, category, label, coin_amount, is_enabled)
VALUES
  ('signup_bonus', 'onboarding', 'New Account Signup Bonus', 200, true),
  ('referral_inviter_reward', 'referral', 'Qualified Referral Reward (Inviter)', 300, true),
  ('first_league_participation', 'general', 'First Ever League Participation Bonus (One-Time)', 50, true),
  ('weekly_league_submission', 'weekly_league', 'Weekly League Valid Submission', 10, true),
  ('weekly_league_rank_1', 'weekly_league', 'Weekly League 1st Place', 700, true),
  ('weekly_league_rank_2', 'weekly_league', 'Weekly League 2nd Place', 300, true),
  ('weekly_league_rank_3_to_10', 'weekly_league', 'Weekly League 3rd to 10th Place', 100, true),
  ('biweekly_league_submission', 'biweekly_league', 'Biweekly League Valid Submission', 10, true),
  ('biweekly_league_rank_1', 'biweekly_league', 'Biweekly League 1st Place', 700, true),
  ('biweekly_league_rank_2', 'biweekly_league', 'Biweekly League 2nd Place', 300, true),
  ('biweekly_league_rank_3_to_10', 'biweekly_league', 'Biweekly League 3rd to 10th Place', 100, true)
ON CONFLICT (reward_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.league_season_reward_snapshots (
  season_id TEXT PRIMARY KEY,
  league_type TEXT NOT NULL CHECK (league_type IN ('weekly', 'biweekly')),
  submission_coins INTEGER NOT NULL DEFAULT 10,
  first_participation_coins INTEGER NOT NULL DEFAULT 50,
  rank_1_coins INTEGER NOT NULL DEFAULT 700,
  rank_2_coins INTEGER NOT NULL DEFAULT 300,
  rank_3_to_10_coins INTEGER NOT NULL DEFAULT 100,
  finalized_at TIMESTAMPTZ,
  frozen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. REFERRAL SYSTEM
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_referral_codes (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.referral_attributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'qualified', 'rewarded', 'rejected', 'under_review')),
  email_verified BOOLEAN NOT NULL DEFAULT false,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  study_activity_completed BOOLEAN NOT NULL DEFAULT false,
  rejection_reason TEXT,
  qualified_at TIMESTAMPTZ,
  rewarded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (inviter_user_id <> invitee_user_id)
);

CREATE TABLE IF NOT EXISTS public.referral_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attribution_id UUID NOT NULL UNIQUE REFERENCES public.referral_attributions(id) ON DELETE CASCADE,
  inviter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coin_amount INTEGER NOT NULL CHECK (coin_amount > 0),
  ledger_entry_id UUID REFERENCES public.coin_ledger(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 8. Z-COINS REWARDS SHOP & PERMANENT INVENTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.zcoin_reward_catalog (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (
    category IN (
      'pro_membership',
      'profile_theme',
      'avatar_frame',
      'avatar_aura',
      'decoration_effect',
      'outfit_accessory'
    )
  ),
  name TEXT NOT NULL,
  name_hi TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_hi TEXT NOT NULL DEFAULT '',
  coin_price INTEGER NOT NULL CHECK (coin_price > 0),
  rarity TEXT NOT NULL DEFAULT 'silver' CHECK (rarity IN ('bronze', 'silver', 'gold', 'diamond')),
  asset_key TEXT NOT NULL,
  linked_reward_id TEXT,
  linked_plan_code TEXT REFERENCES public.membership_plans(code) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  requires_feature_flag TEXT,
  display_order INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.zcoin_reward_catalog (
  id, category, name, name_hi, description, description_hi,
  coin_price, rarity, asset_key, linked_reward_id, linked_plan_code, requires_feature_flag, display_order
)
VALUES
  -- Pro Membership redemptions (gated by ENABLE_SUBSCRIPTION_COIN_REDEMPTION)
  ('shop_pro_1m', 'pro_membership', '1 Month ZUSTUDY Pro', '1 माह ZUSTUDY प्रो', 'Redeem 1 calendar month of ZUSTUDY Pro using earned Z-Coins.', 'अर्जित Z-Coins से 1 माह की ZUSTUDY प्रो सदस्यता प्राप्त करें।', 2000, 'gold', 'pro_monthly', NULL, 'pro_monthly', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 1),
  ('shop_pro_3m', 'pro_membership', '3 Months ZUSTUDY Pro', '3 माह ZUSTUDY प्रो', 'Redeem 3 calendar months of ZUSTUDY Pro using earned Z-Coins.', 'अर्जित Z-Coins से 3 माह की ZUSTUDY प्रो सदस्यता प्राप्त करें।', 5000, 'gold', 'pro_quarterly', NULL, 'pro_quarterly', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 2),
  ('shop_pro_12m', 'pro_membership', '12 Months ZUSTUDY Pro', '12 माह ZUSTUDY प्रो', 'Redeem a full year of ZUSTUDY Pro using earned Z-Coins.', 'अर्जित Z-Coins से पूरे 12 माह की ZUSTUDY प्रो सदस्यता प्राप्त करें।', 15000, 'diamond', 'pro_annual', NULL, 'pro_annual', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 3),
  -- Profile Themes
  ('shop_theme_community', 'profile_theme', 'Community Profile Theme', 'कम्युनिटी प्रोफ़ाइल थीम', 'Warm editorial community card palette with deep terracotta accents and crisp scholarly gridlines.', 'गर्म कम्युनिटी पैलेट और स्पष्ट शैक्षणिक ग्रिडलाइन वाली विशेष प्रोफ़ाइल थीम।', 500, 'silver', 'theme_community_scholar', 'reward_theme_community_scholar', NULL, NULL, 10),
  ('shop_theme_celestial', 'profile_theme', 'Celestial Midnight Theme', 'सेलेस्टियल मिडनाइट थीम', 'Deep indigo nebula backdrop with golden starlight constellations for your profile banner.', 'गहरे इंडिगो और सुनहरे तारों वाला प्रोफ़ाइल बैनर थीम।', 750, 'diamond', 'theme_pro_celestial', 'reward_theme_pro_celestial', NULL, NULL, 11),
  -- Avatar Frames
  ('shop_frame_cosmic', 'avatar_frame', 'Cosmic Frame', 'कॉस्मिक फ्रेम', 'Permanent starlit violet ring with orbiting constellation nodes around your avatar.', 'आपके अवतार के चारों ओर स्थायी कॉस्मिक तारों वाला फ्रेम।', 400, 'silver', 'frame_cosmic_nebula', 'reward_frame_cosmic_nebula', NULL, NULL, 20),
  ('shop_frame_diamond', 'avatar_frame', 'Diamond Frame', 'डायमंड फ्रेम', 'Permanent crystalline cyan prism ring crafted for high-discipline scholars.', 'अनुशासित विद्यार्थियों के लिए स्थायी डायमंड प्रिज्म फ्रेम।', 1000, 'diamond', 'frame_diamond_prism', 'reward_frame_diamond_prism', NULL, NULL, 21),
  ('shop_frame_golden_elite', 'avatar_frame', 'Golden Elite Frame', 'गोल्डन एलीट फ्रेम', 'Permanent brushed gold laurel frame that stays yours forever.', 'स्थायी ब्रश्ड गोल्ड एलीट अवतार फ्रेम।', 1200, 'gold', 'frame_golden_elite', 'reward_frame_golden_elite', NULL, NULL, 22),
  -- Avatar Auras
  ('shop_aura_scholar', 'avatar_aura', 'Avatar Aura', 'अवतार ऑरा', 'Soft radiant halo surrounding your avatar across Profile, Study Rooms, and Leagues.', 'प्रोफ़ाइल, स्टडी रूम और लीग में दिखने वाला सौम्य अवतार ऑरा।', 600, 'gold', 'starlight_particles', 'reward_acc_starlight_particles', NULL, NULL, 30),
  ('shop_aura_cosmic', 'avatar_aura', 'Cosmic Aura', 'कॉस्मिक ऑरा', 'Luminous celestial aura ring permanently unlocked for your student identity.', 'आपकी प्रोफ़ाइल के लिए स्थायी कॉस्मिक ऑरा।', 900, 'diamond', 'cosmic_aura', 'reward_acc_cosmic_aura', NULL, NULL, 31),
  -- Decorations & Effects
  ('shop_effect_particles', 'decoration_effect', 'Premium Particle Effect', 'प्रीमियम पार्टिकल इफेक्ट', 'Subtle orbiting starlight sparkles for your avatar showcase.', 'आपके अवतार शोकेस के लिए स्थायी पार्टिकल इफेक्ट।', 750, 'gold', 'effect_starlight_spark', NULL, NULL, NULL, 40),
  ('shop_decor_crest', 'decoration_effect', 'Exclusive Profile Decoration', 'विशेष प्रोफ़ाइल डेकोरेशन', 'Geometric laurel ribbon decoration accent for your public scholar card.', 'आपके पब्लिक स्कॉलर कार्ड के लिए विशेष लॉरेल डेकोरेशन।', 500, 'silver', 'decor_laurel_ribbon', NULL, NULL, NULL, 41),
  -- Outfits & Accessories
  ('shop_outfit_commander', 'outfit_accessory', 'Scholar Commander Coat', 'स्कॉलर कमांडर कोट', 'Tailored academic blazer permanently unlocked in your Avatar Studio.', 'अवतार स्टूडियो के लिए स्थायी अकादमिक कमांडर कोट।', 650, 'gold', 'pro_commander_coat', NULL, NULL, NULL, 50),
  ('shop_acc_royal_brooch', 'outfit_accessory', 'Royal Scholar Insignia', 'रॉयल स्कॉलर प्रतीक', 'Permanent gold emblem brooch for your avatar lapel.', 'आपके अवतार के लिए स्थायी रॉयल स्कॉलर प्रतीक।', 550, 'gold', 'royal_scholar_brooch', 'reward_acc_royal_scholar_brooch', NULL, NULL, 51)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.user_reward_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_item_id TEXT NOT NULL REFERENCES public.zcoin_reward_catalog(id) ON DELETE CASCADE,
  asset_key TEXT NOT NULL,
  linked_reward_id TEXT,
  ownership_type TEXT NOT NULL DEFAULT 'permanent_coin_purchase' CHECK (ownership_type IN ('permanent_coin_purchase', 'admin_grant')),
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, reward_item_id)
);

CREATE TABLE IF NOT EXISTS public.reward_redemption_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_item_id TEXT NOT NULL REFERENCES public.zcoin_reward_catalog(id),
  coins_spent INTEGER NOT NULL CHECK (coins_spent > 0),
  ledger_entry_id UUID REFERENCES public.coin_ledger(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'reversed', 'blocked')),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (STRICT DENY BY DEFAULT FOR CLIENT WRITES)
-- ============================================================================
ALTER TABLE public.commerce_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_reservation_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_reward_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_season_reward_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_attributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zcoin_reward_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reward_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_redemption_transactions ENABLE ROW LEVEL SECURITY;

-- Public catalogue reads (safe non-secret configuration)
CREATE POLICY "Public read active membership plans" ON public.membership_plans FOR SELECT USING (is_active = true);
CREATE POLICY "Public read active membership prices" ON public.membership_prices FOR SELECT USING (is_active = true);
CREATE POLICY "Public read price history" ON public.membership_price_history FOR SELECT USING (true);
CREATE POLICY "Public read active promotions" ON public.membership_promotions FOR SELECT USING (status IN ('active', 'scheduled'));
CREATE POLICY "Public read commerce settings" ON public.commerce_settings FOR SELECT USING (true);
CREATE POLICY "Public read coin reward configs" ON public.coin_reward_configurations FOR SELECT USING (true);
CREATE POLICY "Public read league reward snapshots" ON public.league_season_reward_snapshots FOR SELECT USING (true);
CREATE POLICY "Public read active zcoin reward catalog" ON public.zcoin_reward_catalog FOR SELECT USING (is_active = true);

-- Student self-read policies (no student INSERT/UPDATE/DELETE directly)
CREATE POLICY "Users read own purchase orders" ON public.membership_purchase_orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own payment records" ON public.membership_payment_records FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own membership periods" ON public.membership_periods FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own coupon redemptions" ON public.coupon_redemptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own coin wallet" ON public.coin_wallets FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own coin ledger" ON public.coin_ledger FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own referral code" ON public.user_referral_codes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own referral attributions" ON public.referral_attributions FOR SELECT TO authenticated USING (auth.uid() = inviter_user_id OR auth.uid() = invitee_user_id);
CREATE POLICY "Users read own referral rewards" ON public.referral_rewards FOR SELECT TO authenticated USING (auth.uid() = inviter_user_id);
CREATE POLICY "Users read own reward inventory" ON public.user_reward_inventory FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own reward redemptions" ON public.reward_redemption_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ============================================================================
-- 10. TRANSACTIONAL SECURITY DEFINER RPC FUNCTIONS
-- ============================================================================

-- Helper: Calendar months arithmetic preserving month-end & leap years in UTC
CREATE OR REPLACE FUNCTION public.add_calendar_months(base_ts TIMESTAMPTZ, months_to_add INTEGER)
RETURNS TIMESTAMPTZ
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT base_ts + make_interval(months => months_to_add);
$$;

-- Helper: Activate or extend Pro membership cleanly on public.user_membership_entitlements
CREATE OR REPLACE FUNCTION public.activate_pro_membership_period(
  p_user_id UUID,
  p_plan_code TEXT,
  p_duration_months INTEGER,
  p_source TEXT,
  p_order_id UUID DEFAULT NULL,
  p_granted_by UUID DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.user_membership_entitlements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.user_membership_entitlements%ROWTYPE;
  v_now TIMESTAMPTZ := now();
  v_base_start TIMESTAMPTZ;
  v_new_expires TIMESTAMPTZ;
  v_period_id UUID;
  v_result public.user_membership_entitlements%ROWTYPE;
BEGIN
  IF p_duration_months <= 0 THEN
    RAISE EXCEPTION 'Duration months must be positive';
  END IF;

  SELECT * INTO v_existing
  FROM public.user_membership_entitlements
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF FOUND AND v_existing.tier = 'pro' AND v_existing.status = 'active'
     AND v_existing.expires_at IS NOT NULL AND v_existing.expires_at > v_now THEN
    v_base_start := v_existing.expires_at;
  ELSE
    v_base_start := v_now;
  END IF;

  v_new_expires := public.add_calendar_months(v_base_start, p_duration_months);

  INSERT INTO public.membership_periods (
    user_id, plan_code, source, order_id, duration_months,
    starts_at, ends_at, status, reason, granted_by
  )
  VALUES (
    p_user_id, p_plan_code, p_source, p_order_id, p_duration_months,
    v_base_start, v_new_expires, 'active', p_reason, p_granted_by
  )
  RETURNING id INTO v_period_id;

  INSERT INTO public.user_membership_entitlements (
    user_id, tier, status, source, started_at, expires_at,
    cancelled_at, granted_by, notes, plan_code, active_period_id, updated_at
  )
  VALUES (
    p_user_id, 'pro', 'active', p_source, v_now, v_new_expires,
    NULL, p_granted_by, p_reason, p_plan_code, v_period_id, v_now
  )
  ON CONFLICT (user_id) DO UPDATE SET
    tier = 'pro',
    status = 'active',
    source = EXCLUDED.source,
    started_at = CASE
      WHEN public.user_membership_entitlements.tier = 'pro'
       AND public.user_membership_entitlements.status = 'active'
       AND public.user_membership_entitlements.expires_at > v_now
      THEN public.user_membership_entitlements.started_at
      ELSE v_now
    END,
    expires_at = v_new_expires,
    cancelled_at = NULL,
    granted_by = COALESCE(EXCLUDED.granted_by, public.user_membership_entitlements.granted_by),
    notes = COALESCE(EXCLUDED.notes, public.user_membership_entitlements.notes),
    plan_code = COALESCE(EXCLUDED.plan_code, public.user_membership_entitlements.plan_code),
    active_period_id = v_period_id,
    updated_at = v_now
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

-- Atomic Z-Coin credit or debit with strict idempotency & non-negative balance lock
CREATE OR REPLACE FUNCTION public.apply_zcoin_ledger_entry_atomic(
  p_user_id UUID,
  p_transaction_type TEXT,
  p_amount INTEGER,
  p_reference_type TEXT,
  p_reference_id TEXT,
  p_idempotency_key TEXT,
  p_description TEXT DEFAULT '',
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_created_by UUID DEFAULT NULL
)
RETURNS public.coin_ledger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.coin_ledger%ROWTYPE;
  v_wallet public.coin_wallets%ROWTYPE;
  v_new_balance INTEGER;
  v_inserted public.coin_ledger%ROWTYPE;
BEGIN
  IF p_amount = 0 THEN
    RAISE EXCEPTION 'Ledger amount must be non-zero';
  END IF;

  -- Idempotency check
  SELECT * INTO v_existing
  FROM public.coin_ledger
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  INSERT INTO public.coin_wallets (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.coin_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_new_balance := v_wallet.balance + p_amount;
  IF v_new_balance < 0 THEN
    RAISE EXCEPTION 'Insufficient Z-Coins balance (available: %, requested debit: %)', v_wallet.balance, ABS(p_amount);
  END IF;

  UPDATE public.coin_wallets
  SET
    balance = v_new_balance,
    lifetime_earned = CASE WHEN p_amount > 0 THEN lifetime_earned + p_amount ELSE lifetime_earned END,
    lifetime_spent = CASE WHEN p_amount < 0 THEN lifetime_spent + ABS(p_amount) ELSE lifetime_spent END,
    signup_bonus_claimed = CASE WHEN p_transaction_type = 'signup_bonus' THEN true ELSE signup_bonus_claimed END,
    first_league_bonus_claimed = CASE WHEN p_transaction_type = 'first_league_participation' THEN true ELSE first_league_bonus_claimed END,
    updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.coin_ledger (
    user_id, transaction_type, amount, balance_after,
    reference_type, reference_id, idempotency_key,
    description, metadata, created_by
  )
  VALUES (
    p_user_id, p_transaction_type, p_amount, v_new_balance,
    p_reference_type, p_reference_id, p_idempotency_key,
    p_description, COALESCE(p_metadata, '{}'::jsonb), p_created_by
  )
  RETURNING * INTO v_inserted;

  RETURN v_inserted;
END;
$$;

-- Atomic Cosmetic Redemption (prevents double-spend & duplicate ownership)
CREATE OR REPLACE FUNCTION public.redeem_zcoin_reward_atomic(
  p_reward_item_id TEXT,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_item public.zcoin_reward_catalog%ROWTYPE;
  v_flag_enabled BOOLEAN := false;
  v_ledger public.coin_ledger%ROWTYPE;
  v_plan public.membership_plans%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_item
  FROM public.zcoin_reward_catalog
  WHERE id = p_reward_item_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward item not found or inactive';
  END IF;

  IF v_item.category = 'pro_membership' THEN
    SELECT COALESCE((value_json)::boolean, false) INTO v_flag_enabled
    FROM public.commerce_settings
    WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

    IF NOT v_flag_enabled THEN
      RAISE EXCEPTION 'Subscription redemption with Z-Coins is currently disabled pending regulatory clearance.';
    END IF;

    SELECT * INTO v_plan FROM public.membership_plans WHERE code = v_item.linked_plan_code;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Linked membership plan not found';
    END IF;

    v_ledger := public.apply_zcoin_ledger_entry_atomic(
      v_user_id,
      'pro_subscription_redemption',
      -v_item.coin_price,
      'reward_item',
      v_item.id,
      p_idempotency_key,
      'Redeemed ' || v_item.name || ' using Z-Coins',
      jsonb_build_object('plan_code', v_plan.code),
      v_user_id
    );

    PERFORM public.activate_pro_membership_period(
      v_user_id,
      v_plan.code,
      v_plan.duration_months,
      'coin_redemption',
      NULL,
      NULL,
      'Redeemed via Z-Coins Rewards Shop'
    );
  ELSE
    IF EXISTS (
      SELECT 1 FROM public.user_reward_inventory
      WHERE user_id = v_user_id AND reward_item_id = v_item.id
    ) THEN
      RAISE EXCEPTION 'Reward already owned';
    END IF;

    v_ledger := public.apply_zcoin_ledger_entry_atomic(
      v_user_id,
      'cosmetic_redemption',
      -v_item.coin_price,
      'reward_item',
      v_item.id,
      p_idempotency_key,
      'Purchased cosmetic: ' || v_item.name,
      jsonb_build_object('asset_key', v_item.asset_key),
      v_user_id
    );

    INSERT INTO public.user_reward_inventory (
      user_id, reward_item_id, asset_key, linked_reward_id, ownership_type
    )
    VALUES (
      v_user_id, v_item.id, v_item.asset_key, v_item.linked_reward_id, 'permanent_coin_purchase'
    )
    ON CONFLICT (user_id, reward_item_id) DO NOTHING;
  END IF;

  INSERT INTO public.reward_redemption_transactions (
    user_id, reward_item_id, coins_spent, ledger_entry_id, status, idempotency_key
  )
  VALUES (
    v_user_id, v_item.id, v_item.coin_price, v_ledger.id, 'completed', p_idempotency_key
  )
  ON CONFLICT (idempotency_key) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', true,
    'reward_item_id', v_item.id,
    'coins_spent', v_item.coin_price,
    'balance_after', v_ledger.balance_after
  );
END;
$$;

-- Restrict sensitive server-only functions from direct client RPC invocation
REVOKE ALL ON FUNCTION public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_zcoin_ledger_entry_atomic(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_zcoin_reward_atomic(TEXT, TEXT) TO authenticated;
-- ============================================================================
-- ZUSTUDY 2.0 - PART 3: ENABLE Z-COINS TO PRO SUBSCRIPTION REDEMPTION
-- Incremental, non-destructive migration preserving all existing user data,
-- entitlements, wallets, ledgers, and reward inventory.
-- ============================================================================

-- 1. Enable closed-loop loyalty reward redemption for ZUSTUDY Pro subscriptions
--    while keeping an admin-controlled toggle with full backend enforcement.
UPDATE public.commerce_settings
SET
  value_json = 'true'::jsonb,
  description = 'Controls whether students can redeem earned closed-loop Z-Coins for ZUSTUDY Pro calendar-month reward passes.',
  is_server_locked = false,
  updated_at = NOW()
WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

INSERT INTO public.commerce_settings (key, value_json, description, is_server_locked)
VALUES (
  'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
  'true'::jsonb,
  'Controls whether students can redeem earned closed-loop Z-Coins for ZUSTUDY Pro calendar-month reward passes.',
  false
)
ON CONFLICT (key) DO NOTHING;

-- 2. Add authorized admin RPC to toggle ENABLE_SUBSCRIPTION_COIN_REDEMPTION
--    with explicit role verification and audit trail recording.
CREATE OR REPLACE FUNCTION public.admin_set_subscription_coin_redemption(
  p_enabled BOOLEAN,
  p_reason TEXT DEFAULT 'Admin updated Z-Coins Pro redemption toggle'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_prev BOOLEAN := false;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Unauthorized: admin privileges required.';
  END IF;

  IF p_reason IS NULL OR LENGTH(TRIM(p_reason)) = 0 THEN
    RAISE EXCEPTION 'An explicit audit reason is required.';
  END IF;

  SELECT COALESCE((value_json)::boolean, false) INTO v_prev
  FROM public.commerce_settings
  WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

  UPDATE public.commerce_settings
  SET
    value_json = to_jsonb(p_enabled),
    updated_by = v_admin_id,
    updated_at = NOW()
  WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

  RETURN jsonb_build_object(
    'ok', true,
    'previous', v_prev,
    'enabled', p_enabled,
    'updated_by', v_admin_id,
    'reason', TRIM(p_reason)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) TO authenticated;

-- 3. Strengthen redeem_zcoin_reward_atomic idempotency guard for duplicate requests
CREATE OR REPLACE FUNCTION public.redeem_zcoin_reward_atomic(
  p_reward_item_id TEXT,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_item public.zcoin_reward_catalog%ROWTYPE;
  v_flag_enabled BOOLEAN := false;
  v_ledger public.coin_ledger%ROWTYPE;
  v_plan public.membership_plans%ROWTYPE;
  v_existing_tx public.reward_redemption_transactions%ROWTYPE;
  v_wallet_balance INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_idempotency_key IS NULL OR LENGTH(TRIM(p_idempotency_key)) = 0 THEN
    RAISE EXCEPTION 'Idempotency key is required';
  END IF;

  -- Idempotency short-circuit for duplicate requests
  SELECT * INTO v_existing_tx
  FROM public.reward_redemption_transactions
  WHERE idempotency_key = p_idempotency_key AND user_id = v_user_id;

  IF FOUND THEN
    SELECT COALESCE(balance, 0) INTO v_wallet_balance
    FROM public.user_coin_wallets
    WHERE user_id = v_user_id;

    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'reward_item_id', v_existing_tx.reward_item_id,
      'coins_spent', v_existing_tx.coins_spent,
      'balance_after', v_wallet_balance
    );
  END IF;

  SELECT * INTO v_item
  FROM public.zcoin_reward_catalog
  WHERE id = p_reward_item_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward item not found or inactive';
  END IF;

  IF v_item.category = 'pro_membership' THEN
    SELECT COALESCE((value_json)::boolean, false) INTO v_flag_enabled
    FROM public.commerce_settings
    WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

    IF NOT v_flag_enabled THEN
      RAISE EXCEPTION 'Redeeming Z-Coins for Pro subscriptions is currently disabled by administrator settings.';
    END IF;

    SELECT * INTO v_plan FROM public.membership_plans WHERE code = v_item.linked_plan_code;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Linked membership plan not found';
    END IF;

    v_ledger := public.apply_zcoin_ledger_entry_atomic(
      v_user_id,
      'pro_subscription_redemption',
      -v_item.coin_price,
      'reward_item',
      v_item.id,
      p_idempotency_key,
      'Redeemed ' || v_item.name || ' using Z-Coins',
      jsonb_build_object('plan_code', v_plan.code, 'duration_months', v_plan.duration_months),
      v_user_id
    );

    PERFORM public.activate_pro_membership_period(
      v_user_id,
      v_plan.code,
      v_plan.duration_months,
      'coin_redemption',
      NULL,
      NULL,
      'Redeemed ' || v_item.name || ' via Z-Coins Rewards Shop'
    );
  ELSE
    IF EXISTS (
      SELECT 1 FROM public.user_reward_inventory
      WHERE user_id = v_user_id AND reward_item_id = v_item.id
    ) THEN
      RAISE EXCEPTION 'Reward already owned';
    END IF;

    v_ledger := public.apply_zcoin_ledger_entry_atomic(
      v_user_id,
      'cosmetic_redemption',
      -v_item.coin_price,
      'reward_item',
      v_item.id,
      p_idempotency_key,
      'Unlocked permanent cosmetic: ' || v_item.name,
      jsonb_build_object('asset_key', v_item.asset_key),
      v_user_id
    );

    INSERT INTO public.user_reward_inventory (
      user_id, reward_item_id, asset_key, linked_reward_id, ownership_type
    )
    VALUES (
      v_user_id, v_item.id, v_item.asset_key, v_item.linked_reward_id, 'permanent_coin_purchase'
    )
    ON CONFLICT (user_id, reward_item_id) DO NOTHING;
  END IF;

  INSERT INTO public.reward_redemption_transactions (
    user_id, reward_item_id, coins_spent, ledger_entry_id, status, idempotency_key
  )
  VALUES (
    v_user_id, v_item.id, v_item.coin_price, v_ledger.id, 'completed', p_idempotency_key
  )
  ON CONFLICT (idempotency_key) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'reward_item_id', v_item.id,
    'coins_spent', v_item.coin_price,
    'balance_after', v_ledger.balance_after
  );
END;
$$;
-- ============================================================================
-- ZUSTUDY 2.0 — Production Security Hardening & Commerce Integrity Migration
-- Migration: 20261119000004_production_security_hardening.sql
--
-- Strictly additive migration (never modifies or deletes prior migrations).
-- Remediates P0/P1 findings from the National Launch Security & Payment Audit:
--   1. Restores safe production default: ENABLE_SUBSCRIPTION_COIN_REDEMPTION = false
--      (server-locked until legal/tax review completes; admin toggle & schema remain intact).
--   2. Fixes broken references from migration 20261119000003:
--        - public.is_admin_user() -> public.is_admin()
--        - public.user_coin_wallets -> public.coin_wallets
--   3. Prevents double-activation race conditions between frontend verify and
--      Razorpay webhook via partial unique index on membership_periods(order_id)
--      and idempotency short-circuit inside activate_pro_membership_period.
--   4. Adds atomic refund revocation RPC (revoke_membership_period_for_refund).
--   5. Adds atomic row-locked coupon reservation & redemption conversion RPCs
--      (reserve_coupon_hold_atomic, convert_coupon_hold_to_redemption).
--   6. Enforces append-only immutability trigger on public.coin_ledger.
--   7. Explicitly revokes client write privileges on server-authoritative commerce
--      tables, grants service_role execution on server-only RPCs, and adds
--      public.is_admin() SELECT policies for Admin Commerce Center.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. PRODUCTION-SAFE DEFAULT POLICY FLAGS
-- ----------------------------------------------------------------------------
INSERT INTO public.commerce_settings (key, value_json, is_server_locked, description)
VALUES
  (
    'COMMERCE_LIVE_ENABLED',
    'false'::jsonb,
    true,
    'Master switch for live Razorpay checkout. Must remain false until KYC, legal review, and webhook verification complete.'
  ),
  (
    'RAZORPAY_INTERNATIONAL_ENABLED',
    'false'::jsonb,
    true,
    'Enables international USD checkout via Razorpay once international payments are approved.'
  ),
  (
    'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    'false'::jsonb,
    true,
    'Disabled by default for national launch until legal/tax review completes. Can be enabled explicitly by a verified admin + server env.'
  )
ON CONFLICT (key) DO UPDATE
SET
  value_json = EXCLUDED.value_json,
  is_server_locked = EXCLUDED.is_server_locked,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ----------------------------------------------------------------------------
-- 2. APPEND-ONLY IMMUTABILITY TRIGGER ON public.coin_ledger
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_coin_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'public.coin_ledger is strictly append-only; % operations are forbidden. Insert a compensating adjustment entry instead.', TG_OP;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_coin_ledger_mutation() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_prevent_coin_ledger_mutation ON public.coin_ledger;
CREATE TRIGGER trg_prevent_coin_ledger_mutation
  BEFORE UPDATE OR DELETE ON public.coin_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_coin_ledger_mutation();

-- ----------------------------------------------------------------------------
-- 3. DB-LEVEL DOUBLE-ACTIVATION GUARD ON public.membership_periods
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS idx_membership_periods_order_id_unique
  ON public.membership_periods (order_id)
  WHERE order_id IS NOT NULL AND status <> 'revoked';

-- Hardened activate_pro_membership_period:
-- - Idempotent short-circuit if p_order_id was already activated
-- - Row-level lock on user_membership_entitlements
-- - Explicit TEXT cast on p_granted_by
DROP FUNCTION IF EXISTS public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT);

CREATE OR REPLACE FUNCTION public.activate_pro_membership_period(
  p_user_id UUID,
  p_plan_code TEXT,
  p_duration_months INTEGER,
  p_source TEXT,
  p_order_id UUID DEFAULT NULL,
  p_granted_by UUID DEFAULT NULL,
  p_reason TEXT DEFAULT 'Pro membership activated'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_existing RECORD;
  v_existing_period RECORD;
  v_base_start TIMESTAMPTZ;
  v_new_end TIMESTAMPTZ;
  v_period_id UUID;
  v_was_extended BOOLEAN := FALSE;
BEGIN
  IF p_duration_months IS NULL OR p_duration_months <= 0 THEN
    RAISE EXCEPTION 'Duration months must be positive';
  END IF;

  -- Lock entitlement row for this user if it exists to serialize concurrent activations
  SELECT * INTO v_existing
  FROM public.user_membership_entitlements
  WHERE user_id = p_user_id
  FOR UPDATE;

  -- Idempotency check: if this order already created an unrevoked membership period, return safely
  IF p_order_id IS NOT NULL THEN
    SELECT * INTO v_existing_period
    FROM public.membership_periods
    WHERE order_id = p_order_id
      AND status <> 'revoked'
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'user_id', p_user_id,
        'period_id', v_existing_period.id,
        'tier', COALESCE(v_existing.tier, 'pro'),
        'status', COALESCE(v_existing.status, 'active'),
        'starts_at', v_existing_period.starts_at,
        'expires_at', COALESCE(v_existing.expires_at, v_existing_period.ends_at),
        'was_extended', (v_existing_period.status = 'extended'),
        'already_processed', TRUE
      );
    END IF;
  END IF;

  IF FOUND
     AND v_existing.tier = 'pro'
     AND v_existing.status = 'active'
     AND v_existing.expires_at IS NOT NULL
     AND v_existing.expires_at > v_now THEN
    v_base_start := v_existing.expires_at;
    v_was_extended := TRUE;
  ELSE
    v_base_start := v_now;
  END IF;

  v_new_end := v_base_start + make_interval(months => p_duration_months);

  INSERT INTO public.membership_periods (
    user_id,
    plan_code,
    source,
    order_id,
    duration_months,
    starts_at,
    ends_at,
    status,
    reason,
    granted_by
  )
  VALUES (
    p_user_id,
    p_plan_code,
    p_source,
    p_order_id,
    p_duration_months,
    v_base_start,
    v_new_end,
    CASE WHEN v_was_extended THEN 'extended' ELSE 'active' END,
    p_reason,
    p_granted_by
  )
  RETURNING id INTO v_period_id;

  INSERT INTO public.user_membership_entitlements (
    user_id,
    tier,
    status,
    source,
    started_at,
    expires_at,
    cancelled_at,
    granted_by,
    notes,
    metadata,
    updated_at
  )
  VALUES (
    p_user_id,
    'pro',
    'active',
    p_source,
    v_now,
    v_new_end,
    NULL,
    p_granted_by::text,
    p_reason,
    jsonb_build_object(
      'plan_code', p_plan_code,
      'active_period_id', v_period_id,
      'last_order_id', p_order_id,
      'was_extended', v_was_extended
    ),
    v_now
  )
  ON CONFLICT (user_id) DO UPDATE SET
    tier = 'pro',
    status = 'active',
    source = EXCLUDED.source,
    expires_at = EXCLUDED.expires_at,
    cancelled_at = NULL,
    granted_by = COALESCE(EXCLUDED.granted_by, public.user_membership_entitlements.granted_by),
    notes = EXCLUDED.notes,
    metadata = COALESCE(public.user_membership_entitlements.metadata, '{}'::jsonb) || EXCLUDED.metadata,
    updated_at = v_now;

  RETURN jsonb_build_object(
    'user_id', p_user_id,
    'period_id', v_period_id,
    'tier', 'pro',
    'status', 'active',
    'starts_at', v_base_start,
    'expires_at', v_new_end,
    'was_extended', v_was_extended,
    'already_processed', FALSE
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. ATOMIC REFUND REVOCATION RPC (CALLED BY razorpay-webhook ON refund.processed)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.revoke_membership_period_for_refund(
  p_order_id UUID,
  p_reason TEXT DEFAULT 'Membership revoked due to processed Razorpay refund'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_order RECORD;
  v_remaining_end TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_order
  FROM public.membership_purchase_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('revoked', FALSE, 'reason', 'order_not_found');
  END IF;

  -- Mark order & payment records as refunded
  UPDATE public.membership_purchase_orders
  SET status = 'refunded', updated_at = v_now
  WHERE id = p_order_id;

  UPDATE public.membership_payment_records
  SET status = 'refunded'
  WHERE order_id = p_order_id
    AND status <> 'refunded';

  -- Revoke any membership periods granted by this refunded order
  UPDATE public.membership_periods
  SET status = 'revoked',
      reason = COALESCE(p_reason, reason)
  WHERE order_id = p_order_id
    AND status <> 'revoked';

  -- Check if the student has any other unrevoked active period still valid after v_now
  SELECT MAX(ends_at) INTO v_remaining_end
  FROM public.membership_periods
  WHERE user_id = v_order.user_id
    AND status IN ('active', 'extended')
    AND ends_at > v_now;

  IF v_remaining_end IS NOT NULL THEN
    UPDATE public.user_membership_entitlements
    SET tier = 'pro',
        status = 'active',
        expires_at = v_remaining_end,
        notes = p_reason,
        updated_at = v_now
    WHERE user_id = v_order.user_id;
  ELSE
    UPDATE public.user_membership_entitlements
    SET tier = 'free',
        status = 'cancelled',
        expires_at = v_now,
        cancelled_at = v_now,
        notes = p_reason,
        updated_at = v_now
    WHERE user_id = v_order.user_id;
  END IF;

  RETURN jsonb_build_object(
    'revoked', TRUE,
    'user_id', v_order.user_id,
    'remaining_pro_expires_at', v_remaining_end
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. ATOMIC ROW-LOCKED COUPON RESERVATION & REDEMPTION CONVERSION RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_coupon_hold_atomic(
  p_coupon_code_id UUID,
  p_campaign_id UUID,
  p_user_id UUID,
  p_order_id UUID,
  p_hold_minutes INTEGER DEFAULT 15
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_campaign RECORD;
  v_code RECORD;
  v_total_redemptions INTEGER := 0;
  v_active_holds INTEGER := 0;
  v_user_redemptions INTEGER := 0;
  v_user_active_holds INTEGER := 0;
  v_hold_id UUID;
BEGIN
  -- Serialize concurrent checkouts against this coupon campaign
  SELECT * INTO v_campaign
  FROM public.coupon_campaigns
  WHERE id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'not_found', 'error', 'Coupon campaign not found.');
  END IF;

  SELECT * INTO v_code
  FROM public.coupon_codes
  WHERE id = p_coupon_code_id
    AND campaign_id = p_campaign_id
    AND is_active = TRUE
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'not_found', 'error', 'Coupon code not active.');
  END IF;

  -- Expire stale holds on this campaign
  UPDATE public.coupon_reservation_holds
  SET status = 'expired'
  WHERE campaign_id = p_campaign_id
    AND status = 'held'
    AND expires_at <= v_now;

  SELECT COUNT(*) INTO v_total_redemptions
  FROM public.coupon_redemptions
  WHERE campaign_id = p_campaign_id;

  SELECT COUNT(*) INTO v_active_holds
  FROM public.coupon_reservation_holds
  WHERE campaign_id = p_campaign_id
    AND status = 'held'
    AND expires_at > v_now;

  IF v_campaign.max_total_redemptions IS NOT NULL
     AND (v_total_redemptions + v_active_holds) >= v_campaign.max_total_redemptions THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'usage_limit_reached', 'error', 'Coupon usage limit reached.');
  END IF;

  IF v_code.max_redemptions IS NOT NULL THEN
    IF v_code.redeemed_count + (
      SELECT COUNT(*) FROM public.coupon_reservation_holds
      WHERE coupon_code_id = p_coupon_code_id AND status = 'held' AND expires_at > v_now
    ) >= v_code.max_redemptions THEN
      RETURN jsonb_build_object('ok', FALSE, 'error_code', 'usage_limit_reached', 'error', 'Coupon code usage limit reached.');
    END IF;
  END IF;

  SELECT COUNT(*) INTO v_user_redemptions
  FROM public.coupon_redemptions
  WHERE campaign_id = p_campaign_id
    AND user_id = p_user_id;

  SELECT COUNT(*) INTO v_user_active_holds
  FROM public.coupon_reservation_holds
  WHERE campaign_id = p_campaign_id
    AND user_id = p_user_id
    AND status = 'held'
    AND expires_at > v_now;

  IF (v_user_redemptions + v_user_active_holds) >= GREATEST(1, COALESCE(v_campaign.max_redemptions_per_user, 1)) THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'per_user_limit_reached', 'error', 'Per-user coupon redemption limit reached.');
  END IF;

  INSERT INTO public.coupon_reservation_holds (
    coupon_code_id,
    campaign_id,
    user_id,
    order_id,
    status,
    expires_at
  )
  VALUES (
    p_coupon_code_id,
    p_campaign_id,
    p_user_id,
    p_order_id,
    'held',
    v_now + make_interval(mins => GREATEST(5, COALESCE(p_hold_minutes, 15)))
  )
  RETURNING id INTO v_hold_id;

  RETURN jsonb_build_object('ok', TRUE, 'hold_id', v_hold_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.convert_coupon_hold_to_redemption(
  p_order_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_code RECORD;
  v_existing_redemption UUID;
  v_redemption_id UUID;
BEGIN
  SELECT * INTO v_order
  FROM public.membership_purchase_orders
  WHERE id = p_order_id;

  IF NOT FOUND OR v_order.coupon_code_id IS NULL THEN
    RETURN jsonb_build_object('converted', FALSE, 'reason', 'no_coupon_on_order');
  END IF;

  SELECT id INTO v_existing_redemption
  FROM public.coupon_redemptions
  WHERE order_id = p_order_id
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('converted', TRUE, 'already_converted', TRUE, 'redemption_id', v_existing_redemption);
  END IF;

  SELECT * INTO v_code
  FROM public.coupon_codes
  WHERE id = v_order.coupon_code_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('converted', FALSE, 'reason', 'coupon_code_missing');
  END IF;

  UPDATE public.coupon_reservation_holds
  SET status = 'converted'
  WHERE order_id = p_order_id
    AND coupon_code_id = v_order.coupon_code_id
    AND status = 'held';

  INSERT INTO public.coupon_redemptions (
    coupon_code_id,
    campaign_id,
    user_id,
    order_id,
    discount_amount_minor,
    currency
  )
  VALUES (
    v_code.id,
    v_code.campaign_id,
    v_order.user_id,
    p_order_id,
    COALESCE(v_order.coupon_discount_minor, 0),
    v_order.currency
  )
  RETURNING id INTO v_redemption_id;

  UPDATE public.coupon_codes
  SET redeemed_count = redeemed_count + 1
  WHERE id = v_code.id;

  RETURN jsonb_build_object('converted', TRUE, 'already_converted', FALSE, 'redemption_id', v_redemption_id);
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. FIX BROKEN FUNCTIONS FROM MIGRATION 20261119000003
--    (is_admin_user() -> is_admin(); user_coin_wallets -> coin_wallets)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_set_subscription_coin_redemption(
  p_enabled BOOLEAN,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_uid UUID := auth.uid();
  v_admin_email TEXT;
  v_prev_value JSONB;
  v_updated_at TIMESTAMPTZ := NOW();
BEGIN
  IF v_admin_uid IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: verified admin role required to update commerce settings';
  END IF;

  SELECT LOWER(TRIM(COALESCE(email, ''))) INTO v_admin_email
  FROM auth.users
  WHERE id = v_admin_uid;

  SELECT value_json INTO v_prev_value
  FROM public.commerce_settings
  WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

  INSERT INTO public.commerce_settings (key, value_json, is_server_locked, description, updated_at)
  VALUES (
    'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    to_jsonb(p_enabled),
    NOT p_enabled,
    COALESCE(NULLIF(TRIM(p_reason), ''), 'Admin updated Z-Coin Pro redemption policy'),
    v_updated_at
  )
  ON CONFLICT (key) DO UPDATE
  SET
    value_json = to_jsonb(p_enabled),
    is_server_locked = NOT p_enabled,
    description = COALESCE(NULLIF(TRIM(p_reason), ''), public.commerce_settings.description),
    updated_at = v_updated_at;

  INSERT INTO public.admin_audit_logs (
    admin_id,
    admin_email,
    action_type,
    target_type,
    target_id,
    details,
    reason
  )
  VALUES (
    v_admin_uid,
    COALESCE(NULLIF(v_admin_email, ''), 'admin@zustudy.xyz'),
    'commerce_flag_update',
    'commerce_settings',
    'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    jsonb_build_object(
      'previous', COALESCE(v_prev_value, 'false'::jsonb),
      'updated', to_jsonb(p_enabled)
    ),
    COALESCE(NULLIF(TRIM(p_reason), ''), 'Admin toggled Z-Coin Pro subscription redemption')
  );

  RETURN jsonb_build_object(
    'key', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    'enabled', p_enabled,
    'updated_at', v_updated_at,
    'updated_by', v_admin_uid
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.redeem_zcoin_reward_atomic(
  p_reward_item_id TEXT,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_item RECORD;
  v_existing_tx RECORD;
  v_flag_enabled BOOLEAN := FALSE;
  v_wallet RECORD;
  v_ledger_result JSONB;
  v_plan_months INTEGER := 1;
  v_activation_result JSONB := NULL;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_idempotency_key IS NULL OR LENGTH(TRIM(p_idempotency_key)) < 6 THEN
    RAISE EXCEPTION 'Valid idempotency_key is required';
  END IF;

  -- Idempotency check: return prior completed redemption without double debit or extension
  SELECT * INTO v_existing_tx
  FROM public.reward_redemption_transactions
  WHERE idempotency_key = p_idempotency_key
    AND user_id = v_uid
  LIMIT 1;

  IF FOUND THEN
    SELECT * INTO v_wallet FROM public.coin_wallets WHERE user_id = v_uid;
    RETURN jsonb_build_object(
      'redeemed', TRUE,
      'was_duplicate', TRUE,
      'reward_item_id', v_existing_tx.reward_item_id,
      'coins_spent', v_existing_tx.coins_spent,
      'wallet_balance', COALESCE(v_wallet.balance, 0)
    );
  END IF;

  SELECT * INTO v_item
  FROM public.zcoin_reward_catalog
  WHERE id = p_reward_item_id
    AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward item not found or inactive';
  END IF;

  -- Check server-side flag for ZUSTUDY Pro redemption (defaults FALSE)
  IF v_item.category = 'pro_membership' THEN
    SELECT COALESCE((value_json)::boolean, FALSE) INTO v_flag_enabled
    FROM public.commerce_settings
    WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

    IF NOT COALESCE(v_flag_enabled, FALSE) THEN
      RAISE EXCEPTION 'Z-Coin Pro subscription redemption is currently disabled by administrator policy.';
    END IF;

    IF v_item.linked_plan_code IS NULL THEN
      RAISE EXCEPTION 'Pro reward item is missing linked_plan_code';
    END IF;

    SELECT duration_months INTO v_plan_months
    FROM public.membership_plans
    WHERE code = v_item.linked_plan_code;

    IF NOT FOUND OR v_plan_months IS NULL THEN
      v_plan_months := CASE v_item.linked_plan_code
        WHEN 'pro_annual' THEN 12
        WHEN 'pro_quarterly' THEN 3
        ELSE 1
      END;
    END IF;
  END IF;

  -- Prevent duplicate cosmetic ownership
  IF v_item.category <> 'pro_membership' THEN
    IF EXISTS (
      SELECT 1 FROM public.user_reward_inventory
      WHERE user_id = v_uid AND reward_item_id = v_item.id
    ) THEN
      RAISE EXCEPTION 'You already permanently own this cosmetic reward';
    END IF;
  END IF;

  -- Atomic coin debit via locked wallet + append-only ledger
  v_ledger_result := public.apply_zcoin_ledger_entry_atomic(
    v_uid,
    CASE WHEN v_item.category = 'pro_membership'
      THEN 'pro_subscription_redemption'
      ELSE 'cosmetic_redemption'
    END,
    -v_item.coin_price,
    'reward_catalog_item',
    v_item.id,
    p_idempotency_key,
    'Redeemed ' || v_item.name || ' using Z-Coins',
    jsonb_build_object(
      'reward_item_id', v_item.id,
      'category', v_item.category,
      'linked_plan_code', v_item.linked_plan_code
    ),
    v_uid
  );

  -- Record permanent cosmetic inventory OR activate/extend Pro membership
  IF v_item.category = 'pro_membership' THEN
    v_activation_result := public.activate_pro_membership_period(
      v_uid,
      v_item.linked_plan_code,
      v_plan_months,
      'coin_redemption',
      NULL,
      v_uid,
      'Redeemed ' || v_item.name || ' using ' || v_item.coin_price || ' Z-Coins'
    );
  ELSE
    INSERT INTO public.user_reward_inventory (
      user_id,
      reward_item_id,
      asset_key,
      linked_reward_id,
      ownership_type
    )
    VALUES (
      v_uid,
      v_item.id,
      v_item.asset_key,
      v_item.linked_reward_id,
      'permanent_coin_purchase'
    )
    ON CONFLICT (user_id, reward_item_id) DO NOTHING;
  END IF;

  INSERT INTO public.reward_redemption_transactions (
    user_id,
    reward_item_id,
    coins_spent,
    ledger_entry_id,
    status,
    idempotency_key
  )
  VALUES (
    v_uid,
    v_item.id,
    v_item.coin_price,
    (v_ledger_result->>'ledger_entry_id')::uuid,
    'completed',
    p_idempotency_key
  )
  ON CONFLICT (idempotency_key) DO NOTHING;

  RETURN jsonb_build_object(
    'redeemed', TRUE,
    'was_duplicate', FALSE,
    'reward_item_id', v_item.id,
    'category', v_item.category,
    'coins_spent', v_item.coin_price,
    'wallet_balance', (v_ledger_result->>'balance')::integer,
    'membership_activation', v_activation_result
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 7. EXPLICIT PRIVILEGE REVOCATION, RPC GRANTS & ADMIN READ RLS POLICIES
-- ----------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON
  public.commerce_settings,
  public.membership_plans,
  public.membership_prices,
  public.membership_price_history,
  public.membership_promotions,
  public.coupon_campaigns,
  public.coupon_codes,
  public.coupon_reservation_holds,
  public.coupon_redemptions,
  public.membership_purchase_orders,
  public.membership_payment_records,
  public.payment_webhook_events,
  public.membership_periods,
  public.coin_wallets,
  public.coin_ledger,
  public.coin_reward_configurations,
  public.league_season_reward_snapshots,
  public.user_referral_codes,
  public.referral_attributions,
  public.referral_rewards,
  public.zcoin_reward_catalog,
  public.user_reward_inventory,
  public.reward_redemption_transactions
FROM anon, authenticated;

-- Explicit RPC execution grants
REVOKE ALL ON FUNCTION public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.apply_zcoin_ledger_entry_atomic(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_zcoin_ledger_entry_atomic(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.revoke_membership_period_for_refund(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_membership_period_for_refund(UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.reserve_coupon_hold_atomic(UUID, UUID, UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_coupon_hold_atomic(UUID, UUID, UUID, UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.convert_coupon_hold_to_redemption(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.convert_coupon_hold_to_redemption(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.redeem_zcoin_reward_atomic(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_zcoin_reward_atomic(TEXT, TEXT) TO authenticated, service_role;

-- Admin read policies on sensitive commerce tables for Admin Commerce Center
DROP POLICY IF EXISTS "Admin read all membership plans" ON public.membership_plans;
CREATE POLICY "Admin read all membership plans" ON public.membership_plans
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read all membership prices" ON public.membership_prices;
CREATE POLICY "Admin read all membership prices" ON public.membership_prices
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read all promotions" ON public.membership_promotions;
CREATE POLICY "Admin read all promotions" ON public.membership_promotions
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon campaigns" ON public.coupon_campaigns;
CREATE POLICY "Admin read coupon campaigns" ON public.coupon_campaigns
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon codes" ON public.coupon_codes;
CREATE POLICY "Admin read coupon codes" ON public.coupon_codes
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon holds" ON public.coupon_reservation_holds;
CREATE POLICY "Admin read coupon holds" ON public.coupon_reservation_holds
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon redemptions" ON public.coupon_redemptions;
CREATE POLICY "Admin read coupon redemptions" ON public.coupon_redemptions
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read purchase orders" ON public.membership_purchase_orders;
CREATE POLICY "Admin read purchase orders" ON public.membership_purchase_orders
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read payment records" ON public.membership_payment_records;
CREATE POLICY "Admin read payment records" ON public.membership_payment_records
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read webhook events" ON public.payment_webhook_events;
CREATE POLICY "Admin read webhook events" ON public.payment_webhook_events
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read membership periods" ON public.membership_periods;
CREATE POLICY "Admin read membership periods" ON public.membership_periods
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coin wallets" ON public.coin_wallets;
CREATE POLICY "Admin read coin wallets" ON public.coin_wallets
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coin ledger" ON public.coin_ledger;
CREATE POLICY "Admin read coin ledger" ON public.coin_ledger
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read referral codes" ON public.user_referral_codes;
CREATE POLICY "Admin read referral codes" ON public.user_referral_codes
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read referral attributions" ON public.referral_attributions;
CREATE POLICY "Admin read referral attributions" ON public.referral_attributions
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read referral rewards" ON public.referral_rewards;
CREATE POLICY "Admin read referral rewards" ON public.referral_rewards
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read reward catalog" ON public.zcoin_reward_catalog;
CREATE POLICY "Admin read reward catalog" ON public.zcoin_reward_catalog
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read user reward inventory" ON public.user_reward_inventory;
CREATE POLICY "Admin read user reward inventory" ON public.user_reward_inventory
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read reward redemptions" ON public.reward_redemption_transactions;
CREATE POLICY "Admin read reward redemptions" ON public.reward_redemption_transactions
  FOR SELECT TO authenticated USING (public.is_admin());

COMMIT;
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
-- =============================================================================
-- Migration: 20261120000003_full_backend_recovery_security_matchmaking_community.sql
-- Purpose:
--   Phase 1  : Hardened admin authorization (with auth.users.email_confirmed_at check)
--              & audited unauthorized-admin revocation (UUID + unauthorized email check)
--   Phase 5  : IQ Arena & Speed Math Sprint aggregate stats persistence (no question history)
--   Phase 7  : Server-authoritative atomic 1v1 Knockout matchmaking (0-15s real-only, 15-20s bot fallback)
--              + match finalization ownership check + realtime publication
--   Phase 8  : Atomic friend request acceptance (canonical user_a_id/user_b_id + trigger-safe)
--   Phase 9  : Study Room atomic capacity-enforced join (room_type/access_policy)
--              + real host/participant public profile RPCs + chat_enabled RLS enforcement
--
-- DATA SAFETY GUARANTEE:
--   100% additive, transaction-wrapped (BEGIN ... COMMIT), and idempotent.
--   Zero DROP TABLE, TRUNCATE, or student record deletions.
-- =============================================================================

BEGIN;

-- =============================================================================
-- SECTION 1: PHASE 1 — HARDENED ADMIN AUTHORIZATION & AUDITED REVOCATION
-- =============================================================================

-- 1A. Replace auto-admin signup trigger: NEVER auto-grant admin to sharshitsingh015@gmail.com
--     or arbitrary new Google OAuth signups. Only the primary verified administrator email
--     ('sharshitsingh007@gmail.com' with confirmed email) is eligible for bootstrap.
--     Uses actual public.admin_roles columns: (user_id, email, role, granted_by, granted_at, updated_at).
CREATE OR REPLACE FUNCTION public.handle_new_user_admin_check()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_email TEXT := LOWER(TRIM(COALESCE(NEW.email, '')));
BEGIN
  IF v_email = 'sharshitsingh007@gmail.com'
     AND NEW.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.admin_roles (user_id, email, role, granted_by, granted_at, updated_at)
    VALUES (
      NEW.id,
      v_email,
      'super_admin',
      'system_allowlist',
      now(),
      now()
    )
    ON CONFLICT (user_id) DO UPDATE
      SET email = EXCLUDED.email,
          role = 'super_admin',
          granted_by = 'system_allowlist',
          granted_at = now(),
          updated_at = now();
  ELSE
    -- If this user previously received an automatic allowlist grant and is no longer
    -- the verified primary admin email (or email is unconfirmed), revoke automatically.
    DELETE FROM public.admin_roles
    WHERE user_id = NEW.id
      AND granted_by IN ('allowlist_verification', 'system_allowlist');
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user_admin_check() FROM PUBLIC, anon, authenticated;

-- 1B. Harden public.is_admin() and public.get_my_admin_role():
--     - Requires an explicit active row in public.admin_roles (role IN ('admin', 'super_admin'))
--     - Requires verified email in auth.users (u.email_confirmed_at IS NOT NULL)
--     - Never trusts profiles.role, JWT raw_user_meta_data, or hardcoded secondary emails.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_admin BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    JOIN auth.users u ON u.id = ar.user_id
    WHERE ar.user_id = v_uid
      AND ar.role IN ('admin', 'super_admin')
      AND u.email_confirmed_at IS NOT NULL
  )
  INTO v_is_admin;

  RETURN COALESCE(v_is_admin, false);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_admin_role()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role TEXT := NULL;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT ar.role
  INTO v_role
  FROM public.admin_roles ar
  JOIN auth.users u ON u.id = ar.user_id
  WHERE ar.user_id = v_uid
    AND ar.role IN ('admin', 'super_admin')
    AND u.email_confirmed_at IS NOT NULL
  LIMIT 1;

  RETURN v_role;
END;
$$;

-- Keep is_trusted_admin() aligned with hardened is_admin()
CREATE OR REPLACE FUNCTION public.is_trusted_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
  SELECT public.is_admin();
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_my_admin_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_admin_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_trusted_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_trusted_admin() TO authenticated, service_role;

-- 1C. Prevent self-escalation on profiles.role if a legacy role column exists in production.
CREATE OR REPLACE FUNCTION public.guard_profiles_role_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    IF to_jsonb(NEW) ->> 'role' IS DISTINCT FROM to_jsonb(OLD) ->> 'role' THEN
      RAISE EXCEPTION 'Modifying profile role directly is prohibited';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_profiles_role_column() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'role'
  ) THEN
    DROP TRIGGER IF EXISTS trg_guard_profiles_role_column ON public.profiles;
    CREATE TRIGGER trg_guard_profiles_role_column
      BEFORE UPDATE ON public.profiles
      FOR EACH ROW
      EXECUTE FUNCTION public.guard_profiles_role_column();
  END IF;
END $$;

-- 1D. Ensure primary super_admin UUID (Harshit Singh, sharshitsingh007@gmail.com) is intact
--     if present in auth.users, and revoke ONLY unauthorized admin_roles rows for:
--       (a) confirmed incident UUID 555ad668-c421-4987-a51d-5dd5b240c46a (harsh), AND
--       (b) any account holding email sharshitsingh015@gmail.com under any UUID.
--     NEVER deletes or modifies any student profile, XP, learning history, or auth.users row.
--     Uses actual admin_roles and admin_audit_logs (admin_id NOT NULL) schemas.
DO $$
DECLARE
  v_primary_admin_id CONSTANT UUID := 'a4f8892c-0218-4bef-bbb1-431f963fbbdc';
  v_incident_uid CONSTANT UUID := '555ad668-c421-4987-a51d-5dd5b240c46a';
  v_actor_admin_id UUID := NULL;
  v_actor_email TEXT := 'sharshitsingh007@gmail.com';
  v_revoked RECORD;
BEGIN
  -- 1. Preserve primary super_admin if the auth.users row exists and email is confirmed
  IF EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = v_primary_admin_id
      AND email_confirmed_at IS NOT NULL
  ) THEN
    INSERT INTO public.admin_roles (user_id, email, role, granted_by, granted_at, updated_at)
    SELECT
      id,
      LOWER(TRIM(COALESCE(email, 'sharshitsingh007@gmail.com'))),
      'super_admin',
      'system_allowlist',
      now(),
      now()
    FROM auth.users
    WHERE id = v_primary_admin_id
    ON CONFLICT (user_id) DO UPDATE
      SET role = 'super_admin',
          email = EXCLUDED.email,
          updated_at = now();
  END IF;

  -- Resolve a valid non-NULL auth.users actor ID for admin_audit_logs.admin_id (NOT NULL FK)
  SELECT u.id, LOWER(TRIM(COALESCE(u.email, 'system-migration@zustudy.xyz')))
  INTO v_actor_admin_id, v_actor_email
  FROM auth.users u
  WHERE u.id = v_primary_admin_id
  LIMIT 1;

  IF v_actor_admin_id IS NULL THEN
    SELECT u.id, LOWER(TRIM(COALESCE(u.email, 'system-migration@zustudy.xyz')))
    INTO v_actor_admin_id, v_actor_email
    FROM public.admin_roles ar
    JOIN auth.users u ON u.id = ar.user_id
    WHERE ar.role = 'super_admin'
      AND ar.user_id <> v_incident_uid
      AND LOWER(TRIM(COALESCE(u.email, ar.email, ''))) <> 'sharshitsingh015@gmail.com'
    ORDER BY ar.created_at ASC
    LIMIT 1;
  END IF;

  -- 2. Revoke ONLY unauthorized admin_roles rows (never touches student data)
  FOR v_revoked IN
    SELECT
      ar.user_id,
      COALESCE(LOWER(TRIM(u.email)), LOWER(TRIM(ar.email)), '') AS resolved_email,
      ar.role AS previous_role
    FROM public.admin_roles ar
    LEFT JOIN auth.users u ON u.id = ar.user_id
    WHERE ar.user_id <> v_primary_admin_id
      AND (
        ar.user_id = v_incident_uid
        OR LOWER(TRIM(COALESCE(u.email, ar.email, ''))) = 'sharshitsingh015@gmail.com'
      )
  LOOP
    DELETE FROM public.admin_roles
    WHERE user_id = v_revoked.user_id;

    -- Insert immutable audit record only when a valid non-NULL admin_id exists in auth.users
    IF v_actor_admin_id IS NOT NULL THEN
      INSERT INTO public.admin_audit_logs (
        admin_id,
        admin_email,
        action_type,
        target_type,
        target_id,
        details,
        reason
      )
      VALUES (
        v_actor_admin_id,
        COALESCE(NULLIF(v_actor_email, ''), 'system-migration@zustudy.xyz'),
        'admin_role_revoked_security_remediation',
        'user',
        v_revoked.user_id::TEXT,
        jsonb_build_object(
          'revoked_user_id', v_revoked.user_id::TEXT,
          'revoked_email', v_revoked.resolved_email,
          'previous_role', v_revoked.previous_role,
          'migration', '20261120000003_full_backend_recovery_security_matchmaking_community'
        ),
        'P0 security remediation: unauthorized admin grant revoked; student account and data preserved'
      );
    END IF;
  END LOOP;
END $$;

-- 1E. Audited admin role management RPC (only callable by verified super_admin).
CREATE OR REPLACE FUNCTION public.admin_revoke_role(
  p_target_user_id UUID,
  p_reason TEXT DEFAULT 'Manual administrative revocation'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_caller_role TEXT;
  v_caller_email TEXT;
  v_target_role TEXT;
  v_target_email TEXT;
  v_super_admin_count INTEGER;
  v_safe_reason TEXT := COALESCE(NULLIF(TRIM(p_reason), ''), 'Manual administrative revocation');
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT ar.role, COALESCE(LOWER(TRIM(u.email)), ar.email, '')
  INTO v_caller_role, v_caller_email
  FROM public.admin_roles ar
  JOIN auth.users u ON u.id = ar.user_id
  WHERE ar.user_id = v_caller_id
    AND u.email_confirmed_at IS NOT NULL;

  IF v_caller_role IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Only a verified super_admin may revoke admin roles';
  END IF;

  SELECT ar.role, COALESCE(ar.email, '')
  INTO v_target_role, v_target_email
  FROM public.admin_roles ar
  WHERE ar.user_id = p_target_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('revoked', false, 'reason', 'Target user does not hold an admin role');
  END IF;

  IF v_target_role = 'super_admin' THEN
    SELECT COUNT(*) INTO v_super_admin_count
    FROM public.admin_roles
    WHERE role = 'super_admin';

    IF v_super_admin_count <= 1 THEN
      RAISE EXCEPTION 'Cannot revoke the sole remaining super_admin';
    END IF;
  END IF;

  DELETE FROM public.admin_roles
  WHERE user_id = p_target_user_id;

  INSERT INTO public.admin_audit_logs (
    admin_id,
    admin_email,
    action_type,
    target_type,
    target_id,
    details,
    reason
  )
  VALUES (
    v_caller_id,
    COALESCE(v_caller_email, ''),
    'admin_role_revoked',
    'user',
    p_target_user_id::TEXT,
    jsonb_build_object(
      'target_email', v_target_email,
      'previous_role', v_target_role,
      'reason', v_safe_reason
    ),
    v_safe_reason
  );

  RETURN jsonb_build_object(
    'revoked', true,
    'target_user_id', p_target_user_id,
    'previous_role', v_target_role
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_revoke_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_revoke_role(UUID, TEXT) TO authenticated, service_role;

-- =============================================================================
-- SECTION 2: PHASE 5 — IQ ARENA & SPEED MATH SPRINT AGGREGATE STATS
-- =============================================================================

ALTER TABLE public.iq_arena_personal_bests
  ADD COLUMN IF NOT EXISTS attempts_count INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_score INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_accuracy NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS last_time_ms INTEGER,
  ADD COLUMN IF NOT EXISTS last_played_at TIMESTAMPTZ;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.iq_arena_personal_bests TO authenticated;
GRANT ALL ON public.iq_arena_personal_bests TO service_role;

DROP POLICY IF EXISTS iq_arena_personal_bests_select_admin ON public.iq_arena_personal_bests;
CREATE POLICY iq_arena_personal_bests_select_admin
  ON public.iq_arena_personal_bests
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- =============================================================================
-- SECTION 3: PHASE 7 — SERVER-AUTHORITATIVE ATOMIC 1v1 KNOCKOUT MATCHMAKING
--   * 0-15s  : Strictly real waiting users ONLY (prioritizing +-150 rating band).
--              NEVER assigns a bot before 15s elapsed (server-enforced).
--   * 15-20s : Continues checking for real waiting users first; if none available,
--              assigns a calibrated virtual opponent from public.virtual_opponents.
--   * >20s   : Guarantees a valid match without FK violations.
--   * Prevents simultaneous active matches per player and duplicate queue rows.
--   * Hardens finalize_knockout_match with strict participant ownership verification
--     and exact schema compliance against migrations 20261114000001/20261114000002.
-- =============================================================================

-- Ensure single active 'searching' queue row per user (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS idx_matchmaking_queue_single_searching_user
  ON public.matchmaking_queue (user_id)
  WHERE status = 'searching';

-- Helper indexes for fast active match lookups for either participant
-- (Respects league_matches status CHECK constraint: 'in_progress', 'completed', 'abandoned')
DROP INDEX IF EXISTS public.idx_league_matches_active_p1;
CREATE INDEX IF NOT EXISTS idx_league_matches_active_p1
  ON public.league_matches (participant_one_id, status)
  WHERE status = 'in_progress';

DROP INDEX IF EXISTS public.idx_league_matches_active_p2;
CREATE INDEX IF NOT EXISTS idx_league_matches_active_p2
  ON public.league_matches (participant_two_id, status)
  WHERE status = 'in_progress';

-- Helper function to assemble canonical published question IDs for a knockout match
-- Uses actual public.league_questions columns: bank_id, status ('published')
CREATE OR REPLACE FUNCTION public._pick_knockout_question_ids(
  p_fallback_question_ids JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_qids JSONB;
BEGIN
  SELECT COALESCE(jsonb_agg(q.id), '[]'::jsonb)
  INTO v_qids
  FROM (
    SELECT id
    FROM public.league_questions
    WHERE bank_id = 'knockout_1v1'
      AND status = 'published'
    ORDER BY random()
    LIMIT 15
  ) q;

  IF v_qids IS NOT NULL AND jsonb_typeof(v_qids) = 'array' AND jsonb_array_length(v_qids) > 0 THEN
    RETURN v_qids;
  END IF;

  IF p_fallback_question_ids IS NOT NULL
     AND jsonb_typeof(p_fallback_question_ids) = 'array'
     AND jsonb_array_length(p_fallback_question_ids) > 0 THEN
    RETURN p_fallback_question_ids;
  END IF;

  RETURN '[]'::jsonb;
END;
$$;

REVOKE ALL ON FUNCTION public._pick_knockout_question_ids(JSONB) FROM PUBLIC, anon, authenticated;

-- Eliminate legacy 1-arg overload from 20261114000002 to prevent ambiguous calls in PostgreSQL/PostgREST
DROP FUNCTION IF EXISTS public.enqueue_knockout_matchmaking(TEXT);
DROP FUNCTION IF EXISTS public.enqueue_knockout_matchmaking(TEXT, JSONB);

-- 3A. Atomic enqueue: immediately matches real waiting player (+-150 rating priority),
--     or inserts into matchmaking_queue with status='searching'. NEVER assigns a bot at 0s.
CREATE OR REPLACE FUNCTION public.enqueue_knockout_matchmaking(
  p_idempotency_key TEXT DEFAULT NULL,
  p_question_ids JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_countdown_end TIMESTAMPTZ := v_now + interval '3 seconds';
  v_match_end TIMESTAMPTZ := v_countdown_end + interval '2 minutes';
  v_profile public.league_profiles%ROWTYPE;
  v_student_id TEXT;
  v_rating INTEGER := 400;
  v_tier TEXT := 'Learner';
  v_active_match public.league_matches%ROWTYPE;
  v_existing_queue public.matchmaking_queue%ROWTYPE;
  v_peer public.matchmaking_queue%ROWTYPE;
  v_new_queue public.matchmaking_queue%ROWTYPE;
  v_created_match public.league_matches%ROWTYPE;
  v_qids JSONB;
  v_idem TEXT := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to enter matchmaking';
  END IF;

  -- Serialize pairing atomically across concurrent enqueue/poll calls
  PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));

  -- Expire stale searching queue entries older than expires_at
  UPDATE public.matchmaking_queue
  SET status = 'expired'
  WHERE status = 'searching'
    AND expires_at <= v_now;

  -- Idempotency check: if caller already enqueued with this idempotency_key, return existing state
  IF v_idem IS NOT NULL THEN
    SELECT *
    INTO v_existing_queue
    FROM public.matchmaking_queue
    WHERE user_id = v_uid
      AND idempotency_key = v_idem
    ORDER BY created_at DESC
    LIMIT 1;

    IF FOUND THEN
      IF v_existing_queue.status = 'matched' AND v_existing_queue.matched_match_id IS NOT NULL THEN
        SELECT * INTO v_created_match
        FROM public.league_matches
        WHERE id = v_existing_queue.matched_match_id;

        RETURN jsonb_build_object(
          'status', 'matched',
          'match_type', CASE WHEN COALESCE(v_created_match.is_virtual_opponent, false) THEN 'bot' ELSE 'real' END,
          'queue_id', v_existing_queue.id,
          'match_id', v_existing_queue.matched_match_id,
          'created_at', v_existing_queue.created_at,
          'expires_at', v_existing_queue.expires_at,
          'elapsed_seconds', GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_existing_queue.created_at)))::INTEGER),
          'match', to_jsonb(v_created_match)
        );
      ELSIF v_existing_queue.status = 'searching' THEN
        RETURN jsonb_build_object(
          'status', 'searching',
          'match_type', NULL,
          'queue_id', v_existing_queue.id,
          'created_at', v_existing_queue.created_at,
          'expires_at', v_existing_queue.expires_at,
          'elapsed_seconds', GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_existing_queue.created_at)))::INTEGER),
          'match', NULL
        );
      END IF;
    END IF;
  END IF;

  -- Prevent simultaneous active matches for the same user
  SELECT *
  INTO v_active_match
  FROM public.league_matches
  WHERE (participant_one_id = v_uid OR participant_two_id = v_uid)
    AND status = 'in_progress'
    AND ends_at > v_now
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', CASE WHEN v_active_match.is_virtual_opponent THEN 'bot' ELSE 'real' END,
      'match_id', v_active_match.id,
      'elapsed_seconds', 0,
      'match', to_jsonb(v_active_match)
    );
  END IF;

  -- Reuse existing active searching queue row for this user (prevents duplicates)
  SELECT *
  INTO v_existing_queue
  FROM public.matchmaking_queue
  WHERE user_id = v_uid
    AND status = 'searching'
    AND expires_at > v_now
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'status', 'searching',
      'match_type', NULL,
      'queue_id', v_existing_queue.id,
      'created_at', v_existing_queue.created_at,
      'expires_at', v_existing_queue.expires_at,
      'elapsed_seconds', GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_existing_queue.created_at)))::INTEGER),
      'match', NULL
    );
  END IF;

  -- Resolve league profile using real columns (student_id, rating, tier); auto-initialize if absent
  SELECT * INTO v_profile
  FROM public.league_profiles
  WHERE user_id = v_uid;

  IF NOT FOUND THEN
    v_student_id := 'student_' || LEFT(REPLACE(v_uid::TEXT, '-', ''), 8);
    INSERT INTO public.league_profiles (user_id, student_id, rating, tier)
    VALUES (v_uid, v_student_id, 400, 'Learner')
    ON CONFLICT (user_id) DO NOTHING;

    SELECT * INTO v_profile
    FROM public.league_profiles
    WHERE user_id = v_uid;
  END IF;

  v_student_id := COALESCE(NULLIF(TRIM(v_profile.student_id), ''), 'student_' || LEFT(REPLACE(v_uid::TEXT, '-', ''), 8));
  v_rating := COALESCE(v_profile.rating, 400);
  v_tier := COALESCE(NULLIF(TRIM(v_profile.tier), ''), public.calculate_league_tier(v_rating));

  -- Insert caller's searching queue entry (populates required NOT NULL student_id)
  INSERT INTO public.matchmaking_queue (
    user_id,
    student_id,
    rating_snapshot,
    tier_snapshot,
    status,
    idempotency_key,
    created_at,
    expires_at
  )
  VALUES (
    v_uid,
    v_student_id,
    v_rating,
    v_tier,
    'searching',
    v_idem,
    v_now,
    v_now + interval '30 seconds'
  )
  RETURNING * INTO v_new_queue;

  -- Search for a compatible REAL waiting player (prioritize +-150 rating band, then FIFO)
  SELECT mq.*
  INTO v_peer
  FROM public.matchmaking_queue mq
  WHERE mq.status = 'searching'
    AND mq.user_id <> v_uid
    AND mq.expires_at > v_now
    AND NOT EXISTS (
      SELECT 1
      FROM public.league_matches lm
      WHERE (lm.participant_one_id = mq.user_id OR lm.participant_two_id = mq.user_id)
        AND lm.status = 'in_progress'
        AND lm.ends_at > v_now
    )
  ORDER BY
    CASE WHEN ABS(mq.rating_snapshot - v_rating) <= 150 THEN 0 ELSE 1 END ASC,
    ABS(mq.rating_snapshot - v_rating) ASC,
    mq.created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    v_qids := public._pick_knockout_question_ids(p_question_ids);

    INSERT INTO public.league_matches (
      participant_one_id,
      participant_one_student_id,
      participant_two_id,
      participant_two_student_id,
      is_virtual_opponent,
      question_ids,
      status,
      lifecycle_state,
      countdown_ends_at,
      started_at,
      ends_at,
      bank_id
    )
    VALUES (
      v_peer.user_id,
      v_peer.student_id,
      v_uid,
      v_student_id,
      false,
      v_qids,
      'in_progress',
      'countdown',
      v_countdown_end,
      v_countdown_end,
      v_match_end,
      'knockout_1v1'
    )
    RETURNING * INTO v_created_match;

    UPDATE public.matchmaking_queue
    SET status = 'matched',
        matched_match_id = v_created_match.id
    WHERE id IN (v_peer.id, v_new_queue.id);

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', 'real',
      'queue_id', v_new_queue.id,
      'match_id', v_created_match.id,
      'created_at', v_new_queue.created_at,
      'expires_at', v_new_queue.expires_at,
      'elapsed_seconds', 0,
      'match', to_jsonb(v_created_match)
    );
  END IF;

  -- No real peer yet -> NEVER assign a bot at 0s; return searching state
  RETURN jsonb_build_object(
    'status', 'searching',
    'match_type', NULL,
    'queue_id', v_new_queue.id,
    'created_at', v_new_queue.created_at,
    'expires_at', v_new_queue.expires_at,
    'elapsed_seconds', 0,
    'match', NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_knockout_matchmaking(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enqueue_knockout_matchmaking(TEXT, JSONB) TO authenticated, service_role;

-- 3B. Server-authoritative polling RPC:
--     - If already matched by another player's enqueue/poll -> returns matched real match immediately.
--     - If elapsed < 15s -> checks real waiting players ONLY (STRICTLY NO BOT before 15s).
--     - If elapsed >= 15s -> checks real waiting players first; if none, assigns calibrated
--       virtual opponent validated against public.virtual_opponents (zero fabricated FKs).
CREATE OR REPLACE FUNCTION public.poll_knockout_matchmaking(
  p_queue_id UUID,
  p_question_ids JSONB DEFAULT '[]'::jsonb,
  p_fallback_bot_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_countdown_end TIMESTAMPTZ := v_now + interval '3 seconds';
  v_match_end TIMESTAMPTZ := v_countdown_end + interval '2 minutes';
  v_queue public.matchmaking_queue%ROWTYPE;
  v_peer public.matchmaking_queue%ROWTYPE;
  v_match public.league_matches%ROWTYPE;
  v_bot public.virtual_opponents%ROWTYPE;
  v_has_bot BOOLEAN := false;
  v_elapsed NUMERIC := 0;
  v_qids JSONB;
  v_bot_student_id TEXT := 'vo_calibrated';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));

  SELECT *
  INTO v_queue
  FROM public.matchmaking_queue
  WHERE id = p_queue_id
    AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'status', 'expired',
      'match_type', NULL,
      'queue_id', p_queue_id,
      'elapsed_seconds', 0,
      'real_only_window', false,
      'match', NULL
    );
  END IF;

  v_elapsed := GREATEST(0, EXTRACT(EPOCH FROM (v_now - v_queue.created_at)));

  -- Already matched (e.g., paired by a second real player)
  IF v_queue.status = 'matched' AND v_queue.matched_match_id IS NOT NULL THEN
    SELECT * INTO v_match
    FROM public.league_matches
    WHERE id = v_queue.matched_match_id;

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', CASE WHEN COALESCE(v_match.is_virtual_opponent, false) THEN 'bot' ELSE 'real' END,
      'queue_id', v_queue.id,
      'match_id', v_queue.matched_match_id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', (v_elapsed < 15),
      'match', to_jsonb(v_match)
    );
  END IF;

  IF v_queue.status IN ('cancelled', 'expired') THEN
    RETURN jsonb_build_object(
      'status', v_queue.status,
      'match_type', NULL,
      'queue_id', v_queue.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', false,
      'match', NULL
    );
  END IF;

  -- Check for a real waiting opponent FIRST in both 0-15s and 15-20s windows
  SELECT mq.*
  INTO v_peer
  FROM public.matchmaking_queue mq
  WHERE mq.status = 'searching'
    AND mq.id <> v_queue.id
    AND mq.user_id <> v_uid
    AND mq.expires_at > v_now
    AND NOT EXISTS (
      SELECT 1
      FROM public.league_matches lm
      WHERE (lm.participant_one_id = mq.user_id OR lm.participant_two_id = mq.user_id)
        AND lm.status = 'in_progress'
        AND lm.ends_at > v_now
    )
  ORDER BY
    CASE WHEN ABS(mq.rating_snapshot - v_queue.rating_snapshot) <= 150 THEN 0 ELSE 1 END ASC,
    ABS(mq.rating_snapshot - v_queue.rating_snapshot) ASC,
    mq.created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    v_qids := public._pick_knockout_question_ids(p_question_ids);

    INSERT INTO public.league_matches (
      participant_one_id,
      participant_one_student_id,
      participant_two_id,
      participant_two_student_id,
      is_virtual_opponent,
      question_ids,
      status,
      lifecycle_state,
      countdown_ends_at,
      started_at,
      ends_at,
      bank_id
    )
    VALUES (
      v_queue.user_id,
      v_queue.student_id,
      v_peer.user_id,
      v_peer.student_id,
      false,
      v_qids,
      'in_progress',
      'countdown',
      v_countdown_end,
      v_countdown_end,
      v_match_end,
      'knockout_1v1'
    )
    RETURNING * INTO v_match;

    UPDATE public.matchmaking_queue
    SET status = 'matched',
        matched_match_id = v_match.id
    WHERE id IN (v_queue.id, v_peer.id);

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', 'real',
      'queue_id', v_queue.id,
      'match_id', v_match.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', (v_elapsed < 15),
      'match', to_jsonb(v_match)
    );
  END IF;

  -- STRICT 0-15s SERVER GUARD: NEVER assign a bot before 15 full seconds elapsed!
  IF v_elapsed < 15 THEN
    RETURN jsonb_build_object(
      'status', 'searching',
      'match_type', NULL,
      'queue_id', v_queue.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', true,
      'match', NULL
    );
  END IF;

  -- 15s+ window: select calibrated virtual opponent validated against public.virtual_opponents
  IF NULLIF(TRIM(COALESCE(p_fallback_bot_id, '')), '') IS NOT NULL THEN
    SELECT *
    INTO v_bot
    FROM public.virtual_opponents
    WHERE id = TRIM(p_fallback_bot_id)
      AND is_active = true
    LIMIT 1;
    v_has_bot := FOUND;
  END IF;

  IF NOT v_has_bot THEN
    SELECT *
    INTO v_bot
    FROM public.virtual_opponents
    WHERE is_active = true
    ORDER BY
      (tier = v_queue.tier_snapshot) DESC,
      ABS(rating - v_queue.rating_snapshot) ASC,
      random()
    LIMIT 1;
    v_has_bot := FOUND;
  END IF;

  IF v_has_bot THEN
    v_bot_student_id := v_bot.student_id;
  ELSE
    v_bot_student_id := 'vo_calibrated_' || LEFT(REPLACE(v_queue.id::TEXT, '-', ''), 6);
  END IF;

  v_qids := public._pick_knockout_question_ids(p_question_ids);

  -- Never fabricate a nonexistent virtual_opponent_id FK; pass NULL when no virtual_opponents row exists
  INSERT INTO public.league_matches (
    participant_one_id,
    participant_one_student_id,
    participant_two_id,
    virtual_opponent_id,
    participant_two_student_id,
    is_virtual_opponent,
    question_ids,
    status,
    lifecycle_state,
    countdown_ends_at,
    started_at,
    ends_at,
    bank_id
  )
  VALUES (
    v_queue.user_id,
    v_queue.student_id,
    NULL,
    CASE WHEN v_has_bot THEN v_bot.id ELSE NULL END,
    v_bot_student_id,
    true,
    v_qids,
    'in_progress',
    'countdown',
    v_countdown_end,
    v_countdown_end,
    v_match_end,
    'knockout_1v1'
  )
  RETURNING * INTO v_match;

  UPDATE public.matchmaking_queue
  SET status = 'matched',
      matched_match_id = v_match.id
  WHERE id = v_queue.id;

  RETURN jsonb_build_object(
    'status', 'matched',
    'match_type', 'bot',
    'queue_id', v_queue.id,
    'match_id', v_match.id,
    'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
    'real_only_window', false,
    'bot_profile', CASE WHEN v_has_bot THEN to_jsonb(v_bot) ELSE NULL END,
    'match', to_jsonb(v_match)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.poll_knockout_matchmaking(UUID, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.poll_knockout_matchmaking(UUID, JSONB, TEXT) TO authenticated, service_role;

-- 3C. Cancel matchmaking queue safely (uses actual matchmaking_queue columns)
CREATE OR REPLACE FUNCTION public.cancel_knockout_matchmaking(
  p_queue_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_cancelled INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.matchmaking_queue
  SET status = 'cancelled'
  WHERE user_id = v_uid
    AND status = 'searching'
    AND (p_queue_id IS NULL OR id = p_queue_id);

  GET DIAGNOSTICS v_cancelled = ROW_COUNT;

  RETURN jsonb_build_object(
    'cancelled', (v_cancelled > 0),
    'cancelled_count', v_cancelled
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_knockout_matchmaking(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_knockout_matchmaking(UUID) TO authenticated, service_role;

-- 3D. Security Fix: Enforce strict participant ownership in finalize_knockout_match
--     Safely drop prior RETURNS BOOLEAN signature from 20261114000002 before replacing with RETURNS JSONB.
--     Uses actual league_match_answers.participant_id (TEXT) and league_matches columns & CHECK constraints.
DROP FUNCTION IF EXISTS public.finalize_knockout_match(UUID, TEXT);

CREATE OR REPLACE FUNCTION public.finalize_knockout_match(
  p_match_id UUID,
  p_ended_reason TEXT DEFAULT 'all_answered'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_match public.league_matches%ROWTYPE;
  v_p1_score NUMERIC := 0;
  v_p2_score NUMERIC := 0;
  v_winner_id TEXT := NULL;
  v_result TEXT := 'draw';
  v_safe_reason TEXT;
BEGIN
  IF v_uid IS NULL AND auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_match
  FROM public.league_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match not found';
  END IF;

  -- STRICT OWNERSHIP CHECK: only match participants, verified admins, or service_role
  IF auth.role() IS DISTINCT FROM 'service_role'
     AND NOT public.is_admin()
     AND v_match.participant_one_id IS DISTINCT FROM v_uid
     AND v_match.participant_two_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Not authorized to finalize this match' USING ERRCODE = '42501';
  END IF;

  IF v_match.finalization_lock = true OR v_match.status = 'completed' THEN
    RETURN jsonb_build_object(
      'match_id', v_match.id,
      'status', v_match.status,
      'winner_id', v_match.winner_id,
      'participant_one_score', COALESCE((v_match.final_scores ->> 'participant_one_score')::NUMERIC, 0),
      'participant_two_score', COALESCE((v_match.final_scores ->> 'participant_two_score')::NUMERIC, 0)
    );
  END IF;

  -- Validate ended_reason against league_matches CHECK constraint
  v_safe_reason := CASE
    WHEN p_ended_reason IN ('timer_expired', 'all_answered', 'early_knockout', 'forfeit')
      THEN p_ended_reason
    ELSE 'all_answered'
  END;

  -- Sum server-recorded answer scores using actual column league_match_answers.participant_id (TEXT)
  SELECT COALESCE(SUM(points_awarded), 0)
  INTO v_p1_score
  FROM public.league_match_answers
  WHERE match_id = p_match_id
    AND participant_id = v_match.participant_one_id::TEXT;

  IF v_match.participant_two_id IS NOT NULL THEN
    SELECT COALESCE(SUM(points_awarded), 0)
    INTO v_p2_score
    FROM public.league_match_answers
    WHERE match_id = p_match_id
      AND participant_id = v_match.participant_two_id::TEXT;
  ELSIF v_match.virtual_opponent_id IS NOT NULL THEN
    SELECT COALESCE(SUM(points_awarded), 0)
    INTO v_p2_score
    FROM public.league_match_answers
    WHERE match_id = p_match_id
      AND participant_id = v_match.virtual_opponent_id;
  ELSE
    v_p2_score := COALESCE((v_match.final_scores ->> 'participant_two_score')::NUMERIC, 0);
  END IF;

  IF v_p1_score > v_p2_score THEN
    v_winner_id := v_match.participant_one_id::TEXT;
    v_result := 'win';
  ELSIF v_p2_score > v_p1_score THEN
    v_winner_id := COALESCE(v_match.participant_two_id::TEXT, v_match.virtual_opponent_id, v_match.participant_two_student_id);
    v_result := 'loss';
  ELSE
    v_winner_id := NULL;
    v_result := 'draw';
  END IF;

  UPDATE public.league_matches
  SET status = 'completed',
      lifecycle_state = 'result_displayed',
      finalization_lock = true,
      winner_id = v_winner_id,
      ended_reason = v_safe_reason,
      ended_at = v_now,
      finalized_at = v_now,
      final_scores = COALESCE(v_match.final_scores, '{}'::jsonb) || jsonb_build_object(
        'participant_one_score', v_p1_score,
        'participant_two_score', v_p2_score
      )
  WHERE id = p_match_id;

  RETURN jsonb_build_object(
    'match_id', p_match_id,
    'status', 'completed',
    'winner_id', v_winner_id,
    'result', v_result,
    'participant_one_score', v_p1_score,
    'participant_two_score', v_p2_score
  );
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_knockout_match(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finalize_knockout_match(UUID, TEXT) TO authenticated, service_role;

-- 3E. Ensure record_knockout_match_result cleanly transitions an existing 'in_progress'
--     server-matched game to 'completed' when finalizing match history + Elo rating.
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
  v_now TIMESTAMPTZ := timezone('utc', now());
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
    COALESCE(NULLIF(BTRIM(p_participant_one_student_id), ''), 'student_' || LEFT(REPLACE(v_uid::TEXT, '-', ''), 8)),
    400,
    'Learner',
    0,
    0,
    0
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Persist match record idempotently; if an in_progress match created by matchmaking exists
  -- for this participant, transition it to completed.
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
    lifecycle_state,
    finalization_lock,
    started_at,
    ends_at,
    ended_at,
    finalized_at,
    ended_reason,
    winner_id,
    final_scores,
    rating_changes
  )
  VALUES (
    p_match_id,
    v_uid,
    COALESCE(NULLIF(BTRIM(p_participant_one_student_id), ''), 'student_' || LEFT(REPLACE(v_uid::TEXT, '-', ''), 8)),
    CASE WHEN p_is_virtual_opponent THEN NULL ELSE p_participant_two_id END,
    v_safe_virtual_id,
    COALESCE(NULLIF(BTRIM(p_participant_two_student_id), ''), 'opponent'),
    COALESCE(p_is_virtual_opponent, true),
    COALESCE(p_question_ids, '[]'::jsonb),
    'completed',
    'result_displayed',
    true,
    COALESCE(p_started_at, v_now),
    COALESCE(p_ends_at, v_now),
    COALESCE(p_ended_at, v_now),
    v_now,
    v_safe_reason,
    p_winner_id,
    COALESCE(p_final_scores, '{}'::jsonb),
    COALESCE(p_rating_changes, '{}'::jsonb)
  )
  ON CONFLICT (id) DO UPDATE
    SET status = 'completed',
        lifecycle_state = 'result_displayed',
        finalization_lock = true,
        ended_at = COALESCE(public.league_matches.ended_at, EXCLUDED.ended_at),
        finalized_at = COALESCE(public.league_matches.finalized_at, v_now),
        ended_reason = COALESCE(public.league_matches.ended_reason, EXCLUDED.ended_reason),
        winner_id = COALESCE(public.league_matches.winner_id, EXCLUDED.winner_id),
        final_scores = CASE
          WHEN public.league_matches.final_scores = '{}'::jsonb THEN EXCLUDED.final_scores
          ELSE public.league_matches.final_scores || EXCLUDED.final_scores
        END,
        rating_changes = CASE
          WHEN public.league_matches.rating_changes = '{}'::jsonb THEN EXCLUDED.rating_changes
          ELSE public.league_matches.rating_changes || EXCLUDED.rating_changes
        END
    WHERE public.league_matches.participant_one_id = v_uid
       OR public.league_matches.participant_two_id = v_uid;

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

  -- Only update league_profiles W/L/D & rating once per match_id
  IF v_inserted_history > 0 THEN
    UPDATE public.league_profiles
    SET
      rating = v_safe_rating,
      tier = v_safe_tier,
      wins = wins + CASE WHEN v_safe_outcome = 'win' THEN 1 ELSE 0 END,
      losses = losses + CASE WHEN v_safe_outcome = 'loss' THEN 1 ELSE 0 END,
      draws = draws + CASE WHEN v_safe_outcome = 'draw' THEN 1 ELSE 0 END,
      updated_at = v_now
    WHERE user_id = v_uid;
  END IF;

  RETURN jsonb_build_object(
    'recorded', true,
    'match_id', p_match_id,
    'rating_applied', (v_inserted_history > 0),
    'rating', v_safe_rating,
    'tier', v_safe_tier
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_knockout_match_result(
  UUID, UUID, TEXT, UUID, TEXT, TEXT, BOOLEAN, JSONB,
  TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT,
  INTEGER, INTEGER, INTEGER, TEXT, TEXT, INTEGER, JSONB, JSONB
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_knockout_match_result(
  UUID, UUID, TEXT, UUID, TEXT, TEXT, BOOLEAN, JSONB,
  TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT,
  INTEGER, INTEGER, INTEGER, TEXT, TEXT, INTEGER, JSONB, JSONB
) TO authenticated, service_role;

-- =============================================================================
-- SECTION 4: PHASES 8 & 9 — COMMUNITY, FRIENDS, STUDY ROOMS & STUDY CIRCLES
-- =============================================================================

-- 4A. Ensure room hosts and verified admins can delete/archive study rooms cleanly
DROP POLICY IF EXISTS study_rooms_delete ON public.study_rooms;
CREATE POLICY study_rooms_delete
  ON public.study_rooms
  FOR DELETE
  TO authenticated
  USING (host_id = auth.uid() OR public.is_admin());

-- 4B. Server-authoritative atomic study room join enforcing max_participants capacity
--     Uses actual study_rooms columns (room_type, access_policy), study_room_members.updated_at,
--     and real helper functions (is_blocked_between, is_active_circle_member).
CREATE OR REPLACE FUNCTION public.join_study_room_atomic(
  p_room_id UUID,
  p_personal_study_goal TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_room public.study_rooms%ROWTYPE;
  v_existing public.study_room_members%ROWTYPE;
  v_has_existing BOOLEAN := false;
  v_active_count INTEGER := 0;
  v_member public.study_room_members%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to join a study room';
  END IF;

  -- Lock the room row to prevent concurrent capacity race conditions
  SELECT *
  INTO v_room
  FROM public.study_rooms
  WHERE id = p_room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Study room not found');
  END IF;

  IF v_room.status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This study room is no longer active');
  END IF;

  -- Check block relationship with host
  IF public.is_blocked_between(v_uid, v_room.host_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Unable to join this study room');
  END IF;

  -- Check existing membership first (re-join / idempotent)
  SELECT *
  INTO v_existing
  FROM public.study_room_members
  WHERE room_id = p_room_id
    AND user_id = v_uid;
  v_has_existing := FOUND;

  IF v_has_existing AND v_existing.status = 'removed' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You were removed from this study room');
  END IF;

  -- Enforce room lock for new non-host entrants
  IF v_room.is_locked
     AND v_room.host_id <> v_uid
     AND (NOT v_has_existing OR v_existing.status NOT IN ('joined', 'active')) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This study room is currently locked');
  END IF;

  -- Enforce room_type & access_policy for non-host users (actual study_rooms schema)
  IF v_room.host_id <> v_uid THEN
    IF v_room.room_type = 'circle' OR v_room.access_policy = 'circle_members' THEN
      IF v_room.circle_id IS NULL OR NOT public.is_active_circle_member(v_room.circle_id, v_uid) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Only Study Circle members can join this room');
      END IF;
    ELSIF v_room.room_type = 'private' OR v_room.access_policy = 'invite_only' THEN
      IF NOT v_has_existing OR v_existing.status NOT IN ('joined', 'active', 'invited', 'left') THEN
        RETURN jsonb_build_object('ok', false, 'error', 'This room requires an invite from the host');
      END IF;
    END IF;
  END IF;

  -- Enforce capacity server-side for users not already actively joined
  IF NOT v_has_existing OR v_existing.status NOT IN ('joined', 'active') THEN
    SELECT COUNT(*)
    INTO v_active_count
    FROM public.study_room_members
    WHERE room_id = p_room_id
      AND status IN ('joined', 'active');

    IF v_active_count >= COALESCE(v_room.max_participants, 25) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'This study room is already at maximum capacity');
    END IF;
  END IF;

  INSERT INTO public.study_room_members (
    room_id,
    user_id,
    role,
    status,
    personal_study_goal,
    joined_at,
    left_at,
    updated_at
  )
  VALUES (
    p_room_id,
    v_uid,
    CASE WHEN v_room.host_id = v_uid THEN 'host' ELSE 'participant' END,
    'joined',
    NULLIF(TRIM(COALESCE(p_personal_study_goal, '')), ''),
    now(),
    NULL,
    now()
  )
  ON CONFLICT (room_id, user_id) DO UPDATE
    SET status = 'joined',
        personal_study_goal = COALESCE(
          NULLIF(TRIM(COALESCE(p_personal_study_goal, '')), ''),
          public.study_room_members.personal_study_goal
        ),
        left_at = NULL,
        updated_at = now()
  RETURNING * INTO v_member;

  RETURN jsonb_build_object(
    'ok', true,
    'member', to_jsonb(v_member)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.join_study_room_atomic(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_study_room_atomic(UUID, TEXT) TO authenticated, service_role;

-- 4C. Privacy-safe public profile fetcher for Study Room participants
--     (REAL name, REAL avatar, REAL level, REAL total XP, REAL today study minutes — zero PII/email leakage!)
--     Uses actual columns from profiles, community_profiles, gamification_profiles, xp_transactions,
--     study_sessions, and study_room_members (aliasing updated_at AS last_active_at for frontend contract).
CREATE OR REPLACE FUNCTION public.get_study_room_participants_public(
  p_room_id UUID
)
RETURNS TABLE (
  room_id UUID,
  user_id UUID,
  display_name TEXT,
  avatar_id TEXT,
  avatar_config JSONB,
  level INTEGER,
  total_xp INTEGER,
  today_study_minutes INTEGER,
  role TEXT,
  status TEXT,
  personal_study_goal TEXT,
  joined_at TIMESTAMPTZ,
  last_active_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_can_view BOOLEAN := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Strictly isolate private/invite-only and circle-only rooms from unauthorized viewers
  SELECT EXISTS (
    SELECT 1
    FROM public.study_rooms sr
    WHERE sr.id = p_room_id
      AND (
        sr.host_id = v_uid
        OR public.current_user_is_room_member(sr.id)
        OR public.is_admin()
        OR (
          sr.room_type IN ('public', 'scheduled')
          AND sr.access_policy = 'open'
          AND NOT public.is_blocked_between(v_uid, sr.host_id)
        )
        OR (
          sr.circle_id IS NOT NULL
          AND public.is_active_circle_member(sr.circle_id, v_uid)
          AND NOT public.is_blocked_between(v_uid, sr.host_id)
        )
      )
  ) INTO v_can_view;

  IF NOT v_can_view THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    m.room_id,
    m.user_id,
    COALESCE(
      NULLIF(TRIM(cp.display_name), ''),
      NULLIF(TRIM(p.display_name), ''),
      'Learner'
    ) AS display_name,
    COALESCE(cp.avatar_id, p.avatar_id) AS avatar_id,
    (gp.personalization -> 'avatar') AS avatar_config,
    GREATEST(1, FLOOR(GREATEST(0, COALESCE(xp_agg.total_xp, 0))::NUMERIC / 150)::INTEGER + 1) AS level,
    GREATEST(0, COALESCE(xp_agg.total_xp, 0))::INTEGER AS total_xp,
    GREATEST(0, COALESCE(study_agg.today_minutes, 0))::INTEGER AS today_study_minutes,
    m.role,
    m.status,
    m.personal_study_goal,
    m.joined_at,
    m.updated_at AS last_active_at
  FROM public.study_room_members m
  LEFT JOIN public.community_profiles cp ON cp.user_id = m.user_id
  LEFT JOIN public.profiles p ON p.id = m.user_id
  LEFT JOIN public.gamification_profiles gp ON gp.user_id = m.user_id
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(xt.xp_delta), 0)::INTEGER AS total_xp
    FROM public.xp_transactions xt
    WHERE xt.user_id = m.user_id
  ) xp_agg ON true
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(ss.duration_minutes), 0)::INTEGER AS today_minutes
    FROM public.study_sessions ss
    WHERE ss.user_id = m.user_id
      AND COALESCE(ss.ended_at, ss.started_at, ss.created_at) >= date_trunc('day', now())
  ) study_agg ON true
  WHERE m.room_id = p_room_id
    AND m.status IN ('joined', 'active')
  ORDER BY
    CASE WHEN m.role = 'host' THEN 0 ELSE 1 END ASC,
    m.joined_at ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_study_room_participants_public(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_study_room_participants_public(UUID) TO authenticated, service_role;

-- 4D. Privacy-safe public profile batch lookup for room hosts, friends, circle members, and chat senders
--     Uses ONLY actual columns from profiles, community_profiles, academic_profiles, gamification_profiles,
--     xp_transactions, and study_sessions. Zero email/PII leakage.
CREATE OR REPLACE FUNCTION public.get_community_public_profiles(
  p_user_ids UUID[]
)
RETURNS TABLE (
  user_id UUID,
  display_name TEXT,
  avatar_id TEXT,
  avatar_config JSONB,
  level INTEGER,
  total_xp INTEGER,
  today_study_minutes INTEGER,
  target_exam_label TEXT,
  grade_label TEXT,
  bio TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_user_ids IS NULL OR array_length(p_user_ids, 1) IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    u.uid AS user_id,
    COALESCE(
      NULLIF(TRIM(cp.display_name), ''),
      NULLIF(TRIM(p.display_name), ''),
      'Learner'
    ) AS display_name,
    COALESCE(cp.avatar_id, p.avatar_id) AS avatar_id,
    (gp.personalization -> 'avatar') AS avatar_config,
    GREATEST(1, FLOOR(GREATEST(0, COALESCE(xp_agg.total_xp, 0))::NUMERIC / 150)::INTEGER + 1) AS level,
    GREATEST(0, COALESCE(xp_agg.total_xp, 0))::INTEGER AS total_xp,
    GREATEST(0, COALESCE(study_agg.today_minutes, 0))::INTEGER AS today_study_minutes,
    NULLIF(TRIM(COALESCE(cp.exam_interests[1], '')), '') AS target_exam_label,
    NULLIF(TRIM(COALESCE(ap.education_stage, '')), '') AS grade_label,
    cp.bio
  FROM (SELECT DISTINCT unnest(p_user_ids) AS uid) u
  LEFT JOIN public.community_profiles cp ON cp.user_id = u.uid
  LEFT JOIN public.profiles p ON p.id = u.uid
  LEFT JOIN public.academic_profiles ap ON ap.user_id = u.uid
  LEFT JOIN public.gamification_profiles gp ON gp.user_id = u.uid
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(xt.xp_delta), 0)::INTEGER AS total_xp
    FROM public.xp_transactions xt
    WHERE xt.user_id = u.uid
  ) xp_agg ON true
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(ss.duration_minutes), 0)::INTEGER AS today_minutes
    FROM public.study_sessions ss
    WHERE ss.user_id = u.uid
      AND COALESCE(ss.ended_at, ss.started_at, ss.created_at) >= date_trunc('day', now())
  ) study_agg ON true
  WHERE u.uid IS NOT NULL
    AND NOT public.is_blocked_between(v_uid, u.uid);
END;
$$;

REVOKE ALL ON FUNCTION public.get_community_public_profiles(UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_community_public_profiles(UUID[]) TO authenticated, service_role;

-- 4E. Atomic friend request acceptance RPC:
--     Verifies recipient, updates friend_requests.status = 'accepted' (which fires
--     trg_friend_requests_create_friendship to create canonical friendships(user_a_id, user_b_id)),
--     and ensures the canonical friendship row exists without duplicating or violating constraints.
CREATE OR REPLACE FUNCTION public.accept_friend_request_atomic(
  p_request_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_req public.friend_requests%ROWTYPE;
  v_user_a UUID;
  v_user_b UUID;
  v_friendship public.friendships%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_req
  FROM public.friend_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Friend request not found');
  END IF;

  IF v_req.recipient_id <> v_uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Only the recipient can accept this friend request');
  END IF;

  IF v_req.status <> 'pending' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Friend request is no longer pending');
  END IF;

  IF public.is_blocked_between(v_req.sender_id, v_req.recipient_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Cannot accept friend request due to block status');
  END IF;

  -- Fires trg_friend_requests_create_friendship (20261107000006) to insert canonical (user_a_id, user_b_id)
  UPDATE public.friend_requests
  SET status = 'accepted',
      responded_at = now(),
      updated_at = now()
  WHERE id = p_request_id;

  v_user_a := LEAST(v_req.sender_id, v_req.recipient_id);
  v_user_b := GREATEST(v_req.sender_id, v_req.recipient_id);

  -- Safety net in case trigger was disabled; idempotent via UNIQUE (user_a_id, user_b_id)
  INSERT INTO public.friendships (user_a_id, user_b_id)
  VALUES (v_user_a, v_user_b)
  ON CONFLICT (user_a_id, user_b_id) DO NOTHING;

  SELECT *
  INTO v_friendship
  FROM public.friendships
  WHERE user_a_id = v_user_a
    AND user_b_id = v_user_b;

  RETURN jsonb_build_object(
    'ok', true,
    'request_id', p_request_id,
    'friendship', to_jsonb(v_friendship)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.accept_friend_request_atomic(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_friend_request_atomic(UUID) TO authenticated, service_role;

-- 4F. Enforce study_rooms.chat_enabled on study_room_messages INSERT
--     Uses real 1-arg SECURITY DEFINER helper public.current_user_is_joined_room_member(room_id)
--     from 20261107000005 (zero self-recursion).
DROP POLICY IF EXISTS study_room_messages_insert ON public.study_room_messages;
CREATE POLICY study_room_messages_insert ON public.study_room_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND public.current_user_is_joined_room_member(room_id)
    AND EXISTS (
      SELECT 1
      FROM public.study_rooms sr
      WHERE sr.id = room_id
        AND sr.status = 'active'
        AND sr.chat_enabled = true
    )
  );

-- =============================================================================
-- SECTION 5: REALTIME PUBLICATION REGISTRATION (IDEMPOTENT)
-- =============================================================================

DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'matchmaking_queue',
    'league_matches',
    'league_match_answers',
    'league_participations',
    'friend_requests',
    'friendships',
    'study_rooms',
    'study_room_members',
    'study_room_sessions',
    'study_room_messages',
    'study_circles',
    'study_circle_members',
    'study_circle_goals',
    'study_circle_messages'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH v_table IN ARRAY v_tables LOOP
      IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = v_table
      ) AND NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = v_table
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
      END IF;
    END LOOP;
  END IF;
END $$;

COMMIT;
