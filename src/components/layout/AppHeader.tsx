import { useLocation } from 'react-router-dom';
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
  const location = useLocation();

  return (
    <header className="sticky top-0 z-30 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-border bg-background/85 px-2.5 backdrop-blur-md sm:h-16 sm:gap-3 sm:px-4 lg:h-[72px] lg:px-6">
      {/* Left: mobile brand + breadcrumbs */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden sm:gap-2.5">
        <BrandLogo
          showSubtitle={false}
          hideWordmarkOnMobile
          size="sm"
          className="shrink-0 lg:hidden"
        />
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
