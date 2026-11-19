-- ============================================================================
-- ZUSTUDY 2.0 - PART 3: ENABLE Z-COINS TO PRO SUBSCRIPTION REDEMPTION
-- Incremental, non-destructive migration preserving all existing user data,
-- entitlements, wallets, ledgers, and reward inventory.
-- ============================================================================

-- 1. Enable closed-loop loyalty reward redemption for ZUSTUDY Pro subscriptions
--    while keeping an admin-controlled toggle with full backend enforcement.
UPDATE public.commerce_settings
SET
  value_json = 'true'::jsonb,
  description = 'Controls whether students can redeem earned closed-loop Z-Coins for ZUSTUDY Pro calendar-month reward passes.',
  is_server_locked = false,
  updated_at = NOW()
WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

INSERT INTO public.commerce_settings (key, value_json, description, is_server_locked)
VALUES (
  'ENABLE_SUBSCRIPTION_COIN_REDEMPTION',
  'true'::jsonb,
  'Controls whether students can redeem earned closed-loop Z-Coins for ZUSTUDY Pro calendar-month reward passes.',
  false
)
ON CONFLICT (key) DO NOTHING;

-- 2. Add authorized admin RPC to toggle ENABLE_SUBSCRIPTION_COIN_REDEMPTION
--    with explicit role verification and audit trail recording.
CREATE OR REPLACE FUNCTION public.admin_set_subscription_coin_redemption(
  p_enabled BOOLEAN,
  p_reason TEXT DEFAULT 'Admin updated Z-Coins Pro redemption toggle'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_prev BOOLEAN := false;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Unauthorized: admin privileges required.';
  END IF;

  IF p_reason IS NULL OR LENGTH(TRIM(p_reason)) = 0 THEN
    RAISE EXCEPTION 'An explicit audit reason is required.';
  END IF;

  SELECT COALESCE((value_json)::boolean, false) INTO v_prev
  FROM public.commerce_settings
  WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

  UPDATE public.commerce_settings
  SET
    value_json = to_jsonb(p_enabled),
    updated_by = v_admin_id,
    updated_at = NOW()
  WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

  RETURN jsonb_build_object(
    'ok', true,
    'previous', v_prev,
    'enabled', p_enabled,
    'updated_by', v_admin_id,
    'reason', TRIM(p_reason)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_subscription_coin_redemption(BOOLEAN, TEXT) TO authenticated;

-- 3. Strengthen redeem_zcoin_reward_atomic idempotency guard for duplicate requests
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
  v_user_id UUID := auth.uid();
  v_item public.zcoin_reward_catalog%ROWTYPE;
  v_flag_enabled BOOLEAN := false;
  v_ledger public.coin_ledger%ROWTYPE;
  v_plan public.membership_plans%ROWTYPE;
  v_existing_tx public.reward_redemption_transactions%ROWTYPE;
  v_wallet_balance INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_idempotency_key IS NULL OR LENGTH(TRIM(p_idempotency_key)) = 0 THEN
    RAISE EXCEPTION 'Idempotency key is required';
  END IF;

  -- Idempotency short-circuit for duplicate requests
  SELECT * INTO v_existing_tx
  FROM public.reward_redemption_transactions
  WHERE idempotency_key = p_idempotency_key AND user_id = v_user_id;

  IF FOUND THEN
    SELECT COALESCE(balance, 0) INTO v_wallet_balance
    FROM public.user_coin_wallets
    WHERE user_id = v_user_id;

    RETURN jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'reward_item_id', v_existing_tx.reward_item_id,
      'coins_spent', v_existing_tx.coins_spent,
      'balance_after', v_wallet_balance
    );
  END IF;

  SELECT * INTO v_item
  FROM public.zcoin_reward_catalog
  WHERE id = p_reward_item_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reward item not found or inactive';
  END IF;

  IF v_item.category = 'pro_membership' THEN
    SELECT COALESCE((value_json)::boolean, false) INTO v_flag_enabled
    FROM public.commerce_settings
    WHERE key = 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION';

    IF NOT v_flag_enabled THEN
      RAISE EXCEPTION 'Redeeming Z-Coins for Pro subscriptions is currently disabled by administrator settings.';
    END IF;

    SELECT * INTO v_plan FROM public.membership_plans WHERE code = v_item.linked_plan_code;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Linked membership plan not found';
    END IF;

    v_ledger := public.apply_zcoin_ledger_entry_atomic(
      v_user_id,
      'pro_subscription_redemption',
      -v_item.coin_price,
      'reward_item',
      v_item.id,
      p_idempotency_key,
      'Redeemed ' || v_item.name || ' using Z-Coins',
      jsonb_build_object('plan_code', v_plan.code, 'duration_months', v_plan.duration_months),
      v_user_id
    );

    PERFORM public.activate_pro_membership_period(
      v_user_id,
      v_plan.code,
      v_plan.duration_months,
      'coin_redemption',
      NULL,
      NULL,
      'Redeemed ' || v_item.name || ' via Z-Coins Rewards Shop'
    );
  ELSE
    IF EXISTS (
      SELECT 1 FROM public.user_reward_inventory
      WHERE user_id = v_user_id AND reward_item_id = v_item.id
    ) THEN
      RAISE EXCEPTION 'Reward already owned';
    END IF;

    v_ledger := public.apply_zcoin_ledger_entry_atomic(
      v_user_id,
      'cosmetic_redemption',
      -v_item.coin_price,
      'reward_item',
      v_item.id,
      p_idempotency_key,
      'Unlocked permanent cosmetic: ' || v_item.name,
      jsonb_build_object('asset_key', v_item.asset_key),
      v_user_id
    );

    INSERT INTO public.user_reward_inventory (
      user_id, reward_item_id, asset_key, linked_reward_id, ownership_type
    )
    VALUES (
      v_user_id, v_item.id, v_item.asset_key, v_item.linked_reward_id, 'permanent_coin_purchase'
    )
    ON CONFLICT (user_id, reward_item_id) DO NOTHING;
  END IF;

  INSERT INTO public.reward_redemption_transactions (
    user_id, reward_item_id, coins_spent, ledger_entry_id, status, idempotency_key
  )
  VALUES (
    v_user_id, v_item.id, v_item.coin_price, v_ledger.id, 'completed', p_idempotency_key
  )
  ON CONFLICT (idempotency_key) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'reward_item_id', v_item.id,
    'coins_spent', v_item.coin_price,
    'balance_after', v_ledger.balance_after
  );
END;
$$;
