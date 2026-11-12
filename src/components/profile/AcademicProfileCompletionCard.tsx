import { useEffect, useId, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  GraduationCap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { useTranslation } from '@/hooks/useTranslation';
import type { TranslationKey } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import {
  calculateAcademicProfileCompletion,
  hasCelebratedProfileCompletion,
  markProfileCompletionCelebrated,
} from '@/services/profile/profileCompletion';
import type { OnboardingStepId, StudentOnboardingProfile } from '@/types/onboarding';

export interface AcademicProfileCompletionCardProps {
  profile: StudentOnboardingProfile;
  completedSteps?: readonly OnboardingStepId[];
  userId?: string;
  hideWhenComplete?: boolean;
  className?: string;
}

export function AcademicProfileCompletionCard({
  profile,
  completedSteps = [],
  userId,
  hideWhenComplete = false,
  className,
}: AcademicProfileCompletionCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const ringGradientId = useId();
  const illustrationGradId = useId();

  const summary = calculateAcademicProfileCompletion(profile, completedSteps);
  const effectiveUserId = userId || profile.userId || 'demo-student';
  const [showFirstTimeCelebration, setShowFirstTimeCelebration] = useState(false);

  useEffect(() => {
    if (summary.isComplete) {
      if (!hasCelebratedProfileCompletion(effectiveUserId)) {
        markProfileCompletionCelebrated(effectiveUserId);
        setShowFirstTimeCelebration(true);
      }
    }
  }, [effectiveUserId, summary.isComplete]);

  if (summary.isComplete && hideWhenComplete && !showFirstTimeCelebration) {
    return null;
  }

  const circleSize = 96;
  const strokeWidth = 7;
  const radius = (circleSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (summary.percent / 100) * circumference;

  const motivationalMessage = t(
    summary.motivationalMessageKey as TranslationKey,
  );
  const nextStepLabel = summary.nextIncompleteLabelKey
    ? t(summary.nextIncompleteLabelKey as TranslationKey)
    : null;

  function handleContinueSetup() {
    if (summary.isComplete) {
      navigate(`${ROUTES.onboarding}?mode=edit`);
      return;
    }
    if (summary.nextIncompleteStepId) {
      navigate(`${ROUTES.onboarding}?step=${summary.nextIncompleteStepId}`);
      return;
    }
    navigate(ROUTES.onboarding);
  }

  return (
    <section
      aria-label={t('dashboard.welcome.incompleteTitle')}
      data-testid="academic-profile-completion-card"
      data-completion-percent={summary.percent}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-surface-elevated to-secondary/10 p-5 shadow-card sm:p-6',
        className,
      )}
    >
      {/* Subtle ambient highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-20 size-56 rounded-full bg-secondary/10 blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          {/* Left: Academic Vector Illustration + Title + Supporting Copy + Motivational Band */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {/* Custom Academic Vector Illustration */}
            <div
              aria-hidden="true"
              data-testid="academic-profile-illustration"
              className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-surface/90 p-2.5 shadow-sm sm:size-20"
            >
              <svg
                viewBox="0 0 80 80"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-full w-full"
              >
                <defs>
                  <linearGradient
                    id={illustrationGradId}
                    x1="8"
                    y1="8"
                    x2="72"
                    y2="72"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#0EA5E9" />
                    <stop offset="55%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                {/* Study notebook card */}
                <rect
                  x="14"
                  y="18"
                  width="38"
                  height="48"
                  rx="7"
                  fill={`url(#${illustrationGradId})`}
                  fillOpacity="0.16"
                  stroke={`url(#${illustrationGradId})`}
                  strokeWidth="2.2"
                />
                {/* Checklist lines */}
                <path
                  d="M23 31H42M23 40H38M23 49H34"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="text-primary"
                />
                {/* Graduation cap / academic emblem */}
                <path
                  d="M46 18L66 26L46 34L26 26L46 18Z"
                  fill={`url(#${illustrationGradId})`}
                />
                <path
                  d="M62 28V38"
                  stroke="#8B5CF6"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                {/* Achievement target badge */}
                <circle
                  cx="54"
                  cy="52"
                  r="13"
                  fill="currentColor"
                  className="text-surface-elevated"
                  stroke={`url(#${illustrationGradId})`}
                  strokeWidth="2.5"
                />
                <path
                  d="M49 52.5L52.5 56L59.5 48.5"
                  stroke="#10B981"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary" className="gap-1.5">
                  <GraduationCap aria-hidden="true" className="size-3.5" />
                  <span>
                    {summary.isComplete
                      ? t('dashboard.profileCompletion.celebrationBadge')
                      : t('dashboard.welcome.incompleteProgress', {
                          percent: summary.percent,
                        })}
                  </span>
                </Badge>
                {showFirstTimeCelebration && (
                  <Badge
                    variant="success"
                    data-testid="profile-completion-celebration-badge"
                    className="gap-1"
                  >
                    <Award aria-hidden="true" className="size-3.5" />
                    <span>{t('dashboard.profileCompletion.celebrationBadge')}</span>
                  </Badge>
                )}
              </div>

              <h3 className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl">
                {summary.isComplete
                  ? t('dashboard.profileCompletion.completedTitle')
                  : t('dashboard.welcome.incompleteTitle')}
              </h3>

              <p className="max-w-2xl text-xs leading-relaxed text-foreground-soft sm:text-sm">
                {t('dashboard.welcome.incompleteBody')}
              </p>

              {/* Context-aware motivational message */}
              <p
                data-testid="profile-completion-motivational-message"
                className="flex items-center gap-2 text-xs font-medium text-primary sm:text-sm"
              >
                {summary.isComplete ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="size-4 shrink-0 text-success"
                  />
                ) : (
                  <Compass
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                )}
                <span>{motivationalMessage}</span>
              </p>
            </div>
          </div>

          {/* Right: Circular Progress Ring + Next Step & Action Button */}
          <div className="flex flex-row items-center justify-between gap-4 border-t border-border/60 pt-4 sm:justify-end lg:border-t-0 lg:pt-0">
            {/* Circular Progress Indicator */}
            <div
              role="img"
              aria-label={t('shell.profile.completionAria', {
                percent: summary.percent,
              })}
              data-testid="profile-completion-card-ring"
              className="relative inline-flex shrink-0 items-center justify-center"
              style={{ width: circleSize, height: circleSize }}
            >
              <svg
                width={circleSize}
                height={circleSize}
                viewBox={`0 0 ${circleSize} ${circleSize}`}
                aria-hidden="true"
                className="-rotate-90"
              >
                <defs>
                  <linearGradient
                    id={ringGradientId}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#0EA5E9" />
                    <stop offset="55%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                <circle
                  cx={circleSize / 2}
                  cy={circleSize / 2}
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={strokeWidth}
                  className="text-border/80 dark:text-border"
                />
                <circle
                  cx={circleSize / 2}
                  cy={circleSize / 2}
                  r={radius}
                  fill="none"
                  stroke={`url(#${ringGradientId})`}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  data-testid="profile-completion-card-percent"
                  className="font-heading text-xl font-extrabold numeric-tabular text-foreground"
                >
                  {summary.percent}%
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              {nextStepLabel && !summary.isComplete && (
                <div
                  data-testid="profile-completion-next-step"
                  className="text-right text-xs text-foreground-soft"
                >
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                    {t('dashboard.profileCompletion.nextLabel')}
                  </span>
                  <span className="font-medium text-foreground">
                    {nextStepLabel}
                  </span>
                </div>
              )}

              <Button
                type="button"
                size="sm"
                trailingIcon={<ArrowRight className="size-4" />}
                onClick={handleContinueSetup}
                data-testid="profile-completion-cta-button"
              >
                {summary.isComplete
                  ? t('dashboard.welcome.editProfile')
                  : summary.percent > 0
                    ? t('dashboard.profileCompletion.continueSetupCta')
                    : t('dashboard.profileCompletion.completeProfileCta')}
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom: Clean Horizontal Progress Bar (No duplicate percentage text) */}
        <ProgressBar
          label={t('dashboard.profileCompletion.statusLabel')}
          value={summary.percent}
          max={100}
          size="md"
          tone={summary.isComplete ? 'success' : 'primary'}
          showValue
        />
      </div>
    </section>
  );
}
