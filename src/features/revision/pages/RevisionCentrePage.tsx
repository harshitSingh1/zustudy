import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Repeat,
  Sparkles,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { RevisionHeaderNav } from '@/features/revision/components/RevisionHeaderNav';
import { buildDueRevisionQueue } from '@/services/revision/revisionQueueAndCalendarEngine';
import { computeRevisionAnalyticsSummary } from '@/services/revision/revisionInsightsEngine';
import { useRevisionStore } from '@/store/useRevisionStore';
import { usePracticeStore } from '@/store/usePracticeStore';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/i18n';

export function RevisionCentrePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const notebookEntries = useRevisionStore((s) => s.notebookEntries);
  const savedQuestions = useRevisionStore((s) => s.savedQuestions);
  const schedules = useRevisionStore((s) => s.schedules);
  const isHydrated = useRevisionStore((s) => s.isHydrated);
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
    <PageContainer data-testid="revision-centre-page" className="space-y-6">
      <RevisionHeaderNav
        dueAndOverdueCount={queue.totalDueAndOverdueCount}
        notebookCount={summary.activeMistakesCount}
        savedCount={summary.savedQuestionsCount}
        onStartQuickDueSession={() =>
          navigate(`${ROUTES.revisionDue}?autostart=1`)
        }
      />

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div
          data-testid="revision-kpi-due-now"
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t('revision.kpi.dueToday')}</span>
            <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.dueTodayCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.dueTomorrowCount} due tomorrow
          </div>
        </div>

        <div
          data-testid="revision-kpi-overdue"
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t('revision.kpi.overdue')}</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.overdueCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Highest priority in queue
          </div>
        </div>

        <div
          data-testid="revision-kpi-notebook"
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t('revision.kpi.activeMistakes')}</span>
            <BookOpen className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.activeMistakesCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.totalUniqueMistakes} total captured
          </div>
        </div>

        <div
          data-testid="revision-kpi-repeated"
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t('revision.kpi.repeatedMistakes')}</span>
            <Repeat className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.repeatedMistakesCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Mistaken 2 or more times
          </div>
        </div>

        <div
          data-testid="revision-kpi-saved"
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t('revision.kpi.savedQuestions')}</span>
            <Bookmark className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.savedQuestionsCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.savedInRevisionCount} in spaced revision
          </div>
        </div>

        <div
          data-testid="revision-kpi-mastered"
          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{t('revision.kpi.masteredQuestions')}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.masteredCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.totalReviewsCompletedAllTime} reviews completed
          </div>
        </div>
      </div>

      {/* Main Two-Column Overview */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Actionable Due Revision Queue */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Due & Overdue Revision Queue
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Prioritized by overdue days, repeated mistakes, and exam
                  weightage.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(`${ROUTES.revisionDue}?autostart=1`)}
                  disabled={queue.actionableQueue.length === 0}
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  {t('revision.action.reviseNow')} (
                  {queue.actionableQueue.length})
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(ROUTES.revisionDue)}
                >
                  View Queue
                </Button>
              </div>
            </div>

            {queue.actionableQueue.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t('revision.empty.noDueTitle')}
                </div>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                  {t('revision.empty.noDueDesc')}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(ROUTES.practice)}
                  >
                    Open Practice Arena
                  </Button>
                  {queue.upcoming.length > 0 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(ROUTES.revisionCalendar)}
                    >
                      View {queue.upcoming.length} Upcoming Item(s)
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {queue.actionableQueue.slice(0, 6).map((item) => {
                  const snap = item.entry.questionSnapshot;
                  return (
                    <div
                      key={item.entry.id}
                      className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={
                              item.isOverdue
                                ? 'rounded-md bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-300'
                                : 'rounded-md bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300'
                            }
                          >
                            {item.isOverdue
                              ? `Overdue (${Math.abs(item.daysFromToday)}d)`
                              : 'Due Today'}
                          </span>
                          <span className="font-medium text-slate-600 dark:text-slate-300">
                            {snap.subjectName} • {snap.topicName}
                          </span>
                          {item.entry.mistakeCount >= 2 ? (
                            <span className="rounded-md bg-orange-500/15 px-1.5 py-0.5 font-semibold text-orange-700 dark:text-orange-300">
                              Mistaken {item.entry.mistakeCount}x
                            </span>
                          ) : null}
                        </div>
                        <Link
                          to={`/app/revision/question/${item.entry.id}`}
                          className="mt-1 block truncate text-sm font-medium text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400"
                        >
                          {snap.statement}
                        </Link>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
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
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            navigate(`/app/revision/question/${item.entry.id}`)
                          }
                        >
                          Details
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mistake Notebook & Saved Questions Preview */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-rose-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Mistake Notebook
                  </h3>
                </div>
                <Link
                  to={ROUTES.revisionNotebook}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Open All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {summary.activeMistakesCount} active mistakes •{' '}
                {summary.repeatedMistakesCount} repeated mistakes
              </p>

              {notebookEntries.length === 0 && isHydrated ? (
                <p className="mt-4 text-xs text-slate-500">
                  {t('revision.empty.noMistakesDesc')}
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {notebookEntries
                    .filter((e) => !e.archivedAt)
                    .slice(0, 3)
                    .map((entry) => (
                      <Link
                        key={entry.id}
                        to={`/app/revision/question/${entry.id}`}
                        className="block rounded-xl border border-slate-200/70 p-2.5 text-xs transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                      >
                        <div className="font-medium text-slate-900 line-clamp-1 dark:text-slate-100">
                          {entry.questionSnapshot.statement}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {entry.questionSnapshot.subjectName} • Mistaken{' '}
                          {entry.mistakeCount}x
                        </div>
                      </Link>
                    ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4 text-indigo-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Saved Questions Library
                  </h3>
                </div>
                <Link
                  to={ROUTES.revisionSaved}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Open Library <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {summary.savedQuestionsCount} bookmarked questions •{' '}
                {summary.savedInRevisionCount} linked to spaced repetition
              </p>

              {savedQuestions.filter((s) => !s.archivedAt).length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  {t('revision.empty.noSavedDesc')}
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {savedQuestions
                    .filter((s) => !s.archivedAt)
                    .slice(0, 3)
                    .map((sv) => (
                      <Link
                        key={sv.id}
                        to={ROUTES.revisionSaved}
                        className="block rounded-xl border border-slate-200/70 p-2.5 text-xs transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                      >
                        <div className="font-medium text-slate-900 line-clamp-1 dark:text-slate-100">
                          {sv.questionSnapshot.statement}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {sv.questionSnapshot.subjectName} •{' '}
                          {sv.tags.join(', ') || 'bookmarked'}
                        </div>
                      </Link>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Weak Areas & Calendar Quick Links */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Priority Weak Topics
                </h2>
              </div>
              <Link
                to={ROUTES.revisionInsights}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Full Insights
              </Link>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ranked by overdue revisions, repeated mistakes, and low recall.
            </p>

            {summary.weakTopics.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                No weak topics identified yet. Complete practice quizzes to
                generate topic-level accuracy and mistake insights.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {summary.weakTopics.slice(0, 4).map((topic) => (
                  <div
                    key={topic.topicId}
                    className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {topic.topicName}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {topic.subjectName}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                      {topic.whySuggested}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        onClick={() =>
                          navigate(
                            `${ROUTES.revisionDue}?topicId=${topic.topicId}&autostart=1`,
                          )
                        }
                      >
                        Revise Topic
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        onClick={() =>
                          navigate(
                            `/app/practice/subject/${topic.globalSubjectId}/topic/${topic.topicId}`,
                          )
                        }
                      >
                        Practice Quiz
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Spaced-Repetition Schedule
                </h2>
              </div>
              <Link
                to={ROUTES.revisionCalendar}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Open Calendar
              </Link>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Active progression: 1 → 3 → 7 → 14 → 30 days.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-slate-500">Due Tomorrow</div>
                <div className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                  {summary.dueTomorrowCount}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="text-slate-500">Upcoming Later</div>
                <div className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                  {summary.upcomingCount}
                </div>
              </div>
            </div>
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => navigate(ROUTES.planner)}
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                Schedule Revisions in Study Planner
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
