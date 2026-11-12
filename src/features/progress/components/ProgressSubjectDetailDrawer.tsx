import React from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  Play,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import type { SubjectAnalyticsItem } from '@/types/domain';

interface ProgressSubjectDetailDrawerProps {
  subject: SubjectAnalyticsItem | null;
  onClose: () => void;
  onOpenWorkspace: (subjectId: string) => void;
  onStudySubject: (subjectId: string) => void;
}

export const ProgressSubjectDetailDrawer: React.FC<
  ProgressSubjectDetailDrawerProps
> = ({ subject, onClose, onOpenWorkspace, onStudySubject }) => {
  const { t } = useTranslation();

  if (!subject) return null;

  const actualFormatted = formatDuration(subject.actualMinutes * 60_000);
  const hasRealTopics = subject.topicProgress.totalTopics > 0;
  const completionPct = subject.topicProgress.completionPercentage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:justify-end sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={subject.subjectName}
        data-testid="progress-subject-detail-drawer"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full flex-col justify-between gap-6 overflow-y-auto rounded-t-3xl border border-border bg-surface p-6 shadow-2xl sm:h-auto sm:max-w-md sm:rounded-3xl"
      >
        {/* Top Header */}
        <div className="flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                <BookOpen className="size-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold tracking-wider uppercase text-foreground-subtle">
                  {t('progress.subjects.drawerTitle')}
                </span>
                <h2 className="font-heading text-xl font-black text-foreground">
                  {subject.subjectName}
                </h2>
              </div>
            </div>

            <button
              type="button"
              data-testid="close-subject-drawer"
              onClick={onClose}
              aria-label={t('progress.calendar.closeDrawer')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-hover text-foreground-soft transition-colors hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Study Time This Month */}
          <div className="flex items-center justify-between rounded-2xl border border-border bg-background/60 p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <Clock className="size-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                {t('progress.subjects.drawerThisMonth')}
              </span>
            </div>
            <span className="font-heading text-2xl font-black text-foreground numeric-tabular">
              {actualFormatted}
            </span>
          </div>

          {/* Syllabus Topic Progress (Only when real syllabus topics exist) */}
          {hasRealTopics && (
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground-subtle">
                  <BookOpen className="size-4 text-primary" />
                  {t('progress.subjects.syllabusSectionLabel')}
                </span>
                <span className="font-heading text-base font-black text-foreground numeric-tabular">
                  {completionPct}%
                </span>
              </div>

              <ProgressBar
                value={completionPct}
                max={100}
                size="md"
                tone={completionPct >= 80 ? 'success' : 'primary'}
                label="Syllabus topic completion"
                valueText={`${completionPct}%`}
              />

              <span className="text-xs font-semibold text-foreground-soft numeric-tabular">
                {t('progress.subjects.drawerTopicsCompleted')
                  .replace(
                    '{completed}',
                    String(subject.topicProgress.completedTopics),
                  )
                  .replace(
                    '{total}',
                    String(subject.topicProgress.totalTopics),
                  )}
              </span>
            </div>
          )}

          {/* Recent Activity */}
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-background/40 px-4 py-3 text-xs font-semibold text-foreground-soft">
            <Calendar className="size-4 shrink-0 text-primary" />
            <span>
              {subject.lastStudiedDate
                ? t('progress.subjects.metric.lastStudied').replace(
                    '{date}',
                    subject.lastStudiedDate,
                  )
                : t('progress.subjects.metric.neverStudied')}
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-2.5 border-t border-border pt-4 sm:flex-row">
          <Button
            variant="primary"
            className="flex-1 gap-2 rounded-xl font-bold"
            onClick={() => {
              onClose();
              onStudySubject(subject.subjectId);
            }}
          >
            <Play className="size-4 fill-current" />
            {t('progress.subjects.studyNow')}
          </Button>
          {!subject.isArchivedOrDeleted && (
            <Button
              variant="outline"
              className="flex-1 gap-2 rounded-xl font-bold"
              onClick={() => {
                onClose();
                onOpenWorkspace(subject.subjectId);
              }}
            >
              <ExternalLink className="size-4" />
              {t('progress.subjects.openWorkspace')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
