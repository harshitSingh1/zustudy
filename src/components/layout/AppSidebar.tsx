import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { SidebarNavigationGroup } from '@/components/layout/SidebarNavigation';
import { SidebarFooter } from '@/components/layout/SidebarFooter';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from '@/hooks/useTranslation';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { primaryNavItems, secondaryNavItems } from '@/app/navigation';
import { motionTransition } from '@/lib/motion/variants';
import { cn } from '@/lib/utils/cn';

export function AppSidebar() {
  const { t } = useTranslation();
  const collapsed = usePreferenceStore((state) => state.preference.sidebarCollapsed);
  const setSidebarCollapsed = usePreferenceStore((state) => state.setSidebarCollapsed);

  const toggleLabel = collapsed ? t('shell.sidebar.expand') : t('shell.sidebar.collapse');

  const toggleButton = (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={() => void setSidebarCollapsed(!collapsed)}
      aria-label={toggleLabel}
    >
      {collapsed ? <PanelLeftOpen aria-hidden="true" className="size-4" /> : <PanelLeftClose aria-hidden="true" className="size-4" />}
    </Button>
  );

  return (
    <motion.aside
      animate={{ width: collapsed ? 80 : 256 }}
      transition={motionTransition.standard}
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface lg:flex',
      )}
      aria-label={t('shell.sidebar.mainSection')}
    >
      {/* Brand */}
      <div className={cn('flex h-16 items-center px-4', collapsed && 'justify-center px-0')}>
        <BrandLogo collapsed={collapsed} />
      </div>

      {/* Navigation — scrollable */}
      <div className="flex flex-1 flex-col overflow-y-auto px-3 pb-4">
        <SidebarNavigationGroup primary={primaryNavItems} secondary={secondaryNavItems} collapsed={collapsed} />
      </div>

      {/* Footer */}
      <div className="px-3 pb-3">
        <SidebarFooter collapsed={collapsed} />
        <div className={cn('mt-2 flex', collapsed ? 'justify-center' : 'justify-end')}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>{toggleButton}</TooltipTrigger>
              <TooltipContent side="right">{toggleLabel}</TooltipContent>
            </Tooltip>
          ) : (
            toggleButton
          )}
        </div>
      </div>
    </motion.aside>
  );
}
