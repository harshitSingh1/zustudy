import React, { useState } from 'react';
import { Download, PlusCircle, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import type { AdminActorMeta } from '@/services/commerce/commerceRepository';
import type {
  CommerceRegionCode,
  CouponAudienceRule,
  CouponCodeMode,
  CouponDiscountType,
  PlanCode,
} from '@/services/commerce/commerceTypes';
import { useCommerceStore } from '@/store/useCommerceStore';

export const AdminCouponsTab: React.FC<{ admin: AdminActorMeta }> = ({ admin }) => {
  const couponCampaigns = useCommerceStore((s) => s.couponCampaigns);
  const couponCodes = useCommerceStore((s) => s.couponCodes);
  const couponRedemptions = useCommerceStore((s) => s.couponRedemptions);
  const adminCreateCouponCampaign = useCommerceStore(
    (s) => s.adminCreateCouponCampaign,
  );
  const adminUpdateCouponStatus = useCommerceStore(
    (s) => s.adminUpdateCouponStatus,
  );

  const [name, setName] = useState('');
  const [codeMode, setCodeMode] = useState<CouponCodeMode>('shared');
  const [sharedCode, setSharedCode] = useState('');
  const [bulkPrefix, setBulkPrefix] = useState('ZUSTUDY');
  const [bulkCount, setBulkCount] = useState('10');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('25');
  const [maxDiscountMinor, setMaxDiscountMinor] = useState('');
  const [minPurchaseMinor, setMinPurchaseMinor] = useState('0');
  const [regionScope, setRegionScope] = useState<'ALL' | CommerceRegionCode>('ALL');
  const [audienceRule, setAudienceRule] = useState<CouponAudienceRule>('all');
  const [maxTotal, setMaxTotal] = useState('100');
  const [maxPerUser, setMaxPerUser] = useState('1');
  const [startsAt, setStartsAt] = useState(() =>
    new Date().toISOString().slice(0, 16),
  );
  const [expiresAt, setExpiresAt] = useState(() =>
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify.error('Enter a campaign name.');
      return;
    }
    try {
      const res = await adminCreateCouponCampaign({
        campaign: {
          name: name.trim(),
          description: `${name.trim()} coupon campaign`,
          codeMode,
          discountType,
          discountValue: Number(discountValue) || 10,
          maxDiscountMinor: maxDiscountMinor ? Number(maxDiscountMinor) : null,
          minPurchaseMinor: Number(minPurchaseMinor) || 0,
          regionScope,
          currencyScope:
            regionScope === 'IN' ? 'INR' : regionScope === 'INTL' ? 'USD' : null,
          applicablePlanCodes: [
            'pro_monthly',
            'pro_quarterly',
            'pro_annual',
          ] as PlanCode[],
          audienceRule,
          allowedUserIds: [],
          maxTotalRedemptions: maxTotal ? Number(maxTotal) : null,
          maxRedemptionsPerUser: Math.max(1, Number(maxPerUser) || 1),
          startsAt: new Date(startsAt).toISOString(),
          expiresAt: new Date(expiresAt).toISOString(),
          status: 'active',
        },
        sharedCode: sharedCode.trim(),
        bulkPrefix: bulkPrefix.trim(),
        bulkCount: Number(bulkCount) || 10,
        admin,
      });
      setName('');
      setSharedCode('');
      notify.success(
        `Created coupon campaign "${res.campaign.name}" with ${res.codes.length} code(s).`,
      );
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to create coupon campaign.',
      );
    }
  };

  const handleExportCsv = (campaignId: string, campaignName: string) => {
    const codes = couponCodes.filter((c) => c.campaignId === campaignId);
    const csv = [
      'code,redeemed_count,max_redemptions,active',
      ...codes.map(
        (c) =>
          `${c.code},${c.redeemedCount},${c.maxRedemptions ?? 'unlimited'},${c.isActive}`,
      ),
    ].join('\n');

    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${campaignName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-codes.csv`;
      a.click();
      URL.revokeObjectURL(url);
      notify.success('Coupon CSV exported.');
    } catch {
      notify.info(`Generated ${codes.length} CSV rows.`);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
            Create Coupon Campaign (Shared or Bulk Unique Codes)
          </h2>
        </div>

        <form
          onSubmit={(e) => void handleCreate(e)}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Campaign Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Launch Welcome 25%"
              className="text-xs"
              data-testid="admin-coupon-name-input"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Code Mode
            </label>
            <select
              value={codeMode}
              onChange={(e) => setCodeMode(e.target.value as CouponCodeMode)}
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
            >
              <option value="shared">Single Shared Code</option>
              <option value="bulk_unique">Bulk Unique Codes</option>
            </select>
          </div>

          {codeMode === 'shared' ? (
            <div>
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Coupon Code
              </label>
              <Input
                value={sharedCode}
                onChange={(e) => setSharedCode(e.target.value.toUpperCase())}
                placeholder="e.g. LAUNCH25"
                className="font-mono text-xs uppercase"
                data-testid="admin-coupon-code-input"
              />
            </div>
          ) : (
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                  Prefix
                </label>
                <Input
                  value={bulkPrefix}
                  onChange={(e) => setBulkPrefix(e.target.value.toUpperCase())}
                  className="font-mono text-xs uppercase"
                />
              </div>
              <div className="w-20">
                <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                  Count
                </label>
                <Input
                  type="number"
                  min={1}
                  max={500}
                  value={bulkCount}
                  onChange={(e) => setBulkCount(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as CouponDiscountType)
                }
                className="h-9 w-full rounded-lg border border-border bg-background px-2 text-xs"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed_minor">Fixed (Minor)</option>
              </select>
            </div>
            <div className="w-24">
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Value
              </label>
              <Input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Region Scope
            </label>
            <select
              value={regionScope}
              onChange={(e) =>
                setRegionScope(e.target.value as 'ALL' | CommerceRegionCode)
              }
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
            >
              <option value="ALL">All Regions</option>
              <option value="IN">India (INR) Only</option>
              <option value="INTL">International (USD) Only</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Audience Rule
            </label>
            <select
              value={audienceRule}
              onChange={(e) =>
                setAudienceRule(e.target.value as CouponAudienceRule)
              }
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
            >
              <option value="all">All Students</option>
              <option value="new_users_only">New Subscribers Only</option>
              <option value="returning_users_only">Returning Subscribers</option>
            </select>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Max Total
              </label>
              <Input
                type="number"
                value={maxTotal}
                onChange={(e) => setMaxTotal(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Per User
              </label>
              <Input
                type="number"
                value={maxPerUser}
                onChange={(e) => setMaxPerUser(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Min Minor
              </label>
              <Input
                type="number"
                value={minPurchaseMinor}
                onChange={(e) => setMinPurchaseMinor(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-foreground-muted mb-1">
                Max Cap Minor
              </label>
              <Input
                type="number"
                value={maxDiscountMinor}
                onChange={(e) => setMaxDiscountMinor(e.target.value)}
                placeholder="None"
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Starts At
            </label>
            <Input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-foreground-muted mb-1">
              Expires At
            </label>
            <Input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <Button
              type="submit"
              size="sm"
              className="w-full sm:w-auto"
              data-testid="admin-coupon-create-btn"
            >
              <PlusCircle className="h-4 w-4" />
              Create Coupon Campaign
            </Button>
          </div>
        </form>
      </section>

      {/* Active Campaigns List */}
      <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
          Coupon Campaigns ({couponCampaigns.length})
        </h2>

        {couponCampaigns.length === 0 ? (
          <p className="text-xs text-foreground-muted">
            No coupon campaigns created yet.
          </p>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border">
            {couponCampaigns.map((camp) => {
              const codes = couponCodes.filter((c) => c.campaignId === camp.id);
              const redemptions = couponRedemptions.filter(
                (r) => r.campaignId === camp.id,
              );
              return (
                <div
                  key={camp.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-foreground">
                        {camp.name}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-primary">
                        {camp.codeMode === 'shared'
                          ? codes[0]?.code
                          : `${codes.length} unique codes`}
                      </span>
                      <span className="font-mono text-[11px] uppercase text-foreground-muted">
                        [{camp.status}]
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-foreground-soft">
                      {camp.discountType === 'percentage'
                        ? `${camp.discountValue}% off`
                        : `${camp.discountValue} minor off`}{' '}
                      / Region: {camp.regionScope} / Redeemed: {redemptions.length}
                      {camp.maxTotalRedemptions
                        ? ` / ${camp.maxTotalRedemptions}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => handleExportCsv(camp.id, camp.name)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        void adminUpdateCouponStatus({
                          campaignId: camp.id,
                          status: camp.status === 'active' ? 'paused' : 'active',
                          admin,
                        })
                      }
                    >
                      {camp.status === 'active' ? 'Pause' : 'Resume'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
