-- ZUSTUDY financial and membership read permissions
-- Preserve existing RLS and restrict student financial writes.

BEGIN;

-- Existing RLS policies determine which records
-- students and administrators may read.

GRANT SELECT
ON TABLE
  public.coin_ledger,
  public.coin_wallets,
  public.coin_reward_configurations,
  public.membership_payment_records,
  public.membership_periods,
  public.payment_webhook_events,
  public.reward_redemption_transactions,
  public.user_referral_codes,
  public.user_reward_inventory,
  public.zcoin_reward_catalog
TO authenticated;

-- Trusted backend read access.

GRANT SELECT
ON TABLE
  public.coin_ledger,
  public.coin_wallets,
  public.coin_reward_configurations,
  public.membership_payment_records,
  public.membership_periods,
  public.payment_webhook_events,
  public.reward_redemption_transactions,
  public.user_referral_codes,
  public.user_reward_inventory,
  public.zcoin_reward_catalog
TO service_role;

COMMIT;
