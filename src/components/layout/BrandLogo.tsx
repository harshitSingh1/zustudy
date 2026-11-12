import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/hooks/useTranslation';
import { APP_NAME } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';

export const OFFICIAL_ZUSTUDY_LOGO_SRC = '/assets/aistudio/zustudy_8338b01b.png';
export const OFFICIAL_ZUSTUDY_FULL_REFERENCE_SRC =
  '/assets/aistudio/zustudy_full_design_244f7a80.png';

export interface ZustudyLogoSymbolProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const symbolSizeClasses = {
  sm: 'size-8',
  md: 'size-9',
  lg: 'size-11',
} as const;

/**
 * Official ZUSTUDY logo emblem using the uploaded brand artwork
 * (/assets/aistudio/zustudy_8338b01b.png) with aspect-ratio preservation
 * and a vector fallback if the image cannot be loaded.
 */
export function ZustudyLogoSymbol({ size = 'md', className }: ZustudyLogoSymbolProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center select-none',
        symbolSizeClasses[size],
        className,
      )}
    >
      {!imgError ? (
        <img
          src={OFFICIAL_ZUSTUDY_LOGO_SRC}
          alt=""
          aria-hidden="true"
          data-testid="zustudy-official-logo-img"
          onError={() => setImgError(true)}
          className="h-full w-full object-contain drop-shadow-sm"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-lg bg-gradient-focus font-heading text-sm font-extrabold text-primary-foreground">
          Z
        </span>
      )}
    </span>
  );
}

export interface BrandLogoProps {
  collapsed?: boolean;
  variant?: 'full' | 'logo-only';
  hideWordmarkOnMobile?: boolean;
  to?: string;
  showSubtitle?: boolean;
  subtitleText?: string;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
  asLink?: boolean;
  className?: string;
}

const wordmarkSizeClasses = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
} as const;

const dividerHeightClasses = {
  sm: 'h-6',
  md: 'h-7',
  lg: 'h-8',
} as const;

/**
 * Centralized ZUSTUDY brand component matching the official reference artwork
 * (/assets/aistudio/zustudy_full_design_244f7a80.png):
 * [Official Emblem] | [ZU (cyan) + STUDY (foreground) + curved gradient swoosh]
 */
export function BrandLogo({
  collapsed = false,
  variant = 'full',
  hideWordmarkOnMobile = false,
  to = ROUTES.dashboard,
  showSubtitle = false,
  subtitleText,
  size = 'md',
  ariaLabel,
  asLink = true,
  className,
}: BrandLogoProps) {
  const { t } = useTranslation();
  const brandName = t('app.name') || APP_NAME;
  const resolvedSubtitle = subtitleText ?? t('shell.appSubtitle');
  const isLogoOnly = collapsed || variant === 'logo-only';

  const content = (
    <>
      <ZustudyLogoSymbol size={size} />
      {!isLogoOnly && (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'w-0.5 shrink-0 rounded-full bg-gradient-to-b from-primary via-primary to-secondary opacity-85',
              dividerHeightClasses[size],
              hideWordmarkOnMobile && 'hidden sm:inline-block',
            )}
          />
          <span
            className={cn(
              'flex flex-col leading-none',
              hideWordmarkOnMobile && 'hidden sm:flex',
            )}
          >
            <span className="inline-flex flex-col">
              <span
                className={cn(
                  'font-heading font-extrabold tracking-tight uppercase',
                  wordmarkSizeClasses[size],
                )}
              >
                <span className="text-primary">ZU</span>
                <span className="text-foreground">STUDY</span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 120 8"
                fill="none"
                className="mt-0.5 h-1.5 w-full overflow-visible"
              >
                <path
                  d="M4 6.5C36 1.5 84 1.5 116 6"
                  stroke="url(#zustudy-wordmark-swoosh)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient
                    id="zustudy-wordmark-swoosh"
                    x1="4"
                    y1="4"
                    x2="116"
                    y2="4"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#0EA5E9" />
                    <stop offset="55%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
            {showSubtitle && resolvedSubtitle && (
              <span className="mt-0.5 text-[11px] font-medium text-foreground-subtle">
                {resolvedSubtitle}
              </span>
            )}
          </span>
        </>
      )}
    </>
  );

  if (!asLink) {
    return (
      <div
        data-tour="brand-logo"
        className={cn(
          'inline-flex items-center gap-2 font-heading font-bold text-foreground',
          isLogoOnly && 'justify-center',
          className,
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      to={to}
      data-tour="brand-logo"
      className={cn(
        'inline-flex items-center gap-2 rounded-lg font-heading font-bold text-foreground transition-opacity hover:opacity-90',
        isLogoOnly && 'justify-center',
        className,
      )}
      aria-label={ariaLabel ?? brandName}
    >
      {content}
    </Link>
  );
}
