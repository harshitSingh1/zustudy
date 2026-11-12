import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { resolveStudentSubjectIdForGlobalSubject } from '@/services/revision/mistakeCaptureEngine';
import { enrichNotebookItems } from '@/services/revision/revisionQueueAndCalendarEngine';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import type { SubjectRecord } from '@/types/domain';

interface SubjectWorkspaceRevisionSectionProps {
  subject: SubjectRecord;
}

export function SubjectWorkspaceRevisionSection({
  subject,
}: SubjectWorkspaceRevisionSectionProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const isHydrated = useRevisionStore((s) => s.isHydrated);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);

  const taxonomy = usePracticeStore((s) => s.taxonomy);

  useEffect(() => {
    if (!isHydrated) {
      void hydrateRevision();
    }
  }, [isHydrated, hydrateRevision]);

  const enriched = useMemo(
    () => enrichNotebookItems(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const subjectNotebookItems = useMemo(() => {
    return enriched.filter((item) => {
      if (item.effectiveStatus === 'archived') return false;
      if (item.entry.studentSubjectId === subject.id) return true;
      if (item.entry.globalSubjectId === subject.id) return true;
      const mappedId = resolveStudentSubjectIdForGlobalSubject(
        item.entry.globalSubjectId,
        item.entry.questionSnapshot.subjectName,
        [subject],
        taxonomy.subjects,
      );
      return mappedId === subject.id;
    });
  }, [enriched, subject, taxonomy.subjects]);

  const subjectSavedItems = useMemo(() => {
    return savedQuestions.filter((sv) => {
      if (sv.archivedAt) return false;
      if (sv.studentSubjectId === subject.id) return true;
      if (sv.globalSubjectId === subject.id) return true;
      const mappedId = resolveStudentSubjectIdForGlobalSubject(
        sv.globalSubjectId,
        sv.questionSnapshot.subjectName,
        [subject],
        taxonomy.subjects,
      );
      return mappedId === subject.id;
    });
  }, [savedQuestions, subject, taxonomy.subjects]);

  const dueCount = useMemo(
    () =>
      subjectNotebookItems.filter((item) => item.effectiveStatus === 'due')
        .length,
    [subjectNotebookItems],
  );

  const primaryGlobalSubjectId =
    subjectNotebookItems[0]?.entry.globalSubjectId ??
    subjectSavedItems[0]?.globalSubjectId ??
    subject.id;

  const hasSavedOrMistakes =
    subjectNotebookItems.length > 0 || subjectSavedItems.length > 0;

  const statusText = useMemo(() => {
    if (dueCount === 1) {
      return t('subjects.workspace.revision.dueSingleStatus');
    }
    if (dueCount > 1) {
      return t('subjects.workspace.revision.dueStatus').replace(
        '{count}',
        String(dueCount),
      );
    }
    if (hasSavedOrMistakes) {
      return t('subjects.workspace.revision.noDueWithSavedStatus');
    }
    return t('subjects.workspace.revision.noDueEmptyStatus');
  }, [dueCount, hasSavedOrMistakes, t]);

  function handleReviewNow() {
    if (dueCount > 0) {
      navigate(
        `${ROUTES.revisionDue}?subjectId=${encodeURIComponent(
          primaryGlobalSubjectId,
        )}&autostart=1`,
      );
      return;
    }
    navigate(
      `${ROUTES.revisionNotebook}?subjectId=${encodeURIComponent(
        primaryGlobalSubjectId,
      )}`,
    );
  }

  return (
    <Card
      data-testid="subject-workspace-revision-section"
      className={cn(
        'h-full transition-colors',
        dueCount > 0
          ? 'border-amber-500/35 bg-amber-500/[0.04] dark:border-amber-400/30 dark:bg-amber-400/[0.06]'
          : 'border-border bg-surface hover:border-border-strong',
      )}
    >
      <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                'flex size-9 items-center justify-center rounded-xl',
                dueCount > 0
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'bg-secondary/10 text-secondary',
              )}
            >
              <RotateCcw className="size-4" />
            </span>
            <div>
              <h3 className="font-heading text-base font-extrabold text-foreground">
                {t('subjects.workspace.revision.title')}
              </h3>
              <p
                data-testid="subject-revision-status-text"
                className={cn(
                  'text-xs font-medium',
                  dueCount > 0
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-foreground-soft',
                )}
              >
                {statusText}
              </p>
            </div>
          </div>

          {hasSavedOrMistakes ? (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-foreground-soft numeric-tabular">
              <span data-testid="subject-revision-mistake-count">
                {t('subjects.workspace.revision.mistakesCountMeta').replace(
                  '{count}',
                  String(subjectNotebookItems.length),
                )}
              </span>
              <span aria-hidden="true">·</span>
              <span data-testid="subject-revision-saved-count">
                {t('subjects.workspace.revision.savedCountMeta').replace(
                  '{count}',
                  String(subjectSavedItems.length),
                )}
              </span>
              <span
                data-testid="subject-revision-due-count"
                className="sr-only"
              >
                {dueCount}
              </span>
            </div>
          ) : (
            <span data-testid="subject-revision-due-count" className="sr-only">
              0
            </span>
          )}
        </div>

        <div>
          <Button
            type="button"
            variant={dueCount > 0 ? 'primary' : 'outline'}
            size="sm"
            data-testid="subject-revise-now-btn"
            onClick={handleReviewNow}
          >
            {t('subjects.workspace.revision.reviewNowCta')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
