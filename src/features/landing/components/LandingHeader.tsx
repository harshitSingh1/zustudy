import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { Button, buttonVariants } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useAuthStore } from '@/store/useAuthStore';

export const NAV_LINKS = [
  { href: '#features', sectionId: 'features', labelKey: 'landing.nav.features' },
  { href: '#how-it-works', sectionId: 'how-it-works', labelKey: 'landing.nav.howItWorks' },
  { href: '#faq', sectionId: 'faq', labelKey: 'landing.nav.faq' },
] as const;

export function BrandMark() {
  const { t } = useTranslation();
  return (
    <BrandLogo
      to={ROUTES.home}
      showSubtitle={false}
      size="sm"
      ariaLabel={t('landing.nav.homeLabel')}
      className="shrink-0"
    />
  );
}

export function LandingHeader() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore(
    (state) => state.status === 'authenticated' && Boolean(state.user),
  );

  const dashboardTarget = ROUTES.dashboard;

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: globalThis.MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target || !headerRef.current) return;
      const element = target as Element;
      if (element.closest?.('[data-radix-popper-content-wrapper]')) {
        return;
      }
      if (!headerRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [menuOpen]);

  const handleSectionClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string,
    closeMobileMenu?: boolean,
  ) => {
    if (closeMobileMenu) {
      setMenuOpen(false);
    }

    const target = document.getElementById(sectionId);
    if (target) {
      event.preventDefault();
      target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${sectionId}`);
      return;
    }

    if (location.pathname !== ROUTES.home) {
      event.preventDefault();
      navigate(`${ROUTES.home}#${sectionId}`);
    }
  };

  return (
    <header
      ref={headerRef}
      className="mobile-safe-header sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6">
        {/* Left: ZUSTUDY Brand Mark */}
        <BrandMark />

        {/* Centre: Restrained Desktop Navigation */}
        <nav
          aria-label={t('landing.nav.mainLabel')}
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(event) => handleSectionClick(event, link.sectionId)}
              className="shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium text-foreground-soft transition-colors duration-micro hover:bg-surface-hover hover:text-foreground"
            >
              {t(link.labelKey)}
            </a>
          ))}
        </nav>

        {/* Right (Desktop): Language Selector, Theme Toggle, Install, Auth CTAs */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <PWAInstallButton variant="compact" />
          <LanguageSelector />
          <ThemeToggle />
          <div aria-hidden="true" className="mx-1 h-5 w-px bg-border/80" />
          {isAuthenticated ? (
            <Link
              to={dashboardTarget}
              className={cn(buttonVariants({ size: 'sm' }), 'whitespace-nowrap')}
            >
              <LayoutDashboard aria-hidden="true" className="size-4" />
              {t('landing.nav.dashboard')}
            </Link>
          ) : (
            <>
              <Link
                to={ROUTES.login}
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'sm' }),
                  'whitespace-nowrap',
                )}
              >
                {t('landing.nav.signIn')}
              </Link>
              <Link
                to={ROUTES.signup}
                className={cn(buttonVariants({ size: 'sm' }), 'whitespace-nowrap')}
              >
                {t('landing.nav.getStarted')}
              </Link>
            </>
          )}
        </div>

        {/* Right (Mobile Closed State): Install App Icon & Dedicated Menu Button */}
        <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
          <PWAInstallButton
            variant="compact"
            alwaysShowOnMobile
            className="inline-flex"
          />
          <Button
            ref={menuButtonRef}
            type="button"
            variant="outline"
            size="icon"
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            aria-label={menuOpen ? t('landing.nav.closeMenu') : t('landing.nav.openMenu')}
            data-testid="landing-mobile-menu-trigger"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Open State: Compact Dropdown Navigation Panel */}
      {menuOpen && (
        <div
          id="landing-mobile-menu"
          role="region"
          aria-label={t('landing.nav.menuTitle')}
          data-testid="landing-mobile-menu-panel"
          className="max-h-[calc(100dvh-4rem-env(safe-area-inset-top,0px))] overflow-y-auto overscroll-contain border-b border-border bg-surface-elevated/98 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-3 shadow-raised backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-4">
            <nav
              aria-label={t('landing.nav.mainLabel')}
              className="flex flex-col gap-1"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(event) => handleSectionClick(event, link.sectionId, true)}
                  className="flex min-h-11 items-center rounded-lg px-3 py-2.5 text-base font-medium text-foreground transition-colors hover:bg-surface-hover"
                >
                  {t(link.labelKey)}
                </a>
              ))}
            </nav>

            {/* Mobile Preferences Bar (Language & Theme) */}
            <div className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground-soft">
                {t('landing.language.label')}
              </span>
              <div className="flex items-center gap-1.5">
                <LanguageSelector />
                <ThemeToggle />
              </div>
            </div>

            {/* Mobile Auth CTAs */}
            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              {isAuthenticated ? (
                <Link
                  to={dashboardTarget}
                  onClick={() => setMenuOpen(false)}
                  className={buttonVariants({ fullWidth: true })}
                >
                  <LayoutDashboard aria-hidden="true" className="size-4" />
                  {t('landing.nav.dashboard')}
                </Link>
              ) : (
                <>
                  <Link
                    to={ROUTES.login}
                    onClick={() => setMenuOpen(false)}
                    className={buttonVariants({ variant: 'outline', fullWidth: true })}
                  >
                    {t('landing.nav.signIn')}
                  </Link>
                  <Link
                    to={ROUTES.signup}
                    onClick={() => setMenuOpen(false)}
                    className={buttonVariants({ fullWidth: true })}
                  >
                    {t('landing.nav.getStarted')}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
