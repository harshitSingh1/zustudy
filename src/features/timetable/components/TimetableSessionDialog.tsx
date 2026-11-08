import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Clock,
  Info,
  Repeat,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/notify';
import { Textarea } from '@/components/ui/textarea';
import {
  SUBJECT_COLORS,
  WEEKDAYS,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { formatDuration } from '@/lib/date/format';
import { cn } from '@/lib/utils/cn';
import { detectSessionConflicts } from '@/services/timetable/conflictDetector';
import {
  calculateDurationMinutes,
  expandBlocksForDateRange,
  getIsoDayOfWeek,
  minutesToTime,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import type {
  ExpandedTimetableOccurrence,
  RecurrenceEndType,
  RecurrenceFrequency,
  RecurrenceModificationScope,
  RecurrenceRule,
  ScheduleConflictItem,
  StudentOnboardingProfile,
  SubjectColorKey,
  SubjectPriority,
  SubjectWithMetrics,
  TimetableSessionBlock,
  TimetableSessionType,
  TimetableSessionUpsertInput,
} from '@/types/domain';

const GENERAL_SUBJECT_ID = 'subj-general';

interface TimetableSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string; // YYYY-MM-DD
  defaultStartTime?: string; // HH:mm
  defaultSubjectId?: string;
  editingOccurrence: ExpandedTimetableOccurrence | null;
  subjectsWithMetrics: SubjectWithMetrics[];
  masterBlocks: TimetableSessionBlock[];
  profile: StudentOnboardingProfile;
  onCreateSession: (input: TimetableSessionUpsertInput) => Promise<unknown>;
  onUpdateOccurrence: (
    target: ExpandedTimetableOccurrence,
    changes: Partial<TimetableSessionBlock>,
    scope: RecurrenceModificationScope,
  ) => Promise<void>;
}

export function TimetableSessionDialog({
  open,
  onOpenChange,
  defaultDate,
  defaultStartTime = '09:00',
  defaultSubjectId,
  editingOccurrence,
  subjectsWithMetrics,
  masterBlocks,
  profile,
  onCreateSession,
  onUpdateOccurrence,
}: TimetableSessionDialogProps) {
  const { t } = useTranslation();

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [sessionType, setSessionType] = useState<TimetableSessionType>('study');
  const [priority, setPriority] = useState<SubjectPriority>('medium');
  const [colorKey, setColorKey] = useState<SubjectColorKey>('sky');
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState(defaultStartTime);
  const [endTime, setEndTime] = useState('10:00');
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');

  // Recurrence state
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('none');
  const [interval, setInterval] = useState(1);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 3, 5]);
  const [endType, setEndType] = useState<RecurrenceEndType>('never');
  const [untilDate, setUntilDate] = useState('');
  const [maxOccurrences, setMaxOccurrences] = useState(10);

  // Scope when editing a recurring session
  const [editScope, setEditScope] = useState<RecurrenceModificationScope>('single');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultSessionDuration =
    profile.preferences?.sessionDurationMinutes > 0
      ? profile.preferences.sessionDurationMinutes
      : 60;

  useEffect(() => {
    if (!open) return;
    setValidationError(null);

    if (editingOccurrence) {
      setTitle(editingOccurrence.title || editingOccurrence.subjectName);
      setSubjectId(editingOccurrence.subjectId);
      setTopicId(editingOccurrence.topicId ?? '');
      setSessionType(editingOccurrence.sessionType ?? 'study');
      setPriority(editingOccurrence.priority ?? 'medium');
      setColorKey(editingOccurrence.colorKey);
      setDate(editingOccurrence.date);
      setStartTime(editingOccurrence.startTime);
      setEndTime(editingOccurrence.endTime);
      setBreakMinutes(
        editingOccurrence.breakMinutes ??
          profile.preferences?.breakDurationMinutes ??
          10,
      );
      setNotes(editingOccurrence.notes ?? editingOccurrence.description ?? '');
      setTagsText((editingOccurrence.tags ?? []).join(', '));

      const rule = editingOccurrence.recurrence;
      if (rule && rule.frequency !== 'none') {
        setFrequency(rule.frequency);
        setInterval(rule.interval || 1);
        setDaysOfWeek(
          rule.daysOfWeek && rule.daysOfWeek.length > 0
            ? rule.daysOfWeek
            : [getIsoDayOfWeek(editingOccurrence.date)],
        );
        setEndType(
          rule.endType ??
            (rule.untilDate
              ? 'until_date'
              : rule.maxOccurrences
                ? 'after_occurrences'
                : 'never'),
        );
        setUntilDate(rule.untilDate ?? '');
        setMaxOccurrences(rule.maxOccurrences ?? 10);
      } else {
        setFrequency('none');
        setInterval(1);
        setDaysOfWeek([getIsoDayOfWeek(editingOccurrence.date)]);
        setEndType('never');
        setUntilDate('');
        setMaxOccurrences(10);
      }

      setEditScope('single');
    } else {
      const initialSub =
        subjectsWithMetrics.find((s) => s.subject.id === defaultSubjectId) ??
        subjectsWithMetrics[0];

      const computedEnd = minutesToTime(
        Math.min(
          23 * 60 + 45,
          timeToMinutes(defaultStartTime) + defaultSessionDuration,
        ),
      );

      setTitle(initialSub ? `${initialSub.subject.name} Study Session` : '');
      setSubjectId(initialSub ? initialSub.subject.id : '');
      setTopicId('');
      setSessionType('study');
      setPriority(initialSub ? initialSub.subject.priority : 'medium');
      setColorKey(initialSub ? initialSub.subject.colorKey : 'sky');
      setDate(defaultDate);
      setStartTime(defaultStartTime);
      setEndTime(computedEnd);
      setBreakMinutes(profile.preferences?.breakDurationMinutes ?? 10);
      setNotes('');
      setTagsText('');
      setFrequency('none');
      setInterval(1);
      setDaysOfWeek([getIsoDayOfWeek(defaultDate)]);
      setEndType('never');
      setUntilDate('');
      setMaxOccurrences(10);
      setEditScope('single');
    }
  }, [
    open,
    editingOccurrence,
    defaultDate,
    defaultStartTime,
    defaultSubjectId,
    subjectsWithMetrics,
    defaultSessionDuration,
    profile.preferences?.breakDurationMinutes,
  ]);

  const selectedSubjectItem = useMemo(
    () => subjectsWithMetrics.find((s) => s.subject.id === subjectId) ?? null,
    [subjectsWithMetrics, subjectId],
  );

  const availableTopics = useMemo(
    () => selectedSubjectItem?.topics ?? [],
    [selectedSubjectItem],
  );

  function handleSubjectChange(nextSubjectId: string) {
    setSubjectId(nextSubjectId);
    setTopicId('');
    const matched = subjectsWithMetrics.find((s) => s.subject.id === nextSubjectId);
    if (matched) {
      setColorKey(matched.subject.colorKey);
      setPriority(matched.subject.priority);
      if (!editingOccurrence) {
        setTitle(`${matched.subject.name} Study Session`);
      }
    } else if (nextSubjectId === GENERAL_SUBJECT_ID && !editingOccurrence) {
      setTitle(t('timetable.type.college_work'));
    }
  }

  function handleTopicChange(nextTopicId: string) {
    setTopicId(nextTopicId);
    const matchedTopic = availableTopics.find((tp) => tp.id === nextTopicId);
    if (matchedTopic && selectedSubjectItem && !editingOccurrence) {
      setTitle(`${selectedSubjectItem.subject.name} — ${matchedTopic.name}`);
    }
  }

  function toggleWeekday(dayNumber: number) {
    setDaysOfWeek((prev) =>
      prev.includes(dayNumber)
        ? prev.filter((d) => d !== dayNumber)
        : [...prev, dayNumber].sort((a, b) => a - b),
    );
  }

  const durationMinutes = calculateDurationMinutes(startTime, endTime);

  // Live conflict check for the chosen date & time window
  const activeConflicts = useMemo<ScheduleConflictItem[]>(() => {
    if (!date || durationMinutes < 5) {
      return [];
    }
    const dayOccurrences = expandBlocksForDateRange(masterBlocks, date, date);
    return detectSessionConflicts(
      {
        id: editingOccurrence?.id,
        masterBlockId: editingOccurrence?.masterBlockId,
        date,
        startTime,
        endTime,
        title,
      },
      dayOccurrences,
      profile,
    );
  }, [date, durationMinutes, masterBlocks, editingOccurrence, startTime, endTime, title, profile]);

  const hasHardConflicts = activeConflicts.some((c) => c.severity === 'hard');

  function formatConflictMessage(item: ScheduleConflictItem): string {
    switch (item.kind) {
      case 'session_overlap':
        return t('timetable.conflict.sessionOverlap')
          .replace('{title}', item.conflictingTitle ?? 'Session')
          .replace('{time}', item.timeRangeLabel ?? '')
          .replace('{min}', String(item.overlapMinutes ?? 0));
      case 'fixed_commitment':
        return t('timetable.conflict.fixedCommitment')
          .replace('{title}', item.conflictingTitle ?? 'Commitment')
          .replace('{time}', item.timeRangeLabel ?? '')
          .replace('{min}', String(item.overlapMinutes ?? 0));
      case 'unavailable_day':
        return t('timetable.conflict.unavailableDay');
      case 'outside_wake_sleep':
        return t('timetable.conflict.outsideWakeSleep').replace(
          '{time}',
          item.timeRangeLabel ?? '',
        );
      case 'outside_preferred_period':
        return t('timetable.conflict.outsidePreferredPeriod');
      case 'exceeds_daily_target':
      default:
        return t('timetable.conflict.exceedsDailyTarget').replace(
          '{min}',
          String(item.excessMinutes ?? 0),
        );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError(t('timetable.validation.titleRequired'));
      return;
    }

    if (!subjectId) {
      setValidationError(t('timetable.validation.subjectRequired'));
      return;
    }

    if (!date) {
      setValidationError(t('timetable.validation.dateRequired'));
      return;
    }

    if (durationMinutes < 5) {
      setValidationError(t('timetable.validation.timeInvalid'));
      return;
    }

    if (frequency === 'custom_weekdays' && daysOfWeek.length === 0) {
      setValidationError(t('timetable.validation.weekdaysRequired'));
      return;
    }

    if (
      frequency !== 'none' &&
      endType === 'until_date' &&
      untilDate &&
      untilDate < date
    ) {
      setValidationError(t('timetable.validation.untilDateInvalid'));
      return;
    }

    const recurrenceRule: RecurrenceRule | undefined =
      frequency === 'none'
        ? undefined
        : {
            frequency,
            interval: Math.max(1, interval || 1),
            daysOfWeek:
              frequency === 'custom_weekdays'
                ? daysOfWeek
                : frequency === 'weekdays'
                  ? [1, 2, 3, 4, 5]
                  : frequency === 'weekly'
                    ? [getIsoDayOfWeek(date)]
                    : undefined,
            endType,
            untilDate: endType === 'until_date' && untilDate ? untilDate : undefined,
            maxOccurrences:
              endType === 'after_occurrences'
                ? Math.max(1, maxOccurrences || 10)
                : undefined,
          };

    const parsedTags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const selectedTopic = availableTopics.find((tp) => tp.id === topicId);
    const resolvedSubjectName =
      selectedSubjectItem?.subject.name ??
      (subjectId === GENERAL_SUBJECT_ID
        ? t('timetable.form.generalSubjectOption')
        : editingOccurrence?.subjectName ?? 'General Study');
    const resolvedIconKey =
      selectedSubjectItem?.subject.iconKey ??
      editingOccurrence?.iconKey ??
      'book';

    setIsSubmitting(true);
    try {
      if (editingOccurrence) {
        await onUpdateOccurrence(
          editingOccurrence,
          {
            title: trimmedTitle,
            subjectId,
            subjectName: resolvedSubjectName,
            iconKey: resolvedIconKey,
            colorKey,
            topicId: topicId || undefined,
            topicTitle: selectedTopic?.name,
            notes: notes.trim() || undefined,
            description: notes.trim() || undefined,
            date,
            startTime,
            endTime,
            plannedMinutes: durationMinutes,
            breakMinutes,
            priority,
            sessionType,
            tags: parsedTags,
            recurrence: recurrenceRule,
          },
          editingOccurrence.isRecurring ? editScope : 'all',
        );
        notify.success(t('timetable.toast.updated'));
      } else {
        await onCreateSession({
          title: trimmedTitle,
          date,
          subjectId,
          subjectName: resolvedSubjectName,
          iconKey: resolvedIconKey,
          colorKey,
          topicId: topicId || undefined,
          topicTitle: selectedTopic?.name,
          notes: notes.trim() || undefined,
          description: notes.trim() || undefined,
          startTime,
          endTime,
          breakMinutes,
          priority,
          sessionType,
          tags: parsedTags,
          recurrence: recurrenceRule,
        });
        notify.success(t('timetable.toast.created'));
      }
      onOpenChange(false);
    } catch {
      notify.error(t('errors.storage'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="timetable-session-dialog"
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            {editingOccurrence
              ? t('timetable.form.editTitle')
              : t('timetable.form.addTitle')}
          </DialogTitle>
          <DialogDescription>{t('timetable.form.subtitle')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          {validationError ? (
            <div
              role="alert"
              data-testid="timetable-form-error"
              className="flex items-center gap-2 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          ) : null}

          {/* Title & Subject Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-title-input">
                {t('timetable.form.titleLabel')} *
              </Label>
              <Input
                id="session-title-input"
                data-testid="session-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('timetable.form.titlePlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-subject-select">
                {t('timetable.form.subjectLabel')} *
              </Label>
              <select
                id="session-subject-select"
                data-testid="session-subject-select"
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="">{t('timetable.form.subjectPlaceholder')}</option>
                {subjectsWithMetrics.map(({ subject }) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
                <option value={GENERAL_SUBJECT_ID}>
                  {t('timetable.form.generalSubjectOption')}
                </option>
              </select>
            </div>
          </div>

          {/* Topic, Session Type & Priority Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-topic-select">
                {t('timetable.form.topicLabel')}
              </Label>
              <select
                id="session-topic-select"
                data-testid="session-topic-select"
                value={topicId}
                onChange={(e) => handleTopicChange(e.target.value)}
                disabled={availableTopics.length === 0}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="">{t('timetable.form.topicNone')}</option>
                {availableTopics.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-type-select">
                {t('timetable.form.sessionTypeLabel')}
              </Label>
              <select
                id="session-type-select"
                data-testid="session-type-select"
                value={sessionType}
                onChange={(e) =>
                  setSessionType(e.target.value as TimetableSessionType)
                }
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="study">{t('timetable.type.study')}</option>
                <option value="revision">{t('timetable.type.revision')}</option>
                <option value="practice">{t('timetable.type.practice')}</option>
                <option value="mock_test">{t('timetable.type.mock_test')}</option>
                <option value="college_work">{t('timetable.type.college_work')}</option>
                <option value="other">{t('timetable.type.other')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-priority-select">
                {t('timetable.form.priorityLabel')}
              </Label>
              <select
                id="session-priority-select"
                data-testid="session-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as SubjectPriority)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="high">{t('timetable.priority.high')}</option>
                <option value="medium">{t('timetable.priority.medium')}</option>
                <option value="low">{t('timetable.priority.low')}</option>
              </select>
            </div>
          </div>

          {/* Date, Start Time, End Time & Calculated Duration */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-date-input">
                {t('timetable.form.dateLabel')} *
              </Label>
              <Input
                id="session-date-input"
                data-testid="session-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-start-input">
                {t('timetable.form.startTimeLabel')} *
              </Label>
              <Input
                id="session-start-input"
                data-testid="session-start-input"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-end-input">
                {t('timetable.form.endTimeLabel')} *
              </Label>
              <Input
                id="session-end-input"
                data-testid="session-end-input"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-break-input">
                {t('timetable.form.breakMinutesLabel')}
              </Label>
              <Input
                id="session-break-input"
                type="number"
                min={0}
                max={120}
                step={5}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
          </div>

          {/* Auto-calculated Duration & Color Override Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground numeric-tabular">
              <Clock aria-hidden="true" className="size-4 text-primary" />
              <span data-testid="session-duration-preview">
                {durationMinutes > 0
                  ? t('timetable.form.durationCalculated').replace(
                      '{duration}',
                      formatDuration(durationMinutes * 60_000),
                    )
                  : t('timetable.validation.timeInvalid')}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-foreground-subtle mr-1">
                {t('timetable.form.colorLabel')}:
              </span>
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  aria-label={c.key}
                  aria-pressed={colorKey === c.key}
                  onClick={() => setColorKey(c.key)}
                  className={cn(
                    'size-5 rounded-full transition-transform',
                    c.swatchClass,
                    colorKey === c.key
                      ? 'scale-115 ring-2 ring-foreground ring-offset-2 ring-offset-background'
                      : 'opacity-70 hover:opacity-100',
                  )}
                />
              ))}
            </div>
          </div>

          {/* Recurrence Builder */}
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-background/40 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="session-recurrence-select" className="flex items-center gap-1.5">
                  <Repeat aria-hidden="true" className="size-3.5 text-primary" />
                  {t('timetable.recurrence.label')}
                </Label>
                <select
                  id="session-recurrence-select"
                  data-testid="session-recurrence-select"
                  value={frequency}
                  onChange={(e) =>
                    setFrequency(e.target.value as RecurrenceFrequency)
                  }
                  className="h-9 rounded-lg border border-border-input bg-surface px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <option value="none">{t('timetable.recurrence.none')}</option>
                  <option value="daily">{t('timetable.recurrence.daily')}</option>
                  <option value="weekdays">{t('timetable.recurrence.weekdays')}</option>
                  <option value="weekly">{t('timetable.recurrence.weekly')}</option>
                  <option value="custom_weekdays">
                    {t('timetable.recurrence.custom_weekdays')}
                  </option>
                  <option value="monthly">{t('timetable.recurrence.monthly')}</option>
                </select>
              </div>

              {frequency !== 'none' ? (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="session-recurrence-end-select">
                    {t('timetable.recurrence.endLabel')}
                  </Label>
                  <select
                    id="session-recurrence-end-select"
                    data-testid="session-recurrence-end-select"
                    value={endType}
                    onChange={(e) =>
                      setEndType(e.target.value as RecurrenceEndType)
                    }
                    className="h-9 rounded-lg border border-border-input bg-surface px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <option value="never">{t('timetable.recurrence.endNever')}</option>
                    <option value="until_date">
                      {t('timetable.recurrence.endUntilDate')}
                    </option>
                    <option value="after_occurrences">
                      {t('timetable.recurrence.endAfterCount')}
                    </option>
                  </select>
                </div>
              ) : null}
            </div>

            {/* Custom Weekdays Selector */}
            {frequency === 'custom_weekdays' ? (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {WEEKDAYS.map((dayItem) => {
                  const selected = daysOfWeek.includes(dayItem.day);
                  return (
                    <button
                      key={dayItem.day}
                      type="button"
                      data-testid={`recurrence-weekday-${dayItem.day}`}
                      aria-pressed={selected}
                      onClick={() => toggleWeekday(dayItem.day)}
                      className={cn(
                        'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                        selected
                          ? 'border-primary bg-primary text-background'
                          : 'border-border bg-surface text-foreground-soft hover:text-foreground',
                      )}
                    >
                      {t(dayItem.shortKey)}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* End Date or Occurrence Count Inputs */}
            {frequency !== 'none' && endType === 'until_date' ? (
              <div className="flex items-center gap-2 pt-1">
                <Label htmlFor="recurrence-until-date-input" className="text-xs">
                  {t('timetable.recurrence.endUntilDate')}:
                </Label>
                <Input
                  id="recurrence-until-date-input"
                  data-testid="recurrence-until-date-input"
                  type="date"
                  value={untilDate}
                  min={date}
                  onChange={(e) => setUntilDate(e.target.value)}
                  className="h-8 w-44 text-xs"
                />
              </div>
            ) : null}

            {frequency !== 'none' && endType === 'after_occurrences' ? (
              <div className="flex items-center gap-2 pt-1">
                <Label htmlFor="recurrence-max-count-input" className="text-xs">
                  {t('timetable.recurrence.endAfterCount')}:
                </Label>
                <Input
                  id="recurrence-max-count-input"
                  data-testid="recurrence-max-count-input"
                  type="number"
                  min={1}
                  max={365}
                  value={maxOccurrences}
                  onChange={(e) =>
                    setMaxOccurrences(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="h-8 w-24 text-xs"
                />
                <span className="text-xs text-foreground-soft">
                  {t('timetable.recurrence.occurrencesUnit')}
                </span>
              </div>
            ) : null}
          </div>

          {/* Scope Selector when editing an existing recurring session */}
          {editingOccurrence?.isRecurring ? (
            <div
              data-testid="session-edit-scope-section"
              className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3.5"
            >
              <span className="text-xs font-bold text-foreground">
                {t('timetable.scope.title')}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(['single', 'future', 'all'] as const).map((scopeOption) => (
                  <button
                    key={scopeOption}
                    type="button"
                    data-testid={`edit-scope-${scopeOption}`}
                    aria-pressed={editScope === scopeOption}
                    onClick={() => setEditScope(scopeOption)}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors',
                      editScope === scopeOption
                        ? 'border-primary bg-primary text-background'
                        : 'border-border bg-surface text-foreground hover:border-border-strong',
                    )}
                  >
                    {t(`timetable.scope.${scopeOption}`)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Notes & Tags */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-notes-input">
                {t('timetable.form.notesLabel')}
              </Label>
              <Textarea
                id="session-notes-input"
                data-testid="session-notes-input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('timetable.form.notesPlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="session-tags-input">
                {t('timetable.form.tagsLabel')}
              </Label>
              <Input
                id="session-tags-input"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder={t('timetable.form.tagsPlaceholder')}
              />
            </div>
          </div>

          {/* Conflict & Availability Detection Banner */}
          {activeConflicts.length > 0 ? (
            <div
              data-testid="timetable-conflict-banner"
              className={cn(
                'flex flex-col gap-2 rounded-xl border p-3.5 text-xs',
                hasHardConflicts
                  ? 'border-warning/60 bg-warning/10 text-foreground'
                  : 'border-primary/40 bg-primary/5 text-foreground',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-bold">
                  {hasHardConflicts ? (
                    <AlertTriangle
                      aria-hidden="true"
                      className="size-4 text-warning"
                    />
                  ) : (
                    <Info aria-hidden="true" className="size-4 text-primary" />
                  )}
                  {hasHardConflicts
                    ? t('timetable.conflict.bannerTitleHard')
                    : t('timetable.conflict.bannerTitleSoft')}
                </span>
                <Badge variant={hasHardConflicts ? 'warning' : 'outline'}>
                  {activeConflicts.length}
                </Badge>
              </div>

              <p className="text-foreground-soft">
                {t('timetable.conflict.bannerSubtitle')}
              </p>

              <ul className="flex flex-col gap-1 pl-4 list-disc">
                {activeConflicts.map((item) => (
                  <li
                    key={item.id}
                    data-testid={`conflict-item-${item.kind}`}
                    className="font-medium text-foreground"
                  >
                    {formatConflictMessage(item)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              {t('timetable.form.cancel')}
            </Button>
            <Button
              type="submit"
              data-testid="session-save-button"
              loading={isSubmitting}
              leadingIcon={<CalendarClock className="size-4" />}
            >
              {activeConflicts.length > 0
                ? t('timetable.form.saveAnyway')
                : editingOccurrence
                  ? t('timetable.form.saveUpdate')
                  : t('timetable.form.saveCreate')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
