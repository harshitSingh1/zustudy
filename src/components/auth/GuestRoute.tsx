import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/lib/constants/routes';
import { validateInternalRedirectPath } from '@/services/auth/authService';
import { useAuthStore } from '@/store/useAuthStore';

interface GuestRouteProps {
  allowAuthenticatedRecovery?: boolean;
  children?: ReactNode;
}

export function GuestRoute({
  allowAuthenticatedRecovery = false,
  children,
}: GuestRouteProps) {
  const location = useLocation();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const isPasswordRecoveryMode = useAuthStore((s) => s.isPasswordRecoveryMode);

  if (status === 'initializing') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-dvh items-center justify-center bg-background p-6 text-sm text-foreground-soft"
      >
        Checking session...
      </div>
    );
  }

  if (
    status === 'authenticated' &&
    user?.id &&
    !(allowAuthenticatedRecovery || isPasswordRecoveryMode)
  ) {
    const rawFrom = (location.state as { from?: unknown } | null)?.from;
    const safeDestination = validateInternalRedirectPath(
      rawFrom,
      ROUTES.dashboard,
    );
    return <Navigate to={safeDestination} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
