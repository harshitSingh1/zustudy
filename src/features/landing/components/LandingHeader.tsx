import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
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

  // Close mobile menu when route or hash changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Handle Escape key and outside clicks when mobile dropdown panel is open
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
      // Ignore clicks inside Radix portals (such as the LanguageSelector dropdown menu)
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
      className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
        {/* Left: Official ZUSTUDY Logo */}
        <BrandMark />

        {/* Centre: Desktop Navigation Links */}
        <nav
          aria-label={t('landing.nav.mainLabel')}
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(event) => handleSectionClick(event, link.sectionId)}
              className="rounded-md px-3.5 py-2 text-sm font-medium text-foreground-soft transition-colors duration-micro hover:bg-surface-hover hover:text-foreground"
            >
              {t(link.labelKey)}
            </a>
          ))}
        </nav>

        {/* Right (Desktop): Language Selector, Theme Toggle, Auth CTAs */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <LanguageSelector />
          <ThemeToggle />
          {isAuthenticated ? (
            <Link to={dashboardTarget} className={buttonVariants({ size: 'sm' })}>
              <LayoutDashboard aria-hidden="true" className="size-4" />
              {t('landing.nav.dashboard')}
            </Link>
          ) : (
            <>
              <Link to={ROUTES.login} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                {t('landing.nav.signIn')}
              </Link>
              <Link to={ROUTES.signup} className={buttonVariants({ size: 'sm' })}>
                {t('landing.nav.getStarted')}
              </Link>
            </>
          )}
        </div>

        {/* Right (Mobile Closed State): Dedicated Menu Button Only */}
        <div className="flex shrink-0 items-center lg:hidden">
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
          className={cn(
            'border-b border-border bg-surface-elevated/98 px-4 pb-5 pt-3 shadow-raised backdrop-blur-md lg:hidden',
          )}
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-4">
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

            {/* Mobile Preferences Bar (Theme & Language) */}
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
