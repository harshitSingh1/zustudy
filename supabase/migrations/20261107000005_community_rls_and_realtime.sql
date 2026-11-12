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


