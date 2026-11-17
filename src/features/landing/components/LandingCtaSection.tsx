import type { MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { getLandingShowcaseCopy } from '@/features/landing/components/landingShowcaseCopy';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function LandingCtaSection() {
  const { t, language } = useTranslation();
  const copy = getLandingShowcaseCopy(language);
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

  const handleExploreExperience = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('how-it-works');
    if (target) {
      event.preventDefault();
      target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', '#how-it-works');
    }
  };

  return (
    <section className="relative overflow-hidden py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <MotionReveal className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-surface-elevated via-surface to-primary/10 p-8 shadow-card sm:p-12 md:p-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-secondary/15 blur-3xl"
          />

          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                {t('landing.hero.eyebrow')}
              </p>
              <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                {t('landing.cta.title')}
              </h2>
              <p className="max-w-xl text-base leading-relaxed text-foreground-soft sm:text-lg">
                {t('landing.cta.body')}
              </p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                <Link to={primaryDestination} className={buttonVariants({ size: 'lg' })}>
                  {t('landing.cta.primary')}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <a
                  href="#how-it-works"
                  onClick={handleExploreExperience}
                  className={buttonVariants({ variant: 'outline', size: 'lg' })}
                >
                  {t('landing.cta.secondary')}
                </a>
              </div>
            </div>

            {/* Subtle Vector Progress Motif (Plan -> Focus -> Practise -> Progress) */}
            <div className="rounded-2xl border border-border/70 bg-background/80 p-5 backdrop-blur-sm">
              <svg
                viewBox="0 0 360 88"
                fill="none"
                aria-hidden="true"
                className="h-20 w-full"
              >
                <defs>
                  <linearGradient id="cta-rhythm-line" x1="24" y1="44" x2="336" y2="44" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="50%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
                <line
                  x1="38"
                  y1="38"
                  x2="322"
                  y2="38"
                  stroke="url(#cta-rhythm-line)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="38" cy="38" r="10" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
                <circle cx="38" cy="38" r="4" fill="#38BDF8" />

                <circle cx="132" cy="38" r="10" fill="#0F172A" stroke="#6366F1" strokeWidth="2.5" />
                <circle cx="132" cy="38" r="4" fill="#6366F1" />

                <circle cx="228" cy="38" r="10" fill="#0F172A" stroke="#8B5CF6" strokeWidth="2.5" />
                <circle cx="228" cy="38" r="4" fill="#8B5CF6" />

                <circle cx="322" cy="38" r="12" fill="#10B981" fillOpacity="0.2" stroke="#10B981" strokeWidth="2.5" />
                <path
                  d="M317.5 38 L320.5 41 L326.5 35"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="mt-1 grid grid-cols-4 gap-2 text-center">
                {copy.rhythm.stages.map((stage) => (
                  <div key={stage.id}>
                    <p className="font-mono text-[10px] font-bold text-primary">
                      {stage.stepNumber}
                    </p>
                    <p className="text-xs font-semibold text-foreground">
                      {stage.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
