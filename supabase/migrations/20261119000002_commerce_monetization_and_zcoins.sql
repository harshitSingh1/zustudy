-- ZUSTUDY 2.0 Part 2: Complete Monetization, Regional Pricing, Razorpay Payments,
-- Promotions, Coupons, Z-Coins Wallet & Ledger, Referrals, Rewards Shop, and Admin Commerce.
-- Extends Part 1 public.user_membership_entitlements without creating any competing membership table.

-- ============================================================================
-- 1. EXTEND PART 1 user_membership_entitlements SAFELY
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'user_membership_entitlements_source_check'
      AND conrelid = 'public.user_membership_entitlements'::regclass
  ) THEN
    ALTER TABLE public.user_membership_entitlements
      DROP CONSTRAINT user_membership_entitlements_source_check;
  END IF;
END $$;

ALTER TABLE public.user_membership_entitlements
  ADD CONSTRAINT user_membership_entitlements_source_check
  CHECK (
    source IN (
      'default_free',
      'manual_grant',
      'promo_grant',
      'payment',
      'coin_redemption',
      'future_subscription',
      'future_coin_redemption',
      'dev_override'
    )
  );

ALTER TABLE public.user_membership_entitlements
  ADD COLUMN IF NOT EXISTS plan_code TEXT,
  ADD COLUMN IF NOT EXISTS active_period_id UUID;

-- ============================================================================
-- 2. COMMERCE FEATURE FLAGS & COMPLIANCE SETTINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.commerce_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_server_locked BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.commerce_settings (key, value_json, description, is_server_locked)
VALUES
  ('COMMERCE_LIVE_ENABLED', 'false'::jsonb, 'Master toggle for live Razorpay production checkout.', false),
  ('RAZORPAY_INTERNATIONAL_ENABLED', 'false'::jsonb, 'Enable USD international Razorpay payments after activation.', false),
  ('ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 'false'::jsonb, 'Legal safeguard: blocks Z-Coins to Pro subscription redemption until approved.', true),
  ('GST_ENABLED', 'false'::jsonb, 'Enable India GST tax invoice breakdown when GSTIN is registered.', false),
  ('GST_RATE_BPS', '1800'::jsonb, 'GST rate in basis points (1800 = 18%).', false),
  ('GST_PRICES_INCLUSIVE', 'true'::jsonb, 'Whether INR launch prices are GST-inclusive when GST is active.', false)
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- 3. REGIONAL PRICING CATALOGUE & PRICE HISTORY COMPLIANCE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.membership_plans (
  code TEXT PRIMARY KEY, -- 'pro_monthly', 'pro_quarterly', 'pro_annual'
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  billing_interval TEXT NOT NULL CHECK (billing_interval IN ('month', 'quarter', 'year')),
  duration_months INTEGER NOT NULL CHECK (duration_months > 0),
  display_order INTEGER NOT NULL DEFAULT 1,
  is_highlighted BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.membership_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code TEXT NOT NULL REFERENCES public.membership_plans(code) ON DELETE CASCADE,
  region_code TEXT NOT NULL CHECK (region_code IN ('IN', 'INTL')),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  reference_amount_minor INTEGER NOT NULL CHECK (reference_amount_minor > 0),
  offer_amount_minor INTEGER NOT NULL CHECK (offer_amount_minor > 0 AND offer_amount_minor <= reference_amount_minor),
  pricing_mode TEXT NOT NULL DEFAULT 'introductory_launch' CHECK (pricing_mode IN ('standard', 'introductory_launch', 'promotional')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (plan_code, region_code, currency)
);

CREATE TABLE IF NOT EXISTS public.membership_price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code TEXT NOT NULL REFERENCES public.membership_plans(code) ON DELETE CASCADE,
  region_code TEXT NOT NULL CHECK (region_code IN ('IN', 'INTL')),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  actual_charged_amount_minor INTEGER NOT NULL CHECK (actual_charged_amount_minor > 0),
  reference_amount_minor INTEGER NOT NULL CHECK (reference_amount_minor > 0),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  change_reason TEXT NOT NULL DEFAULT 'Initial seed',
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_membership_price_history_lookup
  ON public.membership_price_history (plan_code, region_code, currency, recorded_at DESC);

CREATE TABLE IF NOT EXISTS public.membership_promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  campaign_type TEXT NOT NULL DEFAULT 'festival' CHECK (campaign_type IN ('launch', 'festival', 'seasonal', 'exam_drive', 'custom')),
  region_code TEXT NOT NULL DEFAULT 'ALL' CHECK (region_code IN ('ALL', 'IN', 'INTL')),
  plan_codes TEXT[] NOT NULL DEFAULT ARRAY['pro_monthly', 'pro_quarterly', 'pro_annual'],
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_minor', 'override_minor')),
  discount_value INTEGER NOT NULL CHECK (discount_value >= 0),
  banner_label TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'expired', 'archived')),
  priority INTEGER NOT NULL DEFAULT 10,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

-- Seed Plans & Launch Regional Prices (paise for INR, cents for USD)
INSERT INTO public.membership_plans (code, name, description, billing_interval, duration_months, display_order, is_highlighted, is_active)
VALUES
  ('pro_monthly', 'ZUSTUDY Pro Monthly', 'Flexible 1-month prepaid access to all Pro study depth features.', 'month', 1, 1, false, true),
  ('pro_quarterly', 'ZUSTUDY Pro Quarterly', '3-month prepaid preparation cycle for exam sprints and mock seasons.', 'quarter', 3, 2, false, true),
  ('pro_annual', 'ZUSTUDY Pro Annual', 'Full 12-month prepaid study mastery with best value per month.', 'year', 12, 3, true, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.membership_prices (plan_code, region_code, currency, reference_amount_minor, offer_amount_minor, pricing_mode)
VALUES
  ('pro_monthly',   'IN',   'INR', 19900,  9900,  'introductory_launch'),
  ('pro_quarterly', 'IN',   'INR', 49900,  24900, 'introductory_launch'),
  ('pro_annual',    'IN',   'INR', 124900, 49900, 'introductory_launch'),
  ('pro_monthly',   'INTL', 'USD', 799,    399,   'introductory_launch'),
  ('pro_quarterly', 'INTL', 'USD', 1999,   999,   'introductory_launch'),
  ('pro_annual',    'INTL', 'USD', 4999,   1999,  'introductory_launch')
ON CONFLICT (plan_code, region_code, currency) DO NOTHING;

INSERT INTO public.membership_price_history (plan_code, region_code, currency, actual_charged_amount_minor, reference_amount_minor, change_reason)
SELECT plan_code, region_code, currency, offer_amount_minor, reference_amount_minor, 'Initial launch pricing baseline'
FROM public.membership_prices mp
WHERE NOT EXISTS (
  SELECT 1 FROM public.membership_price_history mph
  WHERE mph.plan_code = mp.plan_code AND mph.region_code = mp.region_code AND mph.currency = mp.currency
);

-- ============================================================================
-- 4. COUPON CAMPAIGNS, CODES, HOLDS & REDEMPTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.coupon_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  code_mode TEXT NOT NULL DEFAULT 'shared' CHECK (code_mode IN ('shared', 'bulk_unique')),
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed_minor')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  max_discount_minor INTEGER CHECK (max_discount_minor IS NULL OR max_discount_minor > 0),
  min_purchase_minor INTEGER NOT NULL DEFAULT 0 CHECK (min_purchase_minor >= 0),
  region_scope TEXT NOT NULL DEFAULT 'ALL' CHECK (region_scope IN ('ALL', 'IN', 'INTL')),
  currency_scope TEXT CHECK (currency_scope IS NULL OR currency_scope IN ('INR', 'USD')),
  applicable_plan_codes TEXT[] NOT NULL DEFAULT ARRAY['pro_monthly', 'pro_quarterly', 'pro_annual'],
  audience_rule TEXT NOT NULL DEFAULT 'all' CHECK (audience_rule IN ('all', 'new_users_only', 'returning_users_only', 'specific_users')),
  allowed_user_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  max_total_redemptions INTEGER CHECK (max_total_redemptions IS NULL OR max_total_redemptions > 0),
  max_redemptions_per_user INTEGER NOT NULL DEFAULT 1 CHECK (max_redemptions_per_user > 0),
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'expired', 'archived')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (expires_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.coupon_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.coupon_campaigns(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE, -- Always UPPERCASE trimmed
  max_redemptions INTEGER CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  redeemed_count INTEGER NOT NULL DEFAULT 0 CHECK (redeemed_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  assigned_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coupon_codes_upper ON public.coupon_codes (UPPER(code));

-- ============================================================================
-- 5. PURCHASE ORDERS, PAYMENTS, WEBHOOK EVENTS & MEMBERSHIP PERIODS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.membership_purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL REFERENCES public.membership_plans(code),
  billing_country TEXT NOT NULL DEFAULT 'IN',
  detected_country TEXT,
  region_code TEXT NOT NULL CHECK (region_code IN ('IN', 'INTL')),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  list_amount_minor INTEGER NOT NULL CHECK (list_amount_minor >= 0),
  base_offer_amount_minor INTEGER NOT NULL CHECK (base_offer_amount_minor >= 0),
  promotion_id UUID REFERENCES public.membership_promotions(id) ON DELETE SET NULL,
  promotion_discount_minor INTEGER NOT NULL DEFAULT 0 CHECK (promotion_discount_minor >= 0),
  coupon_code_id UUID REFERENCES public.coupon_codes(id) ON DELETE SET NULL,
  coupon_code_snapshot TEXT,
  coupon_discount_minor INTEGER NOT NULL DEFAULT 0 CHECK (coupon_discount_minor >= 0),
  tax_amount_minor INTEGER NOT NULL DEFAULT 0 CHECK (tax_amount_minor >= 0),
  tax_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (tax_rate_bps >= 0),
  final_amount_minor INTEGER NOT NULL CHECK (final_amount_minor >= 0),
  gateway TEXT NOT NULL DEFAULT 'razorpay' CHECK (gateway IN ('razorpay', 'free_coupon', 'admin_grant', 'coin_redemption')),
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'pending_payment', 'paid', 'failed', 'expired', 'refunded', 'cancelled')),
  idempotency_key TEXT NOT NULL UNIQUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_purchase_orders_user ON public.membership_purchase_orders (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.coupon_reservation_holds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_code_id UUID NOT NULL REFERENCES public.coupon_codes(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.coupon_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.membership_purchase_orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'converted', 'released', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (order_id, coupon_code_id)
);

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_code_id UUID NOT NULL REFERENCES public.coupon_codes(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.coupon_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.membership_purchase_orders(id) ON DELETE CASCADE,
  discount_amount_minor INTEGER NOT NULL CHECK (discount_amount_minor >= 0),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_user ON public.coupon_redemptions (campaign_id, user_id);

CREATE TABLE IF NOT EXISTS public.membership_payment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.membership_purchase_orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature_verified BOOLEAN NOT NULL DEFAULT false,
  payment_method TEXT,
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
  currency TEXT NOT NULL CHECK (currency IN ('INR', 'USD')),
  status TEXT NOT NULL CHECK (status IN ('authorized', 'captured', 'failed', 'refunded', 'disputed')),
  failure_code TEXT,
  failure_reason TEXT,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  signature_valid BOOLEAN NOT NULL DEFAULT false,
  processed BOOLEAN NOT NULL DEFAULT false,
  processing_error TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.membership_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code TEXT REFERENCES public.membership_plans(code) ON DELETE SET NULL,
  source TEXT NOT NULL CHECK (source IN ('payment', 'manual_grant', 'promo_grant', 'coin_redemption', 'reversal')),
  order_id UUID REFERENCES public.membership_purchase_orders(id) ON DELETE SET NULL,
  duration_months INTEGER NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'extended', 'expired', 'revoked', 'refunded')),
  reason TEXT,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_membership_periods_user ON public.membership_periods (user_id, created_at DESC);

-- ============================================================================
-- 6. Z-COINS WALLET, IMMUTABLE LEDGER & REWARD CONFIGURATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.coin_wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  lifetime_earned INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_earned >= 0),
  lifetime_spent INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_spent >= 0),
  first_league_bonus_claimed BOOLEAN NOT NULL DEFAULT false,
  signup_bonus_claimed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coin_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (
    transaction_type IN (
      'signup_bonus',
      'referral_reward',
      'first_league_participation',
      'league_submission_reward',
      'league_rank_reward',
      'cosmetic_redemption',
      'pro_subscription_redemption',
      'admin_adjustment',
      'reversal'
    )
  ),
  amount INTEGER NOT NULL CHECK (amount <> 0),
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  reference_type TEXT NOT NULL DEFAULT 'system',
  reference_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coin_ledger_user ON public.coin_ledger (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.coin_reward_configurations (
  reward_key TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('onboarding', 'referral', 'weekly_league', 'biweekly_league', 'general')),
  label TEXT NOT NULL,
  coin_amount INTEGER NOT NULL CHECK (coin_amount >= 0),
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.coin_reward_configurations (reward_key, category, label, coin_amount, is_enabled)
VALUES
  ('signup_bonus', 'onboarding', 'New Account Signup Bonus', 200, true),
  ('referral_inviter_reward', 'referral', 'Qualified Referral Reward (Inviter)', 300, true),
  ('first_league_participation', 'general', 'First Ever League Participation Bonus (One-Time)', 50, true),
  ('weekly_league_submission', 'weekly_league', 'Weekly League Valid Submission', 10, true),
  ('weekly_league_rank_1', 'weekly_league', 'Weekly League 1st Place', 700, true),
  ('weekly_league_rank_2', 'weekly_league', 'Weekly League 2nd Place', 300, true),
  ('weekly_league_rank_3_to_10', 'weekly_league', 'Weekly League 3rd to 10th Place', 100, true),
  ('biweekly_league_submission', 'biweekly_league', 'Biweekly League Valid Submission', 10, true),
  ('biweekly_league_rank_1', 'biweekly_league', 'Biweekly League 1st Place', 700, true),
  ('biweekly_league_rank_2', 'biweekly_league', 'Biweekly League 2nd Place', 300, true),
  ('biweekly_league_rank_3_to_10', 'biweekly_league', 'Biweekly League 3rd to 10th Place', 100, true)
ON CONFLICT (reward_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.league_season_reward_snapshots (
  season_id TEXT PRIMARY KEY,
  league_type TEXT NOT NULL CHECK (league_type IN ('weekly', 'biweekly')),
  submission_coins INTEGER NOT NULL DEFAULT 10,
  first_participation_coins INTEGER NOT NULL DEFAULT 50,
  rank_1_coins INTEGER NOT NULL DEFAULT 700,
  rank_2_coins INTEGER NOT NULL DEFAULT 300,
  rank_3_to_10_coins INTEGER NOT NULL DEFAULT 100,
  finalized_at TIMESTAMPTZ,
  frozen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. REFERRAL SYSTEM
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_referral_codes (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.referral_attributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'qualified', 'rewarded', 'rejected', 'under_review')),
  email_verified BOOLEAN NOT NULL DEFAULT false,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  study_activity_completed BOOLEAN NOT NULL DEFAULT false,
  rejection_reason TEXT,
  qualified_at TIMESTAMPTZ,
  rewarded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (inviter_user_id <> invitee_user_id)
);

CREATE TABLE IF NOT EXISTS public.referral_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attribution_id UUID NOT NULL UNIQUE REFERENCES public.referral_attributions(id) ON DELETE CASCADE,
  inviter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coin_amount INTEGER NOT NULL CHECK (coin_amount > 0),
  ledger_entry_id UUID REFERENCES public.coin_ledger(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 8. Z-COINS REWARDS SHOP & PERMANENT INVENTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.zcoin_reward_catalog (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (
    category IN (
      'pro_membership',
      'profile_theme',
      'avatar_frame',
      'avatar_aura',
      'decoration_effect',
      'outfit_accessory'
    )
  ),
  name TEXT NOT NULL,
  name_hi TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_hi TEXT NOT NULL DEFAULT '',
  coin_price INTEGER NOT NULL CHECK (coin_price > 0),
  rarity TEXT NOT NULL DEFAULT 'silver' CHECK (rarity IN ('bronze', 'silver', 'gold', 'diamond')),
  asset_key TEXT NOT NULL,
  linked_reward_id TEXT,
  linked_plan_code TEXT REFERENCES public.membership_plans(code) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  requires_feature_flag TEXT,
  display_order INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.zcoin_reward_catalog (
  id, category, name, name_hi, description, description_hi,
  coin_price, rarity, asset_key, linked_reward_id, linked_plan_code, requires_feature_flag, display_order
)
VALUES
  -- Pro Membership redemptions (gated by ENABLE_SUBSCRIPTION_COIN_REDEMPTION)
  ('shop_pro_1m', 'pro_membership', '1 Month ZUSTUDY Pro', '1 माह ZUSTUDY प्रो', 'Redeem 1 calendar month of ZUSTUDY Pro using earned Z-Coins.', 'अर्जित Z-Coins से 1 माह की ZUSTUDY प्रो सदस्यता प्राप्त करें।', 2000, 'gold', 'pro_monthly', NULL, 'pro_monthly', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 1),
  ('shop_pro_3m', 'pro_membership', '3 Months ZUSTUDY Pro', '3 माह ZUSTUDY प्रो', 'Redeem 3 calendar months of ZUSTUDY Pro using earned Z-Coins.', 'अर्जित Z-Coins से 3 माह की ZUSTUDY प्रो सदस्यता प्राप्त करें।', 5000, 'gold', 'pro_quarterly', NULL, 'pro_quarterly', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 2),
  ('shop_pro_12m', 'pro_membership', '12 Months ZUSTUDY Pro', '12 माह ZUSTUDY प्रो', 'Redeem a full year of ZUSTUDY Pro using earned Z-Coins.', 'अर्जित Z-Coins से पूरे 12 माह की ZUSTUDY प्रो सदस्यता प्राप्त करें।', 15000, 'diamond', 'pro_annual', NULL, 'pro_annual', 'ENABLE_SUBSCRIPTION_COIN_REDEMPTION', 3),
  -- Profile Themes
  ('shop_theme_community', 'profile_theme', 'Community Profile Theme', 'कम्युनिटी प्रोफ़ाइल थीम', 'Warm editorial community card palette with deep terracotta accents and crisp scholarly gridlines.', 'गर्म कम्युनिटी पैलेट और स्पष्ट शैक्षणिक ग्रिडलाइन वाली विशेष प्रोफ़ाइल थीम।', 500, 'silver', 'theme_community_scholar', 'reward_theme_community_scholar', NULL, NULL, 10),
  ('shop_theme_celestial', 'profile_theme', 'Celestial Midnight Theme', 'सेलेस्टियल मिडनाइट थीम', 'Deep indigo nebula backdrop with golden starlight constellations for your profile banner.', 'गहरे इंडिगो और सुनहरे तारों वाला प्रोफ़ाइल बैनर थीम।', 750, 'diamond', 'theme_pro_celestial', 'reward_theme_pro_celestial', NULL, NULL, 11),
  -- Avatar Frames
  ('shop_frame_cosmic', 'avatar_frame', 'Cosmic Frame', 'कॉस्मिक फ्रेम', 'Permanent starlit violet ring with orbiting constellation nodes around your avatar.', 'आपके अवतार के चारों ओर स्थायी कॉस्मिक तारों वाला फ्रेम।', 400, 'silver', 'frame_cosmic_nebula', 'reward_frame_cosmic_nebula', NULL, NULL, 20),
  ('shop_frame_diamond', 'avatar_frame', 'Diamond Frame', 'डायमंड फ्रेम', 'Permanent crystalline cyan prism ring crafted for high-discipline scholars.', 'अनुशासित विद्यार्थियों के लिए स्थायी डायमंड प्रिज्म फ्रेम।', 1000, 'diamond', 'frame_diamond_prism', 'reward_frame_diamond_prism', NULL, NULL, 21),
  ('shop_frame_golden_elite', 'avatar_frame', 'Golden Elite Frame', 'गोल्डन एलीट फ्रेम', 'Permanent brushed gold laurel frame that stays yours forever.', 'स्थायी ब्रश्ड गोल्ड एलीट अवतार फ्रेम।', 1200, 'gold', 'frame_golden_elite', 'reward_frame_golden_elite', NULL, NULL, 22),
  -- Avatar Auras
  ('shop_aura_scholar', 'avatar_aura', 'Avatar Aura', 'अवतार ऑरा', 'Soft radiant halo surrounding your avatar across Profile, Study Rooms, and Leagues.', 'प्रोफ़ाइल, स्टडी रूम और लीग में दिखने वाला सौम्य अवतार ऑरा।', 600, 'gold', 'starlight_particles', 'reward_acc_starlight_particles', NULL, NULL, 30),
  ('shop_aura_cosmic', 'avatar_aura', 'Cosmic Aura', 'कॉस्मिक ऑरा', 'Luminous celestial aura ring permanently unlocked for your student identity.', 'आपकी प्रोफ़ाइल के लिए स्थायी कॉस्मिक ऑरा।', 900, 'diamond', 'cosmic_aura', 'reward_acc_cosmic_aura', NULL, NULL, 31),
  -- Decorations & Effects
  ('shop_effect_particles', 'decoration_effect', 'Premium Particle Effect', 'प्रीमियम पार्टिकल इफेक्ट', 'Subtle orbiting starlight sparkles for your avatar showcase.', 'आपके अवतार शोकेस के लिए स्थायी पार्टिकल इफेक्ट।', 750, 'gold', 'effect_starlight_spark', NULL, NULL, NULL, 40),
  ('shop_decor_crest', 'decoration_effect', 'Exclusive Profile Decoration', 'विशेष प्रोफ़ाइल डेकोरेशन', 'Geometric laurel ribbon decoration accent for your public scholar card.', 'आपके पब्लिक स्कॉलर कार्ड के लिए विशेष लॉरेल डेकोरेशन।', 500, 'silver', 'decor_laurel_ribbon', NULL, NULL, NULL, 41),
  -- Outfits & Accessories
  ('shop_outfit_commander', 'outfit_accessory', 'Scholar Commander Coat', 'स्कॉलर कमांडर कोट', 'Tailored academic blazer permanently unlocked in your Avatar Studio.', 'अवतार स्टूडियो के लिए स्थायी अकादमिक कमांडर कोट।', 650, 'gold', 'pro_commander_coat', NULL, NULL, NULL, 50),
  ('shop_acc_royal_brooch', 'outfit_accessory', 'Royal Scholar Insignia', 'रॉयल स्कॉलर प्रतीक', 'Permanent gold emblem brooch for your avatar lapel.', 'आपके अवतार के लिए स्थायी रॉयल स्कॉलर प्रतीक।', 550, 'gold', 'royal_scholar_brooch', 'reward_acc_royal_scholar_brooch', NULL, NULL, 51)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.user_reward_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_item_id TEXT NOT NULL REFERENCES public.zcoin_reward_catalog(id) ON DELETE CASCADE,
  asset_key TEXT NOT NULL,
  linked_reward_id TEXT,
  ownership_type TEXT NOT NULL DEFAULT 'permanent_coin_purchase' CHECK (ownership_type IN ('permanent_coin_purchase', 'admin_grant')),
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, reward_item_id)
);

CREATE TABLE IF NOT EXISTS public.reward_redemption_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_item_id TEXT NOT NULL REFERENCES public.zcoin_reward_catalog(id),
  coins_spent INTEGER NOT NULL CHECK (coins_spent > 0),
  ledger_entry_id UUID REFERENCES public.coin_ledger(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'reversed', 'blocked')),
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (STRICT DENY BY DEFAULT FOR CLIENT WRITES)
-- ============================================================================
ALTER TABLE public.commerce_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_reservation_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_reward_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_season_reward_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_attributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zcoin_reward_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reward_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_redemption_transactions ENABLE ROW LEVEL SECURITY;

-- Public catalogue reads (safe non-secret configuration)
CREATE POLICY "Public read active membership plans" ON public.membership_plans FOR SELECT USING (is_active = true);
CREATE POLICY "Public read active membership prices" ON public.membership_prices FOR SELECT USING (is_active = true);
CREATE POLICY "Public read price history" ON public.membership_price_history FOR SELECT USING (true);
CREATE POLICY "Public read active promotions" ON public.membership_promotions FOR SELECT USING (status IN ('active', 'scheduled'));
CREATE POLICY "Public read commerce settings" ON public.commerce_settings FOR SELECT USING (true);
CREATE POLICY "Public read coin reward configs" ON public.coin_reward_configurations FOR SELECT USING (true);
CREATE POLICY "Public read league reward snapshots" ON public.league_season_reward_snapshots FOR SELECT USING (true);
CREATE POLICY "Public read active zcoin reward catalog" ON public.zcoin_reward_catalog FOR SELECT USING (is_active = true);

-- Student self-read policies (no student INSERT/UPDATE/DELETE directly)
CREATE POLICY "Users read own purchase orders" ON public.membership_purchase_orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own payment records" ON public.membership_payment_records FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own membership periods" ON public.membership_periods FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own coupon redemptions" ON public.coupon_redemptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own coin wallet" ON public.coin_wallets FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own coin ledger" ON public.coin_ledger FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own referral code" ON public.user_referral_codes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own referral attributions" ON public.referral_attributions FOR SELECT TO authenticated USING (auth.uid() = inviter_user_id OR auth.uid() = invitee_user_id);
CREATE POLICY "Users read own referral rewards" ON public.referral_rewards FOR SELECT TO authenticated USING (auth.uid() = inviter_user_id);
CREATE POLICY "Users read own reward inventory" ON public.user_reward_inventory FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own reward redemptions" ON public.reward_redemption_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ============================================================================
-- 10. TRANSACTIONAL SECURITY DEFINER RPC FUNCTIONS
-- ============================================================================

-- Helper: Calendar months arithmetic preserving month-end & leap years in UTC
CREATE OR REPLACE FUNCTION public.add_calendar_months(base_ts TIMESTAMPTZ, months_to_add INTEGER)
RETURNS TIMESTAMPTZ
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT base_ts + make_interval(months => months_to_add);
$$;

-- Helper: Activate or extend Pro membership cleanly on public.user_membership_entitlements
CREATE OR REPLACE FUNCTION public.activate_pro_membership_period(
  p_user_id UUID,
  p_plan_code TEXT,
  p_duration_months INTEGER,
  p_source TEXT,
  p_order_id UUID DEFAULT NULL,
  p_granted_by UUID DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.user_membership_entitlements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.user_membership_entitlements%ROWTYPE;
  v_now TIMESTAMPTZ := now();
  v_base_start TIMESTAMPTZ;
  v_new_expires TIMESTAMPTZ;
  v_period_id UUID;
  v_result public.user_membership_entitlements%ROWTYPE;
BEGIN
  IF p_duration_months <= 0 THEN
    RAISE EXCEPTION 'Duration months must be positive';
  END IF;

  SELECT * INTO v_existing
  FROM public.user_membership_entitlements
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF FOUND AND v_existing.tier = 'pro' AND v_existing.status = 'active'
     AND v_existing.expires_at IS NOT NULL AND v_existing.expires_at > v_now THEN
    v_base_start := v_existing.expires_at;
  ELSE
    v_base_start := v_now;
  END IF;

  v_new_expires := public.add_calendar_months(v_base_start, p_duration_months);

  INSERT INTO public.membership_periods (
    user_id, plan_code, source, order_id, duration_months,
    starts_at, ends_at, status, reason, granted_by
  )
  VALUES (
    p_user_id, p_plan_code, p_source, p_order_id, p_duration_months,
    v_base_start, v_new_expires, 'active', p_reason, p_granted_by
  )
  RETURNING id INTO v_period_id;

  INSERT INTO public.user_membership_entitlements (
    user_id, tier, status, source, started_at, expires_at,
    cancelled_at, granted_by, notes, plan_code, active_period_id, updated_at
  )
  VALUES (
    p_user_id, 'pro', 'active', p_source, v_now, v_new_expires,
    NULL, p_granted_by, p_reason, p_plan_code, v_period_id, v_now
  )
  ON CONFLICT (user_id) DO UPDATE SET
    tier = 'pro',
    status = 'active',
    source = EXCLUDED.source,
    started_at = CASE
      WHEN public.user_membership_entitlements.tier = 'pro'
       AND public.user_membership_entitlements.status = 'active'
       AND public.user_membership_entitlements.expires_at > v_now
      THEN public.user_membership_entitlements.started_at
      ELSE v_now
    END,
    expires_at = v_new_expires,
    cancelled_at = NULL,
    granted_by = COALESCE(EXCLUDED.granted_by, public.user_membership_entitlements.granted_by),
    notes = COALESCE(EXCLUDED.notes, public.user_membership_entitlements.notes),
    plan_code = COALESCE(EXCLUDED.plan_code, public.user_membership_entitlements.plan_code),
    active_period_id = v_period_id,
    updated_at = v_now
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

-- Atomic Z-Coin credit or debit with strict idempotency & non-negative balance lock
CREATE OR REPLACE FUNCTION public.apply_zcoin_ledger_entry_atomic(
  p_user_id UUID,
  p_transaction_type TEXT,
  p_amount INTEGER,
  p_reference_type TEXT,
  p_reference_id TEXT,
  p_idempotency_key TEXT,
  p_description TEXT DEFAULT '',
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_created_by UUID DEFAULT NULL
)
RETURNS public.coin_ledger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.coin_ledger%ROWTYPE;
  v_wallet public.coin_wallets%ROWTYPE;
  v_new_balance INTEGER;
  v_inserted public.coin_ledger%ROWTYPE;
BEGIN
  IF p_amount = 0 THEN
    RAISE EXCEPTION 'Ledger amount must be non-zero';
  END IF;

  -- Idempotency check
  SELECT * INTO v_existing
  FROM public.coin_ledger
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  INSERT INTO public.coin_wallets (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_wallet
  FROM public.coin_wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_new_balance := v_wallet.balance + p_amount;
  IF v_new_balance < 0 THEN
    RAISE EXCEPTION 'Insufficient Z-Coins balance (available: %, requested debit: %)', v_wallet.balance, ABS(p_amount);
  END IF;

  UPDATE public.coin_wallets
  SET
    balance = v_new_balance,
    lifetime_earned = CASE WHEN p_amount > 0 THEN lifetime_earned + p_amount ELSE lifetime_earned END,
    lifetime_spent = CASE WHEN p_amount < 0 THEN lifetime_spent + ABS(p_amount) ELSE lifetime_spent END,
    signup_bonus_claimed = CASE WHEN p_transaction_type = 'signup_bonus' THEN true ELSE signup_bonus_claimed END,
    first_league_bonus_claimed = CASE WHEN p_transaction_type = 'first_league_participation' THEN true ELSE first_league_bonus_claimed END,
    updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.coin_ledger (
    user_id, transaction_type, amount, balance_after,
    reference_type, reference_id, idempotency_key,
    description, metadata, created_by
  )
  VALUES (
    p_user_id, p_transaction_type, p_amount, v_new_balance,
    p_reference_type, p_reference_id, p_idempotency_key,
    p_description, COALESCE(p_metadata, '{}'::jsonb), p_created_by
  )
  RETURNING * INTO v_inserted;

  RETURN v_inserted;
END;
$$;

-- Atomic Cosmetic Redemption (prevents double-spend & duplicate ownership)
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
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
      RAISE EXCEPTION 'Subscription redemption with Z-Coins is currently disabled pending regulatory clearance.';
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
      jsonb_build_object('plan_code', v_plan.code),
      v_user_id
    );

    PERFORM public.activate_pro_membership_period(
      v_user_id,
      v_plan.code,
      v_plan.duration_months,
      'coin_redemption',
      NULL,
      NULL,
      'Redeemed via Z-Coins Rewards Shop'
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
      'Purchased cosmetic: ' || v_item.name,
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
    'reward_item_id', v_item.id,
    'coins_spent', v_item.coin_price,
    'balance_after', v_ledger.balance_after
  );
END;
$$;

-- Restrict sensitive server-only functions from direct client RPC invocation
REVOKE ALL ON FUNCTION public.activate_pro_membership_period(UUID, TEXT, INTEGER, TEXT, UUID, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_zcoin_ledger_entry_atomic(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_zcoin_reward_atomic(TEXT, TEXT) TO authenticated;
