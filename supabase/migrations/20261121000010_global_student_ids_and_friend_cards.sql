-- Stable global Student IDs for all authenticated ZUSTUDY students.
-- Keep existing League IDs unchanged; provision one when a profile is created.
BEGIN;

CREATE SEQUENCE IF NOT EXISTS public.zustudy_student_id_seq
  AS BIGINT START WITH 100000 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.provision_zustudy_student_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  INSERT INTO public.league_profiles(user_id,student_id,rating,tier)
  VALUES (NEW.id,
    'zs' || nextval('public.zustudy_student_id_seq'::regclass)::TEXT,
    400,'Learner')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_provision_zustudy_student_id ON public.profiles;
CREATE TRIGGER trg_provision_zustudy_student_id
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.provision_zustudy_student_id();

INSERT INTO public.league_profiles(user_id,student_id,rating,tier)
SELECT p.id,
       'zs' || nextval('public.zustudy_student_id_seq'::regclass)::TEXT,
       400,'Learner'
FROM public.profiles p
WHERE NOT EXISTS (SELECT 1 FROM public.league_profiles l WHERE l.user_id=p.id)
ON CONFLICT (user_id) DO NOTHING;

-- Return only accepted friends, never expose arbitrary users' identities.
CREATE OR REPLACE FUNCTION public.get_my_friend_identity_cards()
RETURNS TABLE (
  user_id UUID,
  display_name TEXT,
  student_id TEXT
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
  SELECT f.user_a_id AS user_id,
         COALESCE(NULLIF(TRIM(p.display_name),''),'Learner') AS display_name,
         l.student_id
  FROM public.friendships f
  JOIN public.profiles p ON p.id=f.user_a_id
  JOIN public.league_profiles l ON l.user_id=f.user_a_id
  WHERE f.user_b_id=auth.uid()
  UNION ALL
  SELECT f.user_b_id AS user_id,
         COALESCE(NULLIF(TRIM(p.display_name),''),'Learner') AS display_name,
         l.student_id
  FROM public.friendships f
  JOIN public.profiles p ON p.id=f.user_b_id
  JOIN public.league_profiles l ON l.user_id=f.user_b_id
  WHERE f.user_a_id=auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_friend_identity_cards() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_friend_identity_cards() TO authenticated;


-- Exact-ID lookup is intentionally opt-in: a student may decline requests.
-- Never expose arbitrary student directory enumeration.
CREATE OR REPLACE FUNCTION public.resolve_student_id_for_friend_request(p_student_id TEXT)
RETURNS UUID
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_target UUID;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501';
  END IF;
  IF p_student_id IS NULL OR char_length(trim(p_student_id)) NOT BETWEEN 3 AND 80 THEN
    RETURN NULL;
  END IF;
  SELECT l.user_id INTO v_target
  FROM public.league_profiles l
  LEFT JOIN public.community_profiles cp ON cp.user_id=l.user_id
  WHERE LOWER(l.student_id)=LOWER(trim(p_student_id))
    AND l.user_id <> v_caller
    AND COALESCE(cp.visibility,'members_only') <> 'opt_out'
    AND COALESCE(cp.allow_friend_requests,'everyone') <> 'nobody'
    AND NOT public.is_blocked_between(v_caller,l.user_id)
  LIMIT 1;
  RETURN v_target;
END;
$$;
REVOKE ALL ON FUNCTION public.resolve_student_id_for_friend_request(TEXT) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.resolve_student_id_for_friend_request(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_permanent_student_id()
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public,auth,pg_catalog
AS $$
  SELECT student_id FROM public.league_profiles WHERE user_id=auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_my_permanent_student_id() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_permanent_student_id() TO authenticated;

COMMIT;
