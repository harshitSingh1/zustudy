import { useMemo } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { usePracticeStore } from '@/store/usePracticeStore';
import type {
  Language,
  PracticeFeedbackMode,
  PracticeMode,
  PracticePausePolicy,
  PracticeTimingMode,
  QuestionDifficulty,
  QuestionType,
} from '@/types/domain';

const QUESTION_COUNT_PRESETS = [5, 10, 15, 20, 25, 30, 50] as const;

const QUESTION_TYPE_OPTIONS: Array<{ value: QuestionType; label: string }> = [
  { value: 'single_choice', label: 'Single Choice (MCQ)' },
  { value: 'multiple_select', label: 'Multiple Select (MSQ)' },
  { value: 'true_false', label: 'True / False' },
  { value: 'numerical', label: 'Numerical Value' },
  { value: 'fill_blank', label: 'Fill in the Blank' },
  { value: 'short_answer', label: 'Short Answer' },
];

interface PracticeSetupPanelProps {
  onLaunchSuccess: (attemptId: string) => void;
  onCancel?: () => void;
}

export function PracticeSetupPanel({
  onLaunchSuccess,
  onCancel,
}: PracticeSetupPanelProps) {
  const { t, language } = useTranslation();

  const setupConfig = usePracticeStore((s) => s.setupConfig);
  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const examDiscovery = usePracticeStore((s) => s.examDiscovery);
  const attemptedQuestionIds = usePracticeStore((s) => s.attemptedQuestionIds);
  const updateSetupConfig = usePracticeStore((s) => s.updateSetupConfig);
  const getEligibleCountForSetup = usePracticeStore(
    (s) => s.getEligibleCountForSetup,
  );
  const startPracticeSession = usePracticeStore((s) => s.startPracticeSession);

  const poolStats = getEligibleCountForSetup();
  const eligibleCount = poolStats.eligibleCount;
  const effectiveQuestionCount = Math.min(
    setupConfig.requestedQuestionCount,
    Math.max(0, eligibleCount),
  );

  const availableSubjects = useMemo(
    () => subjectDiscovery.filter((s) => s.publishedQuestionCount > 0),
    [subjectDiscovery],
  );

  const availableExams = useMemo(
    () => examDiscovery.filter((e) => e.publishedQuestionCount > 0),
    [examDiscovery],
  );

  const selectedSingleSubject = useMemo(() => {
    if (setupConfig.subjectIds.length !== 1) return null;
    return (
      subjectDiscovery.find(
        (s) => s.subjectId === setupConfig.subjectIds[0],
      ) ?? null
    );
  }, [setupConfig.subjectIds, subjectDiscovery]);

  const availableTopics = useMemo(
    () => selectedSingleSubject?.topics ?? [],
    [selectedSingleSubject],
  );

  const selectedTopicObj = useMemo(() => {
    if (!setupConfig.topicId || setupConfig.topicId === 'all') return null;
    return (
      availableTopics.find((top) => top.topicId === setupConfig.topicId) ?? null
    );
  }, [availableTopics, setupConfig.topicId]);

  const availableSubtopics = useMemo(
    () => selectedTopicObj?.subtopics ?? [],
    [selectedTopicObj],
  );

  const isDurationValid =
    setupConfig.timingMode === 'untimed' ||
    (typeof setupConfig.durationMinutes === 'number' &&
      Number.isFinite(setupConfig.durationMinutes) &&
      setupConfig.durationMinutes >= 1 &&
      setupConfig.durationMinutes <= 360);

  const canStart = eligibleCount > 0 && isDurationValid;

  function handleToggleSubject(subjectId: string) {
    if (setupConfig.mode === 'mixed_practice') {
      const exists = setupConfig.subjectIds.includes(subjectId);
      const nextIds = exists
        ? setupConfig.subjectIds.filter((id) => id !== subjectId)
        : [...setupConfig.subjectIds, subjectId];
      updateSetupConfig({ subjectIds: nextIds });
    } else {
      const isSame =
        setupConfig.subjectIds.length === 1 &&
        setupConfig.subjectIds[0] === subjectId;
      updateSetupConfig({
        subjectIds: isSame ? [] : [subjectId],
      });
    }
  }

  function handleToggleQuestionType(qType: QuestionType) {
    const exists = setupConfig.questionTypes.includes(qType);
    const nextTypes = exists
      ? setupConfig.questionTypes.filter((item) => item !== qType)
      : [...setupConfig.questionTypes, qType];
    updateSetupConfig({ questionTypes: nextTypes });
  }

  async function handleLaunch() {
    if (!canStart) return;
    const attempt = await startPracticeSession();
    onLaunchSuccess(attempt.id);
  }

  const modes: PracticeMode[] = [
    'quick_practice',
    'topic_practice',
    'exam_practice',
    'timed_quiz',
    'mixed_practice',
    'weak_area_practice',
  ];

  return (
    <div
      data-testid="practice-setup-panel"
      className="flex flex-col gap-5 text-sm"
    >
      {/* Mode Selector Pills */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
          {t('practice.modes.sectionTitle')}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {modes.map((m) => {
            const active = setupConfig.mode === m;
            return (
              <button
                key={m}
                type="button"
                data-testid={`setup-mode-${m}`}
                onClick={() => updateSetupConfig({ mode: m })}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground-soft hover:border-border-strong hover:text-foreground',
                )}
              >
                {t(`practice.mode.${m}.title` as Parameters<typeof t>[0])}
              </button>
            );
          })}
        </div>
      </div>

      {/* Session Title & Exam Filter */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-setup-title"
            className="text-xs font-semibold text-foreground"
          >
            {t('practice.setup.sessionTitleLabel')}
          </label>
          <Input
            id="practice-setup-title"
            data-testid="practice-setup-title-input"
            value={setupConfig.title}
            onChange={(e) => updateSetupConfig({ title: e.target.value })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-setup-exam"
            className="text-xs font-semibold text-foreground"
          >
            {t('practice.setup.examLabel')}
          </label>
          <select
            id="practice-setup-exam"
            data-testid="practice-setup-exam-select"
            value={setupConfig.examId ?? 'all'}
            onChange={(e) => updateSetupConfig({ examId: e.target.value })}
            className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
          >
            <option value="all">{t('practice.setup.allExams')}</option>
            {availableExams.map((exam) => (
              <option key={exam.examId} value={exam.examId}>
                {language === 'hi' && exam.nameHi ? exam.nameHi : exam.name} (
                {exam.publishedQuestionCount})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Subject Selection */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-foreground">
            {t('practice.setup.subjectsLabel')}{' '}
            {setupConfig.mode === 'mixed_practice'
              ? '(Select multiple or leave empty for all)'
              : ''}
          </label>
          {setupConfig.subjectIds.length > 0 ? (
            <button
              type="button"
              onClick={() => updateSetupConfig({ subjectIds: [] })}
              className="text-xs font-medium text-primary hover:underline"
            >
              {t('practice.setup.allSubjects')}
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="setup-subject-all"
            onClick={() => updateSetupConfig({ subjectIds: [] })}
            className={cn(
              'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
              setupConfig.subjectIds.length === 0
                ? 'border-primary bg-primary/15 text-primary'
                : 'border-border bg-background text-foreground-soft hover:border-border-strong',
            )}
          >
            {t('practice.setup.allSubjects')}
          </button>
          {availableSubjects.map((subj) => {
            const isSelected = setupConfig.subjectIds.includes(subj.subjectId);
            return (
              <button
                key={subj.subjectId}
                type="button"
                data-testid={`setup-subject-${subj.subjectId}`}
                onClick={() => handleToggleSubject(subj.subjectId)}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                  isSelected
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border bg-background text-foreground hover:border-border-strong',
                )}
              >
                <span>
                  {language === 'hi' && subj.nameHi ? subj.nameHi : subj.name}
                </span>
                <Badge variant="outline" className="text-[10px]">
                  {subj.publishedQuestionCount}
                </Badge>
              </button>
            );
          })}
        </div>
      </div>

      {/* Topic & Subtopic Filters (when a single subject is selected) */}
      {selectedSingleSubject ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="practice-setup-topic"
              className="text-xs font-semibold text-foreground"
            >
              {t('practice.setup.topicLabel')}
            </label>
            <select
              id="practice-setup-topic"
              data-testid="practice-setup-topic-select"
              value={setupConfig.topicId ?? 'all'}
              onChange={(e) => updateSetupConfig({ topicId: e.target.value })}
              className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            >
              <option value="all">{t('practice.setup.allTopics')}</option>
              {availableTopics.map((top) => (
                <option
                  key={top.topicId}
                  value={top.topicId}
                  disabled={top.publishedQuestionCount === 0}
                >
                  {language === 'hi' && top.nameHi ? top.nameHi : top.name} (
                  {top.publishedQuestionCount})
                </option>
              ))}
            </select>
          </div>

          {availableSubtopics.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="practice-setup-subtopic"
                className="text-xs font-semibold text-foreground"
              >
                {t('practice.setup.subtopicLabel')}
              </label>
              <select
                id="practice-setup-subtopic"
                data-testid="practice-setup-subtopic-select"
                value={setupConfig.subtopicId ?? 'all'}
                onChange={(e) =>
                  updateSetupConfig({ subtopicId: e.target.value })
                }
                className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
              >
                <option value="all">{t('practice.setup.allSubtopics')}</option>
                {availableSubtopics.map((st) => (
                  <option
                    key={st.topicId}
                    value={st.topicId}
                    disabled={st.publishedQuestionCount === 0}
                  >
                    {language === 'hi' && st.nameHi ? st.nameHi : st.name} (
                    {st.publishedQuestionCount})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Difficulty & Content Language */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-foreground">
            {t('practice.setup.difficultyLabel')}
          </label>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {(['mixed', 'easy', 'medium', 'hard'] as const).map((diff) => {
              const active = setupConfig.difficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  data-testid={`setup-difficulty-${diff}`}
                  onClick={() =>
                    updateSetupConfig({
                      difficulty: diff as QuestionDifficulty | 'mixed',
                    })
                  }
                  className={cn(
                    'rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors',
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-background text-foreground-soft hover:border-border-strong',
                  )}
                >
                  {t(
                    `practice.setup.difficulty.${diff}` as Parameters<
                      typeof t
                    >[0],
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="practice-setup-language"
            className="text-xs font-semibold text-foreground"
          >
            {t('practice.setup.languageLabel')}
          </label>
          <select
            id="practice-setup-language"
            data-testid="practice-setup-language-select"
            value={setupConfig.language}
            onChange={(e) =>
              updateSetupConfig({
                language: e.target.value as Language | 'all',
              })
            }
            className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
          >
            <option value="all">{t('practice.setup.language.all')}</option>
            <option value="en">{t('practice.setup.language.en')}</option>
            <option value="hi">{t('practice.setup.language.hi')}</option>
          </select>
        </div>
      </div>

      {/* Question Types Filter */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">
          {t('practice.setup.questionTypesLabel')}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {QUESTION_TYPE_OPTIONS.map((item) => {
            const active = setupConfig.questionTypes.includes(item.value);
            return (
              <button
                key={item.value}
                type="button"
                data-testid={`setup-qtype-${item.value}`}
                onClick={() => handleToggleQuestionType(item.value)}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border bg-background text-foreground-soft hover:border-border-strong',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Count Presets & Custom Input */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-foreground">
          {t('practice.setup.questionCountLabel')}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {QUESTION_COUNT_PRESETS.map((preset) => {
            const active = setupConfig.requestedQuestionCount === preset;
            return (
              <button
                key={preset}
                type="button"
                data-testid={`setup-count-${preset}`}
                onClick={() =>
                  updateSetupConfig({ requestedQuestionCount: preset })
                }
                className={cn(
                  'rounded-xl border px-3 py-1.5 text-xs font-bold numeric-tabular transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground hover:border-border-strong',
                )}
              >
                {preset}
              </button>
            );
          })}
          <Input
            type="number"
            min={1}
            max={Math.max(1, eligibleCount || 100)}
            data-testid="setup-custom-count-input"
            value={setupConfig.requestedQuestionCount}
            onChange={(e) => {
              const val = Math.max(1, Math.min(200, Number(e.target.value) || 1));
              updateSetupConfig({ requestedQuestionCount: val });
            }}
            className="h-9 w-24 text-xs numeric-tabular"
            aria-label={t('practice.setup.customCountPlaceholder')}
          />
        </div>
      </div>

      {/* Timing Mode, Duration, Pause Policy & Feedback Mode */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-background/50 p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-foreground">
            {t('practice.setup.timingModeLabel')}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['untimed', 'timed'] as PracticeTimingMode[]).map((tm) => {
              const active = setupConfig.timingMode === tm;
              return (
                <button
                  key={tm}
                  type="button"
                  data-testid={`setup-timing-${tm}`}
                  onClick={() => updateSetupConfig({ timingMode: tm })}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-background text-foreground-soft',
                  )}
                >
                  <Clock className="size-3.5" />
                  {t(`practice.setup.timing.${tm}` as Parameters<typeof t>[0])}
                </button>
              );
            })}
          </div>

          {setupConfig.timingMode === 'timed' ? (
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="setup-duration-minutes"
                  className="text-[11px] font-semibold text-foreground-soft"
                >
                  {t('practice.setup.durationMinutesLabel')}
                </label>
                <Input
                  id="setup-duration-minutes"
                  type="number"
                  min={1}
                  max={360}
                  data-testid="setup-duration-input"
                  value={setupConfig.durationMinutes ?? 15}
                  onChange={(e) =>
                    updateSetupConfig({
                      durationMinutes: Math.max(
                        1,
                        Math.min(360, Number(e.target.value) || 1),
                      ),
                    })
                  }
                  className="h-9 text-xs numeric-tabular"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="setup-pause-policy"
                  className="text-[11px] font-semibold text-foreground-soft"
                >
                  {t('practice.setup.pausePolicyLabel')}
                </label>
                <select
                  id="setup-pause-policy"
                  data-testid="setup-pause-policy-select"
                  value={setupConfig.pausePolicy}
                  onChange={(e) =>
                    updateSetupConfig({
                      pausePolicy: e.target.value as PracticePausePolicy,
                    })
                  }
                  className="h-9 rounded-xl border border-border bg-background px-2.5 text-xs font-medium text-foreground"
                >
                  <option value="allowed">
                    {t('practice.setup.pause.allowed')}
                  </option>
                  <option value="disabled">
                    {t('practice.setup.pause.disabled')}
                  </option>
                </select>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-foreground">
            {t('practice.setup.feedbackModeLabel')}
          </label>
          <div className="flex flex-col gap-1.5">
            {(['immediate', 'review_at_end'] as PracticeFeedbackMode[]).map(
              (fb) => {
                const active = setupConfig.feedbackMode === fb;
                return (
                  <button
                    key={fb}
                    type="button"
                    data-testid={`setup-feedback-${fb}`}
                    onClick={() => updateSetupConfig({ feedbackMode: fb })}
                    className={cn(
                      'flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-background text-foreground-soft',
                    )}
                  >
                    <span>
                      {t(
                        `practice.setup.feedback.${fb}` as Parameters<
                          typeof t
                        >[0],
                      )}
                    </span>
                    {active ? <CheckCircle2 className="size-3.5" /> : null}
                  </button>
                );
              },
            )}
          </div>
        </div>
      </div>

      {/* Randomization & History Toggles */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
          <input
            type="checkbox"
            checked={setupConfig.shuffleQuestions}
            onChange={(e) =>
              updateSetupConfig({ shuffleQuestions: e.target.checked })
            }
            className="size-4 rounded border-border text-primary"
          />
          {t('practice.setup.shuffleQuestions')}
        </label>

        <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
          <input
            type="checkbox"
            checked={setupConfig.shuffleOptions}
            onChange={(e) =>
              updateSetupConfig({ shuffleOptions: e.target.checked })
            }
            className="size-4 rounded border-border text-primary"
          />
          {t('practice.setup.shuffleOptions')}
        </label>

        {attemptedQuestionIds.size > 0 ? (
          <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
            <input
              type="checkbox"
              checked={setupConfig.excludeAttemptedQuestions}
              onChange={(e) =>
                updateSetupConfig({
                  excludeAttemptedQuestions: e.target.checked,
                })
              }
              className="size-4 rounded border-border text-primary"
            />
            {t('practice.setup.excludeAttempted')}
          </label>
        ) : null}
      </div>

      {/* Validation & Scoring Rules Callout */}
      <Card className="border-border bg-surface/80">
        <CardContent className="flex flex-col gap-2.5 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck className="size-4 text-primary" />
              {t('practice.setup.scoringRulesTitle')}
            </span>
            <Badge
              variant={eligibleCount > 0 ? 'success' : 'warning'}
              data-testid="setup-eligible-count-badge"
            >
              {t('practice.setup.eligiblePoolBadge').replace(
                '{count}',
                String(eligibleCount),
              )}
            </Badge>
          </div>
          <p className="text-foreground-soft">
            {t('practice.setup.scoringRulesDesc')}
          </p>

          {eligibleCount === 0 ? (
            <div
              data-testid="setup-zero-eligible-warning"
              className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-warning"
            >
              <AlertCircle className="size-4 shrink-0" />
              <span>{t('practice.setup.zeroEligibleWarning')}</span>
            </div>
          ) : setupConfig.requestedQuestionCount > eligibleCount ? (
            <div
              data-testid="setup-fewer-questions-note"
              className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-primary"
            >
              <HelpCircle className="size-4 shrink-0" />
              <span>
                {t('practice.setup.fewerQuestionsNote')
                  .replace(
                    '{requested}',
                    String(setupConfig.requestedQuestionCount),
                  )
                  .replaceAll('{available}', String(eligibleCount))}
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Launch Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {t('ui.close')}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          disabled={!canStart}
          data-testid="launch-practice-session-button"
          leadingIcon={<Play className="size-4" />}
          onClick={() => void handleLaunch()}
        >
          {t('practice.setup.startSessionBtn').replace(
            '{count}',
            String(effectiveQuestionCount),
          )}
        </Button>
      </div>
    </div>
  );
}

interface PracticeSetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLaunchSuccess: (attemptId: string) => void;
}

export function PracticeSetupDialog({
  open,
  onOpenChange,
  onLaunchSuccess,
}: PracticeSetupDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{t('practice.setup.title')}</DialogTitle>
          <DialogDescription>{t('practice.setup.subtitle')}</DialogDescription>
        </DialogHeader>
        <PracticeSetupPanel
          onLaunchSuccess={(attemptId) => {
            onOpenChange(false);
            onLaunchSuccess(attemptId);
          }}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
