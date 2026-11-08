import { BrandLogo } from '@/components/layout/BrandLogo';
import { LandingHeader } from '@/features/landing/components/LandingHeader';
import { HeroSection } from '@/features/landing/components/HeroSection';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';

export function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        {t('landing.skip')}
      </a>
      <LandingHeader />
      <main id="main-content">
        <HeroSection />
      </main>
      <footer className="border-t border-border px-4 py-8 text-sm text-foreground-soft md:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <BrandLogo to={ROUTES.home} showSubtitle={false} size="sm" />
          <p className="text-center sm:text-right">
            {t('app.name')} · {t('landing.footer.rights')}
          </p>
        </div>
      </footer>
    </div>
  );
}
