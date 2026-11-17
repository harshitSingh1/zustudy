import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  History,
  Play,
  RotateCcw,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { RevisionHeaderNav } from '@/features/revision/components/RevisionHeaderNav';
import { RevisionRecallSessionView } from '@/features/revision/components/RevisionRecallSessionView';
import {
  buildDueRevisionQueue,
  enrichNotebookItems,
} from '@/services/revision/revisionQueueAndCalendarEngine';
import { formatCorrectAnswerText } from '@/services/practice/answerEvaluator';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { useRevisionStore } from '@/store/useRevisionStore';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';

export function RevisionQuestionDetailPage() {
  const { entryId } = useParams<{ entryId: string }>();
  const navigate = useNavigate();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);
  const updatePersonalNote = useRevisionStore((s) => s.updatePersonalNote);
  const toggleSaveQuestion = useRevisionStore((s) => s.toggleSaveQuestion);
  const markMastered = useRevisionStore((s) => s.markMastered);
  const reopenMastered = useRevisionStore((s) => s.reopenMastered);
  const snoozeSchedule = useRevisionStore((s) => s.snoozeSchedule);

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

  const targetItem = useMemo(
    () =>
      enriched.find(
        (i) =>
          i.entry.id === entryId ||
          i.entry.sourceQuestionId === entryId ||
          `notebook_${i.entry.sourceQuestionId}` === entryId,
      ),
    [enriched, entryId],
  );

  const [reviewingInline, setReviewingInline] = useState(false);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const setEngagementContext = useEngagementContextStore(
    (s) => s.setEngagementContext,
  );
  const clearEngagementContext = useEngagementContextStore(
    (s) => s.clearEngagementContext,
  );

  useEffect(() => {
    if (reviewingInline) return;
    if (!targetItem) {
      setEngagementContext({
        route: `/app/revision/question/${entryId ?? ''}`,
        sourceType: 'revision',
        subjectId: null,
        taxonomySubjectId: null,
        topicId: null,
        questionId: null,
        isLoading: false,
        isPostSubmitSummary: false,
      });
      return;
    }
    const snap = targetItem.entry.questionSnapshot;
    setEngagementContext({
      route: `/app/revision/question/${entryId ?? ''}`,
      sourceType: 'revision',
      subjectId: targetItem.entry.studentSubjectId ?? null,
      taxonomySubjectId:
        snap?.subjectId ?? targetItem.entry.globalSubjectId ?? null,
      topicId: snap?.topicId ?? targetItem.entry.topicId ?? null,
      questionId: targetItem.entry.sourceQuestionId ?? null,
      isLoading: false,
      isPostSubmitSummary: false,
    });
  }, [reviewingInline, targetItem, entryId, setEngagementContext]);

  useEffect(() => {
    return () => {
      clearEngagementContext('/app/revision');
    };
  }, [clearEngagementContext]);

  if (!targetItem) {
    return (
      <PageContainer
        data-testid="revision-question-detail-not-found"
        className="space-y-6"
      >
        <RevisionHeaderNav
          dueAndOverdueCount={queue.totalDueAndOverdueCount}
          notebookCount={notebookEntries.filter((e) => !e.archivedAt).length}
          savedCount={savedQuestions.filter((s) => !s.archivedAt).length}
        />
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Revision Question Entry Not Found
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            This question entry may have been removed or not yet captured.
          </p>
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.revisionNotebook)}
            >
              Back to Mistake Notebook
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const { entry, schedule, effectiveStatus } = targetItem;
  const snap = entry.questionSnapshot;
  const currentNote = noteDraft !== null ? noteDraft : entry.personalNote;

  const handleSaveNote = async () => {
    await updatePersonalNote(entry.sourceQuestionId, currentNote);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <PageContainer
      data-testid="revision-question-detail-page"
      className="space-y-6"
    >
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={notebookEntries.filter((e) => !e.archivedAt).length}
        savedCount={savedQuestions.filter((s) => !s.archivedAt).length}
      />

      <div className="flex items-center justify-between gap-2">
        <Link
          to={ROUTES.revisionNotebook}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Mistake Notebook
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            data-testid="detail-revise-now-btn"
            onClick={() => setReviewingInline((v) => !v)}
          >
            <Play className="mr-1.5 h-3.5 w-3.5" />
            {reviewingInline ? 'Close Recall Session' : 'Revise Now'}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              void toggleSaveQuestion({
                snapshot: snap,
                sourceAttemptId: entry.sourceAttemptId,
              })
            }
          >
            <Bookmark
              className={cn(
                'mr-1.5 h-3.5 w-3.5',
                entry.isBookmarked && 'fill-indigo-600 text-indigo-600',
              )}
            />
            {entry.isBookmarked ? 'Saved' : 'Save Question'}
          </Button>

          {effectiveStatus === 'mastered' ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="detail-reopen-mastered-btn"
              onClick={() => void reopenMastered(entry.sourceQuestionId)}
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reopen for Revision
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="detail-mark-mastered-btn"
              onClick={() => void markMastered(entry.sourceQuestionId)}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Mark Mastered
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void snoozeSchedule(entry.sourceQuestionId, 1)}
          >
            <Clock className="mr-1 h-3.5 w-3.5" />
            Snooze 1d
          </Button>
        </div>
      </div>

      {reviewingInline ? (
        <RevisionRecallSessionView
          items={[targetItem]}
          sessionTitle="Single Question Spaced-Repetition Review"
          onFinishSession={() => setReviewingInline(false)}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Question Snapshot & Solution (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {snap.subjectName} • {snap.topicName}
              </span>
              {snap.subtopicName ? (
                <span className="text-slate-500">• {snap.subtopicName}</span>
              ) : null}
              <span className="rounded-md bg-slate-100 px-2 py-0.5 capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {snap.difficulty}
              </span>
              <span className="rounded-md bg-orange-500/15 px-2 py-0.5 font-semibold text-orange-700 dark:text-orange-300">
                Mistaken {entry.mistakeCount}x
              </span>
            </div>

            <h2 className="mt-3 text-base font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
              {snap.statement}
            </h2>

            {snap.options.length > 0 ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {snap.options.map((opt, idx) => (
                  <div
                    key={opt.id}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-slate-100 font-semibold dark:bg-slate-800">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt.text}</span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 p-3.5 text-xs dark:border-rose-900/50 dark:bg-rose-950/30">
                <div className="font-semibold text-rose-700 dark:text-rose-300">
                  Your Latest Mistaken Answer
                </div>
                <div className="mt-1 text-sm font-medium text-rose-950 dark:text-rose-100">
                  {entry.formattedLastSubmittedAnswer || 'Unanswered'}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Authoritative Correct Answer
                </div>
                <div className="mt-1 text-sm font-bold text-emerald-950 dark:text-emerald-100">
                  {formatCorrectAnswerText(snap)}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/60">
              <div className="font-semibold uppercase tracking-wider text-slate-500">
                Step-by-Step Explanation
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {snap.explanation}
              </p>
              {snap.solutionSteps ? (
                <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">
                  {snap.solutionSteps}
                </p>
              ) : null}
            </div>

            {/* Personal Note */}
            <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Personal Revision Note
              </label>
              <textarea
                rows={3}
                data-testid="detail-personal-note-textarea"
                value={currentNote}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Record the concept trap, formula, or key insight for this question..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  data-testid="detail-save-note-btn"
                  onClick={() => void handleSaveNote()}
                >
                  {savedNotice ? 'Note Saved!' : 'Save Personal Note'}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Schedule Status, Revision History & Mistake History */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Spaced-Repetition Schedule
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <div className="text-slate-500">Status</div>
                <div
                  data-testid="detail-schedule-status"
                  className="mt-0.5 font-bold capitalize text-slate-900 dark:text-slate-100"
                >
                  {effectiveStatus}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <div className="text-slate-500">Next Due Date</div>
                <div
                  data-testid="detail-schedule-due-date"
                  className="mt-0.5 font-bold text-slate-900 dark:text-slate-100"
                >
                  {schedule.dueDate}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <div className="text-slate-500">Current Interval</div>
                <div
                  data-testid="detail-schedule-interval"
                  className="mt-0.5 font-bold text-slate-900 dark:text-slate-100"
                >
                  {schedule.intervalDays} day(s)
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <div className="text-slate-500">Reviews Completed</div>
                <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                  {schedule.reviewCount}
                </div>
              </div>
            </div>
          </div>

          {/* Revision Review History */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Revision History Log ({schedule.reviewHistory.length})
              </h3>
            </div>
            {schedule.reviewHistory.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No spaced-repetition reviews recorded yet.
              </p>
            ) : (
              <div
                data-testid="detail-review-history-list"
                className="mt-3 space-y-2"
              >
                {[...schedule.reviewHistory].reverse().map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200/70 p-2.5 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold capitalize text-slate-900 dark:text-slate-100">
                        {ev.outcome.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {ev.localDateKey}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Interval: {ev.previousIntervalDays}d →{' '}
                      {ev.newIntervalDays}d (Due {ev.newDueDate})
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mistake Occurrences across Quiz Attempts */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Captured Attempt Occurrences ({entry.mistakeHistory.length})
            </h3>
            <div className="mt-3 space-y-2">
              {entry.mistakeHistory.map((occ) => (
                <div
                  key={`${occ.attemptId}-${occ.occurredAt}`}
                  className="rounded-xl border border-slate-200/70 p-2.5 text-xs dark:border-slate-800"
                >
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {occ.attemptTitle}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {occ.occurredAt.slice(0, 10)} • Answer:{' '}
                    {occ.formattedSubmittedAnswer}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
