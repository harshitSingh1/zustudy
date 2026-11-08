import { useState } from 'react';
import { HelpCircle, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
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
  const goToStepById = useTourStore((s) => s.goToStepById);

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
    navigate(relatedRoute ?? ROUTES.appHelp);
  }

  return (
    <div className={`relative ${placement === 'inline' ? 'inline-flex items-center' : ''}`}>
      <button
        type="button"
        data-testid="contextual-help-trigger"
        aria-label={t('contextHelp.tooltip')}
        title={t('contextHelp.tooltip')}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex size-6 items-center justify-center rounded-full text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <HelpCircle className="size-4" />
      </button>

      {isOpen && (
        <div
          data-testid="contextual-help-popover"
          className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-border bg-surface p-4 shadow-xl animate-in fade-in zoom-in-95"
        >
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-heading text-sm font-bold text-foreground">
              {t(titleKey)}
            </h4>
            <button
              type="button"
              aria-label={t('ui.close')}
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-foreground-soft">
            {t(contentKey)}
          </p>

          <div className="mt-4 flex flex-col gap-2 pt-2 border-t border-border">
            {relatedTourStepId && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full justify-start text-xs h-8"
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
              className="w-full justify-start text-xs h-8 text-primary"
              onClick={handleOpenHelpCentre}
            >
              {t('contextHelp.moreInHelpCentre')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
