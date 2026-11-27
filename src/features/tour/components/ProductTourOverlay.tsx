import { useEffect } from 'react';
import {
  BarChart3,
  BellRing,
  BookOpenCheck,
  BrainCircuit,
  CalendarCheck2,
  CalendarDays,
  Clock,
  Compass,
  Flame,
  HelpCircle,
  ListTodo,
  Settings2,
  Sparkles,
  Timer,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getTourModule, isTourDisabledRoute } from '@/features/tour/tourSteps';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { useAdminStore } from '@/store/useAdminStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useFocusStore } from '@/store/useFocusStore';
import { usePlannerStore } from '@/store/usePlannerStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useTourStore } from '@/store/useTourStore';
import { TourCoachmark } from './TourCoachmark';
import { TourMobileSheet } from './TourMobileSheet';
import { TourSpotlight } from './TourSpotlight';
import { useTourTargetMeasurement } from './useTourTargetMeasurement';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  UserCheck,
  CalendarDays,
  ListTodo,
  Timer,
  BrainCircuit,
  BookOpenCheck,
  BarChart3,
  Flame,
  Trophy,
  BellRing,
  Settings2,
  Compass,
  HelpCircle,
  CalendarCheck2,
  Clock,
};

export function ProductTourOverlay() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const authUser = useAuthStore((s) => s.user);
  const isAdmin = useAdminStore((s) => s.isAdmin);
  const activeTimer = useFocusStore((s) => s.activeTimer);
  const activePracticeSession = usePracticeStore((s) => s.activeAttempt);
  const proposedPlan = usePlannerStore((s) => s.proposedPlan);
  const generateProposedPlan = usePlannerStore((s) => s.generatePreviewPlan);
  const acceptProposedPlan = usePlannerStore((s) => s.acceptProposedPlan);

  const {
    isOverlayOpen,
    isTourHydrated,
    hydratedForUserId,
    activeTourKey,
    currentStepIndex,
    scheduleWorkflow,
    nextStep,
    prevStep,
    skipTour,
    completeTour,
    startFirstStudyScheduleWorkflow,
    markSchedulePreviewGenerated,
    markScheduleSavedToTimetable,
    completeFirstStudyScheduleWorkflow,
    hydrateTourProgress,
    maybeTriggerFirstVisitTour,
  } = useTourStore();

  // Admin role comes from authoritative useAdminStore

  // Defer automatic tours when a Focus timer or timed Quiz is actively running
  const isDeferred =
    Boolean(activeTimer && activeTimer.status === 'running') ||
    Boolean(
      activePracticeSession && activePracticeSession.status === 'in_progress',
    );

  // Hydrate authoritative per-user tour progress from Supabase on user mount/change
  useEffect(() => {
    if (!authUser?.id) return;
    if (isTourHydrated && hydratedForUserId === authUser.id) return;
    void hydrateTourProgress(authUser.id);
  }, [authUser?.id, isTourHydrated, hydratedForUserId, hydrateTourProgress]);

  const isAchievementRoute = isTourDisabledRoute(location.pathname);

  // Automatic first-visit detection for page tours (runs only after authoritative hydration)
  useEffect(() => {
    if (isOverlayOpen || isAchievementRoute) return;
    if (authUser?.id && (!isTourHydrated || hydratedForUserId !== authUser.id)) {
      return;
    }
    const timer = window.setTimeout(() => {
      maybeTriggerFirstVisitTour(location.pathname, {
        isAdmin,
        isDeferred,
        userId: authUser?.id,
      });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [
    location.pathname,
    isAchievementRoute,
    isAdmin,
    isDeferred,
    isOverlayOpen,
    isTourHydrated,
    hydratedForUserId,
    authUser?.id,
    maybeTriggerFirstVisitTour,
  ]);

  // Sync Planner preview & saved state into Guided Schedule Workflow
  useEffect(() => {
    if (
      scheduleWorkflow.active &&
      proposedPlan &&
      !scheduleWorkflow.previewGenerated
    ) {
      markSchedulePreviewGenerated();
    }
  }, [
    scheduleWorkflow.active,
    scheduleWorkflow.previewGenerated,
    proposedPlan,
    markSchedulePreviewGenerated,
  ]);

  const activeModule = getTourModule(activeTourKey);
  const steps = activeModule.steps;
  const currentStep = steps[currentStepIndex] ?? steps[0];

  // Navigate to step route when needed
  useEffect(() => {
    if (!isOverlayOpen || !currentStep || isAchievementRoute) return;

    const cleanCurrent = location.pathname.split('?')[0];
    if (
      currentStep.route &&
      cleanCurrent !== currentStep.route &&
      !cleanCurrent.startsWith(`${currentStep.route}/`)
    ) {
      navigate(currentStep.route);
    }
  }, [isOverlayOpen, currentStep, isAchievementRoute, location.pathname, navigate]);

  // Measure target element and compute anchored coachmark position
  const {
    targetFound,
    isMobile,
    spotlight,
    coachmark,
    coachmarkRef,
  } = useTourTargetMeasurement({
    enabled: Boolean(isOverlayOpen && currentStep && !isAchievementRoute),
    stepId: currentStep?.id ?? 'none',
    pathname: location.pathname,
    targetSelector: currentStep?.targetSelector,
    fallbackSelector: currentStep?.fallbackSelector,
    placement: currentStep?.placement ?? 'bottom',
  });

  // Keyboard navigation
  useEffect(() => {
    if (!isOverlayOpen || isAchievementRoute) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        skipTour();
      } else if (e.key === 'ArrowRight') {
        nextStep();
      } else if (e.key === 'ArrowLeft') {
        prevStep();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOverlayOpen, isAchievementRoute, skipTour, nextStep, prevStep]);

  if (!isOverlayOpen || !currentStep || isAchievementRoute) {
    return null;
  }

  const IconComponent = ICON_MAP[currentStep.iconName] ?? Sparkles;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === steps.length - 1;
  const progressPercent = Math.round(
    ((currentStepIndex + 1) / Math.max(1, steps.length)) * 100,
  );

  const stepNumberFormatted = String(currentStepIndex + 1).padStart(2, '0');
  const totalStepsFormatted = String(steps.length).padStart(2, '0');

  async function handlePrimaryAction() {
    const action = currentStep.workflowAction;

    if (action === 'open_schedule_builder') {
      completeTour();
      navigate(ROUTES.planner);
      startFirstStudyScheduleWorkflow(authUser?.id);
      return;
    }

    if (action === 'generate_preview_plan') {
      if (!proposedPlan) {
        await generateProposedPlan();
      }
      markSchedulePreviewGenerated();
      nextStep();
      return;
    }

    if (action === 'save_proposed_plan') {
      if (!scheduleWorkflow.scheduleSavedToTimetable) {
        if (!proposedPlan) {
          await generateProposedPlan();
        }
        const planSessionCount = proposedPlan?.proposedSessions.length ?? 7;
        await acceptProposedPlan();
        markScheduleSavedToTimetable(planSessionCount > 0 ? planSessionCount : 7);
      }
      nextStep();
      return;
    }

    if (action === 'open_timetable') {
      navigate(ROUTES.timetable);
      nextStep();
      return;
    }

    if (action === 'open_focus_mode') {
      navigate(ROUTES.focus);
      nextStep();
      return;
    }

    if (action === 'celebrate_schedule') {
      completeFirstStudyScheduleWorkflow();
      navigate(ROUTES.focus);
      return;
    }

    if (isLastStep) {
      completeTour();
    } else {
      nextStep();
    }
  }

  const primaryCtaLabel = currentStep.actionLabelKey
    ? t(currentStep.actionLabelKey)
    : isLastStep
      ? t('tour.controls.finish')
      : t('tour.controls.next');

  const sharedCardProps = {
    stepTitle: t(currentStep.titleKey),
    stepDescription: t(currentStep.descriptionKey),
    stepHint: currentStep.interactiveHintKey
      ? t(currentStep.interactiveHintKey)
      : null,
    stepNumberFormatted,
    totalStepsFormatted,
    progressPercent,
    isFirstStep,
    isLastStep,
    primaryCtaLabel,
    backLabel: t('tour.controls.previous'),
    skipLabel: t('tour.controls.skip'),
    exploreOwnLabel: t('tour.action.exploreOwn'),
    showScheduleSavedBadge: Boolean(
      activeTourKey === 'first_study_schedule' &&
        scheduleWorkflow.scheduleSavedToTimetable,
    ),
    scheduleSavedBadgeText: `${t('tour.status.completed')} (${scheduleWorkflow.savedBlockCount || 7})`,
    showCelebrationDashboardBtn:
      currentStep.workflowAction === 'celebrate_schedule',
    celebrationDashboardLabel: t('tour.action.openDashboard'),
    showExploreOwnBtn:
      currentStep.workflowAction === 'open_schedule_builder' ||
      currentStep.workflowAction === 'celebrate_schedule',
    iconElement: <IconComponent className="size-4" />,
    onNext: () => void handlePrimaryAction(),
    onPrev: prevStep,
    onSkip: skipTour,
    onExploreOwn: () => {
      if (currentStep.workflowAction === 'celebrate_schedule') {
        completeFirstStudyScheduleWorkflow();
      } else {
        completeTour();
      }
    },
    onOpenDashboardFromCelebration: () => {
      completeFirstStudyScheduleWorkflow();
      navigate(ROUTES.dashboard);
    },
  };

  return (
    <div
      data-testid="product-tour-overlay"
      role="dialog"
      aria-modal="false"
      aria-labelledby="product-tour-title"
      className="pointer-events-none fixed inset-0 z-50"
    >
      {/* Spotlight Cutout & Glowing Ring (renders ONLY when a real visible DOM target is measured) */}
      <TourSpotlight
        spotlight={spotlight}
        allowTargetInteraction={currentStep.allowTargetInteraction}
      />

      {/* Responsive Coachmark: Mobile Bottom Sheet (< 640px) vs Anchored Floating Card (>= 640px) */}
      {isMobile ? (
        <TourMobileSheet {...sharedCardProps} />
      ) : (
        <TourCoachmark
          {...sharedCardProps}
          layout={coachmark}
          hasSpotlightTarget={targetFound}
          coachmarkRef={coachmarkRef}
        />
      )}
    </div>
  );
}
