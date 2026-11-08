import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { notify } from '@/components/ui/notify';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { validateInternalRedirectPath } from '@/services/auth/authService';
import {
  maskEmailAddress,
  resolveLocalizedAuthErrorMessage,
} from '@/services/auth/authErrorHandler';
import { useAuthStore } from '@/store/useAuthStore';
import { OTPInput } from '../components/OTPInput';
import { AuthPrototypeNotice } from '../components/AuthPrototypeNotice';
import { createDemoSession } from '../services/session';
import type { OtpVerificationFlowType } from '../types/auth';

const RESEND_COOLDOWN_SECONDS = 30;

export function VerifyEmailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const supabaseReady = isSupabaseConfigured();

  const verifyEmailOtp = useAuthStore((s) => s.verifyEmailOtp);
  const resendVerificationOtp = useAuthStore((s) => s.resendVerificationOtp);
  const pendingVerificationEmail = useAuthStore(
    (s) => s.pendingVerificationEmail,
  );
  const pendingRecoveryEmail = useAuthStore((s) => s.pendingRecoveryEmail);
  const isSubmitting = useAuthStore((s) => s.isSubmitting);

  const locationState = location.state as {
    email?: string;
    type?: OtpVerificationFlowType;
    cooldown?: number;
    from?: string;
  } | null;

  const verificationType: OtpVerificationFlowType =
    locationState?.type === 'recovery' ? 'recovery' : 'signup';

  const rawEmail =
    locationState?.email ||
    (verificationType === 'recovery'
      ? pendingRecoveryEmail
      : pendingVerificationEmail) ||
    '';

  const emailToVerify = rawEmail.trim().toLowerCase();
  const hasValidEmail = Boolean(emailToVerify && emailToVerify.includes('@'));
  const maskedEmail = hasValidEmail ? maskEmailAddress(emailToVerify) : '';

  const intendedDestination = validateInternalRedirectPath(
    locationState?.from,
    ROUTES.onboarding,
  );

  const [otpValue, setOtpValue] = useState('');
  const [otpError, setOtpError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState<number>(
    typeof locationState?.cooldown === 'number'
      ? locationState.cooldown
      : 0,
  );
  const [hasResent, setHasResent] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResend = useCallback(async () => {
    if (cooldown > 0 || isSubmitting) return;
    setFormError(null);
    setOtpValue('');
    setOtpError(undefined);

    if (!hasValidEmail) {
      setFormError(t('auth.verify.noPendingEmail'));
      return;
    }

    if (!supabaseReady) {
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setHasResent(true);
      notify.info(t('auth.otp.prototypeNotice'));
      return;
    }

    try {
      const res = await resendVerificationOtp({
        email: emailToVerify,
        type: verificationType,
      });
      setCooldown(res.cooldownSeconds);
      setHasResent(true);
      notify.success(t('auth.otp.resentSuccess'));
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: verificationType === 'recovery' ? 'recovery_otp' : 'signup_otp',
      });
      setFormError(friendlyMessage);
    }
  }, [
    cooldown,
    isSubmitting,
    hasValidEmail,
    supabaseReady,
    resendVerificationOtp,
    emailToVerify,
    verificationType,
    t,
  ]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    if (!hasValidEmail) {
      setFormError(t('auth.verify.noPendingEmail'));
      return;
    }

    if (otpValue.length < 6) {
      setOtpError(t('auth.validation.otpRequired'));
      return;
    }
    if (!/^\d{6}$/.test(otpValue)) {
      setOtpError(t('auth.validation.otpInvalid'));
      return;
    }
    setOtpError(undefined);

    if (!supabaseReady) {
      notify.info(t('auth.otp.prototypeNotice'));
      if (verificationType === 'recovery') {
        navigate(ROUTES.resetPassword, {
          replace: true,
          state: { email: emailToVerify, verifiedRecovery: true },
        });
      } else {
        createDemoSession();
        navigate(intendedDestination, { replace: true });
      }
      return;
    }

    try {
      await verifyEmailOtp({
        email: emailToVerify,
        token: otpValue,
        type: verificationType,
      });

      if (verificationType === 'recovery') {
        notify.success(t('auth.recovery.verifiedSuccess'));
        navigate(ROUTES.resetPassword, {
          replace: true,
          state: { email: emailToVerify, verifiedRecovery: true },
        });
      } else {
        notify.success(t('auth.otp.verifiedSuccess'));
        navigate(intendedDestination, { replace: true });
      }
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: verificationType === 'recovery' ? 'recovery_otp' : 'signup_otp',
      });
      setFormError(friendlyMessage);
    }
  };

  const handleChangeEmail = () => {
    if (verificationType === 'recovery') {
      navigate(ROUTES.forgotPassword);
    } else {
      navigate(ROUTES.signup);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {verificationType === 'recovery'
            ? t('auth.recovery.verifyTitle')
            : t('auth.verify.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-foreground-soft">
          {verificationType === 'recovery'
            ? t('auth.recovery.verifyDescription', { email: maskedEmail })
            : t('auth.verify.description')}
        </p>
        {hasValidEmail ? (
          <p
            data-testid="masked-destination-email"
            className="mt-2 text-xs font-medium text-foreground"
          >
            {t('auth.otp.sentTo', { email: maskedEmail })}
          </p>
        ) : (
          <p className="mt-2 text-xs font-medium text-danger">
            {t('auth.verify.noPendingEmail')}
          </p>
        )}
      </div>

      {hasResent && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/8 p-3 text-xs text-foreground"
        >
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>{t('auth.otp.resendNotice')}</span>
        </div>
      )}

      {verificationType === 'recovery' && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/8 p-3 text-xs text-foreground"
        >
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>{t('auth.recovery.notLoginNotice')}</span>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleVerify} noValidate className="space-y-5">
        <div>
          <OTPInput
            value={otpValue}
            onChange={(val) => {
              setOtpValue(val);
              if (otpError) setOtpError(undefined);
            }}
            invalid={!!otpError}
            disabled={isSubmitting}
          />
          <div className="mt-2">
            <FormMessage id="verify-otp-error">{otpError}</FormMessage>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          {verificationType === 'recovery'
            ? t('auth.recovery.verifyButton')
            : t('auth.verify.verifyEmailButton')}
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-center text-xs">
          <button
            type="button"
            onClick={handleChangeEmail}
            disabled={isSubmitting}
            className="font-medium text-foreground-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            {t('auth.otp.changeEmail')}
          </button>

          {cooldown > 0 ? (
            <span className="text-foreground-muted">
              {t('auth.otp.resendIn', { seconds: cooldown })}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={isSubmitting}
              className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              {t('auth.verify.resendCode')}
            </button>
          )}
        </div>
      </form>

      <AuthPrototypeNotice>
        {supabaseReady
          ? t('auth.status.cloudConnectedBanner')
          : t('auth.otp.prototypeNotice')}
      </AuthPrototypeNotice>

      <div className="text-center">
        <Link
          to={ROUTES.login}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('auth.verify.backToLogin')}
        </Link>
      </div>
    </div>
  );
}

export default VerifyEmailPage;
