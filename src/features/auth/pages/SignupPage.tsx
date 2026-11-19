import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Gift } from 'lucide-react';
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
import { resolveLocalizedAuthErrorMessage } from '@/services/auth/authErrorHandler';
import { commerceRepository } from '@/services/commerce/commerceRepository';
import { normalizeReferralCode } from '@/services/commerce/referralEngine';
import { useAuthStore } from '@/store/useAuthStore';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { AuthDivider } from '../components/AuthDivider';
import { PasswordStrengthIndicator } from '../components/PasswordStrengthIndicator';
import { signupSchema, type SignupSchema } from '../schemas/authSchemas';

const PENDING_REFERRAL_STORAGE_KEY = 'zustudy.pending_referral_code';

export function SignupPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const supabaseReady = isSupabaseConfigured();

  const signUpWithEmail = useAuthStore((s) => s.signUpWithEmail);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const isSubmittingStore = useAuthStore((s) => s.isSubmitting);
  const [formError, setFormError] = useState<string | null>(null);

  const referralCodeFromUrl = normalizeReferralCode(
    searchParams.get('ref') || '',
  );

  useEffect(() => {
    if (referralCodeFromUrl && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(
          PENDING_REFERRAL_STORAGE_KEY,
          referralCodeFromUrl,
        );
      } catch {
        // ignore storage errors
      }
    }
  }, [referralCodeFromUrl]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupSchema>({
    resolver: zodResolver(signupSchema),
    mode: 'onBlur',
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      termsAccepted: false,
    },
  });

  const passwordValue = watch('password', '');
  const termsAcceptedValue = watch('termsAccepted', false);
  const busy = isSubmitting || isSubmittingStore;

  const translateFieldError = (
    message: string | undefined,
  ): string | undefined => {
    if (!message) return undefined;
    if (message.startsWith('auth.')) {
      return t(message as TranslationKey);
    }
    return resolveLocalizedAuthErrorMessage(message, t, { flow: 'signup' });
  };

  const onSubmit = async (data: SignupSchema) => {
    setFormError(null);

    if (!supabaseReady) {
      notify.info(t('auth.signup.prototypeNotice'));
      navigate(ROUTES.verify, {
        state: {
          email: data.email.trim().toLowerCase(),
          type: 'signup',
          from: ROUTES.onboarding,
        },
      });
      return;
    }

    try {
      const result = await signUpWithEmail({
        fullName: data.fullName,
        email: data.email,
        password: data.password,
      });

      if (result.status === 'authenticated') {
        const pendingCode =
          referralCodeFromUrl ||
          (typeof window !== 'undefined'
            ? window.sessionStorage.getItem(PENDING_REFERRAL_STORAGE_KEY) || ''
            : '');
        const signedInUser = useAuthStore.getState().user;
        if (pendingCode && signedInUser?.id) {
          void commerceRepository.attributeReferralSignup({
            inviteeUserId: signedInUser.id,
            inviteeLabel: data.fullName,
            rawReferralCode: pendingCode,
          });
          try {
            window.sessionStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
        notify.success(t('auth.signup.success'));
        navigate(ROUTES.onboarding, { replace: true });
        return;
      }

      notify.info(t('auth.signup.verificationRequired'));
      navigate(ROUTES.verify, {
        state: {
          email: result.email,
          type: 'signup',
          cooldown: 30,
          from: ROUTES.onboarding,
        },
      });
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: 'signup',
      });
      setFormError(friendlyMessage);
    }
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
      await signInWithGoogle({ redirectPath: ROUTES.onboarding });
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
          {t('auth.signup.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-foreground-soft">
          {t('auth.signup.description')}
        </p>
      </div>

      {referralCodeFromUrl && (
        <div
          data-testid="signup-referral-banner"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200"
        >
          <Gift className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            Invited with study referral code{' '}
            <strong className="font-mono">{referralCodeFromUrl}</strong>. Verify
            your account and start studying to qualify your friend for Z-Coins
            rewards.
          </span>
        </div>
      )}

      <GoogleAuthButton onClick={handleGoogleClick} disabled={busy} />

      <AuthDivider />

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

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Full Name */}
        <div className="space-y-1.5">
          <Label htmlFor="signup-name">{t('auth.signup.fullName')}</Label>
          <Input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder={t('auth.signup.fullNamePlaceholder')}
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? 'signup-name-error' : undefined}
            {...register('fullName')}
          />
          <FormMessage id="signup-name-error">
            {translateFieldError(errors.fullName?.message)}
          </FormMessage>
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <Label htmlFor="signup-email">{t('auth.signup.email')}</Label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder={t('auth.signup.emailPlaceholder')}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'signup-email-error' : undefined}
            {...register('email')}
          />
          <FormMessage id="signup-email-error">
            {translateFieldError(errors.email?.message)}
          </FormMessage>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <Label htmlFor="signup-password">{t('auth.signup.password')}</Label>
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby="signup-password-strength signup-password-error"
            {...register('password')}
          />
          <div id="signup-password-strength">
            <PasswordStrengthIndicator password={passwordValue} />
          </div>
          <FormMessage id="signup-password-error">
            {translateFieldError(errors.password?.message)}
          </FormMessage>
        </div>

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <Label htmlFor="signup-confirm-password">
            {t('auth.signup.confirmPassword')}
          </Label>
          <PasswordInput
            id="signup-confirm-password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={
              errors.confirmPassword ? 'signup-confirm-error' : undefined
            }
            {...register('confirmPassword')}
          />
          <FormMessage id="signup-confirm-error">
            {translateFieldError(errors.confirmPassword?.message)}
          </FormMessage>
        </div>

        {/* Terms Acceptance - Controlled boolean integration with Radix Checkbox */}
        <div className="space-y-1.5">
          <div className="flex items-start gap-2.5">
            <Checkbox
              id="signup-terms"
              checked={termsAcceptedValue === true}
              onCheckedChange={(checked) => {
                setValue('termsAccepted', checked === true, {
                  shouldValidate: true,
                  shouldDirty: true,
                  shouldTouch: true,
                });
              }}
              aria-invalid={!!errors.termsAccepted}
              aria-describedby={
                errors.termsAccepted ? 'signup-terms-error' : undefined
              }
              className="mt-0.5"
            />
            <Label
              htmlFor="signup-terms"
              className="cursor-pointer text-xs leading-relaxed text-foreground-soft"
            >
              {t('auth.signup.termsAccept')}
            </Label>
          </div>
          <FormMessage id="signup-terms-error">
            {translateFieldError(errors.termsAccepted?.message)}
          </FormMessage>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={busy}
          disabled={busy}
        >
          {t('auth.signup.createAccount')}
        </Button>
      </form>

      <p className="text-center text-sm text-foreground-soft">
        {t('auth.signup.haveAccount')}{' '}
        <Link
          to={ROUTES.login}
          className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          {t('auth.signup.signinLink')}
        </Link>
      </p>
    </div>
  );
}

export default SignupPage;
