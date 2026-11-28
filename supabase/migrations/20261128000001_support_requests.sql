BEGIN;
CREATE TABLE IF NOT EXISTS public.support_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
 email text NOT NULL CHECK (char_length(email) BETWEEN 5 AND 254),
 category text NOT NULL CHECK (category IN ('account','technical','billing','feedback','other')),
 subject text NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 150),
 message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 4000),
 status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','resolved')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_requests_created_idx ON public.support_requests(created_at DESC);
CREATE INDEX support_requests_email_created_idx ON public.support_requests(lower(email),created_at DESC);
CREATE INDEX support_requests_user_created_idx ON public.support_requests(user_id,created_at DESC);
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.support_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE(status) ON public.support_requests TO authenticated;
DROP POLICY IF EXISTS support_admin_read ON public.support_requests;
CREATE POLICY support_admin_read ON public.support_requests FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS support_admin_update ON public.support_requests;
CREATE POLICY support_admin_update ON public.support_requests FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE FUNCTION public.touch_support_request() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_catalog AS $$
BEGIN NEW.updated_at=now(); RETURN NEW; END; $$;
CREATE TRIGGER support_request_updated BEFORE UPDATE ON public.support_requests FOR EACH ROW EXECUTE FUNCTION public.touch_support_request();
CREATE FUNCTION public.submit_support_request(p_name text,p_email text,p_category text,p_subject text,p_message text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_id uuid; v_email text:=lower(trim(p_email)); v_user uuid:=auth.uid();
BEGIN
 IF p_name IS NULL OR p_email IS NULL OR p_category IS NULL OR p_subject IS NULL OR p_message IS NULL
 OR char_length(trim(p_name)) NOT BETWEEN 2 AND 100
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
 VALUES(v_user,trim(p_name),v_email,p_category,trim(p_subject),trim(p_message)) RETURNING id INTO v_id;
 RETURN v_id;
END; $$;
REVOKE ALL ON FUNCTION public.submit_support_request(text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_support_request(text,text,text,text,text) TO anon,authenticated;
COMMIT;
