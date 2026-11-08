import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Info,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-message';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import {
  EDUCATION_OPTIONS,
  LANGUAGE_PREFERENCE_OPTIONS,
  LEARNING_STYLE_OPTIONS,
  PRIMARY_GOAL_OPTIONS,
  STUDY_CHALLENGE_OPTIONS,
  STUDY_PERIOD_OPTIONS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function Step8Review() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const profile = useOnboardingStore((s) => s.profile);
  const status = useOnboardingStore((s) => s.status);
  const error = useOnboardingStore((s) => s.error);
  const setStepIndex = useOnboardingStore((s) => s.setStepIndex);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);

  const [celebrating, setCelebrating] = useState(false);

  const educationOption = EDUCATION_OPTIONS.find((e) => e.type === profile.education.type);
  const languageOption = LANGUAGE_PREFERENCE_OPTIONS.find(
    (l) => l.key === profile.preferredLanguage,
  );
  const goalOption = PRIMARY_GOAL_OPTIONS.find((g) => g.key === profile.goals.primaryGoal);

  const periodLabels = profile.availability.preferredPeriods.map((pKey) => {
    const match = STUDY_PERIOD_OPTIONS.find((opt) => opt.key === pKey);
    return match ? t(match.labelKey) : pKey;
  });

  const dayLabels = profile.availability.availableDays.map((dayNum) => {
    const match = WEEKDAYS.find((d) => d.day === dayNum);
    return match ? t(match.shortKey) : String(dayNum);
  });

  const learningStyleLabels = profile.preferences.learningStyles.map((sKey) => {
    const match = LEARNING_STYLE_OPTIONS.find((l) => l.key === sKey);
    return match ? t(match.labelKey) : sKey;
  });

  const challengeLabels = profile.goals.challenges.map((cKey) => {
    const match = STUDY_CHALLENGE_OPTIONS.find((c) => c.key === cKey);
    return match ? t(match.labelKey) : cKey;
  });

  async function handleConfirmAndComplete() {
    const result = await completeOnboarding();
    if (!result.success) {
      return;
    }
    setCelebrating(true);
    setTimeout(() => {
      navigate(ROUTES.dashboard);
    }, 900);
  }

  if (celebrating || status === 'completed') {
    return (
      <Card variant="achievement" className="animate-celebrate p-6 text-center sm:p-10">
        <CardContent className="flex flex-col items-center gap-4 p-0">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-achievement/20 text-achievement shadow-glow-achievement">
            <CheckCircle2 aria-hidden="true" className="size-9" />
          </span>
          <h1 className="heading-page text-balance">
            {t('onboarding.step8.celebrationTitle')}
          </h1>
          <p className="max-w-lg text-sm text-foreground-soft sm:text-base">
            {t('onboarding.step8.celebrationBody')}
          </p>
          <Button
            type="button"
            size="lg"
            onClick={() => navigate(ROUTES.dashboard)}
          >
            {t('onboarding.step8.goToDashboardNow')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step8.navTitle')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step8.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step8.subheading')}</p>
      </div>

      {/* Key Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-soft">
              {t('onboarding.step8.stat.subjects')}
            </span>
            <span className="font-heading text-2xl font-bold text-foreground numeric-tabular">
              {profile.subjects.length}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-soft">
              {t('onboarding.step8.stat.dailyTarget')}
            </span>
            <span className="font-heading text-2xl font-bold text-primary numeric-tabular">
              {formatDuration(profile.goals.dailyStudyMinutes * 60_000)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-soft">
              {t('onboarding.step8.stat.preferredPeriods')}
            </span>
            <span className="font-heading text-base font-bold text-foreground truncate">
              {periodLabels.length > 0 ? periodLabels.join(', ') : 'Flexible'}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <span className="text-xs text-foreground-soft">
              {t('onboarding.step8.stat.targetExams')}
            </span>
            <span className="font-heading text-2xl font-bold text-foreground numeric-tabular">
              {profile.examinations.length}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* 7 Review Sections */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. Personal Profile */}
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t('onboarding.step8.section.profile')}
              </h2>
              <button
                type="button"
                onClick={() => void setStepIndex(0)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.profile')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              <p>
                <strong className="text-foreground">{profile.fullName || '—'}</strong> (
                {profile.displayName || '—'})
              </p>
              <p>
                {languageOption ? t(languageOption.labelKey) : profile.preferredLanguage} ·{' '}
                {profile.timezone}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 2. Target Examinations */}
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t('onboarding.step8.section.exams')}
              </h2>
              <button
                type="button"
                onClick={() => void setStepIndex(1)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.exams')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              {profile.examinations.length > 0 ? (
                <p className="text-foreground font-medium">
                  {profile.examinations
                    .map((ex) =>
                      ex.targetYear ? `${ex.name} (${ex.targetYear})` : ex.name,
                    )
                    .join(' · ')}
                </p>
              ) : profile.exploringExaminations ? (
                <p>{t('onboarding.step8.exploringBadge')}</p>
              ) : (
                <p>{t('onboarding.step8.noExamsSelected')}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 3. Education Details */}
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t('onboarding.step8.section.education')}
              </h2>
              <button
                type="button"
                onClick={() => void setStepIndex(2)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.education')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              <p className="font-semibold text-foreground">
                {educationOption ? t(educationOption.titleKey) : profile.education.type}
              </p>
              {profile.education.institutionName && (
                <p>
                  {profile.education.institutionName}
                  {profile.education.course ? ` · ${profile.education.course}` : ''}
                  {profile.education.branch ? ` · ${profile.education.branch}` : ''}
                  {profile.education.semester ? ` · ${profile.education.semester}` : ''}
                </p>
              )}
              {profile.education.type === 'school' && profile.education.board && (
                <p>
                  {profile.education.board === 'Custom'
                    ? profile.education.customBoard
                    : profile.education.board}
                  {profile.education.className ? ` · ${profile.education.className}` : ''}
                  {profile.education.stream ? ` · ${profile.education.stream}` : ''}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 4. Selected Subjects */}
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t('onboarding.step8.section.subjects')}
              </h2>
              <button
                type="button"
                onClick={() => void setStepIndex(3)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.subjects')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              {profile.subjects.length === 0 ? (
                <p className="text-danger">{t('onboarding.validation.atLeastOneSubject')}</p>
              ) : (
                <p className="font-medium text-foreground">
                  {profile.subjects.map((s) => s.name).join(' · ')}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 5. Daily Availability */}
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t('onboarding.step8.section.availability')}
              </h2>
              <button
                type="button"
                onClick={() => void setStepIndex(4)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.availability')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              <p className="font-medium text-foreground numeric-tabular">
                {formatDuration(profile.availability.dailyAvailableMinutes * 60_000)} / day ·{' '}
                {dayLabels.join(', ')}
              </p>
              <p>
                {profile.availability.wakeUpTime && profile.availability.sleepTime
                  ? `${profile.availability.wakeUpTime} – ${profile.availability.sleepTime}`
                  : 'Flexible routine'}
                {profile.availability.fixedCommitments.length > 0
                  ? ` · ${profile.availability.fixedCommitments.length} commitments`
                  : ''}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 6. Study Preferences */}
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t('onboarding.step8.section.preferences')}
              </h2>
              <button
                type="button"
                onClick={() => void setStepIndex(5)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.preferences')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              <p className="font-medium text-foreground numeric-tabular">
                {profile.preferences.sessionDurationMinutes}m focus /{' '}
                {profile.preferences.breakDurationMinutes}m break
              </p>
              {learningStyleLabels.length > 0 && <p>{learningStyleLabels.join(' · ')}</p>}
            </div>
          </CardContent>
        </Card>

        {/* 7. Study Goals */}
        <Card className="md:col-span-2">
          <CardContent className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t('onboarding.step8.section.goals')}
              </h2>
              <button
                type="button"
                onClick={() => void setStepIndex(6)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.goals')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              <p className="font-semibold text-foreground">
                {goalOption ? t(goalOption.labelKey) : profile.goals.primaryGoal}
                {profile.goals.customGoalNote ? ` — ${profile.goals.customGoalNote}` : ''}
              </p>
              <p className="numeric-tabular">
                Daily: {profile.goals.dailyStudyMinutes} min · Weekly:{' '}
                {profile.goals.weeklyStudyMinutes} min
              </p>
              {challengeLabels.length > 0 && <p>{challengeLabels.join(' · ')}</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Prototype Honest Notice */}
      <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4 text-xs text-foreground-soft">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>{t('onboarding.step8.prototypeNotice')}</p>
      </div>

      {error && <FormMessage>{t(error as never)}</FormMessage>}

      {/* Final Confirmation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          leadingIcon={<ArrowLeft className="size-4" />}
          onClick={() => void goBackStep()}
        >
          {t('onboarding.nav.back')}
        </Button>

        <Button
          type="button"
          size="lg"
          loading={status === 'saving'}
          leadingIcon={<Sparkles className="size-4" />}
          onClick={() => void handleConfirmAndComplete()}
        >
          {t('onboarding.step8.createButton')}
        </Button>
      </div>
    </div>
  );
}
