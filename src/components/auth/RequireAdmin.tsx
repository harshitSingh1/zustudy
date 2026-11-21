import { useEffect, useRef } from 'react';
import { AlertTriangle, ArrowLeft, Database, RefreshCw } from 'lucide-react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';

export function RequireAdmin() {
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const adminUserId = useAdminStore((s) => s.adminUserId);
  const isCheckingAuth = useAdminStore((s) => s.isCheckingAuth);
  const authCheckStatus = useAdminStore((s) => s.authCheckStatus);
  const authErrorCode = useAdminStore((s) => s.authErrorCode);
  const authErrorMessage = useAdminStore((s) => s.authErrorMessage);
  const checkAdminStatus = useAdminStore((s) => s.checkAdminStatus);
  const resetAdminAuth = useAdminStore((s) => s.resetAdminAuth);

  const authStatus = useAuthStore((s) => s.status);
  const authUser = useAuthStore((s) => s.user);

  const identityKey = `${authStatus}:${authUser?.id ?? 'anon'}:${authUser?.email ?? ''}`;
  const lastVerifiedIdentityRef = useRef<string | null>(null);

  const isIdentityMismatch =
    Boolean(adminUserId) && adminUserId !== (authUser?.id ?? null);
  const isAuthorizedForCurrentUser =
    isAdmin &&
    authCheckStatus === 'authorized' &&
    Boolean(authUser?.id) &&
    adminUserId === authUser?.id;

  useEffect(() => {
    if (authStatus === 'initializing') {
      return;
    }

    const identityChanged =
      lastVerifiedIdentityRef.current !== null &&
      lastVerifiedIdentityRef.current !== identityKey;

    if (isIdentityMismatch) {
      resetAdminAuth();
      lastVerifiedIdentityRef.current = identityKey;
      void checkAdminStatus({ force: true });
      return;
    }

    if (authCheckStatus === 'idle' || identityChanged) {
      lastVerifiedIdentityRef.current = identityKey;
      void checkAdminStatus({ force: identityChanged });
    } else if (lastVerifiedIdentityRef.current === null) {
      lastVerifiedIdentityRef.current = identityKey;
    }
  }, [
    authCheckStatus,
    authStatus,
    checkAdminStatus,
    identityKey,
    isIdentityMismatch,
    resetAdminAuth,
  ]);

  // Once authorized strictly for the active authenticated user ID, keep <Outlet /> mounted
  if (isAuthorizedForCurrentUser) {
    return <Outlet />;
  }

  // State 1: Verifying
  if (
    authStatus === 'initializing' ||
    authCheckStatus === 'idle' ||
    authCheckStatus === 'verifying' ||
    isCheckingAuth
  ) {
    return (
      <div
        data-testid="admin-guard-loading"
        className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-foreground-soft"
      >
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span className="mt-3 text-xs font-medium">Verifying administrator authorization...</span>
      </div>
    );
  }

  // State 4: Error (Migration missing, RLS rejection, timeout, or network failure)
  if (authCheckStatus === 'error') {
    return (
      <div
        data-testid="admin-guard-error"
        className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-12"
      >
        <div className="w-full rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-warning/30 bg-warning/10 text-warning">
              {authErrorCode === 'migration_missing' ? (
                <Database className="size-5" />
              ) : (
                <AlertTriangle className="size-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-base font-bold text-foreground">
                Administrator access could not be verified.
              </h1>
              <p className="mt-1 text-sm text-foreground-soft">
                Please try again. If the problem continues, contact the administrator.
              </p>
            </div>
          </div>

          {authErrorMessage ? (
            <div className="mt-4 rounded-lg border border-border-subtle bg-background-soft p-3 text-xs text-foreground-soft">
              <p className="font-semibold text-foreground">Diagnostic Details</p>
              <p className="mt-1 leading-relaxed">{authErrorMessage}</p>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
            <Link
              to={ROUTES.dashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-hover"
            >
              <ArrowLeft className="size-3.5" />
              Back to Dashboard
            </Link>
            <button
              type="button"
              data-testid="admin-guard-retry"
              onClick={() => void checkAdminStatus({ force: true })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-95"
            >
              <RefreshCw className="size-3.5" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // State 3: Unauthorized -> Redirect to student dashboard
  return <Navigate to={ROUTES.dashboard} replace />;
}

