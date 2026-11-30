import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { MobileBottomNavigation } from '@/components/layout/MobileBottomNavigation';
import { NetworkStatusIndicator } from '@/components/pwa/NetworkStatusIndicator';
import { ActiveFocusSessionBanner } from '@/features/focus/components/ActiveFocusSessionBanner';
import { LevelUpCelebrationDialog } from '@/features/gamification/components/LevelUpCelebrationDialog';
import { ProductTourOverlay } from '@/features/tour/components/ProductTourOverlay';
import { ProFeatureDialog } from '@/components/membership/ProFeatureDialog';
import { useStudyEngagementTracker } from '@/hooks/useStudyEngagementTracker';
import { useDocumentHeadSeo } from '@/hooks/useDocumentHeadSeo';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { useCommerceStore } from '@/store/useCommerceStore';
import { useNotificationStore } from '@/store/useNotificationStore';

export function AppLayout() {
  const { pathname } = useLocation();
  const isAdminWorkspace = pathname === '/app/admin' || pathname.startsWith('/app/admin/');
  useStudyEngagementTracker();
  useDocumentHeadSeo();

  const status = useGamificationStore((s) => s.status);
  const hydrateAndSync = useGamificationStore((s) => s.hydrateAndSync);
  const avatarProfile = useGamificationStore((s) => s.profile);
  const reconcileProWelcomeFrame = useGamificationStore((s) => s.reconcileProWelcomeFrame);
  const membershipRecord = useMembershipStore((s) => s.record);
  const membershipReady = useMembershipStore((s) => s.isHydrated);
  const membershipLoading = useMembershipStore((s) => s.isLoading);
  const membershipTier = useMembershipStore((s) => s.effectiveTier);
  useEffect(() => {
    if (membershipReady && !membershipLoading && status === 'ready') void reconcileProWelcomeFrame();
  }, [avatarProfile, membershipRecord, membershipReady, membershipLoading, membershipTier, status, reconcileProWelcomeFrame]);
  const authStatus = useAuthStore((s) => s.status);
  const authUser = useAuthStore((s) => s.user);
  const checkAdminStatus = useAdminStore((s) => s.checkAdminStatus);
  const resetAdminAuth = useAdminStore((s) => s.resetAdminAuth);
  const hydrateMembership = useMembershipStore((s) => s.hydrateMembership);
  const resetMembershipToGuest = useMembershipStore((s) => s.resetMembershipToGuest);
  const hydrateCommerce = useCommerceStore((s) => s.hydrateCommerce);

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
      void hydrateMembership(authUser.id);
      void hydrateCommerce(authUser.id, authUser.fullName).catch((error: unknown) => {
        console.warn('[commerce] Unable to hydrate authenticated commerce data:', error);
      });
    } else {
      resetAdminAuth();
      resetMembershipToGuest();
      void hydrateCommerce(null, null).catch((error: unknown) => {
        console.warn('[commerce] Unable to hydrate guest commerce data:', error);
      });
    }
  }, [
    authStatus,
    authUser?.email,
    authUser?.fullName,
    authUser?.id,
    checkAdminStatus,
    resetAdminAuth,
    hydrateMembership,
    resetMembershipToGuest,
    hydrateCommerce,
  ]);

  // A single heartbeat per signed-in app shell. The server respects the
  // student's showOnlinePresence privacy preference and expires stale sessions.
  useEffect(() => {
    if (!authUser?.id) return;
    const touch = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const client = getSupabaseClient();
      if (client) {
        void client.rpc('touch_zustudy_global_presence').then(({ error }) => {
          if (error && !['PGRST202', '42883'].includes(error.code ?? '')) {
            console.warn('[presence] Unable to update global online status:', error.message);
          }
        });
      }
    };
    touch();
    const heartbeat = window.setInterval(touch, 30_000);
    document.addEventListener('visibilitychange', touch);
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', touch);
    };
  }, [authUser?.id]);

  // Recipient notifications are stored in Supabase so they arrive on a
  // different browser or after signing back in, not just in the sender's tab.
  useEffect(() => {
    if (!authUser?.id) return;
    const client = getSupabaseClient();
    if (!client) return;
    const recipientId = authUser.id;
    const refreshInbox = () => {
      void useNotificationStore.getState().syncSocialInbox(recipientId);
    };
    refreshInbox();
    const channel = client.channel('social_inbox_' + recipientId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'social_inbox_notifications',
        filter: 'recipient_id=eq.' + recipientId,
      }, refreshInbox)
      .subscribe();
    // Polling also covers browsers where Realtime is temporarily unavailable.
    const fallback = window.setInterval(refreshInbox, 30_000);
    return () => {
      window.clearInterval(fallback);
      void client.removeChannel(channel);
    };
  }, [authUser?.id]);

  return (
    <div className={`mobile-app-shell flex min-h-svh min-w-0 max-w-full overflow-x-clip bg-background ${isAdminWorkspace ? "admin-app-shell" : ""}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>
      {!isAdminWorkspace && <AppSidebar />}
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        {!isAdminWorkspace && <ActiveFocusSessionBanner />}
        <main
          id="main-content"
          tabIndex={-1}
          className={`min-w-0 flex-1 overflow-x-clip focus:outline-none ${isAdminWorkspace ? "pb-[env(safe-area-inset-bottom,0px)]" : "pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:pb-0"}`}
        >
          <Outlet />
        </main>
      </div>
      {!isAdminWorkspace && <MobileBottomNavigation />}
      <LevelUpCelebrationDialog />
      <ProFeatureDialog />
      <ProductTourOverlay />
      <NetworkStatusIndicator />
    </div>
  );
}


