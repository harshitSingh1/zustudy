import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchInput } from '@/components/ui/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { DeleteSubjectConfirmDialog } from '@/features/subjects/components/DeleteSubjectConfirmDialog';
import { SubjectCard } from '@/features/subjects/components/SubjectCard';
import { SubjectFormDialog } from '@/features/subjects/components/SubjectFormDialog';
import { SubjectStoriesStrip } from '@/features/subjects/components/SubjectStoriesStrip';
import { TopicFormDialog } from '@/features/subjects/components/TopicFormDialog';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import {
  filterAndSortSubjects,
  type SubjectSortField,
  type SubjectStatusFilter,
  useSubjectStore,
} from '@/store/useSubjectStore';
import type {
  SubjectCategoryKey,
  SubjectPriority,
  SubjectRecord,
  SubjectWithMetrics,
} from '@/types/domain';

export function SubjectsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const status = useSubjectStore((s) => s.status);
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const searchQuery = useSubjectStore((s) => s.searchQuery);
  const categoryFilter = useSubjectStore((s) => s.categoryFilter);
  const priorityFilter = useSubjectStore((s) => s.priorityFilter);
  const statusFilter = useSubjectStore((s) => s.statusFilter);
  const sortBy = useSubjectStore((s) => s.sortBy);
  const viewMode = useSubjectStore((s) => s.viewMode);

  const loadSubjects = useSubjectStore((s) => s.loadSubjects);
  const setSearchQuery = useSubjectStore((s) => s.setSearchQuery);
  const setCategoryFilter = useSubjectStore((s) => s.setCategoryFilter);
  const setPriorityFilter = useSubjectStore((s) => s.setPriorityFilter);
  const setStatusFilter = useSubjectStore((s) => s.setStatusFilter);
  const setSortBy = useSubjectStore((s) => s.setSortBy);
  const setViewMode = useSubjectStore((s) => s.setViewMode);
  const clearFilters = useSubjectStore((s) => s.clearFilters);

  const [subjectFormOpen, setSubjectFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectRecord | null>(null);
  const [deletingItem, setDeletingItem] = useState<SubjectWithMetrics | null>(null);
  const [topicDialogSubject, setTopicDialogSubject] = useState<SubjectRecord | null>(
    null,
  );

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  const filteredSubjects = filterAndSortSubjects(subjectsWithMetrics, {
    searchQuery,
    categoryFilter,
    priorityFilter,
    statusFilter,
    sortBy,
  });

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    categoryFilter !== 'all' ||
    priorityFilter !== 'all' ||
    statusFilter !== 'all';

  function handleOpenCreateSubject() {
    setEditingSubject(null);
    setSubjectFormOpen(true);
  }

  function handleOpenEditSubject(subject: SubjectRecord) {
    setEditingSubject(subject);
    setSubjectFormOpen(true);
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      <PageHeader
        icon={<BookOpen className="size-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="subjects-open-planner-button"
              leadingIcon={<Sparkles className="size-4 text-primary" />}
              onClick={() => navigate(ROUTES.planner)}
            >
              {t('nav.planner')}
            </Button>
            <Button
              type="button"
              size="sm"
              data-testid="add-subject-button"
              leadingIcon={<Plus className="size-4" />}
              onClick={handleOpenCreateSubject}
            >
              {t('subjects.page.addSubject')}
            </Button>
          </div>
        }
      />

      {/* Subject Stories Strip at the top of /app/subjects */}
      <SubjectStoriesStrip
        subjectsWithMetrics={subjectsWithMetrics}
        onAddSubjectClick={handleOpenCreateSubject}
      />

      {/* Search, Filter, Sort & View Controls */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <SearchInput
                aria-label={t('ui.search')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery('')}
                placeholder={t('subjects.page.searchPlaceholder')}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Category Filter */}
              <select
                aria-label={t('subjects.page.filterCategory')}
                data-testid="subjects-category-filter"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as SubjectCategoryKey | 'all')
                }
                className="h-9 rounded-lg border border-border-input bg-surface px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="all">{t('subjects.filter.allCategories')}</option>
                <option value="competitive">
                  {t('subjects.filter.category.competitive')}
                </option>
                <option value="college">{t('subjects.filter.category.college')}</option>
                <option value="school">{t('subjects.filter.category.school')}</option>
                <option value="custom">{t('subjects.filter.category.custom')}</option>
              </select>

              {/* Priority Filter */}
              <select
                aria-label={t('subjects.page.filterPriority')}
                data-testid="subjects-priority-filter"
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as SubjectPriority | 'all')
                }
                className="h-9 rounded-lg border border-border-input bg-surface px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="all">{t('subjects.filter.allPriorities')}</option>
                <option value="high">{t('subjects.filter.priority.high')}</option>
                <option value="medium">{t('subjects.filter.priority.medium')}</option>
                <option value="low">{t('subjects.filter.priority.low')}</option>
              </select>

              {/* Status Filter */}
              <select
                aria-label={t('subjects.page.filterStatus')}
                data-testid="subjects-status-filter"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as SubjectStatusFilter)
                }
                className="h-9 rounded-lg border border-border-input bg-surface px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="all">{t('subjects.filter.status.all')}</option>
                <option value="active">{t('subjects.filter.status.active')}</option>
                <option value="inactive">{t('subjects.filter.status.inactive')}</option>
              </select>

              {/* Sort Selector */}
              <select
                aria-label={t('subjects.page.sortBy')}
                data-testid="subjects-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SubjectSortField)}
                className="h-9 rounded-lg border border-border-input bg-surface px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="priority">{t('subjects.sort.priority')}</option>
                <option value="name">{t('subjects.sort.name')}</option>
                <option value="progress">{t('subjects.sort.progress')}</option>
                <option value="updatedAt">{t('subjects.sort.updatedAt')}</option>
              </select>

              {/* View Mode Toggle (Grid vs List) */}
              <div
                role="group"
                aria-label="View mode"
                className="inline-flex items-center rounded-lg border border-border bg-background p-0.5"
              >
                <button
                  type="button"
                  aria-label={t('subjects.page.viewGrid')}
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'rounded-md p-1.5 transition-colors',
                    viewMode === 'grid'
                      ? 'bg-primary text-background'
                      : 'text-foreground-soft hover:text-foreground',
                  )}
                >
                  <LayoutGrid aria-hidden="true" className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={t('subjects.page.viewList')}
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'rounded-md p-1.5 transition-colors',
                    viewMode === 'list'
                      ? 'bg-primary text-background'
                      : 'text-foreground-soft hover:text-foreground',
                  )}
                >
                  <List aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-subtle">
            <span className="numeric-tabular">
              {t('subjects.page.showingCount')
                .replace('{shown}', String(filteredSubjects.length))
                .replace('{total}', String(subjectsWithMetrics.length))}
            </span>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                leadingIcon={<RotateCcw className="size-3.5" />}
                onClick={clearFilters}
              >
                {t('subjects.page.clearFilters')}
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Main Content Area */}
      {status === 'loading' && subjectsWithMetrics.length === 0 ? (
        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          aria-label={t('ui.loading')}
        >
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : subjectsWithMetrics.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('subjects.empty.title')}
          description={t('subjects.empty.description')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              leadingIcon={<Plus className="size-4" />}
              onClick={handleOpenCreateSubject}
            >
              {t('subjects.empty.addFirst')}
            </Button>
          }
        />
      ) : filteredSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('subjects.empty.filteredTitle')}
          description={t('subjects.empty.filteredDescription')}
          primaryAction={
            <Button
              type="button"
              variant="outline"
              size="sm"
              leadingIcon={<RotateCcw className="size-4" />}
              onClick={clearFilters}
            >
              {t('subjects.page.clearFilters')}
            </Button>
          }
        />
      ) : (
        <div
          className={cn(
            viewMode === 'grid'
              ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
              : 'flex flex-col gap-3',
          )}
        >
          {filteredSubjects.map((item) => (
            <SubjectCard
              key={item.subject.id}
              item={item}
              viewMode={viewMode}
              onEdit={handleOpenEditSubject}
              onDelete={(target) => setDeletingItem(target)}
              onAddTopic={(subj) => setTopicDialogSubject(subj)}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      <SubjectFormDialog
        open={subjectFormOpen}
        onOpenChange={setSubjectFormOpen}
        editingSubject={editingSubject}
      />

      {/* Delete Subject Confirmation Modal */}
      <DeleteSubjectConfirmDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
        subjectWithMetrics={deletingItem}
      />

      {/* Quick Add Topic Modal from Subject Card */}
      {topicDialogSubject ? (
        <TopicFormDialog
          open={Boolean(topicDialogSubject)}
          onOpenChange={(open) => {
            if (!open) setTopicDialogSubject(null);
          }}
          subjectId={topicDialogSubject.id}
          editingTopic={null}
        />
      ) : null}
    </PageContainer>
  );
}
