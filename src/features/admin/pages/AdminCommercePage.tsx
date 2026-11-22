import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Coins,
  CreditCard,
  Crown,
  Gift,
  History,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Tag,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { Button } from '@/components/ui/button';
import { AdminHeaderNav } from '@/features/admin/components/AdminHeaderNav';
import { AdminCouponsTab } from '@/features/admin/components/commerce/AdminCouponsTab';
import { AdminPlansPricingTab } from '@/features/admin/components/commerce/AdminPlansPricingTab';
import { AdminSubscriptionsPaymentsTab } from '@/features/admin/components/commerce/AdminSubscriptionsPaymentsTab';
import { AdminZCoinsRewardsTab } from '@/features/admin/components/commerce/AdminZCoinsRewardsTab';
import { useTranslation } from '@/hooks/useTranslation';
import {
  fetchAdminAuditLogs,
  type AdminAuditLogRecord,
} from '@/services/admin/adminAuditService';
import { formatMinorCurrency } from '@/services/commerce/pricingEngine';
import { useAdminStore } from '@/store/useAdminStore';
import { useCommerceStore } from '@/store/useCommerceStore';

type AdminCommerceTabId =
  | 'overview'
  | 'plans'
  | 'coupons'
  | 'subscriptions'
  | 'payments'
  | 'zcoins'
  | 'league'
  | 'referrals'
  | 'catalog'
  | 'ledger'
  | 'audit';

type DateRangeFilter = '7d' | '30d' | 'all';

export const AdminCommercePage: React.FC = () => {
  const { t } = useTranslation();
  const adminEmail = useAdminStore((s) => s.adminEmail) || 'admin@zustudy.com';
  const adminId = useAdminStore((s) => s.adminUserId) || 'admin_default';

  const isHydrated = useCommerceStore((s) => s.isHydrated);
  const hydrateCommerce = useCommerceStore((s) => s.hydrateCommerce);
  const hydrateAdminCoupons = useCommerceStore((s) => s.hydrateAdminCoupons);
  const flags = useCommerceStore((s) => s.flags);
  const orders = useCommerceStore((s) => s.orders);
  const payments = useCommerceStore((s) => s.payments);
  const membershipPeriods = useCommerceStore((s) => s.membershipPeriods);
  const couponCampaigns = useCommerceStore((s) => s.couponCampaigns);
  const allCoinLedger = useCommerceStore((s) => s.allCoinLedger);
  const allReferralAttributions = useCommerceStore(
    (s) => s.allReferralAttributions,
  );
  const rewardCatalog = useCommerceStore((s) => s.rewardCatalog);

  const [activeTab, setActiveTab] = useState<AdminCommerceTabId>('overview');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('30d');
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const adminActor = useMemo(
    () => ({ adminId, adminEmail }),
    [adminId, adminEmail],
  );

  useEffect(() => {
    if (!isHydrated) {
      void hydrateCommerce();
    }
  }, [isHydrated, hydrateCommerce]);

  useEffect(() => {
    void hydrateAdminCoupons().catch((error: unknown) => {
      console.warn('[admin-commerce] Unable to load server coupon campaigns:', error);
    });
  }, [hydrateAdminCoupons]);

  const loadAuditLogs = async () => {
    setLoadingAudit(true);
    try {
      const logs = await fetchAdminAuditLogs({ limit: 150 });
      setAuditLogs(logs.filter((l) => l.actionType.startsWith('commerce_')));
    } finally {
      setLoadingAudit(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'audit' || activeTab === 'overview') {
      void loadAuditLogs();
    }
  }, [activeTab]);

  const cutoffMs = useMemo(() => {
    const now = Date.now();
    if (dateRange === '7d') return now - 7 * 86_400_000;
    if (dateRange === '30d') return now - 30 * 86_400_000;
    return 0;
  }, [dateRange]);

  const metrics = useMemo(() => {
    const inRange = (iso: string) =>
      cutoffMs === 0 || Date.parse(iso) >= cutoffMs;

    const paidOrders = orders.filter(
      (o) => o.status === 'paid' && inRange(o.createdAt),
    );
    const inrRevenueMinor = paidOrders
      .filter((o) => o.currency === 'INR')
      .reduce((acc, o) => acc + o.finalAmountMinor, 0);
    const usdRevenueMinor = paidOrders
      .filter((o) => o.currency === 'USD')
      .reduce((acc, o) => acc + o.finalAmountMinor, 0);

    const activePeriods = membershipPeriods.filter(
      (p) => p.status === 'active' && Date.parse(p.endsAt) > Date.now(),
    );

    const ledgerInRange = allCoinLedger.filter((e) => inRange(e.createdAt));
    const coinsIssued = ledgerInRange
      .filter((e) => e.amount > 0)
      .reduce((acc, e) => acc + e.amount, 0);
    const coinsSpent = ledgerInRange
      .filter((e) => e.amount < 0)
      .reduce((acc, e) => acc + Math.abs(e.amount), 0);

    const rewardedReferrals = allReferralAttributions.filter(
      (r) => r.status === 'rewarded' && inRange(r.createdAt),
    ).length;

    const activeCoupons = couponCampaigns.filter(
      (c) => c.status === 'active',
    ).length;

    return {
      paidOrdersCount: paidOrders.length,
      totalOrdersInRange: orders.filter((o) => inRange(o.createdAt)).length,
      inrRevenueMinor,
      usdRevenueMinor,
      activePeriodsCount: activePeriods.length,
      activeCoupons,
      coinsIssued,
      coinsSpent,
      rewardedReferrals,
      totalReferralsInRange: allReferralAttributions.filter((r) =>
        inRange(r.createdAt),
      ).length,
      verifiedPaymentsCount: payments.filter(
        (p) => p.razorpaySignatureVerified && inRange(p.createdAt),
      ).length,
    };
  }, [
    orders,
    payments,
    membershipPeriods,
    allCoinLedger,
    allReferralAttributions,
    couponCampaigns,
    cutoffMs,
  ]);

  const tabs: Array<{
    id: AdminCommerceTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'overview',
      label: t('commerce.admin.tabOverview'),
      icon: BarChart3,
    },
    {
      id: 'plans',
      label: t('commerce.admin.tabPlans'),
      icon: Tag,
    },
    {
      id: 'coupons',
      label: t('commerce.admin.tabCoupons'),
      icon: Ticket,
    },
    {
      id: 'subscriptions',
      label: t('commerce.admin.tabSubscriptions'),
      icon: Crown,
    },
    {
      id: 'payments',
      label: t('commerce.admin.tabPayments'),
      icon: CreditCard,
    },
    {
      id: 'zcoins',
      label: t('commerce.admin.tabZCoins'),
      icon: Coins,
    },
    {
      id: 'league',
      label: t('commerce.admin.tabLeagueRewards'),
      icon: Trophy,
    },
    {
      id: 'referrals',
      label: t('commerce.admin.tabReferrals'),
      icon: Users,
    },
    {
      id: 'catalog',
      label: t('commerce.admin.tabRewardsCatalog'),
      icon: Gift,
    },
    {
      id: 'ledger',
      label: t('commerce.admin.tabCoinLedger'),
      icon: Receipt,
    },
    {
      id: 'audit',
      label: t('commerce.admin.tabAudit'),
      icon: History,
    },
  ];

  return (
    <div
      className="mx-auto max-w-7xl space-y-6 px-4 py-6 pb-16 sm:px-6"
      data-testid="admin-commerce-page"
    >
      <AdminHeaderNav />

      {/* Page Title & Live Readiness Guard Banner */}
      <header className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-black tracking-tight text-foreground">
              {t('commerce.admin.title')}
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                flags.commerceLiveEnabled
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {flags.commerceLiveEnabled
                ? 'Live Checkout Enabled'
                : 'Pre-Launch Safe Mode (Live Payments Off)'}
            </span>
          </div>
          <p className="text-xs text-foreground-soft">
            {t('commerce.admin.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-border bg-surface-elevated p-0.5"
            role="group"
            aria-label="Date range filter"
          >
            {(['7d', '30d', 'all'] as DateRangeFilter[]).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setDateRange(range)}
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                  dateRange === range
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground-soft hover:text-foreground'
                }`}
              >
                {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : 'All Time'}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void hydrateCommerce();
              void loadAuditLogs();
            }}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </header>

      {/* Commerce Sub-Navigation */}
      <nav
        aria-label="Commerce Center Sections"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              data-testid={`admin-commerce-tab-${tab.id}`}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6" data-testid="admin-commerce-overview">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-foreground-muted">
                <span>Revenue (INR)</span>
                <CreditCard className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 font-mono text-2xl font-black text-foreground">
                {formatMinorCurrency(metrics.inrRevenueMinor, 'INR')}
              </p>
              <p className="mt-1 text-[11px] text-foreground-soft">
                {metrics.paidOrdersCount} paid / {metrics.totalOrdersInRange} orders
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-foreground-muted">
                <span>Revenue (USD)</span>
                <CreditCard className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-2 font-mono text-2xl font-black text-foreground">
                {formatMinorCurrency(metrics.usdRevenueMinor, 'USD')}
              </p>
              <p className="mt-1 text-[11px] text-foreground-soft">
                International checkout:{' '}
                {flags.razorpayInternationalEnabled ? 'Enabled' : 'Disabled'}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-foreground-muted">
                <span>Active Pro Periods</span>
                <Crown className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 font-mono text-2xl font-black text-foreground">
                {metrics.activePeriodsCount}
              </p>
              <p className="mt-1 text-[11px] text-foreground-soft">
                {metrics.activeCoupons} active coupon campaigns
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between text-xs font-bold text-foreground-muted">
                <span>Z-Coins Circulation</span>
                <ZCoinIcon size={18} />
              </div>
              <p className="mt-2 font-mono text-2xl font-black text-foreground">
                +{metrics.coinsIssued.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-foreground-soft">
                Spent: {metrics.coinsSpent.toLocaleString()} | Referrals rewarded:{' '}
                {metrics.rewardedReferrals}
              </p>
            </div>
          </div>

          {/* Governance & Compliance Status Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                Regulatory & Safety Controls
              </h3>
              <dl className="divide-y divide-border text-xs">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-foreground-soft">COMMERCE_LIVE_ENABLED</dt>
                  <dd className="font-mono font-bold text-foreground">
                    {String(flags.commerceLiveEnabled)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-foreground-soft">
                    RAZORPAY_INTERNATIONAL_ENABLED
                  </dt>
                  <dd className="font-mono font-bold text-foreground">
                    {String(flags.razorpayInternationalEnabled)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-foreground-soft">
                    ENABLE_SUBSCRIPTION_COIN_REDEMPTION (Admin-Controlled)
                  </dt>
                  <dd
                    className={`font-mono font-bold ${
                      flags.enableSubscriptionCoinRedemption
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {flags.enableSubscriptionCoinRedemption ? 'enabled' : 'disabled'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-foreground-soft">
                    Active Rewards Shop Items
                  </dt>
                  <dd className="font-mono font-bold text-foreground">
                    {rewardCatalog.filter((r) => r.isActive).length} /{' '}
                    {rewardCatalog.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-foreground-soft">
                    Verified Razorpay Payments ({dateRange})
                  </dt>
                  <dd className="font-mono font-bold text-foreground">
                    {metrics.verifiedPaymentsCount}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-border bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                  Recent Commerce Audit Activity
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  View all logs
                </button>
              </div>
              {auditLogs.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-foreground-soft">
                  No commerce admin changes recorded yet. Every price, coupon,
                  membership, and Z-Coin rule change is permanently logged here.
                </p>
              ) : (
                <div className="divide-y divide-border text-xs">
                  {auditLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start justify-between gap-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-foreground truncate">
                          {log.actionType}
                        </p>
                        <p className="text-[11px] text-foreground-soft truncate">
                          {log.adminEmail} | {log.reason || log.targetId}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-foreground-muted">
                        {new Date(log.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: PLANS & PRICING */}
      {activeTab === 'plans' && <AdminPlansPricingTab admin={adminActor} />}

      {/* TAB 3: PROMOTIONS & COUPONS */}
      {activeTab === 'coupons' && <AdminCouponsTab admin={adminActor} />}

      {/* TAB 4 & 5: SUBSCRIPTIONS & PAYMENTS */}
      {activeTab === 'subscriptions' && (
        <AdminSubscriptionsPaymentsTab mode="subscriptions" admin={adminActor} />
      )}
      {activeTab === 'payments' && (
        <AdminSubscriptionsPaymentsTab mode="payments" admin={adminActor} />
      )}

      {/* TAB 6-10: Z-COINS, LEAGUE, REFERRALS, CATALOG, LEDGER */}
      {(activeTab === 'zcoins' ||
        activeTab === 'league' ||
        activeTab === 'referrals' ||
        activeTab === 'catalog' ||
        activeTab === 'ledger') && (
        <AdminZCoinsRewardsTab mode={activeTab} admin={adminActor} />
      )}

      {/* TAB 11: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <section
          className="rounded-xl border border-border bg-surface p-5 space-y-4"
          data-testid="admin-commerce-audit-tab"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                Commerce Admin Audit Logs ({auditLogs.length})
              </h3>
            </div>
            <Button
              variant="outline"
              size="xs"
              onClick={() => void loadAuditLogs()}
              disabled={loadingAudit}
            >
              <RefreshCw className="mr-1 h-3.5 w-3.5" />
              Reload
            </Button>
          </div>

          {auditLogs.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-foreground-soft">
              No commerce audit log entries yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                  <tr>
                    <th className="px-3 py-2">Timestamp</th>
                    <th className="px-3 py-2">Admin</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Target</th>
                    <th className="px-3 py-2">Reason & Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-3 py-2 font-mono text-[11px] text-foreground-soft whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 font-medium text-foreground">
                        {log.adminEmail}
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-primary">
                        {log.actionType}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-foreground-soft">
                        {log.targetType}: {log.targetId}
                      </td>
                      <td className="px-3 py-2 text-foreground-soft">
                        {log.reason && (
                          <p className="font-semibold text-foreground">
                            {log.reason}
                          </p>
                        )}
                        <code className="block max-w-md truncate text-[10px] text-foreground-muted">
                          {JSON.stringify(log.details)}
                        </code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
