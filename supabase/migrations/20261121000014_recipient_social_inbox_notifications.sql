-- Staging: durable recipient-specific social inbox.
-- Only database triggers create social notifications. Clients can only read,
-- mark their own as read, or delete their own notification.
BEGIN;

CREATE TABLE IF NOT EXISTS public.social_inbox_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  source_type TEXT NOT NULL CHECK (source_type IN
    ('friend_request','study_room_invitation','study_circle_invitation','study_circle_join_request')),
  source_id UUID NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 400),
  action_url TEXT NOT NULL CHECK (action_url LIKE '/app/%' AND char_length(action_url) <= 300),
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(recipient_id,source_type,source_id)
);
CREATE INDEX IF NOT EXISTS social_inbox_recipient_recent
  ON public.social_inbox_notifications(recipient_id,created_at DESC);

ALTER TABLE public.social_inbox_notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_inbox_notifications FROM PUBLIC,anon,authenticated;
GRANT SELECT,UPDATE(is_read,read_at),DELETE ON public.social_inbox_notifications TO authenticated;

DROP POLICY IF EXISTS social_inbox_select_own ON public.social_inbox_notifications;
CREATE POLICY social_inbox_select_own
  ON public.social_inbox_notifications FOR SELECT TO authenticated
  USING (recipient_id=auth.uid());
DROP POLICY IF EXISTS social_inbox_update_own ON public.social_inbox_notifications;
CREATE POLICY social_inbox_update_own
  ON public.social_inbox_notifications FOR UPDATE TO authenticated
  USING (recipient_id=auth.uid())
  WITH CHECK (recipient_id=auth.uid());
DROP POLICY IF EXISTS social_inbox_delete_own ON public.social_inbox_notifications;
CREATE POLICY social_inbox_delete_own
  ON public.social_inbox_notifications FOR DELETE TO authenticated
  USING (recipient_id=auth.uid());

CREATE OR REPLACE FUNCTION public.enqueue_social_inbox_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_actor UUID;
  v_target UUID;
  v_source_type TEXT;
  v_title TEXT;
  v_body TEXT;
  v_url TEXT;
  v_actor_name TEXT;
  v_container_name TEXT;
BEGIN
  IF NEW.status <> 'pending' THEN
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'friend_requests' THEN
    v_actor := NEW.sender_id;
    v_target := NEW.recipient_id;
    v_source_type := 'friend_request';
    v_title := 'New friend request';
    v_url := '/app/community?tab=invitations';
  ELSIF TG_TABLE_NAME = 'study_room_invitations' THEN
    v_actor := NEW.inviter_id;
    v_target := NEW.invitee_id;
    v_source_type := 'study_room_invitation';
    v_title := 'Study Room invitation';
    v_url := '/app/community?tab=invitations';
    v_container_name := NEW.room_name;
  ELSIF TG_TABLE_NAME = 'study_circle_invitations' THEN
    v_actor := NEW.inviter_id;
    v_target := NEW.invitee_id;
    v_source_type := 'study_circle_invitation';
    v_title := 'Study Circle invitation';
    v_url := '/app/community?tab=invitations';
    SELECT c.name INTO v_container_name FROM public.study_circles c WHERE c.id=NEW.circle_id;
  ELSIF TG_TABLE_NAME = 'study_circle_join_requests' THEN
    -- A request notifies the Circle's current owner/admin/moderators.
    v_actor := NEW.requester_id;
    v_source_type := 'study_circle_join_request';
    v_title := 'Study Circle join request';
    v_url := '/app/community?tab=invitations';
    SELECT c.name INTO v_container_name FROM public.study_circles c WHERE c.id=NEW.circle_id;
  ELSE
    RETURN NEW;
  END IF;

  SELECT COALESCE(NULLIF(TRIM(p.display_name),''),'A student')
    INTO v_actor_name FROM public.profiles p WHERE p.id=v_actor;
  v_actor_name := COALESCE(v_actor_name,'A student');
  IF v_source_type = 'friend_request' THEN
    v_body := v_actor_name || ' sent you a friend request.';
  ELSIF v_source_type = 'study_room_invitation' THEN
    v_body := v_actor_name || ' invited you to ' || COALESCE(v_container_name,'a Study Room') || '.';
  ELSIF v_source_type = 'study_circle_invitation' THEN
    v_body := v_actor_name || ' invited you to the Study Circle ' || COALESCE(v_container_name,'') || '.';
  ELSE
    v_body := v_actor_name || ' requested to join ' || COALESCE(v_container_name,'your Study Circle') || '.';
  END IF;
  v_body := LEFT(v_body,400);

  IF v_source_type = 'study_circle_join_request' THEN
    INSERT INTO public.social_inbox_notifications
      (recipient_id,actor_id,source_type,source_id,title,body,action_url)
    SELECT DISTINCT m.user_id,v_actor,v_source_type,NEW.id,v_title,v_body,v_url
    FROM public.study_circle_members m
    WHERE m.circle_id=NEW.circle_id
      AND m.status='active'
      AND m.role IN ('owner','admin','moderator')
      AND m.user_id <> v_actor
    ON CONFLICT (recipient_id,source_type,source_id) DO NOTHING;
  ELSE
    INSERT INTO public.social_inbox_notifications
      (recipient_id,actor_id,source_type,source_id,title,body,action_url)
    VALUES(v_target,v_actor,v_source_type,NEW.id,v_title,v_body,v_url)
    ON CONFLICT (recipient_id,source_type,source_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_social_inbox_friend_request ON public.friend_requests;
CREATE TRIGGER trg_social_inbox_friend_request
AFTER INSERT ON public.friend_requests FOR EACH ROW
EXECUTE FUNCTION public.enqueue_social_inbox_notification();

DROP TRIGGER IF EXISTS trg_social_inbox_room_invite ON public.study_room_invitations;
CREATE TRIGGER trg_social_inbox_room_invite
AFTER INSERT ON public.study_room_invitations FOR EACH ROW
EXECUTE FUNCTION public.enqueue_social_inbox_notification();

DROP TRIGGER IF EXISTS trg_social_inbox_circle_invite ON public.study_circle_invitations;
CREATE TRIGGER trg_social_inbox_circle_invite
AFTER INSERT ON public.study_circle_invitations FOR EACH ROW
EXECUTE FUNCTION public.enqueue_social_inbox_notification();

DROP TRIGGER IF EXISTS trg_social_inbox_circle_join_request ON public.study_circle_join_requests;
CREATE TRIGGER trg_social_inbox_circle_join_request
AFTER INSERT ON public.study_circle_join_requests FOR EACH ROW
EXECUTE FUNCTION public.enqueue_social_inbox_notification();

REVOKE ALL ON FUNCTION public.enqueue_social_inbox_notification() FROM PUBLIC,anon,authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname='supabase_realtime'
         AND schemaname='public'
         AND tablename='social_inbox_notifications'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.social_inbox_notifications;
  END IF;
END $$;

COMMIT;
