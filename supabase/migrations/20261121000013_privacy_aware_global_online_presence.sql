-- Global privacy-aware last-seen heartbeat. Users cannot read the table
-- directly. Only accepted friends can see an online Boolean.
BEGIN;
CREATE TABLE IF NOT EXISTS public.zustudy_user_presence (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc',now())
);
ALTER TABLE public.zustudy_user_presence ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.zustudy_user_presence FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.touch_zustudy_global_presence()
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_visible BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501';
  END IF;
  SELECT COALESCE(cp.show_online_presence,true)
  INTO v_visible
  FROM public.community_profiles cp WHERE cp.user_id=v_uid;
  v_visible := COALESCE(v_visible,true);
  IF NOT v_visible THEN
    DELETE FROM public.zustudy_user_presence WHERE user_id=v_uid;
    RETURN false;
  END IF;
  INSERT INTO public.zustudy_user_presence(user_id,last_seen_at)
  VALUES (v_uid,timezone('utc',now()))
  ON CONFLICT (user_id) DO UPDATE SET last_seen_at=EXCLUDED.last_seen_at;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.touch_zustudy_global_presence() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.touch_zustudy_global_presence() TO authenticated;

DROP FUNCTION IF EXISTS public.get_my_friend_identity_cards();
CREATE FUNCTION public.get_my_friend_identity_cards()
RETURNS TABLE (
  user_id UUID, display_name TEXT, student_id TEXT, is_online BOOLEAN
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
  SELECT f.user_a_id,
         COALESCE(NULLIF(TRIM(p.display_name),''),'Learner'),
         l.student_id,
         COALESCE(cp.show_online_presence,true) AND
           (up.last_seen_at >= timezone('utc',now()) - INTERVAL '75 seconds')
  FROM public.friendships f
  JOIN public.profiles p ON p.id=f.user_a_id
  JOIN public.league_profiles l ON l.user_id=f.user_a_id
  LEFT JOIN public.community_profiles cp ON cp.user_id=f.user_a_id
  LEFT JOIN public.zustudy_user_presence up ON up.user_id=f.user_a_id
  WHERE f.user_b_id=auth.uid()
  UNION ALL
  SELECT f.user_b_id,
         COALESCE(NULLIF(TRIM(p.display_name),''),'Learner'),
         l.student_id,
         COALESCE(cp.show_online_presence,true) AND
           (up.last_seen_at >= timezone('utc',now()) - INTERVAL '75 seconds')
  FROM public.friendships f
  JOIN public.profiles p ON p.id=f.user_b_id
  JOIN public.league_profiles l ON l.user_id=f.user_b_id
  LEFT JOIN public.community_profiles cp ON cp.user_id=f.user_b_id
  LEFT JOIN public.zustudy_user_presence up ON up.user_id=f.user_b_id
  WHERE f.user_a_id=auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_my_friend_identity_cards() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_friend_identity_cards() TO authenticated;
COMMIT;
