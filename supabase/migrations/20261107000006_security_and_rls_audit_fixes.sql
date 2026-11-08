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

    INSERT INTO public.friendships (user_low_id, user_high_id, created_from_request_id)
    VALUES (v_low, v_high, NEW.id)
    ON CONFLICT (user_low_id, user_high_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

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
            AND c.owner_user_id = auth.uid()
            AND role = 'owner'
        )
        OR (
          role = 'member'
          AND NOT EXISTS (
            SELECT 1 FROM public.study_circle_members existing_m
            WHERE existing_m.circle_id = study_circle_members.circle_id
              AND existing_m.user_id = auth.uid()
              AND existing_m.status IN ('removed', 'restricted')
          )
          AND (
            EXISTS (
              SELECT 1 FROM public.study_circles c
              WHERE c.id = circle_id
                AND c.status = 'active'
                AND c.join_policy = 'open'
            )
            OR EXISTS (
              SELECT 1 FROM public.study_circle_invitations inv
              WHERE inv.circle_id = study_circle_members.circle_id
                AND inv.invitee_user_id = auth.uid()
                AND inv.status IN ('pending', 'accepted')
                AND inv.expires_at > NOW()
            )
            OR EXISTS (
              SELECT 1 FROM public.study_circle_join_requests req
              WHERE req.circle_id = study_circle_members.circle_id
                AND req.requester_user_id = auth.uid()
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
--   c) Removed room participants cannot self-restore status = 'active'.
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS study_room_members_insert ON public.study_room_members;
CREATE POLICY study_room_members_insert
  ON public.study_room_members FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_control_room_timer(room_id, auth.uid())
    OR (
      user_id = auth.uid()
      AND status = 'active'
      AND (
        EXISTS (
          SELECT 1 FROM public.study_rooms r
          WHERE r.id = room_id
            AND r.host_user_id = auth.uid()
            AND role = 'host'
        )
        OR (
          role = 'participant'
          AND NOT EXISTS (
            SELECT 1 FROM public.study_room_members existing_rm
            WHERE existing_rm.room_id = study_room_members.room_id
              AND existing_rm.user_id = auth.uid()
              AND existing_rm.status = 'removed'
          )
          AND EXISTS (
            SELECT 1 FROM public.study_rooms r
            WHERE r.id = room_id
              AND r.status IN ('scheduled', 'active')
              AND NOT public.is_blocked_between(auth.uid(), r.host_user_id)
              AND (
                (r.room_type = 'public' AND r.access_policy = 'open')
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
    OR (user_id = auth.uid() AND status IN ('active', 'invited') AND role = 'participant')
  )
  WITH CHECK (
    public.can_control_room_timer(room_id, auth.uid())
    OR (
      user_id = auth.uid()
      AND role = 'participant'
      AND status IN ('active', 'left')
    )
  );
