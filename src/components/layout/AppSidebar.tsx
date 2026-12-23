import { ROUTES } from '@/lib/constants/routes';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { SidebarNavigationGroup } from '@/components/layout/SidebarNavigation';
import { SidebarFooter } from '@/components/layout/SidebarFooter';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from '@/hooks/useTranslation';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useAdminStore } from '@/store/useAdminStore';
import { adminNavItem, primaryNavItems, secondaryNavItems } from '@/app/navigation';
import { motionTransition } from '@/lib/motion/variants';
import { cn } from '@/lib/utils/cn';

const COLLAPSED_SIDEBAR_WIDTH = 80;
const MIN_EXPANDED_SIDEBAR_WIDTH = 196;
const MAX_EXPANDED_SIDEBAR_WIDTH = 256;
const SIDEBAR_WIDTH_STORAGE_KEY = 'study_app_sidebar_expanded_width';

function clampSidebarWidth(value: number): number {
  return Math.min(
    MAX_EXPANDED_SIDEBAR_WIDTH,
    Math.max(MIN_EXPANDED_SIDEBAR_WIDTH, Math.round(value)),
  );
}

function readInitialExpandedWidth(): number {
  if (typeof window === 'undefined') {
    return MAX_EXPANDED_SIDEBAR_WIDTH;
  }
  try {
    const raw = window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (!raw) return MAX_EXPANDED_SIDEBAR_WIDTH;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      return clampSidebarWidth(parsed);
    }
  } catch {
    // Ignore localStorage read errors
  }
  return MAX_EXPANDED_SIDEBAR_WIDTH;
}

export function AppSidebar() {
  const { t } = useTranslation();
  const location = useLocation();
  const isAdmin = useAdminStore((state) => state.isAdmin);
  const collapsed = usePreferenceStore((state) => state.preference.sidebarCollapsed);
  const setSidebarCollapsed = usePreferenceStore((state) => state.setSidebarCollapsed);

  const [expandedWidth, setExpandedWidth] = useState<number>(readInitialExpandedWidth);
  const [isResizing, setIsResizing] = useState(false);
  const lastPathnameRef = useRef<string>(location.pathname);

  // Automatically close sidebar whenever the user opens any subject so they can study with focus
  useEffect(() => {
    const pathname = location.pathname;
    const prevPathname = lastPathnameRef.current;
    lastPathnameRef.current = pathname;

    const isSubjectStudyRoute =
      (pathname.startsWith('/app/subjects/') && pathname !== '/app/subjects') ||
      pathname.startsWith(`${ROUTES.league}/subject/`);

    if (isSubjectStudyRoute && pathname !== prevPathname) {
      void setSidebarCollapsed(true);
    }
  }, [location.pathname, setSidebarCollapsed]);

  // Also ensure if the user lands directly on a subject workspace, the sidebar starts closed
  useEffect(() => {
    const pathname = location.pathname;
    const isSubjectStudyRoute =
      (pathname.startsWith('/app/subjects/') && pathname !== '/app/subjects') ||
      pathname.startsWith(`${ROUTES.league}/subject/`);
    if (isSubjectStudyRoute) {
      void setSidebarCollapsed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResizePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (collapsed) return;
      event.preventDefault();
      event.stopPropagation();

      const startX = event.clientX;
      const startWidth = expandedWidth;
      setIsResizing(true);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const nextWidth = clampSidebarWidth(startWidth + deltaX);
        setExpandedWidth(nextWidth);
        try {
          window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(nextWidth));
        } catch {
          // Ignore localStorage write errors
        }
      };

      const handlePointerUp = () => {
        setIsResizing(false);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    },
    [collapsed, expandedWidth],
  );

  const secondary = useMemo(() => {
    if (isAdmin) {
      return [...secondaryNavItems, adminNavItem];
    }
    return secondaryNavItems;
  }, [isAdmin]);

  const toggleLabel = collapsed ? t('shell.sidebar.expand') : t('shell.sidebar.collapse');
  const targetWidth = collapsed ? COLLAPSED_SIDEBAR_WIDTH : expandedWidth;

  return (
    <motion.aside
      animate={{ width: targetWidth }}
      transition={isResizing ? { duration: 0 } : motionTransition.standard}
      data-testid="app-sidebar"
      className={cn(
        'group/sidebar sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface lg:flex',
        isResizing && 'select-none',
      )}
      aria-label={t('shell.sidebar.mainSection')}
    >
      {/* Animated Blue Edge Glow & Shimmer Rail on the Right Side of Sidebar (below navbar, only on hover/resize) */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute bottom-0 right-0 top-16 z-20 w-[2.5px] overflow-hidden transition-opacity duration-300 lg:top-[72px]',
          isResizing
            ? 'opacity-100 shadow-[0_0_16px_rgba(59,130,246,0.9)]'
            : 'opacity-0 group-hover/sidebar:opacity-100',
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-sky-500/30 via-blue-500/85 to-cyan-400/30" />
        <motion.div
          animate={{ y: ['-100%', '200%'] }}
          transition={{
            duration: 3.2,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="h-1/3 w-full bg-gradient-to-b from-transparent via-sky-300 to-transparent opacity-95 blur-[0.5px]"
        />
      </div>

      {/* Interactive Drag-Resize Handle on Right Border (below navbar, when expanded) */}
      {!collapsed && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin={MIN_EXPANDED_SIDEBAR_WIDTH}
          aria-valuemax={MAX_EXPANDED_SIDEBAR_WIDTH}
          aria-valuenow={expandedWidth}
          data-testid="sidebar-resize-handle"
          onPointerDown={handleResizePointerDown}
          title="Drag to resize sidebar"
          className="absolute bottom-0 -right-1.5 top-16 z-30 w-3 cursor-col-resize lg:top-[72px]"
        />
      )}

      {/* Single Close/Expand Bar Icon on the Right Border at Top-Right of Main Navigation Heading */}
      <div className="absolute -right-3.5 top-[76px] z-40">
        <Tooltip>
          <TooltipTrigger asChild>
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => void setSidebarCollapsed(!collapsed)}
              aria-label={toggleLabel}
              data-testid="sidebar-border-toggle"
              className={cn(
                'group/toggle relative flex size-7 items-center justify-center rounded-full border border-border bg-surface text-foreground-soft shadow-xs transition-all duration-200',
                'group-hover/sidebar:border-blue-500/60 group-hover/sidebar:text-blue-500 group-hover/sidebar:shadow-[0_0_12px_rgba(59,130,246,0.35)]',
                'hover:!border-blue-400 hover:!bg-blue-500 hover:!text-white hover:!shadow-[0_0_20px_rgba(59,130,246,0.75)]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
              )}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-0.5 rounded-full bg-blue-500/25 opacity-0 transition-opacity duration-200 group-hover/toggle:opacity-100 group-hover/toggle:animate-ping [animation-duration:2.4s]"
              />
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="relative z-10 size-3.5" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="relative z-10 size-3.5" />
              )}
            </motion.button>
          </TooltipTrigger>
          <TooltipContent side="right">{toggleLabel}</TooltipContent>
        </Tooltip>
      </div>

      {/* Fixed Header: Brand Only */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-border px-4 lg:h-[72px]',
          collapsed ? 'justify-center px-2' : 'justify-start',
        )}
      >
        <BrandLogo collapsed={collapsed} />
      </div>

      {/* Coherent Scrollable Navigation Area (includes primary, secondary, and bottom items) */}
      <div
        data-testid="sidebar-scroll-container"
        className="sidebar-scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-3 py-3"
      >
        <SidebarNavigationGroup
          primary={primaryNavItems}
          secondary={secondary}
          collapsed={collapsed}
        />

        <div className="mt-4 pt-2">
          <SidebarFooter collapsed={collapsed} />
        </div>
      </div>
    </motion.aside>
  );
}
