import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FaqSection } from '@/features/landing/components/FaqSection';
import { FeaturesSection } from '@/features/landing/components/FeaturesSection';
import { HeroSection } from '@/features/landing/components/HeroSection';
import { HowItWorksSection } from '@/features/landing/components/HowItWorksSection';
import { LandingCtaSection } from '@/features/landing/components/LandingCtaSection';
import { LandingFooter } from '@/features/landing/components/LandingFooter';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';

export function LandingPage() {
  const { t } = useTranslation();
  const location = useLocation();

  useEffect(() => {
    const hashId = location.hash ? location.hash.replace('#', '') : '';
    const routeSectionId =
      location.pathname === ROUTES.features
        ? 'features'
        : location.pathname === ROUTES.howItWorks
          ? 'how-it-works'
          : '';
    const targetId = hashId || routeSectionId;

    if (targetId) {
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location.hash, location.pathname]);

  return (
    <div className="min-h-svh max-w-full overflow-x-clip bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        {t('landing.skip')}
      </a>
      <LandingHeader />
      <main id="main-content" className="overflow-x-clip">
        <HeroSection />
        <HowItWorksSection />
        <FeaturesSection />
        <FaqSection />
        <LandingCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
