import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, ShieldAlert } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { FormMessage } from '@/components/ui/form-message';
import { notify } from '@/components/ui/notify';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { resolveLocalizedAuthErrorMessage } from '@/services/auth/authErrorHandler';
import { useAuthStore } from '@/store/useAuthStore';
import { PasswordStrengthIndicator } from '../components/PasswordStrengthIndicator';
import { AuthPrototypeNotice } from '../components/AuthPrototypeNotice';
import {
  resetPasswordSchema,
  type ResetPasswordSchema,
} from '../schemas/authSchemas';

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const supabaseReady = isSupabaseConfigured();

  const updatePassword = useAuthStore((s) => s.updatePassword);
  const isPasswordRecoveryMode = useAuthStore((s) => s.isPasswordRecoveryMode);
  const authStatus = useAuthStore((s) => s.status);
  const isSubmittingStore = useAuthStore((s) => s.isSubmitting);

  const locationState = location.state as {
    email?: string;
    verifiedRecovery?: boolean;
  } | null;

  const hasVerifiedRecoveryContext =
    !supabaseReady ||
    isPasswordRecoveryMode ||
    Boolean(locationState?.verifiedRecovery) ||
    authStatus === 'authenticated';

  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordValue = watch('newPassword', '');
  const busy = isSubmitting || isSubmittingStore;

  const translateFieldError = (
    message: string | undefined,
  ): string | undefined => {
    if (!message) return undefined;
    if (message.startsWith('auth.')) {
      return t(message as TranslationKey);
    }
    return resolveLocalizedAuthErrorMessage(message, t, {
      flow: 'reset_password',
    });
  };

  const onSubmit = async (data: ResetPasswordSchema) => {
    setFormError(null);

    if (!supabaseReady) {
      notify.info(t('auth.reset.prototypeNotice'));
      navigate(ROUTES.login, {
        replace: true,
        state: { passwordResetSuccess: true },
      });
      return;
    }

    if (!hasVerifiedRecoveryContext) {
      setFormError(t('auth.errors.recoverySessionRequired'));
      return;
    }

    try {
      await updatePassword({ newPassword: data.newPassword });
      notify.success(t('auth.reset.success'));
      navigate(ROUTES.login, {
        replace: true,
        state: { passwordResetSuccess: true },
      });
    } catch (err) {
      const friendlyMessage = resolveLocalizedAuthErrorMessage(err, t, {
        flow: 'reset_password',
      });
      setFormError(friendlyMessage);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t('auth.reset.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-foreground-soft">
          {t('auth.reset.description')}
        </p>
      </div>

      {!hasVerifiedRecoveryContext && (
        <div
          role="status"
          className="space-y-2 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs text-foreground"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-warning"
              aria-hidden="true"
            />
            <span>{t('auth.recovery.sessionRequiredNotice')}</span>
          </div>
          <div>
            <Link
              to={ROUTES.forgotPassword}
              className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              {t('auth.recovery.requestNewCodeLink')} →
            </Link>
          </div>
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

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* New Password */}
        <div className="space-y-1.5">
          <Label htmlFor="reset-new-password">
            {t('auth.reset.newPassword')}
          </Label>
          <PasswordInput
            id="reset-new-password"
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            aria-describedby="reset-password-strength reset-new-password-error"
            {...register('newPassword')}
          />
          <div id="reset-password-strength">
            <PasswordStrengthIndicator password={newPasswordValue} />
          </div>
          <FormMessage id="reset-new-password-error">
            {translateFieldError(errors.newPassword?.message)}
          </FormMessage>
        </div>

        {/* Confirm New Password */}
        <div className="space-y-1.5">
          <Label htmlFor="reset-confirm-password">
            {t('auth.reset.confirmPassword')}
          </Label>
          <PasswordInput
            id="reset-confirm-password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={
              errors.confirmPassword ? 'reset-confirm-error' : undefined
            }
            {...register('confirmPassword')}
          />
          <FormMessage id="reset-confirm-error">
            {translateFieldError(errors.confirmPassword?.message)}
          </FormMessage>
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={busy}
          disabled={busy}
        >
          {t('auth.reset.save')}
        </Button>
      </form>

      <AuthPrototypeNotice>
        {supabaseReady
          ? t('auth.status.cloudConnectedBanner')
          : t('auth.reset.prototypeNotice')}
      </AuthPrototypeNotice>

      <div className="text-center">
        <Link
          to={ROUTES.login}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('auth.reset.backToLogin')}
        </Link>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
