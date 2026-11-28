import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { HELP_ARTICLES } from '@/features/help/helpData';
import { ROUTES } from '@/lib/constants/routes';
import type { TourStepId } from '@/types/tour';
import { useTourStore } from '@/store/useTourStore';

interface ContextualHelpButtonProps {
  titleKey: TranslationKey;
  contentKey: TranslationKey;
  relatedRoute?: string;
  relatedTourStepId?: TourStepId;
  placement?: 'bottom-right' | 'inline';
}

interface DesktopCoords {
  top: number;
  left: number;
}

const POPOVER_DESKTOP_WIDTH = 320;
const VIEWPORT_GUTTER = 12;

export function ContextualHelpButton({
  titleKey,
  contentKey,
  relatedRoute,
  relatedTourStepId,
  placement = 'inline',
}: ContextualHelpButtonProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const [desktopCoords, setDesktopCoords] = useState<DesktopCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const goToStepById = useTourStore((s) => s.goToStepById);

  const updatePosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const mobile = window.innerWidth < 640;
    setIsMobileViewport(mobile);

    if (mobile || !triggerRef.current) {
      setDesktopCoords(null);
      return;
    }

    const rect = triggerRef.current.getBoundingClientRect();
    const popWidth = Math.min(
      POPOVER_DESKTOP_WIDTH,
      window.innerWidth - VIEWPORT_GUTTER * 2,
    );
    const popHeight = popoverRef.current?.offsetHeight ?? 210;

    // Prefer aligning near trigger, strictly clamped inside viewport edges
    const preferredLeft = rect.left;
    const maxLeft = Math.max(
      VIEWPORT_GUTTER,
      window.innerWidth - popWidth - VIEWPORT_GUTTER,
    );
    const left = Math.min(Math.max(VIEWPORT_GUTTER, preferredLeft), maxLeft);

    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_GUTTER;
    const top =
      spaceBelow >= popHeight || rect.top < popHeight
        ? Math.min(
            rect.bottom + 8,
            Math.max(VIEWPORT_GUTTER, window.innerHeight - popHeight - VIEWPORT_GUTTER),
          )
        : Math.max(VIEWPORT_GUTTER, rect.top - popHeight - 8);

    setDesktopCoords({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        !triggerRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, { passive: true, capture: true });
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isOpen, updatePosition]);

  function handleOpenTour() {
    setIsOpen(false);
    if (relatedTourStepId) {
      goToStepById(relatedTourStepId);
    } else {
      navigate(ROUTES.tour);
    }
  }

  function handleOpenHelpCentre() {
    setIsOpen(false);
    const article = HELP_ARTICLES.find(a => a.contentKey === contentKey && a.relatedRoute === relatedRoute)
      ?? HELP_ARTICLES.find(a => a.contentKey === contentKey);
    navigate(article ? ROUTES.appHelp + '?article=' + encodeURIComponent(article.id) : ROUTES.appHelp);
  }

  const popoverNode = isOpen ? (
    <>
      {isMobileViewport && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-[65] bg-slate-950/35 backdrop-blur-[1px] sm:hidden"
        />
      )}
      <div
        ref={popoverRef}
        role="dialog"
        aria-label={t(titleKey)}
        data-testid="contextual-help-popover"
        style={
          !isMobileViewport && desktopCoords
            ? {
                top: `${desktopCoords.top}px`,
                left: `${desktopCoords.left}px`,
              }
            : undefined
        }
        className={
          isMobileViewport
            ? 'fixed inset-x-3 top-1/2 z-[70] mx-auto max-h-[80dvh] w-auto max-w-sm -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-2xl animate-in fade-in zoom-in-95'
            : 'fixed z-[70] w-80 max-w-[calc(100vw-1.5rem)] max-h-[80dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-xl animate-in fade-in zoom-in-95'
        }
      >
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-heading text-sm font-bold text-foreground">
            {t(titleKey)}
          </h4>
          <button
            type="button"
            aria-label={t('ui.close')}
            onClick={() => setIsOpen(false)}
            className="shrink-0 rounded-lg p-1 text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-foreground-soft">
          {t(contentKey)}
        </p>

        <div className="mt-4 flex flex-col gap-2 border-t border-border pt-2">
          {relatedTourStepId && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 w-full justify-start text-xs"
              leadingIcon={<Sparkles className="size-3.5 text-primary" />}
              onClick={handleOpenTour}
            >
              {t('contextHelp.openTourStep')}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 w-full justify-start text-xs text-primary"
            onClick={handleOpenHelpCentre}
          >
            {t('contextHelp.moreInHelpCentre')}
          </Button>
        </div>
      </div>
    </>
  ) : null;

  return (
    <div className={`relative ${placement === 'inline' ? 'inline-flex items-center' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        data-testid="contextual-help-trigger"
        aria-label={t('contextHelp.tooltip')}
        aria-expanded={isOpen}
        title={t('contextHelp.tooltip')}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex size-6 items-center justify-center rounded-full text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <HelpCircle className="size-4" />
      </button>

      {popoverNode && typeof document !== 'undefined'
        ? createPortal(popoverNode, document.body)
        : popoverNode}
    </div>
  );
}
