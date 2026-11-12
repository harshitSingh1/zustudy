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

