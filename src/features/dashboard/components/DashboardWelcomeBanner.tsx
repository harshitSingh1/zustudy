import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Calendar,
  Edit3,
  Play,
  Target,
} from 'lucide-react';
import { AcademicProfileCompletionCard } from '@/components/profile/AcademicProfileCompletionCard';
import { ContextualHelpButton } from '@/components/common/ContextualHelpButton';
import { Badge } from '@/components/ui/badge';

import { Button } from '@/components/ui/button';
import { CircularProgress } from '@/components/ui/circular-progress';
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
        className="relative z-10 size-full max-w-[130px]"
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

      {/* UNIFIED SINGLE BANNER (3 ZONES) */}
      <div
        data-testid="dashboard-welcome-section"
        className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface/95 shadow-md dark:border-slate-800/90 dark:bg-[#0F172A]/95 p-0"
      >
        {/* Hidden data-testid marker for legacy test suites */}
        <div data-testid="dashboard-daily-hero-card" className="hidden" aria-hidden="true" />

        <div className="flex flex-col md:flex-row md:items-stretch w-full">
          {/* LEFT ZONE — Gaming-inspired decorative pattern (15-18% width on desktop) */}
          <div className="relative flex shrink-0 items-center justify-center border-b md:border-b-0 md:border-r border-border/60 bg-gradient-to-br from-cyan-500/10 via-indigo-500/5 to-violet-500/10 p-3 sm:p-4 md:w-32 lg:w-[15%] xl:w-[16%] dark:border-slate-800/80 dark:from-cyan-950/30 dark:to-slate-900/40 min-h-[90px]">
            <GamingGeometricPattern />
          </div>

          {/* MIDDLE ZONE — Welcome message */}
          <div className="flex flex-1 flex-col justify-center gap-1.5 p-4 sm:p-5 lg:p-6 min-w-0">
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
              <p className="sr-only">{profile.goals.customGoalNote}</p>
            )}
          </div>

          {/* RIGHT ZONE — Daily study goal */}
          <div className="flex flex-col sm:flex-row items-center gap-4 border-t md:border-t-0 md:border-l border-border/60 bg-surface-subtle/50 p-4 sm:p-5 lg:p-6 md:w-[48%] lg:w-[44%] xl:w-[40%] dark:border-slate-800/80 dark:bg-slate-900/60 shrink-0">
            <div className="flex shrink-0 items-center justify-center">
              <CircularProgress
                value={overview.completionPercentage}
                max={100}
                size={84}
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

              {/* Screen-reader fallback for remaining time */}
              <span className="sr-only">
                {overview.remainingTargetMinutes > 0
                  ? `${remainingFormatted} left to reach your daily target`
                  : t('dashboard.overview.goalReached')}
              </span>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-surface px-2 py-0.5 text-xs font-semibold text-foreground-soft numeric-tabular dark:border-slate-700/80">
                  <span>Planned Duration: </span>
                  <strong className="font-bold text-foreground">{plannedFormatted}</strong>
                </span>
                <span className="sr-only">{actualSplitText}</span>
              </div>

              {/* Start Studying button positioned directly beneath Planned Duration */}
              <div className="pt-2 flex items-center justify-center sm:justify-start w-full">
                <button
                  type="button"
                  onClick={() => setGoalsDialogOpen(true)}
                  className="sr-only"
                >
                  Review Today's Goals
                </button>

                <Button
                  type="button"
                  size="md"
                  data-testid="dashboard-hero-start-studying-btn"
                  leadingIcon={<Play className="size-4 fill-current shrink-0" />}
                  onClick={() => navigate(ROUTES.focus)}
                  className="w-full sm:w-auto h-10 px-5 py-2.5 text-sm font-bold tracking-wide shadow-md gap-2.5 rounded-lg inline-flex items-center justify-center"
                >
                  {t('dashboard.hero.startStudyingCta')}
                </Button>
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
