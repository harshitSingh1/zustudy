import type { MouseEvent } from 'react';
import { ArrowUp } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function LandingFooter() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore(
    (state) => state.status === 'authenticated' && Boolean(state.user),
  );
  const onboardingCompleted = useOnboardingStore(
    (state) => state.profile.onboardingCompleted,
  );

  const currentYear = new Date().getFullYear();

  const gettingStartedRoute = isAuthenticated
    ? onboardingCompleted
      ? ROUTES.dashboard
      : ROUTES.onboarding
    : ROUTES.signup;

  const handleSectionLink = (event: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      event.preventDefault();
      element.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${sectionId}`);
      return;
    }

    if (location.pathname !== ROUTES.home) {
      event.preventDefault();
      navigate(`${ROUTES.home}#${sectionId}`);
    }
  };

  const handleBackToTop = () => {
    try {
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    } catch {
      // Ignore in test environments where scrollTo is not implemented
    }
  };

  return (
    <footer className="border-t border-border bg-surface/50 text-sm text-foreground-soft">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <BrandLogo
              to={ROUTES.home}
              showSubtitle={false}
              size="md"
            />
            <p className="max-w-sm text-sm leading-relaxed text-foreground-soft">
              {t('landing.footer.description')}
            </p>
          </div>

          {/* Column 2: Product */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              {t('landing.footer.productTitle')}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="#features"
                  onClick={(event) => handleSectionLink(event, 'features')}
                  className="transition-colors hover:text-foreground"
                >
                  {t('landing.footer.link.features')}
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={(event) => handleSectionLink(event, 'how-it-works')}
                  className="transition-colors hover:text-foreground"
                >
                  {t('landing.footer.link.howItWorks')}
                </a>
              </li>
              <li>
                <Link to={ROUTES.planner} className="transition-colors hover:text-foreground">
                  {t('landing.footer.link.planner')}
                </Link>
              </li>
              <li>
                <Link to={ROUTES.focus} className="transition-colors hover:text-foreground">
                  {t('landing.footer.link.focus')}
                </Link>
              </li>
              <li>
                <Link to={ROUTES.practice} className="transition-colors hover:text-foreground">
                  {t('landing.footer.link.practice')}
                </Link>
              </li>
              <li>
                <Link to={ROUTES.progress} className="transition-colors hover:text-foreground">
                  {t('landing.footer.link.analytics')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Resources */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              {t('landing.footer.resourcesTitle')}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link to={ROUTES.help} className="transition-colors hover:text-foreground">
                  {t('landing.footer.link.help')}
                </Link>
              </li>
              <li><Link to={ROUTES.contact} className="transition-colors hover:text-foreground">{t('support.contact')}</Link></li>
              <li>
                <a
                  href="#faq"
                  onClick={(event) => handleSectionLink(event, 'faq')}
                  className="transition-colors hover:text-foreground"
                >
                  {t('landing.footer.link.faq')}
                </a>
              </li>
              <li>
                <Link to={gettingStartedRoute} className="transition-colors hover:text-foreground">
                  {t('landing.footer.link.gettingStarted')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              {t('landing.footer.legalTitle')}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link to={ROUTES.privacy} className="transition-colors hover:text-foreground">
                  {t('landing.footer.privacy')}
                </Link>
              </li>
              <li>
                <Link to={ROUTES.terms} className="transition-colors hover:text-foreground">
                  {t('landing.footer.terms')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/70 pt-8 sm:flex-row">
          <p className="text-xs text-foreground-soft">
            {t('landing.footer.copyright', { year: currentYear })}
          </p>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <Link to={ROUTES.privacy} className="transition-colors hover:text-foreground">
              {t('landing.footer.privacy')}
            </Link>
            <Link to={ROUTES.terms} className="transition-colors hover:text-foreground">
              {t('landing.footer.terms')}
            </Link>
            <button
              type="button"
              onClick={handleBackToTop}
              className="inline-flex items-center gap-1.5 font-medium text-foreground-soft transition-colors hover:text-foreground"
            >
              {t('landing.footer.backToTop')}
              <ArrowUp aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
