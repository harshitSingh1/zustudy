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
