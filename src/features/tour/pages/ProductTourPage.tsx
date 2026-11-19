import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Compass,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  getAvailableTourModules,
  TOUR_CATEGORIES_ORDER,
  TOUR_STEPS,
} from '@/features/tour/tourSteps';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useTourStore } from '@/store/useTourStore';
import type { TourCategory, TourModuleDefinition, TourStatus } from '@/types/tour';

const STATUS_BADGE_VARIANT: Record<
  TourStatus,
  'outline' | 'primary' | 'success' | 'warning'
> = {
  not_started: 'outline',
  in_progress: 'primary',
  completed: 'success',
  skipped: 'warning',
};

export function ProductTourPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const isAdmin = useAdminStore((s) => s.isAdmin);

  const {
    startTour,
    restartTour,
    goToStep,
    tourCompleted,
    currentStepIndex,
    completedStepIds,
    startModuleTour,
    startFirstStudyScheduleWorkflow,
    getTourStatus,
    resetAllTourState,
  } = useTourStore();

  const [selectedCategory, setSelectedCategory] = useState<
    TourCategory | 'all'
  >('all');

  const availableModules = getAvailableTourModules(isAdmin);
  const visibleCategories = TOUR_CATEGORIES_ORDER.filter(
    (cat) => cat !== 'admin' || isAdmin,
  );

  const filteredModules =
    selectedCategory === 'all'
      ? availableModules
      : availableModules.filter((m) => m.category === selectedCategory);

  function handleLaunchModuleTour(mod: TourModuleDefinition) {
    const status = getTourStatus(mod.tourKey, mod.tourVersion);
    if (mod.tourKey === 'first_study_schedule') {
      navigate(ROUTES.planner);
      startFirstStudyScheduleWorkflow(authUser?.id);
      return;
    }
    navigate(mod.primaryRoute);
    startModuleTour(mod.tourKey, {
      replay: status === 'completed' || status === 'skipped',
      stepIndex: 0,
      userId: authUser?.id,
    });
  }

  return (
    <PageContainer
      data-testid="product-tour-page"
      className="flex flex-col gap-8 max-w-6xl"
    >
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-surface to-secondary/10 p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 max-w-2xl">
            <div className="inline-flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/20 text-primary">
                <Compass className="size-5" />
              </span>
              <Badge variant="outline" className="border-primary/30 text-primary">
                {t('tour.centre.title')}
              </Badge>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground">
              {t('tour.banner.title')}
            </h1>
            <p className="text-sm leading-relaxed text-foreground-soft">
              {t('tour.centre.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              size="lg"
              data-testid="start-guided-tour-btn"
              onClick={() => startTour(0)}
              leadingIcon={<Play className="size-4" />}
            >
              {tourCompleted
                ? t('tour.controls.restart')
                : t('tour.banner.start')}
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

      {/* Interactive First Study Schedule Creation Spotlight Card */}
      <Card
        data-testid="guided-schedule-builder-card"
        className="border-2 border-primary/35 bg-gradient-to-r from-primary/8 via-surface to-secondary/8"
      >
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <CalendarCheck2 className="size-6" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-lg font-extrabold text-foreground">
                  {t('tour.centre.scheduleCtaTitle')}
                </h2>
                <Badge
                  variant={
                    STATUS_BADGE_VARIANT[getTourStatus('first_study_schedule')]
                  }
                >
                  {t(
                    `tour.status.${getTourStatus('first_study_schedule')}` as TranslationKey,
                  )}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-foreground-soft max-w-2xl">
                {t('tour.centre.scheduleCtaDesc')}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="md"
            data-testid="launch-guided-schedule-btn"
            leadingIcon={<Sparkles className="size-4" />}
            onClick={() => {
              navigate(ROUTES.planner);
              startFirstStudyScheduleWorkflow(authUser?.id);
            }}
          >
            {t('tour.centre.scheduleCtaBtn')}
          </Button>
        </CardContent>
      </Card>

      {/* Categorized Page & Module Tour Library */}
      <section className="flex flex-col gap-4" data-testid="tour-module-library">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              {t('tour.help.library.title')} ({availableModules.length})
            </h2>
            <p className="text-xs text-foreground-soft">
              {t('tour.help.library.desc')}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="reset-all-tours-btn"
            onClick={resetAllTourState}
            leadingIcon={<RotateCcw className="size-3.5" />}
          >
            {t('tour.centre.resetAllBtn')}
          </Button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="tour-category-tab-all"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
              selectedCategory === 'all'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-surface text-foreground-soft hover:border-primary/40'
            }`}
          >
            All ({availableModules.length})
          </button>
          {visibleCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              data-testid={`tour-category-tab-${cat}`}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                selectedCategory === cat
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface text-foreground-soft hover:border-primary/40'
              }`}
            >
              {t(`tour.category.${cat}` as TranslationKey)}
            </button>
          ))}
        </div>

        {/* Module Tour Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredModules.map((mod) => {
            const status = getTourStatus(mod.tourKey, mod.tourVersion);
            const actionLabel =
              status === 'completed' || status === 'skipped'
                ? t('tour.action.replay')
                : status === 'in_progress'
                  ? t('tour.action.resume')
                  : t('tour.action.start');

            return (
              <Card
                key={mod.tourKey}
                data-testid={`tour-module-card-${mod.tourKey}`}
                className="flex flex-col justify-between transition-all hover:border-primary/40"
              >
                <CardContent className="flex flex-col justify-between h-full gap-4 p-5">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant={STATUS_BADGE_VARIANT[status]}
                        data-testid={`tour-module-status-${mod.tourKey}`}
                      >
                        {t(`tour.status.${status}` as TranslationKey)}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground-subtle">
                        <Clock className="size-3" />
                        {t('tour.centre.stepsCount').replace(
                          '{count}',
                          String(mod.steps.length),
                        )}{' '}
                        ·{' '}
                        {t('tour.centre.minutesEst').replace(
                          '{minutes}',
                          String(mod.estimatedMinutes),
                        )}
                      </span>
                    </div>

                    <h3 className="font-heading text-base font-bold text-foreground">
                      {t(mod.titleKey)}
                    </h3>
                    <p className="text-xs leading-relaxed text-foreground-soft">
                      {t(mod.subtitleKey)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={status === 'in_progress' ? 'primary' : 'outline'}
                    data-testid={`launch-tour-module-${mod.tourKey}`}
                    className="w-full justify-between"
                    onClick={() => handleLaunchModuleTour(mod)}
                    trailingIcon={<ArrowRight className="size-3.5" />}
                  >
                    <span>{actionLabel}</span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Complete 12-Step Platform Walkthrough Itinerary (preserved for direct step inspection) */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold text-foreground">
            {t('tour.module.platform_overview.title')} ({TOUR_STEPS.length} Steps)
          </h2>
          <span className="text-xs text-foreground-subtle">
            {t('tour.module.platform_overview.subtitle')}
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
                          {t('tour.status.completed')}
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
                    onClick={() => {
                      startTour(idx);
                      goToStep(idx);
                    }}
                    trailingIcon={<ArrowRight className="size-3.5" />}
                  >
                    <span>
                      {t('tour.progress')
                        .replace('{current}', String(idx + 1))
                        .replace('{total}', String(TOUR_STEPS.length))}
                    </span>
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
          {t('tour.help.faq.desc')}
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="text-primary"
          onClick={() => navigate(ROUTES.appHelp)}
          leadingIcon={<HelpCircle className="size-3.5" />}
        >
          {t('tour.help.faq.title')}
        </Button>
      </div>
    </PageContainer>
  );
}
