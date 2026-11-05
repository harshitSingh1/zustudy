import { Outlet } from 'react-router-dom';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { MobileBottomNavigation } from '@/components/layout/MobileBottomNavigation';

export function AppLayout() {
  return (
    <div className="flex min-h-dvh bg-background">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main id="main-content" className="flex-1 pb-20 lg:pb-0">
          <Outlet />
        </main>
      </div>
      <MobileBottomNavigation />
    </div>
  );
}
