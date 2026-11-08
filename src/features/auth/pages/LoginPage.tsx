import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, MailCheck } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PasswordInput } from '@/components/ui/password-input';
import { FormMessage } from '@/components/ui/form-message';
import { notify } from '@/components/ui/notify';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { validateInternalRedirectPath } from '@/services/auth/authService';
import {
  AuthServiceError,
  resolveLocalizedAuthErrorMessage,
} from '@/services/auth/authErrorHandler';
import { useAuthStore } from '@/store/useAuthStore';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { AuthDivider } from '../components/AuthDivider';
import { createDemoSession } from '../services/session';
import {
  loginPasswordSchema,
  type LoginPasswordSchema,
} from '../schemas/authSchemas';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const supabaseReady = isSupabaseConfigured();

  const signInWithPassword = useAuthStore((s) => s.signInWithPassword);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const resendVerificationOtp = useAuthStore((s) => s.resendVerificationOtp);
  const authStatus = useAuthStore((s) => s.status);
  const isSubmittingStore = useAuthStore((s) => s.isSubmitting);

  const locationState = location.state as {
    from?: string;
    reason?: string;
    oauthError?: string;
    passwordResetSuccess?: boolean;
  } | null;

  const [formError, setFormError] = useState<string | null>(
    locationState?.oauthError ?? null,
  );
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const intendedDestination = validateInternalRedirectPath(
    locationState?.from,
    ROUTES.dashboard,
  );

  const passwordForm = useForm<LoginPasswordSchema>({
    resolver: zodResolver(loginPasswordSchema),
    mode: 'onBlur',
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    },
  });

  const rememberMeValue = passwordForm.watch('rememberMe', true);
  const busy = passwordForm.formState.isSubmitting || isSubmittingStore;

  const translateFieldError = (
    message: string | undefined,
  ): string | undefined => {
    if (!message) return undefined;
    if (message.startsWith('auth.')) {
      return t(message as TranslationKey);
    }
    return resolveLocalizedAuthErrorMessage(message, t, { flow: 'login' });
  };

  const handlePasswordSubmit = async (data: LoginPasswordSchema) => {
    setFormError(null);
    setUnverifiedEmail(null);

    if (!supabaseReady) {
      createDemoSession();
      notify.info(t('auth.login.prototypeNotice'));
      navigate(intendedDestination, { replace: true });
      return;
    }

    try {
      await signInWithPassword({
        email: data.email,
        password: data.password,
        rememberMe: Boolean(data.rememberMe),
      });
      notify.success(t('auth.login.success'));
      navigate(intendedDestination, { replace: true });
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: 'login',
      });
      setFormError(friendlyMessage);

      if (
        err instanceof AuthServiceError &&
        err.code === 'EMAIL_NOT_CONFIRMED'
      ) {
        setUnverifiedEmail(data.email.trim().toLowerCase());
      }
    }
  };

  const handleProceedToEmailVerification = async () => {
    if (!unverifiedEmail) return;
    try {
      await resendVerificationOtp({
        email: unverifiedEmail,
        type: 'signup',
      });
      notify.success(t('auth.otp.sentSuccess'));
    } catch {
      // Even if resend is on cooldown, allow opening the verification screen to enter existing code
    }
    navigate(ROUTES.verify, {
      state: {
        email: unverifiedEmail,
        type: 'signup',
        from: intendedDestination,
      },
    });
  };

  const handleGoogleClick = async () => {
    if (busy) return;
    setFormError(null);
    if (!supabaseReady) {
      notify.info(t('auth.google.prototypeNotice'));
      return;
    }

    try {
      notify.info(t('auth.google.redirecting'));
      await signInWithGoogle({ redirectPath: intendedDestination });
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: 'oauth',
      });
      setFormError(friendlyMessage);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t('auth.login.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-foreground-soft">
          {t('auth.login.description')}
        </p>
      </div>

      <GoogleAuthButton onClick={handleGoogleClick} disabled={busy} />

      <AuthDivider />

      {(authStatus === 'session_expired' ||
        locationState?.reason === 'session_expired') && (
        <div
          role="status"
          className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-foreground"
        >
          {t('auth.status.sessionExpiredNotice')}
        </div>
      )}

      {locationState?.passwordResetSuccess && !formError && (
        <div
          role="status"
          className="rounded-xl border border-success/30 bg-success/10 p-3 text-xs text-foreground"
        >
          {t('auth.reset.success')}
        </div>
      )}

      {formError && (
        <div
          role="alert"
          aria-live="assertive"
          className="space-y-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs text-danger"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
          {unverifiedEmail && (
            <div className="pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleProceedToEmailVerification}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-xs"
              >
                <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t('auth.login.unverifiedAction')}
              </Button>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)}
        noValidate
        className="space-y-4"
      >
        {/* Email */}
        <div className="space-y-1.5">
          <Label htmlFor="login-email">{t('auth.login.email')}</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder={t('auth.signup.emailPlaceholder')}
            aria-invalid={!!passwordForm.formState.errors.email}
            aria-describedby={
              passwordForm.formState.errors.email
                ? 'login-email-error'
                : undefined
            }
            {...passwordForm.register('email')}
          />
          <FormMessage id="login-email-error">
            {translateFieldError(
              passwordForm.formState.errors.email?.message,
            )}
          </FormMessage>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">{t('auth.login.password')}</Label>
            <Link
              to={ROUTES.forgotPassword}
              className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              {t('auth.login.forgotPassword')}
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            aria-invalid={!!passwordForm.formState.errors.password}
            aria-describedby={
              passwordForm.formState.errors.password
                ? 'login-password-error'
                : undefined
            }
            {...passwordForm.register('password')}
          />
          <FormMessage id="login-password-error">
            {translateFieldError(
              passwordForm.formState.errors.password?.message,
            )}
          </FormMessage>
        </div>

        {/* Remember Me */}
        <div className="flex items-center gap-2">
          <Checkbox
            id="login-remember"
            checked={rememberMeValue !== false}
            onCheckedChange={(checked) => {
              passwordForm.setValue('rememberMe', checked === true, {
                shouldDirty: true,
              });
            }}
          />
          <Label
            htmlFor="login-remember"
            className="cursor-pointer text-xs text-foreground-soft"
          >
            {t('auth.login.rememberMe')}
          </Label>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={busy}
          disabled={busy}
        >
          {t('auth.login.signIn')}
        </Button>
      </form>

      <div className="space-y-3 text-center">
        <button
          type="button"
          onClick={() => {
            createDemoSession();
            navigate(ROUTES.dashboard);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-soft transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          {t('auth.login.demoExplore')} →
        </button>

        <p className="text-sm text-foreground-soft">
          {t('auth.login.noAccount')}{' '}
          <Link
            to={ROUTES.signup}
            className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            {t('auth.login.createAccountLink')}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
