import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Play,
  Repeat,
  Sparkles,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { RevisionHeaderNav } from '@/features/revision/components/RevisionHeaderNav';
import { RevisionRecallSessionView } from '@/features/revision/components/RevisionRecallSessionView';
import {
  buildDueRevisionQueue,
  enrichNotebookItems,
} from '@/services/revision/revisionQueueAndCalendarEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import type { EnrichedNotebookItem } from '@/types/domain';

export function DueRevisionPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const preferences = useRevisionStore((s) => s.preferences);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);
  const snoozeSchedule = useRevisionStore((s) => s.snoozeSchedule);
  const markMastered = useRevisionStore((s) => s.markMastered);

  useEffect(() => {
    void hydrateRevision();
  }, [hydrateRevision]);

  const enriched = useMemo(
    () => enrichNotebookItems(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const queue = useMemo(
    () => buildDueRevisionQueue(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const requestedQuestionId = searchParams.get('questionId');
  const requestedTopicId = searchParams.get('topicId');
  const requestedSubjectId = searchParams.get('subjectId');
  const requestedDateKey = searchParams.get('date');
  const autoStart = searchParams.get('autostart') === '1';

  const [sessionActive, setSessionActive] = useState(false);
  const [sessionItems, setSessionItems] = useState<EnrichedNotebookItem[]>([]);
  const [sessionTitle, setSessionTitle] = useState('Due Revision Recall Session');

  // Launch targeted session when URL parameters specify autostart
  useEffect(() => {
    if (!autoStart || sessionActive || enriched.length === 0) return;

    let pool: EnrichedNotebookItem[] = [];
    let title = 'Due Revision Recall Session';

    if (requestedQuestionId) {
      pool = enriched.filter(
        (i) =>
          i.entry.sourceQuestionId === requestedQuestionId ||
          i.entry.id === requestedQuestionId,
      );
      title = 'Single Question Recall Review';
    } else if (requestedTopicId) {
      pool = enriched.filter(
        (i) =>
          i.effectiveStatus !== 'archived' &&
          i.entry.topicId === requestedTopicId,
      );
      title = 'Topic Revision Session';
    } else if (requestedSubjectId) {
      pool = enriched.filter(
        (i) =>
          i.effectiveStatus !== 'archived' &&
          (i.entry.globalSubjectId === requestedSubjectId ||
            i.entry.studentSubjectId === requestedSubjectId),
      );
      title = 'Subject Revision Session';
    } else if (requestedDateKey) {
      pool = enriched.filter(
        (i) =>
          i.effectiveStatus !== 'archived' &&
          i.effectiveStatus !== 'mastered' &&
          i.schedule.dueDate <= requestedDateKey,
      );
      title = `Revision Session for ${requestedDateKey}`;
    } else {
      pool = queue.actionableQueue.slice(
        0,
        preferences.preferredSessionQuestionCount || 10,
      );
    }

    if (pool.length > 0) {
      setSessionItems(pool);
      setSessionTitle(title);
      setSessionActive(true);
    }
  }, [
    autoStart,
    sessionActive,
    enriched,
    queue.actionableQueue,
    requestedQuestionId,
    requestedTopicId,
    requestedSubjectId,
    requestedDateKey,
    preferences.preferredSessionQuestionCount,
  ]);

  const startSessionWithPool = (
    pool: EnrichedNotebookItem[],
    title = 'Due Revision Recall Session',
  ) => {
    if (pool.length === 0) return;
    setSessionItems(pool);
    setSessionTitle(title);
    setSessionActive(true);
  };

  const handleFinishSession = () => {
    setSessionActive(false);
    setSessionItems([]);
    if (searchParams.has('autostart')) {
      setSearchParams({});
    }
  };

  return (
    <PageContainer data-testid="due-revision-page" className="space-y-6">
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={
          notebookEntries.filter((e) => !e.archivedAt).length
        }
        savedCount={savedQuestions.filter((s) => !s.archivedAt).length}
        onStartQuickDueSession={() =>
          startSessionWithPool(
            queue.actionableQueue.slice(
              0,
              preferences.preferredSessionQuestionCount || 10,
            ),
          )
        }
      />

      {sessionActive && sessionItems.length > 0 ? (
        <RevisionRecallSessionView
          items={sessionItems}
          sessionTitle={sessionTitle}
          onFinishSession={handleFinishSession}
        />
      ) : (
        <div className="space-y-6">
          {/* Action Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/30 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Smart Spaced-Repetition Queue ({queue.totalDueAndOverdueCount}{' '}
                  Actionable Now)
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {queue.overdue.length} overdue • {queue.dueToday.length} due
                today • {queue.dueTomorrow.length} due tomorrow •{' '}
                {queue.upcoming.length} upcoming later
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                data-testid="due-page-start-session-btn"
                disabled={queue.actionableQueue.length === 0}
                onClick={() =>
                  startSessionWithPool(
                    queue.actionableQueue.slice(
                      0,
                      preferences.preferredSessionQuestionCount || 10,
                    ),
                    'Due & Overdue Recall Session',
                  )
                }
              >
                <Play className="mr-1.5 h-3.5 w-3.5" />
                Start Due Session (
                {Math.min(
                  queue.actionableQueue.length,
                  preferences.preferredSessionQuestionCount || 10,
                )}
                )
              </Button>

              {queue.upcoming.length > 0 || queue.dueTomorrow.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    startSessionWithPool(
                      [...queue.dueTomorrow, ...queue.upcoming].slice(0, 10),
                      'Early Upcoming Recall Session',
                    )
                  }
                >
                  Review Upcoming Early
                </Button>
              ) : null}
            </div>
          </div>

          {/* 1. Overdue Section */}
          <div
            data-testid="due-queue-overdue-section"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Overdue Revisions ({queue.overdue.length})
                </h3>
              </div>
              {queue.overdue.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    startSessionWithPool(
                      queue.overdue,
                      'Overdue Revisions Session',
                    )
                  }
                >
                  Revise All Overdue
                </Button>
              ) : null}
            </div>

            {queue.overdue.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No overdue revisions! You are on track with past intervals.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {queue.overdue.map((item) => (
                  <div
                    key={item.entry.id}
                    data-testid={`due-queue-item-${item.entry.sourceQuestionId}`}
                    className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-300">
                          Overdue by {Math.abs(item.daysFromToday)}d (Due{' '}
                          {item.schedule.dueDate})
                        </span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {item.entry.questionSnapshot.subjectName} •{' '}
                          {item.entry.questionSnapshot.topicName}
                        </span>
                        {item.entry.mistakeCount >= 2 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/15 px-2 py-0.5 font-semibold text-orange-700 dark:text-orange-300">
                            <Repeat className="h-3 w-3" />
                            Mistaken {item.entry.mistakeCount}x
                          </span>
                        ) : null}
                      </div>
                      <Link
                        to={`/app/revision/question/${item.entry.id}`}
                        className="mt-1 block truncate text-sm font-medium text-slate-900 hover:text-indigo-600 dark:text-slate-100"
                      >
                        {item.entry.questionSnapshot.statement}
                      </Link>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        data-testid={`due-item-revise-btn-${item.entry.sourceQuestionId}`}
                        onClick={() =>
                          startSessionWithPool([item], 'Single Question Review')
                        }
                      >
                        Revise
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          void snoozeSchedule(item.entry.sourceQuestionId, 1)
                        }
                      >
                        Snooze 1d
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          void markMastered(item.entry.sourceQuestionId)
                        }
                      >
                        Mastered
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Due Today Section */}
          <div
            data-testid="due-queue-today-section"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Due Today ({queue.dueToday.length})
                </h3>
              </div>
              {queue.dueToday.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    startSessionWithPool(
                      queue.dueToday,
                      "Today's Due Revisions",
                    )
                  }
                >
                  Revise Due Today
                </Button>
              ) : null}
            </div>

            {queue.dueToday.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No items specifically scheduled for today ({queue.todayDateKey}).
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {queue.dueToday.map((item) => (
                  <div
                    key={item.entry.id}
                    data-testid={`due-queue-item-${item.entry.sourceQuestionId}`}
                    className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                          Due Today ({item.schedule.intervalDays}d interval)
                        </span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {item.entry.questionSnapshot.subjectName} •{' '}
                          {item.entry.questionSnapshot.topicName}
                        </span>
                        {item.entry.mistakeCount >= 2 ? (
                          <span className="rounded-md bg-orange-500/15 px-2 py-0.5 font-semibold text-orange-700 dark:text-orange-300">
                            Mistaken {item.entry.mistakeCount}x
                          </span>
                        ) : null}
                      </div>
                      <Link
                        to={`/app/revision/question/${item.entry.id}`}
                        className="mt-1 block truncate text-sm font-medium text-slate-900 hover:text-indigo-600 dark:text-slate-100"
                      >
                        {item.entry.questionSnapshot.statement}
                      </Link>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        data-testid={`due-item-revise-btn-${item.entry.sourceQuestionId}`}
                        onClick={() =>
                          startSessionWithPool([item], 'Single Question Review')
                        }
                      >
                        Revise
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          void snoozeSchedule(item.entry.sourceQuestionId, 1)
                        }
                      >
                        Snooze 1d
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Due Tomorrow & Upcoming */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Due Tomorrow ({queue.dueTomorrow.length})
                </h3>
              </div>
              {queue.dueTomorrow.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No revisions scheduled for tomorrow.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {queue.dueTomorrow.slice(0, 5).map((item) => (
                    <div
                      key={item.entry.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 p-2.5 text-xs dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {item.entry.questionSnapshot.statement}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.entry.questionSnapshot.subjectName} •{' '}
                          {item.schedule.intervalDays}d interval
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          startSessionWithPool([item], 'Early Revision Review')
                        }
                      >
                        Revise
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Recently Completed ({queue.recentlyCompleted.length})
                </h3>
              </div>
              {queue.recentlyCompleted.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  Reviews completed in the last 7 days will appear here.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {queue.recentlyCompleted.slice(0, 5).map(({ item, event }) => (
                    <div
                      key={event.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 p-2.5 text-xs dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {item.entry.questionSnapshot.statement}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Reviewed {event.localDateKey} → Next due{' '}
                          {event.newDueDate} ({event.newIntervalDays}d)
                        </div>
                      </div>
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {event.outcome.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
