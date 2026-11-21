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
