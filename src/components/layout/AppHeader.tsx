import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { HeaderBreadcrumbs } from '@/components/layout/HeaderBreadcrumbs';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { MobileMoreMenu } from '@/components/layout/MobileMoreMenu';
import { NotificationCenter } from '@/components/layout/NotificationCenter';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { Separator } from '@/components/ui/separator';

export function AppHeader() {
  const { t } = useTranslation();
  const location = useLocation();
  const collapsed = usePreferenceStore((state) => state.preference.sidebarCollapsed);
  const setSidebarCollapsed = usePreferenceStore((state) => state.setSidebarCollapsed);

  const toggleLabel = collapsed ? t('shell.sidebar.expand') : t('shell.sidebar.collapse');

  return (
    <header className="sticky top-0 z-30 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-border bg-background/85 px-2.5 backdrop-blur-md sm:h-16 sm:gap-3 sm:px-4 lg:h-[72px] lg:px-6">
      {/* Left: mobile brand + sidebar toggle + breadcrumbs */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden sm:gap-2.5">
        <BrandLogo
          showSubtitle={false}
          hideWordmarkOnMobile
          size="sm"
          className="shrink-0 lg:hidden"
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => void setSidebarCollapsed(!collapsed)}
              aria-label={t('shell.header.toggleSidebar')}
              className="hidden shrink-0 lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="size-4" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="size-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{toggleLabel}</TooltipContent>
        </Tooltip>
        <HeaderBreadcrumbs pathname={location.pathname} />
      </div>

      {/* Right: actions */}
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
        <PWAInstallButton variant="compact" className="hidden sm:inline-flex" />
        <NotificationCenter />
        <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />
        <ThemeToggle />
        <LanguageSelector />
        <MobileMoreMenu />
        <ProfileMenu />
      </div>
    </header>
  );
}
