-- ============================================================================
-- ZUSTUDY 2.0 — Production Security Hardening & Commerce Integrity Migration
-- Migration: 20261119000004_production_security_hardening.sql
--
-- Strictly additive migration (never modifies or deletes prior migrations).
-- Remediates P0/P1 findings from the National Launch Security & Payment Audit:
--   1. Restores safe production default: ENABLE_SUBSCRIPTION_COIN_REDEMPTION = false
--      (server-locked until legal/tax review completes; admin toggle & schema remain intact).
--   2. Fixes broken references from migration 20261119000003:
--        - public.is_admin_user() -> public.is_admin()
--        - public.user_coin_wallets -> public.coin_wallets
--   3. Prevents double-activation race conditions between frontend verify and
--      Razorpay webhook via partial unique index on membership_periods(order_id)
--      and idempotency short-circuit inside activate_pro_membership_period.
--   4. Adds atomic refund revocation RPC (revoke_membership_period_for_refund).
--   5. Adds atomic row-locked coupon reservation & redemption conversion RPCs
--      (reserve_coupon_hold_atomic, convert_coupon_hold_to_redemption).
--   6. Enforces append-only immutability trigger on public.coin_ledger.
--   7. Explicitly revokes client write privileges on server-authoritative commerce
--      tables, grants service_role execution on server-only RPCs, and adds
--      public.is_admin() SELECT policies for Admin Commerce Center.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. PRODUCTION-SAFE DEFAULT POLICY FLAGS
-- ----------------------------------------------------------------------------
INSERT INTO public.commerce_settings (key, value_json, is_server_locked, description)
VALUES
  (
    'COMMERCE_LIVE_ENABLED',
    'false'::jsonb,
    true,
    'Master switch for live Razorpay checkout. Must remain false until KYC, legal review, and webhook verification complete.'
  ),
  (
    'RAZORPAY_INTERNATIONAL_ENABLED',
    'false'::jsonb,
    true,
    'Enables international USD checkout via Razorpay once international payments are approved.'
  ),
  (
    'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    'false'::jsonb,
    true,
    'Disabled by default for national launch until legal/tax review completes. Can be enabled explicitly by a verified admin + server env.'
  )
ON CONFLICT (key) DO UPDATE
SET
  value_json = EXCLUDED.value_json,
  is_server_locked = EXCLUDED.is_server_locked,
  description = EXCLUDED.description,
  updated_at = NOW();

-- ----------------------------------------------------------------------------
-- 2. APPEND-ONLY IMMUTABILITY TRIGGER ON public.coin_ledger
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_coin_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'public.coin_ledger is strictly append-only; % operations are forbidden. Insert a compensating adjustment entry instead.', TG_OP;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_coin_ledger_mutation() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_prevent_coin_ledger_mutation ON public.coin_ledger;
CREATE TRIGGER trg_prevent_coin_ledger_mutation
  BEFORE UPDATE OR DELETE ON public.coin_ledger
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_coin_ledger_mutation();

-- ----------------------------------------------------------------------------
-- 3. DB-LEVEL DOUBLE-ACTIVATION GUARD ON public.membership_periods
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS idx_membership_periods_order_id_unique
  ON public.membership_periods (order_id)
  WHERE order_id IS NOT NULL AND status <> 'revoked';

-- Hardened activate_pro_membership_period:
-- - Idempotent short-circuit if p_order_id was already activated
-- - Row-level lock on user_membership_entitlements
-- - Explicit TEXT cast on p_granted_by
DROP FUNCTION IF EXISTS public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT);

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
  v_existing_period RECORD;
  v_base_start TIMESTAMPTZ;
  v_new_end TIMESTAMPTZ;
  v_period_id UUID;
  v_was_extended BOOLEAN := FALSE;
BEGIN
  IF p_duration_months IS NULL OR p_duration_months <= 0 THEN
    RAISE EXCEPTION 'Duration months must be positive';
  END IF;

  -- Lock entitlement row for this user if it exists to serialize concurrent activations
  SELECT * INTO v_existing
  FROM public.user_membership_entitlements
  WHERE user_id = p_user_id
  FOR UPDATE;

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

  IF FOUND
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

-- ----------------------------------------------------------------------------
-- 4. ATOMIC REFUND REVOCATION RPC (CALLED BY razorpay-webhook ON refund.processed)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 5. ATOMIC ROW-LOCKED COUPON RESERVATION & REDEMPTION CONVERSION RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_coupon_hold_atomic(
  p_coupon_code_id UUID,
  p_campaign_id UUID,
  p_user_id UUID,
  p_order_id UUID,
  p_hold_minutes INTEGER DEFAULT 15
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_campaign RECORD;
  v_code RECORD;
  v_total_redemptions INTEGER := 0;
  v_active_holds INTEGER := 0;
  v_user_redemptions INTEGER := 0;
  v_user_active_holds INTEGER := 0;
  v_hold_id UUID;
BEGIN
  -- Serialize concurrent checkouts against this coupon campaign
  SELECT * INTO v_campaign
  FROM public.coupon_campaigns
  WHERE id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'not_found', 'error', 'Coupon campaign not found.');
  END IF;

  SELECT * INTO v_code
  FROM public.coupon_codes
  WHERE id = p_coupon_code_id
    AND campaign_id = p_campaign_id
    AND is_active = TRUE
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'not_found', 'error', 'Coupon code not active.');
  END IF;

  -- Expire stale holds on this campaign
  UPDATE public.coupon_reservation_holds
  SET status = 'expired'
  WHERE campaign_id = p_campaign_id
    AND status = 'held'
    AND expires_at <= v_now;

  SELECT COUNT(*) INTO v_total_redemptions
  FROM public.coupon_redemptions
  WHERE campaign_id = p_campaign_id;

  SELECT COUNT(*) INTO v_active_holds
  FROM public.coupon_reservation_holds
  WHERE campaign_id = p_campaign_id
    AND status = 'held'
    AND expires_at > v_now;

  IF v_campaign.max_total_redemptions IS NOT NULL
     AND (v_total_redemptions + v_active_holds) >= v_campaign.max_total_redemptions THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'usage_limit_reached', 'error', 'Coupon usage limit reached.');
  END IF;

  IF v_code.max_redemptions IS NOT NULL THEN
    IF v_code.redeemed_count + (
      SELECT COUNT(*) FROM public.coupon_reservation_holds
      WHERE coupon_code_id = p_coupon_code_id AND status = 'held' AND expires_at > v_now
    ) >= v_code.max_redemptions THEN
      RETURN jsonb_build_object('ok', FALSE, 'error_code', 'usage_limit_reached', 'error', 'Coupon code usage limit reached.');
    END IF;
  END IF;

  SELECT COUNT(*) INTO v_user_redemptions
  FROM public.coupon_redemptions
  WHERE campaign_id = p_campaign_id
    AND user_id = p_user_id;

  SELECT COUNT(*) INTO v_user_active_holds
  FROM public.coupon_reservation_holds
  WHERE campaign_id = p_campaign_id
    AND user_id = p_user_id
    AND status = 'held'
    AND expires_at > v_now;

  IF (v_user_redemptions + v_user_active_holds) >= GREATEST(1, COALESCE(v_campaign.max_redemptions_per_user, 1)) THEN
    RETURN jsonb_build_object('ok', FALSE, 'error_code', 'per_user_limit_reached', 'error', 'Per-user coupon redemption limit reached.');
  END IF;

  INSERT INTO public.coupon_reservation_holds (
    coupon_code_id,
    campaign_id,
    user_id,
    order_id,
    status,
    expires_at
  )
  VALUES (
    p_coupon_code_id,
    p_campaign_id,
    p_user_id,
    p_order_id,
    'held',
    v_now + make_interval(mins => GREATEST(5, COALESCE(p_hold_minutes, 15)))
  )
  RETURNING id INTO v_hold_id;

  RETURN jsonb_build_object('ok', TRUE, 'hold_id', v_hold_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.convert_coupon_hold_to_redemption(
  p_order_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_code RECORD;
  v_existing_redemption UUID;
  v_redemption_id UUID;
BEGIN
  SELECT * INTO v_order
  FROM public.membership_purchase_orders
  WHERE id = p_order_id;

  IF NOT FOUND OR v_order.coupon_code_id IS NULL THEN
    RETURN jsonb_build_object('converted', FALSE, 'reason', 'no_coupon_on_order');
  END IF;

  SELECT id INTO v_existing_redemption
  FROM public.coupon_redemptions
  WHERE order_id = p_order_id
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('converted', TRUE, 'already_converted', TRUE, 'redemption_id', v_existing_redemption);
  END IF;

  SELECT * INTO v_code
  FROM public.coupon_codes
  WHERE id = v_order.coupon_code_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('converted', FALSE, 'reason', 'coupon_code_missing');
  END IF;

  UPDATE public.coupon_reservation_holds
  SET status = 'converted'
  WHERE order_id = p_order_id
    AND coupon_code_id = v_order.coupon_code_id
    AND status = 'held';

  INSERT INTO public.coupon_redemptions (
    coupon_code_id,
    campaign_id,
    user_id,
    order_id,
    discount_amount_minor,
    currency
  )
  VALUES (
    v_code.id,
    v_code.campaign_id,
    v_order.user_id,
    p_order_id,
    COALESCE(v_order.coupon_discount_minor, 0),
    v_order.currency
  )
  RETURNING id INTO v_redemption_id;

  UPDATE public.coupon_codes
  SET redeemed_count = redeemed_count + 1
  WHERE id = v_code.id;

  RETURN jsonb_build_object('converted', TRUE, 'already_converted', FALSE, 'redemption_id', v_redemption_id);
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. FIX BROKEN FUNCTIONS FROM MIGRATION 20261119000003
--    (is_admin_user() -> is_admin(); user_coin_wallets -> coin_wallets)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_set_subscription_coin_redemption(
  p_enabled BOOLEAN,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_uid UUID := auth.uid();
  v_admin_email TEXT;
  v_prev_value JSONB;
  v_updated_at TIMESTAMPTZ := NOW();
BEGIN
  IF v_admin_uid IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: verified admin role required to update commerce settings';
  END IF;

  SELECT LOWER(TRIM(COALESCE(email, ''))) INTO v_admin_email
  FROM auth.users
  WHERE id = v_admin_uid;

  SELECT value_json INTO v_prev_value
  FROM public.commerce_settings
  WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

  INSERT INTO public.commerce_settings (key, value_json, is_server_locked, description, updated_at)
  VALUES (
    'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    to_jsonb(p_enabled),
    NOT p_enabled,
    COALESCE(NULLIF(TRIM(p_reason), ''), 'Admin updated Z-Coin Pro redemption policy'),
    v_updated_at
  )
  ON CONFLICT (key) DO UPDATE
  SET
    value_json = to_jsonb(p_enabled),
    is_server_locked = NOT p_enabled,
    description = COALESCE(NULLIF(TRIM(p_reason), ''), public.commerce_settings.description),
    updated_at = v_updated_at;

  INSERT INTO public.admin_audit_logs (
    admin_id,
    admin_email,
    action_type,
    target_type,
    target_id,
    details,
    reason
  )
  VALUES (
    v_admin_uid,
    COALESCE(NULLIF(v_admin_email, ''), 'admin@zustudy.xyz'),
    'commerce_flag_update',
    'commerce_settings',
    'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    jsonb_build_object(
      'previous', COALESCE(v_prev_value, 'false'::jsonb),
      'updated', to_jsonb(p_enabled)
    ),
    COALESCE(NULLIF(TRIM(p_reason), ''), 'Admin toggled Z-Coin Pro subscription redemption')
  );

  RETURN jsonb_build_object(
    'key', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
    'enabled', p_enabled,
    'updated_at', v_updated_at,
    'updated_by', v_admin_uid
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.redeem_zcoin_reward_atomic(
  p_reward_item_id TEXT,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_item RECORD;
  v_existing_tx RECORD;
  v_flag_enabled BOOLEAN := FALSE;
  v_wallet RECORD;
  v_ledger_result JSONB;
  v_plan_months INTEGER := 1;
  v_activation_result JSONB := NULL;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_idempotency_key IS NULL OR LENGTH(TRIM(p_idempotency_key)) < 6 THEN
    RAISE EXCEPTION 'Valid idempotency_key is required';
  END IF;

  -- Idempotency check: return prior completed redemption without double debit or extension
  SELECT * INTO v_existing_tx
  FROM public.reward_redemption_transactions
  WHERE idempotency_key = p_idempotency_key
    AND user_id = v_uid
  LIMIT 1;

  IF FOUND THEN
    SELECT * INTO v_wallet FROM public.coin_wallets WHERE user_id = v_uid;
    RETURN jsonb_build_object(
      'redeemed', TRUE,
      'was_duplicate', TRUE,
      'reward_item_id', v_existing_tx.reward_item_id,
      'coins_spent', v_existing_tx.coins_spent,
      'wallet_balance', COALESCE(v_wallet.balance, 0)
    );
  END IF;

  SELECT * INTO v_item
  FROM public.zcoin_reward_catalog
  WHERE id = p_reward_item_id
    AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward item not found or inactive';
  END IF;

  -- Check server-side flag for ZUSTUDY Pro redemption (defaults FALSE)
  IF v_item.category = 'pro_membership' THEN
    SELECT COALESCE((value_json)::boolean, FALSE) INTO v_flag_enabled
    FROM public.commerce_settings
    WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

    IF NOT COALESCE(v_flag_enabled, FALSE) THEN
      RAISE EXCEPTION 'Z-Coin Pro subscription redemption is currently disabled by administrator policy.';
    END IF;

    IF v_item.linked_plan_code IS NULL THEN
      RAISE EXCEPTION 'Pro reward item is missing linked_plan_code';
    END IF;

    SELECT duration_months INTO v_plan_months
    FROM public.membership_plans
    WHERE code = v_item.linked_plan_code;

    IF NOT FOUND OR v_plan_months IS NULL THEN
      v_plan_months := CASE v_item.linked_plan_code
        WHEN 'pro_annual' THEN 12
        WHEN 'pro_quarterly' THEN 3
        ELSE 1
      END;
    END IF;
  END IF;

  -- Prevent duplicate cosmetic ownership
  IF v_item.category <> 'pro_membership' THEN
    IF EXISTS (
      SELECT 1 FROM public.user_reward_inventory
      WHERE user_id = v_uid AND reward_item_id = v_item.id
    ) THEN
      RAISE EXCEPTION 'You already permanently own this cosmetic reward';
    END IF;
  END IF;

  -- Atomic coin debit via locked wallet + append-only ledger
  v_ledger_result := public.apply_zcoin_ledger_entry_atomic(
    v_uid,
    CASE WHEN v_item.category = 'pro_membership'
      THEN 'pro_subscription_redemption'
      ELSE 'cosmetic_redemption'
    END,
    -v_item.coin_price,
    'reward_catalog_item',
    v_item.id,
    p_idempotency_key,
    'Redeemed ' || v_item.name || ' using Z-Coins',
    jsonb_build_object(
      'reward_item_id', v_item.id,
      'category', v_item.category,
      'linked_plan_code', v_item.linked_plan_code
    ),
    v_uid
  );

  -- Record permanent cosmetic inventory OR activate/extend Pro membership
  IF v_item.category = 'pro_membership' THEN
    v_activation_result := public.activate_pro_membership_period(
      v_uid,
      v_item.linked_plan_code,
      v_plan_months,
      'coin_redemption',
      NULL,
      v_uid,
      'Redeemed ' || v_item.name || ' using ' || v_item.coin_price || ' Z-Coins'
    );
  ELSE
    INSERT INTO public.user_reward_inventory (
      user_id,
      reward_item_id,
      asset_key,
      linked_reward_id,
      ownership_type
    )
    VALUES (
      v_uid,
      v_item.id,
      v_item.asset_key,
      v_item.linked_reward_id,
      'permanent_coin_purchase'
    )
    ON CONFLICT (user_id, reward_item_id) DO NOTHING;
  END IF;

  INSERT INTO public.reward_redemption_transactions (
    user_id,
    reward_item_id,
    coins_spent,
    ledger_entry_id,
    status,
    idempotency_key
  )
  VALUES (
    v_uid,
    v_item.id,
    v_item.coin_price,
    (v_ledger_result->>'ledger_entry_id')::uuid,
    'completed',
    p_idempotency_key
  )
  ON CONFLICT (idempotency_key) DO NOTHING;

  RETURN jsonb_build_object(
    'redeemed', TRUE,
    'was_duplicate', FALSE,
    'reward_item_id', v_item.id,
    'category', v_item.category,
    'coins_spent', v_item.coin_price,
    'wallet_balance', (v_ledger_result->>'balance')::integer,
    'membership_activation', v_activation_result
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 7. EXPLICIT PRIVILEGE REVOCATION, RPC GRANTS & ADMIN READ RLS POLICIES
-- ----------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON
  public.commerce_settings,
  public.membership_plans,
  public.membership_prices,
  public.membership_price_history,
  public.membership_promotions,
  public.coupon_campaigns,
  public.coupon_codes,
  public.coupon_reservation_holds,
  public.coupon_redemptions,
  public.membership_purchase_orders,
  public.membership_payment_records,
  public.payment_webhook_events,
  public.membership_periods,
  public.coin_wallets,
  public.coin_ledger,
  public.coin_reward_configurations,
  public.league_season_reward_snapshots,
  public.user_referral_codes,
  public.referral_attributions,
  public.referral_rewards,
  public.zcoin_reward_catalog,
  public.user_reward_inventory,
  public.reward_redemption_transactions
FROM anon, authenticated;

-- Explicit RPC execution grants
REVOKE ALL ON FUNCTION public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.apply_zcoin_ledger_entry_atomic(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_zcoin_ledger_entry_atomic(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.revoke_membership_period_for_refund(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_membership_period_for_refund(UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.reserve_coupon_hold_atomic(UUID, UUID, UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_coupon_hold_atomic(UUID, UUID, UUID, UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.convert_coupon_hold_to_redemption(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.convert_coupon_hold_to_redemption(UUID) TO service_role;

REVOKE ALL ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.redeem_zcoin_reward_atomic(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_zcoin_reward_atomic(TEXT, TEXT) TO authenticated, service_role;

-- Admin read policies on sensitive commerce tables for Admin Commerce Center
DROP POLICY IF EXISTS "Admin read all membership plans" ON public.membership_plans;
CREATE POLICY "Admin read all membership plans" ON public.membership_plans
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read all membership prices" ON public.membership_prices;
CREATE POLICY "Admin read all membership prices" ON public.membership_prices
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read all promotions" ON public.membership_promotions;
CREATE POLICY "Admin read all promotions" ON public.membership_promotions
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon campaigns" ON public.coupon_campaigns;
CREATE POLICY "Admin read coupon campaigns" ON public.coupon_campaigns
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon codes" ON public.coupon_codes;
CREATE POLICY "Admin read coupon codes" ON public.coupon_codes
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon holds" ON public.coupon_reservation_holds;
CREATE POLICY "Admin read coupon holds" ON public.coupon_reservation_holds
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coupon redemptions" ON public.coupon_redemptions;
CREATE POLICY "Admin read coupon redemptions" ON public.coupon_redemptions
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read purchase orders" ON public.membership_purchase_orders;
CREATE POLICY "Admin read purchase orders" ON public.membership_purchase_orders
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read payment records" ON public.membership_payment_records;
CREATE POLICY "Admin read payment records" ON public.membership_payment_records
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read webhook events" ON public.payment_webhook_events;
CREATE POLICY "Admin read webhook events" ON public.payment_webhook_events
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read membership periods" ON public.membership_periods;
CREATE POLICY "Admin read membership periods" ON public.membership_periods
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coin wallets" ON public.coin_wallets;
CREATE POLICY "Admin read coin wallets" ON public.coin_wallets
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read coin ledger" ON public.coin_ledger;
CREATE POLICY "Admin read coin ledger" ON public.coin_ledger
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read referral codes" ON public.user_referral_codes;
CREATE POLICY "Admin read referral codes" ON public.user_referral_codes
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read referral attributions" ON public.referral_attributions;
CREATE POLICY "Admin read referral attributions" ON public.referral_attributions
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read referral rewards" ON public.referral_rewards;
CREATE POLICY "Admin read referral rewards" ON public.referral_rewards
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read reward catalog" ON public.zcoin_reward_catalog;
CREATE POLICY "Admin read reward catalog" ON public.zcoin_reward_catalog
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read user reward inventory" ON public.user_reward_inventory;
CREATE POLICY "Admin read user reward inventory" ON public.user_reward_inventory
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admin read reward redemptions" ON public.reward_redemption_transactions;
CREATE POLICY "Admin read reward redemptions" ON public.reward_redemption_transactions
  FOR SELECT TO authenticated USING (public.is_admin());

COMMIT;
