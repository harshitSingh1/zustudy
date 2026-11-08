import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getCurrentSession } from '@/features/auth/services/session';
import { ROUTES } from '@/lib/constants/routes';
import { validateInternalRedirectPath } from '@/services/auth/authService';
import { useAuthStore } from '@/store/useAuthStore';

interface ProtectedRouteProps {
  requireCloudAccount?: boolean;
  children?: ReactNode;
}

export function ProtectedRoute({
  requireCloudAccount = false,
  children,
}: ProtectedRouteProps) {
  const location = useLocation();
  const status = useAuthStore((s) => s.status);

  if (status === 'initializing') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-dvh items-center justify-center bg-background p-6 text-sm text-foreground-soft"
      >
        Restoring your secure study workspace...
      </div>
    );
  }

  const session = getCurrentSession();
  const isAllowed = requireCloudAccount
    ? Boolean(session && session.mode === 'authenticated')
    : Boolean(session);

  if (!isAllowed) {
    const intendedPath = validateInternalRedirectPath(
      `${location.pathname}${location.search}`,
      ROUTES.dashboard,
    );
    return (
      <Navigate
        to={ROUTES.login}
        replace
        state={{
          from: intendedPath,
          reason:
            status === 'session_expired'
              ? 'session_expired'
              : requireCloudAccount
                ? 'cloud_auth_required'
                : 'auth_required',
        }}
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
