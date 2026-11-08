import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Edit3, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { ONBOARDING_STEPS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingProgressHeader } from '@/features/onboarding/components/OnboardingProgressHeader';
import { Step1WelcomeProfile } from '@/features/onboarding/components/Step1WelcomeProfile';
import { Step2Examinations } from '@/features/onboarding/components/Step2Examinations';
import { Step3Education } from '@/features/onboarding/components/Step3Education';
import { Step4Subjects } from '@/features/onboarding/components/Step4Subjects';
import { Step5Availability } from '@/features/onboarding/components/Step5Availability';
import { Step6Preferences } from '@/features/onboarding/components/Step6Preferences';
import { Step7Goals } from '@/features/onboarding/components/Step7Goals';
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

  const isEditParam = searchParams.get('mode') === 'edit';

  useEffect(() => {
    void load({ forceEdit: isEditParam });
  }, [load, isEditParam]);

  const currentStepId = ONBOARDING_STEPS[currentStepIndex] ?? 'welcome';
  const showCompletedGuardBanner =
    profile.onboardingCompleted && !isEditingCompleted && status !== 'completed';

  function renderCurrentStep() {
    switch (currentStepId) {
      case 'welcome':
        return <Step1WelcomeProfile />;
      case 'examinations':
        return <Step2Examinations />;
      case 'education':
        return <Step3Education />;
      case 'subjects':
        return <Step4Subjects />;
      case 'availability':
        return <Step5Availability />;
      case 'preferences':
        return <Step6Preferences />;
      case 'goals':
        return <Step7Goals />;
      case 'review':
      default:
        return <Step8Review />;
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <OnboardingProgressHeader />

      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {showCompletedGuardBanner && (
          <Card variant="highlighted" className="mb-6">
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

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
