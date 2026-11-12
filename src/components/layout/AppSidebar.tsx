import { useMemo } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { SidebarNavigationGroup } from '@/components/layout/SidebarNavigation';
import { SidebarFooter } from '@/components/layout/SidebarFooter';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from '@/hooks/useTranslation';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useAdminStore } from '@/store/useAdminStore';
import { adminNavItem, primaryNavItems, secondaryNavItems } from '@/app/navigation';
import { motionTransition } from '@/lib/motion/variants';
import { cn } from '@/lib/utils/cn';

export function AppSidebar() {
  const { t } = useTranslation();
  const isAdmin = useAdminStore((state) => state.isAdmin);
  const collapsed = usePreferenceStore((state) => state.preference.sidebarCollapsed);
  const setSidebarCollapsed = usePreferenceStore((state) => state.setSidebarCollapsed);

  const secondary = useMemo(() => {
    if (isAdmin) {
      return [...secondaryNavItems, adminNavItem];
    }
    return secondaryNavItems;
  }, [isAdmin]);

  const toggleLabel = collapsed ? t('shell.sidebar.expand') : t('shell.sidebar.collapse');

  const toggleButton = (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={() => void setSidebarCollapsed(!collapsed)}
      aria-label={toggleLabel}
    >
      {collapsed ? (
        <PanelLeftOpen aria-hidden="true" className="size-4" />
      ) : (
        <PanelLeftClose aria-hidden="true" className="size-4" />
      )}
    </Button>
  );

  return (
    <motion.aside
      animate={{ width: collapsed ? 80 : 256 }}
      transition={motionTransition.standard}
      data-testid="app-sidebar"
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface lg:flex',
      )}
      aria-label={t('shell.sidebar.mainSection')}
    >
      {/* Fixed Header: Brand + Collapse Control */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center justify-between border-b border-border px-4',
          collapsed && 'justify-center px-2',
        )}
      >
        <BrandLogo collapsed={collapsed} />
        {!collapsed && toggleButton}
      </div>

      {/* Coherent Scrollable Navigation Area (includes primary, secondary, and bottom items) */}
      <div
        data-testid="sidebar-scroll-container"
        className="sidebar-scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-3 py-3"
      >
        <SidebarNavigationGroup
          primary={primaryNavItems}
          secondary={secondary}
          collapsed={collapsed}
        />

        <div className="mt-4 pt-2">
          <SidebarFooter collapsed={collapsed} />
        </div>

        {collapsed && (
          <div className="mt-3 flex justify-center">
            <Tooltip>
              <TooltipTrigger asChild>{toggleButton}</TooltipTrigger>
              <TooltipContent side="right">{toggleLabel}</TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </motion.aside>
  );
}
