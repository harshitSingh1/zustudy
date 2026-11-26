import type { CSSProperties, MouseEvent } from 'react';
import { ArrowRight, CalendarDays, Timer, BookOpen, Zap, Activity, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { HeroLearningUniverse } from '@/features/landing/components/HeroLearningUniverse';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

function splitIntoGraphemes(word: string): string[] {
  const IntlWithSegmenter = Intl as typeof Intl & {
    Segmenter?: new (
      locales?: string | string[],
      options?: { granularity?: 'grapheme' | 'word' | 'sentence' },
    ) => { segment(input: string): Iterable<{ segment: string }> };
  };

  const segments = IntlWithSegmenter.Segmenter
    ? Array.from(
        new IntlWithSegmenter.Segmenter(undefined, { granularity: 'grapheme' }).segment(word),
        (item) => item.segment,
      )
    : Array.from(word);

  const merged: string[] = [];
  for (const segment of segments) {
    if (merged.length > 0 && merged[merged.length - 1].endsWith('\u094D')) {
      merged[merged.length - 1] += segment;
    } else {
      merged.push(segment);
    }
  }
  return merged;
}

export function HeroSection() {
  const { t, language } = useTranslation();
  const journeyLabels = language === 'hi' ? ['योजना', 'फोकस', 'अभ्यास', 'प्रतियोगिता', 'प्रगति', 'उपलब्धि'] : language === 'hinglish' ? ['Plan', 'Focus', 'Practise', 'Compete', 'Progress', 'Achieve'] : ['Plan', 'Focus', 'Practise', 'Compete', 'Progress', 'Achieve'];
  const journeyDescription = language === 'hi' ? 'विषय, समय सारणी, फोकस, प्रश्न अभ्यास, स्पीड मैथ स्प्रिंट और लीग — आपकी पूरी पढ़ाई एक साथ।' : language === 'hinglish' ? 'Subjects, timetable, focus, question practice, Speed Math Sprint aur leagues — aapki poori study journey ek saath.' : 'A connected study ecosystem for your entire learning journey, plan, study, practise, compete, and grow with subjects, focus, challenges, leagues, progress, and achievements.';
  const titleHighlight = t('landing.hero.titleHighlight');
  const highlightWords = titleHighlight.split(' ');
  let runningCharIndex = 0;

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
    <section className="hero-journey-section relative overflow-hidden">
      <div className="hero-journey-layout mx-auto grid items-center">
        {/* Left Column: Focused Editorial Statement & Actions */}
        <MotionReveal className="hero-journey-copy min-w-0 space-y-5 lg:space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {t('landing.hero.eyebrow')}
          </p>

          <h1 className="hero-journey-title font-extrabold leading-[1.14] tracking-tight text-foreground">
            <span className="block">{t('landing.hero.titleStart')}</span>{' '}
            <span className="hero-gradient-heading hero-wave-heading mt-0.5 block">
              <span className="sr-only">{titleHighlight}</span>
              <span aria-hidden="true">
                {highlightWords.map((word, wordIndex) => {
                  const graphemes = splitIntoGraphemes(word);
                  const wordStartIndex = runningCharIndex;
                  runningCharIndex += graphemes.length + 1;

                  return (
                    <span key={`${word}-${wordIndex}`}>
                      {wordIndex > 0 ? ' ' : null}
                      <span className="hero-wave-word">
                        {graphemes.map((char, charOffset) => (
                          <span
                            key={`${wordIndex}-${charOffset}`}
                            className="hero-wave-letter"
                            style={{ '--char-index': wordStartIndex + charOffset } as CSSProperties}
                          >
                            {char}
                          </span>
                        ))}
                      </span>
                    </span>
                  );
                })}
              </span>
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
