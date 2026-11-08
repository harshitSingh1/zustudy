import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  History,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { usePracticeStore } from '@/store/usePracticeStore';
import type { PracticeHistoryFilterState, QuizAttemptStatus } from '@/types/domain';

const PAGE_SIZE = 10;

export function PracticeHistoryPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const isLoading = usePracticeStore((s) => s.isLoading);
  const isHydrated = usePracticeStore((s) => s.isHydrated);
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const examDiscovery = usePracticeStore((s) => s.examDiscovery);
  const historyFilters = usePracticeStore((s) => s.historyFilters);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);
  const setHistoryFilters = usePracticeStore((s) => s.setHistoryFilters);
  const resetHistoryFilters = usePracticeStore((s) => s.resetHistoryFilters);
  const getFilteredAttempts = usePracticeStore((s) => s.getFilteredAttempts);
  const abandonAttempt = usePracticeStore((s) => s.abandonAttempt);

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    void loadPracticeArena();
  }, [loadPracticeArena]);

  const filteredAttempts = getFilteredAttempts();
  const paginatedAttempts = filteredAttempts.slice(0, visibleCount);

  if (isLoading && !isHydrated) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </PageContainer>
    );
  }

  return (
    <PageContainer
      data-testid="practice-history-page"
      className="flex flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={ROUTES.practice}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft className="size-4" />
          {t('practice.discovery.backToArena')}
        </Link>

        <Button
          type="button"
          size="sm"
          leadingIcon={<Play className="size-4" />}
          onClick={() => navigate(ROUTES.practice)}
        >
          {t('practice.arena.startPracticing')}
        </Button>
      </div>

      <div>
        <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          {t('practice.history.title')}
        </h1>
        <p className="text-sm text-foreground-soft">
          {t('practice.history.subtitle')}
        </p>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
            <Input
              value={historyFilters.query}
              onChange={(e) => setHistoryFilters({ query: e.target.value })}
              placeholder={t('practice.history.searchPlaceholder')}
              data-testid="history-search-input"
              className="pl-9 text-xs"
            />
          </div>

          <select
            value={historyFilters.subjectId}
            onChange={(e) => setHistoryFilters({ subjectId: e.target.value })}
            data-testid="history-subject-filter"
            className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground"
          >
            <option value="all">{t('practice.setup.allSubjects')}</option>
            {subjectDiscovery.map((subj) => (
              <option key={subj.subjectId} value={subj.subjectId}>
                {language === 'hi' && subj.nameHi ? subj.nameHi : subj.name}
              </option>
            ))}
          </select>

          <select
            value={historyFilters.examId}
            onChange={(e) => setHistoryFilters({ examId: e.target.value })}
            data-testid="history-exam-filter"
            className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground"
          >
            <option value="all">{t('practice.setup.allExams')}</option>
            {examDiscovery.map((ex) => (
              <option key={ex.examId} value={ex.examId}>
                {language === 'hi' && ex.nameHi ? ex.nameHi : ex.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={historyFilters.status}
              onChange={(e) =>
                setHistoryFilters({
                  status: e.target.value as QuizAttemptStatus | 'all',
                })
              }
              data-testid="history-status-filter"
              className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground"
            >
              <option value="all">{t('practice.history.statusAll')}</option>
              <option value="completed">
                {t('practice.history.statusCompleted')}
              </option>
              <option value="expired">
                {t('practice.history.statusExpired')}
              </option>
              <option value="in_progress">
                {t('practice.history.statusInProgress')}
              </option>
              <option value="abandoned">
                {t('practice.history.statusAbandoned')}
              </option>
            </select>

            <select
              value={historyFilters.sortBy}
              onChange={(e) =>
                setHistoryFilters({
                  sortBy: e.target.value as PracticeHistoryFilterState['sortBy'],
                })
              }
              data-testid="history-sort-select"
              className="h-10 rounded-xl border border-border bg-background px-2.5 text-xs font-medium text-foreground"
            >
              <option value="date_desc">Newest</option>
              <option value="date_asc">Oldest</option>
              <option value="score_desc">Highest Score</option>
              <option value="accuracy_desc">Highest Accuracy</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Attempts List */}
      {filteredAttempts.length === 0 ? (
        <EmptyState
          icon={<History className="size-6" />}
          title={t('practice.history.emptyTitle')}
          description={t('practice.history.emptyDesc')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(ROUTES.practice)}
            >
              {t('practice.arena.startPracticing')}
            </Button>
          }
          secondaryAction={
            historyFilters.query ||
            historyFilters.subjectId !== 'all' ||
            historyFilters.examId !== 'all' ||
            historyFilters.status !== 'all' ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={resetHistoryFilters}
              >
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {paginatedAttempts.map((attempt) => {
            const isFinished =
              attempt.status === 'completed' || attempt.status === 'expired';
            const isResumable =
              attempt.status === 'in_progress' || attempt.status === 'paused';
            const summary = attempt.scoreSummary;
            const subjectsList = Array.from(
              new Set(attempt.questionSnapshots.map((s) => s.subjectName)),
            ).join(', ');

            return (
              <Card
                key={attempt.id}
                data-testid={`history-attempt-card-${attempt.id}`}
              >
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-bold text-foreground">
                        {attempt.config.title}
                      </h2>
                      <Badge
                        variant={
                          attempt.status === 'completed'
                            ? 'success'
                            : attempt.status === 'expired'
                              ? 'warning'
                              : attempt.status === 'abandoned'
                                ? 'outline'
                                : 'primary'
                        }
                      >
                        {attempt.status}
                      </Badge>
                      {summary?.isProvisionalScore ? (
                        <Badge variant="outline">
                          {t('practice.results.provisionalBadge')}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-soft numeric-tabular">
                      <span>{attempt.startedAt.slice(0, 10)}</span>
                      <span>·</span>
                      <span>{subjectsList || attempt.config.mode}</span>
                      <span>·</span>
                      <span>{attempt.questionSnapshots.length} Qs</span>
                      {summary ? (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-foreground">
                            Net Score: {summary.netScore} /{' '}
                            {summary.totalPossibleMarks}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-foreground">
                            Accuracy: {summary.accuracyPercentage}%
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {formatDuration(
                              Math.max(1000, summary.totalTimeTakenMs),
                            )}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isFinished ? (
                      <Link
                        to={`/app/practice/results/${attempt.id}`}
                        data-testid={`history-view-report-${attempt.id}`}
                        className={buttonVariants({
                          variant: 'outline',
                          size: 'sm',
                        })}
                      >
                        <CheckCircle2 className="size-4" />
                        {t('practice.history.viewReport')}
                      </Link>
                    ) : null}

                    {isResumable ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          data-testid={`history-resume-${attempt.id}`}
                          onClick={() =>
                            navigate(`/app/practice/session/${attempt.id}`)
                          }
                        >
                          {t('practice.history.resumeAttempt')}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          data-testid={`history-abandon-${attempt.id}`}
                          leadingIcon={<Trash2 className="size-3.5" />}
                          onClick={() => void abandonAttempt(attempt.id)}
                        >
                          {t('practice.history.abandonAttempt')}
                        </Button>
                      </>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {filteredAttempts.length > visibleCount ? (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              >
                Load More ({filteredAttempts.length - visibleCount} remaining)
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </PageContainer>
  );
}
