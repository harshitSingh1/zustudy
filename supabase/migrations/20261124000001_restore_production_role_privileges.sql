-- ZUSTUDY production permissions recovery
-- Preserve existing RLS policies and student data.

BEGIN;

-- Authenticated student access, restricted by existing RLS.

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE
  public.daily_subject_stories,
  public.daily_subject_targets,
  public.study_activity_records,
  public.user_tour_progress
TO authenticated;

GRANT SELECT
ON TABLE public.user_membership_entitlements
TO authenticated;

GRANT SELECT
ON TABLE
  public.league_matches,
  public.league_seasons,
  public.virtual_opponents
TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE
  public.league_profiles,
  public.league_participations
TO authenticated;

-- Trusted backend commerce access.
-- Never expose service_role credentials to the frontend.

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE
  public.commerce_settings,
  public.membership_plans,
  public.membership_prices,
  public.membership_price_history,
  public.membership_promotions,
  public.coupon_campaigns,
  public.coupon_codes,
  public.coupon_redemptions,
  public.coupon_reservation_holds,
  public.membership_purchase_orders
TO service_role;

COMMIT;
