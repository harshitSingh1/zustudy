import { MoreHorizontal } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { isNavItemActive, mobileMoreNavItems } from '@/app/navigation';
import { cn } from '@/lib/utils/cn';

export function MobileMoreMenu() {
  const { t } = useTranslation();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-foreground-soft hover:text-foreground lg:hidden"
          aria-label={t('shell.mobile.moreMenu')}
        >
          <MoreHorizontal aria-hidden="true" className="size-5" />
        </Button>
      </DrawerTrigger>
      <DrawerContent side="bottom" className="pb-[env(safe-area-inset-bottom,0px)]">
        <DrawerTitle className="heading-card">{t('shell.mobile.more')}</DrawerTitle>
        <DrawerDescription className="text-sm leading-6 text-foreground-soft">
          {t('shell.sidebar.secondarySection')}
        </DrawerDescription>
        <Separator />
        <nav aria-label={t('shell.mobile.more')} className="flex flex-col gap-1">
          {mobileMoreNavItems.map((item) => {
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
                    ? 'bg-primary/12 text-primary'
                    : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                )}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                {label}
              </NavLink>
            );
          })}
        </nav>
      </DrawerContent>
    </Drawer>
  );
}
