import type { MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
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
      {/* Subtle architectural focal glow behind the workspace */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 right-0 h-[28rem] w-[42rem] rounded-full bg-gradient-focus opacity-[0.08] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-primary/10 opacity-40 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-16 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12">
        {/* Left Column: Focused Editorial Statement & Actions */}
        <MotionReveal className="space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {t('landing.hero.eyebrow')}
          </p>

          <h1 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
            <span className="block">{t('landing.hero.titleStart')}</span>{' '}
            <span className="mt-1 block bg-gradient-focus bg-clip-text text-transparent">
              {t('landing.hero.titleHighlight')}
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-foreground-soft sm:text-lg">
            {t('landing.hero.body')}
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <Link
              to={primaryDestination}
              className={buttonVariants({ size: 'lg' })}
            >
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

          <div
            aria-label={t('landing.hero.eyebrow')}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/60 pt-5 text-xs font-medium text-foreground-soft sm:text-sm"
          >
            <span>{t('landing.hero.benefit1')}</span>
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
            <span>{t('landing.hero.benefit2')}</span>
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
            <span>{t('landing.hero.benefit3')}</span>
          </div>
        </MotionReveal>

        {/* Right Column (Desktop) & Below Copy (Mobile): Interactive Connected Study Workspace */}
        <MotionReveal preset="scaleIn" className="w-full">
          <HeroLearningUniverse />
        </MotionReveal>
      </div>
    </section>
  );
}
