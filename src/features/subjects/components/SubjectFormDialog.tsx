import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/components/ui/notify';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { SUBJECT_COLORS } from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { subjectFormSchema } from '@/lib/validation/subjects';
import { useSubjectStore } from '@/store/useSubjectStore';
import type {
  SubjectCategoryKey,
  SubjectColorKey,
  SubjectPriority,
  SubjectRecord,
} from '@/types/domain';

export const SUBJECT_ICON_KEYS = [
  'calculator',
  'brain',
  'book-open',
  'globe',
  'landmark',
  'newspaper',
  'laptop',
  'zap',
  'graduation-cap',
  'school',
  'target',
  'compass',
  'trophy',
  'rocket',
  'spark',
] as const;

interface SubjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingSubject?: SubjectRecord | null;
  onSuccess?: (saved: SubjectRecord) => void;
}

export function SubjectFormDialog({
  open,
  onOpenChange,
  editingSubject,
  onSuccess,
}: SubjectFormDialogProps) {
  const { t } = useTranslation();
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const saveSubject = useSubjectStore((s) => s.saveSubject);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SubjectCategoryKey>('competitive');
  const [priority, setPriority] = useState<SubjectPriority>('medium');
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(45);
  const [colorKey, setColorKey] = useState<SubjectColorKey>('sky');
  const [iconKey, setIconKey] = useState<string>('book-open');
  const [isActive, setIsActive] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);
    if (editingSubject) {
      setName(editingSubject.name);
      setDescription(editingSubject.description ?? '');
      setCategory(editingSubject.category);
      setPriority(editingSubject.priority);
      setDailyTargetMinutes(editingSubject.dailyTargetMinutes);
      setColorKey(editingSubject.colorKey);
      setIconKey(editingSubject.iconKey);
      setIsActive(editingSubject.isActive);
    } else {
      setName('');
      setDescription('');
      setCategory('competitive');
      setPriority('medium');
      setDailyTargetMinutes(45);
      setColorKey('sky');
      setIconKey('book-open');
      setIsActive(true);
    }
  }, [open, editingSubject]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage(t('errors.validation'));
      return;
    }

    // Check case-insensitive duplicate name
    const duplicate = subjectsWithMetrics.find(
      (item) =>
        item.subject.id !== editingSubject?.id &&
        item.subject.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
    if (duplicate) {
      setErrorMessage(t('subjects.form.duplicateError'));
      return;
    }

    const parsed = subjectFormSchema.safeParse({
      name: trimmedName,
      description: description.trim() || undefined,
      category,
      iconKey,
      colorKey,
      priority,
      difficulty: editingSubject?.difficulty ?? 'medium',
      dailyTargetMinutes: Number(dailyTargetMinutes),
      examIds: editingSubject?.examIds ?? [],
      targetCompletionDate: editingSubject?.targetCompletionDate ?? undefined,
      isActive,
    });

    if (!parsed.success) {
      setErrorMessage(t('errors.validation'));
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await saveSubject({
        id: editingSubject?.id,
        ...parsed.data,
      });
      notify.success(
        editingSubject
          ? t('subjects.form.updatedToast')
          : t('subjects.form.createdToast'),
      );
      onOpenChange(false);
      onSuccess?.(saved);
    } catch (err) {
      if (err instanceof Error && err.message === 'DUPLICATE_SUBJECT_NAME') {
        setErrorMessage(t('subjects.form.duplicateError'));
      } else {
        setErrorMessage(t('errors.storage'));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="subject-form-dialog"
        className="max-h-[90dvh] max-w-xl overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            {editingSubject
              ? t('subjects.form.editTitle')
              : t('subjects.form.addTitle')}
          </DialogTitle>
          <DialogDescription>{t('subjects.form.subtitle')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          {errorMessage ? (
            <FormMessage>{errorMessage}</FormMessage>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subject-form-name">
              {t('subjects.form.nameLabel')} *
            </Label>
            <Input
              id="subject-form-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('subjects.form.namePlaceholder')}
              required
              maxLength={80}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subject-form-description">
              {t('subjects.form.descriptionLabel')}
            </Label>
            <Textarea
              id="subject-form-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('subjects.form.descriptionPlaceholder')}
              rows={2}
              maxLength={240}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="subject-form-category">
                {t('subjects.form.categoryLabel')}
              </Label>
              <select
                id="subject-form-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SubjectCategoryKey)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="competitive">
                  {t('subjects.filter.category.competitive')}
                </option>
                <option value="college">{t('subjects.filter.category.college')}</option>
                <option value="school">{t('subjects.filter.category.school')}</option>
                <option value="custom">{t('subjects.filter.category.custom')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="subject-form-priority">
                {t('subjects.form.priorityLabel')}
              </Label>
              <select
                id="subject-form-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as SubjectPriority)}
                className="h-10 rounded-lg border border-border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="high">{t('subjects.filter.priority.high')}</option>
                <option value="medium">{t('subjects.filter.priority.medium')}</option>
                <option value="low">{t('subjects.filter.priority.low')}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subject-form-daily-target">
              {t('subjects.form.dailyTargetLabel')}
            </Label>
            <Input
              id="subject-form-daily-target"
              type="number"
              min={10}
              max={600}
              step={5}
              value={dailyTargetMinutes}
              onChange={(e) => setDailyTargetMinutes(Number(e.target.value) || 0)}
            />
          </div>

          {/* Color Selector */}
          <div className="flex flex-col gap-1.5">
            <Label>{t('subjects.form.colorLabel')}</Label>
            <div className="flex flex-wrap items-center gap-2">
              {SUBJECT_COLORS.map((color) => {
                const selected = color.key === colorKey;
                return (
                  <button
                    key={color.key}
                    type="button"
                    aria-label={color.key}
                    aria-pressed={selected}
                    onClick={() => setColorKey(color.key)}
                    className={cn(
                      'flex size-8 items-center justify-center rounded-full border transition-transform',
                      color.badgeClass,
                      selected
                        ? 'scale-110 ring-2 ring-primary ring-offset-2 ring-offset-surface'
                        : 'opacity-75 hover:opacity-100',
                    )}
                  >
                    <span className={cn('size-3.5 rounded-full', color.swatchClass)} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon Selector */}
          <div className="flex flex-col gap-1.5">
            <Label>{t('subjects.form.iconLabel')}</Label>
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
              {SUBJECT_ICON_KEYS.map((key) => {
                const selected = key === iconKey;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={key}
                    aria-pressed={selected}
                    onClick={() => setIconKey(key)}
                    className={cn(
                      'flex size-9 items-center justify-center rounded-lg border transition-colors',
                      selected
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground',
                    )}
                  >
                    <OnboardingIcon iconKey={key} className="size-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="subject-form-active">
                {t('subjects.form.isActiveLabel')}
              </Label>
              <span className="text-xs text-foreground-subtle">
                {t('subjects.form.isActiveDescription')}
              </span>
            </div>
            <Switch
              id="subject-form-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              {t('subjects.form.cancel')}
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editingSubject
                ? t('subjects.form.saveUpdate')
                : t('subjects.form.saveCreate')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
