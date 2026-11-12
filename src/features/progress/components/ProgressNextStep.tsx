import React from 'react';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { formatDuration } from '@/lib/date/format';
import type { SubjectAnalyticsItem } from '@/types/domain';

interface ProgressNextStepProps {
  subjects: SubjectAnalyticsItem[];
  hasAnyHistoricalData: boolean;
  onStartFocus: () => void;
  onStudySubject: (subjectId: string) => void;
  onNavigate: (route: string) => void;
}

export const ProgressNextStep: React.FC<ProgressNextStepProps> = ({
  subjects,
  hasAnyHistoricalData,
  onStartFocus,
  onStudySubject,
  onNavigate,
}) => {
  const { t } = useTranslation();

  const activeSubjects = subjects.filter(
    (s) => !s.isArchivedOrDeleted && s.isActive,
  );

  // Determine the single best data-driven next step
  let titleText = t('progress.recommendation.firstStepTitle');
  let descriptionText = t('progress.recommendation.firstStepDesc');
  let ctaLabel = t('progress.recommendation.startFocusCTA');
  let handleAction = onStartFocus;

  if (hasAnyHistoricalData && activeSubjects.length > 0) {
    // 1. Check if any enrolled subject has topics marked for revision
    const revisionSubject = activeSubjects.find(
      (s) => s.topicProgress.needsRevisionTopics > 0,
    );

    // 2. Check if any enrolled subject has 0 minutes studied this month
    const unstudiedThisMonth = activeSubjects.find(
      (s) => s.actualMinutes === 0,
    );

    // 3. Sort active subjects by this month's study time ascending
    const sortedByTimeAsc = [...activeSubjects].sort(
      (a, b) => a.actualMinutes - b.actualMinutes,
    );
    const lowestTimeSubject = sortedByTimeAsc[0];
    const highestTimeSubject = sortedByTimeAsc[sortedByTimeAsc.length - 1];

    if (revisionSubject) {
      titleText = t('progress.recommendation.revisionTitle').replace(
        '{subject}',
        revisionSubject.subjectName,
      );
      descriptionText = t('progress.recommendation.revisionDesc')
        .replace(
          '{count}',
          String(revisionSubject.topicProgress.needsRevisionTopics),
        )
        .replace('{subject}', revisionSubject.subjectName);
      ctaLabel = t('progress.recommendation.continueLearningCTA');
      handleAction = () => onStudySubject(revisionSubject.subjectId);
    } else if (unstudiedThisMonth && activeSubjects.length > 1) {
      titleText = t('progress.recommendation.unstudiedSubjectTitle').replace(
        '{subject}',
        unstudiedThisMonth.subjectName,
      );
      descriptionText = t(
        'progress.recommendation.unstudiedSubjectDesc',
      ).replace('{subject}', unstudiedThisMonth.subjectName);
      ctaLabel = t('progress.recommendation.startFocusCTA');
      handleAction = () => onStudySubject(unstudiedThisMonth.subjectId);
    } else if (
      lowestTimeSubject &&
      activeSubjects.length > 1 &&
      lowestTimeSubject.actualMinutes < highestTimeSubject.actualMinutes
    ) {
      const durationStr = formatDuration(
        lowestTimeSubject.actualMinutes * 60_000,
      );
      titleText = t('progress.recommendation.balanceSubjectTitle').replace(
        '{subject}',
        lowestTimeSubject.subjectName,
      );
      descriptionText = t('progress.recommendation.balanceSubjectDesc')
        .replace('{subject}', lowestTimeSubject.subjectName)
        .replace('{duration}', durationStr);
      ctaLabel = t('progress.recommendation.continueLearningCTA');
      handleAction = () => onStudySubject(lowestTimeSubject.subjectId);
    } else if (highestTimeSubject && highestTimeSubject.actualMinutes >= 60) {
      const durationStr = formatDuration(
        highestTimeSubject.actualMinutes * 60_000,
      );
      titleText = t('progress.recommendation.steadyPracticeTitle').replace(
        '{subject}',
        highestTimeSubject.subjectName,
      );
      descriptionText = t('progress.recommendation.steadyPracticeDesc')
        .replace('{subject}', highestTimeSubject.subjectName)
        .replace('{duration}', durationStr);
      ctaLabel = t('progress.recommendation.practiseNowCTA');
      handleAction = () => onNavigate(ROUTES.practice);
    } else if (lowestTimeSubject) {
      const durationStr = formatDuration(
        lowestTimeSubject.actualMinutes * 60_000,
      );
      titleText = t('progress.recommendation.balanceSubjectTitle').replace(
        '{subject}',
        lowestTimeSubject.subjectName,
      );
      descriptionText = t('progress.recommendation.balanceSubjectDesc')
        .replace('{subject}', lowestTimeSubject.subjectName)
        .replace('{duration}', durationStr);
      ctaLabel = t('progress.recommendation.startFocusCTA');
      handleAction = () => onStudySubject(lowestTimeSubject.subjectId);
    }
  }

  return (
    <section
      data-testid="progress-recommendation-section"
      className="flex flex-col justify-between gap-4 rounded-3xl border border-primary/25 bg-gradient-to-r from-sky-500/10 via-indigo-500/5 to-violet-500/10 p-5 shadow-card sm:flex-row sm:items-center sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <Sparkles className="size-5" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-bold tracking-wider uppercase text-primary">
            {t('progress.recommendation.title')}
          </span>
          <h3 className="font-heading text-base font-extrabold text-foreground sm:text-lg">
            {titleText}
          </h3>
          <p className="text-xs font-medium text-foreground-soft sm:text-sm">
            {descriptionText}
          </p>
        </div>
      </div>

      <div className="shrink-0">
        <Button
          variant="primary"
          size="md"
          data-testid="progress-recommendation-cta"
          onClick={handleAction}
          className="w-full gap-2 rounded-2xl font-bold sm:w-auto"
        >
          <Play className="size-4 fill-current" />
          {ctaLabel}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </section>
  );
};
