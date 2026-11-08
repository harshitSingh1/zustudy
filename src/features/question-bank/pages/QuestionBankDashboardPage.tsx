import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  Eye,
  FileUp,
  FolderTree,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { QuestionBankHeaderNav } from '@/features/question-bank/components/QuestionBankHeaderNav';
import { QuestionPreviewCard } from '@/features/question-bank/components/QuestionPreviewCard';
import { useTranslation } from '@/i18n';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import type {
  QuestionDifficulty,
  QuestionRecord,
  QuestionSortField,
  QuestionStatus,
  QuestionType,
} from '@/types/domain';

export function QuestionBankDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const {
    isHydrated,
    loadQuestionBank,
    questions,
    filteredQuestions,
    taxonomy,
    importBatches,
    analytics,
    filters,
    setFilters,
    resetFilters,
    selectedQuestionIds,
    toggleSelectQuestion,
    selectAllFiltered,
    clearSelection,
    duplicateQuestion,
    transitionQuestionStatus,
    bulkTransitionStatus,
    deleteQuestion,
    seedSampleQuestions,
    publishAllSampleQuestions,
  } = useQuestionBankStore();

  const [activeTab, setActiveTab] = useState<'overview' | 'browser'>('overview');
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);
  const [inspectingQuestion, setInspectingQuestion] =
    useState<QuestionRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  useEffect(() => {
    if (!isHydrated) {
      void loadQuestionBank();
    }
  }, [isHydrated, loadQuestionBank]);

  const availableTopics = useMemo(() => {
    if (!filters.subjectId || filters.subjectId === 'all') {
      return taxonomy.topics.filter((top) => top.parentTopicId === null);
    }
    return taxonomy.topics.filter(
      (top) =>
        top.subjectId === filters.subjectId && top.parentTopicId === null,
    );
  }, [taxonomy.topics, filters.subjectId]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredQuestions.length / pageSize),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedQuestions = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredQuestions.slice(start, start + pageSize);
  }, [filteredQuestions, safePage]);

  const recentlyEdited = useMemo(() => {
    return [...questions]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 6);
  }, [questions]);

  const handleLoadSampleQuestions = async (initialStatus: QuestionStatus) => {
    const res = await seedSampleQuestions(initialStatus);
    setSeedFeedback(
      t('questionBank.sample.seededFeedback')
        .replace('{added}', String(res.addedCount))
        .replace('{skipped}', String(res.skippedCount)),
    );
  };

  const handlePublishSamples = async () => {
    await publishAllSampleQuestions();
    setSeedFeedback('All valid sample questions are now published.');
  };

  const handleDuplicate = async (qId: string) => {
    const copy = await duplicateQuestion(qId);
    navigate(`/app/admin/questions/${copy.id}`);
  };

  const handleDeleteConfirmed = async (qId: string) => {
    await deleteQuestion(qId);
    setConfirmDeleteId(null);
    if (inspectingQuestion?.id === qId) {
      setInspectingQuestion(null);
    }
  };

  const getSubjectName = (subjectId: string) =>
    taxonomy.subjects.find((s) => s.id === subjectId)?.name ?? subjectId;

  const getTopicName = (topicId: string) =>
    taxonomy.topics.find((top) => top.id === topicId)?.name ?? topicId;

  return (
    <PageContainer className="space-y-6 pb-12">
      <QuestionBankHeaderNav />

      {/* View Mode Segmented Switcher (Overview vs Browser) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Question Bank Workspace Views"
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={cn(
              'rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              activeTab === 'overview'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground-soft hover:text-foreground',
            )}
          >
            {t('questionBank.tabs.overview')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'browser'}
            onClick={() => setActiveTab('browser')}
            className={cn(
              'rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              activeTab === 'browser'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground-soft hover:text-foreground',
            )}
          >
            {t('questionBank.tabs.browser')} ({filteredQuestions.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleLoadSampleQuestions('published')}
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            {t('questionBank.actions.loadSampleBank')}
          </Button>
          {analytics.sampleQuestionsCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handlePublishSamples()}
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              {t('questionBank.actions.publishSampleBank')}
            </Button>
          )}
        </div>
      </div>

      {seedFeedback && (
        <div
          role="status"
          className="flex items-center justify-between rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-xs font-medium text-foreground"
        >
          <span>{seedFeedback}</span>
          <button
            type="button"
            onClick={() => setSeedFeedback(null)}
            className="text-xs underline"
          >
            {t('ui.close')}
          </button>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="p-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t('questionBank.stats.total')}
          </div>
          <div className="mt-1 text-2xl font-bold numeric-tabular text-foreground">
            {analytics.totalQuestions}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t('questionBank.stats.published')}
          </div>
          <div className="mt-1 text-2xl font-bold numeric-tabular text-success">
            {analytics.publishedCount}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t('questionBank.stats.draft')}
          </div>
          <div className="mt-1 text-2xl font-bold numeric-tabular text-foreground">
            {analytics.draftCount}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t('questionBank.stats.pendingReview')}
          </div>
          <div className="mt-1 text-2xl font-bold numeric-tabular text-warning">
            {analytics.pendingReviewCount}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t('questionBank.stats.approved')}
          </div>
          <div className="mt-1 text-2xl font-bold numeric-tabular text-primary">
            {analytics.approvedCount}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t('questionBank.stats.archived')}
          </div>
          <div className="mt-1 text-2xl font-bold numeric-tabular text-foreground-muted">
            {analytics.archivedCount}
          </div>
        </Card>
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* Sample Bank Seeding Callout when bank is empty */}
          {analytics.totalQuestions === 0 && (
            <Card className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-foreground">
                  {t('questionBank.sample.bannerTitle')}
                </h2>
                <p className="text-sm text-foreground-muted">
                  {t('questionBank.sample.bannerDescription')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleLoadSampleQuestions('published')}
                >
                  {t('questionBank.actions.loadSampleBank')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleLoadSampleQuestions('draft')}
                >
                  Load Samples as Draft
                </Button>
              </div>
            </Card>
          )}

          {/* Quick Actions Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              to={ROUTES.adminQuestionNew}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:bg-surface-hover"
            >
              <PlusCircle className="h-5 w-5 text-primary shrink-0" />
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {t('questionBank.actions.addQuestion')}
                </div>
                <div className="text-xs text-foreground-muted">
                  6 supported types
                </div>
              </div>
            </Link>

            <Link
              to={ROUTES.adminQuestionImport}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:bg-surface-hover"
            >
              <FileUp className="h-5 w-5 text-primary shrink-0" />
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {t('questionBank.actions.bulkImport')}
                </div>
                <div className="text-xs text-foreground-muted">
                  CSV & JSON pipeline
                </div>
              </div>
            </Link>

            <Link
              to={ROUTES.adminQuestionReview}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:bg-surface-hover"
            >
              <ClipboardCheck className="h-5 w-5 text-primary shrink-0" />
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {t('questionBank.actions.reviewQueue')}
                </div>
                <div className="text-xs text-foreground-muted numeric-tabular">
                  {analytics.pendingReviewCount} pending
                </div>
              </div>
            </Link>

            <Link
              to={ROUTES.adminQuestionTaxonomy}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:bg-surface-hover"
            >
              <FolderTree className="h-5 w-5 text-primary shrink-0" />
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {t('questionBank.actions.manageTaxonomy')}
                </div>
                <div className="text-xs text-foreground-muted numeric-tabular">
                  {taxonomy.subjects.length} subjects · {taxonomy.topics.length}{' '}
                  topics
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setActiveTab('browser')}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:bg-surface-hover"
            >
              <Search className="h-5 w-5 text-primary shrink-0" />
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {t('questionBank.actions.browseQuestions')}
                </div>
                <div className="text-xs text-foreground-muted numeric-tabular">
                  Search & bulk edit
                </div>
              </div>
            </button>
          </div>

          {/* Subject & Exam Breakdowns */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground">
                  {t('questionBank.breakdown.bySubject')}
                </h2>
                <Link
                  to={ROUTES.adminQuestionTaxonomy}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {t('questionBank.actions.manageTaxonomy')}
                </Link>
              </div>
              <div className="space-y-3">
                {analytics.bySubject.map((item) => {
                  const pct =
                    analytics.totalQuestions > 0
                      ? Math.round(
                          (item.total / analytics.totalQuestions) * 100,
                        )
                      : 0;
                  return (
                    <div key={item.subjectId} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setFilters({ subjectId: item.subjectId });
                            setActiveTab('browser');
                          }}
                          className="font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {item.subjectName}
                        </button>
                        <span className="numeric-tabular text-foreground-muted">
                          {item.total} total · {item.published} published ·{' '}
                          {item.draft} draft
                        </span>
                      </div>
                      <Progress
                        value={pct}
                        tone="primary"
                        label={item.subjectName}
                      />
                    </div>
                  );
                })}
              </div>
            </Card>

            <div className="space-y-6">
              <Card className="space-y-4 p-5">
                <h2 className="text-base font-bold text-foreground">
                  {t('questionBank.breakdown.byExam')}
                </h2>
                <div className="space-y-2.5">
                  {analytics.byExam.map((exam) => (
                    <div
                      key={exam.examId}
                      className="flex items-center justify-between border-b border-border pb-2 text-xs last:border-none last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFilters({ examId: exam.examId });
                          setActiveTab('browser');
                        }}
                        className="font-semibold text-foreground hover:text-primary hover:underline text-left"
                      >
                        {exam.examName}
                      </button>
                      <span className="numeric-tabular text-foreground-muted shrink-0">
                        {exam.total} total ({exam.published} published)
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="space-y-3 p-5">
                <h2 className="text-base font-bold text-foreground">
                  {t('questionBank.breakdown.byDifficulty')}
                </h2>
                <div className="grid grid-cols-3 gap-3 text-center">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        setFilters({ difficulty: diff });
                        setActiveTab('browser');
                      }}
                      className="rounded-lg border border-border bg-background-Elevated p-3 transition-colors hover:border-primary"
                    >
                      <div className="text-xs font-medium text-foreground-muted">
                        {t(`questionBank.difficulty.${diff}`)}
                      </div>
                      <div className="mt-1 text-xl font-bold numeric-tabular text-foreground">
                        {analytics.byDifficulty[diff]}
                      </div>
                    </button>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {/* Recent Imports & Recently Edited */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground">
                  {t('questionBank.breakdown.recentlyEdited')}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('browser')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {t('questionBank.actions.browseQuestions')}
                </button>
              </div>
              {recentlyEdited.length === 0 ? (
                <p className="text-sm text-foreground-muted">
                  {t('questionBank.breakdown.noQuestionsYet')}
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentlyEdited.map((q) => (
                    <div
                      key={q.id}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          to={`/app/admin/questions/${q.id}`}
                          className="line-clamp-1 text-sm font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {q.statement}
                        </Link>
                        <div className="text-xs text-foreground-muted">
                          {getSubjectName(q.subjectId)} ·{' '}
                          {getTopicName(q.topicId)} ·{' '}
                          {t(`questionBank.status.${q.status}`)} · v{q.version}
                        </div>
                      </div>
                      <Link
                        to={`/app/admin/questions/${q.id}`}
                        className="text-xs font-semibold text-primary hover:underline shrink-0"
                      >
                        {t('questionBank.browser.edit')}
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground">
                  {t('questionBank.breakdown.recentImports')}
                </h2>
                <Link
                  to={ROUTES.adminQuestionImport}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {t('questionBank.actions.bulkImport')}
                </Link>
              </div>
              {importBatches.length === 0 ? (
                <p className="text-sm text-foreground-muted">
                  {t('questionBank.breakdown.noImportsYet')}
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {importBatches.slice(0, 5).map((batch) => (
                    <div
                      key={batch.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0"
                    >
                      <div>
                        <div className="font-semibold text-foreground">
                          {batch.fileName} ({batch.format.toUpperCase()})
                        </div>
                        <div className="text-foreground-muted">
                          {batch.summaryNotes}
                        </div>
                      </div>
                      <span className="numeric-tabular text-foreground-muted shrink-0">
                        {batch.createdAt.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : (
        /* QUESTION BANK BROWSER TAB */
        <div className="space-y-4">
          <Card className="space-y-4 p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
              <div className="md:col-span-2">
                <label htmlFor="qb-search-input" className="sr-only">
                  {t('ui.search')}
                </label>
                <Input
                  id="qb-search-input"
                  value={filters.query ?? ''}
                  onChange={(e) => {
                    setFilters({ query: e.target.value });
                    setCurrentPage(1);
                  }}
                  placeholder={t('questionBank.browser.searchPlaceholder')}
                />
              </div>

              <div>
                <select
                  aria-label="Filter by Subject"
                  value={filters.subjectId ?? 'all'}
                  onChange={(e) => {
                    setFilters({ subjectId: e.target.value });
                    setCurrentPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="all">
                    {t('questionBank.browser.filterSubject')}
                  </option>
                  {taxonomy.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  aria-label="Filter by Topic"
                  value={filters.topicId ?? 'all'}
                  onChange={(e) => {
                    setFilters({ topicId: e.target.value });
                    setCurrentPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="all">
                    {t('questionBank.browser.filterTopic')}
                  </option>
                  {availableTopics.map((top) => (
                    <option key={top.id} value={top.id}>
                      {top.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  aria-label="Filter by Exam"
                  value={filters.examId ?? 'all'}
                  onChange={(e) => {
                    setFilters({ examId: e.target.value });
                    setCurrentPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="all">
                    {t('questionBank.browser.filterExam')}
                  </option>
                  {taxonomy.exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  aria-label="Filter by Question Type"
                  value={filters.type ?? 'all'}
                  onChange={(e) => {
                    setFilters({
                      type: e.target.value as QuestionType | 'all',
                    });
                    setCurrentPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="all">
                    {t('questionBank.browser.filterType')}
                  </option>
                  {(
                    [
                      'single_choice',
                      'multiple_select',
                      'true_false',
                      'numerical',
                      'fill_blank',
                      'short_answer',
                    ] as const
                  ).map((qType) => (
                    <option key={qType} value={qType}>
                      {t(`questionBank.type.${qType}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  aria-label="Filter by Difficulty"
                  value={filters.difficulty ?? 'all'}
                  onChange={(e) => {
                    setFilters({
                      difficulty: e.target.value as QuestionDifficulty | 'all',
                    });
                    setCurrentPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="all">
                    {t('questionBank.browser.filterDifficulty')}
                  </option>
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <option key={diff} value={diff}>
                      {t(`questionBank.difficulty.${diff}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  aria-label="Filter by Status"
                  value={filters.status ?? 'all'}
                  onChange={(e) => {
                    setFilters({
                      status: e.target.value as QuestionStatus | 'all',
                    });
                    setCurrentPage(1);
                  }}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="all">
                    {t('questionBank.browser.filterStatus')}
                  </option>
                  {(
                    [
                      'draft',
                      'pending_review',
                      'approved',
                      'published',
                      'rejected',
                      'archived',
                    ] as const
                  ).map((st) => (
                    <option key={st} value={st}>
                      {t(`questionBank.status.${st}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter by Language"
                  value={filters.language ?? 'all'}
                  onChange={(e) => {
                    setFilters({
                      language: e.target.value as 'en' | 'hi' | 'all',
                    });
                    setCurrentPage(1);
                  }}
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-foreground"
                >
                  <option value="all">
                    {t('questionBank.browser.filterLanguage')}
                  </option>
                  <option value="en">English (EN)</option>
                  <option value="hi">Hindi (HI)</option>
                </select>

                <select
                  aria-label="Sort Questions"
                  value={filters.sortBy ?? 'updatedAt'}
                  onChange={(e) =>
                    setFilters({
                      sortBy: e.target.value as QuestionSortField,
                    })
                  }
                  className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-foreground"
                >
                  <option value="updatedAt">
                    {t('questionBank.browser.sortByUpdated')}
                  </option>
                  <option value="createdAt">
                    {t('questionBank.browser.sortByCreated')}
                  </option>
                  <option value="difficulty">
                    {t('questionBank.browser.sortByDifficulty')}
                  </option>
                  <option value="marks">
                    {t('questionBank.browser.sortByMarks')}
                  </option>
                </select>

                <label className="inline-flex items-center gap-1.5 text-foreground-soft">
                  <input
                    type="checkbox"
                    checked={Boolean(filters.includeArchived)}
                    onChange={(e) =>
                      setFilters({ includeArchived: e.target.checked })
                    }
                    className="rounded border-border"
                  />
                  <span>{t('questionBank.browser.includeArchived')}</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resetFilters();
                    setCurrentPage(1);
                  }}
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  {t('questionBank.browser.resetFilters')}
                </Button>
              </div>
            </div>
          </Card>

          {/* Bulk Action Bar */}
          {selectedQuestionIds.length > 0 && (
            <Card className="flex flex-wrap items-center justify-between gap-3 border-primary/40 bg-primary/5 px-4 py-3">
              <div className="text-xs font-semibold text-foreground">
                {t('questionBank.browser.selectedCount').replace(
                  '{count}',
                  String(selectedQuestionIds.length),
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void bulkTransitionStatus('pending_review')}
                >
                  {t('questionBank.browser.bulkSubmitReview')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void bulkTransitionStatus('approved')}
                >
                  {t('questionBank.browser.bulkApprove')}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => void bulkTransitionStatus('published')}
                >
                  {t('questionBank.browser.bulkPublish')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void bulkTransitionStatus('archived')}
                >
                  {t('questionBank.browser.bulkArchive')}
                </Button>
                <Button size="sm" variant="ghost" onClick={clearSelection}>
                  {t('ui.close')}
                </Button>
              </div>
            </Card>
          )}

          {/* Question List */}
          {paginatedQuestions.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-foreground-muted">
                No questions match the current filters.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => resetFilters()}
                >
                  {t('questionBank.browser.resetFilters')}
                </Button>
                <Link
                  to={ROUTES.adminQuestionNew}
                  className={buttonVariants({ variant: 'primary', size: 'sm' })}
                >
                  {t('questionBank.actions.addQuestion')}
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1 text-xs text-foreground-muted">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={
                      selectedQuestionIds.length > 0 &&
                      selectedQuestionIds.length === filteredQuestions.length
                    }
                    onChange={(e) =>
                      e.target.checked
                        ? selectAllFiltered()
                        : clearSelection()
                    }
                    className="rounded border-border"
                  />
                  <span>Select all {filteredQuestions.length} matching</span>
                </label>
                <span className="numeric-tabular">
                  Page {safePage} of {totalPages}
                </span>
              </div>

              {paginatedQuestions.map((q) => (
                <Card
                  key={q.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      aria-label={`Select question ${q.id}`}
                      checked={selectedQuestionIds.includes(q.id)}
                      onChange={() => toggleSelectQuestion(q.id)}
                      className="mt-1 rounded border-border"
                    />
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-foreground-muted">
                        <span className="font-mono">{q.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-foreground">
                          {getSubjectName(q.subjectId)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getTopicName(q.topicId)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t(`questionBank.type.${q.type}`)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t(`questionBank.difficulty.${q.difficulty}`)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="numeric-tabular">
                          +{q.marks} / -{q.negativeMarks}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{q.language}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-primary">
                          {t(`questionBank.status.${q.status}`)}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-foreground">
                        {q.statement}
                      </p>

                      <div className="text-xs text-foreground-muted">
                        Updated {q.updatedAt.slice(0, 10)} · Version v
                        {q.version}
                        {q.source.isSampleData ? ' · Sample Content' : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setInspectingQuestion(q)}
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Link
                      to={`/app/admin/questions/${q.id}`}
                      className={buttonVariants({
                        variant: 'secondary',
                        size: 'sm',
                      })}
                    >
                      <Edit3 className="mr-1 h-3.5 w-3.5" />
                      {t('questionBank.browser.edit')}
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleDuplicate(q.id)}
                    >
                      <Copy className="mr-1 h-3.5 w-3.5" />
                      {t('questionBank.browser.duplicate')}
                    </Button>
                    {q.status !== 'archived' ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void transitionQuestionStatus({
                            questionId: q.id,
                            nextStatus: 'archived',
                          })
                        }
                      >
                        <Archive className="mr-1 h-3.5 w-3.5" />
                        {t('questionBank.browser.archive')}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void transitionQuestionStatus({
                            questionId: q.id,
                            nextStatus: 'draft',
                          })
                        }
                      >
                        {t('questionBank.browser.restoreDraft')}
                      </Button>
                    )}
                    {confirmDeleteId === q.id ? (
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleDeleteConfirmed(q.id)}
                        >
                          Confirm Delete
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${q.id}`}
                        onClick={() => setConfirmDeleteId(q.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    )}
                  </div>
                </Card>
              ))}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-xs numeric-tabular text-foreground-muted">
                    Page {safePage} of {totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Inspect / Preview Modal */}
      {inspectingQuestion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question Preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Question Inspection ({inspectingQuestion.id})
              </h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setInspectingQuestion(null)}
              >
                {t('ui.close')}
              </Button>
            </div>
            <QuestionPreviewCard
              question={inspectingQuestion}
              taxonomy={taxonomy}
              showExplanation
            />
            <div className="flex justify-end gap-2">
              <Link
                to={`/app/admin/questions/${inspectingQuestion.id}`}
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                {t('questionBank.browser.edit')}
              </Link>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setInspectingQuestion(null)}
              >
                {t('ui.close')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
