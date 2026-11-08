import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { TOUR_STEPS } from '@/features/tour/tourSteps';
import { useTourStore } from '@/store/useTourStore';

export function ProductTourOverlay() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    isTourOverlayOpen,
    currentStepIndex,
    nextStep,
    prevStep,
    skipTour,
    completeTour,
    closeTourOverlay,
  } = useTourStore();

  const currentStep = TOUR_STEPS[currentStepIndex];
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!isTourOverlayOpen || !currentStep) {
      setTargetRect(null);
      return;
    }

    // If step has a specific route, navigate there
    if (window.location.pathname !== currentStep.route) {
      navigate(currentStep.route);
    }

    const timer = setTimeout(() => {
      if (currentStep.targetSelector) {
        const el = document.querySelector(currentStep.targetSelector);
        if (el) {
          const rect = el.getBoundingClientRect();
          setTargetRect(rect);
          if (typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        } else {
          setTargetRect(null);
        }
      } else {
        setTargetRect(null);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [isTourOverlayOpen, currentStepIndex, currentStep, navigate]);

  if (!isTourOverlayOpen || !currentStep) return null;

  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      data-testid="product-tour-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-step-title"
    >
      {/* Semi-transparent backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeTourOverlay}
      />

      {/* Target element spotlight cutout if found */}
      {targetRect && (
        <div
          data-testid="tour-spotlight-highlight"
          className="absolute rounded-xl ring-4 ring-primary ring-offset-4 ring-offset-transparent pointer-events-none transition-all duration-300"
          style={{
            top: `${Math.max(8, targetRect.top - 4)}px`,
            left: `${Math.max(8, targetRect.left - 4)}px`,
            width: `${targetRect.width + 8}px`,
            height: `${targetRect.height + 8}px`,
          }}
        />
      )}

      {/* Tour Card Popover */}
      <div
        data-testid="tour-popover-card"
        className="relative z-10 w-full max-w-md mx-4 rounded-3xl border border-border bg-surface p-6 shadow-2xl animate-in fade-in zoom-in-95"
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Compass className="size-4" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t('tour.progress')
                .replace('{current}', String(currentStepIndex + 1))
                .replace('{total}', String(TOUR_STEPS.length))}
            </span>
          </div>

          <button
            type="button"
            data-testid="tour-skip-button"
            aria-label={t('tour.controls.skip')}
            onClick={skipTour}
            className="flex items-center gap-1 text-xs text-foreground-subtle hover:text-foreground"
          >
            <span>{t('tour.controls.skip')}</span>
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <h3
            id="tour-step-title"
            data-testid="tour-step-title"
            className="font-heading text-lg font-bold text-foreground"
          >
            {t(currentStep.titleKey)}
          </h3>
          <p
            data-testid="tour-step-description"
            className="text-sm leading-relaxed text-foreground-soft"
          >
            {t(currentStep.descriptionKey)}
          </p>
        </div>

        {/* Progress dots */}
        <div className="mt-5 flex items-center justify-center gap-1.5">
          {TOUR_STEPS.map((step, idx) => (
            <span
              key={step.id}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === currentStepIndex
                  ? 'w-6 bg-primary'
                  : idx < currentStepIndex
                    ? 'w-1.5 bg-primary/40'
                    : 'w-1.5 bg-border'
              }`}
            />
          ))}
        </div>

        {/* Action Controls */}
        <div className="mt-6 flex items-center justify-between gap-3 pt-3 border-t border-border">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isFirst}
            onClick={prevStep}
            leadingIcon={<ArrowLeft className="size-3.5" />}
          >
            {t('tour.controls.previous')}
          </Button>

          {isLast ? (
            <Button
              type="button"
              size="sm"
              data-testid="tour-finish-button"
              onClick={completeTour}
              leadingIcon={<CheckCircle2 className="size-3.5" />}
            >
              {t('tour.controls.finish')}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              data-testid="tour-next-button"
              onClick={nextStep}
              trailingIcon={<ArrowRight className="size-3.5" />}
            >
              {currentStep.actionLabelKey
                ? t(currentStep.actionLabelKey)
                : t('tour.controls.next')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
