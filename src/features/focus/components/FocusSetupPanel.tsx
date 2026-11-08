import { Calendar, Clock, Flame, Repeat, Timer, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { COUNTDOWN_PRESET_MINUTES } from '@/services/focus/timerEngine';
import type {
  FocusTimerMode,
  FocusTimerPreferences,
  SubjectWithMetrics,
  TimetableSessionType,
} from '@/types/domain';

interface FocusSetupPanelProps {
  disabled: boolean;
  subjectsWithMetrics: SubjectWithMetrics[];
  selectedSubjectId: string;
  onSelectSubjectId: (subjectId: string) => void;
  selectedTopicId: string;
  onSelectTopicId: (topicId: string) => void;
  mode: FocusTimerMode;
  onSelectMode: (mode: FocusTimerMode) => void;
  countdownMinutes: number;
  customMinutesInput: string;
  customDurationError: string | null;
  onSelectPresetMinutes: (minutes: number) => void;
  onChangeCustomMinutes: (value: string) => void;
  sessionTitle: string;
  onChangeSessionTitle: (title: string) => void;
  sessionType: TimetableSessionType;
  onChangeSessionType: (type: TimetableSessionType) => void;
  linkedTimetableSessionId?: string;
  linkedTimetableLabel?: string;
  onUnlinkTimetableSession: () => void;
  preferences: FocusTimerPreferences | null;
}

const SESSION_TYPES: TimetableSessionType[] = [
  'study',
  'revision',
  'practice',
  'mock_test',
  'college_work',
  'other',
];

export function FocusSetupPanel({
  disabled,
  subjectsWithMetrics,
  selectedSubjectId,
  onSelectSubjectId,
  selectedTopicId,
  onSelectTopicId,
  mode,
  onSelectMode,
  countdownMinutes,
  customMinutesInput,
  customDurationError,
  onSelectPresetMinutes,
  onChangeCustomMinutes,
  sessionTitle,
  onChangeSessionTitle,
  sessionType,
  onChangeSessionType,
  linkedTimetableSessionId,
  linkedTimetableLabel,
  onUnlinkTimetableSession,
  preferences,
}: FocusSetupPanelProps) {
  const { t } = useTranslation();

  const currentSubjectItem =
    subjectsWithMetrics.find((item) => item.subject.id === selectedSubjectId) ??
    subjectsWithMetrics[0] ??
    null;

  const subjectTopics = currentSubjectItem?.topics ?? [];

  return (
    <Card data-testid="focus-setup-panel">
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-base font-bold text-foreground">
            {t('focus.setup.title')}
          </h2>
          {linkedTimetableSessionId ? (
            <div
              data-testid="focus-linked-timetable-badge"
              className="flex items-center gap-1.5"
            >
              <Badge variant="primary">
                <Calendar className="mr-1 size-3" />
                {t('focus.setup.linkedTimetableBadge')}
                {linkedTimetableLabel ? `: ${linkedTimetableLabel}` : ''}
              </Badge>
              {!disabled ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  data-testid="focus-unlink-timetable-button"
                  onClick={onUnlinkTimetableSession}
                >
                  <X className="size-3.5" />
                  {t('focus.setup.unlinkTimetable')}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* 1. Timer Mode Selector */}
        <div
          role="radiogroup"
          aria-label={t('focus.settings.defaultModeLabel')}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
        >
          {(
            [
              {
                key: 'stopwatch',
                icon: Timer,
                title: t('focus.mode.stopwatch'),
                desc: t('focus.mode.stopwatchDesc'),
              },
              {
                key: 'countdown',
                icon: Clock,
                title: t('focus.mode.countdown'),
                desc: t('focus.mode.countdownDesc'),
              },
              {
                key: 'pomodoro',
                icon: Repeat,
                title: t('focus.mode.pomodoro'),
                desc: t('focus.mode.pomodoroDesc'),
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                disabled={disabled}
                data-testid={`focus-mode-option-${item.key}`}
                aria-pressed={active}
                onClick={() => onSelectMode(item.key)}
                className={cn(
                  'flex flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors',
                  active
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-background/50 text-foreground-soft hover:border-border-strong hover:text-foreground',
                  disabled && 'cursor-not-allowed opacity-60',
                )}
              >
                <span className="flex items-center gap-2 font-heading text-sm font-bold text-foreground">
                  <Icon
                    className={cn(
                      'size-4',
                      active ? 'text-primary' : 'text-foreground-subtle',
                    )}
                  />
                  {item.title}
                </span>
                <span className="text-xs text-foreground-soft">{item.desc}</span>
              </button>
            );
          })}
        </div>

        {/* 2. Countdown Duration Presets or Pomodoro Summary */}
        {mode === 'countdown' ? (
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/50 p-3.5">
            <span className="text-xs font-semibold text-foreground">
              {t('focus.setup.durationLabel')}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {COUNTDOWN_PRESET_MINUTES.map((preset) => {
                const active =
                  countdownMinutes === preset && customMinutesInput === '';
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={disabled}
                    data-testid={`focus-preset-${preset}`}
                    aria-pressed={active}
                    onClick={() => onSelectPresetMinutes(preset)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-bold numeric-tabular transition-colors',
                      active
                        ? 'border-primary bg-primary text-background'
                        : 'border-border bg-surface text-foreground hover:border-border-strong',
                      disabled && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    {preset}m
                  </button>
                );
              })}

              <div className="flex items-center gap-2 pl-1">
                <label
                  htmlFor="focus-custom-duration-input"
                  className="text-xs font-medium text-foreground-soft"
                >
                  {t('focus.setup.customDurationLabel')}:
                </label>
                <Input
                  id="focus-custom-duration-input"
                  data-testid="focus-custom-duration-input"
                  type="number"
                  min={1}
                  max={360}
                  disabled={disabled}
                  placeholder="45"
                  value={customMinutesInput}
                  onChange={(e) => onChangeCustomMinutes(e.target.value)}
                  className="h-8 w-24 text-xs numeric-tabular"
                />
              </div>
            </div>
            {customDurationError ? (
              <p
                role="alert"
                data-testid="focus-custom-duration-error"
                className="text-xs font-medium text-danger"
              >
                {customDurationError}
              </p>
            ) : null}
          </div>
        ) : mode === 'pomodoro' && preferences ? (
          <div
            data-testid="focus-setup-pomodoro-summary"
            className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground"
          >
            <Flame className="size-4 shrink-0 text-primary" />
            <span className="font-medium numeric-tabular">
              {t('focus.setup.pomodoroSummary')
                .replace(
                  '{focus}',
                  String(preferences.pomodoro.focusDurationMinutes),
                )
                .replace(
                  '{short}',
                  String(preferences.pomodoro.shortBreakMinutes),
                )
                .replace(
                  '{long}',
                  String(preferences.pomodoro.longBreakMinutes),
                )
                .replace(
                  '{cycles}',
                  String(preferences.pomodoro.sessionsBeforeLongBreak),
                )}
            </span>
          </div>
        ) : null}

        {/* 3. Subject, Topic, Title & Session Type Selectors */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="focus-subject-select"
              className="text-xs font-semibold text-foreground"
            >
              {t('focus.setup.subjectLabel')}
            </label>
            <select
              id="focus-subject-select"
              data-testid="focus-subject-select"
              disabled={disabled}
              value={selectedSubjectId}
              onChange={(e) => onSelectSubjectId(e.target.value)}
              className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
            >
              {subjectsWithMetrics.map((item) => (
                <option key={item.subject.id} value={item.subject.id}>
                  {item.subject.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="focus-topic-select"
              className="text-xs font-semibold text-foreground"
            >
              {t('focus.setup.topicLabel')}
            </label>
            <select
              id="focus-topic-select"
              data-testid="focus-topic-select"
              disabled={disabled}
              value={selectedTopicId}
              onChange={(e) => onSelectTopicId(e.target.value)}
              className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
            >
              <option value="">{t('focus.setup.noTopic')}</option>
              {subjectTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name} ({topic.estimatedMinutes}m)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="focus-session-title-input"
              className="text-xs font-semibold text-foreground"
            >
              {t('focus.setup.sessionTitleLabel')}
            </label>
            <Input
              id="focus-session-title-input"
              data-testid="focus-session-title-input"
              disabled={disabled}
              placeholder={t('focus.setup.sessionTitlePlaceholder')}
              value={sessionTitle}
              onChange={(e) => onChangeSessionTitle(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="focus-session-type-select"
              className="text-xs font-semibold text-foreground"
            >
              {t('focus.setup.sessionTypeLabel')}
            </label>
            <select
              id="focus-session-type-select"
              data-testid="focus-session-type-select"
              disabled={disabled}
              value={sessionType}
              onChange={(e) =>
                onChangeSessionType(e.target.value as TimetableSessionType)
              }
              className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
            >
              {SESSION_TYPES.map((st) => (
                <option key={st} value={st}>
                  {t(`timetable.type.${st}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
