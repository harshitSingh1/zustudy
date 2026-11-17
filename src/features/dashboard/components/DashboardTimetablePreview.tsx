import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Clock,
  Play,
} from 'lucide-react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FocusModeButton } from '@/components/ui/FocusModeButton';
import { SectionHeading } from '@/components/ui/section-heading';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import type { TimetableSessionBlock, TimetableSessionStatus } from '@/types/domain';

interface DashboardTimetablePreviewProps {
  blocks: TimetableSessionBlock[];
}

const statusVariantMap: Record<TimetableSessionStatus, BadgeProps['variant']> = {
  planned: 'outline',
  in_progress: 'primary',
  completed: 'success',
  missed: 'warning',
  skipped: 'outline',
};

export function DashboardTimetablePreview({ blocks }: DashboardTimetablePreviewProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  function getStatusLabel(status: TimetableSessionStatus): string {
    switch (status) {
      case 'in_progress':
        return t('dashboard.timetable.status.in_progress');
      case 'completed':
        return t('dashboard.timetable.status.completed');
      case 'missed':
        return t('dashboard.timetable.status.missed');
      case 'skipped':
        return t('timetable.status.skipped');
      case 'planned':
      default:
        return t('dashboard.timetable.status.planned');
    }
  }

  return (
    <section aria-label={t('dashboard.timetable.title')} className="flex flex-col gap-4">
      <SectionHeading
        title={t('dashboard.timetable.title')}
        description={t('dashboard.timetable.subtitle')}
        action={
          <Link
            to={ROUTES.timetable}
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            {t('dashboard.timetable.viewFull')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        }
      />

      {blocks.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="size-6" />}
          title={t('dashboard.timetable.emptyTitle')}
          description={t('dashboard.timetable.emptyDescription')}
          primaryAction={
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(ROUTES.timetable)}
              leadingIcon={<CalendarPlus className="size-4" />}
            >
              {t('dashboard.timetable.createScheduleCta')}
            </Button>
          }
          secondaryAction={
            <FocusModeButton
              size="sm"
              dataTestId="dashboard-timetable-quick-focus-btn"
            />
          }
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {blocks.map((block) => {
            const colorMeta =
              SUBJECT_COLORS.find((c) => c.key === block.colorKey) ?? SUBJECT_COLORS[0];
            const durationText = formatDuration(block.plannedMinutes * 60_000);
            const canStart = block.status === 'planned' || block.status === 'in_progress';

            return (
              <Card key={block.id} className="transition-colors hover:border-border-strong">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 sm:items-center">
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl border',
                        colorMeta.badgeClass,
                      )}
                    >
                      <OnboardingIcon iconKey={block.iconKey} className="size-5" />
                    </span>

                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                          {block.subjectName}
                        </h3>
                        <Badge variant={statusVariantMap[block.status]}>
                          {getStatusLabel(block.status)}
                        </Badge>
                        {block.generationSource &&
                        block.generationSource !== 'manual' ? (
                          <Badge
                            variant="primary"
                            data-testid={`dashboard-block-source-${block.id}`}
                          >
                            <CalendarCheck className="mr-1 size-3" />
                            {t(
                              `planner.source.${block.generationSource}` as Parameters<
                                typeof t
                              >[0],
                            )}
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-soft numeric-tabular">
                        <span className="inline-flex items-center gap-1">
                          <Clock aria-hidden="true" className="size-3.5 text-primary" />
                          {block.startTime} – {block.endTime}
                        </span>
                        <span>·</span>
                        <span>
                          {t('dashboard.timetable.plannedBadge').replace(
                            '{duration}',
                            durationText,
                          )}
                        </span>
                        {block.topicTitle && (
                          <>
                            <span>·</span>
                            <span className="text-foreground">{block.topicTitle}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {canStart ? (
                      <Button
                        type="button"
                        size="sm"
                        data-testid={`dashboard-start-session-${block.id}`}
                        leadingIcon={<Play className="size-3.5" />}
                        onClick={() => {
                          const params = new URLSearchParams();
                          params.set('subjectId', block.subjectId);
                          params.set('sessionId', block.id);
                          params.set('blockId', block.id);
                          params.set('mode', 'countdown');
                          if (block.plannedMinutes > 0) {
                            params.set(
                              'plannedMinutes',
                              String(block.plannedMinutes),
                            );
                          }
                          if (block.topicId) {
                            params.set('topicId', block.topicId);
                          }
                          navigate(`${ROUTES.focus}?${params.toString()}`);
                        }}
                      >
                        {t('dashboard.timetable.startSession')}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(ROUTES.timetableDay)}
                      >
                        {t('dashboard.timetable.openSession')}
                      </Button>
                    )}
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
