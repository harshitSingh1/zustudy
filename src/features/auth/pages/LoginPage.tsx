import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Mail } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';
import { InputGroup } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { FormMessage } from '@/components/ui/form-message';
import { PasswordInput } from '@/components/ui/password-input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { GoogleAuthButton } from '@/features/auth/components/GoogleAuthButton';
import { AuthDivider } from '@/features/auth/components/AuthDivider';
import { AuthPrototypeNotice } from '@/features/auth/components/AuthPrototypeNotice';
import { AuthPageFooter } from '@/features/auth/components/AuthPageFooter';
import { loginSchema, otpEmailSchema, type OtpEmailSchema } from '@/features/auth/schemas/authSchemas';
import type { LoginMode } from '@/features/auth/types/auth';
import { ROUTES } from '@/lib/constants/routes';
import { notify } from '@/components/ui/notify';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { Link } from 'react-router-dom';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<LoginMode>('password');
  const [submitting, setSubmitting] = useState(false);

  const passwordForm = useForm<{ email: string; password: string; rememberMe: boolean }>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { rememberMe: false },
  });

  const otpForm = useForm<OtpEmailSchema>({
    resolver: zodResolver(otpEmailSchema),
    mode: 'onBlur',
  });

  function handlePasswordSubmit() {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      notify.info(t('auth.login.prototypeNotice'));
    }, 800);
  }

  function handleOtpSubmit() {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      navigate(ROUTES.verify);
    }, 600);
  }

  function handleDemoExplore() {
    navigate(ROUTES.dashboard);
  }

  return (
    <MotionReveal preset="fadeUp">
      <div className="flex flex-col gap-2">
        <h1 className="heading-page">{t('auth.login.title')}</h1>
        <p className="text-sm leading-6 text-foreground-soft">{t('auth.login.description')}</p>
      </div>

      <SegmentedControl
        options={[
          { value: 'password', label: t('auth.login.signInWithPassword') },
          { value: 'otp', label: t('auth.login.signInWithOtp') },
        ]}
        value={mode}
        onValueChange={(value) => setMode(value as LoginMode)}
        label={t('auth.login.signIn')}
      />

      {mode === 'password' ? (
        <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="login-email">{t('auth.login.email')}</Label>
            <InputGroup
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder={t('auth.signup.emailPlaceholder')}
              leadingIcon={<Mail className="size-4" />}
              invalid={!!passwordForm.formState.errors.email}
              aria-invalid={!!passwordForm.formState.errors.email || undefined}
              aria-describedby={passwordForm.formState.errors.email ? 'login-email-error' : undefined}
              {...passwordForm.register('email')}
            />
            {passwordForm.formState.errors.email && (
              <FormMessage id="login-email-error">{t(passwordForm.formState.errors.email.message as never)}</FormMessage>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">{t('auth.login.password')}</Label>
              <Link to={ROUTES.forgotPassword} className="text-xs font-medium text-primary underline-offset-4 hover:underline">
                {t('auth.login.forgotPassword')}
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              invalid={!!passwordForm.formState.errors.password}
              aria-invalid={!!passwordForm.formState.errors.password || undefined}
              aria-describedby={passwordForm.formState.errors.password ? 'login-password-error' : undefined}
              {...passwordForm.register('password')}
            />
            {passwordForm.formState.errors.password && (
              <FormMessage id="login-password-error">{t(passwordForm.formState.errors.password.message as never)}</FormMessage>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Checkbox id="login-remember" {...passwordForm.register('rememberMe')} />
            <Label htmlFor="login-remember" className="text-sm font-normal leading-5 text-foreground-soft">
              {t('auth.login.rememberMe')}
            </Label>
          </div>

          <Button type="submit" fullWidth loading={submitting}>
            {t('auth.login.signIn')}
          </Button>
        </form>
      ) : (
        <form onSubmit={otpForm.handleSubmit(handleOtpSubmit)} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="otp-email">{t('auth.login.email')}</Label>
            <InputGroup
              id="otp-email"
              type="email"
              autoComplete="email"
              placeholder={t('auth.signup.emailPlaceholder')}
              leadingIcon={<Mail className="size-4" />}
              invalid={!!otpForm.formState.errors.email}
              aria-invalid={!!otpForm.formState.errors.email || undefined}
              aria-describedby={otpForm.formState.errors.email ? 'otp-email-error' : undefined}
              {...otpForm.register('email')}
            />
            {otpForm.formState.errors.email && (
              <FormMessage id="otp-email-error">{t(otpForm.formState.errors.email.message as never)}</FormMessage>
            )}
          </div>

          <Button type="submit" fullWidth loading={submitting}>
            {t('auth.otp.continue')}
          </Button>
        </form>
      )}

      <AuthDivider />
      <GoogleAuthButton />

      <Button type="button" variant="ghost" fullWidth onClick={handleDemoExplore}>
        {t('auth.login.demoExplore')}
      </Button>

      <AuthPrototypeNotice>{t('auth.login.prototypeNotice')}</AuthPrototypeNotice>

      <AuthPageFooter
        prompt={t('auth.login.noAccount')}
        linkLabel={t('auth.login.createAccountLink')}
        linkTo={ROUTES.signup}
      />
    </MotionReveal>
  );
}
