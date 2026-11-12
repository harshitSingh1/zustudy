import { BrandLogo } from '@/components/layout/BrandLogo';
import { ROUTES } from '@/lib/constants/routes';
import { AuthStudyUniverse } from './AuthStudyUniverse';

export function AuthBrandPanel() {
  return (
    <div className="relative flex h-full min-h-dvh flex-col justify-between overflow-hidden bg-surface p-8 lg:p-12 border-r border-border/40 transition-colors duration-standard">
      {/* Ambient soft glow lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 size-80 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-1/4 size-80 rounded-full bg-secondary/15 blur-3xl"
      />

      {/* Brand Header */}
      <div className="relative z-10 flex items-center gap-3">
        <BrandLogo to={ROUTES.home} size="lg" />
      </div>

      {/* Center 3D Study Universe Illustration */}
      <div className="relative z-10 my-auto flex flex-1 items-center justify-center py-6">
        <AuthStudyUniverse />
      </div>

      {/* Bottom subtle anchor spacer for visual balance */}
      <div className="relative z-10 h-6" aria-hidden="true" />
    </div>
  );
}

export default AuthBrandPanel;
