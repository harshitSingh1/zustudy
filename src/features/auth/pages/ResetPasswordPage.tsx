import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FormDescription, FormMessage } from '@/components/ui/form-message';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator } from '@/features/auth/components/PasswordStrengthIndicator';
import { AuthPrototypeNotice } from '@/features/auth/components/AuthPrototypeNotice';
import { AuthPageFooter } from '@/features/auth/components/AuthPageFooter';
import { resetPasswordSchema, type ResetPasswordSchema } from '@/features/auth/schemas/authSchemas';
import { ROUTES } from '@/lib/constants/routes';
import { notify } from '@/components/ui/notify';
import { MotionReveal } from '@/components/motion/MotionPrimitives';

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
  });

  const passwordValue = watch('password') ?? '';

  function onSubmit() {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      notify.info(t('auth.reset.prototypeNotice'));
    }, 800);
  }

  return (
    <MotionReveal preset="fadeUp">
      <div className="flex flex-col gap-2">
        <h1 className="heading-page">{t('auth.reset.title')}</h1>
        <p className="text-sm leading-6 text-foreground-soft">{t('auth.reset.description')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="reset-password">{t('auth.reset.newPassword')}</Label>
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            invalid={!!errors.password}
            aria-invalid={!!errors.password || undefined}
            aria-describedby={errors.password ? 'reset-password-error' : undefined}
            {...register('password')}
          />
          {errors.password ? (
            <FormMessage id="reset-password-error">{t(errors.password.message as never)}</FormMessage>
          ) : (
            <FormDescription>{t('auth.password.requirements')}</FormDescription>
          )}
          <PasswordStrengthIndicator password={passwordValue} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="reset-confirm">{t('auth.reset.confirmPassword')}</Label>
          <PasswordInput
            id="reset-confirm"
            autoComplete="new-password"
            invalid={!!errors.confirmPassword}
            aria-invalid={!!errors.confirmPassword || undefined}
            aria-describedby={errors.confirmPassword ? 'reset-confirm-error' : undefined}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && <FormMessage id="reset-confirm-error">{t(errors.confirmPassword.message as never)}</FormMessage>}
        </div>

        <Button type="submit" fullWidth loading={submitting}>
          {t('auth.reset.save')}
        </Button>
      </form>

      <AuthPrototypeNotice>{t('auth.reset.prototypeNotice')}</AuthPrototypeNotice>

      <AuthPageFooter
        prompt=""
        linkLabel={t('auth.reset.backToLogin')}
        linkTo={ROUTES.login}
      />
    </MotionReveal>
  );
}
