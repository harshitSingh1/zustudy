import { Outlet } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { AuthBrandPanel } from '@/features/auth/components/AuthBrandPanel';
import { AuthFormContainer } from '@/features/auth/components/AuthFormContainer';
import { ROUTES } from '@/lib/constants/routes';
import { useDocumentHeadSeo } from '@/hooks/useDocumentHeadSeo';

export function AuthLayout() {
  useDocumentHeadSeo();
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-[45fr_55fr]">
      {/* Left brand panel - hidden on mobile */}
      <div className="hidden lg:block lg:sticky lg:top-0 lg:h-dvh">
        <AuthBrandPanel />
      </div>

      {/* Right form panel */}
      <div className="flex min-h-dvh flex-col">
        {/* Compact brand header + theme toggle */}
        <div className="flex items-center justify-between gap-2.5 px-6 pt-6">
          <div className="lg:hidden">
            <BrandLogo to={ROUTES.home} showSubtitle={false} size="sm" />
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <AuthFormContainer>
          <Outlet />
        </AuthFormContainer>
      </div>
    </div>
  );
}
