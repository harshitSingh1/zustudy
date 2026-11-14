import { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/components/ui/notify';
import { SearchInput } from '@/components/ui/search-input';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import {
  CURATED_ALL_SUBJECT_OPTIONS,
  SUBJECT_COLORS,
  resolveCanonicalSubjectIdentity,
} from '@/features/onboarding/constants/onboardingCatalog';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { SubjectWithMetrics } from '@/types/domain';

interface SubjectCatalogueSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeSubjects: readonly SubjectWithMetrics[];
}

export function SubjectCatalogueSelectorDialog({
  open,
  onOpenChange,
  activeSubjects,
}: SubjectCatalogueSelectorDialogProps) {
  const { t } = useTranslation();
  const activateCuratedSubject = useSubjectStore((s) => s.activateCuratedSubject);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [addingId, setAddingId] = useState<string | null>(null);

  const categoryGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const opt of CURATED_ALL_SUBJECT_OPTIONS) {
      groups.add(opt.categoryGroup);
    }
    return Array.from(groups);
  }, []);

  const activeIdentityKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of activeSubjects) {
      const identity = resolveCanonicalSubjectIdentity(item.subject);
      keys.add(identity.identityKey);
    }
    return keys;
  }, [activeSubjects]);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CURATED_ALL_SUBJECT_OPTIONS.filter((opt) => {
      if (selectedGroup !== 'all' && opt.categoryGroup !== selectedGroup) {
        return false;
      }
      if (!q) return true;
      return (
        opt.name.toLowerCase().includes(q) ||
        opt.description.toLowerCase().includes(q) ||
        opt.categoryGroup.toLowerCase().includes(q) ||
        opt.aliases.some((alias) => alias.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedGroup]);

  async function handleAddCuratedSubject(optionId: string, optionName: string) {
    setAddingId(optionId);
    try {
      await activateCuratedSubject(optionId);
      notify.success(
        t('subjects.catalogSelector.addedToast').replace('{name}', optionName),
      );
    } finally {
      setAddingId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="subject-catalogue-selector-dialog"
        className="flex max-h-[85vh] max-w-2xl flex-col gap-4 overflow-hidden p-5 sm:p-6"
      >
        <DialogHeader className="text-left">
          <DialogTitle className="font-heading text-lg font-bold text-foreground">
            {t('subjects.catalogSelector.title')}
          </DialogTitle>
          <DialogDescription className="text-xs text-foreground-soft">
            {t('subjects.catalogSelector.subtitle')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <SearchInput
            aria-label={t('subjects.catalogSelector.searchPlaceholder')}
            data-testid="subject-catalogue-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder={t('subjects.catalogSelector.searchPlaceholder')}
          />

          <div
            role="tablist"
            aria-label={t('subjects.page.filterCategory')}
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedGroup === 'all'}
              onClick={() => setSelectedGroup('all')}
              className={cn(
                'whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                selectedGroup === 'all'
                  ? 'border-primary bg-primary text-background'
                  : 'border-border bg-surface text-foreground-soft hover:border-border-strong hover:text-foreground',
              )}
            >
              {t('subjects.catalogSelector.allCategories')}
            </button>
            {categoryGroups.map((group) => (
              <button
                key={group}
                type="button"
                role="tab"
                aria-selected={selectedGroup === group}
                onClick={() => setSelectedGroup(group)}
                className={cn(
                  'whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                  selectedGroup === group
                    ? 'border-primary bg-primary text-background'
                    : 'border-border bg-surface text-foreground-soft hover:border-border-strong hover:text-foreground',
                )}
              >
                {group}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {filteredOptions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-foreground-soft">
              {t('subjects.catalogSelector.noMatches')}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {filteredOptions.map((opt) => {
                const optIdentity = resolveCanonicalSubjectIdentity({
                  id: opt.id,
                  subjectKey: opt.subjectKey,
                  name: opt.name,
                  isCustom: false,
                });
                const isAlreadyActive = activeIdentityKeys.has(
                  optIdentity.identityKey,
                );
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === opt.colorKey) ??
                  SUBJECT_COLORS[0];

                return (
                  <li
                    key={opt.id}
                    data-testid={`catalogue-subject-option-${opt.id}`}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors',
                      isAlreadyActive
                        ? 'border-border bg-surface-elevated/50'
                        : 'border-border bg-surface hover:border-primary/40',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-xl border',
                          colorMeta.badgeClass,
                        )}
                      >
                        <OnboardingIcon
                          iconKey={opt.iconKey}
                          className="size-5"
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate font-heading text-sm font-semibold text-foreground">
                            {opt.name}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-xs text-foreground-subtle"
                          >
                            ·
                          </span>
                          <span className="text-xs text-foreground-subtle">
                            {opt.categoryGroup}
                          </span>
                        </div>
                        <p className="line-clamp-1 text-xs text-foreground-soft">
                          {opt.description}
                        </p>
                      </div>
                    </div>

                    {isAlreadyActive ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled
                        data-testid={`catalogue-subject-active-${opt.id}`}
                        className="whitespace-nowrap shrink-0"
                        leadingIcon={
                          <Check aria-hidden="true" className="size-3.5 text-success" />
                        }
                      >
                        {t('subjects.catalogSelector.activeLabel')}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={addingId === opt.id}
                        data-testid={`catalogue-subject-add-${opt.id}`}
                        className="whitespace-nowrap shrink-0"
                        leadingIcon={<Plus aria-hidden="true" className="size-3.5" />}
                        onClick={() => void handleAddCuratedSubject(opt.id, opt.name)}
                      >
                        {t('subjects.catalogSelector.addCta')}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
