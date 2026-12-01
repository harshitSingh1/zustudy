import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Edit3, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import {
  ONBOARDING_STEPS,
  resolveOnboardingStepIndex,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingProgressHeader } from '@/features/onboarding/components/OnboardingProgressHeader';
import { Step2Examinations } from '@/features/onboarding/components/Step2Examinations';
import { Step3Education } from '@/features/onboarding/components/Step3Education';
import { Step5Availability } from '@/features/onboarding/components/Step5Availability';
import { Step8Review } from '@/features/onboarding/components/Step8Review';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function OnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const status = useOnboardingStore((s) => s.status);
  const currentStepIndex = useOnboardingStore((s) => s.currentStepIndex);
  const profile = useOnboardingStore((s) => s.profile);
  const isEditingCompleted = useOnboardingStore((s) => s.isEditingCompleted);
  const load = useOnboardingStore((s) => s.load);
  const startEditingCompletedProfile = useOnboardingStore(
    (s) => s.startEditingCompletedProfile,
  );
  const setStepIndex = useOnboardingStore((s) => s.setStepIndex);

  const isEditParam = searchParams.get('mode') === 'edit';
  const stepParam = searchParams.get('step');

  useEffect(() => {
    void load({ forceEdit: isEditParam }).then(() => {
      if (stepParam) {
        const idx = resolveOnboardingStepIndex(stepParam);
        void setStepIndex(idx);
      }
    });
  }, [load, isEditParam, stepParam, setStepIndex]);

  const currentStepId = ONBOARDING_STEPS[currentStepIndex] ?? 'education';
  const showCompletedGuardBanner =
    profile.onboardingCompleted && !isEditingCompleted && status !== 'completed';

  function renderCurrentStep() {
    switch (currentStepId) {
      case 'education':
        return <Step3Education />;
      case 'examinations':
        return <Step2Examinations />;
      case 'availability':
        return <Step5Availability />;
      case 'review':
      default:
        return <Step8Review />;
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <OnboardingProgressHeader />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-5 sm:py-5 lg:px-6"
      >
        {showCompletedGuardBanner && (
          <Card variant="highlighted" className="mb-3">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
                  <CheckCircle2 aria-hidden="true" className="size-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="font-heading text-base font-bold text-foreground">
                    {t('onboarding.completedBanner.title')}
                  </h2>
                  <p className="text-xs text-foreground-soft sm:text-sm">
                    {t('onboarding.completedBanner.description')}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leadingIcon={<Edit3 className="size-4" />}
                  onClick={() => void startEditingCompletedProfile()}
                >
                  {t('onboarding.completedBanner.editProfile')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  leadingIcon={<LayoutDashboard className="size-4" />}
                  onClick={() => navigate(ROUTES.dashboard)}
                >
                  {t('onboarding.completedBanner.goToDashboard')}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <MotionReveal key={currentStepId} preset="fadeUp">
          {renderCurrentStep()}
        </MotionReveal>
      </main>
    </div>
  );
}
