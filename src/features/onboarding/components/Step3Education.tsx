import { ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  COLLEGE_YEAR_PRESETS,
  EDUCATION_STAGE_OPTIONS,
  SCHOOL_CLASSES,
  type EducationStageOption,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { EducationStageKey, StudentEducationDetails } from '@/types/onboarding';

function resolveSelectedStage(education: StudentEducationDetails): EducationStageKey {
  if (education.educationStage) {
    return education.educationStage;
  }
  if (education.type === 'school') {
    return 'school';
  }
  if (education.type === 'college') {
    return 'college';
  }
  if (education.type === 'independent') {
    return 'other';
  }
  if (education.course === 'Working Professional') {
    return 'working_professional';
  }
  return 'graduate';
}

export function Step3Education() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);

  const education = profile.education;
  const activeStage = resolveSelectedStage(education);

  async function updateEducation(patch: Partial<StudentEducationDetails>) {
    await updateProfileDraft({
      education: {
        ...education,
        ...patch,
      },
    });
  }

  async function handleSelectStage(option: EducationStageOption) {
    if (option.stage === 'school') {
      await updateEducation({
        type: 'school',
        educationStage: 'school',
        board: education.board || 'CBSE',
        className: education.className || 'Class 12',
      });
      return;
    }

    if (option.stage === 'college') {
      await updateEducation({
        type: 'college',
        educationStage: 'college',
        institutionName:
          education.institutionName &&
          education.institutionName.trim().toLowerCase() !== 'college / university'
            ? education.institutionName
            : undefined,
        course:
          education.course &&
          education.course !== 'Graduate' &&
          education.course !== 'Working Professional'
            ? education.course
            : '2nd Year',
      });
      return;
    }

    if (option.stage === 'graduate') {
      await updateEducation({
        type: 'aspirant',
        educationStage: 'graduate',
        course: 'Graduate',
      });
      return;
    }

    if (option.stage === 'working_professional') {
      await updateEducation({
        type: 'aspirant',
        educationStage: 'working_professional',
        course: 'Working Professional',
      });
      return;
    }

    await updateEducation({
      type: 'independent',
      educationStage: 'other',
      course: 'Other',
    });
  }

  async function handleContinue() {
    const nextEducation: StudentEducationDetails = {
      ...education,
      educationStage: activeStage,
    };
    if (activeStage === 'school') {
      nextEducation.type = 'school';
      nextEducation.board = nextEducation.board || 'CBSE';
      nextEducation.className = nextEducation.className || 'Class 12';
    } else if (activeStage === 'college') {
      nextEducation.type = 'college';
      if (
        nextEducation.institutionName?.trim().toLowerCase() ===
        'college / university'
      ) {
        nextEducation.institutionName = undefined;
      }
      nextEducation.course = nextEducation.course?.trim() || '2nd Year';
    }

    await advanceStep({ education: nextEducation }, 'education');
  }

  return (
    <div className="flex flex-col gap-3" data-testid="onboarding-step-education">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <span>Step 1 · {t('onboarding.step3.navTitle')}</span>
        </div>
        <h1 className="font-heading text-xl font-extrabold tracking-tight text-balance sm:text-2xl">{t('onboarding.step3.heading')}</h1>
        <p className="text-sm text-foreground-soft">
          {t('onboarding.step3.subheading')}
        </p>
      </div>

      {/* 5 Student-First Education Stage Cards */}
      <div
        role="radiogroup"
        aria-label={t('onboarding.step3.heading')}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
      >
        {EDUCATION_STAGE_OPTIONS.map((option) => {
          const isSelected = activeStage === option.stage;
          return (
            <button
              key={option.stage}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-testid={`education-stage-${option.stage}`}
              onClick={() => void handleSelectStage(option)}
              className={cn(
                'flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                isSelected
                  ? 'border-primary bg-primary/15 text-foreground shadow-card'
                  : 'border-border bg-surface hover:bg-surface-hover text-foreground',
              )}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={cn(
                    'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border transition-colors',
                    isSelected
                      ? 'border-primary bg-primary text-background'
                      : 'border-border bg-surface-elevated text-primary',
                  )}
                >
                  <OnboardingIcon iconKey={option.iconKey} className="size-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <span className="font-heading text-sm font-bold text-foreground sm:text-base">
                    {t(option.titleKey)}
                  </span>
                  <span className="text-xs leading-relaxed text-foreground-soft">
                    {t(option.descriptionKey)}
                  </span>
                </div>
              </div>
              <span
                className={cn(
                  'mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border',
                  isSelected
                    ? 'border-primary bg-primary text-background'
                    : 'border-border-input bg-surface',
                )}
              >
                {isSelected && (
                  <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Minimal Conditional Field: School Student -> Current class only */}
      {activeStage === 'school' && (
        <Card data-testid="school-minimal-details">
          <CardContent className="flex flex-col gap-3 p-3 sm:p-4">
            <div className="flex flex-col gap-2.5">
              <Label htmlFor="school-class">
                {t('onboarding.step3.school.currentClassLabel')}
              </Label>

              <div className="flex flex-wrap gap-2">
                {SCHOOL_CLASSES.map((cls) => {
                  const selected = (education.className || 'Class 12') === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() =>
                        void updateEducation({
                          type: 'school',
                          educationStage: 'school',
                          board: education.board || 'CBSE',
                          className: cls,
                        })
                      }
                      aria-pressed={selected}
                      className={cn(
                        'rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm',
                        selected
                          ? 'border-primary bg-primary text-background'
                          : 'border-border bg-surface text-foreground hover:bg-surface-hover',
                      )}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>

              <select
                id="school-class"
                value={education.className || 'Class 12'}
                onChange={(e) =>
                  void updateEducation({
                    type: 'school',
                    educationStage: 'school',
                    board: education.board || 'CBSE',
                    className: e.target.value,
                  })
                }
                className="h-11 rounded-md border border-border-input bg-surface px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-10 sm:max-w-xs"
              >
                {SCHOOL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Minimal Conditional Field: College Student -> Current year or course only */}
      {activeStage === 'college' && (
        <Card data-testid="college-minimal-details">
          <CardContent className="flex flex-col gap-3 p-3 sm:p-4">
            <div className="flex flex-col gap-2.5">
              <Label htmlFor="college-course">
                {t('onboarding.step3.college.yearOrCourseLabel')}
              </Label>

              <div className="flex flex-wrap gap-2">
                {COLLEGE_YEAR_PRESETS.map((yr) => {
                  const selected = education.course === yr;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() =>
                        void updateEducation({
                          type: 'college',
                          educationStage: 'college',
                          course: yr,
                        })
                      }
                      aria-pressed={selected}
                      className={cn(
                        'rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm',
                        selected
                          ? 'border-primary bg-primary text-background'
                          : 'border-border bg-surface text-foreground hover:bg-surface-hover',
                      )}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>

              <Input
                id="college-course"
                value={education.course ?? ''}
                onChange={(e) =>
                  void updateEducation({
                    type: 'college',
                    educationStage: 'college',
                    course: e.target.value,
                  })
                }
                placeholder={t('onboarding.step3.college.yearOrCoursePlaceholder')}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Graduate / Working Professional / Other -> Ready Notice */}
      {(activeStage === 'graduate' ||
        activeStage === 'working_professional' ||
        activeStage === 'other') && (
        <Card variant="highlighted" data-testid="education-ready-notice">
          <CardContent className="flex items-center gap-3 p-3 sm:p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <CheckCircle2 aria-hidden="true" className="size-5" />
            </span>
            <p className="text-sm font-medium text-foreground">
              {t('onboarding.step3.readyNotice')}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Step Footer */}
      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          size="default"
          trailingIcon={<ArrowRight className="size-4" />}
          onClick={() => void handleContinue()}
        >
          {t('onboarding.nav.continue')}
        </Button>
      </div>
    </div>
  );
}
