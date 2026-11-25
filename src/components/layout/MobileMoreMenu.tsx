import { Compass, Crown, Gift, Menu, X } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ZCoinIcon } from '@/components/commerce/ZCoinIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import {
  adminNavItem,
  footerNavItems,
  isNavItemActive,
  primaryNavItems,
  secondaryNavItems,
  type NavItem,
} from '@/app/navigation';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';
import { useCommerceStore } from '@/store/useCommerceStore';
import { cn } from '@/lib/utils/cn';

export function MobileMoreMenu() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const walletBalance = useCommerceStore((s) => s.wallet.balance);
  const [open, setOpen] = useState(false);

  const secondaryItems = useMemo(() => {
    if (isAdmin) {
      return [...secondaryNavItems, adminNavItem];
    }
    return secondaryNavItems;
  }, [isAdmin]);

  function renderNavList(items: NavItem[]) {
    return items.map((item) => {
      const Icon: LucideIcon = item.icon;
      const active = isNavItemActive(location.pathname, item);
      const label = t(item.labelKey);

      return (
        <NavLink
          key={item.route}
          to={item.route}
          onClick={() => setOpen(false)}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-micro ease-standard',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            active
              ? 'bg-primary/12 text-primary font-semibold'
              : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
          )}
        >
          <Icon aria-hidden="true" className="size-5 shrink-0" />
          <span className="truncate">{label}</span>
        </NavLink>
      );
    });
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-foreground-soft hover:text-foreground lg:hidden"
          aria-label={t('shell.mobile.moreMenu')}
          aria-expanded={open}
          aria-controls="mobile-more-drawer"
          data-testid="mobile-more-menu-trigger"
        >
          {open ? (
            <X aria-hidden="true" className="size-5" />
          ) : (
            <Menu aria-hidden="true" className="size-5" />
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent
        id="mobile-more-drawer"
        side="right"
        aria-describedby={undefined}
        className="w-72 max-w-[88vw] gap-3 overflow-y-auto overscroll-contain rounded-l-2xl p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:w-80 sm:p-5"
      >
        <div className="flex flex-col gap-1 pr-8">
          <DrawerTitle className="px-1 text-xs font-extrabold uppercase tracking-wider text-foreground-subtle">
            {t('nav.rewardsMenu')}
          </DrawerTitle>
        </div>

        {/* 2x2 ZUSTUDY Rewards Mobile Quick Hub */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(ROUTES.membership);
            }}
            className="flex flex-col gap-1.5 rounded-xl border border-violet-500/30 bg-gradient-to-br from-violet-600/15 to-amber-500/12 p-2.5 text-left"
          >
            <Crown className="size-4 text-amber-500" />
            <span className="text-xs font-extrabold text-foreground">
              {t('nav.membership')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(ROUTES.wallet);
            }}
            className="flex flex-col gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-left"
          >
            <ZCoinIcon size={18} />
            <span className="font-mono text-xs font-black tabular-nums text-amber-700 dark:text-amber-300">
              {walletBalance.toLocaleString()} ZC
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(ROUTES.rewardsShop);
            }}
            className="flex flex-col gap-1.5 rounded-xl border border-pink-500/30 bg-pink-500/10 p-2.5 text-left"
          >
            <Gift className="size-4 text-pink-500" />
            <span className="text-xs font-extrabold text-foreground">
              {t('nav.rewardsShop')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(ROUTES.tour);
            }}
            className="flex flex-col gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-2.5 text-left"
          >
            <Compass className="size-4 text-cyan-500" />
            <span className="text-xs font-extrabold text-foreground">
              {t('nav.rewardsMenuTourLabel')}
            </span>
          </button>
        </div>

        <Separator className="my-1" />

        <nav aria-label={t('shell.sidebar.mainSection')} className="flex flex-col gap-1">
          <span className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            {t('shell.sidebar.mainSection')}
          </span>
          {renderNavList(primaryNavItems)}

          <Separator className="my-2" />

          <span className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            {t('shell.sidebar.secondarySection')}
          </span>

          {renderNavList(secondaryItems)}

          <Separator className="my-2" />

          {renderNavList(footerNavItems)}
        </nav>
        <PWAInstallButton variant="outline" className="mt-auto min-h-11 w-full justify-center lg:hidden" />
      </DrawerContent>
    </Drawer>
  );
}
