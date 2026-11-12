import { Calendar, Clock, Flame, Repeat, Timer, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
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
  sessionTitle?: string;
  onChangeSessionTitle?: (title: string) => void;
  sessionType?: TimetableSessionType;
  onChangeSessionType?: (type: TimetableSessionType) => void;
  linkedTimetableSessionId?: string;
  linkedTimetableLabel?: string;
  onUnlinkTimetableSession: () => void;
  preferences: FocusTimerPreferences | null;
  onUpdatePomodoroMinutes?: (focusMinutes: number, shortBreakMinutes: number) => void;
}

const POMODORO_PRESETS = [
  { focus: 25, short: 5 },
  { focus: 45, short: 10 },
  { focus: 50, short: 10 },
] as const;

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
  linkedTimetableSessionId,
  linkedTimetableLabel,
  onUnlinkTimetableSession,
  preferences,
  onUpdatePomodoroMinutes,
}: FocusSetupPanelProps) {
  const { t } = useTranslation();

  const currentSubjectItem =
    subjectsWithMetrics.find((item) => item.subject.id === selectedSubjectId) ??
    subjectsWithMetrics[0] ??
    null;

  const subjectTopics = currentSubjectItem?.topics ?? [];
  const colorMeta =
    SUBJECT_COLORS.find(
      (c) => c.key === (currentSubjectItem?.subject.colorKey ?? 'sky'),
    ) ?? SUBJECT_COLORS[0];

  return (
    <div
      data-testid="focus-setup-panel"
      className="flex w-full flex-col gap-3.5 rounded-2xl border-2 border-slate-200/90 bg-white/90 p-4 shadow-sm backdrop-blur-xs sm:p-5 dark:border-slate-700/80 dark:bg-[#111A2D]/90"
    >
      {/* Linked Timetable Session Pill (only when launched from Timetable) */}
      {linkedTimetableSessionId ? (
        <div
          data-testid="focus-linked-timetable-badge"
          className="flex items-center justify-between gap-2 rounded-xl border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs"
        >
          <Badge variant="primary" className="truncate">
            <Calendar className="mr-1 size-3 shrink-0" />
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

      {/* 1. Compact 3-Mode Segmented Control */}
      <div
        role="radiogroup"
        aria-label={t('focus.settings.defaultModeLabel')}
        className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-[#0B1222]"
      >
        {(
          [
            {
              key: 'pomodoro',
              icon: Repeat,
              title: t('focus.mode.pomodoro'),
            },
            {
              key: 'countdown',
              icon: Clock,
              title: t('focus.mode.countdown'),
            },
            {
              key: 'stopwatch',
              icon: Timer,
              title: t('focus.mode.stopwatch'),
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
                'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold transition-all sm:text-sm',
                active
                  ? 'bg-gradient-to-r from-sky-500 to-violet-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{item.title}</span>
            </button>
          );
        })}
      </div>

      {/* 2. Mode-Specific Compact Duration Selector */}
      {mode === 'countdown' ? (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0D1527]/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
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
                      'rounded-lg border px-2.5 py-1 text-xs font-extrabold numeric-tabular transition-all',
                      active
                        ? 'border-sky-500 bg-sky-500 text-white shadow-2xs dark:border-sky-400 dark:bg-sky-500'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
                      disabled && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    {preset}m
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="focus-custom-duration-input"
                className="text-[11px] font-bold text-slate-500 dark:text-slate-400"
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
                className="h-7 w-20 text-xs numeric-tabular"
              />
            </div>
          </div>

          {customDurationError ? (
            <p
              role="alert"
              data-testid="focus-custom-duration-error"
              className="text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              {customDurationError}
            </p>
          ) : null}
        </div>
      ) : mode === 'pomodoro' && preferences ? (
        <div
          data-testid="focus-setup-pomodoro-summary"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-[#0D1527]/80"
        >
          <span className="flex items-center gap-1.5 font-bold text-slate-700 numeric-tabular dark:text-slate-200">
            <Flame className="size-3.5 shrink-0 text-sky-500 dark:text-sky-400" />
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

          {onUpdatePomodoroMinutes && (
            <div className="flex items-center gap-1">
              {POMODORO_PRESETS.map((preset) => {
                const active =
                  preferences.pomodoro.focusDurationMinutes === preset.focus;
                return (
                  <button
                    key={preset.focus}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onUpdatePomodoroMinutes(preset.focus, preset.short)
                    }
                    className={cn(
                      'rounded-md border px-2 py-0.5 text-[11px] font-bold numeric-tabular transition-colors',
                      active
                        ? 'border-sky-500/60 bg-sky-500/15 text-sky-700 dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                    )}
                  >
                    {preset.focus}/{preset.short}m
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* 3. Compact Subject & Optional Topic Selection */}
      <div
        className={cn(
          'grid grid-cols-1 gap-2.5',
          subjectTopics.length > 0 && 'sm:grid-cols-2',
        )}
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-1.5 dark:border-slate-800 dark:bg-[#0D1527]/70">
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-lg border',
              colorMeta.badgeClass,
            )}
          >
            <OnboardingIcon
              iconKey={currentSubjectItem?.subject.iconKey ?? 'book'}
              className="size-3.5"
            />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <label
              htmlFor="focus-subject-select"
              className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase"
            >
              {t('focus.setup.subjectLabel')}
            </label>
            <select
              id="focus-subject-select"
              data-testid="focus-subject-select"
              disabled={disabled}
              value={selectedSubjectId}
              onChange={(e) => onSelectSubjectId(e.target.value)}
              className="w-full truncate bg-transparent text-xs font-bold text-slate-900 focus:outline-none disabled:opacity-60 sm:text-sm dark:text-slate-100"
            >
              {subjectsWithMetrics.map((item) => (
                <option
                  key={item.subject.id}
                  value={item.subject.id}
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  {item.subject.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {subjectTopics.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-1.5 dark:border-slate-800 dark:bg-[#0D1527]/70">
            <div className="flex min-w-0 flex-1 flex-col">
              <label
                htmlFor="focus-topic-select"
                className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase"
              >
                {t('focus.setup.topicLabel')}
              </label>
              <select
                id="focus-topic-select"
                data-testid="focus-topic-select"
                disabled={disabled}
                value={selectedTopicId}
                onChange={(e) => onSelectTopicId(e.target.value)}
                className="w-full truncate bg-transparent text-xs font-bold text-slate-900 focus:outline-none disabled:opacity-60 sm:text-sm dark:text-slate-100"
              >
                <option
                  value=""
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  {t('focus.setup.noTopic')}
                </option>
                {subjectTopics.map((topic) => (
                  <option
                    key={topic.id}
                    value={topic.id}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {topic.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

