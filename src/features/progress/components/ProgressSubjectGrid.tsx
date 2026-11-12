import React, { useState } from 'react';
import {
  Atom,
  BookOpen,
  Brain,
  Calculator,
  ChevronDown,
  ChevronUp,
  Cpu,
  Globe,
  Languages,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type { SubjectAnalyticsItem } from '@/types/domain';

function SubjectIcon({
  iconKey,
  className,
}: {
  iconKey?: string;
  className?: string;
}) {
  const key = (iconKey || '').toLowerCase();
  if (key.includes('calc') || key.includes('math')) {
    return <Calculator className={className} aria-hidden="true" />;
  }
  if (key.includes('brain') || key.includes('reason')) {
    return <Brain className={className} aria-hidden="true" />;
  }
  if (key.includes('atom') || key.includes('phys') || key.includes('sci')) {
    return <Atom className={className} aria-hidden="true" />;
  }
  if (key.includes('globe') || key.includes('general')) {
    return <Globe className={className} aria-hidden="true" />;
  }
  if (key.includes('cpu') || key.includes('comp')) {
    return <Cpu className={className} aria-hidden="true" />;
  }
  if (key.includes('lang') || key.includes('eng')) {
    return <Languages className={className} aria-hidden="true" />;
  }
  return <BookOpen className={className} aria-hidden="true" />;
}

interface ProgressSubjectGridProps {
  subjects: SubjectAnalyticsItem[];
  onSelectSubject: (subject: SubjectAnalyticsItem) => void;
  onManageSubjects: () => void;
}

function resolveSubjectPalette(subject: SubjectAnalyticsItem): {
  cardBorder: string;
  iconBg: string;
  barTone: 'primary' | 'secondary' | 'success' | 'warning';
} {
  const lower = subject.subjectName.toLowerCase();
  if (
    lower.includes('quant') ||
    lower.includes('math') ||
    lower.includes('गणित') ||
    subject.colorKey === 'sky'
  ) {
    return {
      cardBorder: 'hover:border-sky-500/50',
      iconBg:
        'border-sky-500/25 bg-sky-500/12 text-sky-600 dark:text-sky-400',
      barTone: 'primary',
    };
  }
  if (
    lower.includes('reason') ||
    lower.includes('logic') ||
    lower.includes('तर्क') ||
    subject.colorKey === 'violet'
  ) {
    return {
      cardBorder: 'hover:border-violet-500/50',
      iconBg:
        'border-violet-500/25 bg-violet-500/12 text-violet-600 dark:text-violet-400',
      barTone: 'secondary',
    };
  }
  if (
    lower.includes('english') ||
    lower.includes('hindi') ||
    lower.includes('अंग्रेजी') ||
    subject.colorKey === 'rose'
  ) {
    return {
      cardBorder: 'hover:border-rose-500/50',
      iconBg:
        'border-rose-500/25 bg-rose-500/12 text-rose-600 dark:text-rose-400',
      barTone: 'primary',
    };
  }
  if (
    lower.includes('general') ||
    lower.includes('awareness') ||
    lower.includes('gk') ||
    lower.includes('सामान्य') ||
    subject.colorKey === 'amber'
  ) {
    return {
      cardBorder: 'hover:border-amber-500/50',
      iconBg:
        'border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400',
      barTone: 'warning',
    };
  }
  if (
    lower.includes('computer') ||
    lower.includes('science') ||
    lower.includes('कंप्यूटर') ||
    subject.colorKey === 'mint' ||
    subject.colorKey === 'emerald'
  ) {
    return {
      cardBorder: 'hover:border-teal-500/50',
      iconBg:
        'border-teal-500/25 bg-teal-500/12 text-teal-600 dark:text-teal-400',
      barTone: 'success',
    };
  }
  return {
    cardBorder: 'hover:border-indigo-500/50',
    iconBg:
      'border-indigo-500/25 bg-indigo-500/12 text-indigo-600 dark:text-indigo-400',
    barTone: 'primary',
  };
}

export const ProgressSubjectGrid: React.FC<ProgressSubjectGridProps> = ({
  subjects,
  onSelectSubject,
  onManageSubjects,
}) => {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);

  const activeSubjects = subjects.filter(
    (s) => !s.isArchivedOrDeleted && s.isActive,
  );
  const visibleSubjects = showAll
    ? activeSubjects
    : activeSubjects.slice(0, 4);

  return (
    <section
      data-testid="progress-subjects-section"
      className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <BookOpen className="size-5 text-primary" aria-hidden="true" />
            <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
              {t('progress.subjects.gridTitle')}
            </h2>
          </div>
          <p className="text-xs font-medium text-foreground-soft sm:text-sm">
            {t('progress.subjects.gridSubtitle')}
          </p>
        </div>

        {activeSubjects.length > 4 && (
          <button
            type="button"
            data-testid="progress-subjects-show-all"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-border bg-background/60 px-3 py-1.5 text-xs font-bold text-foreground-soft transition-colors hover:border-primary/40 hover:text-foreground sm:self-auto"
          >
            {showAll ? (
              <>
                {t('progress.subjects.showFewer')}
                <ChevronUp className="size-3.5" />
              </>
            ) : (
              <>
                {t('progress.subjects.showAll').replace(
                  '{count}',
                  String(activeSubjects.length),
                )}
                <ChevronDown className="size-3.5" />
              </>
            )}
          </button>
        )}
      </div>

      {activeSubjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-background/50 p-8 text-center">
          <p className="text-sm font-medium text-foreground-soft">
            {t('progress.subjects.noSubjectsFound')}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onManageSubjects}
            className="gap-1.5 rounded-xl font-bold"
          >
            <Plus className="size-4" />
            {t('progress.action.openSubjects')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleSubjects.map((subj) => {
            const palette = resolveSubjectPalette(subj);
            const hasRealTopics = subj.topicProgress.totalTopics > 0;
            const completionPct = subj.topicProgress.completionPercentage;
            const thisMonthFormatted = formatDuration(
              subj.actualMinutes * 60_000,
            );

            return (
              <button
                key={subj.subjectId}
                type="button"
                data-testid={`progress-subject-card-${subj.subjectId}`}
                onClick={() => onSelectSubject(subj)}
                className={cn(
                  'group flex flex-col justify-between gap-4 rounded-2xl border border-border bg-background/50 p-4 text-left transition-all hover:-translate-y-0.5 hover:bg-surface-hover/50 hover:shadow-md',
                  palette.cardBorder,
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                      palette.iconBg,
                    )}
                  >
                    <SubjectIcon
                      iconKey={subj.iconKey}
                      className="size-5"
                    />
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className="truncate font-heading text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
                      {subj.subjectName}
                    </h3>
                    <span className="text-xs font-bold text-foreground-soft numeric-tabular">
                      {t('progress.subjects.thisMonthTime').replace(
                        '{duration}',
                        thisMonthFormatted,
                      )}
                    </span>
                  </div>
                </div>

                {hasRealTopics ? (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-foreground-subtle">
                        {t('progress.subjects.syllabusProgress').replace(
                          '{pct}',
                          String(completionPct),
                        )}
                      </span>
                      <span className="font-bold text-foreground numeric-tabular">
                        {completionPct}%
                      </span>
                    </div>
                    <ProgressBar
                      value={completionPct}
                      max={100}
                      size="sm"
                      tone={
                        completionPct >= 80 ? 'success' : palette.barTone
                      }
                      label={`${subj.subjectName} syllabus progress`}
                      valueText={`${completionPct}%`}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-foreground-subtle">
                      <span>{t('progress.subjects.noSyllabusYet')}</span>
                      <span className="text-[10px] font-bold text-primary group-hover:underline">
                        {t('progress.subjects.viewDetails')} &rarr;
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-border/40" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
