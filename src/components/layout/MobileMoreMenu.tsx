import { Menu, X } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { useAdminStore } from '@/store/useAdminStore';
import { cn } from '@/lib/utils/cn';

export function MobileMoreMenu() {
  const { t } = useTranslation();
  const location = useLocation();
  const isAdmin = useAdminStore((s) => s.isAdmin);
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
        className="w-64 max-w-[76vw] gap-3 overflow-y-auto rounded-l-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:w-72 sm:p-5"
      >
        <div className="flex flex-col gap-1 pr-8">
          <DrawerTitle className="px-3 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            {t('shell.sidebar.mainSection')}
          </DrawerTitle>
        </div>

        <nav aria-label={t('shell.sidebar.mainSection')} className="flex flex-col gap-1">
          {renderNavList(primaryNavItems)}

          <Separator className="my-2" />

          <span className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            {t('shell.sidebar.secondarySection')}
          </span>

          {renderNavList(secondaryItems)}

          <Separator className="my-2" />

          {renderNavList(footerNavItems)}
        </nav>
        <PWAInstallButton variant="outline" className="mt-auto w-full justify-center sm:hidden" />
      </DrawerContent>
    </Drawer>
  );
}
