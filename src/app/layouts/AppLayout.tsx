import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { MobileBottomNavigation } from '@/components/layout/MobileBottomNavigation';
import { NetworkStatusIndicator } from '@/components/pwa/NetworkStatusIndicator';
import { PWAUpdatePrompt } from '@/components/pwa/PWAUpdatePrompt';
import { ActiveFocusSessionBanner } from '@/features/focus/components/ActiveFocusSessionBanner';
import { LevelUpCelebrationDialog } from '@/features/gamification/components/LevelUpCelebrationDialog';
import { ProductTourOverlay } from '@/features/tour/components/ProductTourOverlay';
import { useStudyEngagementTracker } from '@/hooks/useStudyEngagementTracker';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';

export function AppLayout() {
  useStudyEngagementTracker();

  const status = useGamificationStore((s) => s.status);
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const authStatus = useAuthStore((s) => s.status);
  const authUser = useAuthStore((s) => s.user);
  const checkAdminStatus = useAdminStore((s) => s.checkAdminStatus);
  const resetAdminAuth = useAdminStore((s) => s.resetAdminAuth);

  useEffect(() => {
    if (status === 'idle') {
      void hydrateAndSync({ emitNotifications: false });
    }
  }, [status, hydrateAndSync]);

  useEffect(() => {
    if (authStatus === 'initializing') {
      return;
    }
    if (authUser?.id) {
      void checkAdminStatus({ silentIfAuthorized: true });
    } else {
      resetAdminAuth();
    }
  }, [authStatus, authUser?.email, authUser?.id, checkAdminStatus, resetAdminAuth]);

  return (
    <div className="flex min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <ActiveFocusSessionBanner />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] focus:outline-none lg:pb-0"
        >
          <Outlet />
        </main>
      </div>
      <MobileBottomNavigation />
      <LevelUpCelebrationDialog />
      <ProductTourOverlay />
      <NetworkStatusIndicator />
      <PWAUpdatePrompt />
    </div>
  );
}


