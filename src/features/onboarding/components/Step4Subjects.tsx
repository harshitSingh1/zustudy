import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { createId } from '@/lib/utils/ids';
import { cn } from '@/lib/utils/cn';
import { hasDuplicateSubjectName } from '@/lib/validation/onboarding';
import {
  COMPETITIVE_SUBJECT_CATALOG,
  SUBJECT_COLORS,
  type SubjectCatalogItem,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  StudentSubject,
  SubjectCategoryKey,
  SubjectColorKey,
  SubjectDifficulty,
  SubjectPriority,
} from '@/types/onboarding';

const COLOR_RING_MAP: Record<SubjectColorKey, string> = {
  sky: 'border-primary/45 bg-primary/15 text-primary',
  mint: 'border-success/45 bg-success/15 text-success',
  amber: 'border-warning/45 bg-warning/15 text-warning',
  pink: 'border-accent-pink/45 bg-accent-pink/15 text-accent-pink',
  violet: 'border-secondary/45 bg-secondary/15 text-secondary',
  rose: 'border-danger/45 bg-danger/15 text-danger',
};

export function Step4Subjects() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);

  // Custom subject form state
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<SubjectCategoryKey>(
    profile.education.type === 'college' ? 'college' : 'competitive',
  );
  const [customPriority, setCustomPriority] = useState<SubjectPriority>('medium');
  const [customDifficulty, setCustomDifficulty] = useState<SubjectDifficulty>('medium');
  const [customColor, setCustomColor] = useState<SubjectColorKey>('sky');
  const [customTargetMinutes, setCustomTargetMinutes] = useState('45');
  const [customError, setCustomError] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);

  // Inline rename state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingSubjectName, setEditingSubjectName] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);

  const selectedSubjects = profile.subjects;
  const selectedExams = profile.examinations;

  function isCatalogSubjectSelected(subjectKey: string): boolean {
    return selectedSubjects.some((sub) => sub.subjectKey === subjectKey);
  }

  async function toggleCatalogSubject(item: SubjectCatalogItem) {
    setStepError(null);
    const exists = isCatalogSubjectSelected(item.subjectKey);
    if (exists) {
      await updateProfileDraft({
        subjects: selectedSubjects.filter((s) => s.subjectKey !== item.subjectKey),
      });
      return;
    }

    if (hasDuplicateSubjectName(selectedSubjects, item.defaultName)) {
      return;
    }

    const newSubject: StudentSubject = {
      id: createId(),
      subjectKey: item.subjectKey,
      name: item.defaultName,
      category: 'competitive',
      iconKey: item.iconKey,
      colorKey: item.colorKey,
      priority: item.defaultPriority,
      difficulty: item.defaultDifficulty,
      dailyTargetMinutes: item.defaultDailyMinutes,
      examIds: selectedExams.map((e) => e.id),
      isCustom: false,
    };

    await updateProfileDraft({
      subjects: [...selectedSubjects, newSubject],
    });
  }

  async function handleAddCustomSubject(nameOverride?: string) {
    const rawName = (nameOverride ?? customName).trim();
    if (!rawName) {
      setCustomError(t('onboarding.validation.subjectNameRequired'));
      return;
    }
    if (rawName.length > 60) {
      setCustomError(t('onboarding.validation.subjectNameMax'));
      return;
    }
    if (hasDuplicateSubjectName(selectedSubjects, rawName)) {
      setCustomError(t('onboarding.validation.subjectDuplicate'));
      return;
    }

    const parsedMinutes = Number(customTargetMinutes);
    const validMinutes =
      !Number.isNaN(parsedMinutes) && parsedMinutes >= 15 && parsedMinutes <= 480
        ? Math.round(parsedMinutes)
        : 45;

    const newSubject: StudentSubject = {
      id: createId(),
      subjectKey: `custom_${createId()}`,
      name: rawName,
      category: nameOverride ? 'college' : customCategory,
      iconKey: customCategory === 'college' || nameOverride ? 'graduation-cap' : 'book-open',
      colorKey: customColor,
      priority: customPriority,
      difficulty: customDifficulty,
      dailyTargetMinutes: validMinutes,
      examIds: selectedExams.map((e) => e.id),
      isCustom: true,
    };

    if (!nameOverride) {
      setCustomName('');
    }
    setCustomError(null);
    setStepError(null);

    await updateProfileDraft({
      subjects: [...selectedSubjects, newSubject],
    });
  }

  async function handleUpdateSubject(subjectId: string, patch: Partial<StudentSubject>) {
    await updateProfileDraft({
      subjects: selectedSubjects.map((s) => (s.id === subjectId ? { ...s, ...patch } : s)),
    });
  }

  async function handleRemoveSubject(subjectId: string) {
    await updateProfileDraft({
      subjects: selectedSubjects.filter((s) => s.id !== subjectId),
    });
  }

  function startRenaming(subject: StudentSubject) {
    setEditingSubjectId(subject.id);
    setEditingSubjectName(subject.name);
    setRenameError(null);
  }

  async function saveRename(subjectId: string) {
    const trimmed = editingSubjectName.trim();
    if (!trimmed) {
      setRenameError(t('onboarding.validation.subjectNameRequired'));
      return;
    }
    if (hasDuplicateSubjectName(selectedSubjects, trimmed, subjectId)) {
      setRenameError(t('onboarding.validation.subjectDuplicate'));
      return;
    }
    await handleUpdateSubject(subjectId, { name: trimmed });
    setEditingSubjectId(null);
    setEditingSubjectName('');
    setRenameError(null);
  }

  async function toggleSubjectExamAssociation(subject: StudentSubject, examId: string) {
    const hasExam = subject.examIds.includes(examId);
    const nextExamIds = hasExam
      ? subject.examIds.filter((id) => id !== examId)
      : [...subject.examIds, examId];
    await handleUpdateSubject(subject.id, { examIds: nextExamIds });
  }

  async function handleContinue() {
    if (selectedSubjects.length === 0) {
      setStepError(t('onboarding.validation.atLeastOneSubject'));
      return;
    }
    setStepError(null);
    await advanceStep(undefined, 'subjects');
  }

  // Academic subjects from Step 3 that haven't been added yet
  const unaddedCollegeSubjects = profile.education.academicSubjects.filter(
    (name) => !hasDuplicateSubjectName(selectedSubjects, name),
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step4.navTitle')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('onboarding.nav.requiredBadge')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step4.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step4.subheading')}</p>
        <p className="text-xs text-foreground-subtle">
          {t('onboarding.step4.whyItMatters')} · {t('onboarding.step4.helperNote')}
        </p>
      </div>

      {/* Quick-add college subjects from Step 3 if present */}
      {unaddedCollegeSubjects.length > 0 && (
        <Card variant="highlighted">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <span className="text-xs font-medium text-foreground">
              Add subjects from your college details:
            </span>
            <div className="flex flex-wrap gap-2">
              {unaddedCollegeSubjects.map((subName) => (
                <Button
                  key={subName}
                  type="button"
                  variant="secondary"
                  size="xs"
                  leadingIcon={<Plus className="size-3.5" />}
                  onClick={() => void handleAddCustomSubject(subName)}
                >
                  {subName}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Competitive Examination Subjects Grid */}
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-base font-bold text-foreground">
          {t('onboarding.step4.competitiveSection')}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {COMPETITIVE_SUBJECT_CATALOG.map((item) => {
            const selected = isCatalogSubjectSelected(item.subjectKey);
            return (
              <button
                key={item.subjectKey}
                type="button"
                onClick={() => void toggleCatalogSubject(item)}
                aria-pressed={selected}
                className={cn(
                  'flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                  selected
                    ? 'border-primary bg-primary/15 text-foreground shadow-card'
                    : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg border',
                      COLOR_RING_MAP[item.colorKey],
                    )}
                  >
                    <OnboardingIcon iconKey={item.iconKey} className="size-5" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-heading text-sm font-bold text-foreground sm:text-base">
                      {t(item.nameKey)}
                    </span>
                    <span className="text-xs text-foreground-soft">
                      {t(item.descriptionKey)}
                    </span>
                  </div>
                </div>
                <span
                  className={cn(
                    'mt-1 flex size-5 shrink-0 items-center justify-center rounded-sm border',
                    selected
                      ? 'border-primary bg-primary text-background'
                      : 'border-border-input bg-surface',
                  )}
                >
                  {selected && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Add College or Custom Subject Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <h2 className="font-heading text-base font-bold text-foreground">
            {t('onboarding.step4.addCustomTitle')}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="custom-subject-name">
                {t('onboarding.step4.customNameLabel')}
              </Label>
              <Input
                id="custom-subject-name"
                value={customName}
                onChange={(e) => {
                  setCustomName(e.target.value);
                  if (customError) setCustomError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddCustomSubject();
                  }
                }}
                placeholder={t('onboarding.step4.customNamePlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="custom-subject-category">
                {t('onboarding.step4.customCategoryLabel')}
              </Label>
              <select
                id="custom-subject-category"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as SubjectCategoryKey)}
                className="h-11 rounded-md border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-10"
              >
                <option value="competitive">
                  {t('onboarding.step4.category.competitive')}
                </option>
                <option value="college">{t('onboarding.step4.category.college')}</option>
                <option value="personal">{t('onboarding.step4.category.personal')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="custom-subject-priority">
                {t('onboarding.step4.priorityLabel')}
              </Label>
              <select
                id="custom-subject-priority"
                value={customPriority}
                onChange={(e) => setCustomPriority(e.target.value as SubjectPriority)}
                className="h-11 rounded-md border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-10"
              >
                <option value="high">{t('onboarding.step4.priority.high')}</option>
                <option value="medium">{t('onboarding.step4.priority.medium')}</option>
                <option value="low">{t('onboarding.step4.priority.low')}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="custom-subject-difficulty" className="text-xs">
                  {t('onboarding.step4.difficultyLabel')}
                </Label>
                <select
                  id="custom-subject-difficulty"
                  value={customDifficulty}
                  onChange={(e) => setCustomDifficulty(e.target.value as SubjectDifficulty)}
                  className="h-9 rounded-md border border-border-input bg-surface px-2.5 text-xs text-foreground"
                >
                  <option value="easy">{t('onboarding.step4.difficulty.easy')}</option>
                  <option value="medium">{t('onboarding.step4.difficulty.medium')}</option>
                  <option value="hard">{t('onboarding.step4.difficulty.hard')}</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="custom-subject-target" className="text-xs">
                  {t('onboarding.step4.dailyTargetLabel')}
                </Label>
                <Input
                  id="custom-subject-target"
                  type="number"
                  min={15}
                  max={480}
                  value={customTargetMinutes}
                  onChange={(e) => setCustomTargetMinutes(e.target.value)}
                  className="h-9 w-28 text-xs numeric-tabular"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-foreground">
                  {t('onboarding.step4.colorLabel')}
                </span>
                <div className="flex items-center gap-1.5">
                  {SUBJECT_COLORS.map((col) => (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => setCustomColor(col.key)}
                      aria-label={t(col.labelKey)}
                      aria-pressed={customColor === col.key}
                      className={cn(
                        'size-6 rounded-full border-2 transition-transform',
                        col.swatchClass,
                        customColor === col.key
                          ? 'scale-110 border-foreground'
                          : 'border-transparent opacity-70 hover:opacity-100',
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => void handleAddCustomSubject()}
            >
              {t('onboarding.step4.addSubjectBtn')}
            </Button>
          </div>

          {customError && <FormMessage>{customError}</FormMessage>}
        </CardContent>
      </Card>

      {/* Selected Subjects Configuration List */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <h2 className="font-heading text-base font-bold text-foreground">
            {t('onboarding.step4.selectedSection').replace(
              '{count}',
              String(selectedSubjects.length),
            )}
          </h2>

          {selectedSubjects.length === 0 ? (
            <p className="text-sm text-foreground-soft">
              {t('onboarding.step4.emptySelected')}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {selectedSubjects.map((subject) => {
                const isRenaming = editingSubjectId === subject.id;
                return (
                  <div
                    key={subject.id}
                    className="flex flex-col gap-3 rounded-lg border border-border bg-surface-elevated p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-md border',
                            COLOR_RING_MAP[subject.colorKey],
                          )}
                        >
                          <OnboardingIcon iconKey={subject.iconKey} className="size-4" />
                        </span>

                        {isRenaming ? (
                          <div className="flex items-center gap-2">
                            <Input
                              aria-label="Rename subject"
                              value={editingSubjectName}
                              onChange={(e) => setEditingSubjectName(e.target.value)}
                              className="h-8 w-48 text-xs"
                            />
                            <Button
                              type="button"
                              size="xs"
                              onClick={() => void saveRename(subject.id)}
                            >
                              {t('onboarding.step4.saveRenameBtn')}
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-heading text-sm font-bold text-foreground">
                              {subject.name}
                            </span>
                            <span className="text-xs text-foreground-subtle">
                              · {t(`onboarding.step4.category.${subject.category}` as never)}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isRenaming && (
                          <button
                            type="button"
                            onClick={() => startRenaming(subject)}
                            aria-label={`${t('onboarding.step4.renameBtn')} ${subject.name}`}
                            className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs text-foreground-soft hover:bg-surface-hover hover:text-foreground"
                          >
                            <Edit3 aria-hidden="true" className="size-3.5" />
                            <span>{t('onboarding.step4.renameBtn')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRemoveSubject(subject.id)}
                          aria-label={`${t('onboarding.step4.removeSubjectBtn')} ${subject.name}`}
                          className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs text-foreground-soft hover:bg-danger/10 hover:text-danger"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                          <span>{t('onboarding.step4.removeSubjectBtn')}</span>
                        </button>
                      </div>
                    </div>

                    {isRenaming && renameError && <FormMessage>{renameError}</FormMessage>}

                    {/* Subject Priority, Difficulty, and Target Hours */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor={`priority-${subject.id}`}
                          className="text-xs text-foreground-soft"
                        >
                          {t('onboarding.step4.priorityLabel')}
                        </label>
                        <select
                          id={`priority-${subject.id}`}
                          value={subject.priority}
                          onChange={(e) =>
                            void handleUpdateSubject(subject.id, {
                              priority: e.target.value as SubjectPriority,
                            })
                          }
                          className="h-8 rounded-md border border-border-input bg-surface px-2 text-xs text-foreground"
                        >
                          <option value="high">{t('onboarding.step4.priority.high')}</option>
                          <option value="medium">{t('onboarding.step4.priority.medium')}</option>
                          <option value="low">{t('onboarding.step4.priority.low')}</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor={`difficulty-${subject.id}`}
                          className="text-xs text-foreground-soft"
                        >
                          {t('onboarding.step4.difficultyLabel')}
                        </label>
                        <select
                          id={`difficulty-${subject.id}`}
                          value={subject.difficulty}
                          onChange={(e) =>
                            void handleUpdateSubject(subject.id, {
                              difficulty: e.target.value as SubjectDifficulty,
                            })
                          }
                          className="h-8 rounded-md border border-border-input bg-surface px-2 text-xs text-foreground"
                        >
                          <option value="easy">{t('onboarding.step4.difficulty.easy')}</option>
                          <option value="medium">{t('onboarding.step4.difficulty.medium')}</option>
                          <option value="hard">{t('onboarding.step4.difficulty.hard')}</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor={`target-${subject.id}`}
                          className="text-xs text-foreground-soft"
                        >
                          {t('onboarding.step4.dailyTargetLabel')}
                        </label>
                        <input
                          id={`target-${subject.id}`}
                          type="number"
                          min={15}
                          max={480}
                          value={subject.dailyTargetMinutes ?? 45}
                          onChange={(e) =>
                            void handleUpdateSubject(subject.id, {
                              dailyTargetMinutes: Math.max(
                                15,
                                Math.min(480, Number(e.target.value) || 45),
                              ),
                            })
                          }
                          className="h-8 rounded-md border border-border-input bg-surface px-2 text-xs text-foreground numeric-tabular"
                        />
                      </div>
                    </div>

                    {/* Exam Associations if student selected target exams */}
                    {selectedExams.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs text-foreground-soft">
                          {t('onboarding.step4.examAssocLabel')}:
                        </span>
                        {selectedExams.map((exam) => {
                          const linked = subject.examIds.includes(exam.id);
                          return (
                            <button
                              key={exam.id}
                              type="button"
                              onClick={() => void toggleSubjectExamAssociation(subject, exam.id)}
                              aria-pressed={linked}
                              className={cn(
                                'rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
                                linked
                                  ? 'border-primary bg-primary/15 text-primary'
                                  : 'border-border bg-surface text-foreground-subtle hover:text-foreground',
                              )}
                            >
                              {exam.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {stepError && <FormMessage>{stepError}</FormMessage>}
        </CardContent>
      </Card>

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

        <Button
          type="button"
          size="lg"
          trailingIcon={<ArrowRight className="size-4" />}
          onClick={() => void handleContinue()}
        >
          {t('onboarding.nav.continue')}
        </Button>
      </div>
    </div>
  );
}
