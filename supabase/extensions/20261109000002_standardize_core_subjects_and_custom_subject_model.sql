-- =============================================================================
-- ZUSTUDY — Migration 008: Standardize Core Subject Catalogue & Custom Subject Model
-- =============================================================================
-- Purpose:
--   1. Standardizes the default built-in subject list to the 7 canonical subjects:
--      - Quantitative Aptitude (sub_quant)
--      - Verbal Reasoning (sub_verbal_reasoning)
--      - Speed Maths (sub_speed_maths)
--      - General Awareness (sub_general_awareness)
--      - Computer Knowledge (sub_computer_knowledge)
--      - Professional Knowledge (sub_professional_knowledge)
--      - English (sub_english)
--   2. Adds first-class `is_custom` and `icon_key` columns to `public.user_subjects`
--      so built-in vs user-created custom subjects are explicitly distinguished.
--   3. Aligns the `difficulty` check constraint on `public.user_subjects` with
--      application types ('easy', 'medium', 'moderate', 'hard').
--   4. Prevents duplicate active subjects per user (case-insensitive) via a
--      partial unique index after consolidating legacy duplicates.
--   5. Provides a non-destructive migration function `public.migrate_legacy_user_subjects`
--      that maps legacy built-in aliases to the 7 canonical subjects and repoints
--      dependent foreign keys (`timetable_blocks`, `study_sessions`,
--      `user_subject_topics`, `study_goals`, `quiz_attempts`,
--      `mistake_notebook_entries`, `saved_questions`) before removing retired
--      legacy built-in duplicate rows.
-- =============================================================================

-- 1. Add explicit `is_custom` and `icon_key` columns to `public.user_subjects`
ALTER TABLE public.user_subjects
  ADD COLUMN IF NOT EXISTS is_custom BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS icon_key TEXT NOT NULL DEFAULT 'book-open';

-- Backfill `is_custom` and `icon_key` from `payload` JSONB where present
UPDATE public.user_subjects
SET
  is_custom = COALESCE((payload->>'isCustom')::boolean, is_custom, false),
  icon_key = COALESCE(NULLIF(btrim(payload->>'iconKey'), ''), icon_key, 'book-open')
WHERE payload IS NOT NULL;

-- 2. Relax `difficulty` CHECK constraint to accept both 'medium' and 'moderate'
DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  FOR v_constraint_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'user_subjects'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%difficulty%'
  LOOP
    EXECUTE format('ALTER TABLE public.user_subjects DROP CONSTRAINT IF EXISTS %I', v_constraint_name);
  END LOOP;
END;
$$;

ALTER TABLE public.user_subjects
  ADD CONSTRAINT user_subjects_difficulty_check
  CHECK (difficulty IN ('easy', 'medium', 'moderate', 'hard'));

-- 3. Function: Seed the 7 canonical built-in subjects for a user if missing
CREATE OR REPLACE FUNCTION public.seed_core_subjects_for_user(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID := auth.uid();
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  -- Allow execution by the user themselves, an active admin, or a service/migration context
  IF v_caller IS NOT NULL AND v_caller <> p_user_id AND NOT public.current_user_is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: cannot seed core subjects for another user';
  END IF;

  INSERT INTO public.user_subjects (
    id, user_id, name, code, color_key, icon_key, is_custom,
    priority, difficulty, daily_target_minutes, weekly_target_minutes,
    is_archived, sort_order, payload
  )
  VALUES
    (
      p_user_id::text || ':sub_quant',
      p_user_id,
      'Quantitative Aptitude',
      'sub_quant',
      'sky',
      'calculator',
      false,
      'high',
      'medium',
      60,
      420,
      false,
      0,
      jsonb_build_object(
        'id', p_user_id::text || ':sub_quant',
        'subjectKey', 'sub_quant',
        'name', 'Quantitative Aptitude',
        'category', 'competitive',
        'iconKey', 'calculator',
        'colorKey', 'sky',
        'priority', 'high',
        'difficulty', 'medium',
        'dailyTargetMinutes', 60,
        'isCustom', false,
        'isActive', true,
        'displayOrder', 0
      )
    ),
    (
      p_user_id::text || ':sub_verbal_reasoning',
      p_user_id,
      'Verbal Reasoning',
      'sub_verbal_reasoning',
      'violet',
      'brain',
      false,
      'high',
      'medium',
      60,
      420,
      false,
      1,
      jsonb_build_object(
        'id', p_user_id::text || ':sub_verbal_reasoning',
        'subjectKey', 'sub_verbal_reasoning',
        'name', 'Verbal Reasoning',
        'category', 'competitive',
        'iconKey', 'brain',
        'colorKey', 'violet',
        'priority', 'high',
        'difficulty', 'medium',
        'dailyTargetMinutes', 60,
        'isCustom', false,
        'isActive', true,
        'displayOrder', 1
      )
    ),
    (
      p_user_id::text || ':sub_speed_maths',
      p_user_id,
      'Speed Maths',
      'sub_speed_maths',
      'amber',
      'zap',
      false,
      'medium',
      'easy',
      30,
      210,
      false,
      2,
      jsonb_build_object(
        'id', p_user_id::text || ':sub_speed_maths',
        'subjectKey', 'sub_speed_maths',
        'name', 'Speed Maths',
        'category', 'competitive',
        'iconKey', 'zap',
        'colorKey', 'amber',
        'priority', 'medium',
        'difficulty', 'easy',
        'dailyTargetMinutes', 30,
        'isCustom', false,
        'isActive', true,
        'displayOrder', 2
      )
    ),
    (
      p_user_id::text || ':sub_general_awareness',
      p_user_id,
      'General Awareness',
      'sub_general_awareness',
      'mint',
      'globe',
      false,
      'high',
      'medium',
      45,
      315,
      false,
      3,
      jsonb_build_object(
        'id', p_user_id::text || ':sub_general_awareness',
        'subjectKey', 'sub_general_awareness',
        'name', 'General Awareness',
        'category', 'competitive',
        'iconKey', 'globe',
        'colorKey', 'mint',
        'priority', 'high',
        'difficulty', 'medium',
        'dailyTargetMinutes', 45,
        'isCustom', false,
        'isActive', true,
        'displayOrder', 3
      )
    ),
    (
      p_user_id::text || ':sub_computer_knowledge',
      p_user_id,
      'Computer Knowledge',
      'sub_computer_knowledge',
      'sky',
      'laptop',
      false,
      'medium',
      'easy',
      30,
      210,
      false,
      4,
      jsonb_build_object(
        'id', p_user_id::text || ':sub_computer_knowledge',
        'subjectKey', 'sub_computer_knowledge',
        'name', 'Computer Knowledge',
        'category', 'competitive',
        'iconKey', 'laptop',
        'colorKey', 'sky',
        'priority', 'medium',
        'difficulty', 'easy',
        'dailyTargetMinutes', 30,
        'isCustom', false,
        'isActive', true,
        'displayOrder', 4
      )
    ),
    (
      p_user_id::text || ':sub_professional_knowledge',
      p_user_id,
      'Professional Knowledge',
      'sub_professional_knowledge',
      'pink',
      'briefcase',
      false,
      'medium',
      'medium',
      45,
      315,
      false,
      5,
      jsonb_build_object(
        'id', p_user_id::text || ':sub_professional_knowledge',
        'subjectKey', 'sub_professional_knowledge',
        'name', 'Professional Knowledge',
        'category', 'competitive',
        'iconKey', 'briefcase',
        'colorKey', 'pink',
        'priority', 'medium',
        'difficulty', 'medium',
        'dailyTargetMinutes', 45,
        'isCustom', false,
        'isActive', true,
        'displayOrder', 5
      )
    ),
    (
      p_user_id::text || ':sub_english',
      p_user_id,
      'English',
      'sub_english',
      'rose',
      'book-open',
      false,
      'high',
      'medium',
      45,
      315,
      false,
      6,
      jsonb_build_object(
        'id', p_user_id::text || ':sub_english',
        'subjectKey', 'sub_english',
        'name', 'English',
        'category', 'competitive',
        'iconKey', 'book-open',
        'colorKey', 'rose',
        'priority', 'high',
        'difficulty', 'medium',
        'dailyTargetMinutes', 45,
        'isCustom', false,
        'isActive', true,
        'displayOrder', 6
      )
    )
  ON CONFLICT (id) DO NOTHING;
END;
$$;

-- 4. Function: Consolidate legacy built-in subjects & repoint foreign keys safely
CREATE OR REPLACE FUNCTION public.migrate_legacy_user_subjects(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID := auth.uid();
  r_legacy RECORD;
  v_target_code TEXT;
  v_target_name TEXT;
  v_target_color TEXT;
  v_target_icon TEXT;
  v_canonical_id TEXT;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  IF v_caller IS NOT NULL AND v_caller <> p_user_id AND NOT public.current_user_is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: cannot migrate subjects for another user';
  END IF;

  FOR r_legacy IN
    SELECT id, name, code, is_custom
    FROM public.user_subjects
    WHERE user_id = p_user_id
      AND is_custom = false
  LOOP
    v_target_code := NULL;

    IF lower(btrim(r_legacy.name)) IN ('quantitative aptitude')
       OR COALESCE(r_legacy.code, '') = 'sub_quant' THEN
      v_target_code := 'sub_quant';
      v_target_name := 'Quantitative Aptitude';
      v_target_color := 'sky';
      v_target_icon := 'calculator';
    ELSIF lower(btrim(r_legacy.name)) IN (
        'verbal reasoning',
        'logical reasoning',
        'reasoning ability',
        'general intelligence and reasoning'
      )
      OR COALESCE(r_legacy.code, '') IN ('sub_reasoning', 'sub_verbal_reasoning', 'sub_ssc_gi_reasoning') THEN
      v_target_code := 'sub_verbal_reasoning';
      v_target_name := 'Verbal Reasoning';
      v_target_color := 'violet';
      v_target_icon := 'brain';
    ELSIF lower(btrim(r_legacy.name)) IN ('speed maths')
       OR COALESCE(r_legacy.code, '') = 'sub_speed_maths' THEN
      v_target_code := 'sub_speed_maths';
      v_target_name := 'Speed Maths';
      v_target_color := 'amber';
      v_target_icon := 'zap';
    ELSIF lower(btrim(r_legacy.name)) IN (
        'general awareness',
        'general intelligence',
        'general awareness / banking awareness'
      )
      OR COALESCE(r_legacy.code, '') IN ('sub_ga', 'sub_general_awareness', 'sub_general_intelligence', 'sub_bank_ga') THEN
      v_target_code := 'sub_general_awareness';
      v_target_name := 'General Awareness';
      v_target_color := 'mint';
      v_target_icon := 'globe';
    ELSIF lower(btrim(r_legacy.name)) IN (
        'computer knowledge',
        'computer',
        'computer awareness'
      )
      OR COALESCE(r_legacy.code, '') IN ('sub_computer', 'sub_computer_knowledge') THEN
      v_target_code := 'sub_computer_knowledge';
      v_target_name := 'Computer Knowledge';
      v_target_color := 'sky';
      v_target_icon := 'laptop';
    ELSIF lower(btrim(r_legacy.name)) IN ('professional knowledge')
       OR COALESCE(r_legacy.code, '') = 'sub_professional_knowledge' THEN
      v_target_code := 'sub_professional_knowledge';
      v_target_name := 'Professional Knowledge';
      v_target_color := 'pink';
      v_target_icon := 'briefcase';
    ELSIF lower(btrim(r_legacy.name)) IN (
        'english',
        'english language',
        'english comprehension'
      )
      OR COALESCE(r_legacy.code, '') IN ('sub_english', 'sub_ssc_english_comp') THEN
      v_target_code := 'sub_english';
      v_target_name := 'English';
      v_target_color := 'rose';
      v_target_icon := 'book-open';
    END IF;

    IF v_target_code IS NOT NULL THEN
      -- Check if user already has a canonical row for this target
      SELECT id INTO v_canonical_id
      FROM public.user_subjects
      WHERE user_id = p_user_id
        AND (code = v_target_code OR lower(btrim(name)) = lower(v_target_name))
        AND id <> r_legacy.id
      ORDER BY is_archived ASC, created_at ASC
      LIMIT 1;

      IF v_canonical_id IS NULL THEN
        -- Upgrade this row in place to the canonical built-in definition
        UPDATE public.user_subjects
        SET
          name = v_target_name,
          code = v_target_code,
          color_key = v_target_color,
          icon_key = v_target_icon,
          is_custom = false,
          payload = COALESCE(payload, '{}'::jsonb) || jsonb_build_object(
            'name', v_target_name,
            'subjectKey', v_target_code,
            'colorKey', v_target_color,
            'iconKey', v_target_icon,
            'isCustom', false
          ),
          updated_at = NOW()
        WHERE id = r_legacy.id;
      ELSE
        -- Repoint all dependent foreign keys from r_legacy.id -> v_canonical_id
        UPDATE public.timetable_blocks
        SET
          subject_id = v_canonical_id,
          payload = COALESCE(payload, '{}'::jsonb) || jsonb_build_object(
            'subjectId', v_canonical_id,
            'subjectName', v_target_name,
            'colorKey', v_target_color,
            'iconKey', v_target_icon
          ),
          updated_at = NOW()
        WHERE user_id = p_user_id AND subject_id = r_legacy.id;

        UPDATE public.study_sessions
        SET
          subject_id = v_canonical_id,
          payload = COALESCE(payload, '{}'::jsonb) || jsonb_build_object(
            'subjectId', v_canonical_id,
            'subjectName', v_target_name
          )
        WHERE user_id = p_user_id AND subject_id = r_legacy.id;

        UPDATE public.user_subject_topics
        SET
          subject_id = v_canonical_id,
          payload = COALESCE(payload, '{}'::jsonb) || jsonb_build_object(
            'subjectId', v_canonical_id
          ),
          updated_at = NOW()
        WHERE user_id = p_user_id AND subject_id = r_legacy.id;

        UPDATE public.study_goals
        SET
          subject_id = v_canonical_id,
          updated_at = NOW()
        WHERE user_id = p_user_id AND subject_id = r_legacy.id;

        UPDATE public.quiz_attempts
        SET subject_id = v_canonical_id
        WHERE user_id = p_user_id AND subject_id = r_legacy.id;

        UPDATE public.mistake_notebook_entries
        SET
          subject_id = v_canonical_id,
          updated_at = NOW()
        WHERE user_id = p_user_id AND subject_id = r_legacy.id;

        UPDATE public.saved_questions
        SET subject_id = v_canonical_id
        WHERE user_id = p_user_id AND subject_id = r_legacy.id;

        -- Safe to delete retired duplicate built-in row now that all references are repointed
        DELETE FROM public.user_subjects
        WHERE id = r_legacy.id AND user_id = p_user_id;
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- Run migration for any existing users with subjects
DO $$
DECLARE
  r_user RECORD;
BEGIN
  FOR r_user IN SELECT DISTINCT user_id FROM public.user_subjects LOOP
    PERFORM public.migrate_legacy_user_subjects(r_user.user_id);
  END LOOP;
END;
$$;

-- Deduplicate any remaining active subjects with identical case-insensitive names per user
DO $$
DECLARE
  r_dup RECORD;
BEGIN
  FOR r_dup IN
    SELECT
      s1.id AS duplicate_id,
      s1.user_id,
      (
        SELECT s0.id
        FROM public.user_subjects s0
        WHERE s0.user_id = s1.user_id
          AND s0.is_archived = false
          AND lower(btrim(s0.name)) = lower(btrim(s1.name))
        ORDER BY s0.is_custom ASC, s0.created_at ASC, s0.id ASC
        LIMIT 1
      ) AS keeper_id
    FROM public.user_subjects s1
    WHERE s1.is_archived = false
  LOOP
    IF r_dup.keeper_id IS NOT NULL AND r_dup.duplicate_id <> r_dup.keeper_id THEN
      UPDATE public.timetable_blocks
      SET subject_id = r_dup.keeper_id
      WHERE user_id = r_dup.user_id AND subject_id = r_dup.duplicate_id;

      UPDATE public.study_sessions
      SET subject_id = r_dup.keeper_id
      WHERE user_id = r_dup.user_id AND subject_id = r_dup.duplicate_id;

      UPDATE public.user_subject_topics
      SET subject_id = r_dup.keeper_id
      WHERE user_id = r_dup.user_id AND subject_id = r_dup.duplicate_id;

      UPDATE public.study_goals
      SET subject_id = r_dup.keeper_id
      WHERE user_id = r_dup.user_id AND subject_id = r_dup.duplicate_id;

      UPDATE public.quiz_attempts
      SET subject_id = r_dup.keeper_id
      WHERE user_id = r_dup.user_id AND subject_id = r_dup.duplicate_id;

      UPDATE public.mistake_notebook_entries
      SET subject_id = r_dup.keeper_id
      WHERE user_id = r_dup.user_id AND subject_id = r_dup.duplicate_id;

      UPDATE public.saved_questions
      SET subject_id = r_dup.keeper_id
      WHERE user_id = r_dup.user_id AND subject_id = r_dup.duplicate_id;

      DELETE FROM public.user_subjects
      WHERE id = r_dup.duplicate_id AND user_id = r_dup.user_id;
    END IF;
  END LOOP;
END;
$$;

-- 5. Partial unique index preventing duplicate active subject names per user (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_subjects_user_active_lower_name
  ON public.user_subjects (user_id, lower(btrim(name)))
  WHERE is_archived = false;

GRANT EXECUTE ON FUNCTION public.seed_core_subjects_for_user(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.migrate_legacy_user_subjects(UUID) TO authenticated;
