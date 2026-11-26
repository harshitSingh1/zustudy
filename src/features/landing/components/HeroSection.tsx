import type { MouseEvent } from 'react';
import { ArrowRight, CalendarDays, Timer, BookOpen, Zap, Activity, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { HeroLearningUniverse } from '@/features/landing/components/HeroLearningUniverse';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function HeroSection() {
  const { t, language } = useTranslation();
  const journeyLabels = language === 'hi' ? ['योजना', 'फोकस', 'अभ्यास', 'प्रतियोगिता', 'प्रगति', 'उपलब्धि'] : language === 'hinglish' ? ['Plan', 'Focus', 'Practise', 'Compete', 'Progress', 'Achieve'] : ['Plan', 'Focus', 'Practise', 'Compete', 'Progress', 'Achieve'];
  const journeyDescription = language === 'hi' ? 'विषय, समय सारणी, फोकस, प्रश्न अभ्यास, स्पीड मैथ स्प्रिंट और लीग — आपकी पूरी पढ़ाई एक साथ।' : language === 'hinglish' ? 'Subjects, timetable, focus, question practice, Speed Math Sprint aur leagues — aapki poori study journey ek saath.' : 'A connected study ecosystem for your entire learning journey — plan, study, practise, compete, and grow with subjects, focus, challenges, leagues, progress, and achievements.';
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
    <section className="hero-journey-section relative overflow-hidden border-b border-border/60">
      {/* Subtle architectural focal glow behind the workspace */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 right-0 h-[28rem] w-[42rem] rounded-full bg-gradient-focus opacity-[0.08] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-primary/10 opacity-40 blur-3xl"
      />

      <div className="hero-journey-layout mx-auto grid items-center">
        {/* Left Column: Focused Editorial Statement & Actions */}
        <MotionReveal className="hero-journey-copy min-w-0 space-y-5 lg:space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {t('landing.hero.eyebrow')}
          </p>

          <h1 className="hero-journey-title font-extrabold leading-[1.14] tracking-tight text-foreground">
            <span className="block">{t('landing.hero.titleStart')}</span>{' '}
            <span className="hero-gradient-heading mt-0.5 block bg-gradient-focus bg-clip-text text-transparent">
              {t('landing.hero.titleHighlight')}
            </span>
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-foreground-soft lg:text-[1.0625rem]">
            {journeyDescription}
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              to={primaryDestination}
              className={buttonVariants({ size: 'lg' }) + ' max-sm:w-full max-sm:whitespace-normal text-center'}
            >
              {t('landing.hero.primaryCta')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a
              href="#how-it-works"
              onClick={handleExploreHowItWorks}
              className={buttonVariants({ variant: 'outline', size: 'lg' }) + ' max-sm:w-full max-sm:whitespace-normal text-center'}
            >
              {t('landing.hero.secondaryCta')}
            </a>
          </div>

          <div className="hero-journey-benefits grid max-w-lg grid-cols-3 gap-3 pt-5 sm:grid-cols-6">
            {[CalendarDays, Timer, BookOpen, Zap, Activity, Trophy].map((Icon, index) => (
              <div key={index} className="flex flex-col items-center gap-2 text-center text-xs font-semibold text-foreground-soft">
                <span className={'grid size-9 place-items-center rounded-xl ' + ['bg-sky-500/10 text-sky-500','bg-violet-500/10 text-violet-500','bg-indigo-500/10 text-indigo-500','bg-orange-500/10 text-orange-500','bg-teal-500/10 text-teal-500','bg-amber-500/10 text-amber-500'][index]}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                {journeyLabels[index]}
              </div>
            ))}
          </div>
        </MotionReveal>

        {/* Right Column (Desktop) & Below Copy (Mobile): Interactive Connected Study Workspace */}
        <MotionReveal preset="scaleIn" className="min-w-0 w-full">
          <HeroLearningUniverse />
        </MotionReveal>
      </div>
    </section>
  );
}
