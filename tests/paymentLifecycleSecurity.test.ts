import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const read = (p: string) => readFileSync(p, 'utf8');
const sql = read('supabase/migrations/20261129000001_atomic_razorpay_capture.sql');
const webhook = read('supabase/functions/razorpay-webhook/index.ts');
const verify = read('supabase/functions/verify-razorpay-payment/index.ts');
describe('Payment lifecycle source contracts', () => {
  it('routes both capture paths through one atomic database RPC', () => {
    for (const source of [webhook, verify]) {
      expect(source).toContain("rpc('finalize_razorpay_capture'");
      expect(source).not.toContain(".from('membership_payment_records').upsert");
    }
    expect(sql).toContain("IF v_order.status IN ('refunded', 'cancelled') THEN");
    expect(sql).toContain('FOR UPDATE');
    expect(sql).toContain('ON CONFLICT (razorpay_payment_id) DO NOTHING');
    expect(sql).toContain('public.convert_coupon_hold_to_redemption(v_order.id)');
    expect(sql).toContain('public.activate_pro_membership_period(v_order.user_id');
  });
  it('serializes membership changes and preserves renewal state', () => {
    expect(sql).toContain('v_has_entitlement := FOUND');
    expect(sql).toContain('IF v_has_entitlement');
    expect(sql.match(/pg_advisory_xact_lock/g)).toHaveLength(2);
    expect(sql).toContain("v_order.status <> 'paid'");
  });
  it('restricts capture RPC and does not downgrade terminal orders', () => {
    expect(sql).toContain('FROM PUBLIC, anon, authenticated');
    expect(webhook).toContain(".in('status', ['pending_payment', 'failed'])");
    expect(verify).toContain('Do not pay again');
    expect(webhook).toContain("paymentEntity.status !== 'captured'");
  });
});
