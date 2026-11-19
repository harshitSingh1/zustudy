import React, { useMemo, useState } from 'react';
import { Check, Copy, Link2, Share2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import { useTranslation } from '@/hooks/useTranslation';
import {
  buildReferralShareLink,
  summarizeUserReferrals,
} from '@/services/commerce/referralEngine';
import { useCommerceStore } from '@/store/useCommerceStore';
import { ZCoinIcon } from './ZCoinIcon';

export const ReferralCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { t } = useTranslation();
  const activeUserId = useCommerceStore((s) => s.activeUserId);
  const referralCode = useCommerceStore((s) => s.referralCode);
  const referralAttributions = useCommerceStore((s) => s.referralAttributions);
  const coinRewardConfigs = useCommerceStore((s) => s.coinRewardConfigs);

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const rewardAmount = useMemo(() => {
    const cfg = coinRewardConfigs.find(
      (c) => c.rewardKey === 'referral_inviter_reward',
    );
    return cfg?.coinAmount ?? 300;
  }, [coinRewardConfigs]);

  const codeText = referralCode?.referralCode ?? 'ZUSTUDY';
  const shareUrl = useMemo(() => buildReferralShareLink(codeText), [codeText]);

  const stats = useMemo(
    () => summarizeUserReferrals(activeUserId, referralAttributions, rewardAmount),
    [activeUserId, referralAttributions, rewardAmount],
  );

  const myInvites = useMemo(
    () => referralAttributions.filter((a) => a.inviterUserId === activeUserId),
    [activeUserId, referralAttributions],
  );

  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(codeText);
      }
      setCopiedCode(true);
      notify.success(`Referral code ${codeText} copied.`);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      notify.info(`Referral code: ${codeText}`);
    }
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopiedLink(true);
      notify.success('Referral invite link copied to clipboard.');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      notify.info(`Invite link: ${shareUrl}`);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on ZUSTUDY',
          text: `Study together on ZUSTUDY. Sign up with my referral code ${codeText} and start with +200 Z-Coins.`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unavailable
      }
    }
    await handleCopyLink();
  };

  return (
    <section
      data-testid="referral-card"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
            <Users className="h-4 w-4" />
            <span>Referral Program</span>
          </div>
          <h2 className="font-display text-lg font-black tracking-tight text-foreground sm:text-xl">
            {t('commerce.referral.title')}
          </h2>
          <p className="text-xs leading-relaxed text-foreground-soft sm:text-sm">
            {t('commerce.referral.subtitle')}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.06] to-surface-elevated p-4 sm:min-w-[330px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-foreground-muted">
              {t('commerce.referral.yourCode')}
            </span>
            <span className="flex items-center gap-1 font-mono text-xs font-black text-amber-600 dark:text-amber-300">
              <ZCoinIcon size={14} />+{rewardAmount} / friend
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2">
            <code
              data-testid="referral-code-value"
              className="font-mono text-base font-black tracking-wider text-foreground"
            >
              {codeText}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => void handleCopyCode()}
              data-testid="referral-copy-code-btn"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{t('commerce.referral.copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t('commerce.referral.copyCode')}</span>
                </>
              )}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="flex-1"
              onClick={() => void handleCopyLink()}
              data-testid="referral-copy-btn"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>{t('commerce.referral.copied')}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>{t('commerce.referral.copyLink')}</span>
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="xs"
              className="flex-1"
              onClick={() => void handleShare()}
              data-testid="referral-share-btn"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{t('commerce.referral.share')}</span>
            </Button>
          </div>

          <p className="truncate font-mono text-[11px] text-foreground-muted">
            {shareUrl}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
        <div className="rounded-xl border border-border bg-background/50 p-3">
          <p className="text-[11px] font-semibold text-foreground-muted">
            {t('commerce.referral.statReferred')}
          </p>
          <p className="mt-0.5 font-mono text-xl font-black tabular-nums text-foreground">
            {stats.totalReferred}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/50 p-3">
          <p className="text-[11px] font-semibold text-foreground-muted">
            {t('commerce.referral.statRewarded')}
          </p>
          <p className="mt-0.5 font-mono text-xl font-black tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.rewardedCount}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/50 p-3">
          <p className="text-[11px] font-semibold text-foreground-muted">
            {t('commerce.referral.statCoinsEarned')}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xl font-black tabular-nums text-amber-600 dark:text-amber-300">
            <ZCoinIcon size={18} />
            <span>{stats.totalCoinsEarned.toLocaleString()}</span>
          </p>
        </div>
      </div>

      {!compact && (
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground-soft">
            {t('commerce.referral.listTitle')}
          </h3>
          {myInvites.length === 0 ? (
            <p className="mt-2 text-xs text-foreground-muted">
              {t('commerce.referral.listEmpty')}
            </p>
          ) : (
            <div className="mt-2.5 divide-y divide-border rounded-xl border border-border">
              {myInvites.map((attr) => (
                <div
                  key={attr.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-foreground">
                      {attr.inviteeLabel || attr.inviteeUserId}
                    </span>
                    <span className="ml-2 text-[11px] text-foreground-muted">
                      {new Date(attr.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-foreground-muted">
                      {attr.emailVerified ? 'Verified' : 'Unverified'} /{' '}
                      {attr.onboardingCompleted ? 'Onboarded' : 'Onboarding'} /{' '}
                      {attr.studyActivityCompleted ? 'Active' : 'No study yet'}
                    </span>
                    <span
                      className={
                        attr.status === 'rewarded'
                          ? 'font-bold text-emerald-600 dark:text-emerald-400'
                          : attr.status === 'rejected'
                            ? 'font-bold text-red-600 dark:text-red-400'
                            : 'font-bold text-amber-600 dark:text-amber-400'
                      }
                    >
                      {attr.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
