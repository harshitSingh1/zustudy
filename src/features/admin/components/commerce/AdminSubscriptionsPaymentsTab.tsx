import React, { useState } from 'react';
import { Crown, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import type { AdminActorMeta } from '@/services/commerce/commerceRepository';
import { formatMinorCurrency } from '@/services/commerce/pricingEngine';
import { useCommerceStore } from '@/store/useCommerceStore';

export const AdminSubscriptionsPaymentsTab: React.FC<{
  mode: 'subscriptions' | 'payments';
  admin: AdminActorMeta;
}> = ({ mode, admin }) => {
  const orders = useCommerceStore((s) => s.orders);
  const payments = useCommerceStore((s) => s.payments);
  const webhookEvents = useCommerceStore((s) => s.webhookEvents);
  const membershipPeriods = useCommerceStore((s) => s.membershipPeriods);
  const activeUserId = useCommerceStore((s) => s.activeUserId);
  const adminAdjustMembership = useCommerceStore((s) => s.adminAdjustMembership);

  const [targetUserId, setTargetUserId] = useState(activeUserId);
  const [action, setAction] = useState<'grant_pro' | 'extend_pro' | 'revoke_to_free'>(
    'grant_pro',
  );
  const [durationMonths, setDurationMonths] = useState('1');
  const [reason, setReason] = useState('');

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId.trim() || !reason.trim()) {
      notify.error('Target user ID and mandatory audit reason are required.');
      return;
    }
    try {
      await adminAdjustMembership({
        targetUserId: targetUserId.trim(),
        action,
        durationMonths: Number(durationMonths) || 1,
        reason: reason.trim(),
        admin,
      });
      setReason('');
      notify.success('Student membership entitlement updated and audit-logged.');
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to adjust membership.',
      );
    }
  };

  if (mode === 'subscriptions') {
    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
              Manual Membership Grant, Extension & Revocation
            </h2>
          </div>

          <form
            onSubmit={(e) => void handleAdjust(e)}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end"
          >
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Student User ID
              </label>
              <Input
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Action
              </label>
              <select
                value={action}
                onChange={(e) =>
                  setAction(
                    e.target.value as 'grant_pro' | 'extend_pro' | 'revoke_to_free',
                  )
                }
                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
              >
                <option value="grant_pro">Grant Pro</option>
                <option value="extend_pro">Extend Pro</option>
                <option value="revoke_to_free">Revoke to Free</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Duration (Months)
              </label>
              <Input
                type="number"
                min={1}
                max={36}
                disabled={action === 'revoke_to_free'}
                value={durationMonths}
                onChange={(e) => setDurationMonths(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Mandatory Audit Reason
              </label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Support ticket / scholarship"
                className="text-xs"
              />
            </div>
            <Button type="submit" size="sm">
              Apply Change
            </Button>
          </form>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
            Membership Periods History ({membershipPeriods.length})
          </h2>
          {membershipPeriods.length === 0 ? (
            <p className="text-xs text-foreground-muted">
              No Pro membership periods recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                    <th className="px-3.5 py-2">User</th>
                    <th className="px-3.5 py-2">Source</th>
                    <th className="px-3.5 py-2">Duration</th>
                    <th className="px-3.5 py-2">Window</th>
                    <th className="px-3.5 py-2">Reason</th>
                    <th className="px-3.5 py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {membershipPeriods.map((per) => (
                    <tr key={per.id}>
                      <td className="px-3.5 py-2 font-mono text-[11px]">
                        {per.userId}
                      </td>
                      <td className="px-3.5 py-2 font-semibold">{per.source}</td>
                      <td className="px-3.5 py-2 font-mono">
                        {per.durationMonths} mo
                      </td>
                      <td className="px-3.5 py-2 font-mono text-[11px] tabular-nums">
                        {new Date(per.startsAt).toLocaleDateString()} to{' '}
                        {new Date(per.endsAt).toLocaleDateString()}
                      </td>
                      <td className="px-3.5 py-2 text-foreground-soft">
                        {per.reason || 'None'}
                      </td>
                      <td className="px-3.5 py-2 text-right font-bold uppercase">
                        {per.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
            Purchase Orders ({orders.length})
          </h2>
        </div>
        {orders.length === 0 ? (
          <p className="text-xs text-foreground-muted">No purchase orders recorded yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                  <th className="px-3.5 py-2">Order ID</th>
                  <th className="px-3.5 py-2">User</th>
                  <th className="px-3.5 py-2">Plan / Region</th>
                  <th className="px-3.5 py-2">Amount</th>
                  <th className="px-3.5 py-2">Gateway Ref</th>
                  <th className="px-3.5 py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="px-3.5 py-2 font-mono text-[11px]">{ord.id}</td>
                    <td className="px-3.5 py-2 font-mono text-[11px]">{ord.userId}</td>
                    <td className="px-3.5 py-2">
                      {ord.planCode} ({ord.regionCode})
                    </td>
                    <td className="px-3.5 py-2 font-mono font-bold tabular-nums">
                      {formatMinorCurrency(ord.finalAmountMinor, ord.currency)}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-[11px] text-foreground-muted">
                      {ord.razorpayPaymentId || ord.razorpayOrderId || ord.gateway}
                    </td>
                    <td className="px-3.5 py-2 text-right font-bold uppercase">
                      {ord.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
          Verified Payments ({payments.length}) & Webhook Events ({webhookEvents.length})
        </h2>
        {payments.length === 0 && webhookEvents.length === 0 ? (
          <p className="text-xs text-foreground-muted">
            No Razorpay payments or webhook events logged yet.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {payments.map((pay) => (
              <div
                key={pay.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
              >
                <span className="font-mono font-bold">
                  {pay.razorpayPaymentId || pay.id}
                </span>
                <span className="font-mono tabular-nums">
                  {formatMinorCurrency(pay.amountMinor, pay.currency)} ({pay.status})
                </span>
                <span className="text-foreground-muted">
                  HMAC Verified: {pay.razorpaySignatureVerified ? 'Yes' : 'No'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
