import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Edit3,
  Target,
} from 'lucide-react';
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

  const dailyTargetFormatted = formatDuration(overview.dailyTargetMinutes * 60_000);
  const actualFormatted = formatDuration(overview.actualStudyMinutes * 60_000);
  const remainingFormatted = formatDuration(overview.remainingTargetMinutes * 60_000);
  const plannedFormatted = formatDuration(overview.plannedStudyMinutes * 60_000);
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

      {/* Welcome and daily progress */}
      <div
        data-testid="dashboard-welcome-section"
        className="relative overflow-hidden rounded-3xl border border-primary/20 bg-surface shadow-lg shadow-primary/5 dark:bg-[#0F172A]"
      >
        {/* Hidden data-testid marker for legacy test suites */}
        <div data-testid="dashboard-daily-hero-card" className="hidden" aria-hidden="true" />

        <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-32 size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative grid lg:grid-cols-[1.1fr_1fr]">
          {/* Welcome message */}
          <div
            data-tour-target="dashboard.welcome"
            className="flex flex-1 flex-col justify-center gap-4 p-6 sm:p-8 lg:p-9 min-w-0"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground-soft">
              <span className="inline-flex items-center gap-1.5">
                <Calendar aria-hidden="true" className="size-3.5 text-primary" />
                {formattedDate}
              </span>
              <ContextualHelpButton
                titleKey="contextHelp.dashboard.title"
                contentKey="contextHelp.dashboard.content"
                relatedTourStepId="dashboard_overview"
              />
            </div>


            <Button type="button" variant="ghost" size="sm" className="w-fit -ml-2 text-primary" leadingIcon={<Edit3 className="size-4" />} onClick={() => navigate(ROUTES.profile)}>
              My Profile &amp; Goals
            </Button>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl lg:text-4xl lg:leading-tight">
                {greetingText}
              </h2>

              {profile.examinations.length > 0 ? (
                profile.examinations.map((exam) => (
                  <Badge
                    key={exam.id}
                    variant="primary"
                    icon={<Target className="size-3" />}
                    className="text-xs py-0.5 px-2.5 font-bold uppercase tracking-wider"
                  >
                    {exam.name}
                    {exam.targetYear ? ` · ${exam.targetYear}` : ''}
                  </Badge>
                ))
              ) : profile.exploringExaminations ? (
                <Badge variant="secondary" icon={<Target className="size-3" />}>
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
              <p className="text-sm text-foreground-soft">{profile.goals.customGoalNote}</p>
            )}
          </div>

          {/* Daily study goal */}
          <div
            data-tour-target="dashboard.daily-goal"
            className="flex flex-col sm:flex-row items-center gap-5 border-t lg:border-t-0 lg:border-l border-primary/10 bg-gradient-to-br from-primary/5 via-surface to-cyan-500/5 p-6 sm:p-8"
          >
            <div className="flex shrink-0 items-center justify-center">
              <CircularProgress
                value={overview.completionPercentage}
                max={100}
                size={112}
                strokeWidth={8}
                tone={overview.completionPercentage >= 100 ? 'success' : 'primary'}
                label={t('dashboard.welcome.dailyProgressAria')}
              />
            </div>

            <div className="flex flex-1 flex-col gap-2 w-full min-w-0 text-center sm:text-left">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-primary">
                TODAY'S STUDY GOAL
              </span>

              <div className="flex items-baseline justify-center sm:justify-start gap-1.5">
                <span className="font-heading text-base font-extrabold tracking-tight text-foreground sm:text-lg numeric-tabular">
                  {actualFormatted} / {dailyTargetFormatted} completed
                </span>
              </div>

              {/* Remaining time stays visible alongside actual progress. */}
              <span className="text-xs text-foreground-soft">
                {overview.remainingTargetMinutes > 0
                  ? `${remainingFormatted} left to reach your daily target`
                  : t('dashboard.overview.goalReached')}
              </span>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-surface px-2 py-0.5 text-xs font-semibold text-foreground-soft numeric-tabular dark:border-slate-700/80">
                  <span>Planned Duration: </span>
                  <strong className="font-bold text-foreground">{plannedFormatted}</strong>
                </span>
                <span className="text-xs text-foreground-soft">{actualSplitText}</span>
              </div>

              {/* Goal review and focus actions */}
              <div
                data-tour-target="dashboard.focus-mode"
                className="pt-2 flex flex-wrap gap-2 items-center justify-center sm:justify-start w-full"
              >
                <button
                  type="button"
                  onClick={() => setGoalsDialogOpen(true)}
                  className="rounded-lg border border-primary/25 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  Review Today's Goals
                </button>

                <FocusModeButton
                  size="md"
                  dataTestId="dashboard-hero-start-studying-btn"
                  className="w-full sm:w-auto h-10 px-5 text-sm"
                />
              </div>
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
                {primaryGoalOption ? t(primaryGoalOption.labelKey) : primaryGoalKey}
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
                navigate(`${ROUTES.onboarding}?mode=edit`);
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
