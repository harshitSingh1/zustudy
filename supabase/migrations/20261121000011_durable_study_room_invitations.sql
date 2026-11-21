-- Durable Study Room invitations. All write actions go through authenticated
-- RPCs that verify accepted friendship and the sender's room membership.
BEGIN;

CREATE TABLE IF NOT EXISTS public.study_room_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invitee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  room_name TEXT NOT NULL,
  inviter_display_name TEXT NOT NULL,
  invitee_display_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','declined','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc',now()),
  responded_at TIMESTAMPTZ,
  CONSTRAINT no_self_room_invitation CHECK (inviter_id <> invitee_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_study_room_one_pending_invite
  ON public.study_room_invitations(room_id,invitee_id)
  WHERE status='pending';
CREATE INDEX IF NOT EXISTS idx_study_room_invitations_received
  ON public.study_room_invitations(invitee_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_study_room_invitations_sent
  ON public.study_room_invitations(inviter_id,status,created_at DESC);

ALTER TABLE public.study_room_invitations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS room_invitations_select_involved ON public.study_room_invitations;
CREATE POLICY room_invitations_select_involved ON public.study_room_invitations
FOR SELECT TO authenticated
USING (inviter_id=auth.uid() OR invitee_id=auth.uid());

REVOKE ALL ON TABLE public.study_room_invitations FROM anon;
GRANT SELECT ON public.study_room_invitations TO authenticated;

CREATE OR REPLACE FUNCTION public.send_study_room_invitation(
  p_room_id UUID, p_invitee_id UUID
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_room public.study_rooms%ROWTYPE;
  v_inv public.study_room_invitations%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501';
  END IF;
  IF p_invitee_id=v_uid THEN
    RAISE EXCEPTION 'You cannot invite yourself';
  END IF;
  SELECT * INTO v_room FROM public.study_rooms WHERE id=p_room_id;
  IF NOT FOUND OR v_room.status NOT IN ('active','scheduled') THEN
    RAISE EXCEPTION 'Study room unavailable';
  END IF;
  IF NOT (v_room.host_id=v_uid OR EXISTS (
    SELECT 1 FROM public.study_room_members m
    WHERE m.room_id=p_room_id AND m.user_id=v_uid AND m.status='joined'
  )) THEN
    RAISE EXCEPTION 'Only current room members can invite friends' USING ERRCODE='42501';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.friendships f
    WHERE (f.user_a_id=v_uid AND f.user_b_id=p_invitee_id)
       OR (f.user_b_id=v_uid AND f.user_a_id=p_invitee_id)
  ) THEN
    RAISE EXCEPTION 'Only accepted friends may be invited' USING ERRCODE='42501';
  END IF;
  IF public.is_blocked_between(v_uid,p_invitee_id) THEN
    RAISE EXCEPTION 'This student cannot be invited' USING ERRCODE='42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(p_room_id::TEXT || ':' || p_invitee_id::TEXT));
  SELECT * INTO v_inv FROM public.study_room_invitations
  WHERE room_id=p_room_id AND invitee_id=p_invitee_id AND status='pending'
  FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.study_room_invitations (
      room_id,inviter_id,invitee_id,room_name,inviter_display_name,invitee_display_name
    ) VALUES (
      p_room_id,v_uid,p_invitee_id,v_room.name,
      (SELECT COALESCE(NULLIF(TRIM(display_name),''),'Learner') FROM public.profiles WHERE id=v_uid),
      (SELECT COALESCE(NULLIF(TRIM(display_name),''),'Learner') FROM public.profiles WHERE id=p_invitee_id)
    ) RETURNING * INTO v_inv;
  END IF;
  RETURN to_jsonb(v_inv);
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_study_room_invitation(
  p_invitation_id UUID, p_decision TEXT
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_inv public.study_room_invitations%ROWTYPE;
  v_room public.study_rooms%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR p_decision NOT IN ('accept','decline') THEN
    RAISE EXCEPTION 'Invalid room invitation response' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_inv FROM public.study_room_invitations
  WHERE id=p_invitation_id FOR UPDATE;
  IF NOT FOUND OR v_inv.invitee_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE='42501';
  END IF;
  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation already resolved';
  END IF;
  SELECT * INTO v_room FROM public.study_rooms WHERE id=v_inv.room_id;
  IF NOT FOUND OR v_room.status NOT IN ('active','scheduled') THEN
    RAISE EXCEPTION 'Room is no longer available';
  END IF;
  IF p_decision='accept' THEN
    -- The canonical join_room RPC recognizes an existing 'left' membership
    -- as room access, while keeping participant counts correct until joining.
    IF EXISTS (
      SELECT 1 FROM public.study_room_members
      WHERE room_id=v_inv.room_id AND user_id=v_uid AND status='removed'
    ) THEN
      RAISE EXCEPTION 'You were removed from this room';
    END IF;
    INSERT INTO public.study_room_members(room_id,user_id,role,status,left_at)
    VALUES(v_inv.room_id,v_uid,'participant','left',timezone('utc',now()))
    ON CONFLICT (room_id,user_id) DO NOTHING;
  END IF;
  UPDATE public.study_room_invitations
  SET status=CASE WHEN p_decision='accept' THEN 'accepted' ELSE 'declined' END,
      responded_at=timezone('utc',now())
  WHERE id=v_inv.id
  RETURNING * INTO v_inv;
  RETURN to_jsonb(v_inv);
END;
$$;

REVOKE ALL ON FUNCTION public.send_study_room_invitation(UUID,UUID) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.respond_study_room_invitation(UUID,TEXT) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.send_study_room_invitation(UUID,UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_study_room_invitation(UUID,TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_study_room_invitation(p_invitation_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_inv public.study_room_invitations%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_inv FROM public.study_room_invitations
    WHERE id=p_invitation_id FOR UPDATE;
  IF NOT FOUND OR v_inv.inviter_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE='42501';
  END IF;
  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation already resolved';
  END IF;
  UPDATE public.study_room_invitations
  SET status='cancelled',responded_at=timezone('utc',now())
  WHERE id=v_inv.id RETURNING * INTO v_inv;
  RETURN to_jsonb(v_inv);
END;
$$;
REVOKE ALL ON FUNCTION public.cancel_study_room_invitation(UUID) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cancel_study_room_invitation(UUID) TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname='supabase_realtime'
         AND schemaname='public'
         AND tablename='study_room_invitations'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.study_room_invitations;
  END IF;
END $$;

COMMIT;
