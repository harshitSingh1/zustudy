import type { ReactNode } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { SidebarNavItem } from '@/components/layout/SidebarNavItem';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils/cn';
import type { NavItem } from '@/app/navigation';

interface SidebarNavigationProps {
  items: NavItem[];
  sectionLabelKey: import('@/i18n').TranslationKey;
  collapsed: boolean;
  className?: string;
  footer?: ReactNode;
}

export function SidebarNavigation({ items, sectionLabelKey, collapsed, className, footer }: SidebarNavigationProps) {
  const { t } = useTranslation();

  return (
    <nav className={cn('flex flex-col gap-1', className)} aria-label={t(sectionLabelKey)}>
      {!collapsed && (
        <span className="truncate px-3 pr-5 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
          {t(sectionLabelKey)}
        </span>
      )}
      {items.map((item) => (
        <SidebarNavItem key={item.route} item={item} collapsed={collapsed} />
      ))}
      {footer}
    </nav>
  );
}

interface SidebarNavigationGroupProps {
  primary: NavItem[];
  secondary: NavItem[];
  collapsed: boolean;
  className?: string;
}

export function SidebarNavigationGroup({ primary, secondary, collapsed, className }: SidebarNavigationGroupProps) {
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <SidebarNavigation
        items={primary}
        sectionLabelKey="shell.sidebar.mainSection"
        collapsed={collapsed}
      />
      <Separator className="mx-3" />
      <SidebarNavigation
        items={secondary}
        sectionLabelKey="shell.sidebar.secondarySection"
        collapsed={collapsed}
      />
    </div>
  );
}
