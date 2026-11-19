import { CalendarCheck2, Compass, Sparkles, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { useTourStore } from '@/store/useTourStore';

export function TourWelcomeBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const tourCompleted = useTourStore((s) => s.tourCompleted);
  const firstRunPromptDismissed = useTourStore((s) => s.firstRunPromptDismissed);
  const startModuleTour = useTourStore((s) => s.startModuleTour);
  const startFirstStudyScheduleWorkflow = useTourStore(
    (s) => s.startFirstStudyScheduleWorkflow,
  );
  const dismissFirstRunPrompt = useTourStore((s) => s.dismissFirstRunPrompt);

  if (tourCompleted || firstRunPromptDismissed) {
    return null;
  }

  function handleStartGuidedTour() {
    startModuleTour('dashboard_intro', {
      replay: true,
      stepIndex: 0,
      userId: authUser?.id,
    });
  }

  function handleBuildStudyPlan() {
    startFirstStudyScheduleWorkflow(authUser?.id);
    navigate(ROUTES.planner);
  }

  return (
    <div
      data-testid="dashboard-tour-banner"
      data-tour-target="dashboard.tour-banner"
      className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-surface to-cyan-500/10 p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
    >
      <div className="flex items-start gap-3.5 sm:items-center">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/15 text-primary shadow-xs">
          <Sparkles className="size-5" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-primary">
              ZUSTUDY GUIDE
            </span>
          </div>
          <h3 className="mt-0.5 font-heading text-sm font-bold text-foreground sm:text-base">
            {t('tour.banner.title')}
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-foreground-soft sm:text-sm">
            {t('tour.banner.description')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        <Button
          type="button"
          size="sm"
          data-testid="dashboard-start-tour-btn"
          onClick={handleStartGuidedTour}
          leadingIcon={<Compass className="size-3.5" />}
        >
          {t('tour.banner.start')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="dashboard-build-plan-tour-btn"
          onClick={handleBuildStudyPlan}
          leadingIcon={<CalendarCheck2 className="size-3.5 text-primary" />}
        >
          {t('tour.action.buildPlan')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="dashboard-dismiss-tour-btn"
          onClick={dismissFirstRunPrompt}
          className="text-foreground-subtle hover:text-foreground"
          leadingIcon={<X className="size-3.5" />}
        >
          {t('tour.banner.dismiss')}
        </Button>
      </div>
    </div>
  );
}
