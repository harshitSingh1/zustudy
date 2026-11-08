import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { notify } from '@/components/ui/notify';
import {
  OAUTH_INTENDED_PATH_STORAGE_KEY,
  validateInternalRedirectPath,
} from '@/services/auth/authService';
import { resolveLocalizedAuthErrorMessage } from '@/services/auth/authErrorHandler';
import { useAuthStore } from '@/store/useAuthStore';

export function OAuthCallbackPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const initialize = useAuthStore((s) => s.initialize);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function completeOAuthCallback() {
      const searchParams = new URLSearchParams(location.search);
      const hashParams = new URLSearchParams(
        location.hash.startsWith('#') ? location.hash.slice(1) : location.hash,
      );

      const providerError =
        searchParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error_description') ||
        hashParams.get('error');

      const providerErrorCode =
        searchParams.get('error_code') || hashParams.get('error_code');

      if (providerError || providerErrorCode) {
        const friendly = resolveLocalizedAuthErrorMessage(
          {
            code: providerErrorCode ?? 'oauth_error',
            message: providerError ?? 'OAuth sign-in failed',
          },
          t,
          { flow: 'oauth' },
        );
        if (!cancelled) {
          setErrorMsg(friendly);
        }
        return;
      }

      let storedRedirect: string | null = null;
      try {
        storedRedirect = window.sessionStorage.getItem(
          OAUTH_INTENDED_PATH_STORAGE_KEY,
        );
        window.sessionStorage.removeItem(OAUTH_INTENDED_PATH_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }

      const nextParam = searchParams.get('next') ?? storedRedirect;
      const safeDestination = validateInternalRedirectPath(
        nextParam,
        ROUTES.dashboard,
      );

      try {
        await initialize();
        const currentState = useAuthStore.getState();
        if (cancelled) return;

        if (currentState.status === 'authenticated' && currentState.user) {
          notify.success(t('auth.login.success'));
          navigate(safeDestination, { replace: true });
          return;
        }

        const fallbackError = resolveLocalizedAuthErrorMessage(
          { code: 'access_denied', message: 'OAuth session was not established' },
          t,
          { flow: 'oauth' },
        );
        navigate(ROUTES.login, {
          replace: true,
          state: { oauthError: fallbackError },
        });
      } catch (err) {
        if (cancelled) return;
        const friendly = resolveLocalizedAuthErrorMessage(err, t, {
          flow: 'oauth',
        });
        setErrorMsg(friendly);
      }
    }

    void completeOAuthCallback();

    return () => {
      cancelled = true;
    };
  }, [initialize, location.hash, location.search, navigate, t]);

  return (
    <div className="flex flex-col gap-6">
      {errorMsg ? (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {t('auth.callback.failedTitle')}
          </h1>
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs text-danger"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{errorMsg}</span>
          </div>
          <div className="pt-2">
            <Link
              to={ROUTES.login}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t('auth.verify.backToLogin')}
            </Link>
          </div>
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center py-8 text-center"
        >
          <Loader2
            className="h-8 w-8 animate-spin text-primary"
            aria-hidden="true"
          />
          <h1 className="mt-4 font-display text-xl font-bold text-foreground">
            {t('auth.callback.processingTitle')}
          </h1>
          <p className="mt-2 text-sm text-foreground-soft">
            {t('auth.callback.processingDesc')}
          </p>
        </div>
      )}
    </div>
  );
}

export default OAuthCallbackPage;
