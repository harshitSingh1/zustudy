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

DROP POLICY IF EXISTS admin_roles_select_own ON public.admin_roles;
CREATE POLICY admin_roles_select_own ON public.admin_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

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
