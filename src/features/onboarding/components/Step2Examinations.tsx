import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Edit3,
  MessageSquarePlus,
  Plus,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/useTranslation';
import { createId } from '@/lib/utils/ids';
import { cn } from '@/lib/utils/cn';
import { AddSubjectsModal } from '@/features/onboarding/components/AddSubjectsModal';
import {
  EXAM_CATALOG,
  EXAM_CATEGORIES,
  getDefaultGoalNoteForExam,
  getSuggestedSubjectsForExam,
  mergeSuggestedSubjectsForExams,
  SUBJECT_COLORS,
  TARGET_YEAR_OPTIONS,
  type ExamCatalogItem,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { StudentSubject } from '@/types/onboarding';
import type {
  ExamCategoryKey,
  ExamPreparationStage,
  ExamSelection,
  SubjectPriority,
} from '@/types/onboarding';

const PRIORITY_CYCLE: readonly SubjectPriority[] = ['high', 'medium', 'low'];

export function Step2Examinations() {
  const { t } = useTranslation();
  const profile = useOnboardingStore((s) => s.profile);
  const updateProfileDraft = useOnboardingStore((s) => s.updateProfileDraft);
  const advanceStep = useOnboardingStore((s) => s.advanceStep);
  const goBackStep = useOnboardingStore((s) => s.goBackStep);

  const [activeCategory, setActiveCategory] = useState<ExamCategoryKey | 'all'>(
    'all',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [requestSaved, setRequestSaved] = useState(false);
  const [isAddSubjectModalOpen, setIsAddSubjectModalOpen] = useState(false);

  const selectedExams = profile.examinations;
  const isExploring = profile.exploringExaminations;
  const subjects = profile.subjects;

  function isExamSelected(examKey: string): boolean {
    return selectedExams.some((item) => item.examKey === examKey);
  }

  async function toggleCatalogExam(item: ExamCatalogItem) {
    if (item.examKey === 'custom_exam_option') {
      await toggleExploringOptions();
      return;
    }

    const exists = isExamSelected(item.examKey);
    const newExam: ExamSelection = {
      id: createId(),
      examKey: item.examKey,
      name: item.defaultName,
      category: item.category,
      isCustom: false,
      preparationStage: 'foundation' as ExamPreparationStage,
    };

    const nextExams = exists
      ? selectedExams.filter((ex) => ex.examKey !== item.examKey)
      : [...selectedExams, newExam];

    // Recompute canonical subjects strictly from the central catalogue for the active exams
    // while preserving any priority adjustments the student already made on matching subjectKeys.
    const rawCanonicalSubjects =
      nextExams.length > 0
        ? mergeSuggestedSubjectsForExams(subjects, nextExams)
        : isExploring
          ? getSuggestedSubjectsForExam('ssc_cgl', 'ssc')
          : [];

    const existingPriorityByKey = new Map(
      subjects.map((sub) => [sub.subjectKey, sub.priority]),
    );
    const nextSubjects = rawCanonicalSubjects.map((sub) => ({
      ...sub,
      priority: existingPriorityByKey.get(sub.subjectKey) ?? sub.priority,
    }));

    const primaryExamName = nextExams[0]?.name ?? '';
    const nextGoalNote = primaryExamName
      ? getDefaultGoalNoteForExam(primaryExamName)
      : profile.goals.customGoalNote;

    await updateProfileDraft({
      examinations: nextExams,
      exploringExaminations: nextExams.length > 0 ? false : isExploring,
      subjects: nextSubjects,
      goals: {
        ...profile.goals,
        primaryGoal: 'crack_exam',
        customGoalNote: nextGoalNote,
      },
    });
  }

  async function updateExamDetails(
    examId: string,
    patch: Partial<ExamSelection>,
  ) {
    const nextExams = selectedExams.map((exam) =>
      exam.id === examId ? { ...exam, ...patch } : exam,
    );
    await updateProfileDraft({ examinations: nextExams });
  }

  async function removeExamById(examId: string) {
    const nextExams = selectedExams.filter((exam) => exam.id !== examId);
    const rawCanonicalSubjects =
      nextExams.length > 0
        ? mergeSuggestedSubjectsForExams(subjects, nextExams)
        : isExploring
          ? getSuggestedSubjectsForExam('ssc_cgl', 'ssc')
          : [];

    const existingPriorityByKey = new Map(
      subjects.map((sub) => [sub.subjectKey, sub.priority]),
    );
    const nextSubjects = rawCanonicalSubjects.map((sub) => ({
      ...sub,
      priority: existingPriorityByKey.get(sub.subjectKey) ?? sub.priority,
    }));

    await updateProfileDraft({
      examinations: nextExams,
      subjects: nextSubjects,
    });
  }

  async function handleToggleSubjectFromModal(
    subject: StudentSubject,
    isSelected: boolean,
  ) {
    let nextSubjects: StudentSubject[];
    if (isSelected) {
      if (
        subjects.some(
          (s) =>
            s.subjectKey.toLowerCase() === subject.subjectKey.toLowerCase() ||
            s.name.toLowerCase() === subject.name.toLowerCase(),
        )
      ) {
        return;
      }
      nextSubjects = [...subjects, subject];
    } else {
      nextSubjects = subjects.filter(
        (s) =>
          s.subjectKey.toLowerCase() !== subject.subjectKey.toLowerCase() &&
          s.id !== subject.id,
      );
    }
    await updateProfileDraft({ subjects: nextSubjects });
  }

  async function handleRemoveSubject(subjectId: string) {
    const nextSubjects = subjects.filter((s) => s.id !== subjectId);
    await updateProfileDraft({ subjects: nextSubjects });
  }

  async function toggleExploringOptions() {
    const nextExploring = !isExploring;
    const nextSubjects =
      nextExploring && selectedExams.length === 0
        ? getSuggestedSubjectsForExam('ssc_cgl', 'ssc')
        : subjects;
    await updateProfileDraft({
      exploringExaminations: nextExploring,
      subjects: nextSubjects,
      goals: {
        ...profile.goals,
        customGoalNote:
          profile.goals.customGoalNote?.trim() ||
          'Build consistent daily study habits',
      },
    });
  }

  async function handleCycleSubjectPriority(subjectId: string) {
    const nextSubjects = subjects.map((sub) => {
      if (sub.id !== subjectId) return sub;
      const currentIdx = PRIORITY_CYCLE.indexOf(sub.priority);
      const nextPriority =
        PRIORITY_CYCLE[(currentIdx + 1) % PRIORITY_CYCLE.length] ?? 'high';
      return {
        ...sub,
        priority: nextPriority,
      };
    });
    await updateProfileDraft({ subjects: nextSubjects });
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleCategories =
    activeCategory === 'all'
      ? EXAM_CATEGORIES
      : EXAM_CATEGORIES.filter((c) => c.key === activeCategory);

  const activeGoalNote =
    profile.goals.customGoalNote?.trim() ||
    (selectedExams[0]
      ? getDefaultGoalNoteForExam(selectedExams[0].name)
      : 'Build consistent daily study habits');

  return (
    <div
      className="flex flex-col gap-3"
      data-testid="onboarding-step-examinations"
    >
      {/* Step Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <span>Step 2 · {t('onboarding.step2.navTitle')}</span>
        </div>
        <h1 className="font-heading text-xl font-extrabold tracking-tight text-balance sm:text-2xl">
          {t('onboarding.step2.heading')}
        </h1>
        <p className="text-sm text-foreground-soft">
          {t('onboarding.step2.subheading')}
        </p>
      </div>

      {/* Search Bar & Category Filter */}
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle"
          />
          <Input
            type="search"
            aria-label="Search examinations"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('onboarding.step2.searchPlaceholder')}
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter exam categories"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5"
          >
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                activeCategory === 'all'
                  ? 'bg-primary text-background'
                  : 'text-foreground-soft hover:text-foreground',
              )}
            >
              All Exams
            </button>
            {EXAM_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                  activeCategory === cat.key
                    ? 'bg-primary text-background'
                    : 'text-foreground-soft hover:text-foreground',
                )}
              >
                {t(cat.labelKey)}
              </button>
            ))}
          </div>

          <span className="text-xs font-semibold text-foreground-soft numeric-tabular">
            {t('onboarding.step2.selectedCount').replace(
              '{count}',
              String(selectedExams.length),
            )}
          </span>
        </div>

        {/* Selected Examinations Removable Chips Bar */}
        {selectedExams.length > 0 && (
          <div
            data-testid="selected-exam-chips"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Selected:
            </span>
            {selectedExams.map((exam) => (
              <span
                key={exam.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-surface px-2.5 py-1 text-xs font-semibold text-foreground shadow-2xs"
              >
                <span>{exam.name}</span>
                <button
                  type="button"
                  onClick={() => void removeExamById(exam.id)}
                  aria-label={`${t('onboarding.step2.removeExam')} ${exam.name}`}
                  className="rounded-sm p-0.5 text-foreground-soft hover:bg-danger/10 hover:text-danger"
                >
                  <X aria-hidden="true" className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Selectable Exam Cards by Category */}
      <div className="flex flex-col gap-3">
        {visibleCategories.map((category) => {
          const examsInCategory = EXAM_CATALOG.filter((item) => {
            if (item.examKey === 'custom_exam_option') return false;
            if (item.category !== category.key) return false;
            if (!normalizedQuery) return true;
            const translatedName = (t(item.nameKey) || item.defaultName).toLowerCase();
            const translatedDesc = (t(item.descriptionKey) || '').toLowerCase();
            return (
              item.defaultName.toLowerCase().includes(normalizedQuery) ||
              translatedName.includes(normalizedQuery) ||
              translatedDesc.includes(normalizedQuery)
            );
          });

          if (examsInCategory.length === 0) {
            return null;
          }

          return (
            <section key={category.key} className="flex flex-col gap-3">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {t(category.labelKey)}
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {examsInCategory.map((item) => {
                  const selected = isExamSelected(item.examKey);
                  const examName = t(item.nameKey) || item.defaultName;
                  const examDesc = t(item.descriptionKey) || '';
                  return (
                    <button
                      key={item.examKey}
                      type="button"
                      onClick={() => void toggleCatalogExam(item)}
                      aria-pressed={selected}
                      className={cn(
                        'flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition-all',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                        selected
                          ? 'border-primary bg-primary/15 text-foreground shadow-card'
                          : 'border-border bg-surface hover:bg-surface-hover text-foreground',
                      )}
                    >
                      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                        <span className="text-sm font-bold text-foreground">
                          {examName}
                        </span>
                        {examDesc && (
                          <span className="text-xs text-foreground-soft line-clamp-2">
                            {examDesc}
                          </span>
                        )}
                      </div>
                      <span
                        className={cn(
                          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border',
                          selected
                            ? 'border-primary bg-primary text-background'
                            : 'border-border-input bg-surface',
                        )}
                      >
                        {selected && (
                          <Check
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={3}
                          />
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

      {/* Exploring My Options / Multi-Exam Preparation Card */}
      <button
        type="button"
        onClick={() => void toggleExploringOptions()}
        aria-pressed={isExploring}
        className={cn(
          'flex w-full items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors',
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
          {isExploring && (
            <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
          )}
        </span>
      </button>

      {/* Automatic Central Subject Catalogue & Default Goal Card */}
      {(selectedExams.length > 0 || isExploring || subjects.length > 0) && (
        <Card
          variant="highlighted"
          data-testid="step2-suggested-subjects"
          className="border-primary/30"
        >
          <CardContent className="flex flex-col gap-3 p-3 sm:p-4">
            {/* Central Catalogue Subjects Header */}
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <BookOpen aria-hidden="true" className="size-4" />
                  </span>
                  <h2 className="font-heading text-base font-bold text-foreground">
                    {t('onboarding.step2.suggestedSubjectsTitle')} (
                    {subjects.length})
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  <Sparkles aria-hidden="true" className="size-3" />
                  Central Exam Syllabus Mapped
                </span>
              </div>
              <p className="text-xs text-foreground-soft sm:text-sm">
                {t('onboarding.step2.suggestedSubjectsNote')}
              </p>
            </div>

            {/* Central Subject Pills (Read-only from central catalogue; click to cycle focus priority) */}
            <div className="flex flex-wrap items-center gap-2">
              {subjects.map((sub) => {
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === sub.colorKey) ??
                  SUBJECT_COLORS[0];
                return (
                  <div
                    key={sub.id}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border pl-2.5 pr-1.5 py-1 text-xs font-semibold shadow-2xs transition-all',
                      colorMeta.badgeClass,
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => void handleCycleSubjectPriority(sub.id)}
                      title="Click to adjust study focus priority (High / Medium / Low)"
                      className="inline-flex items-center gap-1.5 transition-transform active:scale-95 text-left"
                    >
                      <OnboardingIcon
                        iconKey={sub.iconKey}
                        className="size-3.5"
                      />
                      <span>{sub.name}</span>
                      <span className="rounded bg-background/60 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-foreground-soft font-bold">
                        {sub.priority}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleRemoveSubject(sub.id);
                      }}
                      aria-label={`${t('onboarding.step2.removeSubject')} ${sub.name}`}
                      className="rounded-md p-1 text-foreground-soft hover:bg-danger/10 hover:text-danger transition-colors"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                );
              })}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddSubjectModalOpen(true)}
                className="gap-1.5 rounded-lg border-dashed border-primary/50 text-xs font-bold text-primary hover:bg-primary/10"
              >
                <Plus className="size-3.5" />
                {t('onboarding.step2.addMoreSubjects')}
              </Button>
            </div>

            {/* Automatic Main Goal Preview & Optional Edit */}
            <div
              data-testid="step2-default-goal"
              className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target aria-hidden="true" className="size-4 text-primary" />
                  <span className="font-heading text-xs font-bold uppercase tracking-wider text-foreground-soft">
                    {t('onboarding.step2.goalTitle')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingGoal((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <Edit3 aria-hidden="true" className="size-3.5" />
                  <span>{t('onboarding.step2.editGoalBtn')}</span>
                </button>
              </div>

              {editingGoal ? (
                <Input
                  aria-label={t('onboarding.step2.goalTitle')}
                  value={profile.goals.customGoalNote ?? activeGoalNote}
                  onChange={(e) =>
                    void updateProfileDraft({
                      goals: {
                        ...profile.goals,
                        customGoalNote: e.target.value,
                      },
                    })
                  }
                  placeholder={t('onboarding.step7.customGoalPlaceholder')}
                />
              ) : (
                <p className="font-heading text-sm font-bold text-foreground sm:text-base">
                  {activeGoalNote}
                </p>
              )}
              <p className="text-xs text-foreground-subtle">
                {t('onboarding.step2.goalHint')}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selected Exams Target Year Quick Selector */}
      {selectedExams.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-3 p-3 sm:p-4">
            <h2 className="font-heading text-sm font-bold text-foreground">
              {t('onboarding.step2.examDetailsHeading')}
            </h2>
            <div className="flex flex-col gap-2.5">
              {selectedExams.map((exam) => (
                <div
                  key={exam.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-elevated px-3.5 py-2.5"
                >
                  <span className="font-heading text-sm font-bold text-foreground">
                    {exam.name}
                  </span>
                  <div className="flex items-center gap-2.5">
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
                          targetYear: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                      className="h-8 rounded-md border border-border-input bg-surface px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      <option value="">
                        {t('onboarding.step2.yearUnsure')}
                      </option>
                      {TARGET_YEAR_OPTIONS.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Optional Exam Catalogue Request Note (does NOT create fake custom subjects) */}
      <Card data-testid="step2-catalog-request-card">
        <CardContent className="flex flex-col gap-2.5 p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <MessageSquarePlus
              aria-hidden="true"
              className="size-4 text-primary"
            />
            <Label htmlFor="catalog-request-input" className="text-xs font-bold">
              Exam not listed in the catalogue yet? Request it for our content team (optional)
            </Label>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="catalog-request-input"
              data-testid="step2-catalog-request"
              aria-label="Request an examination for the central catalogue"
              value={profile.catalogRequestNote ?? ''}
              onChange={(e) => {
                setRequestSaved(false);
                void updateProfileDraft({
                  catalogRequestNote: e.target.value,
                });
              }}
              placeholder="e.g. Bihar SSC Inter Level, DSSSB TGT, EPFO EO/AO..."
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setRequestSaved(true)}
            >
              {requestSaved ? 'Request Noted' : 'Save Note'}
            </Button>
          </div>
          <p className="text-xs text-foreground-subtle">
            Subjects, syllabus topics, and 4-option MCQs are curated centrally so your practice workspace always has complete learning notes and verified questions.
          </p>
        </CardContent>
      </Card>

      {/* Step Footer */}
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
          trailingIcon={<ArrowRight className="size-4" />}
          onClick={() => void advanceStep(undefined, 'examinations')}
        >
          {t('onboarding.nav.continue')}
        </Button>
      </div>

      <AddSubjectsModal
        open={isAddSubjectModalOpen}
        onOpenChange={setIsAddSubjectModalOpen}
        currentSubjects={subjects}
        activeExamIds={selectedExams.map((e) => e.id)}
        onToggleSubject={handleToggleSubjectFromModal}
      />
    </div>
  );
}
