import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Edit3, Target } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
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

function GamingGeometricPattern() {
  const shouldReduceMotion = useReducedMotion();

  const animLine = shouldReduceMotion
    ? {}
    : {
        animate: {
          strokeDashoffset: [0, -30, 0],
          opacity: [0.6, 1, 0.6],
        },
        transition: {
          duration: 4,
          repeat: Infinity,
          ease: 'easeInOut' as const,
        },
      };

  const animGlow = shouldReduceMotion
    ? {}
    : {
        animate: {
          opacity: [0.35, 0.75, 0.35],
          scale: [0.98, 1.05, 0.98],
        },
        transition: {
          duration: 3.5,
          repeat: Infinity,
          ease: 'easeInOut' as const,
        },
      };

  return (
    <div className="relative flex h-full w-full select-none items-center justify-center overflow-hidden p-3 sm:p-4">
      {/* Background Ambient Glow */}
      <motion.div
        {...animGlow}
        className="absolute inset-0 rounded-xl bg-gradient-to-tr from-cyan-500/20 via-indigo-500/20 to-fuchsia-500/20 blur-lg dark:from-cyan-400/30 dark:via-indigo-500/35 dark:to-violet-500/30"
      />

      <svg
        viewBox="0 0 160 160"
        fill="none"
        className="relative z-10 size-full max-w-[136px]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cyberCyan" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id="cyberViolet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
          <linearGradient id="cyberGrid" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {/* Outer Angular Diamond HUD Frame */}
        <polygon
          points="80,12 148,80 80,148 12,80"
          stroke="url(#cyberViolet)"
          strokeWidth="1.8"
          strokeDasharray="8 4"
          fill="none"
          opacity="0.75"
        />

        {/* Inner Interlocking Frame */}
        <polygon
          points="80,26 134,80 80,134 26,80"
          stroke="url(#cyberCyan)"
          strokeWidth="2.2"
          fill="none"
        />

        {/* Corner Cyber Triangles */}
        <polygon points="12,12 36,12 12,36" fill="#06B6D4" opacity="0.6" />
        <polygon points="148,12 148,36 124,12" fill="#8B5CF6" opacity="0.6" />
        <polygon points="148,148 124,148 148,124" fill="#EC4899" opacity="0.6" />
        <polygon points="12,148 12,124 36,148" fill="#3B82F6" opacity="0.6" />

        {/* Center Geometric Core Grid */}
        <rect
          x="58"
          y="58"
          width="44"
          height="44"
          rx="6"
          transform="rotate(45 80 80)"
          fill="url(#cyberCyan)"
          fillOpacity="0.15"
          stroke="url(#cyberCyan)"
          strokeWidth="2"
        />

        {/* Diagonal Stripe Lines */}
        <line x1="30" y1="50" x2="50" y2="30" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="110" y1="130" x2="130" y2="110" stroke="#8B5CF6" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="110" y1="30" x2="130" y2="50" stroke="#EC4899" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="30" y1="110" x2="50" y2="130" stroke="#06B6D4" strokeWidth="2.5" strokeLinecap="round" />

        {/* Animated HUD Scan Path */}
        <motion.path
          {...animLine}
          d="M 40 80 H 120 M 80 40 V 120"
          stroke="url(#cyberGrid)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Pixel Node Dots */}
        <circle cx="80" cy="80" r="5" fill="#38BDF8" />
        <circle cx="80" cy="40" r="3" fill="#A855F7" />
        <circle cx="80" cy="120" r="3" fill="#06B6D4" />
        <circle cx="40" cy="80" r="3" fill="#EC4899" />
        <circle cx="120" cy="80" r="3" fill="#3B82F6" />
      </svg>
    </div>
  );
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
        className="relative overflow-hidden rounded-[30px] border border-border bg-surface shadow-md"
      >
        <div
          data-testid="dashboard-daily-hero-card"
          className="hidden"
          aria-hidden="true"
        />

        <div className="flex w-full flex-col md:min-h-56 md:flex-row md:items-stretch">
          <div data-testid="dashboard-welcome-artwork" aria-hidden="true" className="hidden shrink-0 items-center justify-center border-r border-border/60 bg-gradient-to-br from-cyan-500/10 to-violet-500/10 p-5 md:flex md:w-[16%]">
            <GamingGeometricPattern />
          </div>
          {/* LEFT ZONE - Welcome & Daily Study Context */}
          <div
            data-tour-target="dashboard.welcome"
            className="flex min-w-0 flex-1 flex-col justify-center gap-3 p-5 sm:p-6 lg:p-[30px]"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-foreground-soft">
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

              </div>

              <div className="flex flex-col items-start gap-2.5 pt-0.5">
                <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl xl:text-[38px] xl:leading-tight">
                  {greetingText}
                </h2>

                {profile.examinations.length > 0 ? (
                  profile.examinations.map((exam) => (
                    <Badge
                      key={exam.id}
                      variant="primary"
                      icon={<Target className="size-3" />}
                      className="px-2.5 py-0.5 text-sm font-bold tracking-wider uppercase"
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

              <p className="text-base font-medium text-foreground-soft">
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
            className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-2 border-t border-border/60 bg-surface-subtle/50 p-5 sm:p-6 md:w-[40%] md:border-t-0 md:border-l lg:p-[30px]"
          >
            <button type="button" onClick={() => setGoalsDialogOpen(true)} aria-label="Review Today's Goals" className="sm:row-span-2 flex shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <CircularProgress
                value={overview.completionPercentage}
                max={100}
                size={100}
                className="[&_.metric]:text-2xl"
                strokeWidth={8}
                tone={
                  overview.completionPercentage >= 100 ? 'success' : 'primary'
                }
                label={t('dashboard.welcome.dailyProgressAria')}
              />
            </button>

            <div className="flex min-w-0 flex-col gap-1 text-left sm:gap-1.5">
              <span className="text-xs font-extrabold tracking-widest text-primary uppercase sm:text-sm">
                TODAY'S STUDY GOAL
              </span>

              <div className="flex items-baseline justify-start gap-1.5">
                <span className="font-heading text-base font-extrabold leading-snug tracking-tight text-foreground numeric-tabular xl:text-2xl">
                  {actualFormatted} / {dailyTargetFormatted} completed
                </span>
              </div>

              <span className="sr-only">
                {overview.remainingTargetMinutes > 0
                  ? `${remainingFormatted} left to reach your daily target`
                  : t('dashboard.overview.goalReached')}
              </span>

              <div className="flex flex-wrap items-center justify-start gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-surface px-2 py-0.5 text-sm font-semibold text-foreground-soft numeric-tabular">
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
              className="col-span-2 flex w-full items-center justify-start pt-1 sm:col-span-1 sm:col-start-2"
            >
              <FocusModeButton
                size="md"
                dataTestId="dashboard-hero-start-studying-btn"
                className="h-[50px] w-full max-w-[222px] px-5 text-base"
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
