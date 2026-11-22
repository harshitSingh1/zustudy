import React, { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Crown,
  Globe,
  Receipt,
  ShieldCheck,
  Sparkles,
  Tag,
  Ticket,
  X,
} from 'lucide-react';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { PageContainer } from '@/components/layout/PageContainer';
import { ProBadge } from '@/components/membership/ProBadge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/components/ui/notify';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import type {
  CheckoutSummaryResult,
  CouponValidationResult,
  PlanCode,
} from '@/services/commerce/commerceTypes';
import {
  BILLING_COUNTRIES,
  evaluatePlanPricing,
  formatMinorCurrency,
  resolveRegionFromCountry,
} from '@/services/commerce/pricingEngine';
import { isDevMembershipOverrideAllowed } from '@/services/membership/entitlementService';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useMembershipStore } from '@/store/useMembershipStore';

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

type RazorpayCheckoutConstructor = new (options: {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { email?: string };
  handler: (response: RazorpayCheckoutResponse) => void;
}) => { open(): void };

async function loadRazorpayCheckout(): Promise<RazorpayCheckoutConstructor> {
  const checkoutWindow = window as typeof window & {
    Razorpay?: RazorpayCheckoutConstructor;
  };
  if (checkoutWindow.Razorpay) return checkoutWindow.Razorpay;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load secure Razorpay checkout.'));
    document.head.appendChild(script);
  });
  if (!checkoutWindow.Razorpay) throw new Error('Razorpay checkout is not available.');
  return checkoutWindow.Razorpay;
}

function ProHeroEmblem() {
  const id = useId();
  return (
    <svg
      width="84"
      height="84"
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_12px_28px_rgba(99,102,241,0.35)]"
    >
      <defs>
        <linearGradient id={`${id}-ring`} x1="8" y1="8" x2="88" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="50%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`${id}-shield`} x1="16" y1="12" x2="80" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="55%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#0B1026" />
        </linearGradient>
        <linearGradient id={`${id}-crown`} x1="28" y1="30" x2="68" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="44" fill={`url(#${id}-ring)`} fillOpacity="0.16" />
      <path
        d="M48 8L82 22V48C82 69 66 83 48 90C30 83 14 69 14 48V22L48 8Z"
        fill={`url(#${id}-shield)`}
        stroke={`url(#${id}-ring)`}
        strokeWidth="3"
      />
      <path
        d="M48 16L74 27V48C74 64 62 76 48 81C34 76 22 64 22 48V27L48 16Z"
        fill="none"
        stroke="#FEF3C7"
        strokeOpacity="0.22"
        strokeWidth="1.2"
      />
      <path
        d="M30 58L33.5 36L42.5 45L48 31L53.5 45L62.5 36L66 58H30Z"
        fill={`url(#${id}-crown)`}
        stroke="#451A03"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="32" y="61" width="32" height="4.5" rx="2.25" fill="#FEF3C7" />
      <circle cx="48" cy="28" r="2.6" fill="#FEF08A" />
      <circle cx="32.5" cy="34" r="2" fill="#38BDF8" />
      <circle cx="63.5" cy="34" r="2" fill="#F472B6" />
    </svg>
  );
}

export const MembershipPage: React.FC = () => {
  const { t } = useTranslation();
  const authUser = useAuthStore((s) => s.user);
  const entitlements = useMembershipStore((s) => s.entitlements);
  const membershipRecord = useMembershipStore((s) => s.record);

  const isHydrated = useCommerceStore((s) => s.isHydrated);
  const hydrateCommerce = useCommerceStore((s) => s.hydrateCommerce);
  const plans = useCommerceStore((s) => s.plans);
  const prices = useCommerceStore((s) => s.prices);
  const priceHistory = useCommerceStore((s) => s.priceHistory);
  const promotions = useCommerceStore((s) => s.promotions);
  const flags = useCommerceStore((s) => s.flags);
  const orders = useCommerceStore((s) => s.orders);
  const membershipPeriods = useCommerceStore((s) => s.membershipPeriods);
  const wallet = useCommerceStore((s) => s.wallet);
  const activeUserId = useCommerceStore((s) => s.activeUserId);
  const selectedBillingCountry = useCommerceStore((s) => s.selectedBillingCountry);
  const setSelectedBillingCountry = useCommerceStore(
    (s) => s.setSelectedBillingCountry,
  );
  const getCheckoutSummary = useCommerceStore((s) => s.getCheckoutSummary);
  const createOrderAndCheckout = useCommerceStore((s) => s.createOrderAndCheckout);
  const completeVerifiedOrder = useCommerceStore((s) => s.completeVerifiedOrder);

  const [selectedPlanCode, setSelectedPlanCode] = useState<PlanCode>('pro_annual');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponValidation, setCouponValidation] =
    useState<CouponValidationResult | null>(null);
  const [summary, setSummary] = useState<CheckoutSummaryResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const isDevSandboxAvailable = isDevMembershipOverrideAllowed();

  useEffect(() => {
    if (!isHydrated) {
      void hydrateCommerce(authUser?.id, authUser?.fullName);
    }
  }, [isHydrated, hydrateCommerce, authUser?.id, authUser?.fullName]);

  const { regionCode, currency } = useMemo(
    () => resolveRegionFromCountry(selectedBillingCountry),
    [selectedBillingCountry],
  );

  const evaluatedPlans = useMemo(() => {
    return [...plans]
      .filter((p) => p.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((plan) => {
        const price =
          prices.find(
            (pr) =>
              pr.planCode === plan.code &&
              pr.regionCode === regionCode &&
              pr.currency === currency,
          ) ?? prices[0]!;
        return evaluatePlanPricing({
          plan,
          price,
          priceHistory,
          promotions,
        });
      });
  }, [plans, prices, priceHistory, promotions, regionCode, currency]);

  useEffect(() => {
    let active = true;
    void getCheckoutSummary({
      planCode: selectedPlanCode,
      couponCode: appliedCouponCode,
    }).then((res) => {
      if (!active) return;
      setSummary(res.summary);
      setCouponValidation(res.couponValidation);
    });
    return () => {
      active = false;
    };
  }, [
    selectedPlanCode,
    appliedCouponCode,
    selectedBillingCountry,
    prices,
    promotions,
    flags,
    getCheckoutSummary,
  ]);

  const remainingDays = useMemo(() => {
    if (!entitlements.isPro || !entitlements.expiresAt) return null;
    const diffMs = new Date(entitlements.expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diffMs / 86_400_000));
  }, [entitlements.isPro, entitlements.expiresAt]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = couponInput.trim();
    if (!trimmed) return;
    const res = await getCheckoutSummary({
      planCode: selectedPlanCode,
      couponCode: trimmed,
    });
    setSummary(res.summary);
    setCouponValidation(res.couponValidation);
    if (res.couponValidation?.valid) {
      setAppliedCouponCode(res.couponValidation.normalizedCode);
      notify.success(`Coupon ${res.couponValidation.normalizedCode} applied.`);
    } else {
      setAppliedCouponCode(null);
      notify.error(res.couponValidation?.errorMessage || 'Coupon is not valid.');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setCouponInput('');
    setCouponValidation(null);
  };

  const handleStartCheckout = async (sandboxSimulate = false) => {
    setIsProcessing(true);
    try {
      const { order, summary: latestSummary, razorpayKeyId } = await createOrderAndCheckout({
        planCode: selectedPlanCode,
        couponCode: appliedCouponCode,
        allowDevSandboxBypass: sandboxSimulate && isDevSandboxAvailable,
      });

      if (latestSummary.finalAmountMinor === 0 && order.status === 'paid') {
        notify.success('ZUSTUDY Pro activated via 100% coupon.');
        setAppliedCouponCode(null);
        setCouponInput('');
        return;
      }

      if (sandboxSimulate && isDevSandboxAvailable && order.razorpayOrderId) {
        const fakePayId = `pay_sandbox_${Date.now()}`;
        await completeVerifiedOrder({
          orderId: order.id,
          razorpayOrderId: order.razorpayOrderId,
          razorpayPaymentId: fakePayId,
          signatureVerified: true,
          paymentMethod: 'upi_sandbox',
        });
        notify.success('Dev sandbox payment verified and ZUSTUDY Pro activated.');
        setAppliedCouponCode(null);
        setCouponInput('');
        return;
      }

      if (order.gateway === 'razorpay' && order.razorpayOrderId && razorpayKeyId) {
        const Razorpay = await loadRazorpayCheckout();
        new Razorpay({
          key: razorpayKeyId,
          amount: order.finalAmountMinor,
          currency: order.currency,
          name: 'ZUSTUDY',
          description: 'ZUSTUDY Pro Membership',
          order_id: order.razorpayOrderId,
          prefill: { email: authUser?.email ?? undefined },
          handler: (response) => {
            void (async () => {
              try {
                await completeVerifiedOrder({
                  orderId: order.id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  signatureVerified: true,
                });
                notify.success('Payment verified. ZUSTUDY Pro is now active.');
                setAppliedCouponCode(null);
                setCouponInput('');
              } catch (verificationError) {
                notify.error(
                  verificationError instanceof Error
                    ? verificationError.message
                    : 'Payment verification is pending. Contact support if charged.',
                );
              }
            })();
          },
        }).open();
        return;
      }
      throw new Error('Secure checkout is not enabled for this plan or region. No payment was started.');
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to initialize checkout.',
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const userOrders = useMemo(
    () => orders.filter((o) => o.userId === activeUserId),
    [orders, activeUserId],
  );
  const userPeriods = useMemo(
    () => membershipPeriods.filter((p) => p.userId === activeUserId),
    [membershipPeriods, activeUserId],
  );

  // Unified history rows combining purchase orders & coin/admin granted periods
  const historyRows = useMemo(() => {
    const orderRows = userOrders.map((ord) => {
      const linkedPeriod = userPeriods.find((p) => p.orderId === ord.id);
      return {
        id: ord.id,
        date: ord.createdAt,
        plan: ord.planCode,
        durationLabel: linkedPeriod
          ? `${linkedPeriod.durationMonths} mo`
          : ord.planCode === 'pro_annual'
            ? '12 mo'
            : ord.planCode === 'pro_quarterly'
              ? '3 mo'
              : '1 mo',
        amountLabel: formatMinorCurrency(ord.finalAmountMinor, ord.currency),
        method: ord.couponCodeSnapshot
          ? `${ord.gateway} (${ord.couponCodeSnapshot})`
          : ord.gateway,
        status: ord.status,
        windowLabel: linkedPeriod
          ? `${new Date(linkedPeriod.startsAt).toLocaleDateString()} -> ${new Date(linkedPeriod.endsAt).toLocaleDateString()}`
          : '-',
        refId: ord.razorpayPaymentId || ord.razorpayOrderId || ord.id,
      };
    });

    const periodOnlyRows = userPeriods
      .filter((p) => !p.orderId)
      .map((p) => ({
        id: p.id,
        date: p.createdAt,
        plan: p.planCode || 'pro_custom',
        durationLabel: `${p.durationMonths} mo`,
        amountLabel: p.source === 'coin_redemption' ? 'Z-Coins' : 'Granted',
        method: p.source.replace(/_/g, ' '),
        status: p.status,
        windowLabel: `${new Date(p.startsAt).toLocaleDateString()} -> ${new Date(p.endsAt).toLocaleDateString()}`,
        refId: p.id,
      }));

    return [...orderRows, ...periodOnlyRows].sort(
      (a, b) => Date.parse(b.date) - Date.parse(a.date),
    );
  }, [userOrders, userPeriods]);

  const comparisonRows = [
    {
      label: t('membership.comparison.topicQuestions.label'),
      free: t('membership.comparison.topicQuestions.free'),
      pro: t('membership.comparison.topicQuestions.pro'),
    },
    {
      label: t('membership.comparison.planner.label'),
      free: t('membership.comparison.planner.free'),
      pro: t('membership.comparison.planner.pro'),
    },
    {
      label: t('membership.comparison.knockout.label'),
      free: t('membership.comparison.knockout.free'),
      pro: t('membership.comparison.knockout.pro'),
    },
    {
      label: t('membership.comparison.speedMath.label'),
      free: t('membership.comparison.speedMath.free'),
      pro: t('membership.comparison.speedMath.pro'),
    },
    {
      label: t('membership.comparison.studyRooms.label'),
      free: t('membership.comparison.studyRooms.free'),
      pro: t('membership.comparison.studyRooms.pro'),
    },
    {
      label: t('membership.comparison.analytics.label'),
      free: t('membership.comparison.analytics.free'),
      pro: t('membership.comparison.analytics.pro'),
    },
    {
      label: t('membership.comparison.insights.label'),
      free: t('membership.comparison.insights.free'),
      pro: t('membership.comparison.insights.pro'),
    },
    {
      label: t('membership.comparison.cosmetics.label'),
      free: t('membership.comparison.cosmetics.free'),
      pro: t('membership.comparison.cosmetics.pro'),
    },
  ];

  const faqItems = [
    { q: t('commerce.faq.q1'), a: t('commerce.faq.a1') },
    { q: t('commerce.faq.q2'), a: t('commerce.faq.a2') },
    { q: t('commerce.faq.q3'), a: t('commerce.faq.a3') },
    { q: t('commerce.faq.q4'), a: t('commerce.faq.a4') },
  ];

  return (
    <PageContainer className="space-y-8 pb-16" data-testid="membership-page">
      {/* Expressive ZUSTUDY 2.0 Pro Hero */}
      <section className="surface-hero relative overflow-hidden rounded-3xl border border-primary/25 p-6 shadow-md sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl"
        />

        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-start gap-4 sm:items-center">
              <ProHeroEmblem />
              <div className="space-y-1.5">
                <p className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">
                  {t('commerce.membership.eyebrow')}
                </p>
                <h1 className="font-display text-2xl font-black leading-[1.12] tracking-tight text-foreground sm:text-4xl">
                  {t('commerce.membership.title')}
                </h1>
              </div>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-foreground-soft sm:text-base">
              {t('commerce.membership.subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-1 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                {t('commerce.membership.prepaidNotice')}
              </span>
              <span className="text-border">|</span>
              <span className="text-foreground-soft">
                {t('commerce.membership.fairPlayBanner')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {flags.enableSubscriptionCoinRedemption && (
                <Link
                  to={ROUTES.rewardsShop}
                  className={cn(
                    buttonVariants({ variant: 'primary', size: 'sm' }),
                    'gap-2',
                  )}
                >
                  <ZCoinIcon size={16} />
                  <span>{t('commerce.membership.redeemWithCoinsCta')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              <Link
                to={ROUTES.wallet}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'gap-1.5',
                )}
              >
                <ZCoinIcon size={15} />
                <span>
                  {t('nav.wallet')} ({wallet.balance.toLocaleString()} ZC)
                </span>
              </Link>
            </div>
          </div>

          {/* Current Entitlement Status Card */}
          <div
            data-testid="membership-status-card"
            className="rounded-2xl border border-border bg-surface/95 p-5 shadow-card backdrop-blur-md lg:col-span-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-foreground-muted">
                {t('commerce.membership.currentStatusTitle')}
              </p>
              {entitlements.isPro && <ProBadge size="sm" />}
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span
                data-testid="membership-current-tier"
                className="font-display text-2xl font-black tracking-tight text-foreground"
              >
                {entitlements.isPro
                  ? t('membership.tier.pro')
                  : t('membership.tier.free')}
              </span>
              {remainingDays !== null && (
                <span className="font-mono text-xs font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {t('commerce.membership.daysRemaining').replace(
                    '{days}',
                    String(remainingDays),
                  )}
                </span>
              )}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-xs">
              <div className="flex items-center justify-between gap-2 text-foreground-soft">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" />
                  Expiry
                </span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {entitlements.isPro && entitlements.expiresAt
                    ? new Date(entitlements.expiresAt).toLocaleDateString()
                    : t('commerce.membership.noActiveExpiry')}
                </span>
              </div>
              {entitlements.isPro && membershipRecord?.startedAt && (
                <div className="flex items-center justify-between gap-2 text-foreground-soft">
                  <span>Activated</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {new Date(membershipRecord.startedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
              {entitlements.isPro && membershipRecord?.source && (
                <div className="flex items-center justify-between gap-2 text-foreground-soft">
                  <span>Source</span>
                  <span className="font-mono text-[11px] uppercase text-primary">
                    {membershipRecord.source.replace(/_/g, ' ')}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Regional Currency Selector */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Globe className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-foreground">
              {t('commerce.membership.billingCountryLabel')}
            </p>
            <p className="text-[11px] text-foreground-muted">
              {regionCode === 'IN'
                ? 'Showing India regional pricing in Indian Rupees (INR).'
                : 'Showing International pricing in US Dollars (USD).'}
            </p>
          </div>
        </div>
        <select
          aria-label={t('commerce.membership.billingCountryLabel')}
          data-testid="billing-country-select"
          value={selectedBillingCountry}
          onChange={(e) => setSelectedBillingCountry(e.target.value)}
          className="h-10 rounded-xl border border-border bg-background px-3.5 text-xs font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {BILLING_COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label} ({c.currency})
            </option>
          ))}
        </select>
      </section>

      {/* Plan Selector + Checkout Summary Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 3 Distinct Plan Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
          {evaluatedPlans.map((item) => {
            const isSelected = selectedPlanCode === item.plan.code;
            const isAnnual = item.plan.code === 'pro_annual';
            const isQuarterly = item.plan.code === 'pro_quarterly';

            return (
              <div
                key={item.plan.code}
                data-testid={`plan-card-${item.plan.code}`}
                onClick={() => setSelectedPlanCode(item.plan.code)}
                className={cn(
                  'relative flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 transition-all duration-fast',
                  isSelected
                    ? 'border-primary bg-surface shadow-elevated -translate-y-0.5'
                    : isAnnual
                      ? 'border-amber-500/55 bg-gradient-to-b from-amber-500/[0.06] via-surface to-surface hover:border-amber-500'
                      : isQuarterly
                        ? 'border-violet-500/40 bg-gradient-to-b from-violet-500/[0.05] via-surface to-surface hover:border-violet-500/70'
                        : 'border-border bg-surface hover:border-primary/40',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-foreground-muted">
                      {item.plan.durationMonths}{' '}
                      {item.plan.durationMonths === 1 ? 'Month' : 'Months'}
                    </span>
                    {isAnnual ? (
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-300">
                        {t('commerce.membership.bestValue')}
                      </span>
                    ) : isQuarterly ? (
                      <span className="text-[11px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-300">
                        {t('commerce.membership.recommended')}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-2 font-display text-lg font-black tracking-tight text-foreground">
                    {item.plan.name.replace('ZUSTUDY ', '')}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-foreground-soft">
                    {item.plan.description}
                  </p>

                  {/* Price display strictly obeying 30-day lowest-price compliance */}
                  <div className="mt-5 space-y-1.5 border-t border-border/80 pt-4">
                    {item.canDisplayStrikeThroughDiscount &&
                    item.compliantDiscountPercent ? (
                      <div className="flex items-center gap-2">
                        <span
                          data-testid={`plan-ref-price-${item.plan.code}`}
                          className="font-mono text-xs text-foreground-muted line-through tabular-nums"
                        >
                          {formatMinorCurrency(
                            item.referenceAmountMinor,
                            item.currency,
                          )}
                        </span>
                        <span
                          data-testid={`plan-discount-badge-${item.plan.code}`}
                          className="text-xs font-black text-emerald-600 dark:text-emerald-400"
                        >
                          {t('commerce.membership.savePercent').replace(
                            '{percent}',
                            String(item.compliantDiscountPercent),
                          )}
                        </span>
                      </div>
                    ) : (
                      <p
                        data-testid={`plan-price-mode-${item.plan.code}`}
                        className="text-[11px] font-extrabold uppercase tracking-wider text-primary"
                      >
                        {item.displayLabelType === 'introductory_launch'
                          ? t('commerce.membership.introductoryPrice')
                          : t('commerce.membership.standardPrice')}
                      </p>
                    )}

                    <div
                      data-testid={`plan-offer-price-${item.plan.code}`}
                      className="font-mono text-3xl font-black tracking-tight text-foreground tabular-nums"
                    >
                      {formatMinorCurrency(item.effectiveAmountMinor, item.currency)}
                    </div>

                    <p className="font-mono text-xs text-foreground-muted tabular-nums">
                      {t('commerce.membership.perMonthEq').replace(
                        '{price}',
                        formatMinorCurrency(
                          item.perMonthEquivalentMinor,
                          item.currency,
                        ),
                      )}
                    </p>

                    {item.activePromotion && (
                      <p className="pt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        <Tag className="mr-1 inline h-3 w-3" />
                        {item.activePromotion.bannerLabel ||
                          item.activePromotion.name}
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  type="button"
                  variant={isSelected ? 'primary' : 'outline'}
                  size="sm"
                  className="mt-6 w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPlanCode(item.plan.code);
                  }}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{t('commerce.membership.selectedPlan')}</span>
                    </>
                  ) : entitlements.isPro ? (
                    t('commerce.membership.extendPro')
                  ) : (
                    t('commerce.membership.selectPlan')
                  )}
                </Button>
              </div>
            );
          })}
        </div>

        {/* Right: Order Summary & Coupon Checkout Panel */}
        <aside
          data-testid="checkout-summary-panel"
          className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card lg:col-span-4"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-foreground">
                {t('commerce.checkout.title')}
              </h2>
              <span className="font-mono text-[11px] font-bold text-foreground-muted">
                {currency}
              </span>
            </div>

            {/* Coupon Form */}
            <form onSubmit={(e) => void handleApplyCoupon(e)} className="space-y-2">
              <label
                htmlFor="checkout-coupon-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-foreground-soft"
              >
                <Ticket className="h-3.5 w-3.5 text-primary" />
                <span>{t('commerce.checkout.couponLabel')}</span>
              </label>
              <div className="flex gap-2">
                <Input
                  id="checkout-coupon-input"
                  data-testid="checkout-coupon-input"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder={t('commerce.checkout.couponPlaceholder')}
                  className="font-mono text-xs uppercase"
                />
                {appliedCouponCode ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveCoupon}
                    data-testid="checkout-coupon-remove-btn"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    data-testid="checkout-coupon-apply-btn"
                  >
                    {t('commerce.checkout.applyCoupon')}
                  </Button>
                )}
              </div>
              {couponValidation && !couponValidation.valid && (
                <p
                  data-testid="checkout-coupon-error"
                  className="text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  {couponValidation.errorMessage}
                </p>
              )}
              {couponValidation?.valid && (
                <p
                  data-testid="checkout-coupon-success"
                  className="text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                >
                  Applied {couponValidation.normalizedCode} (-
                  {formatMinorCurrency(
                    couponValidation.discountAmountMinor,
                    currency,
                  )}
                  )
                </p>
              )}
            </form>

            {/* Line Items */}
            {summary && (
              <div className="space-y-2 border-t border-border pt-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-foreground-soft">
                    {t('commerce.checkout.planSubtotal')}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatMinorCurrency(
                      summary.baseOfferAmountMinor,
                      summary.currency,
                    )}
                  </span>
                </div>

                {summary.promotionDiscountMinor > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>{t('commerce.checkout.promoDiscount')}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      -
                      {formatMinorCurrency(
                        summary.promotionDiscountMinor,
                        summary.currency,
                      )}
                    </span>
                  </div>
                )}

                {summary.couponDiscountMinor > 0 && summary.appliedCouponCode && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>
                      {t('commerce.checkout.couponDiscount').replace(
                        '{code}',
                        summary.appliedCouponCode,
                      )}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      -
                      {formatMinorCurrency(
                        summary.couponDiscountMinor,
                        summary.currency,
                      )}
                    </span>
                  </div>
                )}

                {summary.taxAmountMinor > 0 && (
                  <div className="flex justify-between text-foreground-soft">
                    <span>
                      {(summary.taxInclusive
                        ? t('commerce.checkout.taxIncluded')
                        : t('commerce.checkout.taxAdded')
                      ).replace('{rate}', String(summary.taxRateBps / 100))}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatMinorCurrency(summary.taxAmountMinor, summary.currency)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-border pt-3 text-sm font-black text-foreground">
                  <span>{t('commerce.checkout.totalDue')}</span>
                  <span
                    data-testid="checkout-final-total"
                    className="font-mono text-xl tabular-nums"
                  >
                    {formatMinorCurrency(summary.finalAmountMinor, summary.currency)}
                  </span>
                </div>
              </div>
            )}

            {/* Honest Gateway Notice */}
            {summary?.gatewayNotice && summary.finalAmountMinor > 0 && (
              <div
                data-testid="checkout-gateway-notice"
                className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{summary.gatewayNotice}</span>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2.5">
            {summary && summary.finalAmountMinor === 0 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                className="w-full"
                disabled={isProcessing}
                onClick={() => void handleStartCheckout(false)}
                data-testid="checkout-free-coupon-btn"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t('commerce.checkout.activateFreeCoupon')}</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                className="w-full"
                disabled={isProcessing || !summary?.gatewayAvailable}
                onClick={() => void handleStartCheckout(false)}
                data-testid="checkout-razorpay-btn"
              >
                <Crown className="h-4 w-4" />
                <span>
                  {summary?.gatewayAvailable
                    ? t('commerce.checkout.payWithRazorpay')
                    : t('commerce.checkout.checkoutUnavailable')}
                </span>
              </Button>
            )}

            {isDevSandboxAvailable &&
              summary &&
              summary.finalAmountMinor > 0 &&
              !(regionCode === 'INTL' && !flags.razorpayInternationalEnabled) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  disabled={isProcessing}
                  onClick={() => void handleStartCheckout(true)}
                  data-testid="checkout-dev-sandbox-btn"
                >
                  {t('commerce.checkout.devSandboxPay')}
                </Button>
              )}

            <p className="text-[11px] leading-relaxed text-foreground-muted">
              {t('commerce.checkout.extensionNote')}
            </p>
          </div>
        </aside>
      </div>

      {/* Free vs Pro Comparison Matrix */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-extrabold tracking-tight text-foreground">
          {t('membership.dialog.comparisonHeading')}
        </h2>
        <p className="mt-1 text-xs text-foreground-soft">
          {t('membership.dialog.fairnessNote')}
        </p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-elevated text-[11px] font-extrabold uppercase tracking-wider text-foreground-muted">
                <th className="px-4 py-3">{t('membership.comparison.featureCol')}</th>
                <th className="px-4 py-3">{t('membership.comparison.freeCol')}</th>
                <th className="px-4 py-3 text-amber-600 dark:text-amber-300">
                  {t('membership.comparison.proCol')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {comparisonRows.map((row) => (
                <tr key={row.label} className="hover:bg-surface-hover/50">
                  <td className="px-4 py-3 font-semibold text-foreground">
                    {row.label}
                  </td>
                  <td className="px-4 py-3 text-foreground-soft">{row.free}</td>
                  <td className="px-4 py-3 font-semibold text-amber-700 dark:text-amber-300">
                    <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-amber-500" />
                    {row.pro}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Membership & Purchase History */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-extrabold tracking-tight text-foreground">
            {t('commerce.checkout.historyTitle')}
          </h2>
        </div>

        {historyRows.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-xs text-foreground-muted">
            {t('commerce.checkout.historyEmpty')}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Plan</th>
                  <th className="px-4 py-2.5">Duration</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Method / Source</th>
                  <th className="px-4 py-2.5">Active Window</th>
                  <th className="px-4 py-2.5">Ref ID</th>
                  <th className="px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {historyRows.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-hover/40">
                    <td className="px-4 py-2.5 font-mono tabular-nums text-foreground-soft whitespace-nowrap">
                      {new Date(row.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-foreground">
                      {row.plan}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-foreground-soft">
                      {row.durationLabel}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold tabular-nums text-foreground">
                      {row.amountLabel}
                    </td>
                    <td className="px-4 py-2.5 capitalize text-foreground-soft">
                      {row.method}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] tabular-nums text-foreground-soft whitespace-nowrap">
                      {row.windowLabel}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-foreground-muted">
                      {row.refId}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      {row.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* FAQ */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-extrabold tracking-tight text-foreground">
          {t('commerce.faq.title')}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {faqItems.map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-border bg-background/60 p-4"
            >
              <h3 className="font-display text-xs font-extrabold text-foreground">
                {item.q}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-foreground-soft">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </PageContainer>
  );
};

export default MembershipPage;
