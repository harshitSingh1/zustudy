import { BrandLogo } from '@/components/layout/BrandLogo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { ROUTES } from '@/lib/constants/routes';

export function BrandHeader() {
  return (
    <header className="mobile-safe-header sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <BrandLogo to={ROUTES.home} showSubtitle={false} size="sm" />
        <ThemeToggle />
      </div>
    </header>
  );
}
