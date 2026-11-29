import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  Check,
  CheckCircle2,
  Crown,
  Globe,
  Receipt,
  RefreshCw,
  Layers3,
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
import { commerceRepository } from '@/services/commerce/commerceRepository';
import { computeProPeriodWindow, PLAN_DURATION_MONTHS } from '@/services/commerce/calendarDuration';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { isDevMembershipOverrideAllowed, resolveEffectiveTierFromRecord } from '@/services/membership/entitlementService';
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
  modal?: { ondismiss: () => void };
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
  const { t, language } = useTranslation();
  const tr = (key: string, params?: Record<string, string | number>) => t('commerce.pro.' + key, params);
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const dateLabel = (value: string) => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const monthsLabel = (count: number) => tr(count === 1 ? 'month' : 'months', { count });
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
  const [history, setHistory] = useState<Awaited<ReturnType<typeof commerceRepository.fetchMembershipHistory>> | null>(null);
  const [historyError, setHistoryError] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [pricingError, setPricingError] = useState(false);
  const [visibleHistory, setVisibleHistory] = useState(8);
  const historyEpoch = useRef(0);
  const checkoutLock = useRef(false);
  const historyRefreshInFlight = useRef(false);
  const cloud = isSupabaseConfigured();
  const userId = authUser?.id;
  const historyForUser = history?.entitlement.userId === userId ? history : null;
  const refreshHistory = useCallback(async () => {
    if (!cloud || !userId) return;
    const epoch = ++historyEpoch.current;
    historyRefreshInFlight.current = true;
    setHistoryLoading(true);
    setHistoryError(false);
    try {
      const snapshot = await commerceRepository.fetchMembershipHistory(userId);
      if (historyEpoch.current !== epoch || useAuthStore.getState().user?.id !== userId) return;
      setHistory(snapshot);
      useMembershipStore.getState().setMembershipRecord(snapshot.entitlement);
    } catch {
      if (historyEpoch.current === epoch && useAuthStore.getState().user?.id === userId) setHistoryError(true);
    } finally {
      if (historyEpoch.current === epoch) {
        historyRefreshInFlight.current = false;
        if (useAuthStore.getState().user?.id === userId) setHistoryLoading(false);
      }
    }
  }, [cloud, userId]);
  useEffect(() => {
    setHistory(null);
    setHistoryError(false);
    setHistoryLoading(false);
    setVisibleHistory(8);
    void refreshHistory();
    return () => { historyEpoch.current++; historyRefreshInFlight.current = false; };
  }, [refreshHistory]);
  useEffect(() => {
    if (!cloud || !userId) return;
    const refreshWhenIdle = () => { if (!historyRefreshInFlight.current && !checkoutLock.current && document.visibilityState !== 'hidden') void refreshHistory(); };
    const timer = window.setInterval(refreshWhenIdle, 30000);
    window.addEventListener('focus', refreshWhenIdle);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refreshWhenIdle); };
  }, [cloud, userId, refreshHistory]);
  const membershipKnown = !cloud || Boolean(historyForUser);
  const shownRecord = cloud ? historyForUser?.entitlement : membershipRecord;
  const isPro = cloud ? resolveEffectiveTierFromRecord(shownRecord) === 'pro' : entitlements.isPro;
  const expiry = cloud ? shownRecord?.expiresAt ?? null : entitlements.expiresAt;

  const isDevSandboxAvailable = isDevMembershipOverrideAllowed();

  useEffect(() => {
    if (!isHydrated || (cloud && userId && activeUserId !== userId)) {
      void hydrateCommerce(authUser?.id, authUser?.fullName).catch(() => setPricingError(true));
    }
  }, [isHydrated, hydrateCommerce, authUser?.id, authUser?.fullName, cloud, userId, activeUserId]);

  const { regionCode, currency } = useMemo(
    () => resolveRegionFromCountry(selectedBillingCountry),
    [selectedBillingCountry],
  );

  const evaluatedPlans = useMemo(() => {
    return [...plans]
      .filter((p) => p.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .flatMap((plan) => {
        const price =
          prices.find(
            (pr) =>
              pr.planCode === plan.code &&
              pr.regionCode === regionCode &&
              pr.currency === currency && pr.isActive,
          );
        if (!price) return [];
        return [evaluatePlanPricing({
          plan,
          price,
          priceHistory,
          promotions,
        })];
      });
  }, [plans, prices, priceHistory, promotions, regionCode, currency]);

  useEffect(() => {
    let active = true;
    setSummary(null);
    setPricingError(false);
    if (cloud && (!userId || activeUserId !== userId)) return;
    void getCheckoutSummary({
      planCode: selectedPlanCode,
      couponCode: appliedCouponCode,
    }).then((res) => {
      if (!active) return;
      setSummary(res.summary);
      setCouponValidation(res.couponValidation);
    }).catch(() => { if (active) setPricingError(true); });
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
    cloud, userId, activeUserId,
  ]);

  const remainingDays = useMemo(() => {
    if (!isPro || !expiry || !Number.isFinite(Date.parse(expiry))) return null;
    const diffMs = Date.parse(expiry) - Date.now();
    return Math.max(0, Math.ceil(diffMs / 86_400_000));
  }, [isPro, expiry]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = couponInput.trim();
    if (!trimmed) return;
    let res;
    try {
      res = await getCheckoutSummary({ planCode: selectedPlanCode, couponCode: trimmed });
    } catch {
      notify.error(tr('pricingError'));
      return;
    }
    setSummary(res.summary);
    setCouponValidation(res.couponValidation);
    if (res.couponValidation?.valid) {
      setAppliedCouponCode(res.couponValidation.normalizedCode);
      notify.success(tr('couponApplied', { code: res.couponValidation.normalizedCode }));
    } else {
      setAppliedCouponCode(null);
      notify.error(tr('couponInvalid'));
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setCouponInput('');
    setCouponValidation(null);
  };

  const handleStartCheckout = async (sandboxSimulate = false) => {
    if (checkoutLock.current || !summary || summary.planCode !== selectedPlanCode || summary.billingCountry !== selectedBillingCountry || (cloud && (!userId || !membershipKnown || historyError))) return;
    checkoutLock.current = true;
    setIsProcessing(true);
    let modalOpened = false;
    const unlock = () => { checkoutLock.current = false; setIsProcessing(false); };
    try {
      const { order, summary: latestSummary, razorpayKeyId } = await createOrderAndCheckout({
        planCode: selectedPlanCode,
        couponCode: appliedCouponCode,
        allowDevSandboxBypass: sandboxSimulate && isDevSandboxAvailable,
      });

      if (latestSummary.finalAmountMinor === 0 && order.status === 'paid') {
        notify.success(tr('paymentSuccess'));
        void refreshHistory();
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
        notify.success(tr('paymentSuccess'));
        setAppliedCouponCode(null);
        setCouponInput('');
        return;
      }

      if (order.gateway === 'razorpay' && order.razorpayOrderId && razorpayKeyId) {
        const Razorpay = await loadRazorpayCheckout();
        if (cloud && useAuthStore.getState().user?.id !== userId) return;
        modalOpened = true;
        new Razorpay({
          key: razorpayKeyId,
          amount: order.finalAmountMinor,
          currency: order.currency,
          name: 'ZUSTUDY',
          description: 'ZUSTUDY Pro Membership',
          order_id: order.razorpayOrderId,
          prefill: { email: authUser?.email ?? undefined },
          modal: { ondismiss: () => { unlock(); void refreshHistory(); } },
          handler: (response) => {
            void (async () => {
              try {
                if (cloud && useAuthStore.getState().user?.id !== userId) return;
                await completeVerifiedOrder({
                  orderId: order.id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  signatureVerified: true,
                });
                notify.success(tr('paymentSuccess'));
                void refreshHistory();
                setAppliedCouponCode(null);
                setCouponInput('');
              } catch {
                notify.error(tr('paymentPending'));
                void refreshHistory();
              } finally { unlock(); }
            })();
          },
        }).open();
        return;
      }
      throw new Error('Secure checkout is not enabled for this plan or region. No payment was started.');
    } catch {
      modalOpened = false;
      notify.error(tr('checkoutError'));
    } finally {
      if (!modalOpened) unlock();
    }
  };

  const userOrders = useMemo(
    () => cloud ? historyForUser?.orders ?? [] : orders.filter((o) => o.userId === activeUserId),
    [cloud, historyForUser, orders, activeUserId],
  );
  const userPeriods = useMemo(
    () => cloud ? historyForUser?.periods ?? [] : membershipPeriods.filter((p) => p.userId === activeUserId),
    [cloud, historyForUser, membershipPeriods, activeUserId],
  );

  const historyRows = [
    ...userOrders.map(ord => {
      const period = userPeriods.find(p => p.orderId === ord.id);
      return { id: 'order-' + ord.id, date: ord.completedAt || ord.createdAt, plan: ord.planCode,
        duration: period?.durationMonths ?? PLAN_DURATION_MONTHS[ord.planCode],
        amount: formatMinorCurrency(ord.finalAmountMinor, ord.currency),
        method: tr(ord.gateway) + (ord.couponCodeSnapshot ? ' · ' + ord.couponCodeSnapshot : ''),
        status: ord.status, start: period?.startsAt, end: period?.endsAt,
        ref: ord.razorpayPaymentId || ord.razorpayOrderId || ord.id };
    }),
    ...userPeriods.filter(p => !p.orderId || !userOrders.some(o => o.id === p.orderId)).map(p => ({
      id: 'period-' + p.id, date: p.createdAt, plan: p.planCode || 'pro_custom', duration: p.durationMonths,
      amount: p.source === 'coin_redemption' ? 'Z-Coins' : tr('granted'), method: tr(p.source),
      status: p.status, start: p.startsAt, end: p.endsAt, ref: p.id,
    })),
  ].sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
  const timeline = userPeriods.filter(p => ['active','extended'].includes(p.status) && Date.parse(p.endsAt) > Date.now())
    .sort((a,b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const estimate = membershipKnown ? computeProPeriodWindow({
    existingTier: isPro ? 'pro' : 'free', existingStatus: shownRecord?.status ?? 'active',
    existingExpiresAt: expiry, durationMonths: PLAN_DURATION_MONTHS[selectedPlanCode],
  }).endsAt : null;
  const statusClass = (status: string) => ['paid','active','extended'].includes(status)
    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : ['failed','refunded','revoked','cancelled','expired'].includes(status)
      ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
      : 'bg-amber-500/10 text-amber-800 dark:text-amber-300';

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
    <PageContainer className="min-w-0 space-y-5 pb-24 sm:space-y-8" data-testid="membership-page">
      {/* Expressive ZUSTUDY 2.0 Pro Hero */}
      <section className="relative isolate overflow-hidden rounded-[2rem] border border-violet-300/40 bg-gradient-to-br from-violet-100 via-white to-amber-100 p-4 shadow-lg dark:from-indigo-950 dark:via-slate-950 dark:to-amber-950/40 sm:p-8 lg:p-10">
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
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
              <ProHeroEmblem />
              <div className="space-y-1.5">
                <p className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">
                  {t('commerce.membership.eyebrow')}
                </p>
                <h1 className="font-display text-2xl font-black leading-[1.12] tracking-tight text-foreground sm:text-4xl">
                  {tr('heading')}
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
            className={cn('min-w-0 rounded-3xl border p-5 shadow-lg backdrop-blur-md lg:col-span-4', isPro ? 'border-amber-400/60 bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/70 dark:to-slate-950' : 'border-border bg-surface/95')}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-foreground-muted">
                {t('commerce.membership.currentStatusTitle')}
              </p>
              {isPro && <ProBadge size="sm" />}
            </div>

            <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
              <span
                data-testid="membership-current-tier"
                className="font-display text-2xl font-black tracking-tight text-foreground"
              >
                {!membershipKnown ? tr(userId ? historyError ? 'statusUnavailable' : 'loading' : 'signIn') : isPro ? t('membership.tier.pro') : t('membership.tier.free')}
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
                  {tr('expiry')}
                </span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {isPro && expiry ? dateLabel(expiry) : membershipKnown ? tr('noExpiry') : '—'}
                </span>
              </div>
              {isPro && shownRecord?.startedAt && (
                <div className="flex items-center justify-between gap-2 text-foreground-soft">
                  <span>{tr('activated')}</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {dateLabel(shownRecord.startedAt)}
                  </span>
                </div>
              )}
              {isPro && shownRecord?.source && (
                <div className="flex items-center justify-between gap-2 text-foreground-soft">
                  <span>{tr('source')}</span>
                  <span className="font-mono text-[11px] uppercase text-primary">
                    {tr(shownRecord.source) || '—'}
                  </span>
                </div>
              )}
            </div>
            {membershipKnown && !isPro && <p className="mt-3 text-sm text-foreground-soft">{tr('freeNote')}</p>}
            {historyError && <p role="status" className="mt-3 text-xs text-foreground-muted">{tr('historyError')}</p>}
            {cloud && userId && <Button type="button" variant="outline" size="sm" className="mt-4 w-full gap-2" disabled={historyLoading} onClick={() => void refreshHistory()}><RefreshCw className={cn('h-4 w-4', historyLoading && 'animate-spin')} />{tr('refresh')}</Button>}
          </div>
        </div>
      </section>
      <section className="min-w-0 rounded-3xl border border-violet-300/50 bg-surface p-4 shadow-card sm:p-6">
        <div className="flex items-start gap-3"><div className="rounded-2xl bg-violet-500/15 p-3 text-violet-600 dark:text-violet-300"><Layers3 className="h-6 w-6"/></div><div><h2 className="font-display text-lg font-black text-foreground">{tr('stackTitle')}</h2><p className="mt-1 text-sm text-foreground-soft">{tr('stackNote')}</p></div></div>
        {isPro && timeline.length > 0 && <div className="mt-5 space-y-2" data-testid="membership-access-timeline"><h3 className="text-xs font-bold uppercase tracking-wide text-foreground-muted">{tr('timeline')}</h3>{timeline.map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background p-3"><div><p className="text-sm font-bold">{tr(p.planCode || 'pro_custom')} · {monthsLabel(p.durationMonths)}</p><p className="text-xs text-foreground-soft">{dateLabel(p.startsAt)} – {dateLabel(p.endsAt)}</p></div><span className="rounded-full bg-violet-500/10 px-2 py-1 text-xs font-bold text-violet-700 dark:text-violet-300">{tr(Date.parse(p.startsAt) > Date.now() ? 'queued' : 'current')}</span></div>)}</div>}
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
              {regionCode === 'IN' ? t('commerce.membership.regionIndia') : t('commerce.membership.regionIntl')}
            </p>
          </div>
        </div>
        <select
          aria-label={t('commerce.membership.billingCountryLabel')}
          data-testid="billing-country-select"
          value={selectedBillingCountry}
          disabled={isProcessing}
          onChange={(e) => setSelectedBillingCountry(e.target.value)}
          className="h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3.5 text-xs font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
        >
          {BILLING_COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code === 'OTHER' ? tr('otherCountry') : new Intl.DisplayNames([locale], { type: 'region' }).of(c.code) || c.label} ({c.currency})
            </option>
          ))}
        </select>
      </section>

      {/* Plan Selector + Checkout Summary Grid */}
      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: 3 Distinct Plan Cards */}
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3 xl:col-span-8">
          {evaluatedPlans.map((item) => {
            const isSelected = selectedPlanCode === item.plan.code;
            const isAnnual = item.plan.code === 'pro_annual';
            const isQuarterly = item.plan.code === 'pro_quarterly';
            const monthlyPrice = evaluatedPlans.find(p => p.plan.code === 'pro_monthly');
            const monthlyEquivalentTotal = (monthlyPrice?.effectiveAmountMinor ?? 0) * item.plan.durationMonths;
            const monthlySavings = monthlyEquivalentTotal - item.effectiveAmountMinor;
            const hasVerifiedDiscount = item.canDisplayStrikeThroughDiscount && (item.compliantDiscountPercent ?? 0) > 0;
            const hasLaunchReference = !hasVerifiedDiscount && item.displayLabelType === 'introductory_launch' && item.price.referenceAmountMinor > item.effectiveAmountMinor;

            return (
              <div
                key={item.plan.code}
                data-testid={`plan-card-${item.plan.code}`}
                onClick={() => { if (!isProcessing) setSelectedPlanCode(item.plan.code); }}
                className={cn(
                  'relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border-2 p-4 transition-all duration-fast hover:shadow-lg sm:p-5',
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
                      {monthsLabel(item.plan.durationMonths)}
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
                    {tr(item.plan.code)}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-foreground-soft">
                    {tr(isAnnual ? 'annualDesc' : isQuarterly ? 'quarterlyDesc' : 'monthlyDesc')}
                  </p>

                  {/* Price display strictly obeying 30-day lowest-price compliance */}
                  <div className="mt-5 space-y-1.5 border-t border-border/80 pt-4">
                    {hasVerifiedDiscount ? (
                      <div className="flex items-center gap-2">
                        <span
                          data-testid={`plan-ref-price-${item.plan.code}`}
                          className="font-mono text-base text-foreground-muted line-through tabular-nums"
                        >
                          {formatMinorCurrency(
                            item.referenceAmountMinor,
                            item.currency,
                          )}
                        </span>
                        <span
                          data-testid={`plan-discount-badge-${item.plan.code}`}
                          className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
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

                    {hasLaunchReference && (
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-foreground-soft" data-testid={`plan-launch-reference-${item.plan.code}`}>
                        <span>{tr('referencePrice')}</span>
                        <strong className="text-sm tabular-nums">{formatMinorCurrency(item.price.referenceAmountMinor, item.currency)}</strong>
                      </p>
                    )}
                    <div
                      data-testid={`plan-offer-price-${item.plan.code}`}
                      className="font-display text-4xl font-black tracking-tight text-foreground tabular-nums"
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

                    {hasVerifiedDiscount && <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{tr('saveAmount', { amount: formatMinorCurrency(item.referenceAmountMinor - item.effectiveAmountMinor, item.currency) })}</p>}
                    {!hasVerifiedDiscount && item.plan.durationMonths > 1 && monthlyPrice && monthlySavings > 0 && (
                      <p className="rounded-xl bg-emerald-500/10 p-2 text-xs font-bold text-emerald-700 dark:text-emerald-300" data-testid={`plan-monthly-savings-${item.plan.code}`}>
                        {tr('saveVsMonthly', { amount: formatMinorCurrency(monthlySavings, item.currency) })}
                      </p>
                    )}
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
                  className="mt-6 min-h-11 w-full whitespace-normal"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isProcessing) setSelectedPlanCode(item.plan.code);
                  }}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{t('commerce.membership.selectedPlan')}</span>
                    </>
                  ) : isPro ? (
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
          className="flex min-w-0 flex-col justify-between rounded-3xl border border-violet-300/50 bg-surface p-4 shadow-lg sm:p-5 xl:col-span-4"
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
                  className="min-w-0 font-mono text-xs uppercase"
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
                  {tr('couponInvalid')}
                </p>
              )}
              {couponValidation?.valid && (
                <p
                  data-testid="checkout-coupon-success"
                  className="text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                >
                  {tr('couponApplied', { code: couponValidation.normalizedCode })} (-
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
                className="flex items-start gap-2 rounded-xl border border-border bg-background/60 p-3 text-xs text-foreground-soft"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{!flags.commerceLiveEnabled ? tr('checkoutComingSoon') : tr('gatewayPaused')}</span>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2.5">
            {estimate && <div className="rounded-xl bg-violet-500/10 p-3 text-sm"><p className="text-xs text-foreground-soft">{tr('nextExpiry')}</p><p className="mt-1 font-bold text-foreground">{dateLabel(estimate)}</p></div>}
            {pricingError && <p role="alert" className="text-xs text-rose-600">{tr('pricingError')}</p>}
            {summary && summary.finalAmountMinor === 0 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                className="w-full"
                disabled={isProcessing || (cloud && (!userId || !membershipKnown || historyError))}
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
                disabled={isProcessing || !summary?.gatewayAvailable || (cloud && (!userId || !membershipKnown || historyError))}
                onClick={() => void handleStartCheckout(false)}
                data-testid="checkout-razorpay-btn"
              >
                <Crown className="h-4 w-4" />
                <span>
                  {summary?.gatewayAvailable
                    ? t('commerce.checkout.payWithRazorpay')
                    : !flags.commerceLiveEnabled ? tr('checkoutComingSoonShort') : t('commerce.checkout.checkoutUnavailable')}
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
      <section className="min-w-0 rounded-3xl border border-border bg-surface p-4 sm:p-6">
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

      <section className="min-w-0 rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-6" data-testid="membership-purchase-history">
        <div className="flex items-center gap-2"><Receipt className="h-5 w-5 text-primary"/><h2 className="font-display text-lg font-black">{t('commerce.checkout.historyTitle')}</h2></div>
        <p className="mt-1 text-xs text-foreground-soft">{tr('historyNote')}</p>
        {cloud && !userId ? <p className="mt-4 text-sm">{tr('signIn')}</p> : historyError ? <p className="mt-4 text-sm text-foreground-muted">{tr('historyUnavailable')}</p> : cloud && !historyForUser ? <p className="mt-4 text-sm">{tr('loading')}</p> : historyRows.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm">{t('commerce.checkout.historyEmpty')}</p> : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {historyRows.slice(0,visibleHistory).map(row => <article key={row.id} className="min-w-0 rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold text-foreground">{tr(row.plan)}</p><p className="text-xs text-foreground-muted">{dateLabel(row.date)} · {monthsLabel(row.duration)}</p></div><span className={cn('rounded-full px-2.5 py-1 text-xs font-bold', statusClass(row.status))}>{tr(row.status)}</span></div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-foreground-soft">{row.method}</span><strong className="text-lg tabular-nums">{row.amount}</strong></div>
              {row.start && row.end && <div className="mt-3 rounded-xl bg-surface p-2.5"><p className="text-xs text-foreground-muted">{tr('window')}</p><p className="text-sm font-semibold">{dateLabel(row.start)} – {dateLabel(row.end)}</p></div>}
              <p className="mt-3 break-all border-t border-border pt-2 text-[11px] text-foreground-muted">{tr('reference')}: {row.ref}</p>
            </article>)}
          </div>
        )}
        {historyRows.length > 8 && <Button variant="outline" className="mt-4 w-full" onClick={() => setVisibleHistory(n => n >= historyRows.length ? 8 : n + 8)}>{tr(visibleHistory >= historyRows.length ? 'showLess' : 'showMore')}</Button>}
      </section>

      {/* FAQ */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-extrabold tracking-tight text-foreground">
          {t('commerce.faq.title')}
        </h2>
        <div className="mt-4 space-y-2">
          {faqItems.map((item) => (
            <details key={item.q} name="membership-faq" className="group rounded-2xl border border-border bg-background/60 open:border-primary/40">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-primary transition-transform group-open:rotate-180"/>
              </summary>
              <p className="border-t border-border/60 px-4 py-3 text-sm leading-relaxed text-foreground-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </PageContainer>
  );
};

export default MembershipPage;
