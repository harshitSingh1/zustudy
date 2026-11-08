import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { createId } from '@/lib/utils/ids';
import { cn } from '@/lib/utils/cn';
import { evaluateTimeRange } from '@/lib/validation/onboarding';
import {
  EDUCATION_OPTIONS,
  SCHOOL_BOARDS,
  SCHOOL_CLASSES,
  SCHOOL_STREAMS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { Commitment, EducationType, StudentEducationDetails } from '@/types/onboarding';

export function Step3Education() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);
  const skipCurrentStep = useOnboardingStore((s) => s.skipCurrentStep);

  const education = profile.education;

  // Local inputs for adding academic subject or coaching slot
  const [newCollegeSubject, setNewCollegeSubject] = useState('');
  const [coachingTitle, setCoachingTitle] = useState('');
  const [coachingStart, setCoachingStart] = useState('08:00');
  const [coachingEnd, setCoachingEnd] = useState('11:00');
  const [coachingDays, setCoachingDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [coachingError, setCoachingError] = useState<string | null>(null);

  async function updateEducation(patch: Partial<StudentEducationDetails>) {
    await updateProfileDraft({
      education: {
        ...education,
        ...patch,
      },
    });
  }

  async function handleSelectEducationType(type: EducationType) {
    await updateEducation({ type });
  }

  async function handleAddCollegeSubject() {
    const trimmed = newCollegeSubject.trim();
    if (!trimmed) return;
    const exists = education.academicSubjects.some(
      (s) => s.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!exists) {
      await updateEducation({
        academicSubjects: [...education.academicSubjects, trimmed],
      });
    }
    setNewCollegeSubject('');
  }

  async function handleRemoveCollegeSubject(subjectName: string) {
    await updateEducation({
      academicSubjects: education.academicSubjects.filter((s) => s !== subjectName),
    });
  }

  function toggleCoachingDay(day: number) {
    setCoachingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  }

  async function handleAddCoachingSlot() {
    const title = coachingTitle.trim() || t('onboarding.commitment.coaching');
    if (coachingDays.length === 0) {
      setCoachingError(t('onboarding.validation.daysRequired'));
      return;
    }
    const check = evaluateTimeRange(coachingStart, coachingEnd);
    if (!check.valid) {
      setCoachingError(t((check.errorKey ?? 'onboarding.validation.timeRangeInvalid') as never));
      return;
    }

    const slot: Commitment = {
      id: createId(),
      title,
      category: 'coaching',
      startTime: coachingStart,
      endTime: coachingEnd,
      days: coachingDays,
      crossesMidnight: check.crossesMidnight,
    };

    setCoachingTitle('');
    setCoachingError(null);
    await updateEducation({
      coachingSchedule: [...education.coachingSchedule, slot],
    });
  }

  async function handleRemoveCoachingSlot(id: string) {
    await updateEducation({
      coachingSchedule: education.coachingSchedule.filter((c) => c.id !== id),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step3.navTitle')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('onboarding.nav.optionalBadge')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step3.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step3.subheading')}</p>
      </div>

      {/* 4 Visually Distinct Education Status Cards */}
      <div
        role="radiogroup"
        aria-label={t('onboarding.step3.heading')}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {EDUCATION_OPTIONS.map((option) => {
          const isSelected = education.type === option.type;
          return (
            <button
              key={option.type}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => void handleSelectEducationType(option.type)}
              className={cn(
                'flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                isSelected
                  ? 'border-primary bg-primary/15 text-foreground shadow-card'
                  : 'border-border bg-surface hover:bg-surface-hover text-foreground',
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg border',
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
                  <span className="text-xs text-foreground-soft">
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
                {isSelected && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Conditional Form: College / University Student */}
      {education.type === 'college' && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="college-institution">
                  {t('onboarding.step3.college.institutionLabel')}
                </Label>
                <Input
                  id="college-institution"
                  value={education.institutionName ?? ''}
                  onChange={(e) => void updateEducation({ institutionName: e.target.value })}
                  placeholder={t('onboarding.step3.college.institutionPlaceholder')}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="college-course">
                  {t('onboarding.step3.college.courseLabel')}
                </Label>
                <Input
                  id="college-course"
                  value={education.course ?? ''}
                  onChange={(e) => void updateEducation({ course: e.target.value })}
                  placeholder={t('onboarding.step3.college.coursePlaceholder')}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="college-branch">
                  {t('onboarding.step3.college.branchLabel')}
                </Label>
                <Input
                  id="college-branch"
                  value={education.branch ?? ''}
                  onChange={(e) => void updateEducation({ branch: e.target.value })}
                  placeholder={t('onboarding.step3.college.branchPlaceholder')}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="college-semester">
                  {t('onboarding.step3.college.semesterLabel')}
                </Label>
                <Input
                  id="college-semester"
                  value={education.semester ?? ''}
                  onChange={(e) => void updateEducation({ semester: e.target.value })}
                  placeholder={t('onboarding.step3.college.semesterPlaceholder')}
                />
              </div>
            </div>

            {/* Optional Academic Subjects */}
            <div className="flex flex-col gap-2 pt-2">
              <Label htmlFor="college-subject-input">
                {t('onboarding.step3.college.subjectsLabel')}
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="college-subject-input"
                  value={newCollegeSubject}
                  onChange={(e) => setNewCollegeSubject(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddCollegeSubject();
                    }
                  }}
                  placeholder={t('onboarding.step3.college.subjectsPlaceholder')}
                />
                <Button
                  type="button"
                  variant="secondary"
                  leadingIcon={<Plus className="size-4" />}
                  onClick={() => void handleAddCollegeSubject()}
                >
                  {t('onboarding.step3.college.addSubject')}
                </Button>
              </div>

              {education.academicSubjects.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {education.academicSubjects.map((sub) => (
                    <div
                      key={sub}
                      className="flex items-center gap-2 rounded-md border border-border bg-surface-elevated px-3 py-1.5 text-xs text-foreground"
                    >
                      <span>{sub}</span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveCollegeSubject(sub)}
                        aria-label={`Remove ${sub}`}
                        className="text-foreground-subtle hover:text-danger"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conditional Form: School Student */}
      {education.type === 'school' && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="school-name">{t('onboarding.step3.school.nameLabel')}</Label>
                <Input
                  id="school-name"
                  value={education.institutionName ?? ''}
                  onChange={(e) => void updateEducation({ institutionName: e.target.value })}
                  placeholder={t('onboarding.step3.school.namePlaceholder')}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="school-board">{t('onboarding.step3.school.boardLabel')}</Label>
                <select
                  id="school-board"
                  value={education.board ?? ''}
                  onChange={(e) => void updateEducation({ board: e.target.value })}
                  className="h-11 rounded-md border border-border-input bg-surface px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-10"
                >
                  <option value="">Select Board</option>
                  {SCHOOL_BOARDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {education.board === 'Custom' && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="school-custom-board">
                    {t('onboarding.step3.school.customBoardLabel')}
                  </Label>
                  <Input
                    id="school-custom-board"
                    value={education.customBoard ?? ''}
                    onChange={(e) => void updateEducation({ customBoard: e.target.value })}
                    placeholder={t('onboarding.step3.school.customBoardPlaceholder')}
                  />
                </div>
              )}

              <div className="flex flex-col gap-2">
                <Label htmlFor="school-class">{t('onboarding.step3.school.classLabel')}</Label>
                <select
                  id="school-class"
                  value={education.className ?? ''}
                  onChange={(e) => void updateEducation({ className: e.target.value })}
                  className="h-11 rounded-md border border-border-input bg-surface px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-10"
                >
                  <option value="">Select Class</option>
                  {SCHOOL_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="school-stream">{t('onboarding.step3.school.streamLabel')}</Label>
                <select
                  id="school-stream"
                  value={education.stream ?? ''}
                  onChange={(e) => void updateEducation({ stream: e.target.value })}
                  className="h-11 rounded-md border border-border-input bg-surface px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-10"
                >
                  <option value="">Select Stream</option>
                  {SCHOOL_STREAMS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Conditional Form: Full-time Competitive Aspirant */}
      {education.type === 'aspirant' && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="flex flex-col gap-2.5">
              <Label>{t('onboarding.step3.aspirant.coachingLabel')}</Label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void updateEducation({ attendsCoaching: true })}
                  aria-pressed={education.attendsCoaching === true}
                  className={cn(
                    'flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-semibold transition-colors',
                    education.attendsCoaching === true
                      ? 'border-primary bg-primary/15 text-foreground'
                      : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover',
                  )}
                >
                  <span>{t('onboarding.step3.aspirant.coachingYes')}</span>
                  {education.attendsCoaching === true && (
                    <Check aria-hidden="true" className="size-4 text-primary" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void updateEducation({ attendsCoaching: false })}
                  aria-pressed={education.attendsCoaching === false}
                  className={cn(
                    'flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-semibold transition-colors',
                    education.attendsCoaching === false
                      ? 'border-primary bg-primary/15 text-foreground'
                      : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover',
                  )}
                >
                  <span>{t('onboarding.step3.aspirant.coachingNo')}</span>
                  {education.attendsCoaching === false && (
                    <Check aria-hidden="true" className="size-4 text-primary" />
                  )}
                </button>
              </div>
            </div>

            {education.attendsCoaching && (
              <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-elevated p-4">
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-heading text-sm font-bold text-foreground">
                    {t('onboarding.step3.aspirant.scheduleTitle')}
                  </h3>
                  <p className="text-xs text-foreground-soft">
                    {t('onboarding.step3.aspirant.scheduleDesc')}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="coaching-batch-name" className="text-xs">
                      {t('onboarding.step5.commitmentTitleLabel')}
                    </Label>
                    <Input
                      id="coaching-batch-name"
                      value={coachingTitle}
                      onChange={(e) => setCoachingTitle(e.target.value)}
                      placeholder={t('onboarding.step3.aspirant.batchPlaceholder')}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="coaching-start-time" className="text-xs">
                      {t('onboarding.step5.startTimeLabel')}
                    </Label>
                    <Input
                      id="coaching-start-time"
                      type="time"
                      value={coachingStart}
                      onChange={(e) => setCoachingStart(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="coaching-end-time" className="text-xs">
                      {t('onboarding.step5.endTimeLabel')}
                    </Label>
                    <Input
                      id="coaching-end-time"
                      type="time"
                      value={coachingEnd}
                      onChange={(e) => setCoachingEnd(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map((d) => {
                      const active = coachingDays.includes(d.day);
                      return (
                        <button
                          key={d.day}
                          type="button"
                          onClick={() => toggleCoachingDay(d.day)}
                          aria-pressed={active}
                          className={cn(
                            'rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors',
                            active
                              ? 'border-primary bg-primary text-background'
                              : 'border-border bg-surface text-foreground-soft',
                          )}
                        >
                          {t(d.shortKey)}
                        </button>
                      );
                    })}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leadingIcon={<Plus className="size-4" />}
                    onClick={() => void handleAddCoachingSlot()}
                  >
                    {t('onboarding.step3.aspirant.addCoachingSlot')}
                  </Button>
                </div>

                {coachingError && <FormMessage>{coachingError}</FormMessage>}

                {education.coachingSchedule.length > 0 && (
                  <div className="flex flex-col gap-2 pt-2">
                    {education.coachingSchedule.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">{slot.title}</span>
                          <span aria-hidden="true">·</span>
                          <span className="numeric-tabular text-foreground-soft">
                            {slot.startTime} – {slot.endTime}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveCoachingSlot(slot.id)}
                          aria-label={`Remove ${slot.title}`}
                          className="text-foreground-subtle hover:text-danger"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Conditional View: Independent Learner */}
      {education.type === 'independent' && (
        <Card variant="highlighted">
          <CardContent className="flex flex-col gap-1.5 p-5">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t('onboarding.step3.independent.noticeTitle')}
            </h2>
            <p className="text-sm text-foreground-soft">
              {t('onboarding.step3.independent.noticeBody')}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Step Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          leadingIcon={<ArrowLeft className="size-4" />}
          onClick={() => void goBackStep()}
        >
          {t('onboarding.nav.back')}
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => void skipCurrentStep()}
          >
            {t('onboarding.nav.skipStep')}
          </Button>
          <Button
            type="button"
            size="lg"
            trailingIcon={<ArrowRight className="size-4" />}
            onClick={() => void advanceStep(undefined, 'education')}
          >
            {t('onboarding.nav.continue')}
          </Button>
        </div>
      </div>
    </div>
  );
}
