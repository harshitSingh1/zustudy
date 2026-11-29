import { useUnreadRewardsStore } from '@/store/useUnreadRewardsStore';
import { useAuthStore } from '@/store/useAuthStore';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { isNavItemActive, type NavItem } from '@/app/navigation';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils/cn';

interface SidebarNavItemProps {
  item: NavItem;
  collapsed: boolean;
}

export function SidebarNavItem({ item, collapsed }: SidebarNavItemProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const Icon: LucideIcon = item.icon;
  const active = isNavItemActive(location.pathname, item);
  const label = t(item.labelKey);
  const userId = useAuthStore(s => s.user?.id) ?? DEMO_USER_ID;
  const unreadCount = useUnreadRewardsStore(s => s.userId === userId ? s.unread.length : 0);

    const tourAttr = item.route.replace('/app/', 'nav-').replace('/', '-');
    const tourTargetAttr = `nav.${item.route.replace('/app/', '').replace(/\//g, '-')}`;

    const link = (
      <NavLink
        to={item.route}
        data-tour={tourAttr}
        data-tour-target={tourTargetAttr}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'group relative flex min-h-11 items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-micro ease-standard',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        collapsed ? 'justify-center px-0' : 'px-3',
        active
          ? 'bg-primary/12 text-primary'
          : 'text-foreground-soft hover:bg-surface-hover hover:text-foreground',
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-primary"
        />
      )}
      <Icon
        aria-hidden="true"
        className={cn('size-5 shrink-0 transition-transform duration-micro ease-standard group-hover:scale-110', active && 'text-primary')}
      />
      {!collapsed && <span className="truncate">{label}</span>}
      {item.route === ROUTES.gamification && unreadCount > 0 && <span data-testid="achievement-unread-count" className={cn("flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white tabular-nums", collapsed ? "absolute right-0 top-0" : "ml-auto")}>{unreadCount}</span>}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    );
  }

  return link;
}
