BEGIN;
-- Bounded student workspace. Never accepts a table name or arbitrary projection.
CREATE OR REPLACE FUNCTION public.admin_student_workspace(p_user_id uuid,p_section text,p_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE v_result jsonb; v_actor uuid := auth.uid(); v_email text;
BEGIN
 IF v_actor IS NULL OR NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator required' USING ERRCODE='42501'; END IF;
 IF p_offset IS NULL OR p_offset<0 OR p_offset>1000000 THEN RAISE EXCEPTION 'Invalid page'; END IF;
 IF p_section IS NULL OR p_section NOT IN ('identity','practice','study','matches','leagues','rating','orders','payments','coins','membership','security') THEN RAISE EXCEPTION 'Invalid section'; END IF;
 IF p_section IN ('orders','payments','coins','membership','security') AND COALESCE(auth.jwt()->>'aal','') <> 'aal2' THEN RAISE EXCEPTION 'Administrator MFA verification required' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_user_id) THEN RAISE EXCEPTION 'Student not found'; END IF;
 SELECT email INTO v_email FROM auth.users WHERE id=v_actor;
 INSERT INTO public.admin_audit_logs(admin_id,admin_email,action_type,target_type,target_id,details,reason)
 VALUES(v_actor,v_email,'student_workspace_read','student',p_user_id::text,jsonb_build_object('section',p_section,'offset',p_offset),'Administrative student workspace');
 CASE p_section
 WHEN 'identity' THEN
 SELECT jsonb_build_object('profile',(SELECT jsonb_build_object('display_name',display_name,'created_at',created_at) FROM public.profiles WHERE id=p_user_id),'avatar',(SELECT personalization->'avatar' FROM public.gamification_profiles WHERE user_id=p_user_id),'rating',(SELECT jsonb_build_object('student_id',student_id,'rating',rating,'tier',tier,'wins',wins,'losses',losses,'draws',draws) FROM public.league_profiles WHERE user_id=p_user_id)) INTO v_result;
 WHEN 'practice' THEN
 SELECT jsonb_build_object('summary',(SELECT jsonb_build_object('attempts',count(*),'questions_presented',coalesce(sum(total_questions),0),'correct',coalesce(sum(CASE WHEN result_summary->>'correctCount' ~ '^[0-9]{1,9}$' THEN (result_summary->>'correctCount')::bigint ELSE 0 END),0)) FROM public.quiz_attempts WHERE user_id=p_user_id AND status IN ('completed','expired')),
 'rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT id,mode,status,subject_id,topic_id,total_questions,accuracy_percent,elapsed_seconds,completed_at FROM public.quiz_attempts WHERE user_id=p_user_id ORDER BY started_at DESC,id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'study' THEN
 SELECT jsonb_build_object('rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT date_key,source_type,sum(active_seconds) AS active_seconds,count(*) AS events FROM public.study_activity_records WHERE user_id=p_user_id GROUP BY date_key,source_type ORDER BY date_key DESC,source_type LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'matches' THEN
 SELECT jsonb_build_object('rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT id,CASE WHEN participant_one_id=p_user_id THEN participant_two_student_id ELSE participant_one_student_id END AS opponent,is_virtual_opponent,status,ended_at,CASE WHEN participant_one_id=p_user_id THEN final_scores->'playerOne' ELSE final_scores->'playerTwo' END AS own_result FROM public.league_matches WHERE (participant_one_id=p_user_id OR participant_two_id=p_user_id) AND status='completed' ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'rating' THEN
 SELECT jsonb_build_object('rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT id,previous_rating,new_rating,change_amount,outcome,opponent_student_id,created_at FROM public.league_rating_history WHERE user_id=p_user_id ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'leagues' THEN
 SELECT jsonb_build_object('rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT p.id,s.title,s.type,p.attempt_status,p.score,p.correct_count,p.incorrect_count,p.unanswered_count,p.submitted_at FROM public.league_participations p JOIN public.league_seasons s ON s.id=p.season_id WHERE p.user_id=p_user_id ORDER BY p.started_at DESC,p.id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'orders' THEN
 SELECT jsonb_build_object('rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT id,plan_code,currency,final_amount_minor,status,razorpay_order_id,razorpay_payment_id,created_at FROM public.membership_purchase_orders WHERE user_id=p_user_id ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'payments' THEN
 SELECT jsonb_build_object('rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT id,order_id,razorpay_payment_id,amount_minor,currency,status,payment_method,verified_at,created_at FROM public.membership_payment_records WHERE user_id=p_user_id ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'coins' THEN
 SELECT jsonb_build_object('summary',(SELECT jsonb_build_object('balance',balance,'lifetime_earned',lifetime_earned,'lifetime_spent',lifetime_spent) FROM public.coin_wallets WHERE user_id=p_user_id),'rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT id,transaction_type,amount,balance_after,reference_type,reference_id,created_at FROM public.coin_ledger WHERE user_id=p_user_id ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'membership' THEN
 SELECT jsonb_build_object('summary',(SELECT jsonb_build_object('tier',tier,'status',status,'source',source,'expires_at',expires_at) FROM public.user_membership_entitlements WHERE user_id=p_user_id),'rows',(SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT id,plan_code,source,starts_at,ends_at,status,created_at FROM public.membership_periods WHERE user_id=p_user_id ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET p_offset) q)) INTO v_result;
 WHEN 'security' THEN
 SELECT jsonb_build_object('summary',jsonb_build_object('email',email,'email_confirmed_at',email_confirmed_at,'created_at',created_at,'last_sign_in_at',last_sign_in_at,'banned_until',banned_until,'provider',raw_app_meta_data->>'provider')) INTO v_result FROM auth.users WHERE id=p_user_id;
 END CASE;
 RETURN v_result;
END; $$;
REVOKE ALL ON FUNCTION public.admin_student_workspace(uuid,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.admin_student_workspace(uuid,text,integer) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
