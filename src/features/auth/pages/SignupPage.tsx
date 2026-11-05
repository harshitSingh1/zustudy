import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { FormDescription, FormMessage } from '@/components/ui/form-message';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator } from '@/features/auth/components/PasswordStrengthIndicator';
import { GoogleAuthButton } from '@/features/auth/components/GoogleAuthButton';
import { AuthDivider } from '@/features/auth/components/AuthDivider';
import { AuthPrototypeNotice } from '@/features/auth/components/AuthPrototypeNotice';
import { AuthPageFooter } from '@/features/auth/components/AuthPageFooter';
import { signupSchema, type SignupSchema } from '@/features/auth/schemas/authSchemas';
import { ROUTES } from '@/lib/constants/routes';
import { notify } from '@/components/ui/notify';
import { MotionReveal } from '@/components/motion/MotionPrimitives';

export function SignupPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupSchema>({
    resolver: zodResolver(signupSchema),
    mode: 'onBlur',
  });

  const passwordValue = watch('password') ?? '';

  function onSubmit() {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      notify.info(t('auth.signup.prototypeNotice'));
      navigate(ROUTES.verify);
    }, 800);
  }

  return (
    <MotionReveal preset="fadeUp">
      <div className="flex flex-col gap-2">
        <h1 className="heading-page">{t('auth.signup.title')}</h1>
        <p className="text-sm leading-6 text-foreground-soft">{t('auth.signup.description')}</p>
      </div>

      <GoogleAuthButton />
      <AuthDivider />

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="signup-name">{t('auth.signup.fullName')}</Label>
          <Input
            id="signup-name"
            autoComplete="name"
            placeholder={t('auth.signup.fullNamePlaceholder')}
            invalid={!!errors.fullName}
            aria-invalid={!!errors.fullName || undefined}
            aria-describedby={errors.fullName ? 'signup-name-error' : undefined}
            {...register('fullName')}
          />
          {errors.fullName && <FormMessage id="signup-name-error">{t(errors.fullName.message as never)}</FormMessage>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="signup-email">{t('auth.signup.email')}</Label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder={t('auth.signup.emailPlaceholder')}
            invalid={!!errors.email}
            aria-invalid={!!errors.email || undefined}
            aria-describedby={errors.email ? 'signup-email-error' : undefined}
            {...register('email')}
          />
          {errors.email && <FormMessage id="signup-email-error">{t(errors.email.message as never)}</FormMessage>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="signup-password">{t('auth.signup.password')}</Label>
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            invalid={!!errors.password}
            aria-invalid={!!errors.password || undefined}
            aria-describedby={errors.password ? 'signup-password-error' : undefined}
            {...register('password')}
          />
          {errors.password ? (
            <FormMessage id="signup-password-error">{t(errors.password.message as never)}</FormMessage>
          ) : (
            <FormDescription>{t('auth.password.requirements')}</FormDescription>
          )}
          <PasswordStrengthIndicator password={passwordValue} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="signup-confirm">{t('auth.signup.confirmPassword')}</Label>
          <PasswordInput
            id="signup-confirm"
            autoComplete="new-password"
            invalid={!!errors.confirmPassword}
            aria-invalid={!!errors.confirmPassword || undefined}
            aria-describedby={errors.confirmPassword ? 'signup-confirm-error' : undefined}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && <FormMessage id="signup-confirm-error">{t(errors.confirmPassword.message as never)}</FormMessage>}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-start gap-3">
            <Checkbox id="signup-terms" {...register('termsAccepted')} />
            <Label htmlFor="signup-terms" className="text-sm font-normal leading-5 text-foreground-soft">
              {t('auth.signup.termsAccept')}
            </Label>
          </div>
          {errors.termsAccepted && <FormMessage>{t(errors.termsAccepted.message as never)}</FormMessage>}
        </div>

        <Button type="submit" fullWidth loading={submitting}>
          {t('auth.signup.createAccount')}
        </Button>
      </form>

      <AuthPrototypeNotice>{t('auth.signup.prototypeNotice')}</AuthPrototypeNotice>

      <AuthPageFooter
        prompt={t('auth.signup.haveAccount')}
        linkLabel={t('auth.signup.signinLink')}
        linkTo={ROUTES.login}
      />
    </MotionReveal>
  );
}
