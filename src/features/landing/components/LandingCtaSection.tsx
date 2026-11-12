import type { MouseEvent } from 'react';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function LandingCtaSection() {
  const { t } = useTranslation();
  const isAuthenticated = useAuthStore(
    (state) => state.status === 'authenticated' && Boolean(state.user),
  );
  const onboardingCompleted = useOnboardingStore(
    (state) => state.profile.onboardingCompleted,
  );

  const primaryDestination = isAuthenticated
    ? onboardingCompleted
      ? ROUTES.dashboard
      : ROUTES.onboarding
    : ROUTES.signup;

  const handleExploreFeatures = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('features');
    if (target) {
      event.preventDefault();
      target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', '#features');
    }
  };

  return (
    <section className="relative overflow-hidden py-20 md:py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <MotionReveal className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-surface via-surface to-primary/10 p-8 text-center shadow-card sm:p-12 md:p-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-secondary/15 blur-3xl"
          />

          <div className="relative z-10 mx-auto max-w-2xl space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <GraduationCap aria-hidden="true" className="size-3.5" />
              {t('landing.hero.eyebrow')}
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t('landing.cta.title')}
            </h2>
            <p className="text-base leading-relaxed text-foreground-soft sm:text-lg">
              {t('landing.cta.body')}
            </p>
            <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
              <Link to={primaryDestination} className={buttonVariants({ size: 'lg' })}>
                {t('landing.cta.primary')}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <a
                href="#features"
                onClick={handleExploreFeatures}
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                {t('landing.cta.secondary')}
              </a>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
