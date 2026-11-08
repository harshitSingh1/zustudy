import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { createId } from '@/lib/utils/ids';
import { cn } from '@/lib/utils/cn';
import {
  EXAM_CATALOG,
  EXAM_CATEGORIES,
  PREPARATION_STAGE_OPTIONS,
  TARGET_YEAR_OPTIONS,
  type ExamCatalogItem,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { ExamCategoryKey, ExamPreparationStage, ExamSelection } from '@/types/onboarding';

export function Step2Examinations() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);
  const skipCurrentStep = useOnboardingStore((s) => s.skipCurrentStep);

  const [activeCategory, setActiveCategory] = useState<ExamCategoryKey | 'all'>('all');
  const [customExamName, setCustomExamName] = useState('');
  const [customExamError, setCustomExamError] = useState<string | null>(null);

  const selectedExams = profile.examinations;
  const isExploring = profile.exploringExaminations;

  function isExamSelected(examKey: string): boolean {
    return selectedExams.some((item) => item.examKey === examKey);
  }

  async function toggleCatalogExam(item: ExamCatalogItem) {
    const exists = isExamSelected(item.examKey);
    const nextExams = exists
      ? selectedExams.filter((ex) => ex.examKey !== item.examKey)
      : [
          ...selectedExams,
          {
            id: createId(),
            examKey: item.examKey,
            name: item.defaultName,
            category: item.category,
            isCustom: false,
            preparationStage: 'foundation' as ExamPreparationStage,
          },
        ];

    await updateProfileDraft({
      examinations: nextExams,
      exploringExaminations: nextExams.length > 0 ? false : isExploring,
    });
  }

  async function handleAddCustomExam() {
    const trimmed = customExamName.trim();
    if (!trimmed) {
      setCustomExamError(t('onboarding.validation.examNameRequired'));
      return;
    }
    const alreadyExists = selectedExams.some(
      (ex) => ex.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (alreadyExists) {
      setCustomExamName('');
      setCustomExamError(null);
      return;
    }

    const customEntry: ExamSelection = {
      id: createId(),
      examKey: `custom_${createId()}`,
      name: trimmed,
      category: 'other',
      isCustom: true,
      preparationStage: 'foundation',
    };

    setCustomExamName('');
    setCustomExamError(null);
    await updateProfileDraft({
      examinations: [...selectedExams, customEntry],
      exploringExaminations: false,
    });
  }

  async function updateExamDetails(examId: string, patch: Partial<ExamSelection>) {
    const nextExams = selectedExams.map((exam) =>
      exam.id === examId ? { ...exam, ...patch } : exam,
    );
    await updateProfileDraft({ examinations: nextExams });
  }

  async function removeExamById(examId: string) {
    const nextExams = selectedExams.filter((exam) => exam.id !== examId);
    await updateProfileDraft({ examinations: nextExams });
  }

  async function toggleExploringOptions() {
    const nextExploring = !isExploring;
    await updateProfileDraft({
      exploringExaminations: nextExploring,
    });
  }

  const visibleCategories =
    activeCategory === 'all'
      ? EXAM_CATEGORIES
      : EXAM_CATEGORIES.filter((c) => c.key === activeCategory);

  return (
    <div className="flex flex-col gap-6">
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <span>{t('onboarding.step2.navTitle')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('onboarding.nav.optionalBadge')}</span>
        </div>
        <h1 className="heading-page text-balance">{t('onboarding.step2.heading')}</h1>
        <p className="text-base text-foreground-soft">{t('onboarding.step2.subheading')}</p>
        <p className="text-xs text-foreground-subtle">{t('onboarding.step2.whyItMatters')}</p>
      </div>

      {/* Exploring My Options Card */}
      <button
        type="button"
        onClick={() => void toggleExploringOptions()}
        aria-pressed={isExploring}
        className={cn(
          'flex w-full items-start justify-between gap-4 rounded-lg border p-4 text-left transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
          isExploring
            ? 'border-primary bg-primary/15 text-foreground shadow-card'
            : 'border-border bg-surface hover:bg-surface-hover text-foreground',
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border',
              isExploring
                ? 'border-primary bg-primary text-background'
                : 'border-border bg-surface-elevated text-primary',
            )}
          >
            <Compass aria-hidden="true" className="size-5" />
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="font-heading text-sm font-bold text-foreground sm:text-base">
              {t('onboarding.step2.exploringLabel')}
            </span>
            <span className="text-xs text-foreground-soft sm:text-sm">
              {t('onboarding.step2.exploringDesc')}
            </span>
          </div>
        </div>
        <span
          className={cn(
            'mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border',
            isExploring
              ? 'border-primary bg-primary text-background'
              : 'border-border-input bg-surface',
          )}
        >
          {isExploring && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
        </span>
      </button>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter exam categories"
          className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface p-1"
        >
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
              activeCategory === 'all'
                ? 'bg-primary text-background'
                : 'text-foreground-soft hover:text-foreground',
            )}
          >
            All Categories
          </button>
          {EXAM_CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                activeCategory === cat.key
                  ? 'bg-primary text-background'
                  : 'text-foreground-soft hover:text-foreground',
              )}
            >
              {t(cat.labelKey)}
            </button>
          ))}
        </div>

        <span className="text-xs font-medium text-foreground-soft numeric-tabular">
          {t('onboarding.step2.selectedCount').replace('{count}', String(selectedExams.length))}
        </span>
      </div>

      {/* Selectable Exam Cards by Category */}
      <div className="flex flex-col gap-6">
        {visibleCategories.map((category) => {
          const examsInCategory = EXAM_CATALOG.filter((item) => item.category === category.key);
          return (
            <section key={category.key} className="flex flex-col gap-3">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t(category.labelKey)}
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {examsInCategory.map((item) => {
                  const selected = isExamSelected(item.examKey);
                  return (
                    <button
                      key={item.examKey}
                      type="button"
                      onClick={() => void toggleCatalogExam(item)}
                      aria-pressed={selected}
                      className={cn(
                        'flex items-start justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                        selected
                          ? 'border-primary bg-primary/15 text-foreground shadow-card'
                          : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                      )}
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold text-foreground">
                          {t(item.nameKey)}
                        </span>
                        <span className="text-xs text-foreground-soft">
                          {t(item.descriptionKey)}
                        </span>
                      </div>
                      <span
                        className={cn(
                          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm border',
                          selected
                            ? 'border-primary bg-primary text-background'
                            : 'border-border-input bg-surface',
                        )}
                      >
                        {selected && (
                          <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Custom Examination */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5">
          <Label htmlFor="custom-exam-input">{t('onboarding.step2.customExamTitle')}</Label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Input
              id="custom-exam-input"
              value={customExamName}
              onChange={(e) => {
                setCustomExamName(e.target.value);
                if (customExamError) setCustomExamError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddCustomExam();
                }
              }}
              placeholder={t('onboarding.step2.customExamPlaceholder')}
            />
            <Button
              type="button"
              variant="secondary"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => void handleAddCustomExam()}
            >
              {t('onboarding.step2.addCustomExam')}
            </Button>
          </div>
          {customExamError && <FormMessage>{customExamError}</FormMessage>}
        </CardContent>
      </Card>

      {/* Optional Exam Timeline & Stage Configuration for Selected Exams */}
      {selectedExams.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-base font-bold text-foreground">
                {t('onboarding.step2.examDetailsHeading')}
              </h2>
              <p className="text-xs text-foreground-soft">
                {t('onboarding.step2.examDetailsSubheading')}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {selectedExams.map((exam) => (
                <div
                  key={exam.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-surface-elevated p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-sm font-bold text-foreground">
                      {exam.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeExamById(exam.id)}
                      aria-label={`${t('onboarding.step2.removeExam')} ${exam.name}`}
                      className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs text-foreground-soft hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 aria-hidden="true" className="size-3.5" />
                      <span>{t('onboarding.step2.removeExam')}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {/* Target Year */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`exam-year-${exam.id}`}
                        className="text-xs font-medium text-foreground-soft"
                      >
                        {t('onboarding.step2.targetYear')}
                      </label>
                      <select
                        id={`exam-year-${exam.id}`}
                        value={exam.targetYear ?? ''}
                        onChange={(e) =>
                          void updateExamDetails(exam.id, {
                            targetYear: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="h-9 rounded-md border border-border-input bg-surface px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        <option value="">{t('onboarding.step2.yearUnsure')}</option>
                        {TARGET_YEAR_OPTIONS.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Expected Month */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`exam-month-${exam.id}`}
                        className="text-xs font-medium text-foreground-soft"
                      >
                        {t('onboarding.step2.expectedMonth')}
                      </label>
                      <select
                        id={`exam-month-${exam.id}`}
                        value={exam.expectedMonth ?? ''}
                        onChange={(e) =>
                          void updateExamDetails(exam.id, {
                            expectedMonth: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="h-9 rounded-md border border-border-input bg-surface px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        <option value="">{t('onboarding.step2.monthAny')}</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                          <option key={m} value={m}>
                            {t(`onboarding.month.${m}` as never)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Preparation Stage */}
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor={`exam-stage-${exam.id}`}
                        className="text-xs font-medium text-foreground-soft"
                      >
                        {t('onboarding.step2.prepStage')}
                      </label>
                      <select
                        id={`exam-stage-${exam.id}`}
                        value={exam.preparationStage ?? 'foundation'}
                        onChange={(e) =>
                          void updateExamDetails(exam.id, {
                            preparationStage: e.target.value as ExamPreparationStage,
                          })
                        }
                        className="h-9 rounded-md border border-border-input bg-surface px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        {PREPARATION_STAGE_OPTIONS.map((st) => (
                          <option key={st.value} value={st.value}>
                            {t(st.labelKey)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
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
            onClick={() => void advanceStep(undefined, 'examinations')}
          >
            {t('onboarding.nav.continue')}
          </Button>
        </div>
      </div>
    </div>
  );
}
