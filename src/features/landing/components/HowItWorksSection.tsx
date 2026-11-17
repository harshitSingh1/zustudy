import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CalendarRange,
  Check,
  Clock,
  Pause,
  Play,
  Sparkles,
  Timer,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import {
  getLandingShowcaseCopy,
  type RhythmStageData,
} from '@/features/landing/components/landingShowcaseCopy';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';

export function HowItWorksSection() {
  const { t, language } = useTranslation();
  const copy = getLandingShowcaseCopy(language);
  const [activeStageId, setActiveStageId] = useState<RhythmStageData['id']>('plan');
  const [focusRunning, setFocusRunning] = useState(true);
  const [selectedOption, setSelectedOption] = useState<number | null>(1);

  const isAuthenticated = useAuthStore(
    (state) => state.status === 'authenticated' && Boolean(state.user),
  );
  const onboardingCompleted = useOnboardingStore(
    (state) => state.profile.onboardingCompleted,
  );

  const ctaTarget = isAuthenticated
    ? onboardingCompleted
      ? ROUTES.dashboard
      : ROUTES.onboarding
    : ROUTES.signup;

  const activeStage =
    copy.rhythm.stages.find((stage) => stage.id === activeStageId) ??
    copy.rhythm.stages[0];

  const getStageIcon = (id: RhythmStageData['id']) => {
    switch (id) {
      case 'plan':
        return <CalendarRange aria-hidden="true" className="size-4" />;
      case 'focus':
        return <Timer aria-hidden="true" className="size-4" />;
      case 'practise':
        return <BookOpenCheck aria-hidden="true" className="size-4" />;
      case 'progress':
        return <BarChart3 aria-hidden="true" className="size-4" />;
    }
  };

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative scroll-mt-20 border-b border-border/60 bg-surface/25 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Editorial Section Header */}
        <MotionReveal className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {copy.rhythm.eyebrow}
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl"
          >
            {copy.rhythm.title}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground-soft sm:text-lg">
            {copy.rhythm.subtitle}
          </p>
        </MotionReveal>

        {/* Horizontal 4-Stage Rhythm Selector Bar */}
        <MotionReveal className="mt-10">
          <div
            role="tablist"
            aria-label={copy.rhythm.title}
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
          >
            {copy.rhythm.stages.map((stage) => {
              const isSelected = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  id={`rhythm-tab-${stage.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`rhythm-panel-${stage.id}`}
                  onClick={() => setActiveStageId(stage.id)}
                  className={cn(
                    'group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-5',
                    isSelected
                      ? 'border-primary/50 bg-surface-elevated shadow-card'
                      : 'border-border/70 bg-background/60 hover:border-border-strong hover:bg-surface/70',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'font-mono text-xs font-bold tabular-nums tracking-wider',
                        isSelected ? 'text-primary' : 'text-foreground-soft',
                      )}
                    >
                      {stage.stepNumber}
                    </span>
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-lg transition-colors',
                        isSelected
                          ? 'bg-primary/15 text-primary'
                          : 'bg-surface text-foreground-soft group-hover:text-foreground',
                      )}
                    >
                      {getStageIcon(stage.id)}
                    </span>
                  </div>
                  <div className="mt-3">
                    <p className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                      {stage.label}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-foreground-soft">
                      {stage.metaLine}
                    </p>
                  </div>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-gradient-focus"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </MotionReveal>

        {/* Connected Stage Detail + Live Product Surface Preview */}
        <MotionReveal className="mt-6">
          <div
            id={`rhythm-panel-${activeStage.id}`}
            role="tabpanel"
            aria-labelledby={`rhythm-tab-${activeStage.id}`}
            className="grid items-center gap-8 rounded-3xl border border-border/80 bg-surface-elevated/90 p-6 shadow-card backdrop-blur-md sm:p-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12 lg:p-10"
          >
            {/* Left Column: Stage Narrative */}
            <div className="space-y-5">
              <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                <span className="font-mono tabular-nums">{activeStage.stepNumber}</span>
                <span aria-hidden="true" className="h-px w-6 bg-primary/40" />
                <span>{activeStage.label}</span>
              </div>

              <h3 className="text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl">
                {activeStage.headline}
              </h3>

              <p className="text-sm leading-relaxed text-foreground-soft sm:text-base">
                {activeStage.description}
              </p>

              <p className="border-t border-border/60 pt-4 text-xs font-medium text-foreground-soft">
                {activeStage.metaLine}
              </p>

              <div className="pt-1">
                <Link to={ctaTarget} className={buttonVariants({ size: 'md' })}>
                  {t('landing.how.ctaButton')}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </div>

            {/* Right Column: Stage-Specific Product UI Preview */}
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-background/90 shadow-sm">
              {/* Stage 01: Plan Preview */}
              {activeStage.id === 'plan' && (
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                        {copy.rhythm.planPreview.windowTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-foreground-soft">
                        {copy.rhythm.planPreview.availabilityLabel}:{' '}
                        <span className="font-semibold text-foreground">
                          {copy.rhythm.planPreview.availabilityValue}
                        </span>
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-primary">
                      07:30 – 17:15
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {copy.rhythm.planPreview.blocks.map((block) => (
                      <div
                        key={block.time}
                        className={cn(
                          'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors',
                          block.state === 'active'
                            ? 'border-primary/45 bg-primary/10'
                            : block.state === 'done'
                              ? 'border-border/60 bg-surface/60'
                              : 'border-border/60 bg-background',
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-medium tabular-nums text-foreground-soft">
                              {block.time}
                            </span>
                            <span aria-hidden="true" className="text-border-strong">
                              ·
                            </span>
                            <span className="text-[11px] font-semibold text-primary">
                              {block.stateText}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs font-bold text-foreground sm:text-sm">
                            {block.subject}
                          </p>
                          <p className="truncate text-[11px] text-foreground-soft">
                            {block.topic}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-xs font-semibold tabular-nums text-foreground-soft">
                            {block.duration}
                          </span>
                          {block.state === 'done' && (
                            <span className="flex size-5 items-center justify-center rounded-md bg-success/15 text-success">
                              <Check aria-hidden="true" className="size-3.5" />
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 02: Focus Preview */}
              {activeStage.id === 'focus' && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                      {copy.rhythm.focusPreview.windowTitle}
                    </span>
                    <span className="text-xs font-medium text-primary">
                      {copy.rhythm.focusPreview.modeName}
                    </span>
                  </div>

                  <div className="mt-5 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
                    <div className="relative mx-auto flex size-32 items-center justify-center">
                      <svg
                        viewBox="0 0 120 120"
                        className="size-full -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="7"
                          className="text-border"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="url(#rhythm-focus-grad)"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 50}
                          strokeDashoffset={2 * Math.PI * 50 * 0.36}
                        />
                        <defs>
                          <linearGradient id="rhythm-focus-grad" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#38BDF8" />
                            <stop offset="100%" stopColor="#8B5CF6" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-mono text-xl font-extrabold tabular-nums text-foreground">
                          {copy.rhythm.focusPreview.timerDisplay}
                        </span>
                        <span className="text-[10px] font-medium text-foreground-soft">
                          {focusRunning
                            ? copy.hero.focusRunningLabel
                            : copy.hero.focusPausedLabel}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-primary">
                          {copy.rhythm.focusPreview.subjectTag}
                        </p>
                        <p className="mt-0.5 text-base font-bold text-foreground">
                          {copy.rhythm.focusPreview.topicTag}
                        </p>
                      </div>

                      <p className="text-xs leading-relaxed text-foreground-soft">
                        {copy.rhythm.focusPreview.sessionNote}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setFocusRunning((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                        >
                          {focusRunning ? (
                            <>
                              <Pause aria-hidden="true" className="size-3.5" />
                              {copy.rhythm.focusPreview.controls.pause}
                            </>
                          ) : (
                            <>
                              <Play aria-hidden="true" className="size-3.5" />
                              {copy.hero.resumeAction}
                            </>
                          )}
                        </button>
                        <span className="inline-flex items-center gap-1 text-xs text-foreground-soft">
                          <Clock aria-hidden="true" className="size-3.5 text-primary" />
                          45m
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Stage 03: Practise Preview */}
              {activeStage.id === 'practise' && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                      {copy.rhythm.practisePreview.windowTitle}
                    </span>
                    <span className="text-xs font-semibold text-primary">
                      {copy.rhythm.practisePreview.subjectTag}
                    </span>
                  </div>

                  <p className="mt-4 text-xs font-medium leading-relaxed text-foreground sm:text-sm">
                    {copy.rhythm.practisePreview.questionText}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {copy.rhythm.practisePreview.options.map((opt, idx) => {
                      const isChosen = selectedOption === idx;
                      const isCorrect = idx === copy.rhythm.practisePreview.correctIdx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedOption(idx)}
                          className={cn(
                            'flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors',
                            isChosen && isCorrect
                              ? 'border-success/60 bg-success/15 text-foreground'
                              : isChosen && !isCorrect
                                ? 'border-warning/60 bg-warning/15 text-foreground'
                                : 'border-border/70 bg-surface/60 text-foreground-soft hover:border-border-strong hover:text-foreground',
                          )}
                        >
                          <span>{opt}</span>
                          {isChosen && isCorrect && (
                            <Check aria-hidden="true" className="size-3.5 text-success" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3.5 rounded-xl border border-border/60 bg-surface/60 px-3.5 py-2.5 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-primary">
                      <Sparkles aria-hidden="true" className="size-3.5" />
                      {copy.rhythm.practisePreview.keyTrickLabel}
                    </p>
                    <p className="mt-1 text-foreground-soft">
                      {copy.rhythm.practisePreview.keyTrickBody}
                    </p>
                  </div>
                </div>
              )}

              {/* Stage 04: Progress Preview */}
              {activeStage.id === 'progress' && (
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                      {copy.rhythm.progressPreview.windowTitle}
                    </span>
                    <span className="text-xs text-foreground-soft">
                      {copy.rhythm.progressPreview.consistencyLabel}
                    </span>
                  </div>

                  {/* 7-day consistency bar */}
                  <div className="mt-4 grid grid-cols-7 gap-2">
                    {copy.hero.weeklyDays.map((day, idx) => {
                      const active = idx < 5;
                      return (
                        <div
                          key={day}
                          className="flex flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-surface/50 py-2"
                        >
                          <span className="text-[10px] font-medium text-foreground-soft">
                            {day}
                          </span>
                          <span
                            className={cn(
                              'h-2 w-6 rounded-sm',
                              active ? 'bg-primary' : 'bg-border',
                            )}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Subject topic bars */}
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-foreground-soft">
                    {copy.rhythm.progressPreview.subjectsHeading}
                  </p>
                  <div className="mt-2.5 space-y-3">
                    {copy.rhythm.progressPreview.subjects.map((subj) => (
                      <div key={subj.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">{subj.name}</span>
                          <span className="font-mono text-[11px] tabular-nums text-foreground-soft">
                            {subj.completedTopics}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              subj.accent === 'cyan'
                                ? 'bg-primary'
                                : subj.accent === 'violet'
                                  ? 'bg-secondary'
                                  : 'bg-success',
                            )}
                            style={{ width: `${subj.ratio}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
