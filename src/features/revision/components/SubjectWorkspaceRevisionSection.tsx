import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  Clock,
  Flame,
  Play,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { enrichNotebookItems } from '@/services/revision/revisionQueueAndCalendarEngine';
import { resolveStudentSubjectIdForGlobalSubject } from '@/services/revision/mistakeCaptureEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { ROUTES } from '@/lib/constants/routes';
import type { SubjectRecord } from '@/types/domain';

interface SubjectWorkspaceRevisionSectionProps {
  subject: SubjectRecord;
}

export function SubjectWorkspaceRevisionSection({
  subject,
}: SubjectWorkspaceRevisionSectionProps) {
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

  const weakTopicNames = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const item of subjectNotebookItems) {
      const tId = item.entry.topicId;
      const curr = counts.get(tId) ?? {
        name: item.entry.questionSnapshot.topicName,
        count: 0,
      };
      curr.count += item.entry.mistakeCount;
      counts.set(tId, curr);
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [subjectNotebookItems]);

  const primaryGlobalSubjectId =
    subjectNotebookItems[0]?.entry.globalSubjectId ??
    subjectSavedItems[0]?.globalSubjectId ??
    subject.id;

  return (
    <section
      data-testid="subject-workspace-revision-section"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Subject Mistake Notebook & Spaced Revision
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mistakes, saved bookmarks, and due spaced-repetition items for{' '}
            {subject.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            data-testid="subject-revise-now-btn"
            onClick={() =>
              navigate(
                `${ROUTES.revisionDue}?subjectId=${primaryGlobalSubjectId}&autostart=1`,
              )
            }
            disabled={subjectNotebookItems.length === 0}
          >
            <Play className="mr-1.5 h-3.5 w-3.5" />
            Revise This Subject ({dueCount} Due)
          </Button>
          <Link
            to={`${ROUTES.revisionNotebook}?subjectId=${primaryGlobalSubjectId}`}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Open Notebook →
          </Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <BookOpen className="h-3.5 w-3.5 text-rose-500" />
            <span>Mistake Count</span>
          </div>
          <div
            data-testid="subject-revision-mistake-count"
            className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {subjectNotebookItems.length}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Bookmark className="h-3.5 w-3.5 text-indigo-500" />
            <span>Saved Questions</span>
          </div>
          <div
            data-testid="subject-revision-saved-count"
            className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {subjectSavedItems.length}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            <span>Due Revisions</span>
          </div>
          <div
            data-testid="subject-revision-due-count"
            className="mt-1 text-lg font-bold text-amber-600 dark:text-amber-400"
          >
            {dueCount}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            <span>Weak Topics</span>
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
            {weakTopicNames.length > 0
              ? weakTopicNames.map((w) => w.name).join(', ')
              : 'None recorded'}
          </div>
        </div>
      </div>
    </section>
  );
}
