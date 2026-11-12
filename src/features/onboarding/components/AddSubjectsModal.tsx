import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils/cn';
import { createId } from '@/lib/utils/ids';
import {
  CURATED_ALL_SUBJECT_OPTIONS,
  SUBJECT_COLORS,
  type CuratedSubjectOption,
} from '@/features/onboarding/constants/onboardingCatalog';
import { OnboardingIcon } from '@/features/onboarding/components/OnboardingSubjectIcon';
import type { StudentSubject } from '@/types/onboarding';

interface AddSubjectsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentSubjects: StudentSubject[];
  activeExamIds: string[];
  onToggleSubject: (subject: StudentSubject, isSelected: boolean) => Promise<void> | void;
}

const CATEGORY_TABS = [
  'All',
  'General Science',
  'Indian General Studies',
  'Banking & Finance',
  'Teaching & Pedagogy',
  'Languages',
  'Core Platform Families',
] as const;

export const AddSubjectsModal: React.FC<AddSubjectsModalProps> = ({
  open,
  onOpenChange,
  currentSubjects,
  activeExamIds,
  onToggleSubject,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const selectedSubjectKeys = useMemo(
    () =>
      new Set(
        currentSubjects.map((s) => s.subjectKey.toLowerCase().trim()),
      ),
    [currentSubjects],
  );

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CURATED_ALL_SUBJECT_OPTIONS.filter((opt) => {
      // Category filter
      if (activeCategory !== 'All' && opt.categoryGroup !== activeCategory) {
        return false;
      }
      // Query filter
      if (!q) return true;
      const matchesName = opt.name.toLowerCase().includes(q);
      const matchesDesc = opt.description.toLowerCase().includes(q);
      const matchesGroup = opt.categoryGroup.toLowerCase().includes(q);
      const matchesAlias = opt.aliases.some((a) => a.toLowerCase().includes(q));
      return matchesName || matchesDesc || matchesGroup || matchesAlias;
    });
  }, [searchQuery, activeCategory]);

  const handleSelectOption = (opt: CuratedSubjectOption) => {
    const isSelected = selectedSubjectKeys.has(opt.subjectKey.toLowerCase());
    if (isSelected) {
      const existing = currentSubjects.find(
        (s) => s.subjectKey.toLowerCase() === opt.subjectKey.toLowerCase(),
      );
      if (existing) {
        onToggleSubject(existing, false);
      }
    } else {
      const newSub: StudentSubject = {
        id: opt.id || createId(),
        subjectKey: opt.subjectKey,
        name: opt.name,
        description: opt.description,
        category: 'competitive',
        iconKey: opt.iconKey,
        colorKey: opt.colorKey,
        priority: opt.priority,
        difficulty: opt.difficulty,
        dailyTargetMinutes: opt.dailyTargetMinutes,
        isActive: true,
        examIds: activeExamIds,
        isCustom: false,
      };
      onToggleSubject(newSub, true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="max-h-[85vh] flex flex-col p-5 sm:p-6">
        <DialogHeader className="gap-1 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Sparkles className="size-4" />
            </span>
            <DialogTitle className="font-heading text-lg font-bold text-foreground sm:text-xl">
              {t('onboarding.step2.addMoreSubjects')}
            </DialogTitle>
          </div>
          <p className="text-xs text-foreground-soft sm:text-sm">
            {t('onboarding.step2.suggestedSubjectsNote')}
          </p>
        </DialogHeader>

        {/* Search bar & Category filters */}
        <div className="flex flex-col gap-3 pt-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-soft" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('onboarding.step2.searchSubjectsPlaceholder')}
              className="pl-9 pr-9 text-sm"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-soft hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORY_TABS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors',
                  activeCategory === cat
                    ? 'bg-primary text-background'
                    : 'bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground border border-border',
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Subjects Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {filteredOptions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-8 text-center text-foreground-soft">
              <BookOpen className="size-8 stroke-[1.5]" />
              <p className="text-sm font-medium">
                {t('onboarding.step2.noSubjectsFound')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredOptions.map((opt) => {
                const isSelected = selectedSubjectKeys.has(
                  opt.subjectKey.toLowerCase(),
                );
                const colorMeta =
                  SUBJECT_COLORS.find((c) => c.key === opt.colorKey) ??
                  SUBJECT_COLORS[0];

                return (
                  <button
                    key={opt.subjectKey}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    className={cn(
                      'group flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition-all',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-xs'
                        : 'border-border bg-surface hover:border-primary/40 hover:bg-surface-hover',
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-lg border mt-0.5',
                          colorMeta.badgeClass,
                        )}
                      >
                        <OnboardingIcon
                          iconKey={opt.iconKey}
                          className="size-4"
                        />
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-heading text-sm font-bold text-foreground">
                            {opt.name}
                          </span>
                          <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-medium text-foreground-soft border border-border/50">
                            {opt.categoryGroup}
                          </span>
                        </div>
                        <p className="text-xs text-foreground-soft line-clamp-2">
                          {opt.description}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                        isSelected
                          ? 'border-primary bg-primary text-background'
                          : 'border-border-input bg-surface text-transparent group-hover:border-primary/50',
                      )}
                    >
                      {isSelected ? (
                        <Check className="size-3.5" strokeWidth={3} />
                      ) : (
                        <Plus className="size-3 text-foreground-soft opacity-0 group-hover:opacity-100" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="text-xs font-semibold text-foreground-soft numeric-tabular">
            {currentSubjects.length} subjects in your curriculum
          </span>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="rounded-xl font-bold px-4"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
