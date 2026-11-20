import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { notify } from '@/components/ui/notify';
import { consumeOAuthIntendedRedirectPath } from '@/services/auth/authService';
import {
  AuthServiceError,
  resolveLocalizedAuthErrorMessage,
} from '@/services/auth/authErrorHandler';
import { useAuthStore } from '@/store/useAuthStore';

export function OAuthCallbackPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const completeOAuthCallback = useAuthStore((s) => s.completeOAuthCallback);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Capture initial callback query/hash once so scrubbing the URL bar does not re-trigger the exchange
  const callbackParamsRef = useRef({
    search: location.search,
    hash: location.hash,
  });
  const translateRef = useRef(t);
  translateRef.current = t;

  useEffect(() => {
    let cancelled = false;

    async function runCallback() {
      const { search, hash } = callbackParamsRef.current;

      try {
        await completeOAuthCallback({ search, hash });
        if (cancelled) return;

        const safeDestination = consumeOAuthIntendedRedirectPath(
          search,
          ROUTES.dashboard,
        );
        notify.success(translateRef.current('auth.login.success'));
        navigate(safeDestination, { replace: true });
      } catch (err) {
        if (cancelled) return;
        const friendly = resolveLocalizedAuthErrorMessage(
          err,
          translateRef.current,
          { flow: 'oauth' },
        );

        // Only redirect directly to /login with a cancellation banner when the user
        // explicitly cancelled Google consent (`access_denied`). For technical/PKCE/callback
        // failures, keep the student on the callback screen with the accurate diagnostic message.
        if (
          err instanceof AuthServiceError &&
          err.code === 'OAUTH_PROVIDER_ERROR'
        ) {
          navigate(ROUTES.login, {
            replace: true,
            state: { oauthError: friendly },
          });
          return;
        }

        setErrorMsg(friendly);
      }
    }

    void runCallback();

    return () => {
      cancelled = true;
    };
  }, [completeOAuthCallback, navigate]);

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
