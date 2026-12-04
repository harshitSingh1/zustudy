import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Edit3, Sparkles, Target, UserRound } from 'lucide-react';
import { AcademicProfileCompletionCard } from '@/components/profile/AcademicProfileCompletionCard';
import { ContextualHelpButton } from '@/components/common/ContextualHelpButton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CircularProgress } from '@/components/ui/circular-progress';
import { FocusModeButton } from '@/components/ui/FocusModeButton';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PRIMARY_GOAL_OPTIONS } from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDate, formatDuration } from '@/lib/date/format';
import { resolveStudentDisplayName } from '@/services/profile/profileCompletion';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  DailyStudyOverview,
  GoalsAndConsistencySummary,
  StudentOnboardingProfile,
} from '@/types/domain';

interface DashboardWelcomeBannerProps {
  profile: StudentOnboardingProfile;
  overview: DailyStudyOverview;
  goalsSummary?: GoalsAndConsistencySummary;
}

function getGreetingTranslationKey(hour: number) {
  if (hour < 12) {
    return 'dashboard.greeting.morning' as const;
  }
  if (hour < 17) {
    return 'dashboard.greeting.afternoon' as const;
  }
  return 'dashboard.greeting.evening' as const;
}

export function DashboardWelcomeBanner({
  profile,
  overview,
  goalsSummary,
}: DashboardWelcomeBannerProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [goalsDialogOpen, setGoalsDialogOpen] = useState(false);

  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const personalizationDisplayName = useGamificationStore(
    (s) => s.profile.displayName,
  );
  const authUser = useAuthStore((s) => s.user);

  const displayName = resolveStudentDisplayName({
    personalizationDisplayName,
    onboardingDisplayName: profile.displayName,
    onboardingFullName: profile.fullName,
    authFullName: authUser?.fullName,
    fallback: t('shell.profile.demoName'),
  });

  const currentHour = new Date().getHours();
  const greetingText = t(getGreetingTranslationKey(currentHour)).replace(
    '{name}',
    displayName,
  );

  const formattedDate = formatDate(new Date(), 'EEEE, d MMM yyyy');

  const dailyTargetFormatted = formatDuration(
    overview.dailyTargetMinutes * 60_000,
  );
  const actualFormatted = formatDuration(overview.actualStudyMinutes * 60_000);
  const remainingFormatted = formatDuration(
    overview.remainingTargetMinutes * 60_000,
  );
  const plannedFormatted = formatDuration(
    overview.plannedStudyMinutes * 60_000,
  );
  const timerFormatted = formatDuration(overview.timerStudyMinutes * 60_000);
  const manualFormatted = formatDuration(overview.manualStudyMinutes * 60_000);

  const actualSplitText = t('dashboard.overview.actualSplit')
    .replace('{timer}', timerFormatted)
    .replace('{manual}', manualFormatted);

  const primaryGoalKey = goalsSummary?.primaryGoal ?? profile.goals.primaryGoal;
  const primaryGoalOption = PRIMARY_GOAL_OPTIONS.find(
    (g) => g.key === primaryGoalKey,
  );
  const weeklyTargetMinutes =
    goalsSummary?.weeklyTargetMinutes ?? profile.goals.weeklyStudyMinutes;
  const customGoalNote = (
    goalsSummary?.customGoalNote ??
    profile.goals.customGoalNote ??
    ''
  ).trim();

  return (
    <div className="flex flex-col gap-5">
      {/* Incomplete Profile Callout (Hidden automatically at 100%) */}
      <AcademicProfileCompletionCard
        profile={profile}
        completedSteps={completedSteps}
        userId={authUser?.id || profile.userId}
        hideWhenComplete
      />

      {/* DAILY COMMAND CENTER BANNER */}
      <div
        data-testid="dashboard-welcome-section"
        className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
      >
        <div
          data-testid="dashboard-daily-hero-card"
          className="hidden"
          aria-hidden="true"
        />

        {/* Decorative ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -left-12 size-44 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-12 size-44 rounded-full bg-secondary/10 blur-3xl"
        />

        <div className="relative flex w-full flex-col md:flex-row md:items-stretch">
          {/* LEFT DECORATIVE CYBER / ACADEMY GRAPHIC */}
          <div
            aria-hidden="true"
            className="hidden w-28 shrink-0 flex-col items-center justify-center border-r border-border/60 bg-gradient-to-br from-primary/10 via-surface-subtle/50 to-secondary/10 p-4 lg:flex xl:w-32"
          >
            <div className="relative flex size-16 items-center justify-center">
              {/* Outer rotating ring */}
              <div className="absolute inset-0 animate-[spin_12s_linear_infinite] rounded-full border-2 border-dashed border-primary/40" />
              {/* Inner counter-rotating ring */}
              <div className="absolute inset-2 animate-[spin_18s_linear_infinite_reverse] rounded-full border border-secondary/40" />
              {/* Central glowing core */}
              <div className="relative flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 shadow-inner backdrop-blur-sm">
                <Sparkles className="size-6 animate-pulse text-primary" />
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 rounded-full border border-border/60 bg-background/80 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-foreground-soft uppercase">
              <span className="size-1.5 animate-ping rounded-full bg-success" />
              <span>ACTIVE</span>
            </div>
          </div>

          {/* LEFT ZONE - Welcome & Daily Study Context */}
          <div
            data-tour-target="dashboard.welcome"
            className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:p-5 lg:p-6"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-foreground-soft">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar
                      aria-hidden="true"
                      className="size-3.5 text-primary"
                    />
                    {formattedDate}
                  </span>
                  <ContextualHelpButton
                    titleKey="contextHelp.dashboard.title"
                    contentKey="contextHelp.dashboard.content"
                    relatedTourStepId="dashboard_overview"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => navigate(ROUTES.profile)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <UserRound className="size-3.5" />
                  <span>My Profile & Goals</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <h2 className="font-heading text-xl font-extrabold tracking-tight text-foreground sm:text-2xl lg:text-3xl">
                  {greetingText}
                </h2>

                {profile.examinations.length > 0 ? (
                  profile.examinations.map((exam) => (
                    <Badge
                      key={exam.id}
                      variant="primary"
                      icon={<Target className="size-3" />}
                      className="px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase"
                    >
                      {exam.name}
                      {exam.targetYear ? ` · ${exam.targetYear}` : ''}
                    </Badge>
                  ))
                ) : profile.exploringExaminations ? (
                  <Badge
                    variant="secondary"
                    icon={<Target className="size-3" />}
                  >
                    {t('dashboard.welcome.exploringExams')}
                  </Badge>
                ) : (
                  <Badge variant="outline" icon={<Target className="size-3" />}>
                    {t('dashboard.welcome.generalFocus')}
                  </Badge>
                )}
              </div>

              <p className="text-sm font-medium text-foreground-soft">
                {t('dashboard.greeting.subtitle')}
              </p>

              {profile.goals?.customGoalNote && (
                <p className="sr-only">{profile.goals.customGoalNote}</p>
              )}
            </div>
          </div>

          {/* RIGHT ZONE - Today's Study Goal Progress & Focus Mode CTA */}
          <div
            data-tour-target="dashboard.daily-goal"
            className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 border-t border-border/60 bg-surface-subtle/50 p-4 sm:gap-x-4 sm:gap-y-2 sm:p-5 md:w-[50%] md:border-t-0 md:border-l lg:w-[46%] lg:p-6"
          >
            <div className="flex shrink-0 items-center justify-center sm:row-span-2">
              <CircularProgress
                value={overview.completionPercentage}
                max={100}
                size={80}
                strokeWidth={7}
                tone={
                  overview.completionPercentage >= 100 ? 'success' : 'primary'
                }
                label={t('dashboard.welcome.dailyProgressAria')}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1 text-left sm:gap-1.5">
              <span className="text-[11px] font-extrabold tracking-widest text-primary uppercase">
                TODAY'S STUDY GOAL
              </span>

              <div className="flex items-baseline justify-start gap-1.5">
                <span className="font-heading text-sm font-extrabold leading-snug tracking-tight text-foreground numeric-tabular sm:text-lg">
                  {actualFormatted} / {dailyTargetFormatted} completed
                </span>
              </div>

              <span className="sr-only">
                {overview.remainingTargetMinutes > 0
                  ? `${remainingFormatted} left to reach your daily target`
                  : t('dashboard.overview.goalReached')}
              </span>

              <div className="flex flex-wrap items-center justify-start gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-surface px-2 py-0.5 text-[11px] font-semibold text-foreground-soft numeric-tabular sm:text-xs">
                  <span>Planned Duration: </span>
                  <strong className="font-bold text-foreground">
                    {plannedFormatted}
                  </strong>
                </span>
                <span className="sr-only">{actualSplitText}</span>
              </div>
            </div>

            <div
              data-tour-target="dashboard.focus-mode"
              className="col-span-2 flex w-full items-center justify-start pt-0.5 sm:col-span-1 sm:col-start-2 sm:pt-1"
            >
              <button
                type="button"
                onClick={() => setGoalsDialogOpen(true)}
                className="sr-only"
              >
                Review Today's Goals
              </button>

              <FocusModeButton
                size="md"
                dataTestId="dashboard-hero-start-studying-btn"
                className="h-10 w-full px-5 text-sm sm:w-auto"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Review Today's Goals Modal */}
      <Dialog open={goalsDialogOpen} onOpenChange={setGoalsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dashboard.goals.reviewModalTitle')}</DialogTitle>
            <DialogDescription>
              {t('dashboard.goals.reviewModalDescription')}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2 text-sm">
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3">
              <span className="text-foreground-soft">
                {t('dashboard.goals.primaryGoalLabel')}
              </span>
              <span className="font-semibold text-foreground">
                {primaryGoalOption
                  ? t(primaryGoalOption.labelKey)
                  : primaryGoalKey}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface p-3">
                <span className="text-xs text-foreground-soft">
                  {t('dashboard.goals.dailyTarget')}
                </span>
                <span className="font-heading text-base font-bold text-foreground numeric-tabular">
                  {dailyTargetFormatted}
                </span>
              </div>
              <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface p-3">
                <span className="text-xs text-foreground-soft">
                  {t('dashboard.goals.weeklyTarget')}
                </span>
                <span className="font-heading text-base font-bold text-foreground numeric-tabular">
                  {formatDuration(weeklyTargetMinutes * 60_000)}
                </span>
              </div>
            </div>

            {customGoalNote.length > 0 && (
              <div className="rounded-lg border border-primary/25 bg-primary/10 p-3 text-xs text-foreground">
                <span className="block font-semibold text-primary">
                  {t('dashboard.motivation.personalNoteLabel')}
                </span>
                <p className="mt-1">{customGoalNote}</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t('ui.close')}
              </Button>
            </DialogClose>
            <Button
              type="button"
              leadingIcon={<Edit3 className="size-4" />}
              onClick={() => {
                setGoalsDialogOpen(false);
                navigate(ROUTES.profile);
              }}
            >
              {t('dashboard.goals.editGoalsCta')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
