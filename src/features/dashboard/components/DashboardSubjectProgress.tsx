import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Progress } from '@/components/ui/progress';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { getSubjectCardTheme } from '@/features/subjects/constants/subjectCardTheme';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { SubjectProgressSummary } from '@/types/domain';

interface DashboardSubjectProgressProps {
  subjectProgress: SubjectProgressSummary[];
}

export function DashboardSubjectProgress({
  subjectProgress,
}: DashboardSubjectProgressProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);

  // Display all subjects (combining snapshot subjectProgress with any additional active subjects from store)
  const visibleSubjects = useMemo<SubjectProgressSummary[]>(() => {
    const merged: SubjectProgressSummary[] = [...subjectProgress];
    const seenKeys = new Set<string>();

    for (const item of subjectProgress) {
      seenKeys.add(item.subject.id.toLowerCase());
      if (item.subject.subjectKey) {
        seenKeys.add(item.subject.subjectKey.toLowerCase());
      }
      seenKeys.add(item.subject.name.trim().toLowerCase());
    }

    for (const metric of subjectsWithMetrics) {
      const s = metric.subject;
      if (s.isActive === false) continue;
      const idKey = s.id.toLowerCase();
      const subKey = s.subjectKey?.toLowerCase();
      const nameKey = s.name.trim().toLowerCase();
      if (
        seenKeys.has(idKey) ||
        (subKey && seenKeys.has(subKey)) ||
        seenKeys.has(nameKey)
      ) {
        continue;
      }
      seenKeys.add(idKey);
      if (subKey) seenKeys.add(subKey);
      seenKeys.add(nameKey);

      merged.push({
        subject: {
          id: s.id,
          subjectKey: s.subjectKey,
          name: s.name,
          description: s.description,
          category: s.category,
          iconKey: s.iconKey,
          colorKey: s.colorKey,
          priority: s.priority,
          difficulty: s.difficulty,
          dailyTargetMinutes: s.dailyTargetMinutes,
          examIds: s.examIds,
          targetCompletionDate: s.targetCompletionDate,
          isActive: s.isActive,
          isCustom: s.isCustom,
        },
        dailyTargetMinutes: s.dailyTargetMinutes,
        targetSource: metric.targetSource,
        plannedMinutesToday: metric.plannedMinutesToday,
        timerMinutesToday: metric.timerMinutesToday,
        engagementMinutesToday: metric.engagementMinutesToday,
        manualMinutesToday: metric.manualMinutesToday,
        manualCompletionCreditMinutesToday:
          metric.manualCompletionCreditMinutesToday,
        actualMinutesToday: metric.actualMinutesToday,
        completionPercentage: metric.dailyCompletionPercentage,
      });
    }

    return [...merged].sort((a, b) => {
      if (b.dailyTargetMinutes !== a.dailyTargetMinutes) {
        return b.dailyTargetMinutes - a.dailyTargetMinutes;
      }
      if (b.plannedMinutesToday !== a.plannedMinutesToday) {
        return b.plannedMinutesToday - a.plannedMinutesToday;
      }
      return b.actualMinutesToday - a.actualMinutesToday;
    });
  }, [subjectProgress, subjectsWithMetrics]);

  return (
    <section
      data-testid="dashboard-subjects-section"
      aria-label={t('dashboard.subjects.title')}
      className="flex flex-col gap-4"
    >
      <SectionHeading
        title={t('dashboard.subjects.title')}
        description={t('dashboard.subjects.subtitle')}
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="dashboard-view-all-subjects-button"
            onClick={() => navigate(ROUTES.subjects)}
          >
            {t('dashboard.subjects.manageAll')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        }
      />

      {visibleSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          title={t('dashboard.subjects.emptyTitle')}
          description={t('dashboard.subjects.emptyDescription')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              leadingIcon={<Plus className="size-4" />}
              onClick={() => navigate(ROUTES.onboarding)}
            >
              {t('dashboard.subjects.addSubjectsCta')}
            </Button>
          }
          secondaryAction={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.subjects)}
            >
              {t('dashboard.subjects.manageAll')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visibleSubjects.map((item) => {
            const { subject } = item;
            const colorMeta =
              SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];
            const cardTheme = getSubjectCardTheme(subject.colorKey);
            const targetFormatted = formatDuration(item.dailyTargetMinutes * 60_000);
            const actualFormatted = formatDuration(item.actualMinutesToday * 60_000);

            // Match with loaded subject in store to resolve canonical subject ID
            const matchedSubject = subjectsWithMetrics.find((m) => {
              if (m.subject.id === subject.id) return true;
              if (m.subject.id.toLowerCase() === subject.id.toLowerCase()) return true;
              if (subject.subjectKey && m.subject.subjectKey === subject.subjectKey) return true;
              return m.subject.name.trim().toLowerCase() === subject.name.trim().toLowerCase();
            });

            const targetSubjectId = matchedSubject?.subject.id || subject.id || subject.subjectKey;
            const subjectRoute = `/app/subjects/${encodeURIComponent(targetSubjectId)}`;

            return (
              <Card
                key={subject.id}
                role="link"
                tabIndex={0}
                data-testid={`dashboard-subject-card-${subject.id}`}
                onClick={() => navigate(subjectRoute)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(subjectRoute);
                  }
                }}
                className={cn(
                  'group flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                  cardTheme.cardClass,
                )}
              >
                <CardContent className="flex flex-col gap-2.5 p-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105',
                        cardTheme.iconWrapClass || colorMeta.badgeClass,
                      )}
                    >
                      <OnboardingIcon iconKey={subject.iconKey} className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <h3 className="truncate font-heading text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                        {subject.name}
                      </h3>
                      <span className="text-xs font-medium text-foreground-soft numeric-tabular">
                        {actualFormatted} / {targetFormatted} scheduled today
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Progress
                      label={subject.name}
                      value={item.completionPercentage}
                      max={100}
                      tone={item.completionPercentage >= 100 ? 'success' : 'primary'}
                      className="h-1.5 flex-1"
                    />
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold numeric-tabular',
                        cardTheme.pillClass,
                      )}
                    >
                      {item.completionPercentage}%
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
