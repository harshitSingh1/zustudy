import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { SubjectCatalogueSelectorDialog } from '@/features/subjects/components/SubjectCatalogueSelectorDialog';
import { SubjectStoryViewerDialog } from '@/features/subjects/components/SubjectStoryViewerDialog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  getCanonicalSubjectKeyForDailyStory,
  getStoryStatus,
} from '@/services/subjects/dailySubjectStoryService';
import { useDailyStoryStore } from '@/store/useDailyStoryStore';
import type {
  DailyStoryStatus,
  SubjectColorKey,
  SubjectWithMetrics,
} from '@/types/domain';

const STORY_RING_STROKE: Record<SubjectColorKey, string> = {
  sky: '#0EA5E9',
  mint: '#10B981',
  amber: '#F59E0B',
  pink: '#EC4899',
  violet: '#8B5CF6',
  rose: '#F43F5E',
};

interface SubjectStoriesStripProps {
  subjectsWithMetrics: SubjectWithMetrics[];
  onAddSubjectClick?: () => void;
  className?: string;
}

export function SubjectStoriesStrip({
  subjectsWithMetrics,
  onAddSubjectClick,
  className,
}: SubjectStoriesStripProps) {
  const { t } = useTranslation();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [catalogOpen, setCatalogOpen] = useState(false);

  const storiesBySubjectKey = useDailyStoryStore((s) => s.storiesBySubjectKey);
  const hasBankBySubjectKey = useDailyStoryStore((s) => s.hasBankBySubjectKey);
  const hydrateForSubjects = useDailyStoryStore((s) => s.hydrateForSubjects);

  const subjectSignature = useMemo(
    () => subjectsWithMetrics.map((m) => m.subject.id).join('|'),
    [subjectsWithMetrics],
  );

  useEffect(() => {
    if (subjectsWithMetrics.length === 0) return;
    void hydrateForSubjects(subjectsWithMetrics.map((m) => m.subject));
  }, [subjectSignature, subjectsWithMetrics, hydrateForSubjects]);

  function handleOpenStory(index: number) {
    setActiveIndex(index);
    setViewerOpen(true);
  }

  function handleOpenAddModal() {
    if (onAddSubjectClick) {
      onAddSubjectClick();
    } else {
      setCatalogOpen(true);
    }
  }

  function getStatusLabel(status: DailyStoryStatus): string {
    switch (status) {
      case 'answered_correct':
        return t('subjects.stories.status.correct');
      case 'answered_incorrect':
        return t('subjects.stories.status.incorrect');
      case 'no_bank':
        return t('subjects.stories.status.noBank');
      case 'new_available':
      default:
        return t('subjects.stories.status.new');
    }
  }

  const size = 68;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;

  return (
    <section
      aria-label={t('subjects.stories.title')}
      data-testid="subject-stories-strip"
      className={cn(
        'rounded-2xl border border-border bg-surface p-4 shadow-card',
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-sm font-bold text-foreground">
            {t('subjects.stories.title')}
          </h2>
          <p className="text-xs text-foreground-subtle">
            {t('subjects.stories.subtitle')}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-4 overflow-x-auto pb-1 pt-0.5">
        {subjectsWithMetrics.map((item, idx) => {
          const { subject } = item;
          const colorMeta =
            SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ??
            SUBJECT_COLORS[0];
          const canonicalKey = getCanonicalSubjectKeyForDailyStory(subject);
          const storyRecord = storiesBySubjectKey[canonicalKey];
          const hasBank = hasBankBySubjectKey[canonicalKey] ?? true;
          const storyStatus = getStoryStatus(storyRecord, hasBank);

          const ringColor =
            storyStatus === 'answered_correct'
              ? '#10B981'
              : storyStatus === 'answered_incorrect'
                ? '#EF4444'
                : storyStatus === 'new_available'
                  ? STORY_RING_STROKE[subject.colorKey] ?? '#0EA5E9'
                  : undefined;

          return (
            <button
              key={subject.id}
              type="button"
              data-testid={`subject-story-item-${subject.id}`}
              data-story-status={storyStatus}
              onClick={() => handleOpenStory(idx)}
              className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center focus-visible:outline-none"
            >
              <div className="relative flex items-center justify-center">
                <svg
                  width={size}
                  height={size}
                  viewBox={`0 0 ${size} ${size}`}
                  className="-rotate-90 transform"
                  aria-hidden="true"
                >
                  {storyStatus === 'no_bank' ? (
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeDasharray="4 4"
                      className="text-border-strong/75"
                    />
                  ) : storyStatus === 'new_available' ? (
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth={strokeWidth}
                      strokeDasharray="4 4"
                      className="transition-colors duration-200"
                    />
                  ) : (
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      className="transition-colors duration-200"
                    />
                  )}
                </svg>

                {/* Inner Avatar Circle */}
                <span
                  className={cn(
                    'absolute flex size-13 items-center justify-center rounded-full border transition-transform duration-150 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-focus-ring',
                    storyStatus === 'no_bank'
                      ? 'border-border bg-surface-elevated text-foreground-subtle opacity-75'
                      : colorMeta.badgeClass,
                  )}
                >
                  <OnboardingIcon iconKey={subject.iconKey} className="size-5" />
                </span>

                {/* Corner Status Icon Indicator */}
                {storyStatus === 'answered_correct' ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-success text-background shadow-xs"
                  >
                    <Check className="size-3" strokeWidth={2.75} />
                  </span>
                ) : storyStatus === 'answered_incorrect' ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-danger text-background shadow-xs"
                  >
                    <RotateCcw className="size-2.5" strokeWidth={2.5} />
                  </span>
                ) : storyStatus === 'new_available' ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-primary text-background shadow-xs"
                  >
                    <Sparkles className="size-2.5" />
                  </span>
                ) : null}
              </div>

              <span className="mt-0.5 line-clamp-1 w-full text-xs font-medium text-foreground group-hover:text-primary">
                {subject.name}
              </span>
              <span
                className={cn(
                  'line-clamp-1 w-full text-[10px] font-medium leading-tight',
                  storyStatus === 'answered_correct' && 'text-success',
                  storyStatus === 'answered_incorrect' && 'text-danger',
                  storyStatus === 'new_available' && 'text-primary',
                  storyStatus === 'no_bank' && 'text-foreground-subtle',
                )}
              >
                {getStatusLabel(storyStatus)}
              </span>
            </button>
          );
        })}

        {/* Circular "+" Add Subject Story Button */}
        <button
          type="button"
          data-testid="subject-story-add-button"
          aria-label={t('subjects.stories.addSubject')}
          onClick={handleOpenAddModal}
          className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center focus-visible:outline-none"
        >
          <span
            style={{ width: size, height: size }}
            className="flex items-center justify-center rounded-full border-2 border-dashed border-border-strong bg-surface-elevated/60 text-foreground-soft transition-all duration-150 group-hover:scale-105 group-hover:border-primary group-hover:text-primary group-focus-visible:ring-2 group-focus-visible:ring-focus-ring"
          >
            <Plus aria-hidden="true" className="size-6" />
          </span>
          <span className="mt-0.5 line-clamp-1 w-full text-xs font-medium text-foreground-soft group-hover:text-primary">
            {t('subjects.stories.addSubject')}
          </span>
        </button>
      </div>

      <SubjectStoryViewerDialog
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        stories={subjectsWithMetrics}
        activeIndex={activeIndex}
        onSelectIndex={setActiveIndex}
      />

      {!onAddSubjectClick && (
        <SubjectCatalogueSelectorDialog
          open={catalogOpen}
          onOpenChange={setCatalogOpen}
          activeSubjects={subjectsWithMetrics}
        />
      )}
    </section>
  );
}
