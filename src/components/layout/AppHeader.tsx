import { useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { HeaderBreadcrumbs } from '@/components/layout/HeaderBreadcrumbs';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { MobileMoreMenu } from '@/components/layout/MobileMoreMenu';
import { NotificationCenter } from '@/components/layout/NotificationCenter';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { ZustudyRewardsMenu } from '@/components/layout/ZustudyRewardsMenu';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { Separator } from '@/components/ui/separator';
import { resolveRouteTourKey } from '@/features/tour/tourSteps';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useTourStore } from '@/store/useTourStore';

export function AppHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminWorkspace = location.pathname === ROUTES.admin || location.pathname.startsWith(ROUTES.admin + '/');
  const authUser = useAuthStore((s) => s.user);
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const startModuleTour = useTourStore((s) => s.startModuleTour);

  function handleOpenPageTour() {
    const matchedTour = resolveRouteTourKey(location.pathname, isAdmin, true);
    if (matchedTour) {
      startModuleTour(matchedTour, {
        replay: true,
        stepIndex: 0,
        userId: authUser?.id,
      });
    } else {
      navigate(ROUTES.tour);
    }
  }

  return (
    <header className="mobile-safe-header sticky top-0 z-30 flex h-14 w-full max-w-full min-w-0 items-center justify-between gap-2 overflow-x-clip border-b border-border bg-background/85 px-2.5 backdrop-blur-md sm:h-16 sm:gap-3 sm:px-4 lg:h-[72px] lg:px-6">
      {/* Left: mobile brand + breadcrumbs */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden sm:gap-2.5">
        <BrandLogo
          showSubtitle={false}
          hideWordmarkOnMobile
          size="sm"
          className={isAdminWorkspace ? "shrink-0" : "shrink-0 lg:hidden"}
        />
        <HeaderBreadcrumbs pathname={location.pathname} />
      </div>

      {/* Right: actions */}
      <div className="app-header-actions flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
        {!isAdminWorkspace && <ZustudyRewardsMenu onOpenTour={handleOpenPageTour} className="hidden lg:block" />}
        <PWAInstallButton
          variant="compact"
          alwaysShowOnMobile
          className="inline-flex"
        />
        <NotificationCenter />
        <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />
        <ThemeToggle />
        <LanguageSelector />
        {!isAdminWorkspace && <MobileMoreMenu />}
        <ProfileMenu />
      </div>
    </header>
  );
}

