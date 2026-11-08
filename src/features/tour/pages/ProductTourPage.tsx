import {
  Compass,
  Play,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import { TOUR_STEPS } from '@/features/tour/tourSteps';
import { useTourStore } from '@/store/useTourStore';
import { ROUTES } from '@/lib/constants/routes';

export function ProductTourPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    startTour,
    restartTour,
    goToStep,
    tourCompleted,
    currentStepIndex,
    completedStepIds,
  } = useTourStore();

  return (
    <PageContainer data-testid="product-tour-page" className="flex flex-col gap-8 max-w-5xl">
      {/* Header banner */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-surface to-secondary/10 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 max-w-xl">
            <div className="inline-flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/20 text-primary">
                <Compass className="size-5" />
              </span>
              <Badge variant="outline" className="border-primary/30 text-primary">
                Interactive Guided Tour
              </Badge>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground">
              {t('tour.banner.title')}
            </h1>
            <p className="text-sm leading-relaxed text-foreground-soft">
              {t('tour.banner.description')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              size="lg"
              data-testid="start-guided-tour-btn"
              onClick={startTour}
              leadingIcon={<Play className="size-4" />}
            >
              {tourCompleted ? t('tour.controls.restart') : t('tour.banner.start')}
            </Button>
            {tourCompleted && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={restartTour}
                leadingIcon={<RotateCcw className="size-4" />}
              >
                {t('tour.controls.restart')}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tour Step Cards Grid */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Tour Itinerary ({TOUR_STEPS.length} Steps)
          </h2>
          <span className="text-xs text-foreground-subtle">
            Click any step to inspect directly
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOUR_STEPS.map((step, idx) => {
            const isCompleted = completedStepIds.includes(step.id);
            const isCurrent = idx === currentStepIndex;

            return (
              <Card
                key={step.id}
                data-testid={`tour-step-card-${step.id}`}
                className={`flex flex-col justify-between transition-all hover:border-primary/40 ${
                  isCurrent ? 'ring-2 ring-primary border-primary' : ''
                }`}
              >
                <CardContent className="flex flex-col justify-between h-full gap-4 p-5">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold text-xs">
                        #{idx + 1}
                      </span>
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                          <CheckCircle2 className="size-3.5" />
                          Done
                        </span>
                      ) : null}
                    </div>

                    <h3 className="font-heading text-base font-bold text-foreground">
                      {t(step.titleKey)}
                    </h3>
                    <p className="text-xs leading-relaxed text-foreground-soft">
                      {t(step.descriptionKey)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isCurrent ? 'primary' : 'outline'}
                    className="w-full justify-between"
                    onClick={() => goToStep(idx)}
                    trailingIcon={<ArrowRight className="size-3.5" />}
                  >
                    <span>Inspect Step #{idx + 1}</span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Direct links footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 text-xs">
        <span className="text-foreground-soft">
          Need in-depth documentation or study methods?
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="text-primary"
          onClick={() => navigate(ROUTES.appHelp)}
          leadingIcon={<HelpCircle className="size-3.5" />}
        >
          Open Help Centre
        </Button>
      </div>
    </PageContainer>
  );
}
