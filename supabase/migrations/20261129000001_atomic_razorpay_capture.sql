BEGIN;
CREATE OR REPLACE FUNCTION public.activate_pro_membership_period(
  p_user_id UUID,
  p_plan_code TEXT,
  p_duration_months INTEGER,
  p_source TEXT,
  p_order_id UUID DEFAULT NULL,
  p_granted_by UUID DEFAULT NULL,
  p_reason TEXT DEFAULT 'Pro membership activated'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_existing RECORD;
  v_order RECORD;
  v_has_entitlement BOOLEAN;
  v_existing_period RECORD;
  v_base_start TIMESTAMPTZ;
  v_new_end TIMESTAMPTZ;
  v_period_id UUID;
  v_was_extended BOOLEAN := FALSE;
BEGIN
  IF p_duration_months IS NULL OR p_duration_months <= 0 THEN
    RAISE EXCEPTION 'Duration months must be positive';
  END IF;

  -- Lock purchase first, then serialize all membership changes for this user.
  IF p_order_id IS NOT NULL THEN
    SELECT * INTO v_order FROM public.membership_purchase_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND OR v_order.user_id IS DISTINCT FROM p_user_id
       OR v_order.plan_code IS DISTINCT FROM p_plan_code OR v_order.status <> 'paid' THEN
      RAISE EXCEPTION 'Purchase is not eligible for activation';
    END IF;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 78119));

  -- Lock entitlement row for this user if it exists to serialize concurrent activations
  SELECT * INTO v_existing
  FROM public.user_membership_entitlements
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_has_entitlement := FOUND;

  -- Idempotency check: if this order already created an unrevoked membership period, return safely
  IF p_order_id IS NOT NULL THEN
    SELECT * INTO v_existing_period
    FROM public.membership_periods
    WHERE order_id = p_order_id
      AND status <> 'revoked'
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'user_id', p_user_id,
        'period_id', v_existing_period.id,
        'tier', COALESCE(v_existing.tier, 'pro'),
        'status', COALESCE(v_existing.status, 'active'),
        'starts_at', v_existing_period.starts_at,
        'expires_at', COALESCE(v_existing.expires_at, v_existing_period.ends_at),
        'was_extended', (v_existing_period.status = 'extended'),
        'already_processed', TRUE
      );
    END IF;
  END IF;

  IF v_has_entitlement
     AND v_existing.tier = 'pro'
     AND v_existing.status = 'active'
     AND v_existing.expires_at IS NOT NULL
     AND v_existing.expires_at > v_now THEN
    v_base_start := v_existing.expires_at;
    v_was_extended := TRUE;
  ELSE
    v_base_start := v_now;
  END IF;

  v_new_end := v_base_start + make_interval(months => p_duration_months);

  INSERT INTO public.membership_periods (
    user_id,
    plan_code,
    source,
    order_id,
    duration_months,
    starts_at,
    ends_at,
    status,
    reason,
    granted_by
  )
  VALUES (
    p_user_id,
    p_plan_code,
    p_source,
    p_order_id,
    p_duration_months,
    v_base_start,
    v_new_end,
    CASE WHEN v_was_extended THEN 'extended' ELSE 'active' END,
    p_reason,
    p_granted_by
  )
  RETURNING id INTO v_period_id;

  INSERT INTO public.user_membership_entitlements (
    user_id,
    tier,
    status,
    source,
    started_at,
    expires_at,
    cancelled_at,
    granted_by,
    notes,
    metadata,
    updated_at
  )
  VALUES (
    p_user_id,
    'pro',
    'active',
    p_source,
    v_now,
    v_new_end,
    NULL,
    p_granted_by::text,
    p_reason,
    jsonb_build_object(
      'plan_code', p_plan_code,
      'active_period_id', v_period_id,
      'last_order_id', p_order_id,
      'was_extended', v_was_extended
    ),
    v_now
  )
  ON CONFLICT (user_id) DO UPDATE SET
    tier = 'pro',
    status = 'active',
    source = EXCLUDED.source,
    expires_at = EXCLUDED.expires_at,
    cancelled_at = NULL,
    granted_by = COALESCE(EXCLUDED.granted_by, public.user_membership_entitlements.granted_by),
    notes = EXCLUDED.notes,
    metadata = COALESCE(public.user_membership_entitlements.metadata, '{}'::jsonb) || EXCLUDED.metadata,
    updated_at = v_now;

  RETURN jsonb_build_object(
    'user_id', p_user_id,
    'period_id', v_period_id,
    'tier', 'pro',
    'status', 'active',
    'starts_at', v_base_start,
    'expires_at', v_new_end,
    'was_extended', v_was_extended,
    'already_processed', FALSE
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_membership_period_for_refund(
  p_order_id UUID,
  p_reason TEXT DEFAULT 'Membership revoked due to processed Razorpay refund'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_order RECORD;
  v_remaining_end TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_order
  FROM public.membership_purchase_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('revoked', FALSE, 'reason', 'order_not_found');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_order.user_id::text, 78119));

  -- Mark order & payment records as refunded
  UPDATE public.membership_purchase_orders
  SET status = 'refunded', updated_at = v_now
  WHERE id = p_order_id;

  UPDATE public.membership_payment_records
  SET status = 'refunded'
  WHERE order_id = p_order_id
    AND status <> 'refunded';

  -- Revoke any membership periods granted by this refunded order
  UPDATE public.membership_periods
  SET status = 'revoked',
      reason = COALESCE(p_reason, reason)
  WHERE order_id = p_order_id
    AND status <> 'revoked';

  -- Check if the student has any other unrevoked active period still valid after v_now
  SELECT MAX(ends_at) INTO v_remaining_end
  FROM public.membership_periods
  WHERE user_id = v_order.user_id
    AND status IN ('active', 'extended')
    AND ends_at > v_now;

  IF v_remaining_end IS NOT NULL THEN
    UPDATE public.user_membership_entitlements
    SET tier = 'pro',
        status = 'active',
        expires_at = v_remaining_end,
        notes = p_reason,
        updated_at = v_now
    WHERE user_id = v_order.user_id;
  ELSE
    UPDATE public.user_membership_entitlements
    SET tier = 'free',
        status = 'cancelled',
        expires_at = v_now,
        cancelled_at = v_now,
        notes = p_reason,
        updated_at = v_now
    WHERE user_id = v_order.user_id;
  END IF;

  RETURN jsonb_build_object(
    'revoked', TRUE,
    'user_id', v_order.user_id,
    'remaining_pro_expires_at', v_remaining_end
  );
END;
$$;

-- Atomic capture finalization: order, payment record, coupon and entitlement commit together.
CREATE OR REPLACE FUNCTION public.finalize_razorpay_capture(
  p_order_id uuid, p_payment_id text, p_amount_minor bigint, p_currency text,
  p_method text, p_payload jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE
  v_order public.membership_purchase_orders%ROWTYPE;
  v_duration integer;
  v_coupon jsonb;
  v_entitlement jsonb;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_order FROM public.membership_purchase_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Purchase not found'; END IF;
  IF v_order.status IN ('refunded', 'cancelled') THEN
    RETURN jsonb_build_object('ignored', true, 'status', v_order.status);
  END IF;
  IF v_order.gateway <> 'razorpay' OR v_order.status NOT IN ('pending_payment','failed','paid')
     OR p_payment_id IS NULL OR p_payment_id = '' OR p_amount_minor IS DISTINCT FROM v_order.final_amount_minor::bigint
     OR upper(p_currency) IS DISTINCT FROM v_order.currency
     OR (v_order.razorpay_payment_id IS NOT NULL AND v_order.razorpay_payment_id <> p_payment_id) THEN
    RAISE EXCEPTION 'Capture does not match purchase';
  END IF;
  SELECT duration_months INTO STRICT v_duration FROM public.membership_plans WHERE code = v_order.plan_code;
  INSERT INTO public.membership_payment_records (order_id,user_id,gateway,razorpay_order_id,razorpay_payment_id,razorpay_signature_verified,payment_method,amount_minor,currency,status,raw_payload,verified_at)
  VALUES (v_order.id,v_order.user_id,'razorpay',v_order.razorpay_order_id,p_payment_id,true,p_method,v_order.final_amount_minor,v_order.currency,'captured',p_payload,v_now)
  ON CONFLICT (razorpay_payment_id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.membership_payment_records WHERE razorpay_payment_id=p_payment_id AND order_id=v_order.id AND status='captured') THEN
    RAISE EXCEPTION 'Payment already belongs to another purchase or is refunded';
  END IF;
  UPDATE public.membership_purchase_orders SET status='paid', razorpay_payment_id=p_payment_id, completed_at=coalesce(completed_at,v_now), updated_at=v_now WHERE id=v_order.id;
  IF v_order.coupon_code_id IS NOT NULL THEN
    v_coupon := public.convert_coupon_hold_to_redemption(v_order.id);
    IF (v_coupon->>'converted') IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Coupon conversion failed'; END IF;
  END IF;
  v_entitlement := public.activate_pro_membership_period(v_order.user_id,v_order.plan_code,v_duration,'payment',v_order.id,NULL,'Verified Razorpay capture');
  RETURN jsonb_build_object('verified',true,'entitlement',v_entitlement);
END;
$$;
REVOKE ALL ON FUNCTION public.finalize_razorpay_capture(uuid,text,bigint,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_razorpay_capture(uuid,text,bigint,text,text,jsonb) TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
