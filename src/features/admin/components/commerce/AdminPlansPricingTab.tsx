import React, { useState } from 'react';
import { Calendar, Save, Sparkles, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import type { AdminActorMeta } from '@/services/commerce/commerceRepository';
import type {
  CommerceRegionCode,
  MembershipPriceRecord,
  PlanCode,
  PromotionCampaignType,
} from '@/services/commerce/commerceTypes';
import { formatMinorCurrency } from '@/services/commerce/pricingEngine';
import { useCommerceStore } from '@/store/useCommerceStore';

export const AdminPlansPricingTab: React.FC<{ admin: AdminActorMeta }> = ({
  admin,
}) => {
  const prices = useCommerceStore((s) => s.prices);
  const priceHistory = useCommerceStore((s) => s.priceHistory);
  const promotions = useCommerceStore((s) => s.promotions);
  const flags = useCommerceStore((s) => s.flags);
  const adminUpdatePrice = useCommerceStore((s) => s.adminUpdatePrice);
  const adminSavePromotion = useCommerceStore((s) => s.adminSavePromotion);
  const adminUpdateFlags = useCommerceStore((s) => s.adminUpdateFlags);

  const [isSavingCommerceGate, setIsSavingCommerceGate] = useState(false);
  const commerceDatabaseEnabled =
    flags.commerceLiveDatabaseEnabled ?? flags.commerceLiveEnabled;
  const toggleCommerceGate = async () => {
    if (isSavingCommerceGate) return;
    setIsSavingCommerceGate(true);
    try {
      await adminUpdateFlags({
        patch: { commerceLiveEnabled: !commerceDatabaseEnabled },
        admin,
        reason: 'Toggled COMMERCE_LIVE_ENABLED database flag from Admin Console',
      });
      notify.success(
        !commerceDatabaseEnabled
          ? 'Database checkout flag enabled. Edge Function environment permission is still required before checkout can open.'
          : 'Database checkout flag disabled. New paid checkouts are blocked.',
      );
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Unable to update checkout flag.');
    } finally {
      setIsSavingCommerceGate(false);
    }
  };

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [refInput, setRefInput] = useState('');
  const [offerInput, setOfferInput] = useState('');
  const [modeInput, setModeInput] =
    useState<MembershipPriceRecord['pricingMode']>('introductory_launch');
  const [reasonInput, setReasonInput] = useState('');

  // Promotion form
  const [promoName, setPromoName] = useState('');
  const [promoType, setPromoType] = useState<PromotionCampaignType>('festival');
  const [promoRegion, setPromoRegion] = useState<'ALL' | CommerceRegionCode>('IN');
  const [promoDiscountType, setPromoDiscountType] = useState<
    'percentage' | 'fixed_minor'
  >('percentage');
  const [promoDiscountValue, setPromoDiscountValue] = useState('15');
  const [promoBanner, setPromoBanner] = useState('Festival Study Offer');
  const [promoStartsAt, setPromoStartsAt] = useState(() =>
    new Date().toISOString().slice(0, 16),
  );
  const [promoEndsAt, setPromoEndsAt] = useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
  );

  const beginEdit = (p: MembershipPriceRecord) => {
    setEditingPriceId(p.id);
    setRefInput(String(p.referenceAmountMinor));
    setOfferInput(String(p.offerAmountMinor));
    setModeInput(p.pricingMode);
    setReasonInput('');
  };

  const handleSavePrice = async (priceId: string) => {
    try {
      await adminUpdatePrice({
        priceId,
        referenceAmountMinor: Number(refInput),
        offerAmountMinor: Number(offerInput),
        pricingMode: modeInput,
        reason: reasonInput || 'Admin regional pricing update',
        admin,
      });
      setEditingPriceId(null);
      notify.success('Regional price updated and logged to price history.');
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Unable to save price.');
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoName.trim()) {
      notify.error('Enter a promotion campaign name.');
      return;
    }
    try {
      const slug = `${promoName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 24)}-${Date.now().toString(36)}`;
      await adminSavePromotion({
        promotion: {
          name: promoName.trim(),
          slug,
          campaignType: promoType,
          regionCode: promoRegion,
          planCodes: ['pro_monthly', 'pro_quarterly', 'pro_annual'] as PlanCode[],
          discountType: promoDiscountType,
          discountValue: Number(promoDiscountValue) || 0,
          bannerLabel: promoBanner.trim(),
          startsAt: new Date(promoStartsAt).toISOString(),
          endsAt: new Date(promoEndsAt).toISOString(),
          status: 'active',
          priority: 20,
        },
        admin,
      });
      setPromoName('');
      notify.success('Promotion campaign scheduled.');
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Unable to save promotion.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Commerce Feature Flags */}
      <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
          Gateway & Regulatory Feature Flags
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-background/60 p-3 flex flex-col justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-foreground">COMMERCE_LIVE_ENABLED</p>
              <p className="text-[11px] text-foreground-muted">
                Database checkout switch (server gate is separate)
              </p>
              <p className="mt-1 text-[11px] text-foreground-muted" data-testid="commerce-gate-status">
                {flags.commerceLiveEnabled
                  ? 'Checkout permitted by both switches'
                  : commerceDatabaseEnabled
                    ? 'Database enabled; server environment gate is off'
                    : 'Database disabled; paid checkout blocked'}
              </p>
            </div>
            <Button
              type="button"
              size="xs"
              disabled={isSavingCommerceGate}
              variant={commerceDatabaseEnabled ? 'primary' : 'outline'}
              onClick={() => void toggleCommerceGate()}
            >
              {isSavingCommerceGate
                ? 'Saving…'
                : commerceDatabaseEnabled
                  ? 'Disable database checkout'
                  : 'Enable database checkout'}
            </Button>
          </div>

          <div className="rounded-lg border border-border bg-background/60 p-3 flex flex-col justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-foreground">
                RAZORPAY_INTERNATIONAL_ENABLED
              </p>
              <p className="text-[11px] text-foreground-muted">
                Allow USD international checkout
              </p>
            </div>
            <Button
              type="button"
              size="xs"
              variant={flags.razorpayInternationalEnabled ? 'primary' : 'outline'}
              onClick={() =>
                void adminUpdateFlags({
                  patch: {
                    razorpayInternationalEnabled:
                      !flags.razorpayInternationalEnabled,
                  },
                  admin,
                  reason: 'Toggled RAZORPAY_INTERNATIONAL_ENABLED',
                })
              }
            >
              {flags.razorpayInternationalEnabled ? 'Enabled (USD)' : 'Disabled'}
            </Button>
          </div>

          <div className="rounded-lg border border-border bg-background/60 p-3 flex flex-col justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-foreground">GST_ENABLED (18%)</p>
              <p className="text-[11px] text-foreground-muted">
                Show India GST invoice tax breakdown
              </p>
            </div>
            <Button
              type="button"
              size="xs"
              variant={flags.gstEnabled ? 'primary' : 'outline'}
              onClick={() =>
                void adminUpdateFlags({
                  patch: { gstEnabled: !flags.gstEnabled },
                  admin,
                  reason: 'Toggled India GST breakdown',
                })
              }
            >
              {flags.gstEnabled ? 'Enabled' : 'Disabled'}
            </Button>
          </div>

          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 flex flex-col justify-between gap-2">
            <div>
              <p className="flex items-center gap-1 text-xs font-bold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                ENABLE_SUBSCRIPTION_COIN_REDEMPTION
              </p>
              <p className="text-[11px] text-foreground-muted">
                Allow closed-loop Z-Coins to Pro redemption
              </p>
            </div>
            <Button
              type="button"
              size="xs"
              data-testid="admin-toggle-subscription-coin-redemption"
              variant={flags.enableSubscriptionCoinRedemption ? 'primary' : 'outline'}
              onClick={() =>
                void adminUpdateFlags({
                  patch: {
                    enableSubscriptionCoinRedemption:
                      !flags.enableSubscriptionCoinRedemption,
                  },
                  admin,
                  reason: `${!flags.enableSubscriptionCoinRedemption ? 'Enabled' : 'Paused'} Z-Coins to Pro loyalty redemption from Admin Console`,
                })
              }
            >
              {flags.enableSubscriptionCoinRedemption
                ? 'Enabled (Loyalty Redemption)'
                : 'Disabled (Paused)'}
            </Button>
          </div>
        </div>
      </section>

      {/* Regional Price Catalogue */}
      <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
            Regional Plans & Minor-Unit Pricing (Paise / Cents)
          </h2>
          <p className="text-xs text-foreground-soft">
            Every price change appends to membership_price_history to enforce 30-day lowest-price discount compliance.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                <th className="px-3.5 py-2.5">Plan</th>
                <th className="px-3.5 py-2.5">Region</th>
                <th className="px-3.5 py-2.5">Reference (Minor)</th>
                <th className="px-3.5 py-2.5">Offer (Minor)</th>
                <th className="px-3.5 py-2.5">Mode</th>
                <th className="px-3.5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {prices.map((p) => {
                const isEditing = editingPriceId === p.id;
                return (
                  <tr key={p.id}>
                    <td className="px-3.5 py-2.5 font-bold text-foreground">
                      {p.planCode}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono">
                      {p.regionCode} ({p.currency})
                    </td>
                    <td className="px-3.5 py-2.5 font-mono tabular-nums">
                      {isEditing ? (
                        <Input
                          value={refInput}
                          onChange={(e) => setRefInput(e.target.value)}
                          className="h-8 w-28 font-mono text-xs"
                        />
                      ) : (
                        <>
                          {formatMinorCurrency(p.referenceAmountMinor, p.currency)}{' '}
                          <span className="text-foreground-muted">
                            ({p.referenceAmountMinor})
                          </span>
                        </>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono font-bold tabular-nums">
                      {isEditing ? (
                        <Input
                          value={offerInput}
                          onChange={(e) => setOfferInput(e.target.value)}
                          className="h-8 w-28 font-mono text-xs"
                        />
                      ) : (
                        <>
                          {formatMinorCurrency(p.offerAmountMinor, p.currency)}{' '}
                          <span className="text-foreground-muted">
                            ({p.offerAmountMinor})
                          </span>
                        </>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={modeInput}
                            onChange={(e) =>
                              setModeInput(
                                e.target.value as MembershipPriceRecord['pricingMode'],
                              )
                            }
                            className="h-8 rounded-lg border border-border bg-background px-2 text-xs"
                          >
                            <option value="introductory_launch">Introductory Launch</option>
                            <option value="standard">Standard</option>
                            <option value="promotional">Promotional</option>
                          </select>
                          <Input
                            value={reasonInput}
                            onChange={(e) => setReasonInput(e.target.value)}
                            placeholder="Reason"
                            className="h-8 w-32 text-xs"
                          />
                        </div>
                      ) : (
                        <span className="font-mono text-[11px] text-foreground-soft">
                          {p.pricingMode}
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      {isEditing ? (
                        <div className="inline-flex gap-1.5">
                          <Button
                            type="button"
                            size="xs"
                            variant="primary"
                            onClick={() => void handleSavePrice(p.id)}
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={() => setEditingPriceId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => beginEdit(p)}
                        >
                          Edit
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Festival & Seasonal Promotion Scheduler */}
      <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
            Schedule Festival & Custom Promotion Campaigns
          </h2>
        </div>

        <form
          onSubmit={(e) => void handleCreatePromo(e)}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Campaign Name
            </label>
            <Input
              value={promoName}
              onChange={(e) => setPromoName(e.target.value)}
              placeholder="e.g. Diwali Study Sale"
              className="text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Type & Region
            </label>
            <div className="flex gap-1.5">
              <select
                value={promoType}
                onChange={(e) =>
                  setPromoType(e.target.value as PromotionCampaignType)
                }
                className="h-9 flex-1 rounded-lg border border-border bg-background px-2 text-xs"
              >
                <option value="festival">Festival</option>
                <option value="seasonal">Seasonal</option>
                <option value="exam_drive">Exam Drive</option>
                <option value="custom">Custom</option>
              </select>
              <select
                value={promoRegion}
                onChange={(e) =>
                  setPromoRegion(e.target.value as 'ALL' | CommerceRegionCode)
                }
                className="h-9 w-20 rounded-lg border border-border bg-background px-2 text-xs"
              >
                <option value="ALL">ALL</option>
                <option value="IN">IN</option>
                <option value="INTL">INTL</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Discount
            </label>
            <div className="flex gap-1.5">
              <select
                value={promoDiscountType}
                onChange={(e) =>
                  setPromoDiscountType(
                    e.target.value as 'percentage' | 'fixed_minor',
                  )
                }
                className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
              >
                <option value="percentage">%</option>
                <option value="fixed_minor">Minor</option>
              </select>
              <Input
                type="number"
                value={promoDiscountValue}
                onChange={(e) => setPromoDiscountValue(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Banner Label
            </label>
            <Input
              value={promoBanner}
              onChange={(e) => setPromoBanner(e.target.value)}
              placeholder="Festival Study Offer"
              className="h-9 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Starts At
            </label>
            <Input
              type="datetime-local"
              value={promoStartsAt}
              onChange={(e) => setPromoStartsAt(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Ends At
            </label>
            <Input
              type="datetime-local"
              value={promoEndsAt}
              onChange={(e) => setPromoEndsAt(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
          <Button type="submit" size="sm">
            <Tag className="h-3.5 w-3.5" />
            Save Campaign
          </Button>
        </form>

        {promotions.length > 0 && (
          <div className="divide-y divide-border rounded-xl border border-border text-xs">
            {promotions.map((promo) => (
              <div
                key={promo.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
              >
                <div>
                  <span className="font-bold text-foreground">{promo.name}</span>
                  <span className="ml-2 font-mono text-[11px] text-foreground-muted">
                    {promo.regionCode} /{' '}
                    {promo.discountType === 'percentage'
                      ? `${promo.discountValue}% off`
                      : `${promo.discountValue} minor off`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-foreground-muted">
                    {new Date(promo.startsAt).toLocaleDateString()} to{' '}
                    {new Date(promo.endsAt).toLocaleDateString()}
                  </span>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      void adminSavePromotion({
                        promotion: {
                          ...promo,
                          status: promo.status === 'active' ? 'paused' : 'active',
                        },
                        admin,
                        reason: `Toggled promotion ${promo.name}`,
                      })
                    }
                  >
                    {promo.status === 'active' ? 'Pause' : 'Activate'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Price History Audit */}
      <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
          Price History Compliance Log ({priceHistory.length})
        </h2>
        <div className="max-h-56 overflow-y-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                <th className="px-3.5 py-2">Recorded</th>
                <th className="px-3.5 py-2">Plan / Region</th>
                <th className="px-3.5 py-2">Actual Charged</th>
                <th className="px-3.5 py-2">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {priceHistory.slice(0, 20).map((h) => (
                <tr key={h.id}>
                  <td className="px-3.5 py-2 font-mono tabular-nums text-foreground-muted">
                    {new Date(h.recordedAt).toLocaleString()}
                  </td>
                  <td className="px-3.5 py-2 font-semibold">
                    {h.planCode} ({h.regionCode})
                  </td>
                  <td className="px-3.5 py-2 font-mono font-bold tabular-nums">
                    {formatMinorCurrency(h.actualChargedAmountMinor, h.currency)}
                  </td>
                  <td className="px-3.5 py-2 text-foreground-soft">
                    {h.changeReason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
