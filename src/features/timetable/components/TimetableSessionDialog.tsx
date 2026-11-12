import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronUp,
  Clock,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import {
  resolveSubjectVisualTheme,
  type TimetableSubjectOption,
} from '@/features/timetable/components/TimetableSubjectGrid';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import {
  addMinutesToTimeString,
  calculateDurationMinutes,
  detectSessionConflicts,
  suggestNextAvailableStartTime,
} from '@/services/timetable/conflictDetector';
import { getIsoDayOfWeek } from '@/services/timetable/recurrenceEngine';
import type {
  StudentOnboardingProfile,
  SubjectColorKey,
  SubjectPriority,
} from '@/types/onboarding';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceEndType,
  RecurrenceFrequency,
  TimetableSessionBlock,
  TimetableSessionType,
  TimetableSessionUpsertInput,
} from '@/types/timetable';

interface TimetableSessionDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  initialSubjectId?: string;
  editingBlock?: TimetableSessionBlock | null;
  subjects: TimetableSubjectOption[];
  existingOccurrences: ExpandedTimetableOccurrence[];
  profile: StudentOnboardingProfile;
  onClose: () => void;
  onSubmit: (input: TimetableSessionUpsertInput) => Promise<void> | void;
}

const SESSION_TYPES: TimetableSessionType[] = [
  'study',
  'revision',
  'practice',
  'mock_test',
  'college_work',
  'other',
];

const PRIORITIES: SubjectPriority[] = ['low', 'medium', 'high'];

const RECURRENCE_FREQUENCIES: RecurrenceFrequency[] = [
  'none',
  'daily',
  'weekdays',
  'weekly',
  'custom_weekdays',
  'monthly',
];

const WEEKDAYS: { index: number; key: string }[] = [
  { index: 1, key: 'timetable.weekday.mon' },
  { index: 2, key: 'timetable.weekday.tue' },
  { index: 3, key: 'timetable.weekday.wed' },
  { index: 4, key: 'timetable.weekday.thu' },
  { index: 5, key: 'timetable.weekday.fri' },
  { index: 6, key: 'timetable.weekday.sat' },
  { index: 7, key: 'timetable.weekday.sun' },
];

const DURATION_PRESETS = [
  { minutes: 30, labelKey: 'timetable.dialog.durationPreset30' },
  { minutes: 45, labelKey: 'timetable.dialog.durationPreset45' },
  { minutes: 60, labelKey: 'timetable.dialog.durationPreset60' },
  { minutes: 90, labelKey: 'timetable.dialog.durationPreset90' },
  { minutes: 120, labelKey: 'timetable.dialog.durationPreset120' },
] as const;

type DurationPresetValue = 30 | 45 | 60 | 90 | 120 | 'custom';

function matchDurationPreset(minutes: number): DurationPresetValue {
  if (
    minutes === 30 ||
    minutes === 45 ||
    minutes === 60 ||
    minutes === 90 ||
    minutes === 120
  ) {
    return minutes;
  }
  return 'custom';
}

export function TimetableSessionDialog({
  open,
  mode,
  initialDate,
  initialStartTime,
  initialEndTime,
  initialSubjectId,
  editingBlock,
  subjects,
  existingOccurrences,
  profile,
  onClose,
  onSubmit,
}: TimetableSessionDialogProps) {
  const { t } = useTranslation();

  const defaultSubject = useMemo(() => {
    if (initialSubjectId && initialSubjectId !== 'all') {
      const found = subjects.find((s) => s.id === initialSubjectId);
      if (found) return found;
    }
    return subjects[0];
  }, [initialSubjectId, subjects]);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(defaultSubject?.id ?? '');
  const [topicId, setTopicId] = useState('');
  const [sessionType, setSessionType] = useState<TimetableSessionType>('study');
  const [priority, setPriority] = useState<SubjectPriority>('medium');
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime ?? '09:00');
  const [endTime, setEndTime] = useState(initialEndTime ?? '10:00');
  const [durationPreset, setDurationPreset] = useState<DurationPresetValue>(60);
  const [hasManualEndTime, setHasManualEndTime] = useState(false);
  const [breakMinutes, setBreakMinutes] = useState<number>(
    profile.preferences?.breakDurationMinutes ?? 10,
  );
  const [colorKey, setColorKey] = useState<SubjectColorKey>(
    defaultSubject?.colorKey ?? 'sky',
  );
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('none');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1]);
  const [endType, setEndType] = useState<RecurrenceEndType>('never');
  const [untilDate, setUntilDate] = useState('');
  const [maxOccurrences, setMaxOccurrences] = useState<number>(10);
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMoreOptionsOpen, setIsMoreOptionsOpen] = useState(false);

  // Sync form state when dialog opens or editingBlock changes
  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);

    if (mode === 'edit' && editingBlock) {
      setTitle(editingBlock.title ?? editingBlock.subjectName);
      setSubjectId(editingBlock.subjectId);
      setTopicId(editingBlock.topicId ?? '');
      setSessionType(editingBlock.sessionType ?? 'study');
      setPriority(editingBlock.priority ?? 'medium');
      setDate(editingBlock.date);
      setStartTime(editingBlock.startTime);
      setEndTime(editingBlock.endTime);
      const calcMin = calculateDurationMinutes(
        editingBlock.startTime,
        editingBlock.endTime,
      );
      setDurationPreset(matchDurationPreset(calcMin));
      setHasManualEndTime(matchDurationPreset(calcMin) === 'custom');
      setBreakMinutes(editingBlock.breakMinutes ?? 0);
      setColorKey(editingBlock.colorKey);
      const rec = editingBlock.recurrence;
      setFrequency(rec?.frequency ?? 'none');
      const isoWeekday = getIsoDayOfWeek(editingBlock.date);
      setDaysOfWeek(
        rec?.daysOfWeek && rec.daysOfWeek.length > 0
          ? rec.daysOfWeek
          : [isoWeekday],
      );
      setEndType(rec?.endType ?? 'never');
      setUntilDate(rec?.untilDate ?? '');
      setMaxOccurrences(rec?.maxOccurrences ?? 10);
      setNotes(editingBlock.notes ?? '');
      setTagsInput((editingBlock.tags ?? []).join(', '));
      setIsMoreOptionsOpen(
        Boolean(
          (rec && rec.frequency !== 'none') ||
            editingBlock.notes ||
            (editingBlock.tags && editingBlock.tags.length > 0) ||
            (editingBlock.sessionType && editingBlock.sessionType !== 'study'),
        ),
      );
    } else {
      const firstSub =
        (initialSubjectId && initialSubjectId !== 'all'
          ? subjects.find((s) => s.id === initialSubjectId)
          : undefined) ?? subjects[0];

      const resolvedStart =
        initialStartTime ??
        suggestNextAvailableStartTime(
          initialDate,
          existingOccurrences,
          profile,
          60,
        );
      const resolvedEnd =
        initialEndTime ?? addMinutesToTimeString(resolvedStart, 60);
      const calcMin = calculateDurationMinutes(resolvedStart, resolvedEnd);

      setTitle('');
      setSubjectId(firstSub?.id ?? '');
      setTopicId('');
      setSessionType('study');
      setPriority(firstSub?.priority ?? 'medium');
      setDate(initialDate);
      setStartTime(resolvedStart);
      setEndTime(resolvedEnd);
      setDurationPreset(matchDurationPreset(calcMin > 0 ? calcMin : 60));
      setHasManualEndTime(false);
      setBreakMinutes(profile.preferences?.breakDurationMinutes ?? 10);
      setColorKey(resolveSubjectVisualTheme(firstSub).colorKey ?? 'sky');
      setFrequency('none');
      const isoWeekday = getIsoDayOfWeek(initialDate);
      setDaysOfWeek([isoWeekday]);
      setEndType('never');
      setUntilDate('');
      setMaxOccurrences(10);
      setNotes('');
      setTagsInput('');
      setIsMoreOptionsOpen(false);
    }
  }, [
    open,
    mode,
    editingBlock,
    initialDate,
    initialStartTime,
    initialEndTime,
    initialSubjectId,
    subjects,
    existingOccurrences,
    profile,
  ]);

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId),
    [subjects, subjectId],
  );

  const availableTopics = useMemo(
    () => selectedSubject?.topics ?? [],
    [selectedSubject],
  );

  const selectedTopic = useMemo(
    () => availableTopics.find((tp) => tp.id === topicId),
    [availableTopics, topicId],
  );

  // Automatic sensible title generated from selected subject & topic
  const autoGeneratedTitle = useMemo(() => {
    const subjName = selectedSubject?.name ?? t('nav.subjects');
    if (selectedTopic?.name) {
      return t('timetable.dialog.defaultTitleWithTopic', {
        subject: subjName,
        topic: selectedTopic.name,
      });
    }
    return t('timetable.dialog.defaultTitleTemplate', {
      subject: subjName,
    });
  }, [selectedSubject, selectedTopic, t]);

  const handleSubjectChange = (newSubjectId: string) => {
    setSubjectId(newSubjectId);
    setTopicId('');
    const sub = subjects.find((s) => s.id === newSubjectId);
    if (sub) {
      const vis = resolveSubjectVisualTheme(sub);
      setColorKey(vis.colorKey);
      if (mode === 'create') {
        setPriority(sub.priority);
      }
    }
  };

  const handleStartTimeChange = (newStartTime: string) => {
    setStartTime(newStartTime);
    if (!hasManualEndTime && durationPreset !== 'custom') {
      setEndTime(addMinutesToTimeString(newStartTime, durationPreset));
    } else if (calculateDurationMinutes(newStartTime, endTime) < 15) {
      const fallbackDur = durationPreset === 'custom' ? 60 : durationPreset;
      setEndTime(addMinutesToTimeString(newStartTime, fallbackDur));
    }
  };

  const handleSelectDurationPreset = (preset: DurationPresetValue) => {
    setDurationPreset(preset);
    if (preset === 'custom') {
      setHasManualEndTime(true);
      setIsMoreOptionsOpen(true);
    } else {
      setHasManualEndTime(false);
      setEndTime(addMinutesToTimeString(startTime, preset));
    }
  };

  const handleEndTimeChange = (newEndTime: string) => {
    setEndTime(newEndTime);
    setHasManualEndTime(true);
    const mins = calculateDurationMinutes(startTime, newEndTime);
    setDurationPreset(matchDurationPreset(mins));
  };

  const durationMinutes = useMemo(
    () => calculateDurationMinutes(startTime, endTime),
    [startTime, endTime],
  );

  // Live conflict check
  const conflicts = useMemo(() => {
    if (!date || durationMinutes < 15) return [];
    const dayOccurrences = existingOccurrences.filter((o) => o.date === date);
    return detectSessionConflicts(
      {
        id: editingBlock?.id,
        masterBlockId: editingBlock?.id,
        date,
        startTime,
        endTime,
        title: title.trim() || autoGeneratedTitle,
      },
      dayOccurrences,
      profile,
    );
  }, [
    date,
    startTime,
    endTime,
    durationMinutes,
    existingOccurrences,
    editingBlock,
    title,
    autoGeneratedTitle,
    profile,
  ]);

  if (!open) return null;

  const toggleWeekday = (day: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!subjectId) {
      setErrorMessage(t('timetable.validation.subjectRequired'));
      return;
    }
    if (!date) {
      setErrorMessage(t('timetable.validation.dateRequired'));
      return;
    }
    if (durationMinutes < 15) {
      setErrorMessage(t('timetable.validation.invalidTimeRange'));
      return;
    }
    if (frequency === 'custom_weekdays' && daysOfWeek.length === 0) {
      setErrorMessage(t('timetable.validation.SelectAtLeastOneWeekday'));
      return;
    }

    const resolvedTitle = title.trim() || autoGeneratedTitle;
    const visual = resolveSubjectVisualTheme(selectedSubject, colorKey);

    const tags = tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    setIsSubmitting(true);
    try {
      await onSubmit({
        id: editingBlock?.id,
        subjectId,
        subjectName: selectedSubject?.name ?? resolvedTitle,
        iconKey: visual.iconKey,
        topicId: topicId || undefined,
        topicTitle: selectedTopic?.name,
        title: resolvedTitle,
        sessionType,
        priority,
        date,
        startTime,
        endTime,
        breakMinutes: Math.max(0, Number(breakMinutes) || 0),
        colorKey,
        recurrence: {
          frequency,
          interval: 1,
          daysOfWeek:
            frequency === 'custom_weekdays'
              ? daysOfWeek
              : frequency === 'weekdays'
                ? [1, 2, 3, 4, 5]
                : undefined,
          endType: frequency === 'none' ? 'never' : endType,
          untilDate:
            frequency !== 'none' && endType === 'until_date' && untilDate
              ? untilDate
              : undefined,
          maxOccurrences:
            frequency !== 'none' && endType === 'after_occurrences'
              ? Math.max(1, Number(maxOccurrences) || 1)
              : undefined,
        },
        notes: notes.trim() || undefined,
        tags,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="timetable-session-dialog-title"
      data-testid="timetable-session-dialog"
    >
      <div
        data-testid="timetable-session-dialog-surface"
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-border-strong bg-surface bg-white/98 text-foreground shadow-raised ring-1 ring-black/5 sm:rounded-2xl dark:border-slate-700/80 dark:bg-[#111A2D] dark:ring-white/10"
      >
        {/* Header — softly tinted surface with strong contrast */}
        <div className="flex items-start justify-between gap-3 border-b border-border bg-gradient-to-r from-indigo-50/95 via-sky-50/70 to-white px-5 py-4 dark:from-[#162240] dark:via-[#121C34] dark:to-[#111A2D]">
          <div>
            <h2
              id="timetable-session-dialog-title"
              className="text-lg font-bold tracking-tight text-foreground"
            >
              {mode === 'create'
                ? t('timetable.dialog.createTitle')
                : t('timetable.dialog.editTitle')}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-foreground-soft">
              {t('timetable.dialog.subtitle')}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t('ui.close')}
            className="size-8 shrink-0 rounded-full text-foreground-soft hover:bg-surface-muted hover:text-foreground"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto bg-surface px-5 py-4 dark:bg-[#111A2D]"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
              data-testid="timetable-dialog-error"
            >
              {errorMessage}
            </div>
          )}

          {/* 1. Subject Selector (Colourful Interactive Cards + Synced Select) */}
          <div className="space-y-2">
            <Label
              htmlFor="session-subject"
              className="text-xs font-semibold text-foreground"
            >
              {t('timetable.dialog.subjectLabel')}
            </Label>

            {/* Colourful Subject Picker Grid */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {subjects.map((sub) => {
                const visual = resolveSubjectVisualTheme(sub);
                const active = subjectId === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleSubjectChange(sub.id)}
                    data-testid={`session-subject-card-${sub.id}`}
                    aria-pressed={active}
                    className={cn(
                      'flex items-center gap-2 rounded-xl border p-2 text-left transition-all motion-reduce:transition-none',
                      visual.cardClass,
                      active && visual.activeCardClass,
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex size-7 shrink-0 items-center justify-center rounded-lg',
                        visual.iconBadgeClass,
                      )}
                    >
                      <OnboardingIcon
                        iconKey={visual.iconKey}
                        className="size-3.5"
                      />
                    </span>
                    <span className="truncate text-xs font-semibold">
                      {sub.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Accessible select kept in sync for keyboard & automated tests */}
            <select
              id="session-subject"
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              data-testid="session-subject-select"
              className="sr-only"
              aria-label={t('timetable.dialog.subjectLabel')}
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Topic (Optional) */}
          <div className="space-y-1.5">
            <Label
              htmlFor="session-topic"
              className="text-xs font-semibold text-foreground"
            >
              {t('timetable.dialog.topicLabel')}
            </Label>
            <select
              id="session-topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              disabled={availableTopics.length === 0}
              data-testid="session-topic-select"
              className="h-10 w-full rounded-xl border border-border-strong bg-surface-elevated px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 dark:bg-[#0B1222]"
            >
              <option value="">{t('timetable.dialog.noTopic')}</option>
              {availableTopics.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3 & 4. Date and Start Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="session-date"
                className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
              >
                <CalendarIcon className="size-3.5 text-primary" />
                {t('timetable.dialog.dateLabel')}
              </Label>
              <Input
                id="session-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                data-testid="session-date-input"
                className="rounded-xl border-border-strong bg-surface-elevated font-medium text-foreground dark:bg-[#0B1222]"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="session-start"
                className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
              >
                <Clock className="size-3.5 text-primary" />
                {t('timetable.dialog.startTimeLabel')}
              </Label>
              <Input
                id="session-start"
                type="time"
                step={900}
                value={startTime}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                data-testid="session-start-input"
                className="rounded-xl border-border-strong bg-surface-elevated font-medium text-foreground dark:bg-[#0B1222]"
              />
            </div>
          </div>

          {/* 5. Study Duration Selector Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground">
                {t('timetable.dialog.durationLabel')}
              </Label>
              <span
                className="font-mono text-xs font-semibold text-primary"
                data-testid="session-duration-preview"
              >
                {durationMinutes > 0
                  ? `${durationMinutes}m (${startTime} – ${endTime})`
                  : '—'}
              </span>
            </div>

            <div
              className="grid grid-cols-3 gap-2 sm:grid-cols-6"
              role="group"
              aria-label={t('timetable.dialog.durationLabel')}
            >
              {DURATION_PRESETS.map((preset) => {
                const active = durationPreset === preset.minutes;
                return (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => handleSelectDurationPreset(preset.minutes)}
                    data-testid={`duration-preset-${preset.minutes}`}
                    aria-pressed={active}
                    className={cn(
                      'rounded-xl border py-2 text-xs font-bold transition-all motion-reduce:transition-none',
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                        : 'border-border-strong bg-surface-muted text-foreground hover:border-primary/40 dark:bg-[#0B1222]',
                    )}
                  >
                    {t(preset.labelKey)}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleSelectDurationPreset('custom')}
                data-testid="duration-preset-custom"
                aria-pressed={durationPreset === 'custom'}
                className={cn(
                  'rounded-xl border py-2 text-xs font-bold transition-all motion-reduce:transition-none',
                  durationPreset === 'custom'
                    ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                    : 'border-border-strong bg-surface-muted text-foreground hover:border-primary/40 dark:bg-[#0B1222]',
                )}
              >
                {t('timetable.dialog.durationCustom')}
              </button>
            </div>
          </div>

          {/* Real-time Conflict Warning Banner */}
          {conflicts.length > 0 && (
            <div
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300"
              data-testid="session-conflict-warning"
            >
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{t('timetable.conflict.warningTitle')}</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {conflicts.map((conflict) => {
                  const [rangeStart = '', rangeEnd = ''] = (
                    conflict.timeRangeLabel ?? ''
                  ).split(' – ');
                  if (conflict.kind === 'session_overlap') {
                    return (
                      <li key={conflict.id}>
                        {t('timetable.conflict.sessionOverlap', {
                          title: conflict.conflictingTitle ?? '',
                          start: rangeStart,
                          end: rangeEnd,
                        })}
                      </li>
                    );
                  }
                  if (conflict.kind === 'fixed_commitment') {
                    return (
                      <li key={conflict.id}>
                        {t('timetable.conflict.commitmentOverlap', {
                          title: conflict.conflictingTitle ?? '',
                          start: rangeStart,
                          end: rangeEnd,
                        })}
                      </li>
                    );
                  }
                  if (
                    conflict.kind === 'outside_preferred_period' ||
                    conflict.kind === 'outside_wake_sleep' ||
                    conflict.kind === 'unavailable_day'
                  ) {
                    return (
                      <li key={conflict.id}>
                        {t('timetable.conflict.outsidePreferredWindow', {
                          periods:
                            conflict.timeRangeLabel ||
                            (profile.availability?.preferredPeriods ?? []).join(
                              ', ',
                            ),
                        })}
                      </li>
                    );
                  }
                  return (
                    <li key={conflict.id}>
                      {t('timetable.conflict.exceedsDailyAvailable', {
                        planned: String(
                          (profile.goals?.dailyStudyMinutes || 240) +
                            (conflict.excessMinutes ?? 0),
                        ),
                        available: String(
                          profile.goals?.dailyStudyMinutes || 240,
                        ),
                      })}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Expandable "More Options" Section */}
          <div className="rounded-2xl border border-border/75 bg-muted/20 p-3 dark:bg-[#0B1222]/60">
            <button
              type="button"
              onClick={() => setIsMoreOptionsOpen((prev) => !prev)}
              aria-expanded={isMoreOptionsOpen}
              data-testid="session-more-options-toggle"
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <SlidersHorizontal className="size-3.5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-foreground">
                    {isMoreOptionsOpen
                      ? t('timetable.dialog.hideOptions')
                      : t('timetable.dialog.moreOptions')}
                  </p>
                  <p className="text-[11px] text-foreground-muted">
                    {t('timetable.dialog.moreOptionsHint')}
                  </p>
                </div>
              </div>
              {isMoreOptionsOpen ? (
                <ChevronUp className="size-4 text-foreground-muted" />
              ) : (
                <ChevronDown className="size-4 text-foreground-muted" />
              )}
            </button>

            <div
              data-testid="session-more-options-content"
              className={cn(
                'space-y-3.5 transition-all duration-200 motion-reduce:transition-none',
                isMoreOptionsOpen
                  ? 'mt-3.5 max-h-[1200px] opacity-100'
                  : 'max-h-0 overflow-hidden opacity-0',
              )}
            >
              {/* Custom Session Title */}
              <div className="space-y-1.5">
                <Label htmlFor="session-title" className="text-xs font-semibold">
                  {t('timetable.dialog.titleLabel')}
                </Label>
                <Input
                  id="session-title"
                  value={title}
                  onFocus={() => setIsMoreOptionsOpen(true)}
                  onChange={(e) => {
                    setIsMoreOptionsOpen(true);
                    setTitle(e.target.value);
                  }}
                  placeholder={autoGeneratedTitle}
                  data-testid="session-title-input"
                  className="rounded-xl dark:bg-[#111A2D]"
                />
              </div>

              {/* Custom End Time & Break Duration */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="session-end" className="text-xs font-semibold">
                    {t('timetable.dialog.endTimeLabel')}
                  </Label>
                  <Input
                    id="session-end"
                    type="time"
                    step={900}
                    value={endTime}
                    onFocus={() => setIsMoreOptionsOpen(true)}
                    onChange={(e) => handleEndTimeChange(e.target.value)}
                    data-testid="session-end-input"
                    className="rounded-xl dark:bg-[#111A2D]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="session-break"
                    className="text-xs font-semibold"
                  >
                    {t('timetable.dialog.breakDurationLabel')}
                  </Label>
                  <Input
                    id="session-break"
                    type="number"
                    min={0}
                    max={60}
                    step={5}
                    value={breakMinutes}
                    onChange={(e) => setBreakMinutes(Number(e.target.value))}
                    data-testid="session-break-input"
                    className="rounded-xl dark:bg-[#111A2D]"
                  />
                </div>
              </div>

              {/* Session Type & Priority */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="session-type"
                    className="text-xs font-semibold"
                  >
                    {t('timetable.dialog.sessionTypeLabel')}
                  </Label>
                  <select
                    id="session-type"
                    value={sessionType}
                    onChange={(e) =>
                      setSessionType(e.target.value as TimetableSessionType)
                    }
                    data-testid="session-type-select"
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-[#111A2D]"
                  >
                    {SESSION_TYPES.map((st) => (
                      <option key={st} value={st}>
                        {t(`timetable.sessionType.${st}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="session-priority"
                    className="text-xs font-semibold"
                  >
                    {t('timetable.dialog.priorityLabel')}
                  </Label>
                  <select
                    id="session-priority"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as SubjectPriority)
                    }
                    data-testid="session-priority-select"
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-[#111A2D]"
                  >
                    {PRIORITIES.map((pr) => (
                      <option key={pr} value={pr}>
                        {t(`timetable.priority.${pr}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Repeat Schedule */}
              <div className="space-y-2.5 rounded-xl border border-border/60 bg-background/60 p-3 dark:bg-[#111A2D]/80">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="session-recurrence"
                    className="flex items-center gap-1.5 text-xs font-semibold"
                  >
                    <Repeat className="size-3.5 text-primary" />
                    {t('timetable.dialog.recurrenceLabel')}
                  </Label>
                  <select
                    id="session-recurrence"
                    value={frequency}
                    onChange={(e) => {
                      setIsMoreOptionsOpen(true);
                      setFrequency(e.target.value as RecurrenceFrequency);
                    }}
                    data-testid="session-recurrence-select"
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-[#0B1222]"
                  >
                    {RECURRENCE_FREQUENCIES.map((freq) => (
                      <option key={freq} value={freq}>
                        {t(`timetable.recurrence.${freq}`)}
                      </option>
                    ))}
                  </select>
                </div>

                {frequency === 'custom_weekdays' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      {t('timetable.dialog.recurrenceDaysLabel')}
                    </Label>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day) => {
                        const active = daysOfWeek.includes(day.index);
                        return (
                          <button
                            key={day.index}
                            type="button"
                            onClick={() => toggleWeekday(day.index)}
                            data-testid={`recurrence-weekday-${day.index}`}
                            className={cn(
                              'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                              active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-foreground-soft hover:bg-muted',
                            )}
                          >
                            {t(day.key as Parameters<typeof t>[0])}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {frequency !== 'none' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor="session-recurrence-end"
                        className="text-xs"
                      >
                        {t('timetable.dialog.recurrenceEndLabel')}
                      </Label>
                      <select
                        id="session-recurrence-end"
                        value={endType}
                        onChange={(e) =>
                          setEndType(e.target.value as RecurrenceEndType)
                        }
                        data-testid="session-recurrence-end-select"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
                      >
                        <option value="never">
                          {t('timetable.recurrence.endNever')}
                        </option>
                        <option value="until_date">
                          {t('timetable.recurrence.endOnDate')}
                        </option>
                        <option value="after_occurrences">
                          {t('timetable.recurrence.endAfterCount')}
                        </option>
                      </select>
                    </div>

                    {endType === 'until_date' && (
                      <div className="space-y-1">
                        <Label
                          htmlFor="session-until-date"
                          className="text-xs"
                        >
                          {t('timetable.dialog.recurrenceUntilDate')}
                        </Label>
                        <Input
                          id="session-until-date"
                          type="date"
                          min={date}
                          value={untilDate}
                          onChange={(e) => setUntilDate(e.target.value)}
                          className="h-9"
                        />
                      </div>
                    )}

                    {endType === 'after_occurrences' && (
                      <div className="space-y-1">
                        <Label
                          htmlFor="session-max-occurrences"
                          className="text-xs"
                        >
                          {t('timetable.dialog.recurrenceCount')}
                        </Label>
                        <Input
                          id="session-max-occurrences"
                          type="number"
                          min={1}
                          max={365}
                          value={maxOccurrences}
                          onChange={(e) =>
                            setMaxOccurrences(Number(e.target.value))
                          }
                          className="h-9"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Study Notes & Tags */}
              <div className="space-y-1.5">
                <Label htmlFor="session-notes" className="text-xs font-semibold">
                  {t('timetable.dialog.notesLabel')}
                </Label>
                <textarea
                  id="session-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('timetable.dialog.notesPlaceholder')}
                  data-testid="session-notes-input"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-[#111A2D]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="session-tags" className="text-xs font-semibold">
                  {t('timetable.dialog.tagsLabel')}
                </Label>
                <Input
                  id="session-tags"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder={t('timetable.dialog.tagsPlaceholder')}
                  data-testid="session-tags-input"
                  className="rounded-xl dark:bg-[#111A2D]"
                />
              </div>

              {/* Color Accent Swatches */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  {t('timetable.dialog.colorLabel')}
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  {SUBJECT_COLORS.map((swatch) => {
                    const active = colorKey === swatch.key;
                    return (
                      <button
                        key={swatch.key}
                        type="button"
                        onClick={() => setColorKey(swatch.key)}
                        data-testid={`session-color-${swatch.key}`}
                        className={cn(
                          'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all',
                          swatch.badgeClass,
                          active
                            ? 'ring-2 ring-primary ring-offset-1'
                            : 'opacity-70 hover:opacity-100',
                        )}
                      >
                        <span
                          className={cn('size-2 rounded-full', swatch.swatchClass)}
                        />
                        <span className="capitalize">{swatch.key}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Footer Primary CTA */}
          <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('timetable.dialog.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              data-testid="session-save-button"
              className="gap-1.5 rounded-xl px-5 font-semibold shadow-sm"
            >
              <Sparkles className="size-4" />
              {mode === 'create'
                ? t('timetable.dialog.saveCreate')
                : t('timetable.dialog.saveChanges')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
