import { useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Flame,
  RotateCcw,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { getLandingShowcaseCopy } from '@/features/landing/components/landingShowcaseCopy';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';

type PlannerFilter = 'all' | 'completed' | 'upcoming';
type SubjectTab = 'learn' | 'tricks' | 'practice';
type FocusTimerMode = 'pomodoro' | 'countdown' | 'stopwatch';

const CONSISTENCY_CELLS = [
  2, 3, 1, 2, 3, 2, 1,
  3, 2, 2, 3, 1, 2, 0,
  2, 3, 3, 2, 2, 3, 1,
  3, 2, 3, 2, 3, 1, 2,
] as const;

export function FeaturesSection() {
  const { t, language } = useTranslation();
  const copy = getLandingShowcaseCopy(language);

  // Interactive states for the 5 product chapters
  const [plannerFilter, setPlannerFilter] = useState<PlannerFilter>('all');
  const [subjectTab, setSubjectTab] = useState<SubjectTab>('learn');
  const [subjectPracticeChoice, setSubjectPracticeChoice] = useState<number | null>(1);
  const [focusMode, setFocusMode] = useState<FocusTimerMode>('pomodoro');
  const [mistakeRevised, setMistakeRevised] = useState(false);
  const [mistakeSaved, setMistakeSaved] = useState(false);

  const filteredPlannerBlocks = copy.rhythm.planPreview.blocks.filter((block) => {
    if (plannerFilter === 'completed') return block.state === 'done';
    if (plannerFilter === 'upcoming') return block.state !== 'done';
    return true;
  });

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative scroll-mt-20 border-b border-border/60 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section Intro */}
        <MotionReveal className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {t('landing.features.eyebrow')}
          </p>
          <h2
            id="features-heading"
            className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl"
          >
            {t('landing.features.title')}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground-soft sm:text-lg">
            {t('landing.features.subtitle')}
          </p>
        </MotionReveal>

        <div className="mt-16 space-y-24 md:mt-20 md:space-y-32">
          {/* =====================================================================
              SECTION 2: Planning That Respects Real Life (Text Left, UI Right)
             ===================================================================== */}
          <MotionReveal className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div className="space-y-6">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.15em] text-primary">
                {copy.sections.planner.kicker}
              </p>
              <h3 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {copy.sections.planner.title}
              </h3>
              <p className="text-base leading-relaxed text-foreground-soft">
                {copy.sections.planner.body}
              </p>

              <div className="grid gap-5 border-t border-border/60 pt-5 sm:grid-cols-2">
                <div>
                  <h4 className="text-sm font-bold text-foreground">
                    {copy.sections.planner.detail1Title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-foreground-soft sm:text-sm">
                    {copy.sections.planner.detail1Body}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground">
                    {copy.sections.planner.detail2Title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-foreground-soft sm:text-sm">
                    {copy.sections.planner.detail2Body}
                  </p>
                </div>
              </div>
            </div>

            {/* Planner Product UI Surface */}
            <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface-elevated/90 p-5 shadow-card sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {copy.sections.planner.uiTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-soft">
                    {copy.sections.planner.uiTargetLabel}:{' '}
                    <span className="font-mono font-semibold text-foreground">
                      {copy.sections.planner.uiTargetValue}
                    </span>
                  </p>
                </div>

                {/* Filter Segmented Control */}
                <div
                  role="group"
                  aria-label={copy.sections.planner.uiTitle}
                  className="inline-flex rounded-xl border border-border/80 bg-background/80 p-1 text-xs"
                >
                  {(
                    [
                      { id: 'all', label: copy.sections.planner.uiFilterAll },
                      { id: 'completed', label: copy.sections.planner.uiFilterCompleted },
                      { id: 'upcoming', label: copy.sections.planner.uiFilterUpcoming },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPlannerFilter(tab.id)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 font-semibold transition-colors',
                        plannerFilter === tab.id
                          ? 'bg-primary text-primary-foreground'
                          : 'text-foreground-soft hover:text-foreground',
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {filteredPlannerBlocks.map((block) => (
                  <div
                    key={block.time}
                    className={cn(
                      'flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 transition-colors',
                      block.state === 'active'
                        ? 'border-primary/50 bg-primary/10'
                        : block.state === 'done'
                          ? 'border-border/60 bg-background/50'
                          : 'border-border/70 bg-background/90',
                    )}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono text-xs font-semibold tabular-nums text-foreground-soft">
                        {block.time}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {block.subject}
                        </p>
                        <p className="truncate text-xs text-foreground-soft">
                          {block.topic}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-xs font-medium text-primary">
                        {block.stateText}
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                        {block.duration}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </MotionReveal>

          {/* =====================================================================
              SECTION 3: Subject Workspace (UI Left, Text Right)
             ===================================================================== */}
          <MotionReveal className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            {/* Subject Workspace Product Preview */}
            <div className="order-2 overflow-hidden rounded-3xl border border-border/80 bg-surface-elevated/90 p-5 shadow-card sm:p-6 lg:order-1">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {copy.sections.subjectWorkspace.uiSubjectName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-foreground-soft">
                    {copy.sections.subjectWorkspace.uiChapterList.map((chapter, idx) => (
                      <span
                        key={chapter}
                        className={cn(
                          idx === 0 ? 'font-bold text-foreground' : 'text-foreground-soft',
                        )}
                      >
                        {idx > 0 ? `· ${chapter}` : chapter}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Clickable Workspace Tabs: Learn | Tricks | Practice */}
                <div
                  role="tablist"
                  aria-label={copy.sections.subjectWorkspace.uiSubjectName}
                  className="inline-flex rounded-xl border border-border/80 bg-background/80 p-1 text-xs"
                >
                  {(
                    [
                      { id: 'learn', label: copy.sections.subjectWorkspace.tabLearn },
                      { id: 'tricks', label: copy.sections.subjectWorkspace.tabTricks },
                      { id: 'practice', label: copy.sections.subjectWorkspace.tabPractice },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={subjectTab === tab.id}
                      onClick={() => setSubjectTab(tab.id)}
                      className={cn(
                        'rounded-lg px-2.5 py-1.5 font-semibold transition-colors',
                        subjectTab === tab.id
                          ? 'bg-primary text-primary-foreground'
                          : 'text-foreground-soft hover:text-foreground',
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content Surface */}
              <div className="mt-4 rounded-2xl border border-border/70 bg-background/90 p-4 sm:p-5">
                {subjectTab === 'learn' && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-foreground sm:text-base">
                      {copy.sections.subjectWorkspace.learnTitle}
                    </h4>
                    <p className="text-xs leading-relaxed text-foreground-soft sm:text-sm">
                      {copy.sections.subjectWorkspace.learnBody}
                    </p>
                    <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 font-mono text-xs font-bold text-primary sm:text-sm">
                      {copy.sections.subjectWorkspace.learnFormula}
                    </div>
                  </div>
                )}

                {subjectTab === 'tricks' && (
                  <div className="space-y-3">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
                      <Sparkles aria-hidden="true" className="size-4 text-primary" />
                      {copy.sections.subjectWorkspace.trickTitle}
                    </h4>
                    <p className="text-xs leading-relaxed text-foreground-soft sm:text-sm">
                      {copy.sections.subjectWorkspace.trickBody}
                    </p>
                    <div className="rounded-xl border border-secondary/35 bg-secondary/10 px-4 py-3 font-mono text-xs font-semibold text-foreground sm:text-sm">
                      {copy.sections.subjectWorkspace.trickExample}
                    </div>
                  </div>
                )}

                {subjectTab === 'practice' && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold leading-relaxed text-foreground sm:text-sm">
                      {copy.sections.subjectWorkspace.practiceQuestion}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {copy.sections.subjectWorkspace.practiceOptions.map((opt, idx) => {
                        const isSelected = subjectPracticeChoice === idx;
                        const isCorrect =
                          idx === copy.sections.subjectWorkspace.practiceCorrectIdx;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSubjectPracticeChoice(idx)}
                            className={cn(
                              'flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors',
                              isSelected && isCorrect
                                ? 'border-success/60 bg-success/15 text-foreground'
                                : isSelected && !isCorrect
                                  ? 'border-warning/60 bg-warning/15 text-foreground'
                                  : 'border-border/70 bg-surface/60 text-foreground-soft hover:border-border-strong hover:text-foreground',
                            )}
                          >
                            <span>{opt}</span>
                            {isSelected && isCorrect && (
                              <Check aria-hidden="true" className="size-3.5 text-success" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Narrative Right */}
            <div className="order-1 space-y-5 lg:order-2">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.15em] text-primary">
                {copy.sections.subjectWorkspace.kicker}
              </p>
              <h3 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {copy.sections.subjectWorkspace.title}
              </h3>
              <p className="text-base leading-relaxed text-foreground-soft">
                {copy.sections.subjectWorkspace.body}
              </p>
            </div>
          </MotionReveal>

          {/* =====================================================================
              SECTION 4: Focus Mode (Full-Width Calm Editorial Showcase)
             ===================================================================== */}
          <MotionReveal className="overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-surface-elevated via-surface to-primary/5 p-6 shadow-card sm:p-10 lg:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
              <div className="space-y-5">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.15em] text-primary">
                  {copy.sections.focusMode.kicker}
                </p>
                <h3 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                  {copy.sections.focusMode.title}
                </h3>
                <p className="text-base leading-relaxed text-foreground-soft">
                  {copy.sections.focusMode.body}
                </p>
                <p className="border-t border-border/60 pt-4 text-xs font-medium text-foreground-soft">
                  {copy.sections.focusMode.logNote}
                </p>
              </div>

              {/* Interactive Multi-Mode Focus Surface */}
              <div className="rounded-2xl border border-border/80 bg-background/90 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                  <div className="flex items-center gap-2">
                    <Flame aria-hidden="true" className="size-4 text-sky-400" />
                    <span className="text-xs font-bold text-foreground">
                      {copy.sections.focusMode.activeSubject}
                    </span>
                  </div>

                  <div
                    role="tablist"
                    aria-label={copy.sections.focusMode.kicker}
                    className="inline-flex rounded-xl border border-border/80 bg-surface p-1 text-xs"
                  >
                    {(
                      [
                        { id: 'pomodoro', label: copy.sections.focusMode.modePomodoro },
                        { id: 'countdown', label: copy.sections.focusMode.modeCountdown },
                        { id: 'stopwatch', label: copy.sections.focusMode.modeStopwatch },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        role="tab"
                        type="button"
                        aria-selected={focusMode === item.id}
                        onClick={() => setFocusMode(item.id)}
                        className={cn(
                          'rounded-lg px-3 py-1 font-semibold transition-colors',
                          focusMode === item.id
                            ? 'bg-primary text-primary-foreground'
                            : 'text-foreground-soft hover:text-foreground',
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-col items-center justify-center gap-6 sm:flex-row sm:justify-around">
                  {/* Circular Progress Ring */}
                  <div className="relative flex size-36 items-center justify-center">
                    <svg
                      viewBox="0 0 140 140"
                      className="size-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="70"
                        cy="70"
                        r="58"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-border"
                      />
                      <circle
                        cx="70"
                        cy="70"
                        r="58"
                        fill="none"
                        stroke="url(#focus-showcase-grad)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 58}
                        strokeDashoffset={
                          focusMode === 'pomodoro'
                            ? 2 * Math.PI * 58 * 0.25
                            : focusMode === 'countdown'
                              ? 2 * Math.PI * 58 * 0.15
                              : 2 * Math.PI * 58 * 0.42
                        }
                      />
                      <defs>
                        <linearGradient id="focus-showcase-grad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#38BDF8" />
                          <stop offset="100%" stopColor="#8B5CF6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono text-2xl font-extrabold tabular-nums text-foreground">
                        {copy.sections.focusMode.timerReadout[focusMode]}
                      </span>
                      <span className="mt-0.5 flex max-w-[92px] flex-col items-center text-[10px] font-medium leading-[1.2] text-primary">
                        {copy.sections.focusMode.activeTopic.split(' · ').map((line) => (
                          <span key={line}>{line}</span>
                        ))}
                      </span>
                    </div>
                  </div>

                  <div className="max-w-xs space-y-2 text-center sm:text-left">
                    <p className="text-sm font-bold text-foreground">
                      {copy.sections.focusMode.timerSubtext[focusMode]}
                    </p>
                    <p className="text-xs leading-relaxed text-foreground-soft">
                      {copy.rhythm.focusPreview.sessionNote}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </MotionReveal>

          {/* =====================================================================
              SECTION 5: Practice, Revision & IQ Arena (Structured Composition)
             ===================================================================== */}
          <MotionReveal className="space-y-8">
            <div className="max-w-3xl space-y-3">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.15em] text-primary">
                {copy.sections.practiceMomentum.kicker}
              </p>
              <h3 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {copy.sections.practiceMomentum.title}
              </h3>
              <p className="text-base leading-relaxed text-foreground-soft">
                {copy.sections.practiceMomentum.body}
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Primary Surface (7 cols): Revision Centre / Mistake Notebook */}
              <div className="flex flex-col justify-between rounded-3xl border border-border/80 bg-surface-elevated/90 p-6 shadow-card lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                    <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                      <RotateCcw aria-hidden="true" className="size-4 text-primary" />
                      {copy.sections.practiceMomentum.mistakeNotebookTitle}
                    </span>
                    <span className="text-xs font-medium text-primary">
                      {copy.sections.practiceMomentum.mistakeSubject}
                    </span>
                  </div>

                  <div className="mt-4 rounded-2xl border border-border/70 bg-background/90 p-4">
                    <p className="text-sm font-medium leading-relaxed text-foreground">
                      {copy.sections.practiceMomentum.mistakeQuestion}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMistakeRevised((prev) => !prev)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors',
                            mistakeRevised
                              ? 'bg-success/15 text-success border border-success/40'
                              : 'bg-primary text-primary-foreground hover:bg-primary/90',
                          )}
                        >
                          <Check aria-hidden="true" className="size-3.5" />
                          {mistakeRevised
                            ? copy.sections.practiceMomentum.revisedStateLabel
                            : copy.sections.practiceMomentum.reviseNowBtn}
                        </button>

                        <button
                          type="button"
                          onClick={() => setMistakeSaved((prev) => !prev)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                            mistakeSaved
                              ? 'border-primary/50 bg-primary/15 text-primary'
                              : 'border-border bg-surface text-foreground-soft hover:text-foreground',
                          )}
                        >
                          <Bookmark aria-hidden="true" className="size-3.5" />
                          {mistakeSaved
                            ? copy.sections.practiceMomentum.savedStateLabel
                            : copy.sections.practiceMomentum.saveQuestionBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Connected 1v1 Knockout History note */}
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/60 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Swords aria-hidden="true" className="size-4 shrink-0 text-secondary" />
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        {copy.sections.practiceMomentum.leagueTitle}
                      </p>
                      <p className="text-[11px] text-foreground-soft">
                        {copy.sections.practiceMomentum.leagueSubtitle}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secondary Connected Surface (5 cols): IQ Arena */}
              <div className="flex flex-col justify-between rounded-3xl border border-border/80 bg-surface-elevated/90 p-6 shadow-card lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3.5">
                    <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                      <Zap aria-hidden="true" className="size-4 text-secondary" />
                      {copy.sections.practiceMomentum.iqArenaTitle}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-foreground-soft">
                    {copy.sections.practiceMomentum.iqArenaSubtitle}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {copy.sections.practiceMomentum.iqArenaGames.map((game, idx) => (
                      <div
                        key={game}
                        className="rounded-xl border border-border/70 bg-background/85 p-3"
                      >
                        <span className="font-mono text-[10px] font-bold text-primary">
                          0{idx + 1}
                        </span>
                        <p className="mt-1 text-xs font-bold text-foreground">
                          {game}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-[11px] text-foreground-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock aria-hidden="true" className="size-3.5 text-primary" />
                    2m Time Attack & 20Q Speed Run
                  </span>
                </div>
              </div>
            </div>
          </MotionReveal>

          {/* =====================================================================
              SECTION 6: Progress & Consistency (Honest Product UI Preview)
             ===================================================================== */}
          <MotionReveal className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            {/* Progress Product Preview Left */}
            <div className="order-2 overflow-hidden rounded-3xl border border-border/80 bg-surface-elevated/90 p-5 shadow-card sm:p-6 lg:order-1">
              {/* 4-Week Consistency Rhythm Grid */}
              <div className="border-b border-border/70 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                    {copy.sections.visibleProgress.calendarHeading}
                  </p>
                </div>
                <p className="mt-0.5 text-[11px] text-foreground-soft">
                  {copy.sections.visibleProgress.calendarNote}
                </p>

                <div className="mt-3 grid grid-cols-7 gap-1.5">
                  {CONSISTENCY_CELLS.map((level, index) => (
                    <div
                      key={index}
                      className={cn(
                        'h-5 rounded-md transition-colors',
                        level === 3
                          ? 'bg-primary'
                          : level === 2
                            ? 'bg-primary/65'
                            : level === 1
                              ? 'bg-primary/30'
                              : 'bg-border/60',
                      )}
                    />
                  ))}
                </div>
              </div>

              {/* Subject Syllabus Completion Bars */}
              <div className="mt-4 border-b border-border/70 pb-4">
                <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                  {copy.sections.visibleProgress.syllabusHeading}
                </p>
                <div className="mt-3 space-y-2.5">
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
                            'h-full rounded-full',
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

              {/* Personal Study Milestones */}
              <div className="mt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                  {copy.sections.visibleProgress.milestonesHeading}
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {copy.sections.visibleProgress.milestones.map((milestone) => (
                    <div
                      key={milestone.title}
                      className="rounded-xl border border-border/70 bg-background/85 p-3"
                    >
                      <p className="text-xs font-bold text-foreground">
                        {milestone.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-foreground-soft">
                        {milestone.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="mt-4 text-[11px] text-foreground-soft">
                {copy.previewCaption}
              </p>
            </div>

            {/* Narrative Right */}
            <div className="order-1 space-y-5 lg:order-2">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.15em] text-primary">
                {copy.sections.visibleProgress.kicker}
              </p>
              <h3 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {copy.sections.visibleProgress.title}
              </h3>
              <p className="text-base leading-relaxed text-foreground-soft">
                {copy.sections.visibleProgress.body}
              </p>
            </div>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
