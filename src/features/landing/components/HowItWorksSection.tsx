import type { ReactNode } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

interface JourneyStep {
  number: string;
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  accentColor: string;
  renderIllustration: () => ReactNode;
}

const STEPS: JourneyStep[] = [
  {
    number: '01',
    titleKey: 'landing.how.step1.title',
    bodyKey: 'landing.how.step1.body',
    accentColor: 'from-primary/20 to-secondary/10 border-primary/40 text-primary',
    renderIllustration: () => (
      <svg viewBox="0 0 220 130" fill="none" aria-hidden="true" className="h-28 w-full">
        <rect x="24" y="18" width="172" height="94" rx="16" fill="#1E293B" stroke="#3B82F6" strokeOpacity="0.45" />
        <circle cx="64" cy="54" r="18" fill="#2563EB" fillOpacity="0.28" stroke="#60A5FA" strokeWidth="2" />
        <circle cx="64" cy="49" r="6" fill="#93C5FD" />
        <path d="M52 65 C55 58, 73 58, 76 65" stroke="#93C5FD" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="96" y1="44" x2="168" y2="44" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
        <line x1="96" y1="58" x2="146" y2="58" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
        <rect x="44" y="84" width="38" height="14" rx="7" fill="#3B82F6" fillOpacity="0.3" />
        <rect x="90" y="84" width="44" height="14" rx="7" fill="#8B5CF6" fillOpacity="0.3" />
        <rect x="142" y="84" width="34" height="14" rx="7" fill="#10B981" fillOpacity="0.3" />
      </svg>
    ),
  },
  {
    number: '02',
    titleKey: 'landing.how.step2.title',
    bodyKey: 'landing.how.step2.body',
    accentColor: 'from-secondary/20 to-primary/10 border-secondary/40 text-secondary',
    renderIllustration: () => (
      <svg viewBox="0 0 220 130" fill="none" aria-hidden="true" className="h-28 w-full">
        <rect x="24" y="18" width="172" height="94" rx="16" fill="#1E293B" stroke="#8B5CF6" strokeOpacity="0.45" />
        <rect x="42" y="34" width="110" height="16" rx="6" fill="#3B82F6" fillOpacity="0.8" />
        <rect x="64" y="57" width="114" height="16" rx="6" fill="#8B5CF6" fillOpacity="0.8" />
        <rect x="42" y="80" width="92" height="16" rx="6" fill="#10B981" fillOpacity="0.8" />
        <circle cx="168" cy="88" r="10" fill="#F59E0B" fillOpacity="0.25" stroke="#FBBF24" strokeWidth="2" />
        <path d="M164 88 L167 91 L173 85" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    number: '03',
    titleKey: 'landing.how.step3.title',
    bodyKey: 'landing.how.step3.body',
    accentColor: 'from-accent/20 to-primary/10 border-accent/40 text-accent',
    renderIllustration: () => (
      <svg viewBox="0 0 220 130" fill="none" aria-hidden="true" className="h-28 w-full">
        <rect x="24" y="18" width="172" height="94" rx="16" fill="#1E293B" stroke="#38BDF8" strokeOpacity="0.45" />
        <circle cx="110" cy="65" r="32" stroke="#334155" strokeWidth="6" />
        <path d="M110 33 A32 32 0 1 1 80 76" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" />
        <line x1="110" y1="65" x2="110" y2="46" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
        <line x1="110" y1="65" x2="124" y2="72" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="110" cy="65" r="4" fill="#38BDF8" />
      </svg>
    ),
  },
  {
    number: '04',
    titleKey: 'landing.how.step4.title',
    bodyKey: 'landing.how.step4.body',
    accentColor: 'from-warning/20 to-secondary/10 border-warning/40 text-warning',
    renderIllustration: () => (
      <svg viewBox="0 0 220 130" fill="none" aria-hidden="true" className="h-28 w-full">
        <rect x="24" y="18" width="172" height="94" rx="16" fill="#1E293B" stroke="#F59E0B" strokeOpacity="0.45" />
        <rect x="42" y="36" width="88" height="24" rx="7" fill="#0F172A" stroke="#38BDF8" strokeOpacity="0.6" />
        <line x1="54" y1="48" x2="114" y2="48" stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round" />
        <rect x="42" y="68" width="88" height="24" rx="7" fill="#0F172A" stroke="#F59E0B" strokeOpacity="0.6" />
        <line x1="54" y1="80" x2="104" y2="80" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M148 52 A18 18 0 1 1 144 74"
          stroke="#FBBF24"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <polygon points="145,45 154,53 143,56" fill="#FBBF24" />
      </svg>
    ),
  },
  {
    number: '05',
    titleKey: 'landing.how.step5.title',
    bodyKey: 'landing.how.step5.body',
    accentColor: 'from-success/20 to-primary/10 border-success/40 text-success',
    renderIllustration: () => (
      <svg viewBox="0 0 220 130" fill="none" aria-hidden="true" className="h-28 w-full">
        <rect x="24" y="18" width="172" height="94" rx="16" fill="#1E293B" stroke="#10B981" strokeOpacity="0.45" />
        <rect x="48" y="76" width="16" height="22" rx="4" fill="#3B82F6" fillOpacity="0.65" />
        <rect x="76" y="64" width="16" height="34" rx="4" fill="#6366F1" fillOpacity="0.75" />
        <rect x="104" y="50" width="16" height="48" rx="4" fill="#38BDF8" fillOpacity="0.85" />
        <rect x="132" y="36" width="16" height="62" rx="4" fill="#10B981" />
        <path d="M48 68 Q92 48 140 30" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="168" cy="44" r="11" fill="#F59E0B" fillOpacity="0.25" stroke="#FBBF24" strokeWidth="2" />
        <polygon points="168,37 172,45 164,45" fill="#FEF08A" />
      </svg>
    ),
  },
];

export function HowItWorksSection() {
  const { t } = useTranslation();
  const isAuthenticated = useAuthStore(
    (state) => state.status === 'authenticated' && Boolean(state.user),
  );
  const onboardingCompleted = useOnboardingStore(
    (state) => state.profile.onboardingCompleted,
  );

  const ctaTarget = isAuthenticated
    ? onboardingCompleted
      ? ROUTES.dashboard
      : ROUTES.onboarding
    : ROUTES.signup;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative scroll-mt-20 border-b border-border/60 bg-surface/30 py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {/* Section Header */}
        <MotionReveal className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-secondary">
            <Compass aria-hidden="true" className="size-3.5" />
            {t('landing.how.eyebrow')}
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
          >
            {t('landing.how.title')}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-foreground-soft sm:text-lg">
            {t('landing.how.subtitle')}
          </p>
        </MotionReveal>

        {/* Connected 5-Step Student Journey */}
        <div className="relative mt-16">
          {/* Desktop Connecting Spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-8 hidden h-[calc(100%-4rem)] w-px -translate-x-1/2 bg-gradient-to-b from-primary/50 via-secondary/50 to-success/50 lg:block"
          />

          <ol className="space-y-8 lg:space-y-12">
            {STEPS.map((step, index) => {
              const isEven = index % 2 === 1;
              return (
                <li key={step.number} className="relative">
                  <MotionReveal className="grid items-center gap-6 rounded-3xl border border-border bg-surface/80 p-6 shadow-card backdrop-blur-sm md:p-8 lg:grid-cols-12 lg:gap-10">
                    {/* Text Content */}
                    <div
                      className={`space-y-3 lg:col-span-7 ${
                        isEven ? 'lg:order-2 lg:pl-6' : 'lg:order-1 lg:pr-6'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex size-10 items-center justify-center rounded-xl border bg-gradient-to-br text-sm font-extrabold tabular-nums ${step.accentColor}`}
                        >
                          {step.number}
                        </span>
                        <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                          {t(step.titleKey)}
                        </h3>
                      </div>
                      <p className="text-sm leading-relaxed text-foreground-soft sm:text-base">
                        {t(step.bodyKey)}
                      </p>
                    </div>

                    {/* Visual Illustration */}
                    <div
                      className={`overflow-hidden rounded-2xl border border-border/70 bg-background/70 p-3 lg:col-span-5 ${
                        isEven ? 'lg:order-1' : 'lg:order-2'
                      }`}
                    >
                      {step.renderIllustration()}
                    </div>
                  </MotionReveal>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Bottom CTA */}
        <MotionReveal className="mt-14 flex flex-col items-center gap-3 text-center">
          <Link to={ctaTarget} className={buttonVariants({ size: 'lg' })}>
            {t('landing.how.ctaButton')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <p className="text-xs text-foreground-soft">{t('landing.how.ctaSubtext')}</p>
        </MotionReveal>
      </div>
    </section>
  );
}
