import type { MouseEvent } from 'react';
import { ArrowRight, CheckCircle2, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { HeroLearningUniverse } from '@/features/landing/components/HeroLearningUniverse';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function HeroSection() {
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

  const handleExploreHowItWorks = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('how-it-works');
    if (target) {
      event.preventDefault();
      target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', '#how-it-works');
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-96 max-w-5xl bg-gradient-focus opacity-10 blur-3xl"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-12 md:px-6 md:pb-24 md:pt-18 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <MotionReveal className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-primary">
            <Target aria-hidden="true" className="size-3.5" />
            {t('landing.hero.eyebrow')}
          </p>
          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
            {t('landing.hero.titleStart')}{' '}
            <span className="bg-gradient-focus bg-clip-text text-transparent">
              {t('landing.hero.titleHighlight')}
            </span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-foreground-soft sm:text-lg">
            {t('landing.hero.body')}
          </p>
          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <Link to={primaryDestination} className={buttonVariants({ size: 'lg' })}>
              {t('landing.hero.primaryCta')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a
              href="#how-it-works"
              onClick={handleExploreHowItWorks}
              className={buttonVariants({ variant: 'outline', size: 'lg' })}
            >
              {t('landing.hero.secondaryCta')}
            </a>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2.5 pt-2 text-sm font-medium text-foreground-soft">
            <li className="inline-flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
              {t('landing.hero.benefit1')}
            </li>
            <li className="inline-flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="size-4 text-primary" />
              {t('landing.hero.benefit2')}
            </li>
            <li className="inline-flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="size-4 text-secondary" />
              {t('landing.hero.benefit3')}
            </li>
          </ul>
        </MotionReveal>

        <MotionReveal preset="scaleIn" className="hidden lg:block">
          <HeroLearningUniverse />
        </MotionReveal>
      </div>
    </section>
  );
}
