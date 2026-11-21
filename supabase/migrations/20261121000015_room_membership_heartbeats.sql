-- Server-authoritative cleanup for tracked Study Room memberships.
-- Existing memberships are not expired until they have sent a heartbeat at least once.
BEGIN;
CREATE TABLE IF NOT EXISTS public.study_room_member_heartbeats (
  room_id UUID NOT NULL,
  user_id UUID NOT NULL,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(room_id,user_id),
  FOREIGN KEY(room_id,user_id) REFERENCES public.study_room_members(room_id,user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_room_member_heartbeats_expiry
  ON public.study_room_member_heartbeats(room_id,last_seen_at);
ALTER TABLE public.study_room_member_heartbeats ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.study_room_member_heartbeats FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.touch_study_room_membership(p_room_id UUID)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,auth,pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_status TEXT;
  v_room_status TEXT;
  v_expired INTEGER := 0;
BEGIN
  IF v_uid IS NULL OR p_room_id IS NULL THEN
    RAISE EXCEPTION 'Authentication and room ID required' USING ERRCODE='42501';
  END IF;
  SELECT r.status INTO v_room_status
  FROM public.study_rooms r WHERE r.id=p_room_id;
  IF v_room_status IS DISTINCT FROM 'active' THEN
    RETURN jsonb_build_object('ok',false,'reason','Room is not active');
  END IF;
  -- Serialize this member's join/leave/heartbeat transitions.
  SELECT m.status INTO v_status FROM public.study_room_members m
  WHERE m.room_id=p_room_id AND m.user_id=v_uid FOR UPDATE;
  IF v_status NOT IN ('joined','active') OR v_status IS NULL THEN
    RETURN jsonb_build_object('ok',false,'reason','Not an active room member');
  END IF;
  INSERT INTO public.study_room_member_heartbeats(room_id,user_id,last_seen_at)
  VALUES(p_room_id,v_uid,now())
  ON CONFLICT(room_id,user_id) DO UPDATE SET last_seen_at=EXCLUDED.last_seen_at;

  -- Expire only tracked, timed-out members of this room. A member row lock
  -- ensures a reconnecting member cannot be retired concurrently.
  WITH expired AS (
    SELECT m.room_id,m.user_id
    FROM public.study_room_members m
    JOIN public.study_room_member_heartbeats h
      ON h.room_id=m.room_id AND h.user_id=m.user_id
    WHERE m.room_id=p_room_id
      AND m.user_id<>v_uid
      AND m.status IN ('joined','active')
      AND h.last_seen_at < now()-INTERVAL '110 seconds'
    FOR UPDATE OF m SKIP LOCKED
  ), retired AS (
    UPDATE public.study_room_members m
       SET status='left',left_at=now(),updated_at=now()
      FROM expired e
      WHERE m.room_id=e.room_id AND m.user_id=e.user_id
    RETURNING m.user_id
  )
  SELECT COUNT(*) INTO v_expired FROM retired;

  RETURN jsonb_build_object('ok',true,'expired_count',v_expired);
END;
$$;
REVOKE ALL ON FUNCTION public.touch_study_room_membership(UUID) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.touch_study_room_membership(UUID) TO authenticated;

-- New joins and explicit exits invalidate the previous browser's heartbeat.
-- Do not write directly to the heartbeat table from the browser.
CREATE OR REPLACE FUNCTION public.reset_room_heartbeat_on_membership_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_catalog AS $$
BEGIN
  IF TG_OP='UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    DELETE FROM public.study_room_member_heartbeats
      WHERE room_id=NEW.room_id AND user_id=NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_reset_room_heartbeat_on_membership_change
  ON public.study_room_members;
CREATE TRIGGER trg_reset_room_heartbeat_on_membership_change
AFTER UPDATE OF status ON public.study_room_members
FOR EACH ROW EXECUTE FUNCTION public.reset_room_heartbeat_on_membership_change();
REVOKE ALL ON FUNCTION public.reset_room_heartbeat_on_membership_change() FROM PUBLIC,anon,authenticated;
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

  -- Retire tracked members whose browsers stopped sending a heartbeat before
  -- checking capacity. Otherwise an abandoned full room blocks new arrivals.
  WITH expired AS (
    SELECT m.room_id,m.user_id
    FROM public.study_room_members m
    JOIN public.study_room_member_heartbeats h
      ON h.room_id=m.room_id AND h.user_id=m.user_id
    WHERE m.room_id=p_room_id
      AND m.status IN ('joined','active')
      AND h.last_seen_at < now()-INTERVAL '110 seconds'
    FOR UPDATE OF m SKIP LOCKED
  )
  UPDATE public.study_room_members m
     SET status='left',left_at=now(),updated_at=now()
    FROM expired e
    WHERE m.room_id=e.room_id AND m.user_id=e.user_id;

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


REVOKE ALL ON FUNCTION public.join_study_room_atomic(UUID,TEXT) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.join_study_room_atomic(UUID,TEXT) TO authenticated,service_role;
COMMIT;
