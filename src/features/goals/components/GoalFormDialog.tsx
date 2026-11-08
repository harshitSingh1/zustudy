import { AlertCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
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
import { useTranslation } from '@/hooks/useTranslation';
import type { SaveGoalInput } from '@/services/repositories/interfaces/GoalRepository';
import type {
  GoalFrequency,
  GoalRecommendation,
  GoalRecord,
  GoalType,
  SubjectRecord,
} from '@/types/domain';

interface GoalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingGoal: GoalRecord | null;
  prefillRecommendation?: GoalRecommendation | null;
  subjects: SubjectRecord[];
  referenceDateKey: string;
  onSave: (input: SaveGoalInput) => Promise<GoalRecord>;
}

const GOAL_TYPES: GoalType[] = [
  'daily_study_time',
  'weekly_study_time',
  'subject_study_time',
  'study_sessions',
  'topic_completion',
];

export function GoalFormDialog({
  open,
  onOpenChange,
  editingGoal,
  prefillRecommendation,
  subjects,
  referenceDateKey,
  onSave,
}: GoalFormDialogProps) {
  const { t } = useTranslation();

  const [type, setType] = useState<GoalType>('daily_study_time');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<GoalFrequency>('daily');
  const [targetValue, setTargetValue] = useState<number>(120);
  const [subjectId, setSubjectId] = useState<string>('');
  const [timerOnly, setTimerOnly] = useState<boolean>(false);
  const [startDate, setStartDate] = useState<string>(referenceDateKey);
  const [endDate, setEndDate] = useState<string>('');
  const [changeNote, setChangeNote] = useState<string>('');
  const [confirmTargetChange, setConfirmTargetChange] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);
    setChangeNote('');
    setConfirmTargetChange(true);

    if (editingGoal) {
      setType(editingGoal.type);
      setTitle(editingGoal.title);
      setDescription(editingGoal.description ?? '');
      setFrequency(editingGoal.frequency);
      setTargetValue(editingGoal.targetValue);
      setSubjectId(editingGoal.subjectId ?? '');
      setTimerOnly(Boolean(editingGoal.timerOnly));
      setStartDate(editingGoal.startDate || referenceDateKey);
      setEndDate(editingGoal.endDate ?? '');
      return;
    }

    if (prefillRecommendation) {
      setType(prefillRecommendation.type);
      setFrequency(prefillRecommendation.frequency);
      setTargetValue(prefillRecommendation.suggestedValue);
      setSubjectId(prefillRecommendation.subjectId ?? '');
      setTimerOnly(false);
      setStartDate(referenceDateKey);
      setEndDate('');
      const defaultTitle =
        prefillRecommendation.type === 'daily_study_time'
          ? 'Daily Study Time Goal'
          : prefillRecommendation.type === 'subject_study_time'
            ? `${prefillRecommendation.subjectName || 'Subject'} Weekly Goal`
            : 'Daily Focus Sessions Goal';
      setTitle(defaultTitle);
      setDescription('');
      return;
    }

    setType('daily_study_time');
    setTitle('Daily Study Time Goal');
    setDescription('');
    setFrequency('daily');
    setTargetValue(120);
    setSubjectId(subjects[0]?.id ?? '');
    setTimerOnly(false);
    setStartDate(referenceDateKey);
    setEndDate('');
  }, [open, editingGoal, prefillRecommendation, referenceDateKey, subjects]);

  const handleTypeChange = (nextType: GoalType) => {
    setType(nextType);
    if (nextType === 'daily_study_time') {
      setFrequency('daily');
      if (!editingGoal) {
        setTitle('Daily Study Time Goal');
        setTargetValue(120);
      }
    } else if (nextType === 'weekly_study_time') {
      setFrequency('weekly');
      if (!editingGoal) {
        setTitle('Weekly Study Time Goal');
        setTargetValue(840);
      }
    } else if (nextType === 'subject_study_time') {
      setFrequency('weekly');
      const firstSub = subjects.find((s) => s.id === subjectId) ?? subjects[0];
      if (firstSub && !subjectId) {
        setSubjectId(firstSub.id);
      }
      if (!editingGoal) {
        setTitle(
          firstSub ? `${firstSub.name} Study Goal` : 'Subject Study Goal',
        );
        setTargetValue(180);
      }
    } else if (nextType === 'study_sessions') {
      setFrequency('daily');
      if (!editingGoal) {
        setTitle('Daily Focus Sessions Goal');
        setTargetValue(3);
      }
    } else if (nextType === 'topic_completion') {
      setFrequency('weekly');
      if (!editingGoal) {
        setTitle('Weekly Topic Completion Goal');
        setTargetValue(4);
      }
    }
  };

  const isTargetChanged =
    Boolean(editingGoal) && Number(targetValue) !== editingGoal?.targetValue;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMessage('Please enter a goal title.');
      return;
    }

    if (!Number.isFinite(targetValue) || targetValue < 1) {
      setErrorMessage('Target value must be at least 1.');
      return;
    }

    if (type === 'subject_study_time' && !subjectId) {
      setErrorMessage('Please select a subject for this subject goal.');
      return;
    }

    if (isTargetChanged && !confirmTargetChange) {
      setErrorMessage(
        t('consistency.goals.form.confirmChangeCheckbox'),
      );
      return;
    }

    const selectedSubject = subjects.find((s) => s.id === subjectId);

    setIsSubmitting(true);
    try {
      await onSave({
        id: editingGoal?.id,
        type,
        title: trimmedTitle,
        description: description.trim() || undefined,
        frequency,
        targetValue: Math.round(targetValue),
        subjectId:
          type === 'subject_study_time' ||
          (type === 'topic_completion' && subjectId)
            ? subjectId
            : undefined,
        subjectName:
          type === 'subject_study_time' ||
          (type === 'topic_completion' && subjectId)
            ? selectedSubject?.name
            : undefined,
        subjectColorKey:
          type === 'subject_study_time' ||
          (type === 'topic_completion' && subjectId)
            ? selectedSubject?.colorKey
            : undefined,
        timerOnly: type === 'study_sessions' ? timerOnly : undefined,
        status: editingGoal?.status ?? 'active',
        startDate: startDate || referenceDateKey,
        endDate: endDate.trim() || undefined,
        changeNote: changeNote.trim() || undefined,
      });

      notify.success(t('consistency.goals.form.savedToast'));
      onOpenChange(false);
    } catch {
      setErrorMessage('Could not save goal. Please check your inputs.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const targetLabel =
    type === 'study_sessions'
      ? t('consistency.goals.form.targetSessionsLabel')
      : type === 'topic_completion'
        ? t('consistency.goals.form.targetTopicsLabel')
        : t('consistency.goals.form.targetMinutesLabel');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>
            {editingGoal
              ? t('consistency.goals.form.editTitle')
              : t('consistency.goals.form.createTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('consistency.goals.form.subtitle')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger"
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goal-type-select">
                {t('consistency.goals.form.typeLabel')}
              </Label>
              <select
                id="goal-type-select"
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as GoalType)}
                className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {GOAL_TYPES.map((gt) => (
                  <option key={gt} value={gt}>
                    {t(`consistency.goals.type.${gt}` as const)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-frequency-select">
                {t('consistency.goals.form.frequencyLabel')}
              </Label>
              <select
                id="goal-frequency-select"
                value={frequency}
                disabled={
                  type === 'daily_study_time' || type === 'weekly_study_time'
                }
                onChange={(e) => setFrequency(e.target.value as GoalFrequency)}
                className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {type !== 'topic_completion' && (
                  <option value="daily">
                    {t('consistency.goals.frequency.daily')}
                  </option>
                )}
                <option value="weekly">
                  {t('consistency.goals.frequency.weekly')}
                </option>
                {type === 'topic_completion' && (
                  <option value="total">
                    {t('consistency.goals.frequency.total')}
                  </option>
                )}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-title-input">
              {t('consistency.goals.form.titleLabel')}
            </Label>
            <Input
              id="goal-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('consistency.goals.form.titlePlaceholder')}
              required
            />
          </div>

          {(type === 'subject_study_time' || type === 'topic_completion') && (
            <div className="space-y-1.5">
              <Label htmlFor="goal-subject-select">
                {t('consistency.goals.form.subjectLabel')}
              </Label>
              <select
                id="goal-subject-select"
                value={subjectId}
                onChange={(e) => {
                  const nextSubId = e.target.value;
                  setSubjectId(nextSubId);
                  const found = subjects.find((s) => s.id === nextSubId);
                  if (found && type === 'subject_study_time' && !editingGoal) {
                    setTitle(`${found.name} Study Goal`);
                  }
                }}
                className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="">
                  {t('consistency.goals.form.selectSubjectPlaceholder')}
                </option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="goal-target-input">{targetLabel}</Label>
              <Input
                id="goal-target-input"
                type="number"
                min={1}
                max={10080}
                value={targetValue}
                onChange={(e) => setTargetValue(Number(e.target.value))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-start-date">
                {t('consistency.goals.form.startDateLabel')}
              </Label>
              <Input
                id="goal-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-end-date">
                {t('consistency.goals.form.endDateLabel')}
              </Label>
              <Input
                id="goal-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {type === 'study_sessions' && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface/60 p-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={timerOnly}
                onChange={(e) => setTimerOnly(e.target.checked)}
                className="size-4 rounded border-border text-primary focus:ring-primary"
              />
              <span>{t('consistency.goals.form.timerOnlyLabel')}</span>
            </label>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="goal-description-input">
              {t('consistency.goals.form.descriptionLabel')}
            </Label>
            <Textarea
              id="goal-description-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('consistency.goals.form.descriptionPlaceholder')}
            />
          </div>

          {isTargetChanged && (
            <div
              data-testid="goal-target-change-confirmation"
              className="space-y-3 rounded-xl border border-warning/35 bg-warning/10 p-4"
            >
              <p className="text-xs leading-relaxed text-foreground">
                {t('consistency.goals.form.changeConfirmationNotice')}
              </p>

              <div className="space-y-1.5">
                <Label htmlFor="goal-change-note">
                  {t('consistency.goals.form.changeNoteLabel')}
                </Label>
                <Input
                  id="goal-change-note"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="e.g., Increasing target for exam month"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={confirmTargetChange}
                  onChange={(e) => setConfirmTargetChange(e.target.checked)}
                  className="size-4 rounded border-border text-primary focus:ring-primary"
                />
                <span>{t('consistency.goals.form.confirmChangeCheckbox')}</span>
              </label>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              {t('consistency.goals.form.cancel')}
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {t('consistency.goals.form.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
