import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Clock,
  Edit3,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CircularProgress } from '@/components/ui/circular-progress';
import { ProgressBar } from '@/components/ui/progress';
import { AVATAR_OPTIONS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDate, formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { getInitials } from '@/lib/utils/initials';
import {
  calculateOnboardingCompletionPercent,
  useOnboardingStore,
} from '@/store/useOnboardingStore';
import type { DailyStudyOverview, StudentOnboardingProfile } from '@/types/domain';

interface DashboardWelcomeBannerProps {
  profile: StudentOnboardingProfile;
  overview: DailyStudyOverview;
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
}: DashboardWelcomeBannerProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const completedSteps = useOnboardingStore((s) => s.completedSteps);

  const displayName =
    profile.displayName.trim() ||
    profile.fullName.trim() ||
    t('shell.profile.demoName');

  const currentHour = new Date().getHours();
  const greetingText = t(getGreetingTranslationKey(currentHour)).replace(
    '{name}',
    displayName,
  );

  const formattedDate = formatDate(new Date(), 'EEEE, d MMM yyyy');
  const avatarOption =
    AVATAR_OPTIONS.find((opt) => opt.key === profile.avatarKey) ?? AVATAR_OPTIONS[0];
  const onboardingPercent = calculateOnboardingCompletionPercent(profile, completedSteps);

  const dailyTargetFormatted = formatDuration(overview.dailyTargetMinutes * 60_000);
  const actualFormatted = formatDuration(overview.actualStudyMinutes * 60_000);
  const sessionRhythmText = t('dashboard.welcome.sessionRhythmValue')
    .replace('{focus}', String(profile.preferences.sessionDurationMinutes))
    .replace('{break}', String(profile.preferences.breakDurationMinutes));

  return (
    <div className="flex flex-col gap-4">
      {/* Incomplete Onboarding Banner */}
      {!profile.onboardingCompleted && (
        <Card variant="highlighted" className="border-primary/40 bg-primary/10">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
                  <Sparkles aria-hidden="true" className="size-4" />
                </span>
                <h2 className="font-heading text-base font-bold text-foreground">
                  {t('dashboard.welcome.incompleteTitle')}
                </h2>
              </div>
              <p className="text-sm text-foreground-soft">
                {t('dashboard.welcome.incompleteBody')}
              </p>
              <div className="max-w-md pt-1">
                <ProgressBar
                  label={t('dashboard.welcome.incompleteProgress').replace(
                    '{percent}',
                    String(onboardingPercent),
                  )}
                  value={onboardingPercent}
                  max={100}
                  size="sm"
                  tone="primary"
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                onClick={() => navigate(ROUTES.onboarding)}
                trailingIcon={<ArrowRight className="size-4" />}
              >
                {completedSteps.length > 0
                  ? t('dashboard.welcome.resumeCta')
                  : t('dashboard.welcome.completeNowCta')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Personalized Student Hero */}
      <Card className="relative overflow-hidden border-border-strong bg-surface-elevated">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-primary/10 blur-3xl"
        />
        <CardContent className="relative z-10 flex flex-col justify-between gap-6 p-5 sm:p-6 lg:flex-row lg:items-center">
          {/* Left: Avatar, Greeting, Date, Exams & Study Rhythm */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div
              className={cn(
                'flex size-14 shrink-0 items-center justify-center rounded-2xl border font-heading text-lg font-bold shadow-card',
                avatarOption.accentClass,
              )}
              aria-hidden="true"
            >
              {profile.avatarKey === 'initials' ? (
                <span>{getInitials(displayName)}</span>
              ) : (
                <OnboardingIcon iconKey={profile.avatarKey} className="size-7" />
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-foreground-soft">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar aria-hidden="true" className="size-3.5 text-primary" />
                  {formattedDate}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <h2 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {greetingText}
                </h2>
                <p className="text-sm text-foreground-soft">
                  {t('dashboard.greeting.subtitle')}
                </p>
              </div>

              {/* Exam Goals & Study Target Badges */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {profile.examinations.length > 0 ? (
                  profile.examinations.map((exam) => (
                    <Badge key={exam.id} variant="primary" icon={<Target className="size-3" />}>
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

                <Badge variant="default" icon={<Clock className="size-3 text-primary" />}>
                  {t('dashboard.welcome.dailyTargetLabel')}: {dailyTargetFormatted}
                </Badge>

                <Badge variant="default" icon={<Timer className="size-3 text-secondary" />}>
                  {sessionRhythmText}
                </Badge>
              </div>
            </div>
          </div>

          {/* Right: Daily Progress Ring & Profile Edit Button */}
          <div className="flex flex-wrap items-center justify-between gap-5 border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="flex items-center gap-4">
              <CircularProgress
                value={overview.completionPercentage}
                max={100}
                size={84}
                strokeWidth={7}
                tone={overview.completionPercentage >= 100 ? 'success' : 'primary'}
                label={t('dashboard.welcome.dailyProgressAria')}
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-foreground-soft">
                  {t('dashboard.overview.targetCompletion')}
                </span>
                <span className="font-heading text-lg font-bold text-foreground numeric-tabular">
                  {actualFormatted} / {dailyTargetFormatted}
                </span>
                <span className="text-xs text-foreground-subtle">
                  {overview.remainingTargetMinutes > 0
                    ? t('dashboard.overview.remainingHint').replace(
                        '{goal}',
                        dailyTargetFormatted,
                      )
                    : t('dashboard.overview.goalReached')}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              leadingIcon={<Edit3 className="size-4" />}
              onClick={() => navigate(`${ROUTES.onboarding}?mode=edit`)}
            >
              {t('dashboard.welcome.editProfile')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
