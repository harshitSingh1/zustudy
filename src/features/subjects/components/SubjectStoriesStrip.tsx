import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { SubjectStoryViewerDialog } from '@/features/subjects/components/SubjectStoryViewerDialog';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import type { SubjectColorKey, SubjectWithMetrics } from '@/types/domain';

const STORY_RING_STROKE: Record<SubjectColorKey, string> = {
  sky: '#38BDF8',
  mint: '#34D399',
  amber: '#FBBF24',
  pink: '#F472B6',
  violet: '#8B5CF6',
  rose: '#FB7185',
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
  const navigate = useNavigate();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  function handleOpenStory(index: number) {
    setActiveIndex(index);
    setViewerOpen(true);
  }

  function handleAddClick() {
    if (onAddSubjectClick) {
      onAddSubjectClick();
    } else {
      navigate(ROUTES.subjects);
    }
  }

  const size = 68;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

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
          const { subject, storyProgressPercentage, hasRecordedActivity } = item;
          const colorMeta =
            SUBJECT_COLORS.find((c) => c.key === subject.colorKey) ?? SUBJECT_COLORS[0];
          const strokeColor = STORY_RING_STROKE[subject.colorKey] ?? '#38BDF8';
          const clampedProgress = Math.max(0, Math.min(100, storyProgressPercentage));
          const dashOffset =
            circumference - (clampedProgress / 100) * circumference;

          return (
            <button
              key={subject.id}
              type="button"
              data-testid={`subject-story-item-${subject.id}`}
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
                  {/* Background Ring */}
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    strokeDasharray={hasRecordedActivity ? undefined : '4 4'}
                    className="text-border-strong/75"
                  />
                  {/* Real Progress Ring (only drawn when > 0%) */}
                  {clampedProgress > 0 ? (
                    <circle
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-300"
                    />
                  ) : null}
                </svg>

                {/* Inner Avatar Circle */}
                <span
                  className={cn(
                    'absolute flex size-13 items-center justify-center rounded-full border transition-transform duration-150 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-focus-ring',
                    colorMeta.badgeClass,
                  )}
                >
                  <OnboardingIcon iconKey={subject.iconKey} className="size-5" />
                </span>

                {/* Bottom Status Pill (Real % or 'Start' when unstarted) */}
                <span
                  className={cn(
                    'absolute -bottom-1 rounded-full border px-1.5 py-0.2 text-[10px] font-bold leading-tight numeric-tabular shadow-2xs',
                    clampedProgress > 0
                      ? 'border-primary/40 bg-surface text-foreground'
                      : 'border-border bg-surface-elevated text-foreground-subtle',
                  )}
                >
                  {clampedProgress > 0
                    ? `${clampedProgress}%`
                    : t('subjects.stories.newBadge')}
                </span>
              </div>

              <span className="mt-1 line-clamp-1 w-full text-xs font-medium text-foreground group-hover:text-primary">
                {subject.name}
              </span>
            </button>
          );
        })}

        {/* Add Subject Story Circle */}
        <button
          type="button"
          data-testid="subject-stories-add-button"
          onClick={handleAddClick}
          className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center focus-visible:outline-none"
        >
          <div className="relative flex size-[68px] items-center justify-center">
            <span className="flex size-13 items-center justify-center rounded-full border-2 border-dashed border-border-strong bg-surface-elevated/60 text-foreground-soft transition-colors group-hover:border-primary group-hover:text-primary group-focus-visible:ring-2 group-focus-visible:ring-focus-ring">
              <Plus aria-hidden="true" className="size-5" />
            </span>
          </div>
          <span className="mt-1 line-clamp-1 w-full text-xs font-medium text-foreground-soft group-hover:text-foreground">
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
    </section>
  );
}
