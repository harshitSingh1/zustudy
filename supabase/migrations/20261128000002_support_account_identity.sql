BEGIN;
CREATE OR REPLACE FUNCTION public.submit_support_request(p_name text,p_email text,p_category text,p_subject text,p_message text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_id uuid; v_email text:=lower(trim(p_email)); v_user uuid:=auth.uid(); v_name text:=trim(p_name);
BEGIN
 IF v_user IS NOT NULL THEN
   SELECT lower(trim(u.email)), left(coalesce(nullif(trim(p.display_name), ''), nullif(trim(u.raw_user_meta_data->>'full_name'), ''), 'Student'),100)
   INTO v_email, v_name FROM auth.users u LEFT JOIN public.profiles p ON p.id=u.id WHERE u.id=v_user;
 END IF;
 IF v_name IS NULL OR v_email IS NULL OR p_category IS NULL OR p_subject IS NULL OR p_message IS NULL
 OR char_length(v_name) NOT BETWEEN 2 AND 100
 OR char_length(v_email) NOT BETWEEN 5 AND 254 OR v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 OR p_category NOT IN ('account','technical','billing','feedback','other')
 OR char_length(trim(p_subject)) NOT BETWEEN 3 AND 150 OR char_length(trim(p_message)) NOT BETWEEN 10 AND 4000
 THEN RAISE EXCEPTION 'Invalid support request' USING ERRCODE='22023'; END IF;
 -- Bound anonymous traffic and per-address/account submissions; serialize checks.
 PERFORM pg_advisory_xact_lock(72861128001);
 IF (SELECT count(*) FROM public.support_requests WHERE lower(email)=v_email AND created_at>now()-interval '1 hour')>=5
 OR (v_user IS NOT NULL AND (SELECT count(*) FROM public.support_requests WHERE user_id=v_user AND created_at>now()-interval '1 hour')>=5)
 OR (v_user IS NULL AND (SELECT count(*) FROM public.support_requests WHERE user_id IS NULL AND created_at>now()-interval '1 minute')>=30)
 THEN RAISE EXCEPTION 'Too many support requests; try again later' USING ERRCODE='P0001'; END IF;
 INSERT INTO public.support_requests(user_id,name,email,category,subject,message)
 VALUES(v_user,v_name,v_email,p_category,trim(p_subject),trim(p_message)) RETURNING id INTO v_id;
 RETURN v_id;
END; $$;
REVOKE ALL ON FUNCTION public.submit_support_request(text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_support_request(text,text,text,text,text) TO anon,authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
