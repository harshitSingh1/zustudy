import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { notify } from '@/components/ui/notify';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  maskEmailAddress,
  resolveLocalizedAuthErrorMessage,
} from '@/services/auth/authErrorHandler';
import { useAuthStore } from '@/store/useAuthStore';
import { OTPInput } from '../components/OTPInput';
import { AuthPrototypeNotice } from '../components/AuthPrototypeNotice';
import {
  forgotPasswordSchema,
  type ForgotPasswordSchema,
} from '../schemas/authSchemas';

const RECOVERY_RESEND_COOLDOWN_SECONDS = 30;

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const supabaseReady = isSupabaseConfigured();

  const requestPasswordRecovery = useAuthStore(
    (s) => s.requestPasswordRecovery,
  );
  const verifyRecoveryOtp = useAuthStore((s) => s.verifyRecoveryOtp);
  const resendVerificationOtp = useAuthStore((s) => s.resendVerificationOtp);
  const isSubmittingStore = useAuthStore((s) => s.isSubmitting);

  const [step, setStep] = useState<'request' | 'verify_otp'>('request');
  const [recoveryEmail, setRecoveryEmail] = useState<string>('');
  const [otpValue, setOtpValue] = useState<string>('');
  const [otpError, setOtpError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState<number>(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onBlur',
    defaultValues: {
      email: '',
    },
  });

  const busy = isSubmitting || isSubmittingStore;
  const maskedEmail = maskEmailAddress(recoveryEmail);

  const translateFieldError = (
    message: string | undefined,
  ): string | undefined => {
    if (!message) return undefined;
    if (message.startsWith('auth.')) {
      return t(message as TranslationKey);
    }
    return resolveLocalizedAuthErrorMessage(message, t, {
      flow: 'recovery_otp',
    });
  };

  const onRequestRecoveryCode = async (data: ForgotPasswordSchema) => {
    setFormError(null);
    const normalizedEmail = data.email.trim().toLowerCase();

    if (!supabaseReady) {
      setRecoveryEmail(normalizedEmail);
      setStep('verify_otp');
      setCooldown(RECOVERY_RESEND_COOLDOWN_SECONDS);
      notify.info(t('auth.forgot.prototypeNotice'));
      return;
    }

    try {
      const res = await requestPasswordRecovery({ email: normalizedEmail });
      setRecoveryEmail(res.email);
      setStep('verify_otp');
      setCooldown(res.cooldownSeconds);
      notify.success(t('auth.forgot.sentSuccess'));
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: 'recovery_otp',
      });
      setFormError(friendlyMessage);
    }
  };

  const handleVerifyRecoveryCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFormError(null);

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
      notify.info(t('auth.forgot.prototypeNotice'));
      navigate(ROUTES.resetPassword, {
        state: { email: recoveryEmail, verifiedRecovery: true },
      });
      return;
    }

    try {
      await verifyRecoveryOtp({
        email: recoveryEmail,
        token: otpValue,
      });
      notify.success(t('auth.recovery.verifiedSuccess'));
      navigate(ROUTES.resetPassword, {
        state: { email: recoveryEmail, verifiedRecovery: true },
      });
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: 'recovery_otp',
      });
      setFormError(friendlyMessage);
    }
  };

  const handleResendRecoveryCode = useCallback(async () => {
    if (cooldown > 0 || busy || !recoveryEmail) return;
    setFormError(null);
    setOtpValue('');
    setOtpError(undefined);

    if (!supabaseReady) {
      setCooldown(RECOVERY_RESEND_COOLDOWN_SECONDS);
      notify.info(t('auth.forgot.prototypeNotice'));
      return;
    }

    try {
      const res = await resendVerificationOtp({
        email: recoveryEmail,
        type: 'recovery',
      });
      setCooldown(res.cooldownSeconds);
      notify.success(t('auth.otp.resentSuccess'));
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: 'recovery_otp',
      });
      setFormError(friendlyMessage);
    }
  }, [cooldown, busy, recoveryEmail, supabaseReady, resendVerificationOtp, t]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {step === 'verify_otp'
            ? t('auth.recovery.verifyTitle')
            : t('auth.forgot.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-foreground-soft">
          {step === 'verify_otp'
            ? t('auth.recovery.verifyDescription', { email: maskedEmail })
            : t('auth.forgot.description')}
        </p>
      </div>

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

      {step === 'request' ? (
        <form
          onSubmit={handleSubmit(onRequestRecoveryCode)}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">{t('auth.login.email')}</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder={t('auth.signup.emailPlaceholder')}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'forgot-email-error' : undefined}
              {...register('email')}
            />
            <FormMessage id="forgot-email-error">
              {translateFieldError(errors.email?.message)}
            </FormMessage>
          </div>

          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={busy}
            disabled={busy}
          >
            {t('auth.recovery.sendCodeButton')}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 p-3.5 text-xs text-foreground"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-success"
              aria-hidden="true"
            />
            <span>
              {t('auth.forgot.sentSuccess')} ({maskedEmail})
            </span>
          </div>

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

          <form
            onSubmit={handleVerifyRecoveryCode}
            noValidate
            className="space-y-5"
          >
            <div>
              <OTPInput
                value={otpValue}
                onChange={(val) => {
                  setOtpValue(val);
                  if (otpError) setOtpError(undefined);
                }}
                invalid={!!otpError}
                disabled={busy}
              />
              <div className="mt-2">
                <FormMessage id="recovery-otp-error">{otpError}</FormMessage>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={busy}
              disabled={busy}
            >
              {t('auth.recovery.verifyButton')}
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setOtpValue('');
                  setOtpError(undefined);
                  setFormError(null);
                }}
                disabled={busy}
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
                  onClick={handleResendRecoveryCode}
                  disabled={busy}
                  className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                >
                  {t('auth.verify.resendCode')}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <AuthPrototypeNotice>
        {supabaseReady
          ? t('auth.status.cloudConnectedBanner')
          : t('auth.forgot.prototypeNotice')}
      </AuthPrototypeNotice>

      <div className="text-center">
        <Link
          to={ROUTES.login}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('auth.forgot.backToLogin')}
        </Link>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
