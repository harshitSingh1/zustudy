import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useMembershipStore } from '@/store/useMembershipStore';

interface ZustudyRewardsMenuProps {
  onOpenTour: () => void;
  className?: string;
}

function RewardsEmblemMini({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.2L14.9 8.2L21.5 9.1L16.7 13.7L17.9 20.2L12 17.1L6.1 20.2L7.3 13.7L2.5 9.1L9.1 8.2L12 2.2Z"
        fill={`url(#${id}-g)`}
        stroke="#FEF3C7"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11.5" r="2.2" fill="#1E1B4B" />
    </svg>
  );
}

function ProCrownArtwork() {
  const id = useId();
  return (
    <svg width="38" height="38" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`${id}-bg`} x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="58%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`${id}-cr`} x1="12" y1="13" x2="32" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="40" height="40" rx="13" fill={`url(#${id}-bg)`} />
      <rect x="2.75" y="2.75" width="38.5" height="38.5" rx="12.25" stroke="#FEF3C7" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M11.5 29L13.5 17.5L18.8 22.4L22 14.5L25.2 22.4L30.5 17.5L32.5 29H11.5Z"
        fill={`url(#${id}-cr)`}
        stroke="#451A03"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="12.5" y="30.5" width="19" height="2.6" rx="1.3" fill="#FEF3C7" />
      <circle cx="22" cy="13.2" r="1.9" fill="#FEF08A" />
    </svg>
  );
}

function RewardsChestArtwork() {
  const id = useId();
  return (
    <svg width="38" height="38" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`${id}-bg`} x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id={`${id}-box`} x1="10" y1="18" x2="34" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="40" height="40" rx="13" fill={`url(#${id}-bg)`} />
      <rect x="11" y="19" width="22" height="14" rx="3.5" fill={`url(#${id}-box)`} stroke="#4C1D95" strokeWidth="1.4" />
      <rect x="9.5" y="14.5" width="25" height="6.2" rx="2.4" fill="#FEF3C7" stroke="#4C1D95" strokeWidth="1.3" />
      <rect x="19.6" y="14.5" width="4.8" height="18.5" fill="#7C3AED" />
      <path d="M22 14.5C19 10.5 14 10.8 14.6 14.5H22Z" fill="#FDE68A" stroke="#4C1D95" strokeWidth="1.2" />
      <path d="M22 14.5C25 10.5 30 10.8 29.4 14.5H22Z" fill="#FDE68A" stroke="#4C1D95" strokeWidth="1.2" />
    </svg>
  );
}

function ExploreCompassArtwork() {
  const id = useId();
  return (
    <svg width="38" height="38" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`${id}-bg`} x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="40" height="40" rx="13" fill={`url(#${id}-bg)`} />
      <circle cx="22" cy="22" r="11.5" fill="#0F172A" fillOpacity="0.28" stroke="#E0F2FE" strokeWidth="1.8" />
      <polygon points="22,12.5 25.2,22 22,20.2 18.8,22" fill="#FEF08A" />
      <polygon points="22,31.5 25.2,22 22,23.8 18.8,22" fill="#BAE6FD" />
      <circle cx="22" cy="22" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}

export const ZustudyRewardsMenu: React.FC<ZustudyRewardsMenuProps> = ({
  onOpenTour,
  className,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const isHydrated = useCommerceStore((s) => s.isHydrated);
  const hydrateCommerce = useCommerceStore((s) => s.hydrateCommerce);
  const walletBalance = useCommerceStore((s) => s.wallet.balance);
  const isPro = useMembershipStore((s) => s.isPro());

  useEffect(() => {
    if (!isHydrated) {
      void hydrateCommerce().catch((error: unknown) => {
        console.warn('[commerce] Unable to hydrate rewards menu:', error);
      });
    }
  }, [isHydrated, hydrateCommerce]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleNavigate = (route: string) => {
    setOpen(false);
    navigate(route);
  };

  const handleTourClick = () => {
    setOpen(false);
    onOpenTour();
  };

  const isCommerceRoute =
    location.pathname.startsWith(ROUTES.membership) ||
    location.pathname.startsWith(ROUTES.wallet) ||
    location.pathname.startsWith(ROUTES.rewardsShop);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        data-testid="zustudy-rewards-menu-trigger"
        data-tour-target="header.tour-trigger"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-extrabold tracking-tight transition-all duration-fast ease-standard sm:px-3',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          open || isCommerceRoute
            ? 'border-primary/45 bg-primary/12 text-foreground shadow-sm'
            : 'border-border bg-surface text-foreground hover:border-primary/35 hover:bg-surface-hover',
        )}
      >
        <RewardsEmblemMini />
        <span className="hidden sm:inline">{t('nav.rewardsMenu')}</span>
        <span className="hidden md:inline-flex items-center gap-1 border-l border-border/80 pl-1.5 font-mono text-[11px] font-bold tabular-nums text-amber-600 dark:text-amber-300">
          <ZCoinIcon size={14} />
          {walletBalance.toLocaleString()}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-3.5 text-foreground-muted transition-transform duration-fast',
            open && 'rotate-180 text-primary',
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label={t('nav.rewardsMenu')}
            data-testid="zustudy-rewards-menu-popover"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-[calc(100%+10px)] z-50 w-[336px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-surface p-3 shadow-elevated sm:w-[410px] sm:p-3.5"
          >
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <RewardsEmblemMini className="h-4 w-4" />
                <span className="font-display text-xs font-extrabold tracking-tight text-foreground">
                  {t('nav.rewardsMenu')}
                </span>
              </div>
              <span className="font-mono text-[11px] font-bold tabular-nums text-foreground-muted">
                {isPro ? 'Pro Active' : 'Free Tier'} · {walletBalance.toLocaleString()} ZC
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* 1. ZUSTUDY Pro */}
              <button
                type="button"
                data-testid="rewards-menu-pro"
                onClick={() => handleNavigate(ROUTES.membership)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-violet-500/35 bg-gradient-to-br from-violet-600/15 via-indigo-600/12 to-amber-500/15 p-3 text-left transition-all duration-fast hover:-translate-y-0.5 hover:border-violet-500/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-start justify-between gap-2">
                  <ProCrownArtwork />
                  {isPro && (
                    <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                      PRO
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  <p className="font-display text-sm font-extrabold tracking-tight text-foreground group-hover:text-primary">
                    {t('nav.membership')}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-foreground-soft">
                    {t('nav.rewardsMenuProDesc')}
                  </p>
                </div>
              </button>

              {/* 2. Z-Coin Wallet */}
              <button
                type="button"
                data-testid="rewards-menu-wallet"
                onClick={() => handleNavigate(ROUTES.wallet)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-amber-500/35 bg-gradient-to-br from-amber-500/15 via-orange-500/8 to-indigo-500/10 p-3 text-left transition-all duration-fast hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[13px] bg-gradient-to-br from-amber-500/20 to-indigo-600/20 border border-amber-500/30">
                    <ZCoinIcon size={26} />
                  </div>
                </div>
                <div className="mt-3">
                  <p className="font-display text-sm font-extrabold tracking-tight text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-300">
                    {t('nav.rewardsMenuWalletLabel')}
                  </p>
                  <p
                    data-testid="rewards-menu-wallet-balance"
                    className="mt-0.5 font-mono text-sm font-black tabular-nums text-amber-700 dark:text-amber-300"
                  >
                    {walletBalance.toLocaleString()} Z-Coins
                  </p>
                </div>
              </button>

              {/* 3. Rewards Shop */}
              <button
                type="button"
                data-testid="rewards-menu-shop"
                onClick={() => handleNavigate(ROUTES.rewardsShop)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-pink-500/30 bg-gradient-to-br from-pink-500/12 via-purple-500/10 to-surface-elevated p-3 text-left transition-all duration-fast hover:-translate-y-0.5 hover:border-pink-500/55 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <RewardsChestArtwork />
                <div className="mt-3">
                  <p className="font-display text-sm font-extrabold tracking-tight text-foreground group-hover:text-pink-600 dark:group-hover:text-pink-300">
                    {t('nav.rewardsShop')}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-foreground-soft">
                    {t('nav.rewardsMenuShopDesc')}
                  </p>
                </div>
              </button>

              {/* 4. Explore ZUSTUDY (Website Tour) */}
              <button
                type="button"
                data-testid="rewards-menu-tour"
                onClick={handleTourClick}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/12 via-blue-500/10 to-surface-elevated p-3 text-left transition-all duration-fast hover:-translate-y-0.5 hover:border-cyan-500/55 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ExploreCompassArtwork />
                <div className="mt-3">
                  <p className="font-display text-sm font-extrabold tracking-tight text-foreground group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                    {t('nav.rewardsMenuTourLabel')}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-foreground-soft">
                    {t('nav.rewardsMenuTourDesc')}
                  </p>
                </div>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
