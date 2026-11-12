import { useState } from 'react';
import {
  AlertTriangle,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import {
  getDefaultCoreSubjects,
  isDeprecatedLegacySubjectName,
  resolveCanonicalBuiltInSubject,
  SUBJECT_COLORS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import type {
  StudentOnboardingProfile,
  SubjectCategoryKey,
  SubjectColorKey,
  SubjectDifficulty,
  SubjectPriority,
} from '@/types/onboarding';
import type {
  SubjectDeletionImpact,
  SubjectWithMetrics,
} from '@/types/subjects';

export interface TimetableTopicOption {
  id: string;
  name: string;
}

export interface TimetableSubjectOption {
  id: string;
  name: string;
  category: SubjectCategoryKey;
  iconKey: string;
  colorKey: SubjectColorKey;
  priority: SubjectPriority;
  difficulty: SubjectDifficulty;
  isCustom: boolean;
  isActive: boolean;
  topics: TimetableTopicOption[];
}

export interface SubjectVisualStyle {
  colorKey: SubjectColorKey;
  iconKey: string;
  /** Soft pastel card gradient in Light mode, rich controlled surface in Dark mode */
  cardClass: string;
  /** Selected state ring and elevated border */
  activeCardClass: string;
  /** Icon container surface */
  iconBadgeClass: string;
  /** Solid accent dot / bar */
  dotClass: string;
  /** Soft pill badge */
  pillClass: string;
  /** Left timeline accent border */
  timelineAccentBorder: string;
}

const VISUAL_STYLES_BY_COLOR: Record<
  SubjectColorKey,
  Omit<SubjectVisualStyle, 'colorKey' | 'iconKey'>
> = {
  sky: {
    cardClass:
      'bg-gradient-to-br from-sky-50 via-blue-50/70 to-white border-sky-200/80 text-sky-950 hover:border-sky-300 dark:from-[#111C35] dark:via-[#111A2D] dark:to-[#151F36] dark:border-sky-500/30 dark:text-sky-100 dark:hover:border-sky-400/50',
    activeCardClass:
      'ring-2 ring-sky-500 border-sky-500 shadow-md shadow-sky-500/10 dark:ring-sky-400 dark:border-sky-400',
    iconBadgeClass:
      'bg-sky-500/15 text-sky-700 border border-sky-300/60 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/30',
    dotClass: 'bg-sky-500 dark:bg-sky-400',
    pillClass:
      'bg-sky-100/90 text-sky-800 border-sky-200 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-500/35',
    timelineAccentBorder: 'border-l-sky-500 dark:border-l-sky-400',
  },
  violet: {
    cardClass:
      'bg-gradient-to-br from-violet-50 via-purple-50/70 to-white border-violet-200/80 text-violet-950 hover:border-violet-300 dark:from-[#1B1638] dark:via-[#14182E] dark:to-[#151F36] dark:border-violet-500/30 dark:text-violet-100 dark:hover:border-violet-400/50',
    activeCardClass:
      'ring-2 ring-violet-500 border-violet-500 shadow-md shadow-violet-500/10 dark:ring-violet-400 dark:border-violet-400',
    iconBadgeClass:
      'bg-violet-500/15 text-violet-700 border border-violet-300/60 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-400/30',
    dotClass: 'bg-violet-500 dark:bg-violet-400',
    pillClass:
      'bg-violet-100/90 text-violet-800 border-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-500/35',
    timelineAccentBorder: 'border-l-violet-500 dark:border-l-violet-400',
  },
  rose: {
    cardClass:
      'bg-gradient-to-br from-rose-50 via-pink-50/70 to-white border-rose-200/80 text-rose-950 hover:border-rose-300 dark:from-[#26152B] dark:via-[#16182C] dark:to-[#151F36] dark:border-rose-500/30 dark:text-rose-100 dark:hover:border-rose-400/50',
    activeCardClass:
      'ring-2 ring-rose-500 border-rose-500 shadow-md shadow-rose-500/10 dark:ring-rose-400 dark:border-rose-400',
    iconBadgeClass:
      'bg-rose-500/15 text-rose-700 border border-rose-300/60 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-400/30',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    pillClass:
      'bg-rose-100/90 text-rose-800 border-rose-200 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-500/35',
    timelineAccentBorder: 'border-l-rose-500 dark:border-l-rose-400',
  },
  amber: {
    cardClass:
      'bg-gradient-to-br from-amber-50 via-orange-50/70 to-white border-amber-200/80 text-amber-950 hover:border-amber-300 dark:from-[#251C19] dark:via-[#151A2D] dark:to-[#151F36] dark:border-amber-500/30 dark:text-amber-100 dark:hover:border-amber-400/50',
    activeCardClass:
      'ring-2 ring-amber-500 border-amber-500 shadow-md shadow-amber-500/10 dark:ring-amber-400 dark:border-amber-400',
    iconBadgeClass:
      'bg-amber-500/15 text-amber-700 border border-amber-300/60 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/30',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    pillClass:
      'bg-amber-100/90 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/35',
    timelineAccentBorder: 'border-l-amber-500 dark:border-l-amber-400',
  },
  mint: {
    cardClass:
      'bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white border-emerald-200/80 text-emerald-950 hover:border-emerald-300 dark:from-[#102429] dark:via-[#111A2D] dark:to-[#151F36] dark:border-emerald-500/30 dark:text-emerald-100 dark:hover:border-emerald-400/50',
    activeCardClass:
      'ring-2 ring-emerald-500 border-emerald-500 shadow-md shadow-emerald-500/10 dark:ring-emerald-400 dark:border-emerald-400',
    iconBadgeClass:
      'bg-emerald-500/15 text-emerald-700 border border-emerald-300/60 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/30',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    pillClass:
      'bg-emerald-100/90 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/35',
    timelineAccentBorder: 'border-l-emerald-500 dark:border-l-emerald-400',
  },
  pink: {
    cardClass:
      'bg-gradient-to-br from-fuchsia-50 via-pink-50/70 to-white border-pink-200/80 text-pink-950 hover:border-pink-300 dark:from-[#241631] dark:via-[#151A2D] dark:to-[#151F36] dark:border-pink-500/30 dark:text-pink-100 dark:hover:border-pink-400/50',
    activeCardClass:
      'ring-2 ring-pink-500 border-pink-500 shadow-md shadow-pink-500/10 dark:ring-pink-400 dark:border-pink-400',
    iconBadgeClass:
      'bg-pink-500/15 text-pink-700 border border-pink-300/60 dark:bg-pink-500/20 dark:text-pink-300 dark:border-pink-400/30',
    dotClass: 'bg-pink-500 dark:bg-pink-400',
    pillClass:
      'bg-pink-100/90 text-pink-800 border-pink-200 dark:bg-pink-500/20 dark:text-pink-200 dark:border-pink-500/35',
    timelineAccentBorder: 'border-l-pink-500 dark:border-l-pink-400',
  },
};

/**
 * Infers a meaningful subject icon and colour key from the subject's name and metadata,
 * avoiding generic sparkle icons and ensuring distinct, student-friendly colors.
 */
export function resolveSubjectVisualTheme(
  subject?: {
    name?: string;
    colorKey?: SubjectColorKey;
    iconKey?: string;
  } | null,
  fallbackColorKey?: SubjectColorKey,
): SubjectVisualStyle {
  const nameLower = (subject?.name ?? '').toLowerCase();

  let inferredColor: SubjectColorKey =
    subject?.colorKey || fallbackColorKey || 'sky';
  let inferredIcon = subject?.iconKey || 'book-open';

  if (nameLower.includes('speed math')) {
    if (!subject?.colorKey) inferredColor = 'amber';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'zap';
  } else if (
    nameLower.includes('quant') ||
    nameLower.includes('math') ||
    nameLower.includes('arithmetic') ||
    nameLower.includes('algebra') ||
    nameLower.includes('geometry') ||
    nameLower.includes('calcul') ||
    nameLower.includes('number') ||
    nameLower.includes('data interpretation')
  ) {
    if (!subject?.colorKey) inferredColor = 'sky';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'calculator';
  } else if (
    nameLower.includes('verbal reasoning') ||
    nameLower.includes('reason') ||
    nameLower.includes('logic') ||
    nameLower.includes('intelligence') ||
    nameLower.includes('puzzle') ||
    nameLower.includes('aptitude')
  ) {
    if (!subject?.colorKey) inferredColor = 'violet';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'brain';
  } else if (nameLower.includes('professional')) {
    if (!subject?.colorKey) inferredColor = 'pink';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'briefcase';
  } else if (
    nameLower.includes('english') ||
    nameLower.includes('hindi') ||
    nameLower.includes('comprehension') ||
    nameLower.includes('grammar') ||
    nameLower.includes('vocab') ||
    nameLower.includes('language')
  ) {
    if (!subject?.colorKey) inferredColor = 'rose';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'book-open';
  } else if (
    nameLower.includes('general awareness') ||
    nameLower.includes('current affairs') ||
    nameLower.includes('general studies') ||
    nameLower.includes('general knowledge') ||
    nameLower.includes('gk') ||
    nameLower.includes('economy') ||
    nameLower.includes('banking') ||
    nameLower.includes('geography')
  ) {
    if (!subject?.colorKey) inferredColor = 'mint';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'globe';
  } else if (
    nameLower.includes('computer') ||
    nameLower.includes('coding') ||
    nameLower.includes('programming') ||
    nameLower.includes('digital') ||
    nameLower.includes('information tech')
  ) {
    if (!subject?.colorKey) inferredColor = 'sky';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'laptop';
  } else if (
    nameLower.includes('science') ||
    nameLower.includes('physics') ||
    nameLower.includes('chemistry') ||
    nameLower.includes('biology') ||
    nameLower.includes('electro') ||
    nameLower.includes('environment')
  ) {
    if (!subject?.colorKey) inferredColor = 'mint';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'zap';
  } else if (
    nameLower.includes('history') ||
    nameLower.includes('polity') ||
    nameLower.includes('ethics') ||
    nameLower.includes('civics')
  ) {
    if (!subject?.colorKey) inferredColor = 'pink';
    if (!subject?.iconKey || subject.iconKey === 'sparkles')
      inferredIcon = 'landmark';
  } else if (inferredIcon === 'sparkles') {
    inferredIcon = 'book-open';
  }

  const palette =
    VISUAL_STYLES_BY_COLOR[inferredColor] ?? VISUAL_STYLES_BY_COLOR.sky;

  return {
    colorKey: inferredColor,
    iconKey: inferredIcon,
    ...palette,
  };
}

/**
 * Returns the student's active, deduplicated subjects.
 * Filters out deleted/inactive (`isActive === false`) subjects and falls back
 * to the 7 canonical built-in core subjects if no saved subjects exist.
 */
export function resolveActiveTimetableSubjects(
  subjectsWithMetrics?: SubjectWithMetrics[] | null,
  profile?: StudentOnboardingProfile | null,
): TimetableSubjectOption[] {
  const seenNames = new Set<string>();
  const deduplicated: TimetableSubjectOption[] = [];

  if (Array.isArray(subjectsWithMetrics)) {
    for (const item of subjectsWithMetrics) {
      const subj = item.subject;
      if (!subj || subj.isActive === false) continue;

      // Normalize built-in legacy names to canonical core subject if needed
      const canonical = !subj.isCustom
        ? resolveCanonicalBuiltInSubject(subj.name, subj.subjectKey)
        : undefined;
      const effectiveName = canonical ? canonical.name : subj.name.trim();
      const key = effectiveName.toLowerCase();
      if (!key || seenNames.has(key)) continue;
      seenNames.add(key);

      const visual = resolveSubjectVisualTheme({
        name: effectiveName,
        colorKey: canonical ? canonical.colorKey : subj.colorKey,
        iconKey: canonical ? canonical.iconKey : subj.iconKey,
      });
      deduplicated.push({
        id: subj.id,
        name: effectiveName,
        category: subj.category,
        iconKey: visual.iconKey,
        colorKey: visual.colorKey,
        priority: subj.priority ?? 'medium',
        difficulty: subj.difficulty ?? 'medium',
        isCustom: Boolean(subj.isCustom),
        isActive: true,
        topics: (item.topics ?? []).map((tp) => ({
          id: tp.id,
          name: tp.name,
        })),
      });
    }
  }

  if (deduplicated.length > 0) {
    return deduplicated;
  }

  // Fallback 1: Onboarding profile subjects (consolidating legacy built-ins)
  const profileSubjects = (profile?.subjects ?? []).filter(
    (s) => s.isActive !== false,
  );
  for (const subj of profileSubjects) {
    const canonical =
      !subj.isCustom && isDeprecatedLegacySubjectName(subj.name)
        ? resolveCanonicalBuiltInSubject(subj.name, subj.id)
        : undefined;
    const effectiveName = canonical ? canonical.name : subj.name.trim();
    const key = effectiveName.toLowerCase();
    if (!key || seenNames.has(key)) continue;
    seenNames.add(key);
    const visual = resolveSubjectVisualTheme({
      name: effectiveName,
      colorKey: canonical ? canonical.colorKey : subj.colorKey,
      iconKey: canonical ? canonical.iconKey : subj.iconKey,
    });
    deduplicated.push({
      id: canonical ? canonical.id : subj.id,
      name: effectiveName,
      category: subj.category ?? 'competitive',
      iconKey: visual.iconKey,
      colorKey: visual.colorKey,
      priority: subj.priority ?? 'medium',
      difficulty: subj.difficulty ?? 'medium',
      isCustom: Boolean(subj.isCustom),
      isActive: true,
      topics: [],
    });
  }

  if (deduplicated.length > 0) {
    return deduplicated;
  }

  // Fallback 2: The 7 canonical core subjects
  const coreDefaults = getDefaultCoreSubjects();
  return coreDefaults.map((item) => {
    const visual = resolveSubjectVisualTheme(item);
    return {
      id: item.id,
      name: item.name,
      category: item.category ?? 'competitive',
      iconKey: visual.iconKey,
      colorKey: visual.colorKey,
      priority: item.priority ?? 'medium',
      difficulty: item.difficulty ?? 'medium',
      isCustom: false,
      isActive: true,
      topics: [],
    };
  });
}

interface TimetableSubjectGridProps {
  subjects: TimetableSubjectOption[];
  subjectFilter: string;
  onSelectSubjectFilter: (subjectId: string) => void;
  onQuickScheduleSubject: (subjectId: string) => void;
  plannedMinutesBySubject?: Record<string, number>;
  onCreateSubject?: (input: {
    name: string;
    colorKey?: SubjectColorKey;
  }) => Promise<void> | void;
  onUpdateSubject?: (input: {
    id: string;
    name: string;
    colorKey?: SubjectColorKey;
  }) => Promise<void> | void;
  onDeleteSubject?: (subjectId: string) => Promise<void> | void;
  onGetDeleteImpact?: (
    subjectId: string,
  ) => Promise<SubjectDeletionImpact> | SubjectDeletionImpact;
}

function formatCompactMinutes(minutes: number): string {
  if (!minutes || minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function TimetableSubjectGrid({
  subjects,
  subjectFilter,
  onSelectSubjectFilter,
  onQuickScheduleSubject,
  plannedMinutesBySubject = {},
  onCreateSubject,
  onUpdateSubject,
  onDeleteSubject,
  onGetDeleteImpact,
}: TimetableSubjectGridProps) {
  const { t } = useTranslation();

  // Add / Edit Custom Subject Modal state
  const [subjectDialog, setSubjectDialog] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    subjectId?: string;
    name: string;
    colorKey: SubjectColorKey;
  }>({
    open: false,
    mode: 'create',
    name: '',
    colorKey: 'sky',
  });
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [isSavingSubject, setIsSavingSubject] = useState(false);

  // Delete Custom Subject Confirmation Modal state
  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    open: boolean;
    subject: TimetableSubjectOption | null;
    impact: SubjectDeletionImpact | null;
    isDeleting: boolean;
  }>({
    open: false,
    subject: null,
    impact: null,
    isDeleting: false,
  });

  const handleOpenAddSubject = () => {
    setSubjectError(null);
    setSubjectDialog({
      open: true,
      mode: 'create',
      name: '',
      colorKey: 'sky',
    });
  };

  const handleOpenEditSubject = (subject: TimetableSubjectOption) => {
    setSubjectError(null);
    setSubjectDialog({
      open: true,
      mode: 'edit',
      subjectId: subject.id,
      name: subject.name,
      colorKey: subject.colorKey,
    });
  };

  const handleOpenDeleteSubject = async (subject: TimetableSubjectOption) => {
    let impact: SubjectDeletionImpact | null = null;
    if (onGetDeleteImpact) {
      impact = await onGetDeleteImpact(subject.id);
    }
    setDeleteConfirmState({
      open: true,
      subject,
      impact,
      isDeleting: false,
    });
  };

  const handleSubjectFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubjectError(null);

    const trimmedName = subjectDialog.name.trim();
    if (!trimmedName) {
      setSubjectError(t('timetable.subject.errorEmpty'));
      return;
    }

    const normalizedName = trimmedName.toLowerCase();
    const isDuplicate = subjects.some(
      (s) =>
        s.id !== subjectDialog.subjectId &&
        s.name.trim().toLowerCase() === normalizedName,
    );
    if (isDuplicate) {
      setSubjectError(t('timetable.subject.errorDuplicate'));
      return;
    }

    setIsSavingSubject(true);
    try {
      if (subjectDialog.mode === 'edit' && subjectDialog.subjectId) {
        await onUpdateSubject?.({
          id: subjectDialog.subjectId,
          name: trimmedName,
          colorKey: subjectDialog.colorKey,
        });
      } else {
        await onCreateSubject?.({
          name: trimmedName,
          colorKey: subjectDialog.colorKey,
        });
      }
      setSubjectDialog((prev) => ({ ...prev, open: false }));
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : t('timetable.subject.errorDuplicate');
      setSubjectError(msg);
    } finally {
      setIsSavingSubject(false);
    }
  };

  const handleConfirmDeleteSubject = async () => {
    const target = deleteConfirmState.subject;
    if (!target || !onDeleteSubject) return;

    setDeleteConfirmState((prev) => ({ ...prev, isDeleting: true }));
    try {
      await onDeleteSubject(target.id);
      setDeleteConfirmState({
        open: false,
        subject: null,
        impact: null,
        isDeleting: false,
      });
    } finally {
      setDeleteConfirmState((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  return (
    <section
      aria-label={t('timetable.page.chooseSubjectHeading')}
      data-testid="timetable-subject-cards"
      className="rounded-2xl border border-border/80 bg-surface/98 p-3.5 shadow-xs sm:p-4 dark:bg-[#111A2D]/95"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {t('timetable.page.chooseSubjectHeading')}
          </h2>
          <p className="text-xs text-foreground-muted">
            {t('timetable.page.chooseSubjectSubtitle')}
          </p>
        </div>

        {subjectFilter !== 'all' ? (
          <button
            type="button"
            onClick={() => onSelectSubjectFilter('all')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-surface-elevated"
          >
            <X className="size-3" />
            <span>Show all</span>
          </button>
        ) : null}

        {/* Accessible select kept in sync for keyboard & assistive tech */}
        <div className="sr-only">
          <label htmlFor="timetable-subject-filter-select">
            {t('timetable.page.filterBySubject')}
          </label>
          <select
            id="timetable-subject-filter-select"
            aria-label={t('timetable.page.filterBySubject')}
            data-testid="timetable-subject-filter"
            value={subjectFilter}
            onChange={(e) => onSelectSubjectFilter(e.target.value)}
          >
            <option value="all">{t('timetable.page.allSubjects')}</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {/* "+ Add Subject" button styled with white background and dark thick border */}
        {onCreateSubject ? (
          <button
            type="button"
            onClick={handleOpenAddSubject}
            data-testid="timetable-add-subject-button"
            className={cn(
              'group relative flex items-center gap-2.5 rounded-xl border-2 border-slate-900 bg-white p-2.5 text-left text-slate-900 shadow-xs transition-all hover:bg-slate-50 hover:shadow-sm active:scale-[0.98] motion-reduce:transition-none dark:border-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
            )}
          >
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border-2 border-slate-900 bg-slate-100 text-slate-900 shadow-2xs dark:border-slate-100 dark:bg-slate-800 dark:text-slate-100">
              <Plus className="size-4 stroke-[2.5]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-extrabold sm:text-sm">
                + Add Subject
              </p>
              <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                New Subject
              </p>
            </div>
          </button>
        ) : null}

        {/* Student's active subjects */}
        {subjects.map((subject) => {
          const visual = resolveSubjectVisualTheme(subject);
          const isSelected = subjectFilter === subject.id;
          const plannedMin = plannedMinutesBySubject[subject.id] ?? 0;
          const formattedPlanned = formatCompactMinutes(plannedMin);

          return (
            <div
              key={subject.id}
              data-testid={`timetable-subject-card-${subject.id}`}
              className={cn(
                'group relative flex items-center justify-between gap-1.5 rounded-xl border p-2.5 transition-all motion-reduce:transition-none',
                visual.cardClass,
                isSelected && visual.activeCardClass,
              )}
            >
              <button
                type="button"
                onClick={() =>
                  onSelectSubjectFilter(isSelected ? 'all' : subject.id)
                }
                aria-pressed={isSelected}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus:outline-none"
              >
                <span
                  className={cn(
                    'inline-flex size-9 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 motion-reduce:transition-none',
                    visual.iconBadgeClass,
                  )}
                >
                  <OnboardingIcon iconKey={visual.iconKey} className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold leading-tight sm:text-sm">
                    {subject.name}
                  </p>
                  {formattedPlanned ? (
                    <p className="mt-0.5 truncate text-[11px] font-medium opacity-80">
                      {t('timetable.calendar.plannedBadge', {
                        duration: formattedPlanned,
                      })}
                    </p>
                  ) : (
                    <p className="mt-0.5 truncate text-[11px] opacity-65">
                      {subject.topics?.length
                        ? `${subject.topics.length} topics`
                        : t('timetable.sessionType.study')}
                    </p>
                  )}
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                {subject.isCustom && onUpdateSubject ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditSubject(subject);
                    }}
                    aria-label={t('timetable.subject.editAction', {
                      subject: subject.name,
                    })}
                    title={t('timetable.subject.editAction', {
                      subject: subject.name,
                    })}
                    data-testid={`timetable-subject-edit-${subject.id}`}
                    className="inline-flex size-6 items-center justify-center rounded-md opacity-70 transition-opacity hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                  >
                    <Pencil className="size-3" />
                  </button>
                ) : null}

                {subject.isCustom && onDeleteSubject ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleOpenDeleteSubject(subject);
                    }}
                    aria-label={t('timetable.subject.removeAction', {
                      subject: subject.name,
                    })}
                    title={t('timetable.subject.removeAction', {
                      subject: subject.name,
                    })}
                    data-testid={`timetable-subject-delete-${subject.id}`}
                    className="inline-flex size-6 items-center justify-center rounded-md text-danger opacity-70 transition-opacity hover:bg-danger/10 hover:opacity-100"
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickScheduleSubject(subject.id);
                  }}
                  aria-label={t('timetable.page.quickAddForSubject', {
                    subject: subject.name,
                  })}
                  title={t('timetable.page.quickAddForSubject', {
                    subject: subject.name,
                  })}
                  data-testid={`timetable-subject-quick-add-${subject.id}`}
                  className={cn(
                    'inline-flex size-7 shrink-0 items-center justify-center rounded-lg opacity-85 transition-all hover:opacity-100 hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none',
                    visual.iconBadgeClass,
                  )}
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Custom Subject Modal */}
      {subjectDialog.open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="timetable-subject-dialog-title"
          data-testid="timetable-subject-dialog"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border-strong bg-surface bg-white/98 text-foreground shadow-raised dark:border-slate-700 dark:bg-[#111A2D]">
            <div className="flex items-start justify-between gap-3 border-b border-border bg-gradient-to-r from-indigo-50/95 via-sky-50/70 to-white px-5 py-4 dark:from-[#162240] dark:via-[#121C34] dark:to-[#111A2D]">
              <div>
                <h3
                  id="timetable-subject-dialog-title"
                  className="text-base font-bold text-foreground"
                >
                  {subjectDialog.mode === 'edit'
                    ? t('timetable.subject.editDialogTitle')
                    : t('timetable.subject.addDialogTitle')}
                </h3>
                <p className="mt-0.5 text-xs text-foreground-soft">
                  {t('timetable.subject.dialogSubtitle')}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() =>
                  setSubjectDialog((prev) => ({ ...prev, open: false }))
                }
                aria-label={t('ui.close')}
                className="size-7 rounded-full"
              >
                <X className="size-4" />
              </Button>
            </div>

            <form
              onSubmit={handleSubjectFormSubmit}
              className="space-y-4 px-5 py-4"
            >
              {subjectError ? (
                <div
                  role="alert"
                  data-testid="custom-subject-error"
                  className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
                >
                  {subjectError}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label
                  htmlFor="custom-subject-name"
                  className="text-xs font-semibold text-foreground"
                >
                  {t('timetable.subject.nameLabel')}
                </Label>
                <Input
                  id="custom-subject-name"
                  value={subjectDialog.name}
                  onChange={(e) =>
                    setSubjectDialog((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder={t('timetable.subject.namePlaceholder')}
                  data-testid="custom-subject-name-input"
                  autoFocus
                  className="rounded-xl border-border-strong bg-surface-elevated text-foreground dark:bg-[#0B1222]"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {t('timetable.dialog.colorLabel')}
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  {SUBJECT_COLORS.map((swatch) => {
                    const active = subjectDialog.colorKey === swatch.key;
                    return (
                      <button
                        key={swatch.key}
                        type="button"
                        onClick={() =>
                          setSubjectDialog((prev) => ({
                            ...prev,
                            colorKey: swatch.key,
                          }))
                        }
                        data-testid={`custom-subject-color-${swatch.key}`}
                        className={cn(
                          'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all',
                          swatch.badgeClass,
                          active
                            ? 'ring-2 ring-primary ring-offset-1'
                            : 'opacity-75 hover:opacity-100',
                        )}
                      >
                        <span
                          className={cn('size-2 rounded-full', swatch.swatchClass)}
                        />
                        <span className="capitalize">{swatch.key}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSubjectDialog((prev) => ({ ...prev, open: false }))
                  }
                >
                  {t('timetable.dialog.cancel')}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingSubject}
                  data-testid="custom-subject-save-button"
                  className="rounded-xl px-4 font-semibold"
                >
                  {subjectDialog.mode === 'edit'
                    ? t('timetable.subject.saveEdit')
                    : t('timetable.subject.saveAdd')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Custom Subject Confirmation Modal */}
      {deleteConfirmState.open && deleteConfirmState.subject ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="timetable-subject-delete-dialog-title"
          data-testid="timetable-subject-delete-dialog"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border-strong bg-surface bg-white/98 p-5 text-foreground shadow-raised dark:border-slate-700 dark:bg-[#111A2D]">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="size-5" />
              </span>
              <div className="space-y-1.5">
                <h3
                  id="timetable-subject-delete-dialog-title"
                  className="text-base font-bold text-foreground"
                >
                  {t('timetable.subject.deleteDialogTitle')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('timetable.subject.deleteDialogSubtitle', {
                    subject: deleteConfirmState.subject.name,
                  })}
                </p>
                <p
                  className="rounded-xl border border-border bg-surface-muted p-2.5 text-xs font-medium text-foreground"
                  data-testid="subject-delete-impact-message"
                >
                  {deleteConfirmState.impact &&
                  (deleteConfirmState.impact.scheduledBlocksCount > 0 ||
                    deleteConfirmState.impact.recordedSessionsCount > 0)
                    ? t('timetable.subject.deleteImpactNotice', {
                        subject: deleteConfirmState.subject.name,
                        timetableCount: String(
                          deleteConfirmState.impact.scheduledBlocksCount,
                        ),
                        recordedCount: String(
                          deleteConfirmState.impact.recordedSessionsCount,
                        ),
                      })
                    : t('timetable.subject.deleteNoImpactNotice')}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDeleteConfirmState({
                    open: false,
                    subject: null,
                    impact: null,
                    isDeleting: false,
                  })
                }
              >
                {t('timetable.dialog.cancel')}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={deleteConfirmState.isDeleting}
                onClick={() => void handleConfirmDeleteSubject()}
                data-testid="confirm-delete-subject-button"
                className="rounded-xl px-4 font-semibold"
              >
                {t('timetable.subject.confirmDelete')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
