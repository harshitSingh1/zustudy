-- Restore narrowly scoped membership access after production privilege recovery.
BEGIN;

-- Students may read their own orders and periods through existing RLS.
-- No financial write privileges are granted to browser roles.
ALTER TABLE public.membership_purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_membership_entitlements ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.membership_purchase_orders,
  public.membership_periods, public.user_membership_entitlements TO authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.membership_purchase_orders,
  public.membership_periods, public.user_membership_entitlements FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON TABLE public.membership_purchase_orders,
  public.membership_periods, public.user_membership_entitlements FROM PUBLIC, anon;

-- Trusted Edge Functions need entitlement reads and webhook ledger writes.
GRANT SELECT ON TABLE public.user_membership_entitlements,
  public.membership_periods TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.membership_purchase_orders,
  public.membership_payment_records, public.payment_webhook_events TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
