import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Crown,
  Gift,
  Info,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { ReferralCard } from '@/components/commerce/ReferralCard';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, buttonVariants } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import type { ZCoinTransactionType } from '@/services/commerce/commerceTypes';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommerceStore } from '@/store/useCommerceStore';

const PAGE_SIZE = 12;

export const WalletPage: React.FC = () => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const authUser = useAuthStore((s) => s.user);
  const isHydrated = useCommerceStore((s) => s.isHydrated);
  const hydrateCommerce = useCommerceStore((s) => s.hydrateCommerce);
  const wallet = useCommerceStore((s) => s.wallet);
  const coinLedger = useCommerceStore((s) => s.coinLedger);
  const coinRewardConfigs = useCommerceStore((s) => s.coinRewardConfigs);

  const [typeFilter, setTypeFilter] = useState<'all' | ZCoinTransactionType>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [displayBalance, setDisplayBalance] = useState(wallet.balance);

  useEffect(() => {
    if (!isHydrated) {
      void hydrateCommerce(authUser?.id, authUser?.fullName);
    }
  }, [isHydrated, hydrateCommerce, authUser?.id, authUser?.fullName]);

  // Smooth count-up animation for balance (instant in reduced-motion or test environments)
  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined' || !window.requestAnimationFrame) {
      setDisplayBalance(wallet.balance);
      return;
    }
    const startVal = displayBalance;
    const endVal = wallet.balance;
    if (startVal === endVal) return;

    const duration = 380;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayBalance(Math.round(startVal + (endVal - startVal) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.balance, prefersReducedMotion]);

  const getRewardValue = (key: string, fallback: number) =>
    coinRewardConfigs.find((c) => c.rewardKey === key)?.coinAmount ?? fallback;

  const submissionCoins = getRewardValue('weekly_league_submission', 10);
  const top10Coins = getRewardValue('weekly_league_rank_3_to_10', 100);
  const rank2Coins = getRewardValue('weekly_league_rank_2', 300);
  const rank1Coins = getRewardValue('weekly_league_rank_1', 700);

  const earnOpportunities = [
    {
      title: 'Welcome Signup Bonus',
      amount: `+${getRewardValue('signup_bonus', 200)}`,
      detail: 'Awarded automatically once when you create your ZUSTUDY account.',
      icon: Gift,
      accent: 'from-violet-500/15 to-indigo-500/10 border-violet-500/25',
    },
    {
      title: 'Qualified Friend Referral',
      amount: `+${getRewardValue('referral_inviter_reward', 300)}`,
      detail: 'Earned when an invited friend verifies email, finishes onboarding, and studies.',
      icon: Users,
      accent: 'from-cyan-500/15 to-blue-500/10 border-cyan-500/25',
    },
    {
      title: 'First League Milestone',
      amount: `+${getRewardValue('first_league_participation', 50)}`,
      detail: 'One-time global bonus on your very first Weekly or Biweekly League entry.',
      icon: Sparkles,
      accent: 'from-pink-500/15 to-purple-500/10 border-pink-500/25',
    },
    {
      title: 'Weekly & Biweekly Leagues',
      amount: `+${submissionCoins} to +${rank1Coins}`,
      detail: 'Compete fairly every cycle and earn tiered rank payouts.',
      icon: Trophy,
      accent: 'from-amber-500/15 to-orange-500/10 border-amber-500/25',
    },
  ];

  const filteredLedger = useMemo(() => {
    if (typeFilter === 'all') return coinLedger;
    return coinLedger.filter((entry) => entry.transactionType === typeFilter);
  }, [coinLedger, typeFilter]);

  const visibleLedger = useMemo(
    () => filteredLedger.slice(0, visibleCount),
    [filteredLedger, visibleCount],
  );

  return (
    <PageContainer className="space-y-6 pb-16" data-testid="wallet-page">
      {/* Personal Reward Vault Hero */}
      <section className="surface-vault relative overflow-hidden rounded-3xl border border-amber-500/30 p-6 shadow-md sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">
              <ZCoinIcon size={20} />
              <span>{t('commerce.wallet.eyebrow')}</span>
            </div>
            <h1 className="font-display text-2xl font-black tracking-tight text-foreground sm:text-4xl">
              {t('commerce.wallet.title')}
            </h1>
            <p className="text-sm leading-relaxed text-foreground-soft">
              {t('commerce.wallet.subtitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={ROUTES.rewardsShop}
                className={cn(
                  buttonVariants({ variant: 'primary', size: 'sm' }),
                  'whitespace-nowrap',
                )}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{t('commerce.wallet.openShopCta')}</span>
              </Link>
              <Link
                to={ROUTES.membership}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'whitespace-nowrap',
                )}
              >
                <Crown className="h-4 w-4 text-amber-500" />
                <span>{t('commerce.wallet.exploreProCta')}</span>
              </Link>
              <Link
                to={ROUTES.practice}
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'sm' }),
                  'whitespace-nowrap',
                )}
              >
                <Trophy className="h-4 w-4 text-primary" />
                <span>Compete in Leagues</span>
              </Link>
            </div>
          </div>

          {/* Vault Balance Card */}
          <div className="rounded-2xl border border-amber-500/30 bg-surface/95 p-5 shadow-card backdrop-blur-md sm:min-w-[360px]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-foreground-muted">
                  {t('commerce.wallet.availableBalance')}
                </p>
                <div
                  data-testid="wallet-balance-value"
                  className="mt-1.5 flex items-center gap-2.5 font-mono text-4xl font-black tracking-tight tabular-nums text-amber-600 dark:text-amber-300"
                >
                  <ZCoinIcon size={34} />
                  <span>{displayBalance.toLocaleString()}</span>
                </div>
              </div>
              <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-foreground-muted">
                Z-Coins
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
                  {t('commerce.wallet.lifetimeEarned')}
                </p>
                <p className="mt-0.5 font-mono text-base font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                  +{wallet.lifetimeEarned.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
                  {t('commerce.wallet.lifetimeSpent')}
                </p>
                <p className="mt-0.5 font-mono text-base font-black tabular-nums text-foreground">
                  {wallet.lifetimeSpent.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative mt-5 flex items-start gap-2 rounded-xl border border-border bg-surface/75 p-3 text-xs text-foreground-soft">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>{t('commerce.wallet.nonCashNotice')}</span>
        </div>
      </section>

      {/* Ways to Earn Z-Coins + League Tier Visual Breakdown */}
      <section className="rounded-2xl border border-border bg-surface p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold tracking-tight text-foreground">
            {t('commerce.wallet.howToEarnTitle')}
          </h2>
          <span className="font-mono text-[11px] font-bold text-foreground-muted">
            Separate from XP · Never expires
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {earnOpportunities.map((opp) => {
            const Icon = opp.icon;
            return (
              <div
                key={opp.title}
                className={cn(
                  'rounded-2xl border bg-gradient-to-br p-4 transition-transform duration-fast hover:-translate-y-0.5',
                  opp.accent,
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface/90 text-primary shadow-xs">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="flex items-center gap-1 font-mono text-xs font-black tabular-nums text-amber-700 dark:text-amber-300">
                    <ZCoinIcon size={15} />
                    {opp.amount}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-sm font-extrabold text-foreground">
                  {opp.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-foreground-soft">
                  {opp.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* League Reward Tier Breakdown Strip */}
        <div className="rounded-xl border border-border bg-background/60 p-4">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-foreground-muted">
            Weekly & Biweekly League Payout Ladder
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { tier: 'Valid Submission', coins: submissionCoins, tone: 'text-foreground' },
              { tier: 'Top 10 Finish (#3-#10)', coins: top10Coins, tone: 'text-cyan-600 dark:text-cyan-300' },
              { tier: 'Runner-Up (2nd Place)', coins: rank2Coins, tone: 'text-violet-600 dark:text-violet-300' },
              { tier: 'Champion (1st Place)', coins: rank1Coins, tone: 'text-amber-600 dark:text-amber-300' },
            ].map((row) => (
              <div
                key={row.tier}
                className="flex flex-col justify-between rounded-lg border border-border bg-surface p-3"
              >
                <span className="text-[11px] font-semibold text-foreground-soft">
                  {row.tier}
                </span>
                <span
                  className={cn(
                    'mt-1.5 flex items-center gap-1 font-mono text-base font-black tabular-nums',
                    row.tone,
                  )}
                >
                  <ZCoinIcon size={15} />+{row.coins}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Referral Section */}
      <ReferralCard />

      {/* Immutable Transaction Ledger */}
      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-extrabold tracking-tight text-foreground">
              {t('commerce.wallet.ledgerTitle')}
            </h2>
            <p className="text-xs text-foreground-muted">
              Showing {visibleLedger.length} of {filteredLedger.length} immutable entries
            </p>
          </div>
          <select
            aria-label="Filter transactions"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | ZCoinTransactionType);
              setVisibleCount(PAGE_SIZE);
            }}
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-bold text-foreground"
          >
            <option value="all">All Transaction Types</option>
            <option value="signup_bonus">Signup Bonus</option>
            <option value="referral_reward">Referral Reward</option>
            <option value="first_league_participation">First League Bonus</option>
            <option value="league_submission_reward">League Submission</option>
            <option value="league_rank_reward">League Rank Bonus</option>
            <option value="cosmetic_redemption">Cosmetic Redemption</option>
            <option value="pro_subscription_redemption">Pro Redemption</option>
            <option value="admin_adjustment">Admin Adjustment</option>
          </select>
        </div>

        {filteredLedger.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-xs text-foreground-muted">
            {t('commerce.wallet.ledgerEmpty')}
          </div>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs" data-testid="wallet-ledger-table">
                <thead>
                  <tr className="border-b border-border bg-surface-elevated text-[11px] font-bold uppercase text-foreground-muted">
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5 text-right">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleLedger.map((entry) => {
                    const isCredit = entry.amount > 0;
                    return (
                      <tr key={entry.id} className="hover:bg-surface-hover/50">
                        <td className="px-4 py-2.5 font-mono tabular-nums text-foreground-soft whitespace-nowrap">
                          {new Date(entry.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-foreground">
                          {entry.description}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[11px] text-foreground-muted">
                          {entry.transactionType}
                        </td>
                        <td
                          className={cn(
                            'px-4 py-2.5 text-right font-mono font-extrabold tabular-nums whitespace-nowrap',
                            isCredit
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-foreground-soft',
                          )}
                        >
                          <span className="inline-flex items-center gap-1">
                            {isCredit ? (
                              <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5 text-foreground-muted" />
                            )}
                            {isCredit ? `+${entry.amount}` : entry.amount}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-foreground">
                          {entry.balanceAfter.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredLedger.length > visibleCount && (
              <div className="mt-4 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  {t('commerce.wallet.loadMore')}
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </PageContainer>
  );
};

export default WalletPage;
