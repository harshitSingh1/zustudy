import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame } from 'lucide-react';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';

export interface FocusModeButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  subjectId?: string;
  topicId?: string;
  label?: string;
  labelHi?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  dataTestId?: string;
  /** Deprecated; kept for backwards compatibility */
  showPulse?: boolean;
  children?: ReactNode;
}

export const FocusModeButton = forwardRef<HTMLButtonElement, FocusModeButtonProps>(
  (
    {
      subjectId,
      topicId,
      label,
      labelHi,
      size = 'sm',
      dataTestId = 'focus-mode-button',
      onClick,
      className,
      style,
      children,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      showPulse: _ignoredPulse,
      ...rest
    },
    ref,
  ) => {
    const navigate = useNavigate();
    const interfaceLanguage = usePreferenceStore(
      (s) => s.preference?.interfaceLanguage || 'en',
    );

    const isHindi = interfaceLanguage === 'hi';
    const defaultText = isHindi ? 'फ़ोकस मोड' : 'Focus Mode';

    // Proper Hindi translation:
    // If language is Hindi and children is not provided, use labelHi or translate 'Focus Mode' to 'फ़ोकस मोड'
    let displayText: ReactNode;
    if (children) {
      displayText = children;
    } else if (isHindi) {
      displayText = labelHi || (label && label !== 'Focus Mode' ? label : defaultText);
    } else {
      displayText = label || defaultText;
    }

    const radiusMap = {
      xs: { outer: 8, inner: 6 },
      sm: { outer: 12, inner: 10 },
      md: { outer: 12, inner: 10 },
      lg: { outer: 16, inner: 14 },
    }[size];

    const outerSizeClasses = {
      xs: 'h-7 rounded-lg text-xs',
      sm: 'h-9 rounded-xl text-xs sm:text-sm',
      md: 'h-10 rounded-xl text-sm',
      lg: 'h-11 rounded-2xl text-base',
    }[size];

    const innerRadiusClasses = {
      xs: 'rounded-[6px]',
      sm: 'rounded-[10px]',
      md: 'rounded-[10px]',
      lg: 'rounded-[14px]',
    }[size];

    const innerPaddingClasses = {
      xs: 'px-2.5 gap-1.5',
      sm: 'px-3.5 gap-2',
      md: 'px-4 gap-2',
      lg: 'px-5 gap-2.5',
    }[size];

    const iconSizeClasses = {
      xs: 'size-3.5',
      sm: 'size-4',
      md: 'size-4.5',
      lg: 'size-5',
    }[size];

    function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
      if (onClick) {
        onClick(e);
        return;
      }
      const queryParams = new URLSearchParams();
      if (subjectId) {
        queryParams.set('subjectId', subjectId);
      }
      if (topicId) {
        queryParams.set('topicId', topicId);
      }
      const qs = queryParams.toString();
      navigate(qs ? `${ROUTES.focus}?${qs}` : ROUTES.focus);
    }

    return (
      <button
        ref={ref}
        type="button"
        data-testid={dataTestId}
        onClick={handleClick}
        style={{
          borderRadius: `${radiusMap.outer}px`,
          clipPath: `inset(0 round ${radiusMap.outer}px)`,
          WebkitMaskImage: '-webkit-radial-gradient(white, black)',
          ...style,
        }}
        className={cn(
          'group relative inline-flex select-none items-center justify-center overflow-hidden border-0 outline-none p-[2px] font-bold tracking-tight transition-all duration-200 active:scale-[0.98] [isolation:isolate]',
          // Oceanic water ambient glow and base track
          'bg-sky-100/90 shadow-[0_2px_10px_rgba(2,132,199,0.18),0_0_12px_rgba(6,182,212,0.22)]',
          'hover:shadow-[0_4px_16px_rgba(2,132,199,0.28),0_0_22px_rgba(45,212,191,0.45)] hover:-translate-y-0.5 active:translate-y-0',
          'dark:bg-slate-900 dark:shadow-[0_2px_12px_rgba(0,0,0,0.5),0_0_14px_rgba(6,182,212,0.32)] dark:hover:shadow-[0_4px_20px_rgba(0,0,0,0.6),0_0_24px_rgba(56,189,248,0.55)]',
          outerSizeClasses,
          className,
        )}
        {...rest}
      >
        {/* Dedicated Rounded Clipping Boundary for Oceanic Water Flow Layers */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          style={{
            borderRadius: `${radiusMap.outer}px`,
            clipPath: `inset(0 round ${radiusMap.outer}px)`,
            WebkitMaskImage: '-webkit-radial-gradient(white, black)',
          }}
        >
          {/* Oceanic Water Flow Layer 1: continuous primary rotating ocean current */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[150%] animate-ocean-flow motion-reduce:animate-none bg-[conic-gradient(from_0deg,#0284c7_0deg,#06b6d4_45deg,#67e8f9_90deg,#a5f3fc_120deg,#14b8a6_160deg,#0ea5e9_210deg,#38bdf8_270deg,#0369a1_320deg,#0284c7_360deg)] opacity-95"
          />

          {/* Oceanic Water Flow Layer 2: undulating wave crests and shimmering seafoam highlights */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[150%] animate-ocean-wave motion-reduce:animate-none bg-[conic-gradient(from_180deg,transparent_0deg,#38bdf8_60deg,#2dd4bf_120deg,#e0f2fe_180deg,#06b6d4_240deg,#0284c7_300deg,transparent_360deg)] opacity-80 mix-blend-screen"
          />
        </span>

        {/* Inner Content Frame: Light theme in light mode, Dark theme in dark mode */}
        <span
          className={cn(
            'relative z-10 flex h-full w-full items-center justify-center font-bold tracking-tight transition-colors duration-150',
            // Light Mode Inner: crisp white surface, dark slate text; soft slate highlight on hover
            'bg-white text-slate-900 group-hover:bg-slate-100/90 group-hover:text-slate-950',
            // Dark Mode Inner: deep obsidian dark surface (#0c1424), crisp light text; deep ocean slate highlight on hover (NEVER goes white!)
            'dark:bg-[#0c1424] dark:text-slate-100 dark:group-hover:!bg-[#15233c] dark:group-hover:!text-white',
            innerRadiusClasses,
            innerPaddingClasses,
          )}
          style={{
            borderRadius: `${radiusMap.inner}px`,
          }}
        >
          {/* Radiant Blue Focus Flame Icon */}
          <Flame
            aria-hidden="true"
            className={cn(
              'shrink-0 transition-transform duration-200 group-hover:scale-110',
              // Light mode: crisp sky-blue flame
              'text-sky-500 fill-sky-400 drop-shadow-[0_1px_2px_rgba(14,165,233,0.3)]',
              // Dark mode: luminous cyan-blue flame
              'dark:text-sky-400 dark:fill-sky-300 dark:drop-shadow-[0_0_8px_rgba(56,189,248,0.55)]',
              iconSizeClasses,
            )}
          />

          {/* Text: Supports Hindi language typography and localization */}
          <span
            className="truncate font-semibold tracking-normal"
            lang={isHindi ? 'hi' : 'en'}
          >
            {displayText}
          </span>
        </span>
      </button>
    );
  },
);

FocusModeButton.displayName = 'FocusModeButton';
