import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ALL_MAIN_SPEED_MATH_TOPIC_IDS,
  getLocalizedMainTopicLabel,
  SPEED_MATH_MAIN_TOPICS,
} from '@/services/iq-arena/engine/topicRegistry';
import type { Language } from '@/types/common';
import type { SpeedMathAnswerFormat, SpeedMathMainTopicId } from '@/types/iqArena';
import type { IqArenaLocalizedCopy } from './iqArenaCopy';

export interface AnswerFormatRadioGroupProps {
  name: string;
  label: string;
  numericLabel: string;
  mcqLabel: string;
  value: SpeedMathAnswerFormat;
  onChange: (format: SpeedMathAnswerFormat) => void;
  accent?: 'cyan' | 'violet';
  testIdPrefix?: string;
  className?: string;
}

export const AnswerFormatRadioGroup: React.FC<AnswerFormatRadioGroupProps> = ({
  name,
  label,
  numericLabel,
  mcqLabel,
  value,
  onChange,
  accent = 'cyan',
  testIdPrefix = 'format-toggle',
  className,
}) => {
  const options: { id: SpeedMathAnswerFormat; text: string }[] = [
    { id: 'numeric', text: numericLabel },
    { id: 'mcq', text: mcqLabel },
  ];

  const activeStyles =
    accent === 'violet'
      ? {
          box: 'border-violet-500/80 bg-violet-500/10 text-violet-950 dark:border-violet-400/75 dark:bg-violet-500/15 dark:text-violet-100',
          ring: 'border-violet-600 dark:border-violet-400',
          dot: 'bg-violet-600 dark:bg-violet-400',
          focus: 'focus-within:ring-violet-500/40',
        }
      : {
          box: 'border-cyan-500/80 bg-cyan-500/10 text-cyan-950 dark:border-cyan-400/75 dark:bg-cyan-500/15 dark:text-cyan-100',
          ring: 'border-cyan-600 dark:border-cyan-400',
          dot: 'bg-cyan-600 dark:bg-cyan-400',
          focus: 'focus-within:ring-cyan-500/40',
        };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn('grid w-full grid-cols-2 gap-2', className)}
    >
      {options.map((opt) => {
        const checked = value === opt.id;
        return (
          <label
            key={opt.id}
            data-testid={`${testIdPrefix}-${opt.id}`}
            className={cn(
              'flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors select-none sm:px-3 sm:text-[13px]',
              'focus-within:ring-2',
              activeStyles.focus,
              checked
                ? activeStyles.box
                : 'border-slate-200/90 bg-white/85 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white',
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.id}
              checked={checked}
              onChange={() => onChange(opt.id)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                'flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                checked
                  ? activeStyles.ring
                  : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950',
              )}
            >
              {checked && (
                <span className={cn('size-2 rounded-full', activeStyles.dot)} />
              )}
            </span>
            <span className="truncate whitespace-nowrap">{opt.text}</span>
          </label>
        );
      })}
    </div>
  );
};

interface SpeedMathConfigControlsProps {
  language: Language;
  copy: IqArenaLocalizedCopy;
  selectedAnswerFormat: SpeedMathAnswerFormat;
  onChangeAnswerFormat: (format: SpeedMathAnswerFormat) => void;
  selectedMainTopics: SpeedMathMainTopicId[];
  onToggleMainTopic: (topicId: SpeedMathMainTopicId) => void;
  onResetMainTopics: () => void;
  onClearTopics?: () => void;
  hideAnswerFormat?: boolean;
  className?: string;
}

export const SpeedMathConfigControls: React.FC<SpeedMathConfigControlsProps> = ({
  language,
  copy,
  selectedAnswerFormat,
  onChangeAnswerFormat,
  selectedMainTopics,
  onToggleMainTopic,
  onResetMainTopics,
  onClearTopics,
  hideAnswerFormat = false,
  className,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const totalTopics = ALL_MAIN_SPEED_MATH_TOPIC_IDS.length;
  const selectedCount = selectedMainTopics.length;
  const hasDeselectedTopics = selectedCount < totalTopics;

  useEffect(() => {
    if (!dropdownOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const getDropdownSummary = () => {
    if (selectedCount === 0) {
      return language === 'hi' ? 'विषय चुनें...' : 'Select topics...';
    }
    if (selectedCount === totalTopics) {
      return language === 'hi'
        ? `सभी ${totalTopics} विषय चुने गए`
        : `All ${totalTopics} topics selected`;
    }
    const labels = SPEED_MATH_MAIN_TOPICS.filter((topic) =>
      selectedMainTopics.includes(topic.id),
    ).map((topic) => getLocalizedMainTopicLabel(topic, language));

    if (labels.length <= 2) {
      return labels.join(', ');
    }
    return `${labels[0]}, ${labels[1]} +${labels.length - 2}`;
  };

  return (
    <div
      data-testid="speed-math-config-panel"
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:p-5 dark:border-slate-800 dark:bg-slate-950/50 space-y-4 sm:space-y-5',
        className,
      )}
    >
      {/* 1. Answer Format Radio Options (Placed ABOVE Topics when shown) */}
      {!hideAnswerFormat && (
        <div
          data-testid="speed-math-answer-format-section"
          className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="text-sm font-bold text-slate-800 sm:text-[15px] dark:text-slate-200">
            {copy.answerFormatLabel}
          </span>

          <AnswerFormatRadioGroup
            name={`speed-math-answer-format-${listboxId}`}
            label={copy.answerFormatLabel}
            numericLabel={copy.numericInputLabel}
            mcqLabel={copy.mcqInputLabel}
            value={selectedAnswerFormat}
            onChange={onChangeAnswerFormat}
            className="sm:w-auto sm:min-w-[300px]"
          />
        </div>
      )}

      {/* 2. Topics Section (Mobile: Multiselect Dropdown | Desktop: Grid) */}
      <div
        data-testid="speed-math-topics-section"
        className={cn(
          'space-y-3',
          !hideAnswerFormat &&
            'border-t border-slate-200/80 pt-4 dark:border-slate-800',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h3 className="text-sm font-bold text-slate-900 sm:text-[16px] dark:text-white">
              {copy.selectTopicsHeading}
            </h3>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              {selectedCount}/{totalTopics}
            </span>
          </div>

          {hasDeselectedTopics && (
            <button
              type="button"
              data-testid="speed-math-reset-topics"
              onClick={onResetMainTopics}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-xs font-bold text-cyan-800 hover:bg-cyan-500/20 sm:px-3 sm:py-1.5 sm:text-[13px] dark:text-cyan-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.resetTopicsBtn}
            </button>
          )}
        </div>

        {/* Mobile Multiselect Dropdown (< md) */}
        <div ref={dropdownRef} className="relative md:hidden">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={dropdownOpen}
            aria-controls={listboxId}
            data-testid="speed-math-topics-dropdown-trigger"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className={cn(
              'flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border-2 bg-white px-3.5 py-2.5 text-left text-sm font-bold text-slate-900 shadow-2xs transition-colors dark:bg-slate-900 dark:text-white',
              dropdownOpen
                ? 'border-cyan-500 ring-2 ring-cyan-500/20'
                : 'border-slate-200/90 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600',
            )}
          >
            <span className="min-w-0 flex-1 truncate">{getDropdownSummary()}</span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="font-mono text-xs font-bold tabular-nums text-cyan-700 dark:text-cyan-300">
                {selectedCount}/{totalTopics}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'h-4 w-4 text-slate-500 transition-transform duration-150 dark:text-slate-400',
                  dropdownOpen && 'rotate-180 text-cyan-600 dark:text-cyan-400',
                )}
              />
            </span>
          </button>

          {dropdownOpen && (
            <div
              id={listboxId}
              role="listbox"
              aria-multiselectable="true"
              aria-label={copy.selectTopicsHeading}
              data-testid="speed-math-topics-dropdown-menu"
              className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              {/* Quick multiselect actions */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/90 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetMainTopics}
                    className="rounded-md px-2 py-1 text-xs font-bold text-cyan-700 hover:bg-cyan-500/10 dark:text-cyan-300"
                  >
                    {language === 'hi' ? 'सभी चुनें' : 'Select All'}
                  </button>
                  {onClearTopics && selectedCount > 0 && (
                    <button
                      type="button"
                      onClick={onClearTopics}
                      className="rounded-md px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      {copy.clearInputBtn}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(false)}
                  className="rounded-lg bg-cyan-600 px-3 py-1 text-xs font-bold text-white hover:bg-cyan-500"
                >
                  {language === 'hi' ? 'हो गया' : 'Done'}
                </button>
              </div>

              {/* Scrollable topic checkboxes */}
              <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800/80">
                {SPEED_MATH_MAIN_TOPICS.map((topic) => {
                  const isSelected = selectedMainTopics.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-testid={`speed-math-dropdown-topic-${topic.id}`}
                      onClick={() => onToggleMainTopic(topic.id)}
                      className={cn(
                        'flex min-h-[44px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm font-semibold transition-colors',
                        isSelected
                          ? 'bg-cyan-500/10 text-slate-900 dark:bg-cyan-500/15 dark:text-white'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-extrabold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {topic.symbol}
                        </span>
                        <span className="truncate">
                          {getLocalizedMainTopicLabel(topic, language)}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                          isSelected
                            ? 'border-cyan-600 bg-cyan-600 text-white dark:border-cyan-400 dark:bg-cyan-400 dark:text-slate-950'
                            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900',
                        )}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Desktop & Tablet Topic Grid (>= md) */}
        <div
          data-testid="speed-math-main-topics-grid"
          className="hidden gap-2.5 md:grid md:grid-cols-3 lg:grid-cols-5"
        >
          {SPEED_MATH_MAIN_TOPICS.map((topic) => {
            const isSelected = selectedMainTopics.includes(topic.id);
            return (
              <button
                key={topic.id}
                type="button"
                data-testid={`speed-math-topic-${topic.id}`}
                aria-pressed={isSelected}
                onClick={() => onToggleMainTopic(topic.id)}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2.5 text-left text-[15px] font-bold transition-all duration-150',
                  'hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500',
                  isSelected
                    ? 'border-cyan-500 bg-gradient-to-br from-cyan-500/15 to-violet-500/15 text-slate-900 shadow-2xs dark:border-cyan-400 dark:from-cyan-500/20 dark:to-violet-500/20 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400',
                )}
              >
                <span className="leading-snug">
                  {getLocalizedMainTopicLabel(topic, language)}
                </span>
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-extrabold',
                    isSelected
                      ? 'bg-cyan-600 text-white dark:bg-cyan-400 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
                  )}
                >
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  ) : (
                    topic.symbol
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {selectedCount === 0 && (
          <p
            role="alert"
            className="text-xs font-semibold text-amber-600 sm:text-[14px] dark:text-amber-400"
          >
            {copy.selectAtLeastOneTopicWarning}
          </p>
        )}
      </div>
    </div>
  );
};
