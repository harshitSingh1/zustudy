import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';
import { OTPInput } from '@/features/auth/components/OTPInput';
import { AuthPrototypeNotice } from '@/features/auth/components/AuthPrototypeNotice';
import { AuthPageFooter } from '@/features/auth/components/AuthPageFooter';
import { ROUTES } from '@/lib/constants/routes';
import { notify } from '@/components/ui/notify';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { Link } from 'react-router-dom';

const RESEND_COOLDOWN_SECONDS = 30;

export function VerifyEmailPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email ?? '';
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  function handleVerify() {
    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      setError(t('auth.otp.invalid'));
      return;
    }
    setError(null);
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      notify.info(t('auth.otp.prototypeNotice'));
    }, 800);
  }

  function handleResend() {
    setResendTimer(RESEND_COOLDOWN_SECONDS);
    notify.info(t('auth.otp.prototypeNotice'));
  }

  return (
    <MotionReveal preset="fadeUp">
      <div className="flex flex-col gap-2">
        <h1 className="heading-page">{t('auth.verify.title')}</h1>
        <p className="text-sm leading-6 text-foreground-soft">{t('auth.verify.description')}</p>
      </div>

      {email && (
        <p className="text-sm text-foreground-soft">
          {t('auth.otp.sentTo').replace('{email}', email)}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <OTPInput
          value={code}
          onChange={(value) => {
            setCode(value);
            setError(null);
          }}
          invalid={!!error}
          disabled={submitting}
        />
        {error && (
          <p role="alert" className="flex items-center gap-1.5 text-sm text-danger">
            {error}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between">
        {resendTimer > 0 ? (
          <span className="text-sm text-foreground-subtle">
            {t('auth.otp.resendIn').replace('{seconds}', String(resendTimer))}
          </span>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={handleResend}>
            {t('auth.otp.resend')}
          </Button>
        )}
        {email && (
          <Link to={ROUTES.login} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            {t('auth.otp.changeEmail')}
          </Link>
        )}
      </div>

      <Button type="button" fullWidth loading={submitting} onClick={handleVerify}>
        {t('auth.otp.continue')}
      </Button>

      <AuthPrototypeNotice>{t('auth.otp.prototypeNotice')}</AuthPrototypeNotice>

      <AuthPageFooter
        prompt=""
        linkLabel={t('auth.verify.backToLogin')}
        linkTo={ROUTES.login}
      />
    </MotionReveal>
  );
}
