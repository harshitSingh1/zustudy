import { NavLink, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { isNavItemActive, mobileBottomNavItems } from '@/app/navigation';
import { cn } from '@/lib/utils/cn';

export function MobileBottomNavigation() {
  const { t } = useTranslation();
  const location = useLocation();

  return (
    <nav
      aria-label={t('shell.mobile.bottomNav')}
      className="mobile-safe-bottom fixed inset-x-0 bottom-0 z-40 w-full border-t border-border bg-surface-elevated shadow-[0_-4px_16px_rgb(15_20_41/0.06)] dark:shadow-[0_-4px_18px_rgb(0_0_0/0.35)] lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid h-14 w-full grid-cols-5 items-stretch">
        {mobileBottomNavItems.map((item) => {
          const Icon: LucideIcon = item.icon;
          const active = isNavItemActive(location.pathname, item);
          const label = t(item.labelKey);

          const tourAttr = item.route.replace('/app/', 'nav-').replace('/', '-');
          const tourTargetAttr = `nav.${item.route.replace('/app/', '').replace(/\//g, '-')}`;

          return (
            <NavLink
              key={item.route}
              to={item.route}
              data-tour={tourAttr}
              data-tour-target={tourTargetAttr}
              aria-current={active ? 'page' : undefined}
              className="group relative flex h-14 min-w-0 flex-col items-center justify-center gap-1 overflow-hidden px-1 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute top-0 left-1/2 h-0.5 w-10 -translate-x-1/2 rounded-full bg-primary transition-opacity duration-micro ease-standard sm:w-12',
                  active ? 'opacity-100' : 'opacity-0',
                )}
              />
              <Icon
                aria-hidden="true"
                className={cn(
                  'size-5 shrink-0 transition-colors duration-micro ease-standard',
                  active ? 'text-primary' : 'text-foreground-soft group-hover:text-foreground',
                )}
              />
              <span
                className={cn(
                  'w-full truncate whitespace-nowrap text-center text-[10px] leading-none transition-colors duration-micro ease-standard',
                  active ? 'font-semibold text-primary' : 'text-foreground-subtle',
                )}
              >
                {label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
