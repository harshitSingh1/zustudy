import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Flame,
  Search,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { sortSubjectAnalyticsItems } from '@/services/analytics/subjectAnalytics';
import type {
  SubjectAnalyticsItem,
  SubjectAnalyticsSortKey,
  SubjectCategoryKey,
} from '@/types/domain';

interface SubjectAnalyticsSectionProps {
  items: SubjectAnalyticsItem[];
  sortBy: SubjectAnalyticsSortKey;
  searchQuery: string;
  categoryFilter: SubjectCategoryKey | 'all';
  selectedSubjectId?: string | 'all';
  onChangeSortBy: (sortBy: SubjectAnalyticsSortKey) => void;
  onChangeSearchQuery: (query: string) => void;
  onChangeCategoryFilter: (category: SubjectCategoryKey | 'all') => void;
  onClearSubjectFilter?: () => void;
}

const SORT_OPTIONS: SubjectAnalyticsSortKey[] = [
  'study_time',
  'progress',
  'adherence',
  'recent_activity',
];

const CATEGORY_OPTIONS: Array<SubjectCategoryKey | 'all'> = [
  'all',
  'competitive',
  'college',
  'school',
  'custom',
];

export function SubjectAnalyticsSection({
  items,
  sortBy,
  searchQuery,
  categoryFilter,
  selectedSubjectId = 'all',
  onChangeSortBy,
  onChangeSearchQuery,
  onChangeCategoryFilter,
  onClearSubjectFilter,
}: SubjectAnalyticsSectionProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (
        selectedSubjectId &&
        selectedSubjectId !== 'all' &&
        item.subjectId !== selectedSubjectId
      ) {
        return false;
      }
      if (categoryFilter !== 'all') {
        const normalizedCat =
          item.category === 'personal' ? 'custom' : item.category;
        if (normalizedCat !== categoryFilter) {
          return false;
        }
      }
      if (q && !item.subjectName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return sortSubjectAnalyticsItems(filtered, sortBy);
  }, [items, sortBy, searchQuery, categoryFilter, selectedSubjectId]);

  return (
    <section
      aria-label={t('progress.subjects.title')}
      data-testid="progress-subject-analytics-section"
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('progress.subjects.title')}
        description={t('progress.subjects.subtitle')}
      />

      {/* Search, Category Filter & Sort Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-foreground-subtle"
              />
              <Input
                type="search"
                data-testid="progress-subjects-search-input"
                placeholder={t('progress.subjects.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => onChangeSearchQuery(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {CATEGORY_OPTIONS.map((cat) => {
                const isSelected = categoryFilter === cat;
                const label =
                  cat === 'all'
                    ? t('progress.subjects.filter.allCategories')
                    : t(
                        `subjects.filter.category.${cat}` as Parameters<
                          typeof t
                        >[0],
                      );
                return (
                  <button
                    key={cat}
                    type="button"
                    data-testid={`progress-subjects-cat-${cat}`}
                    onClick={() => onChangeCategoryFilter(cat)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
                      isSelected
                        ? 'border-primary bg-primary/10 font-semibold text-primary'
                        : 'border-border bg-background/50 text-foreground-soft hover:text-foreground',
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {selectedSubjectId && selectedSubjectId !== 'all' ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="progress-subjects-clear-subject-filter"
                onClick={onClearSubjectFilter}
              >
                {t('ui.clearSearch')}
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground-subtle">
              {t('progress.subjects.sortByLabel')}:
            </span>
            {SORT_OPTIONS.map((key) => {
              const isSelected = sortBy === key;
              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`progress-subjects-sort-${key}`}
                  onClick={() => onChangeSortBy(key)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
                    isSelected
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-border bg-background/50 text-foreground-soft hover:text-foreground',
                  )}
                >
                  {t(
                    `progress.subjects.sort.${key}` as Parameters<typeof t>[0],
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Subject Analytics Cards */}
      {filteredAndSorted.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-foreground-soft">
            {t('progress.subjects.emptyFiltered')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredAndSorted.map((item) => {
            const colorMeta =
              SUBJECT_COLORS.find((c) => c.key === item.colorKey) ??
              SUBJECT_COLORS[0];

            return (
              <Card
                key={item.subjectId}
                data-testid={`subject-analytics-card-${item.subjectId}`}
              >
                <CardContent className="flex flex-col gap-4 p-5">
                  {/* Card Header: Icon, Name, Rank, Share of Total */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={cn(
                          'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                          colorMeta.badgeClass,
                        )}
                      >
                        <OnboardingIcon
                          iconKey={item.iconKey}
                          className="size-5"
                        />
                      </span>

                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="truncate font-heading text-base font-bold text-foreground">
                            {item.subjectName}
                          </h3>
                          <Badge
                            variant="outline"
                            className="text-[10px] numeric-tabular"
                          >
                            {t('progress.subjects.rankBadge').replace(
                              '{rank}',
                              String(item.rankByStudyTime),
                            )}
                          </Badge>
                          {item.isArchivedOrDeleted ? (
                            <Badge variant="warning" className="text-[10px]">
                              {t('progress.subjects.archivedBadge')}
                            </Badge>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-soft numeric-tabular">
                          <span>
                            {t('progress.subjects.shareOfTotal').replace(
                              '{pct}',
                              String(item.shareOfTotalStudyPercentage),
                            )}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t('progress.subjects.metric.consistency')
                              .replace(
                                '{pct}',
                                String(item.consistencyPercentage),
                              )
                              .replace('{days}', String(item.activeDaysCount))}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Recent Trend Indicator */}
                    <div className="flex items-center gap-1 text-xs font-medium text-foreground-soft">
                      {item.recentTrend === 'up' ? (
                        <TrendingUp
                          aria-hidden="true"
                          className="size-3.5 text-success"
                        />
                      ) : item.recentTrend === 'down' ? (
                        <TrendingDown
                          aria-hidden="true"
                          className="size-3.5 text-warning"
                        />
                      ) : null}
                      <span className="hidden sm:inline">
                        {t(
                          `progress.subjects.trend.${item.recentTrend}` as Parameters<
                            typeof t
                          >[0],
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Section A: Study Time & Timetable Adherence (Strictly separated from Syllabus) */}
                  <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/40 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">
                        {t('progress.subjects.timeSectionLabel')}
                      </span>
                      <span className="text-foreground-soft numeric-tabular">
                        {t('progress.subjects.metric.sessions').replace(
                          '{count}',
                          String(item.sessionsCount),
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="flex flex-col">
                        <span className="text-[11px] text-foreground-subtle">
                          {t('progress.subjects.metric.actual')}
                        </span>
                        <span
                          data-testid={`subject-actual-minutes-${item.subjectId}`}
                          className="font-heading text-base font-extrabold text-foreground numeric-tabular"
                        >
                          {formatDuration(item.actualMinutes * 60_000)}
                        </span>
                        <span className="text-[10px] text-foreground-soft numeric-tabular">
                          {t('progress.subjects.metric.timerManual')
                            .replace('{timer}', String(item.timerMinutes))
                            .replace('{manual}', String(item.manualMinutes))}
                        </span>
                      </div>

                      <div className="flex flex-col">
                        <span className="text-[11px] text-foreground-subtle">
                          {t('progress.subjects.metric.planned')}
                        </span>
                        <span
                          data-testid={`subject-planned-minutes-${item.subjectId}`}
                          className="font-heading text-base font-extrabold text-foreground numeric-tabular"
                        >
                          {formatDuration(item.plannedMinutes * 60_000)}
                        </span>
                        <span className="text-[10px] text-foreground-soft numeric-tabular">
                          {item.timeCompletionPercentage !== null
                            ? `${item.timeCompletionPercentage}% vs plan`
                            : '—'}
                        </span>
                      </div>

                      <div className="flex flex-col col-span-2 sm:col-span-1">
                        <span className="text-[11px] text-foreground-subtle">
                          {t('progress.kpi.timetableAdherence.title')}
                        </span>
                        <span className="font-heading text-base font-extrabold text-foreground numeric-tabular">
                          {item.adherencePercentage !== null
                            ? `${item.adherencePercentage}%`
                            : '—'}
                        </span>
                        <span className="text-[10px] text-foreground-soft numeric-tabular">
                          {item.lastStudiedDate
                            ? t('progress.subjects.metric.lastStudied').replace(
                                '{date}',
                                item.lastStudiedDate,
                              )
                            : t('progress.subjects.metric.neverStudied')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Section B: Syllabus Topic Progress (Strictly separated from Study Time) */}
                  <div className="flex flex-col gap-2 rounded-xl border border-border bg-background/40 p-3.5">
                    <ProgressBar
                      label={t('progress.subjects.syllabusSectionLabel')}
                      value={item.topicProgress.completionPercentage}
                      max={100}
                      size="sm"
                      tone={
                        item.topicProgress.completionPercentage >= 100
                          ? 'success'
                          : 'secondary'
                      }
                      valueText={`${item.topicProgress.completionPercentage}% (${item.topicProgress.completedTopics}/${item.topicProgress.totalTopics})`}
                    />
                    <span
                      data-testid={`subject-topic-breakdown-${item.subjectId}`}
                      className="text-[11px] text-foreground-soft numeric-tabular"
                    >
                      {t('progress.subjects.topicsBreakdown')
                        .replace(
                          '{completed}',
                          String(item.topicProgress.completedTopics),
                        )
                        .replace(
                          '{inProgress}',
                          String(item.topicProgress.inProgressTopics),
                        )
                        .replace(
                          '{revision}',
                          String(item.topicProgress.needsRevisionTopics),
                        )
                        .replace(
                          '{notStarted}',
                          String(item.topicProgress.notStartedTopics),
                        )}
                    </span>
                  </div>

                  {/* Card Footer Actions */}
                  {!item.isArchivedOrDeleted ? (
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        leadingIcon={<Flame className="size-3.5" />}
                        onClick={() =>
                          navigate(
                            `${ROUTES.focus}?subjectId=${encodeURIComponent(
                              item.subjectId,
                            )}`,
                          )
                        }
                      >
                        {t('progress.subjects.studyNow')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        data-testid={`subject-open-workspace-${item.subjectId}`}
                        trailingIcon={<ArrowUpRight className="size-3.5" />}
                        onClick={() =>
                          navigate(
                            `${ROUTES.subjects}/${encodeURIComponent(
                              item.subjectId,
                            )}`,
                          )
                        }
                      >
                        {t('progress.subjects.openWorkspace')}
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
