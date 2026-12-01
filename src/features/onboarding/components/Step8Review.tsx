import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  GraduationCap,
  Mail,
  Play,
  Target,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import {
  EDUCATION_STAGE_OPTIONS,
  getDefaultGoalNoteForExam,
  SUBJECT_COLORS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { resolveStudentDisplayName } from '@/services/profile/profileCompletion';
import { useAuthStore } from '@/store/useAuthStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function Step8Review() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const profile = useOnboardingStore((s) => s.profile);
  const status = useOnboardingStore((s) => s.status);
  const error = useOnboardingStore((s) => s.error);
  const setStepIndex = useOnboardingStore((s) => s.setStepIndex);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);

  const authUser = useAuthStore((s) => s.user);
  const personalizationName = useGamificationStore((s) => s.profile.displayName);

  const [celebrating, setCelebrating] = useState(false);
  const [editingIdentity, setEditingIdentity] = useState(false);

  const resolvedName = resolveStudentDisplayName({
    onboardingDisplayName: profile.displayName,
    onboardingFullName: profile.fullName,
    personalizationDisplayName: personalizationName,
    authFullName: authUser?.fullName,
    authEmail: authUser?.email,
    fallback: 'Student',
  });

  const resolvedEmail =
    authUser?.email && authUser.email !== 'demo@zustudy.app'
      ? authUser.email
      : 'Saved on this device';

  const stageOption =
    EDUCATION_STAGE_OPTIONS.find(
      (s) => s.stage === profile.education.educationStage,
    ) ??
    EDUCATION_STAGE_OPTIONS.find((s) => s.mappedType === profile.education.type) ??
    EDUCATION_STAGE_OPTIONS[2];

  const dayLabels = profile.availability.availableDays.map((dayNum) => {
    const match = WEEKDAYS.find((d) => d.day === dayNum);
    return match ? t(match.shortKey) : String(dayNum);
  });

  const mainGoalText =
    profile.goals.customGoalNote?.trim() ||
    (profile.examinations[0]
      ? getDefaultGoalNoteForExam(profile.examinations[0].name)
      : 'Build consistent daily study habits');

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
          <h1 className="font-heading text-xl font-extrabold tracking-tight text-balance sm:text-2xl">
            {t('onboarding.step8.celebrationTitle')}
          </h1>
          <p className="max-w-lg text-sm text-foreground-soft sm:text-base">
            {t('onboarding.step8.celebrationBody')}
          </p>
          <Button
            type="button"
            size="default"
            onClick={() => navigate(ROUTES.dashboard)}
          >
            {t('onboarding.step8.goToDashboardNow')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="onboarding-step-review">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <span>Step 4 · {t('onboarding.step8.navTitle')}</span>
        </div>
        <h1 className="font-heading text-xl font-extrabold tracking-tight text-balance sm:text-2xl">{t('onboarding.step8.heading')}</h1>
        <p className="text-sm text-foreground-soft">
          {t('onboarding.step8.subheading')}
        </p>
      </div>

      {/* Key Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col gap-1 p-3">
            <span className="text-xs text-foreground-soft">
              {t('onboarding.step8.stat.targetExams')}
            </span>
            <span className="font-heading text-lg font-bold text-foreground truncate">
              {profile.examinations[0]?.name ||
                (profile.exploringExaminations ? 'Exploring' : 'General Study')}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-1 p-3">
            <span className="text-xs text-foreground-soft">
              {t('onboarding.step8.stat.subjects')}
            </span>
            <span className="font-heading text-2xl font-bold text-foreground numeric-tabular">
              {profile.subjects.length}
            </span>
          </CardContent>
        </Card>

        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="flex flex-col gap-1 p-3">
            <span className="text-xs text-foreground-soft">
              {t('onboarding.step8.stat.dailyTarget')}
            </span>
            <span className="font-heading text-2xl font-bold text-primary numeric-tabular">
              {formatDuration(
                (profile.goals.dailyStudyMinutes ||
                  profile.availability.dailyAvailableMinutes) * 60_000,
              )}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {/* 1. Signup Account Identity (Name & Email) */}
        <Card data-testid="review-card-identity">
          <CardContent className="flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <User aria-hidden="true" className="size-4 text-primary" />
                <h2 className="font-heading text-sm font-bold text-foreground">
                  {t('onboarding.step8.section.profile')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingIdentity((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>

            {editingIdentity ? (
              <div className="flex flex-col gap-2">
                <Input
                  aria-label={t('onboarding.step1.fullNameLabel')}
                  value={profile.fullName}
                  onChange={(e) =>
                    void updateProfileDraft({
                      fullName: e.target.value,
                      displayName: e.target.value.trim().split(/\s+/)[0] || e.target.value,
                    })
                  }
                  placeholder={t('onboarding.step1.fullNamePlaceholder')}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 text-xs text-foreground-soft">
                <p className="text-sm font-bold text-foreground">
                  {profile.fullName || resolvedName}
                </p>
                <p className="inline-flex items-center gap-1.5">
                  <Mail aria-hidden="true" className="size-3.5 text-foreground-subtle" />
                  <span>{resolvedEmail}</span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. Education (Step 1) */}
        <Card data-testid="review-card-education">
          <CardContent className="flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap aria-hidden="true" className="size-4 text-primary" />
                <h2 className="font-heading text-sm font-bold text-foreground">
                  {t('onboarding.step8.section.education')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void setStepIndex(0)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.education')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              <p className="text-sm font-bold text-foreground">
                {t(stageOption.titleKey)}
              </p>
              {profile.education.type === 'school' && profile.education.className && (
                <p>{profile.education.className}</p>
              )}
              {profile.education.type === 'college' && profile.education.course && (
                <p>{profile.education.course}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 3. Target Examination & Main Academic Goal (Step 2) */}
        <Card data-testid="review-card-exam-goal">
          <CardContent className="flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target aria-hidden="true" className="size-4 text-primary" />
                <h2 className="font-heading text-sm font-bold text-foreground">
                  {t('onboarding.step8.section.exams')}
                </h2>
              </div>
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
            <div className="flex flex-col gap-1.5 text-xs text-foreground-soft">
              {profile.examinations.length > 0 ? (
                <p className="text-sm font-bold text-foreground">
                  {profile.examinations
                    .map((ex) =>
                      ex.targetYear ? `${ex.name} (${ex.targetYear})` : ex.name,
                    )
                    .join(' · ')}
                </p>
              ) : profile.exploringExaminations ? (
                <p className="font-semibold text-foreground">
                  {t('onboarding.step8.exploringBadge')}
                </p>
              ) : (
                <p>{t('onboarding.step8.noExamsSelected')}</p>
              )}
              <p>
                <span className="font-semibold text-foreground-soft">
                  {t('onboarding.step8.section.goals')}:
                </span>{' '}
                <span className="font-semibold text-primary">{mainGoalText}</span>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 4. Daily Study Target (Step 3) */}
        <Card data-testid="review-card-daily-hours">
          <CardContent className="flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock aria-hidden="true" className="size-4 text-primary" />
                <h2 className="font-heading text-sm font-bold text-foreground">
                  {t('onboarding.step8.section.availability')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void setStepIndex(2)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.availability')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs text-foreground-soft">
              <p className="text-sm font-bold text-foreground numeric-tabular">
                {formatDuration(
                  (profile.goals.dailyStudyMinutes ||
                    profile.availability.dailyAvailableMinutes) * 60_000,
                )}{' '}
                / day
              </p>
              <p>{dayLabels.join(', ')}</p>
            </div>
          </CardContent>
        </Card>

        {/* 5. Selected / Suggested Subjects (Full Width) */}
        <Card className="md:col-span-2" data-testid="review-card-subjects">
          <CardContent className="flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen aria-hidden="true" className="size-4 text-primary" />
                <h2 className="font-heading text-sm font-bold text-foreground">
                  {t('onboarding.step8.section.subjects')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void setStepIndex(1)}
                aria-label={`${t('onboarding.step8.editSection')} ${t('onboarding.step8.section.subjects')}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Edit3 aria-hidden="true" className="size-3.5" />
                {t('onboarding.step8.editSection')}
              </button>
            </div>

            {profile.subjects.length === 0 ? (
              <p className="text-xs text-foreground-soft">
                Foundational competitive subjects will be added automatically when you start.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profile.subjects.map((sub) => {
                  const colorMeta =
                    SUBJECT_COLORS.find((c) => c.key === sub.colorKey) ??
                    SUBJECT_COLORS[0];
                  return (
                    <span
                      key={sub.id}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold',
                        colorMeta.badgeClass,
                      )}
                    >
                      {sub.name}
                    </span>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {error && <FormMessage>{t(error as never)}</FormMessage>}

      {/* Final Confirmation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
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
          size="default"
          loading={status === 'saving'}
          leadingIcon={<Play className="size-4 fill-current" />}
          onClick={() => void handleConfirmAndComplete()}
        >
          {t('onboarding.step8.createButton')}
        </Button>
      </div>
    </div>
  );
}
