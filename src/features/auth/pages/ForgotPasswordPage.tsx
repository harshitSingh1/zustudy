import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Mail } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';
import { InputGroup } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormMessage } from '@/components/ui/form-message';
import { AuthPrototypeNotice } from '@/features/auth/components/AuthPrototypeNotice';
import { AuthPageFooter } from '@/features/auth/components/AuthPageFooter';
import { forgotPasswordSchema, type ForgotPasswordSchema } from '@/features/auth/schemas/authSchemas';
import { ROUTES } from '@/lib/constants/routes';
import { notify } from '@/components/ui/notify';
import { MotionReveal } from '@/components/motion/MotionPrimitives';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onBlur',
  });

  function onSubmit() {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      notify.info(t('auth.forgot.prototypeNotice'));
    }, 800);
  }

  return (
    <MotionReveal preset="fadeUp">
      <div className="flex flex-col gap-2">
        <h1 className="heading-page">{t('auth.forgot.title')}</h1>
        <p className="text-sm leading-6 text-foreground-soft">{t('auth.forgot.description')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="forgot-email">{t('auth.login.email')}</Label>
          <InputGroup
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder={t('auth.signup.emailPlaceholder')}
            leadingIcon={<Mail className="size-4" />}
            invalid={!!errors.email}
            aria-invalid={!!errors.email || undefined}
            aria-describedby={errors.email ? 'forgot-email-error' : undefined}
            {...register('email')}
          />
          {errors.email && <FormMessage id="forgot-email-error">{t(errors.email.message as never)}</FormMessage>}
        </div>

        <Button type="submit" fullWidth loading={submitting}>
          {t('auth.forgot.sendInstructions')}
        </Button>
      </form>

      <AuthPrototypeNotice>{t('auth.forgot.prototypeNotice')}</AuthPrototypeNotice>

      <AuthPageFooter
        prompt=""
        linkLabel={t('auth.forgot.backToLogin')}
        linkTo={ROUTES.login}
      />
    </MotionReveal>
  );
}
