import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FocusModeButton } from '@/components/ui/FocusModeButton';
import { Skeleton } from '@/components/ui/skeleton';
import { SubjectCard } from '@/features/subjects/components/SubjectCard';
import { SubjectFormDialog } from '@/features/subjects/components/SubjectFormDialog';
import { SubjectStoriesStrip } from '@/features/subjects/components/SubjectStoriesStrip';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { usePracticeStore } from '@/store/usePracticeStore';
import {
  filterAndSortSubjects,
  type SubjectSortField,
  useSubjectStore,
} from '@/store/useSubjectStore';
import type {
  SubjectCategoryKey,
  SubjectRecord,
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

  const loadSubjects = useSubjectStore((s) => s.loadSubjects);
  const migrateLegacySubjects = useSubjectStore((s) => s.migrateLegacySubjects);
  const setSearchQuery = useSubjectStore((s) => s.setSearchQuery);
  const setCategoryFilter = useSubjectStore((s) => s.setCategoryFilter);
  const setSortBy = useSubjectStore((s) => s.setSortBy);
  const clearFilters = useSubjectStore((s) => s.clearFilters);

  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  const [subjectFormOpen, setSubjectFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectRecord | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadSubjects().then(async () => {
      if (useSubjectStore.getState().subjectsWithMetrics.length === 0) {
        await migrateLegacySubjects({ ensureAllCoreSubjects: true });
      }
    });
    void loadPracticeArena();
  }, [loadSubjects, migrateLegacySubjects, loadPracticeArena]);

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
    priorityFilter !== 'all';

  function handleOpenEditSubject(subject: SubjectRecord) {
    setEditingSubject(subject);
    setSubjectFormOpen(true);
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      <h1 className="sr-only">{t('nav.subjects')}</h1>

      {/* Subject Stories Strip at the top of /app/subjects */}
      <div data-tour-target="subjects.stories">
        <SubjectStoriesStrip subjectsWithMetrics={subjectsWithMetrics} />
      </div>

      {/* Search, Focus Mode, Filter & Sort Controls */}
      <Card data-tour-target="subjects.controls">
        <CardContent className="flex flex-col gap-2 p-2.5 sm:gap-3.5 sm:p-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Variable Length Search Bar: Icon on small screens, fluid proper search bar on larger screens */}
            <div
              className={cn(
                'relative flex items-center sm:flex-1 sm:min-w-[170px] sm:max-w-xs md:max-w-sm lg:max-w-md',
                (isSearchOpen || searchQuery) && 'min-w-0 flex-1',
              )}
            >
              {!isSearchOpen && !searchQuery && (
                <button
                  type="button"
                  aria-label={t('ui.search')}
                  data-testid="subjects-search-toggle-btn"
                  onClick={() => {
                    setIsSearchOpen(true);
                    setTimeout(() => searchInputRef.current?.focus(), 60);
                  }}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-surface text-foreground-soft shadow-xs transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary active:scale-95 sm:hidden"
                  title={t('ui.search')}
                >
                  <Search className="size-4" />
                </button>
              )}

              <div
                className={cn(
                  'relative w-full items-center',
                  isSearchOpen || searchQuery ? 'flex' : 'hidden sm:flex',
                )}
              >
                <Search className="pointer-events-none absolute left-2.5 size-3.5 text-foreground-soft sm:left-3 sm:size-4" />
                <input
                  ref={searchInputRef}
                  type="search"
                  aria-label={t('ui.search')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('subjects.page.searchPlaceholder')}
                  className="h-8 w-full rounded-lg border border-border/80 bg-surface pl-8 pr-7 text-xs font-medium text-foreground placeholder:text-foreground-subtle shadow-xs transition-all focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-9 sm:rounded-xl sm:pl-9 sm:pr-8 sm:text-sm"
                />
                {(searchQuery || isSearchOpen) && (
                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={() => {
                      setSearchQuery('');
                      setIsSearchOpen(false);
                    }}
                    className="absolute right-1.5 rounded-md p-1 text-foreground-soft transition-colors hover:bg-surface-hover hover:text-foreground sm:right-2"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Focus Mode Button directly adjacent */}
            <FocusModeButton
              size="sm"
              dataTestId="subjects-focus-mode-button"
              className="h-8 shrink-0 px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm"
            />

            {/* Study Planner Button (Desktop/Tablet only; hidden on mobile to save space) */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="subjects-open-planner-button"
              leadingIcon={<Sparkles className="size-3.5 text-primary" />}
              onClick={() => navigate(ROUTES.planner)}
              className="hidden sm:inline-flex"
            >
              {t('nav.planner')}
            </Button>

            {/* Compact Mobile Count & Clear inline on row 1 when search is collapsed */}
            {!isSearchOpen && !searchQuery && (
              <div className="ml-auto flex min-w-0 items-center gap-1 text-[11px] text-foreground-subtle sm:hidden">
                <span className="truncate numeric-tabular">
                  {filteredSubjects.length}/{subjectsWithMetrics.length}
                </span>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    aria-label={t('subjects.page.clearFilters')}
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-primary hover:bg-primary/10"
                  >
                    <RotateCcw className="size-3" />
                  </button>
                ) : null}
              </div>
            )}

            {/* Mobile Row 2 (unwrapped on sm+): Side-by-side compact Category & Sort selects */}
            <div className="grid w-full grid-cols-2 gap-2 sm:contents">
              {/* Category Filter */}
              <select
                aria-label={t('subjects.page.filterCategory')}
                data-testid="subjects-category-filter"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as SubjectCategoryKey | 'all')
                }
                className="h-8 w-full min-w-0 truncate rounded-lg border border-border/80 bg-surface px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-9 sm:w-auto sm:rounded-xl sm:px-3 sm:text-sm"
              >
                <option value="all">{t('subjects.filter.allCategories')}</option>
                <option value="competitive">
                  {t('subjects.filter.category.competitive')}
                </option>
                <option value="college">{t('subjects.filter.category.college')}</option>
                <option value="school">{t('subjects.filter.category.school')}</option>
                <option value="custom">{t('subjects.filter.category.custom')}</option>
              </select>

              {/* Sort Selector */}
              <select
                aria-label={t('subjects.page.sortBy')}
                data-testid="subjects-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SubjectSortField)}
                className="h-8 w-full min-w-0 truncate rounded-lg border border-border/80 bg-surface px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:h-9 sm:w-auto sm:rounded-xl sm:px-3 sm:text-sm"
              >
                <option value="priority">{t('subjects.sort.priority')}</option>
                <option value="name">{t('subjects.sort.name')}</option>
                <option value="progress">{t('subjects.sort.progress')}</option>
                <option value="updatedAt">{t('subjects.sort.updatedAt')}</option>
              </select>
            </div>
          </div>

          <div
            className={cn(
              'flex-wrap items-center justify-between gap-2 text-xs text-foreground-subtle',
              isSearchOpen || searchQuery ? 'flex' : 'hidden sm:flex',
            )}
          >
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

      {/* Main Content Area - Default Grid Layout */}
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
          data-tour-target="subjects.subject-card"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredSubjects.map((item) => (
            <SubjectCard
              key={item.subject.id}
              item={item}
              viewMode="grid"
              onEdit={handleOpenEditSubject}
            />
          ))}
        </div>
      )}

      {/* Edit Subject Focus / Target Minutes Modal */}
      {editingSubject && (
        <SubjectFormDialog
          open={subjectFormOpen}
          onOpenChange={setSubjectFormOpen}
          editingSubject={editingSubject}
        />
      )}
    </PageContainer>
  );
}
