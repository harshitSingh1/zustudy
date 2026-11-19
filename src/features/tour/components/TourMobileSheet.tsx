import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TourCardSharedProps } from './TourCoachmark';

export function TourMobileSheet({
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
}: TourCardSharedProps) {
  return (
    <div
      data-testid="tour-popover-card"
      data-placement="mobile-bottom-sheet"
      style={{
        bottom: 'calc(4.25rem + env(safe-area-inset-bottom, 0px))',
      }}
      className="pointer-events-auto fixed inset-x-3 z-50 flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white/98 p-3.5 text-slate-900 shadow-[0_16px_44px_rgba(15,23,42,0.28)] dark:border-slate-700/90 dark:bg-slate-900/98 dark:text-slate-50"
    >
      {/* Top Row: ZUSTUDY GUIDE + Step Counter + Close */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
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

      {/* Main Content */}
      <div className="space-y-1">
        <h2
          id="product-tour-title"
          data-testid="tour-step-title"
          className="font-heading text-sm font-extrabold leading-snug text-slate-900 dark:text-white"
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
          <div className="mt-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            {stepHint}
          </div>
        )}

        {showScheduleSavedBadge && (
          <div
            data-testid="tour-schedule-saved-badge"
            className="mt-1.5 inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="size-3.5" />
            <span>{scheduleSavedBadgeText}</span>
          </div>
        )}
      </div>

      {/* Slim Progress Bar */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Touch-Friendly Footer */}
      <div className="flex items-center justify-between gap-2">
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
              className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500"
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
