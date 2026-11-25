import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { isNavItemActive, mobileBottomNavItems } from '@/app/navigation';
import { motionTransition } from '@/lib/motion/variants';
import { cn } from '@/lib/utils/cn';

export function MobileBottomNavigation() {
  const { t } = useTranslation();
  const location = useLocation();

  return (
    <nav
      aria-label={t('shell.mobile.bottomNav')}
      className="mobile-safe-bottom fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-border bg-surface-elevated/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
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
            className="group relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 min-h-14 px-1 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {active && (
              <motion.span
                layoutId="mobile-nav-active"
                aria-hidden="true"
                className="absolute top-0 h-0.5 w-10 sm:w-12 rounded-full bg-primary"
                transition={motionTransition.spring}
              />
            )}
            <Icon
              aria-hidden="true"
              className={cn(
                'size-5 shrink-0 transition-colors duration-micro ease-standard',
                active ? 'text-primary' : 'text-foreground-soft group-hover:text-foreground',
              )}
            />
            <span
              className={cn(
                'max-w-full text-center text-[10px] leading-tight break-words transition-colors duration-micro ease-standard',
                active ? 'font-semibold text-primary' : 'text-foreground-subtle',
              )}
            >
              {label}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}
