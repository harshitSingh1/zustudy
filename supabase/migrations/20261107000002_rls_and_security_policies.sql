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


