import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Menu } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import type { Language } from '@/types/common';

export const NAV_LINKS = [
  { href: '#features', labelKey: 'landing.nav.features' },
  { href: '#how-it-works', labelKey: 'landing.nav.howItWorks' },
  { href: '#faq', labelKey: 'landing.nav.faq' },
] as const;

export function BrandMark() {
  const { t } = useTranslation();
  return (
    <Link to={ROUTES.home} aria-label={t('landing.nav.homeLabel')} className="inline-flex items-center gap-2.5 rounded-md">
      <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-focus text-background shadow-glow-primary">
        <GraduationCap aria-hidden="true" className="size-5" />
      </span>
      <span className="text-base font-bold tracking-tight">{t('app.name')}</span>
    </Link>
  );
}

export function LanguageToggle({ className }: { className?: string }) {
  const { t, language } = useTranslation();
  const setInterfaceLanguage = usePreferenceStore((state) => state.setInterfaceLanguage);

  const handleChange = (next: Language) => {
    setInterfaceLanguage(next).catch(() => notify.error(t('errors.storage')));
  };

  return (
    <SegmentedControl<Language>
      label={t('landing.language.label')}
      value={language}
      onValueChange={handleChange}
      className={className}
      options={[
        { value: 'en', label: t('landing.language.english') },
        { value: 'hi', label: t('landing.language.hindi') },
      ]}
    />
  );
}

export function LandingHeader() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        <BrandMark />

        <nav aria-label={t('landing.nav.mainLabel')} className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-foreground-soft transition-colors duration-micro hover:bg-surface-hover hover:text-foreground"
            >
              {t(link.labelKey)}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageToggle />
          <Link to={ROUTES.login} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            {t('landing.nav.signIn')}
          </Link>
          <Link to={ROUTES.signup} className={buttonVariants({ size: 'sm' })}>
            {t('landing.nav.getStarted')}
          </Link>
        </div>

        <Drawer open={menuOpen} onOpenChange={setMenuOpen}>
          <DrawerTrigger asChild>
            <Button variant="outline" size="icon" aria-label={t('landing.nav.openMenu')} className="lg:hidden">
              <Menu aria-hidden="true" className="size-5" />
            </Button>
          </DrawerTrigger>
          <DrawerContent side="right" className={cn('gap-6 p-6')}>
            <DrawerTitle className="text-lg font-bold">{t('landing.nav.menuTitle')}</DrawerTitle>
            <DrawerDescription className="text-sm text-foreground-soft">
              {t('landing.nav.menuDescription')}
            </DrawerDescription>
            <nav aria-label={t('landing.nav.mainLabel')} className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <DrawerClose asChild key={link.href}>
                  <a href={link.href} className="rounded-md px-3 py-3 text-base font-medium hover:bg-surface-hover">
                    {t(link.labelKey)}
                  </a>
                </DrawerClose>
              ))}
            </nav>
            <LanguageToggle />
            <div className="mt-auto flex flex-col gap-3">
              <DrawerClose asChild>
                <Link to={ROUTES.login} className={buttonVariants({ variant: 'outline', fullWidth: true })}>
                  {t('landing.nav.signIn')}
                </Link>
              </DrawerClose>
              <DrawerClose asChild>
                <Link to={ROUTES.signup} className={buttonVariants({ fullWidth: true })}>
                  {t('landing.nav.getStarted')}
                </Link>
              </DrawerClose>
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </header>
  );
}
