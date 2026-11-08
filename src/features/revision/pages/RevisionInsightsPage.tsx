import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Flame,
  Play,
  Repeat,
  Target,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { RevisionHeaderNav } from '@/features/revision/components/RevisionHeaderNav';
import { buildDueRevisionQueue } from '@/services/revision/revisionQueueAndCalendarEngine';
import { computeRevisionAnalyticsSummary } from '@/services/revision/revisionInsightsEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { ROUTES } from '@/lib/constants/routes';

export function RevisionInsightsPage() {
  const navigate = useNavigate();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const hydrateRevision = useRevisionStore((s) => s.hydrate);

  const attempts = usePracticeStore((s) => s.attempts);
  const taxonomy = usePracticeStore((s) => s.taxonomy);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  useEffect(() => {
    void hydrateRevision();
    void loadPracticeArena();
  }, [hydrateRevision, loadPracticeArena]);

  const queue = useMemo(
    () => buildDueRevisionQueue(notebookEntries, schedules, savedQuestions),
    [notebookEntries, schedules, savedQuestions],
  );

  const summary = useMemo(
    () =>
      computeRevisionAnalyticsSummary({
        entries: notebookEntries,
        schedules,
        saved: savedQuestions,
        attempts,
        taxonomySubjects: taxonomy.subjects,
      }),
    [notebookEntries, schedules, savedQuestions, attempts, taxonomy.subjects],
  );

  return (
    <PageContainer data-testid="revision-insights-page" className="space-y-6">
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={summary.activeMistakesCount}
        savedCount={summary.savedQuestionsCount}
      />

      {/* Recall Outcome Breakdown Banner */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Total Recall Reviews</div>
          <div
            data-testid="insights-total-reviews"
            className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50"
          >
            {summary.totalReviewsCompletedAllTime}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.reviewsCompletedLast7Days} in last 7 days
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            Remembered Easily (7d)
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-900 dark:text-emerald-100">
            {summary.easyRecallCountInPeriod}
          </div>
          <div className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-400">
            Advanced interval step
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
            Remembered w/ Difficulty (7d)
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-900 dark:text-amber-100">
            {summary.difficultRecallCountInPeriod}
          </div>
          <div className="mt-1 text-xs text-amber-700/80 dark:text-amber-400">
            Stepped back 1 interval
          </div>
        </div>

        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
          <div className="text-xs font-medium text-rose-700 dark:text-rose-300">
            Didn&apos;t Remember (7d)
          </div>
          <div className="mt-1 text-2xl font-bold text-rose-900 dark:text-rose-100">
            {summary.failedRecallCountInPeriod}
          </div>
          <div className="mt-1 text-xs text-rose-700/80 dark:text-rose-400">
            Reset to 1-day interval
          </div>
        </div>
      </div>

      {/* Priority Weak Topics */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-amber-500" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Weak Topics & Revision Priority Ranking
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Transparently ranked by overdue revisions, repeated mistakes,
              topic accuracy, and low-recall review outcomes.
            </p>
          </div>
        </div>

        {summary.weakTopics.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 dark:border-slate-800">
            No weak topics detected yet. Complete Practice Arena quizzes to
            populate topic-level accuracy and mistake insights.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {summary.weakTopics.map((topic) => (
              <div
                key={topic.topicId}
                data-testid={`weak-topic-card-${topic.topicId}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 p-4 dark:border-slate-800"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {topic.topicName}
                    </span>
                    <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      {topic.subjectName}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                    Why suggested: {topic.whySuggested}
                  </p>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                    <div>
                      <div className="text-[11px] text-slate-500">Mistakes</div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {topic.uniqueMistakeCount} ({topic.repeatedMistakeCount}{' '}
                        repeated)
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Due Now</div>
                      <div className="font-bold text-amber-600 dark:text-amber-400">
                        {topic.dueRevisionCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">
                        Quiz Accuracy
                      </div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {topic.accuracyPercentage !== null
                          ? `${topic.accuracyPercentage}%`
                          : '—'}
                        {topic.isSmallSample && topic.attemptEvaluatedCount > 0
                          ? ' (low sample)'
                          : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      navigate(
                        `${ROUTES.revisionDue}?topicId=${topic.topicId}&autostart=1`,
                      )
                    }
                  >
                    <Play className="mr-1 h-3.5 w-3.5" />
                    Revise Topic
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      navigate(
                        `/app/practice/subject/${topic.globalSubjectId}/topic/${topic.topicId}`,
                      )
                    }
                  >
                    <Target className="mr-1 h-3.5 w-3.5" />
                    Practice Topic Quiz
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      navigate(
                        `${ROUTES.revisionNotebook}?topicId=${topic.topicId}`,
                      )
                    }
                  >
                    Notebook
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Subject Breakdown & Repeatedly Mistaken Questions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Subjects by Mistake & Revision Load
            </h2>
          </div>

          {summary.weakSubjects.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              No subject mistake records yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {summary.weakSubjects.map((subj) => (
                <div
                  key={subj.globalSubjectId}
                  data-testid={`weak-subject-row-${subj.globalSubjectId}`}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 p-3.5 sm:flex-row sm:items-center dark:border-slate-800"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {subj.subjectName}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {subj.uniqueMistakeCount} mistakes •{' '}
                      {subj.repeatedMistakeCount} repeated •{' '}
                      {subj.dueRevisionCount} due • {subj.masteredCount}{' '}
                      mastered
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(
                          `${ROUTES.revisionDue}?subjectId=${subj.globalSubjectId}&autostart=1`,
                        )
                      }
                    >
                      Revise Subject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Repeat className="h-4 w-4 text-orange-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Repeatedly Incorrect Questions ({summary.repeatedMistakeItems.length})
            </h2>
          </div>

          {summary.repeatedMistakeItems.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              No questions have been answered incorrectly more than once yet.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {summary.repeatedMistakeItems.slice(0, 6).map((item) => (
                <div
                  key={item.entry.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-orange-200/70 bg-orange-50/30 p-3 text-xs dark:border-orange-900/40 dark:bg-orange-950/20"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-orange-500/20 px-1.5 py-0.5 font-bold text-orange-800 dark:text-orange-300">
                        Mistaken {item.entry.mistakeCount}x
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {item.entry.questionSnapshot.subjectName} •{' '}
                        {item.entry.questionSnapshot.topicName}
                      </span>
                    </div>
                    <Link
                      to={`/app/revision/question/${item.entry.id}`}
                      className="mt-1 block truncate font-medium text-slate-900 hover:underline dark:text-slate-100"
                    >
                      {item.entry.questionSnapshot.statement}
                    </Link>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      navigate(
                        `${ROUTES.revisionDue}?questionId=${item.entry.sourceQuestionId}&autostart=1`,
                      )
                    }
                  >
                    Revise
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
