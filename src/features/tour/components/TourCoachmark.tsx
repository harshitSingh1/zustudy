import type React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import type { CoachmarkLayout } from './useTourTargetMeasurement';

export interface TourCardSharedProps {
  stepTitle: string;
  stepDescription: string;
  stepHint?: string | null;
  stepNumberFormatted: string;
  totalStepsFormatted: string;
  progressPercent: number;
  isFirstStep: boolean;
  isLastStep: boolean;
  primaryCtaLabel: string;
  backLabel: string;
  skipLabel: string;
  exploreOwnLabel: string;
  showScheduleSavedBadge: boolean;
  scheduleSavedBadgeText: string;
  showCelebrationDashboardBtn: boolean;
  celebrationDashboardLabel: string;
  showExploreOwnBtn: boolean;
  iconElement: React.ReactNode;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onExploreOwn: () => void;
  onOpenDashboardFromCelebration: () => void;
}

interface TourCoachmarkProps extends TourCardSharedProps {
  layout: CoachmarkLayout;
  hasSpotlightTarget: boolean;
  coachmarkRef: React.RefObject<HTMLDivElement | null>;
}

export function TourCoachmark({
  layout,
  hasSpotlightTarget,
  coachmarkRef,
  stepTitle,
  stepDescription,
  stepHint,
  stepNumberFormatted,
  totalStepsFormatted,
  progressPercent,
  isFirstStep,
  isLastStep,
  primaryCtaLabel,
  backLabel,
  skipLabel,
  exploreOwnLabel,
  showScheduleSavedBadge,
  scheduleSavedBadgeText,
  showCelebrationDashboardBtn,
  celebrationDashboardLabel,
  showExploreOwnBtn,
  iconElement,
  onNext,
  onPrev,
  onSkip,
  onExploreOwn,
  onOpenDashboardFromCelebration,
}: TourCoachmarkProps) {
  const { top, left, width, side, arrowOffset } = layout;

  return (
    <div
      ref={coachmarkRef}
      data-testid="tour-popover-card"
      data-placement={side}
      style={{
        top,
        left,
        width,
      }}
      className="pointer-events-auto fixed z-50 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/98 p-4 text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.24)] transition-all duration-200 ease-out dark:border-slate-700/90 dark:bg-slate-900/98 dark:text-slate-50"
    >
      {/* Directional Caret Arrow pointing directly at the highlighted element */}
      {hasSpotlightTarget && (
        <span
          aria-hidden="true"
          data-testid="tour-coachmark-arrow"
          style={
            side === 'bottom'
              ? { left: arrowOffset - 7, top: -7 }
              : side === 'top'
                ? { left: arrowOffset - 7, bottom: -7 }
                : side === 'right'
                  ? { top: arrowOffset - 7, left: -7 }
                  : { top: arrowOffset - 7, right: -7 }
          }
          className={cn(
            'pointer-events-none absolute size-3.5 rotate-45 border-slate-200/90 bg-white dark:border-slate-700/90 dark:bg-slate-900',
            side === 'bottom' && 'border-t border-l',
            side === 'top' && 'border-r border-b',
            side === 'right' && 'border-b border-l',
            side === 'left' && 'border-t border-r',
          )}
        />
      )}

      {/* Header Row: ZUSTUDY GUIDE badge + Step Counter + Close button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            {iconElement}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-primary">
            <Sparkles className="size-2.5" />
            ZUSTUDY GUIDE
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            data-testid="tour-step-counter"
            className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {stepNumberFormatted} / {totalStepsFormatted}
          </span>
          <button
            type="button"
            aria-label={skipLabel}
            onClick={onSkip}
            className="inline-flex size-6 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Main Content: Short prominent title + concise explanation */}
      <div className="space-y-1.5">
        <h2
          id="product-tour-title"
          data-testid="tour-step-title"
          className="font-heading text-base font-extrabold leading-snug text-slate-900 dark:text-white"
        >
          {stepTitle}
        </h2>
        <p
          data-testid="tour-step-description"
          className="text-xs leading-relaxed text-slate-600 dark:text-slate-300"
        >
          {stepDescription}
        </p>

        {stepHint && (
          <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            {stepHint}
          </div>
        )}

        {showScheduleSavedBadge && (
          <div
            data-testid="tour-schedule-saved-badge"
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="size-3.5" />
            <span>{scheduleSavedBadgeText}</span>
          </div>
        )}
      </div>

      {/* Slim Animated Progress Bar */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="tour-skip-button"
            onClick={onSkip}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            {skipLabel}
          </button>

          {showExploreOwnBtn && (
            <button
              type="button"
              data-testid="tour-explore-own-button"
              onClick={onExploreOwn}
              className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {exploreOwnLabel}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!isFirstStep && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-testid="tour-prev-button"
              onClick={onPrev}
              leadingIcon={<ArrowLeft className="size-3" />}
            >
              {backLabel}
            </Button>
          )}

          {showCelebrationDashboardBtn && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-testid="tour-celebration-dashboard-btn"
              onClick={onOpenDashboardFromCelebration}
            >
              {celebrationDashboardLabel}
            </Button>
          )}

          <Button
            type="button"
            size="xs"
            data-testid={isLastStep ? 'tour-finish-button' : 'tour-next-button'}
            onClick={onNext}
            trailingIcon={
              isLastStep ? (
                <CheckCircle2 className="size-3.5" />
              ) : (
                <ArrowRight className="size-3.5" />
              )
            }
            className="px-3 font-bold"
          >
            {primaryCtaLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
