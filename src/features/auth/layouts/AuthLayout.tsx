import { Outlet } from 'react-router-dom';
import { AuthBrandPanel } from '@/features/auth/components/AuthBrandPanel';
import { AuthFormContainer } from '@/features/auth/components/AuthFormContainer';

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-[45fr_55fr]">
      {/* Left brand panel — hidden on mobile */}
      <div className="hidden lg:block">
        <AuthBrandPanel />
      </div>

      {/* Right form panel */}
      <div className="flex min-h-dvh flex-col">
        {/* Compact mobile brand header */}
        <div className="flex items-center gap-2.5 px-6 pt-6 lg:hidden">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-focus text-background">
            <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </span>
          <span className="font-heading text-lg font-bold text-foreground">Studyverse</span>
        </div>

        <AuthFormContainer>
          <Outlet />
        </AuthFormContainer>
      </div>
    </div>
  );
}
