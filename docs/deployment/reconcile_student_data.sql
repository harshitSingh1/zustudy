-- ============================================================================
-- ZUSTUDY — Standalone Student Data Audit & Reconciliation Script (Idempotent)
-- ============================================================================
-- Note: Stored outside supabase/migrations/ to keep the baseline 7-migration
-- schema invariant intact. Review and run via Supabase SQL Editor with service role.
-- ============================================================================

BEGIN;

-- 1. Ensure every auth.users identity has an authoritative public.profiles row
INSERT INTO public.profiles (id, display_name, created_at, updated_at)
SELECT
  au.id,
  COALESCE(
    NULLIF(TRIM(au.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(au.raw_user_meta_data ->> 'name'), ''),
    SPLIT_PART(au.email, '@', 1),
    'Student'
  ),
  COALESCE(au.created_at, NOW()),
  NOW()
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
WHERE p.id IS NULL;

-- 2. Reconcile academic_profiles.education_stage from payload.education.educationStage
--    so Graduate / Working Professional / School / College are never overwritten by 'aspirant'.
UPDATE public.academic_profiles ap
SET
  education_stage = COALESCE(
    NULLIF(TRIM(ap.payload -> 'education' ->> 'educationStage'), ''),
    CASE
      WHEN ap.payload -> 'education' ->> 'type' = 'college' THEN 'college'
      WHEN ap.payload -> 'education' ->> 'type' = 'school' THEN 'school'
      WHEN ap.payload -> 'education' ->> 'type' = 'independent' THEN 'other'
      WHEN ap.education_stage IN ('graduate', 'college', 'school', 'working_professional', 'other')
        THEN ap.education_stage
      ELSE 'graduate'
    END
  ),
  updated_at = NOW()
WHERE
  ap.payload IS NOT NULL
  AND (
    ap.education_stage IS DISTINCT FROM COALESCE(
      NULLIF(TRIM(ap.payload -> 'education' ->> 'educationStage'), ''),
      CASE
        WHEN ap.payload -> 'education' ->> 'type' = 'college' THEN 'college'
        WHEN ap.payload -> 'education' ->> 'type' = 'school' THEN 'school'
        WHEN ap.payload -> 'education' ->> 'type' = 'independent' THEN 'other'
        WHEN ap.education_stage IN ('graduate', 'college', 'school', 'working_professional', 'other')
          THEN ap.education_stage
        ELSE 'graduate'
      END
    )
  );

-- 3. Remove synthetic 'College / University' placeholder strings from academic_profiles.payload
UPDATE public.academic_profiles ap
SET
  payload = jsonb_set(
    jsonb_set(
      ap.payload,
      '{education,institutionName}',
      'null'::jsonb,
      true
    ),
    '{education,collegeName}',
    'null'::jsonb,
    true
  ),
  updated_at = NOW()
WHERE
  LOWER(TRIM(COALESCE(ap.payload -> 'education' ->> 'institutionName', ''))) IN ('college / university', 'college/university', 'n/a', 'na', 'none', 'not provided', '-')
  OR LOWER(TRIM(COALESCE(ap.payload -> 'education' ->> 'collegeName', ''))) IN ('college / university', 'college/university', 'n/a', 'na', 'none', 'not provided', '-');

-- 4. Synchronize academic_profiles daily/weekly goals with active study_goals (where present)
UPDATE public.academic_profiles ap
SET
  payload = jsonb_set(
    jsonb_set(
      COALESCE(ap.payload, '{}'::jsonb),
      '{goals,dailyStudyMinutes}',
      to_jsonb(sg_daily.target_value::INTEGER),
      true
    ),
    '{availability,dailyAvailableMinutes}',
    to_jsonb(sg_daily.target_value::INTEGER),
    true
  ),
  availability = jsonb_set(
    COALESCE(ap.availability, '{}'::jsonb),
    '{dailyAvailableMinutes}',
    to_jsonb(sg_daily.target_value::INTEGER),
    true
  ),
  updated_at = NOW()
FROM (
  SELECT DISTINCT ON (user_id) user_id, target_value
  FROM public.study_goals
  WHERE type = 'daily_study_time' AND status = 'active' AND target_value > 0
  ORDER BY user_id, updated_at DESC
) sg_daily
WHERE ap.user_id = sg_daily.user_id
  AND (
    COALESCE((ap.payload -> 'goals' ->> 'dailyStudyMinutes')::INTEGER, 0) IS DISTINCT FROM sg_daily.target_value::INTEGER
    OR COALESCE((ap.availability ->> 'dailyAvailableMinutes')::INTEGER, 0) IS DISTINCT FROM sg_daily.target_value::INTEGER
  );

-- 5. Sync weeklyStudyMinutes in academic_profiles.payload.goals with active weekly study goal
UPDATE public.academic_profiles ap
SET
  payload = jsonb_set(
    COALESCE(ap.payload, '{}'::jsonb),
    '{goals,weeklyStudyMinutes}',
    to_jsonb(sg_weekly.target_value::INTEGER),
    true
  ),
  updated_at = NOW()
FROM (
  SELECT DISTINCT ON (user_id) user_id, target_value
  FROM public.study_goals
  WHERE type = 'weekly_study_time' AND status = 'active' AND target_value > 0
  ORDER BY user_id, updated_at DESC
) sg_weekly
WHERE ap.user_id = sg_weekly.user_id
  AND COALESCE((ap.payload -> 'goals' ->> 'weeklyStudyMinutes')::INTEGER, 0) IS DISTINCT FROM sg_weekly.target_value::INTEGER;

-- 6. Ensure every public.profiles user has a baseline gamification_profiles row
--    without overwriting existing unlocked_achievements, unlocked_rewards, or personalization.
INSERT INTO public.gamification_profiles (
  user_id,
  xp_total,
  current_level,
  unlocked_achievements,
  unlocked_rewards,
  personalization,
  updated_at
)
SELECT
  p.id,
  COALESCE((SELECT SUM(xt.xp_delta)::INTEGER FROM public.xp_transactions xt WHERE xt.user_id = p.id), 0),
  1,
  '[]'::jsonb,
  '[]'::jsonb,
  jsonb_build_object(
    'userId', p.id,
    'displayName', p.display_name,
    'equippedTitleId', 'reward_title_dedicated_aspirant',
    'favoriteSubjectIds', '[]'::jsonb,
    'showcaseAchievementIds', '[]'::jsonb
  ),
  NOW()
FROM public.profiles p
LEFT JOIN public.gamification_profiles gp ON gp.user_id = p.id
WHERE gp.user_id IS NULL;

-- 7. Idempotent Admin Center RLS access for XP Ledger & Goal synchronization
--    (Stored here rather than altering the 7-migration schema baseline)
DROP POLICY IF EXISTS xp_transactions_admin_select ON public.xp_transactions;
CREATE POLICY xp_transactions_admin_select ON public.xp_transactions
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS study_goals_admin_update ON public.study_goals;
CREATE POLICY study_goals_admin_update ON public.study_goals
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

COMMIT;

-- ============================================================================
-- Read-only Verification Audit Queries
-- ============================================================================
-- Profiles without academic_profiles:
-- SELECT p.id, p.display_name FROM public.profiles p LEFT JOIN public.academic_profiles ap ON ap.user_id = p.id WHERE ap.user_id IS NULL;
--
-- Check reconciled stage, exam, subjects, daily/weekly targets, study minutes, quizzes, XP, achievements, showcase pins, and motto per student:
-- SELECT
--   p.id AS user_id,
--   p.display_name,
--   ap.onboarding_completed,
--   ap.education_stage,
--   ap.exam_goals,
--   (SELECT COUNT(*)::INTEGER FROM public.user_subjects us WHERE us.user_id = p.id AND us.is_archived = FALSE) AS active_subjects_count,
--   (ap.payload -> 'goals' ->> 'dailyStudyMinutes')::INTEGER AS profile_daily_target_min,
--   (ap.payload -> 'goals' ->> 'weeklyStudyMinutes')::INTEGER AS profile_weekly_target_min,
--   (
--     SELECT sg.target_value::INTEGER
--     FROM public.study_goals sg
--     WHERE sg.user_id = p.id AND sg.type = 'daily_study_time' AND sg.status = 'active'
--     ORDER BY sg.updated_at DESC
--     LIMIT 1
--   ) AS active_daily_goal_min,
--   COALESCE(SUM(ss.duration_minutes) FILTER (WHERE ss.date_key >= TO_CHAR(CURRENT_DATE - INTERVAL '364 days', 'YYYY-MM-DD')), 0) AS past_12m_minutes,
--   (
--     SELECT COUNT(*)::INTEGER
--     FROM public.quiz_attempts qa
--     WHERE qa.user_id = p.id
--       AND COALESCE(qa.payload ->> 'status', qa.status) IN ('completed', 'expired')
--   ) AS completed_quizzes_count,
--   COALESCE((SELECT SUM(xt.xp_delta) FROM public.xp_transactions xt WHERE xt.user_id = p.id), 0) AS total_xp,
--   COALESCE(jsonb_array_length(gp.unlocked_achievements), 0) AS unlocked_achievements_count,
--   COALESCE(jsonb_array_length(gp.personalization -> 'showcaseAchievementIds'), 0) AS pinned_showcase_count,
--   gp.personalization -> 'favoriteSubjectIds' AS favorite_subject_ids,
--   gp.personalization ->> 'equippedTitleId' AS equipped_title_id,
--   gp.personalization ->> 'bioStatus' AS study_motto
-- FROM public.profiles p
-- LEFT JOIN public.academic_profiles ap ON ap.user_id = p.id
-- LEFT JOIN public.gamification_profiles gp ON gp.user_id = p.id
-- LEFT JOIN public.study_sessions ss ON ss.user_id = p.id
-- GROUP BY p.id, p.display_name, ap.onboarding_completed, ap.education_stage, ap.exam_goals, ap.payload, gp.unlocked_achievements, gp.personalization
-- ORDER BY p.created_at DESC;

